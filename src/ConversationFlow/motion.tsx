import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';

const useLayout = typeof window === 'undefined' ? useEffect : useLayoutEffect;
const easing = 'cubic-bezier(.32, .05, .2, 1)';

function canAnimate(node: HTMLElement) {
  return (
    typeof node.animate === 'function' &&
    !node.closest('[data-motion=false]') &&
    !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  );
}

interface FlowFoldProps {
  open: boolean;
  keepMounted?: boolean;
  /** When a turn ends the whole message animates as a single region. */
  active?: boolean;
  children: React.ReactNode | (() => React.ReactNode);
}

/** Keep the outgoing DOM during a fold. Never scale text or raster images. */
export function FlowFold({
  open,
  keepMounted,
  active,
  children,
}: FlowFoldProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [present, setPresent] = useState(open);
  const [visited, setVisited] = useState(open);
  const last = useRef(open);
  const previousActive = useRef(active);
  const motion = useRef<Animation | undefined>(undefined);

  useLayout(() => {
    const node = ref.current;
    const turnChanged = previousActive.current !== active;
    previousActive.current = active;
    if (!node || open === last.current) return;
    last.current = open;
    if (open) {
      setVisited(true);
      setPresent(true);
      node.removeAttribute('inert');
    } else node.setAttribute('inert', '');
    const previous = motion.current;
    const from = previous || !open ? node.getBoundingClientRect().height : 0;
    const opacity = previous
      ? Number(getComputedStyle(node).opacity)
      : open
        ? 0
        : 1;
    previous?.cancel();
    motion.current = undefined;
    // scrollHeight includes the 4px translate of entering rows, which
    // would cause a small snap when the animation returns to auto height.
    const to = open ? node.getBoundingClientRect().height : 0;
    if (turnChanged || !canAnimate(node) || Math.abs(to - from) < 1) {
      node.hidden = !open;
      setPresent(open);
      return;
    }
    const animation = node.animate(
      [
        { height: from + 'px', opacity, overflow: 'hidden' },
        { height: to + 'px', opacity: open ? 1 : 0, overflow: 'hidden' },
      ],
      { duration: 250, easing, fill: 'both' },
    );
    motion.current = animation;
    animation.onfinish = () => {
      if (motion.current !== animation) return;
      node.hidden = !open;
      motion.current = undefined;
      animation.cancel();
      setPresent(open);
    };
  }, [open, active]);
  useLayout(() => () => motion.current?.cancel(), []);
  if (!open && !present && !(keepMounted && visited)) return null;
  return (
    <div
      ref={ref}
      data-flow="fold"
      hidden={!open && !present}
      aria-hidden={!open || undefined}
    >
      {typeof children === 'function' ? children() : children}
    </div>
  );
}

/** Smooth discrete replacements (e.g. approval → question), not live typing. */
export function useHeightMotion<T extends HTMLElement>(
  revision: string,
  enabled = true,
) {
  const ref = useRef<T>(null);
  const height = useRef<number | undefined>(undefined);
  const motion = useRef<Animation | undefined>(undefined);
  useLayout(() => {
    const node = ref.current;
    if (!node || !enabled) return;
    const before = motion.current
      ? node.getBoundingClientRect().height
      : height.current;
    motion.current?.cancel();
    motion.current = undefined;
    const after = node.getBoundingClientRect().height;
    height.current = after;
    if (!before || !after || Math.abs(after - before) < 2 || !canAnimate(node))
      return;
    const animation = node.animate(
      [
        { height: before + 'px', overflow: 'hidden' },
        { height: after + 'px', overflow: 'hidden' },
      ],
      { duration: 240, easing },
    );
    motion.current = animation;
    animation.onfinish = () => {
      if (motion.current === animation) motion.current = undefined;
    };
  }, [revision, enabled]);
  useLayout(() => {
    const node = ref.current;
    if (!node || !enabled) return;
    const observer =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(([entry]) => {
            if (!motion.current) height.current = entry.contentRect.height;
          })
        : undefined;
    observer?.observe(node);
    return () => {
      observer?.disconnect();
      motion.current?.cancel();
      motion.current = undefined;
      height.current = undefined;
    };
  }, [enabled]);
  return ref;
}
