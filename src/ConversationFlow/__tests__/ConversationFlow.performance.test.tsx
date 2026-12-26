import { act, fireEvent, render, screen } from '@testing-library/react';
import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { ToolUseBar, type ToolCall } from '../../ToolUseBar';
import { FlowMessage } from '../FlowMessage';
import * as flowTools from '../FlowTools';
import * as utils from '../utils';

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

const read = (id: string): ToolCall => ({
  id,
  toolName: '',
  toolTarget: id,
  flow: { kind: 'read' },
  status: 'loading',
});

function turn(tools: ToolCall[], tokens: number) {
  return (
    <FlowMessage
      bubble={{}}
      message={{
        id: 'reply',
        role: 'assistant',
        content: String(tokens),
        createAt: 1,
        updateAt: Date.now(),
        isFinished: false,
      }}
      flow={{ tools, progress: 'tokens', tokens }}
    >
      <p>正文 {tokens}</p>
    </FlowMessage>
  );
}

it('reuses the tool list across streamed text and token updates', () => {
  const group = vi.spyOn(utils, 'groupTools');
  const list = vi.spyOn(flowTools, 'FlowTools');
  const tools = Array.from({ length: 100 }, (_, i) => read(String(i)));
  tools.push({ ...read('receipt'), status: 'success', flow: { kind: 'loop' } });
  const { rerender } = render(turn(tools, 0));
  for (let i = 1; i <= 20; i++) rerender(turn(tools, i));
  expect(screen.getByText('正文 20')).toBeVisible();
  expect(screen.getByText('20 Token')).toBeVisible();
  expect(group).toHaveBeenCalledTimes(1);
  expect(list).toHaveBeenCalledTimes(1);
  rerender(turn([...tools, read('new')], 21));
  expect(screen.getByText(/101 次/)).toBeVisible();
  expect(group).toHaveBeenCalledTimes(2);
  expect(list).toHaveBeenCalledTimes(2);
});

it('only updates the changed child of an expanded group and uses current expansion keys', () => {
  const title = vi.spyOn(utils, 'toolTitle');
  const tools = Array.from({ length: 100 }, (_, i) => ({
    ...read(String(i)),
    content: 'output ' + i,
  }));
  const onExpandedKeysChange = vi.fn();
  const props = {
    density: 'compact' as const,
    defaultExpandedKeys: ['group:0'],
    onExpandedKeysChange,
  };
  const { rerender } = render(<ToolUseBar tools={tools} {...props} />);
  expect(title).toHaveBeenCalledTimes(100);
  title.mockClear();
  const next = tools.slice();
  next[99] = { ...next[99], status: 'success' };
  rerender(<ToolUseBar tools={next} {...props} />);
  expect(screen.getByText('已读取 99')).toBeVisible();
  expect(title).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByText('正在读取 1'));
  fireEvent.click(screen.getByText('正在读取 2'));
  expect(onExpandedKeysChange).toHaveBeenLastCalledWith(
    ['group:0', '1', '2'],
    [],
  );
  expect(screen.getByText('output 1')).toBeVisible();
  expect(screen.getByText('output 2')).toBeVisible();
});

it('sums complete edit groups and avoids partial or mixed totals', () => {
  const edit = (name: string): ToolCall => ({
    ...read(name),
    status: 'success',
    flow: { kind: 'edit', change: { name, added: 2, removed: 1 } },
  });
  const { container, rerender } = render(
    <ToolUseBar tools={[edit('a'), edit('b')]} />,
  );
  expect(screen.getByText('+4')).toBeVisible();
  expect(screen.getByText('-2')).toBeVisible();
  rerender(
    <ToolUseBar
      tools={[edit('a'), { ...edit('b'), flow: { kind: 'edit' } }]}
    />,
  );
  expect(container.querySelector('[data-flow=counts]')).toBeNull();
  const mixed: ToolCall[] = [edit('a'), read('b')].map((tool) => ({
    ...tool,
    flow: { ...tool.flow!, groupKey: 'review' },
  }));
  rerender(<ToolUseBar tools={mixed} />);
  expect(screen.getByText('调用工具 2 次')).toBeVisible();
  expect(container.querySelector('[data-flow=counts]')).toBeNull();
  expect(utils.groupTitle(mixed, 'compact', true)).toBe('2 tool calls');
});

