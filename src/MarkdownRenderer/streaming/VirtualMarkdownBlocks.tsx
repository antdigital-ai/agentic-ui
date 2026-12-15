import React, {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  MarkdownBlockPiece,
  type MarkdownBlockPieceProps,
} from './MarkdownBlockPiece';
import { useShallowMemo } from './useShallowMemo';

export const VIRTUAL_THRESHOLD = 256;
const PAGE_SIZE = 12;
const ESTIMATED_HEIGHT = PAGE_SIZE * 40;
const useBrowserLayoutEffect =
  typeof window === 'undefined' ? useEffect : useLayoutEffect;

interface Props extends Pick<
  MarkdownBlockPieceProps,
  'processor' | 'components' | 'streaming'
> {
  blocks: string[];
}

// Keep page and block keys stable across tail promotion and window changes.
function Page({
  index,
  blocks,
  processor,
  components,
  streaming,
}: Props & { index: number }) {
  const start = index * PAGE_SIZE;
  const sources = useShallowMemo(blocks.slice(start, start + PAGE_SIZE));
  const last = start + sources.length === blocks.length;
  return useMemo(
    () => (
      <div data-markdown-page={index} style={{ display: 'flow-root' }}>
        {sources.map((blockSource, offset) => (
          <MarkdownBlockPiece
            key={offset}
            blockSource={blockSource}
            variant={last && offset === sources.length - 1 ? 'tail' : 'sealed'}
            processor={processor}
            components={components}
            streaming={streaming}
          />
        ))}
      </div>
    ),
    [sources, index, last, processor, components, streaming],
  );
}

function pageAt(offsets: number[], y: number) {
  let low = 0;
  let high = offsets.length - 1;
  while (low + 1 < high) {
    const mid = Math.floor((low + high) / 2);
    if (offsets[mid] <= y) low = mid;
    else high = mid;
  }
  return low;
}

function scrollContainer(node: HTMLElement) {
  const doc = node.ownerDocument;
  for (let parent = node.parentElement; parent; parent = parent.parentElement) {
    if (
      parent.scrollHeight > parent.clientHeight &&
      /auto|scroll|overlay/.test(
        doc.defaultView!.getComputedStyle(parent).overflowY,
      )
    ) {
      return parent;
    }
  }
  return doc.scrollingElement ?? doc.documentElement;
}

interface WindowRange {
  start: number;
  end: number;
  anchor?: {
    page: number;
    scrollTop: number;
    container: Element;
    atBottom: boolean;
  };
}

/** Window whole Markdown blocks inside the host's existing scroll container. */
export function VirtualMarkdownBlocks(props: Props) {
  const root = useRef<HTMLDivElement>(null);
  const count = Math.ceil(props.blocks.length / PAGE_SIZE);
  const [heights, setHeights] = useState<number[]>([]);
  const offsets = useMemo(() => {
    const result = [0];
    for (let i = 0; i < count; i++) {
      result.push(result[i] + (heights[i] ?? ESTIMATED_HEIGHT));
    }
    return result;
  }, [count, heights]);

  const [range, setRange] = useState<WindowRange>({ start: 0, end: 2 });
  const end = Math.min(range.end, count);
  const start = Math.min(range.start, end - 1);

  useBrowserLayoutEffect(() => {
    const node = root.current!;
    const view = node.ownerDocument.defaultView!;
    const container = scrollContainer(node);
    let frame: number | undefined;
    const update = () => {
      frame = undefined;
      const rect = node.getBoundingClientRect();
      const viewport =
        container === node.ownerDocument.scrollingElement
          ? { top: 0, bottom: view.innerHeight }
          : container.getBoundingClientRect();
      // A different message can be scrolling in the same chat. Offscreen
      // documents must never adjust the shared scroll position.
      if (rect.bottom < viewport.top || rect.top > viewport.bottom) return;
      const page = pageAt(offsets, Math.max(0, viewport.top) - rect.top);
      const first = Math.max(0, page - 1);
      const bottom = Math.min(viewport.bottom, view.innerHeight) - rect.top;
      const limit = Math.min(
        count,
        Math.max(page, pageAt(offsets, bottom)) + 2,
      );
      const scrollTop = container.scrollTop;
      const atBottom =
        limit === count &&
        scrollTop > 0 &&
        container.scrollHeight - container.clientHeight - scrollTop < 2;
      setRange((prev) =>
        prev.start === first && prev.end === limit
          ? prev
          : {
              start: first,
              end: limit,
              anchor: { page, scrollTop, container, atBottom },
            },
      );
    };
    const schedule = () => {
      if (frame === undefined) frame = view.requestAnimationFrame(update);
    };
    update();
    view.addEventListener('scroll', schedule, true);
    view.addEventListener('resize', schedule);
    const intersection =
      typeof IntersectionObserver === 'function'
        ? new IntersectionObserver(schedule)
        : undefined;
    intersection?.observe(node);
    const resize =
      typeof ResizeObserver === 'function' &&
      container !== node.ownerDocument.scrollingElement
        ? new ResizeObserver(schedule)
        : undefined;
    resize?.observe(container);
    return () => {
      view.removeEventListener('scroll', schedule, true);
      view.removeEventListener('resize', schedule);
      intersection?.disconnect();
      resize?.disconnect();
      if (frame !== undefined) view.cancelAnimationFrame(frame);
    };
  }, [count, offsets]);

  useBrowserLayoutEffect(() => {
    const node = root.current!;
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver((entries) => {
      setHeights((previous) => {
        let next = previous;
        for (const { target, contentRect } of entries) {
          const index = Number((target as HTMLElement).dataset.markdownPage);
          const height = contentRect.height;
          if (!height || previous[index] === height) continue;
          if (next === previous) next = previous.slice(0, count);
          next[index] = height;
        }
        return next;
      });
    });
    for (const page of node.children) observer.observe(page);
    return () => observer.disconnect();
  }, [start, end, count]);

  // On a jump, estimated pages above the first visible one become real DOM.
  // Keep that page (or the end of the document) anchored across the commit.
  useBrowserLayoutEffect(() => {
    const node = root.current!;
    if (!range.anchor) return;
    const { container, scrollTop, page, atBottom } = range.anchor;
    if (atBottom) {
      container.scrollTop = container.scrollHeight;
    } else if (scrollTop > 0 && page >= start && page < end) {
      const element = node.children[page - start];
      const actual =
        element.getBoundingClientRect().top - node.getBoundingClientRect().top;
      container.scrollTop = scrollTop + actual - offsets[page];
    }
  }, [range]);

  const pages = [];
  for (let index = start; index < end; index++) {
    pages.push(<Page key={index} index={index} {...props} />);
  }
  return (
    <div
      ref={root}
      style={{
        paddingTop: offsets[start],
        paddingBottom: offsets[count] - offsets[end],
      }}
    >
      {pages}
    </div>
  );
}
