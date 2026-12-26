import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Bubble } from '../../Bubble/Bubble';
import { I18nContext, enLabels } from '../../I18n';
import { ToolUseBar, type ToolCall } from '../../ToolUseBar';
import type { MessageBubbleData } from '../../Types';
import {
  ActionList,
  CopyAction,
  FlowDecisionCard,
  FlowNotice,
} from '../Actions';
import { Changes, ToolProgress } from '../Details';
import { FlowFold, useHeightMotion } from '../motion';
import type { ConversationFlowConfig, FlowStep } from '../types';
import { groupTitle, toolTitle } from '../utils';

vi.mock('copy-to-clipboard', () => ({ default: vi.fn(() => true) }));

const call = (
  id: string,
  kind: FlowStep['kind'],
  flow: Partial<FlowStep> = {},
): ToolCall => ({
  id,
  toolName: '',
  toolTarget: id,
  status: 'success',
  flow: { kind, purpose: '核对文档', ...flow },
});

const message = (
  flow: ConversationFlowConfig = {},
  other: Partial<MessageBubbleData> = {},
): MessageBubbleData => ({
  id: 'reply',
  role: 'assistant',
  content: '回答',
  isFinished: true,
  createAt: 1,
  updateAt: 259001,
  extra: { flow },
  ...other,
});

function HeightProbe({ revision, enabled = true }: { revision: string; enabled?: boolean }) {
  const ref = useHeightMotion<HTMLDivElement>(revision, enabled);
  return (
    <div ref={ref} data-testid="height-probe">
      {revision}
    </div>
  );
}

