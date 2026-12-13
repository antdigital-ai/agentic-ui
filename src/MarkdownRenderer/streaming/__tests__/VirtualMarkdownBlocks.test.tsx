import { act, cleanup, render } from '@testing-library/react';
import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import * as shared from '../../markdownReactShared';
import { useStreamingMarkdownReact } from '../useStreamingMarkdownReact';

function DocumentView({
  content,
  ...options
}: { content: string } & shared.UseMarkdownToReactOptions) {
  return <div>{useStreamingMarkdownReact(content, options)}</div>;
}

const content = Array.from(
  { length: 10000 },
  (_, i) => 'Paragraph ' + i + '.',
).join('\n\n');
const paragraphs = (root: HTMLElement) =>
  root.querySelectorAll('[data-be="paragraph"]');

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it('bounds parsing and mounted DOM across streaming, completion and replacement', () => {
  const parse = vi.spyOn(shared, 'renderMarkdownBlock');
  const { container, rerender } = render(
    <DocumentView content={content} streaming />,
  );
  const first = paragraphs(container)[0];
  expect(first.textContent).toBe('Paragraph 0.');
  expect(parse.mock.calls.length).toBeLessThan(100);
  parse.mockClear();
  rerender(<DocumentView content={content + ' appended'} streaming />);
  expect(parse).not.toHaveBeenCalled();
  rerender(<DocumentView content={content + ' appended'} isFinished />);
  expect(paragraphs(container)[0]).toBe(first);
  expect(paragraphs(container).length).toBeLessThan(100);
  rerender(
    <DocumentView content={content.replace('Paragraph 0.', 'Replacement.')} />,
  );
  expect(paragraphs(container)[0].textContent).toBe('Replacement.');
  expect(paragraphs(container).length).toBeLessThan(100);
  rerender(<DocumentView content="Short." />);
  expect(container.textContent).toBe('Short.');
  expect(container.querySelector('[data-markdown-page]')).toBeNull();
});

it('seeks to the end in a nested scroller, reuses the tail and cancels pending frames', () => {
  let frame: FrameRequestCallback;
  const request = vi
    .spyOn(window, 'requestAnimationFrame')
    .mockImplementation((cb) => {
      frame = cb;
      return 42;
    });
  const cancel = vi.spyOn(window, 'cancelAnimationFrame');
  const scroller = document.createElement('div');
  scroller.style.overflowY = 'auto';
  document.body.appendChild(scroller);
  Object.defineProperties(scroller, {
    clientHeight: { value: 400 },
    scrollHeight: { value: 400000 },
  });
  vi.spyOn(scroller, 'getBoundingClientRect').mockReturnValue({
    top: 0,
    bottom: 400,
  } as DOMRect);
  const { container, rerender, unmount } = render(
    <DocumentView content={content} streaming />,
    { container: scroller },
  );
  const node = container.querySelector('[data-markdown-page]')!.parentElement!;
  vi.spyOn(node, 'getBoundingClientRect').mockImplementation(
    () => ({ top: -scroller.scrollTop }) as DOMRect,
  );
  const scroll = () => scroller.dispatchEvent(new Event('scroll'));
  scroller.scrollTop = 399600;
  scroll();
  scroll();
  expect(request).toHaveBeenCalledTimes(1);
  act(() => frame(0));
  expect(container.textContent).toContain('Paragraph 9999.');
  expect(container.textContent).not.toContain('Paragraph 0.');
  const tail = Array.from(paragraphs(container)).at(-1);
  rerender(<DocumentView content={content + ' updated'} streaming />);
  expect(tail?.textContent).toBe('Paragraph 9999. updated');
  scroller.scrollTop = 0;
  scroll();
  act(() => frame(0));
  expect(container.textContent).toContain('Paragraph 0.');
  expect(container.textContent).not.toContain('Paragraph 9999.');
  scroll();
  unmount();
  expect(cancel).toHaveBeenCalledWith(42);
});

it('retains measured heights when pages leave the window', () => {
  let measure: ResizeObserverCallback;
  const disconnect = vi.fn();
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(private callback: ResizeObserverCallback) {}
      observe(element: Element) {
        if (element.hasAttribute('data-markdown-page')) measure = this.callback;
      }
      disconnect = disconnect;
    },
  );
  let frame: FrameRequestCallback;
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
    frame = cb;
    return 1;
  });
  const { container, unmount } = render(<DocumentView content={content} />);
  const page = container.querySelector('[data-markdown-page]')!;
  const node = page.parentElement!;
  act(() =>
    measure(
      [{ target: page, contentRect: { height: 1500 } } as ResizeObserverEntry],
      {} as ResizeObserver,
    ),
  );
  vi.spyOn(node, 'getBoundingClientRect').mockReturnValue({
    top: -2500,
  } as DOMRect);
  window.dispatchEvent(new Event('resize'));
  act(() => frame(0));
  expect(parseFloat(node.style.paddingTop)).toBe(1500 + 480);
  unmount();
  expect(disconnect).toHaveBeenCalled();
});

it('keeps complete DOM available for consumers that opt out', () => {
  const text = content.split('\n\n', 300).join('\n\n');
  const { container } = render(
    <DocumentView content={text} isFinished virtual={false} />,
  );
  expect(paragraphs(container)).toHaveLength(300);
});