it('keeps explicit intent separate from implicit families and site boundaries', () => {
  const tools: ToolCall[] = [
    read('first'),
    { ...read('second'), flow: { kind: 'command', purpose: 'read' } },
    { ...read('third'), flow: { kind: 'browser', scope: 'site A' } },
    { ...read('fourth'), flow: { kind: 'browser', scope: 'site B' } },
  ];
  expect(utils.groupTools(tools, 'balanced')).toHaveLength(4);
});

it('shares a clock, suspends it in background tabs and catches up on return', () => {
  vi.useFakeTimers();
  const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
  function Clock() {
    return <time>{utils.useClock(true)}</time>;
  }
  const { unmount } = render(
    <>
      <Clock />
      <Clock />
    </>,
  );
  expect(vi.getTimerCount()).toBe(1);
  hidden.mockReturnValue(true);
  fireEvent(document, new Event('visibilitychange'));
  expect(vi.getTimerCount()).toBe(0);
  act(() => vi.advanceTimersByTime(5700));
  hidden.mockReturnValue(false);
  fireEvent(document, new Event('visibilitychange'));
  expect(screen.getAllByText(String(Date.now()))).toHaveLength(2);
  unmount();
  expect(vi.getTimerCount()).toBe(0);
});

it('stops cycling a retained process while collapsed', () => {
  vi.useFakeTimers();
  const { container } = render(turn([read('a'), read('b')], 0));
  const toggle = screen.getByRole('button', { name: /正在处理/ });
  const latest = () =>
    container.querySelector('[data-flow=latest] [aria-hidden=false]');
  expect(latest()).toHaveTextContent('正在读取 b');
  fireEvent.click(toggle);
  act(() => vi.advanceTimersByTime(2300));
  expect(latest()).toHaveTextContent('正在读取 b');
  fireEvent.click(toggle);
  act(() => vi.advanceTimersByTime(2300));
  expect(latest()).toHaveTextContent('正在读取 a');
});

it('stops the detailed preview timer after the last source', () => {
  vi.useFakeTimers();
  const { rerender } = render(<ToolUseBar tools={[]} />);
  const timers = vi.getTimerCount();
  rerender(
    <ToolUseBar
      density="detailed"
      tools={[
        {
          ...read('page'),
          flow: {
            kind: 'fetch',
            sources: [{ title: 'first' }, { title: 'last' }],
          },
        },
      ]}
    />,
  );
  expect(screen.getByText('first')).toBeVisible();
  act(() => vi.advanceTimersByTime(2000));
  expect(screen.getByText('last')).toBeVisible();
  expect(vi.getTimerCount()).toBe(timers);
});

it('suspends a preview when reduced motion changes or the page is hidden', () => {
  vi.useFakeTimers();
  const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
  const media = window.matchMedia('(prefers-reduced-motion: reduce)');
  const events = new EventTarget();
  let reduced = false;
  vi.spyOn(window, 'matchMedia').mockReturnValue({
    ...media,
    get matches() {
      return reduced;
    },
    addEventListener: events.addEventListener.bind(events),
    removeEventListener: events.removeEventListener.bind(events),
  });
  const { container } = render(<ToolUseBar tools={[read('a'), read('b')]} />);
  const latest = () =>
    container.querySelector('[data-flow=latest] [aria-hidden=false]');
  reduced = true;
  act(() => {
    events.dispatchEvent(new Event('change'));
  });
  act(() => vi.advanceTimersByTime(2300));
  expect(latest()).toHaveTextContent('正在读取 b');
  reduced = false;
  act(() => {
    events.dispatchEvent(new Event('change'));
  });
  hidden.mockReturnValue(true);
  fireEvent(document, new Event('visibilitychange'));
  act(() => vi.advanceTimersByTime(2300));
  expect(latest()).toHaveTextContent('正在读取 b');
  hidden.mockReturnValue(false);
  fireEvent(document, new Event('visibilitychange'));
  act(() => vi.advanceTimersByTime(2300));
  expect(latest()).toHaveTextContent('正在读取 a');
});