describe('conversation flow coverage', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  describe('motion', () => {
    let height = 40;
    let finish: (() => void) | undefined;
    let animate: ReturnType<typeof vi.fn>;

    beforeEach(() => {
      height = 40;
      finish = undefined;
      animate = vi.fn(function mockAnimate(this: HTMLElement) {
        const animation = {
          cancel: vi.fn(),
          onfinish: null as (() => void) | null,
        };
        Object.defineProperty(animation, 'onfinish', {
          configurable: true,
          get() {
            return null;
          },
          set(handler: (() => void) | null) {
            if (handler) finish = handler;
          },
        });
        return animation;
      });
      HTMLElement.prototype.animate = animate as typeof HTMLElement.prototype.animate;
      vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
        () =>
          ({
            height,
            width: 100,
            top: 0,
            left: 0,
            bottom: height,
            right: 100,
            x: 0,
            y: 0,
            toJSON() {},
          }) as DOMRect,
      );
      vi.spyOn(window, 'matchMedia').mockReturnValue({
        matches: false,
        media: '(prefers-reduced-motion: reduce)',
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      } as MediaQueryList);
      vi.spyOn(window, 'getComputedStyle').mockReturnValue({
        opacity: '0.4',
      } as CSSStyleDeclaration);
    });

    it('animates FlowFold open and close when height changes', () => {
      height = 80;
      const { rerender, unmount } = render(
        <FlowFold open>{() => <div>fold body</div>}</FlowFold>,
      );
      expect(screen.getByText('fold body')).toBeVisible();
      // Keep measured height high while closing so from/to differ.
      rerender(<FlowFold open={false}>fold body</FlowFold>);
      expect(animate).toHaveBeenCalled();
      act(() => finish?.());
      rerender(
        <FlowFold open keepMounted>
          fold body
        </FlowFold>,
      );
      expect(animate).toHaveBeenCalledTimes(2);
      act(() => finish?.());
      unmount();
    });

    it('cancels an in-flight fold animation before starting another', () => {
      height = 80;
      const { rerender } = render(<FlowFold open>body</FlowFold>);
      rerender(<FlowFold open={false}>body</FlowFold>);
      const first = animate.mock.results[0]?.value as {
        cancel: ReturnType<typeof vi.fn>;
      };
      expect(first).toBeTruthy();
      // Re-open while the close animation is still pending: same measured
      // height skips a second tween, but still cancels and reads opacity.
      rerender(<FlowFold open>body</FlowFold>);
      expect(first.cancel).toHaveBeenCalled();
      expect(window.getComputedStyle).toHaveBeenCalled();
    });

    it('animates height revisions and tracks ResizeObserver updates', () => {
      let observerCb: ResizeObserverCallback | undefined;
      const disconnect = vi.fn();
      vi.stubGlobal(
        'ResizeObserver',
        class {
          constructor(cb: ResizeObserverCallback) {
            observerCb = cb;
          }
          observe = vi.fn();
          unobserve = vi.fn();
          disconnect = disconnect;
        },
      );
      const { rerender, unmount } = render(<HeightProbe revision="a" />);
      expect(HTMLElement.prototype.getBoundingClientRect).not.toHaveBeenCalled();
      observerCb?.(
        [{ contentRect: { height } } as ResizeObserverEntry],
        {} as ResizeObserver,
      );
      height = 120;
      rerender(<HeightProbe revision="b" />);
      expect(animate).toHaveBeenCalled();
      act(() => finish?.());
      act(() => {
        observerCb?.(
          [
            {
              contentRect: { height: 140 } as DOMRectReadOnly,
            } as ResizeObserverEntry,
          ],
          {} as ResizeObserver,
        );
      });
      height = 180;
      rerender(<HeightProbe revision="c" />);
      expect(animate).toHaveBeenCalledTimes(2);
      unmount();
      expect(disconnect).toHaveBeenCalled();
    });

    it('skips animation when reduced motion or data-motion=false', () => {
      vi.spyOn(window, 'matchMedia').mockReturnValue({
        matches: true,
        media: '(prefers-reduced-motion: reduce)',
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      } as MediaQueryList);
      const { rerender } = render(
        <div data-motion="false">
          <FlowFold open>body</FlowFold>
        </div>,
      );
      height = 0;
      rerender(
        <div data-motion="false">
          <FlowFold open={false}>body</FlowFold>
        </div>,
      );
      expect(animate).not.toHaveBeenCalled();
      expect(HTMLElement.prototype.getBoundingClientRect).not.toHaveBeenCalled();
    });
  });

  it('covers english and chinese tool title branches used by groups', () => {
    expect(toolTitle(call('*.ts', 'glob'), true)).toBe('Done · Find TS files');
    expect(toolTitle(call('docs-*', 'glob'), false)).toBe(
      '已查找以 docs- 开头的文件',
    );
    expect(toolTitle(call('README', 'glob'), true)).toBe('Done · Find README');
    expect(toolTitle(call('TODO', 'grep'), false)).toBe(
      '已在 文件 中搜索“TODO”',
    );
    expect(
      toolTitle(call('^FIX', 'grep', { scope: 'src/' }), true),
    ).toMatch(/Find lines starting with FIX/);
    expect(
      toolTitle(
        {
          ...call('q', 'search', { sources: [{ title: 'A' }] }),
          status: 'success',
        },
        true,
      ),
    ).toBe('Found 1 pages');
    expect(
      groupTitle([call('a', 'read'), call('b', 'read')], 'detailed', false),
    ).toBe('读取文件 2 次');
    expect(
      groupTitle([call('a', 'skill'), call('b', 'skill')], 'detailed', true),
    ).toBe('Load skill 2 calls');
  });

  it('copies text, overflows action menus, and maps long option letters', async () => {
    const { unmount: unmountCopy } = render(<CopyAction text="payload" />);
    fireEvent.click(screen.getByLabelText('复制'));
    await waitFor(() => expect(screen.getByLabelText('已复制')).toBeTruthy());
    unmountCopy();

    const clicks = Array.from({ length: 4 }, (_, i) => ({
      key: `a${i}`,
      label: `动作${i}`,
      onClick: vi.fn(),
      receipt: `完成${i}`,
      primary: i === 3,
    }));
    const { unmount: unmountActions } = render(
      <ActionList actions={clicks} />,
    );
    fireEvent.click(screen.getByRole('button', { name: /更\s*多/ }));
    fireEvent.click(await screen.findByText('动作0'));
    await screen.findByText('完成0');
    unmountActions();

    render(
      <FlowDecisionCard
        decision={{
          type: 'question',
          title: '多选项',
          options: Array.from({ length: 27 }, (_, i) => `选项${i}`),
          onDecision: vi.fn(),
        }}
      />,
    );
    expect(screen.getByText('AA')).toBeTruthy();
  });

  it('renders change rows without diffs, poster previews and non-video retries', async () => {
    const onClick = vi.fn();
    const onRetry = vi.fn();
    render(
      <Changes
        changes={[
          { name: 'plain.ts', added: 1, removed: 0 },
          { name: 'click.ts', added: 2, removed: 1, onClick },
        ]}
      />,
    );
    fireEvent.click(screen.getByText('2 个文件已更改'));
    fireEvent.click(screen.getByText(/click\.ts/));
    expect(onClick).toHaveBeenCalledOnce();

    render(
      <ToolUseBar
        tools={[
          call('clip', 'generate-video', {
            media: [
              {
                name: '预览',
                type: 'video',
                url: '/clip.mp4',
                poster: 'https://example.org/poster.png',
              },
            ],
          }),
          {
            ...call('file', 'read', { onRetry }),
            status: 'error',
            errorMessage: '失败',
          },
        ]}
        expandedKeys={['clip', 'file']}
      />,
    );
    expect(screen.getByAltText('')).toHaveAttribute(
      'src',
      'https://example.org/poster.png',
    );
    fireEvent.click(screen.getByRole('button', { name: /重\s*试/ }));
    await waitFor(() => expect(onRetry).toHaveBeenCalledOnce());
  });

  it('shows generating progress for image and video tools', () => {
    const { rerender } = render(
      <ToolProgress
        tool={{
          ...call('img', 'generate-image', { progress: 42 }),
          status: 'loading',
        }}
      />,
    );
    expect(screen.getByRole('progressbar', { name: '生成中' })).toHaveAttribute(
      'aria-valuenow',
      '42',
    );
    rerender(
      <ToolProgress
        tool={{
          ...call('vid', 'generate-video', { progress: 8 }),
          status: 'loading',
        }}
      />,
    );
    expect(screen.getByText('8%')).toBeTruthy();
  });

  it('covers message rows, active toggles, thinking previews and fetch tickers', () => {
    vi.useFakeTimers();
    try {
      const onActiveKeysChange = vi.fn();
      const loadingFetch = {
        ...call('page', 'fetch', {
          sources: [
            { title: '站点', summary: '摘要一', icon: <span>I</span> },
            { title: '下一站', summary: '摘要二' },
          ],
        }),
        status: 'loading' as const,
      };
      const tools = [
        {
          ...call('summary', 'message'),
          type: 'summary' as const,
          content: '摘要内容',
        },
        {
          ...call('think', 'thinking'),
          content: '第一行\n最新想法',
        },
        loadingFetch,
        call('planish', 'plan', {
          tasks: [
            { title: '一步', status: 'done' },
            { title: '二步', status: 'pending' },
          ],
        }),
        {
          ...call('broken', 'tool', { purpose: undefined }),
          toolName: 'Custom',
          status: 'error' as const,
        },
        call('a', 'read'),
        { ...call('b', 'command'), status: 'loading' as const },
      ];
      const { rerender, unmount } = render(
        <ToolUseBar
          tools={tools}
          density="detailed"
          activeKeys={['broken']}
          onActiveKeysChange={onActiveKeysChange}
        />,
      );
      expect(screen.getByText('摘要内容')).toBeTruthy();
      expect(screen.getByText('最新想法')).toBeTruthy();
      expect(screen.getByText('1/2')).toBeTruthy();
      expect(screen.getByText('失败')).toBeTruthy();
      expect(screen.getByText('摘要一')).toBeTruthy();
      fireEvent.click(
        screen.getByText('Custom broken').closest('[role=button]')!,
      );
      expect(onActiveKeysChange).toHaveBeenCalledWith([]);
      fireEvent.keyDown(
        screen.getByText('Custom broken').closest('[role=button]')!,
        { key: 'Enter', isComposing: true },
      );
      expect(onActiveKeysChange).toHaveBeenCalledTimes(1);
      rerender(
        <ToolUseBar
          tools={[
            call('a', 'read'),
            { ...call('b', 'read'), status: 'loading' as const },
            { ...call('c', 'thinking'), status: 'loading' as const },
          ]}
          density="balanced"
        />,
      );
      act(() => vi.advanceTimersByTime(2500));
      expect(screen.getByText('正在读取 b')).toBeTruthy();
      unmount();
    } finally {
      vi.useRealTimers();
    }
  });

  it('covers english progress labels, worktree creation and edit cancel', async () => {
    const onCreate = vi.fn();
    const onEdit = vi.fn();
    const provider = { language: 'en-US' as const, locale: enLabels };
    const { rerender, unmount } = render(
      <I18nContext.Provider value={provider}>
        <Bubble
          originData={message(
            {
              tools: [
                call('授权', 'tool', {
                  decision: { type: 'command', title: 'Allow access' },
                }),
              ],
            },
            { isFinished: false, content: '', updateAt: Date.now() },
          )}
        />
      </I18nContext.Provider>,
    );
    expect(screen.getByText(/Waiting for approval/)).toBeVisible();
    rerender(
      <I18nContext.Provider value={provider}>
        <Bubble
          originData={message(
            {
              progress: 'tokens',
              tokens: 1200,
              tips: ['Working'],
            },
            { isFinished: false, content: '', updateAt: Date.now() - 5000 },
          )}
        />
      </I18nContext.Provider>,
    );
    expect(screen.getByText(/1,200 Token/)).toBeTruthy();
    rerender(
      <I18nContext.Provider value={provider}>
        <Bubble
          originData={message({
            worktree: {
              destinations: [{ id: '1', name: 'main' }],
              current: '1',
              onSwitch: vi.fn(),
              onCreate,
            },
          })}
        />
      </I18nContext.Provider>,
    );
    fireEvent.click(screen.getByLabelText('Switch worktree'));
    fireEvent.click(await screen.findByText('New worktree'));
    await screen.findByText('Worktree created');
    expect(onCreate).toHaveBeenCalledOnce();
    unmount();

    render(
      <I18nContext.Provider value={provider}>
        <Bubble
          originData={message(
            { onEdit },
            { id: 'question', role: 'user', content: '提问' },
          )}
        />
      </I18nContext.Provider>,
    );
    fireEvent.click(screen.getByLabelText('Edit'));
    expect(screen.getByRole('textbox')).toHaveValue('提问');
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('textbox')).toBeNull();
  });

  it('renders flow avatar progress and file map width for conversation flows', () => {
    const fileMap = new Map([
      [
        'note.md',
        {
          name: 'note.md',
          url: '/note.md',
          type: 'markdown',
          status: 'done' as const,
          uuid: '1',
          size: 1,
        },
      ],
    ]);
    const { container } = render(
      <Bubble
        avatar={{ title: '助手' }}
        originData={message(
          { progress: 'avatar' },
          {
            isFinished: false,
            content: '',
            updateAt: Date.now(),
            fileMap,
          },
        )}
      />,
    );
    expect(container.querySelector('[data-flow-avatar=active]')).toBeTruthy();
    expect(
      container.querySelector('[data-testid=message-after]'),
    ).toHaveStyle({ width: '100%' });
  });

  it('surfaces non-Error action failures and toast copy controls', async () => {
    render(
      <FlowNotice
        variant="toast"
        description="clipboard text"
        duration={5000}
        actions={[
          {
            key: 'boom',
            label: '触发失败',
            onClick: () => {
              throw 'raw-fail';
            },
          },
        ]}
      />,
    );
    fireEvent.click(screen.getByLabelText('复制'));
    await waitFor(() => expect(screen.getByLabelText('已复制')).toBeTruthy());
    fireEvent.click(screen.getByText('触发失败'));
    await screen.findByText('操作失败，请重试');
  });

  it('hides early bottom progress while tools run and saves knowledge drafts', async () => {
    const onSave = vi.fn();
    const { rerender } = render(
      <Bubble
        originData={message(
          {
            tools: [{ ...call('busy', 'read'), status: 'loading' }],
          },
          { isFinished: false, content: '', updateAt: Date.now() },
        )}
      />,
    );
    expect(screen.queryByText('任务仍在处理中…')).toBeNull();
    rerender(
      <Bubble
        originData={message({
          knowledge: {
            destinations: [
              { id: 'kb', name: '资料库' },
              { id: 'kb2', name: '备份库' },
            ],
            onSave,
          },
        })}
      />,
    );
    fireEvent.click(screen.getByLabelText('保存至知识库'));
    const dialog = await screen.findByRole('dialog');
    const name = within(dialog).getByRole('textbox');
    fireEvent.change(name, { target: { value: '新资料' } });
    fireEvent.mouseDown(within(dialog).getByRole('combobox'));
    fireEvent.click(await screen.findByText('备份库'));
    fireEvent.click(within(dialog).getByRole('button', { name: /取\s*消|Cancel/i }));
    expect(onSave).not.toHaveBeenCalled();
  });

  it('cycles latest titles in balanced groups and shows task counts on steps', () => {
    vi.useFakeTimers();
    try {
      render(
        <ToolUseBar
          tools={[
            call('a', 'read'),
            { ...call('b', 'read'), status: 'loading' },
            { ...call('c', 'read'), status: 'loading' },
            call('todo', 'tool', {
              purpose: undefined,
              tasks: [
                { title: 'x', status: 'done' },
                { title: 'y', status: 'pending' },
              ],
            }),
          ]}
          density="balanced"
        />,
      );
      expect(screen.getByText('1/2')).toBeTruthy();
      act(() => vi.advanceTimersByTime(2300));
      expect(screen.getByText('正在读取 b')).toBeTruthy();
      act(() => vi.advanceTimersByTime(2300));
      expect(screen.getByText('正在读取 c')).toBeTruthy();
    } finally {
      vi.useRealTimers();
    }
  });
});
