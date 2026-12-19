import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Bubble } from '../../Bubble/Bubble';
import { BubbleList } from '../../Bubble/List';
import { I18nContext, enLabels } from '../../I18n';
import { ToolUseBar, type ToolCall } from '../../ToolUseBar';
import type { MessageBubbleData } from '../../Types';
import { FlowDecisionCard, FlowNotice } from '../Actions';
import type { ConversationFlowConfig, FlowStep } from '../types';
import { formatDuration, groupTools, toolTitle } from '../utils';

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
const read = call('README.md', 'read', { output: '文档内容' });
const command = call('统计', 'command', {
  command: 'git diff --stat',
  output: '2 files changed',
});
afterEach(() => vi.useRealTimers());
describe('conversation flow', () => {
  it('only retries failed videos after approval and hides retry in history', async () => {
    const onRetry = vi.fn();
    const tools = [
      {
        ...call('movie', 'generate-video', {
          onRetry,
          retryDescription: '10 积分',
        }),
        status: 'error' as const,
        errorMessage: '生成失败',
      },
    ];
    const { rerender } = render(
      <ToolUseBar tools={tools} expandedKeys={['movie']} />,
    );
    const retry = () => screen.getByRole('button', { name: /重\s*试/ });
    fireEvent.click(retry());
    expect(screen.getByText('10 积分')).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: /拒绝/ }));
    await waitFor(() => expect(retry()).toBeVisible());
    expect(onRetry).not.toHaveBeenCalled();
    fireEvent.click(retry());
    fireEvent.click(screen.getByRole('button', { name: /确认生成/ }));
    await waitFor(() => expect(onRetry).toHaveBeenCalledTimes(1));
    rerender(<ToolUseBar history tools={tools} expandedKeys={['movie']} />);
    expect(screen.queryByRole('button', { name: /重\s*试/ })).toBeNull();
  });

  it('keeps an end receipt even if a turn has no process to disclose', () => {
    const tools = [call('循环已停止', 'loop')];
    const { container } = render(
      <Bubble originData={message({ tools, history: true })} />,
    );
    expect(screen.getByText('循环已停止')).toBeVisible();
    expect(container.querySelector('[data-flow=process]')).toBeNull();
  });
  it('plays the reply through the supplied speech adapter only when enabled', () => {
    const start = vi.fn();
    const useSpeech = vi.fn(() => ({
      isPlaying: false,
      rate: 1,
      setRate: vi.fn(),
      start,
      stop: vi.fn(),
      pause: vi.fn(),
      resume: vi.fn(),
    }));
    const originData = message();
    const { rerender } = render(
      <Bubble originData={originData} useSpeech={useSpeech} />,
    );
    expect(useSpeech).not.toHaveBeenCalled();
    rerender(
      <Bubble originData={originData} shouldShowVoice useSpeech={useSpeech} />,
    );
    fireEvent.click(screen.getByLabelText('语音播报'));
    expect(useSpeech).toHaveBeenCalledWith({ text: '回答', defaultRate: 1 });
    expect(start).toHaveBeenCalledTimes(1);
  });

  it('preserves extraRightRender arguments, wrapping and explicit suppression', () => {
    const originData = message();
    const onReply = vi.fn();
    const extraRightRender = vi.fn((_props, defaults) => (
      <div data-testid="custom-right">{defaults.copy}</div>
    ));
    const extraRender = vi.fn((_props, actions) => (
      <section>{actions}</section>
    ));
    const { rerender } = render(
      <Bubble
        originData={originData}
        onReply={onReply}
        onLike={vi.fn()}
        onDislike={vi.fn()}
        bubbleRenderConfig={{ extraRightRender, extraRender }}
      />,
    );
    expect(extraRightRender).toHaveBeenCalledWith(
      expect.objectContaining({
        bubble: expect.objectContaining({ originData }),
        onReply,
      }),
      expect.objectContaining({
        like: expect.anything(),
        disLike: expect.anything(),
        copy: expect.anything(),
        reply: null,
      }),
    );
    expect(screen.getByTestId('custom-right').closest('section')).toBeTruthy();
    expect(screen.queryByLabelText('赞')).toBeNull();
    rerender(
      <Bubble
        originData={originData}
        bubbleRenderConfig={{ extraRightRender: false }}
      />,
    );
    expect(screen.queryByTestId('custom-right')).toBeNull();
    expect(screen.queryByLabelText('复制')).toBeNull();
    expect(screen.queryByLabelText('赞')).toBeNull();
  });

  it('uses matching decorative icons and preserves custom tool and avatar content', () => {
    const custom = { ...read, icon: <span data-testid="host-icon">R</span> };
    const { container, rerender } = render(
      <Bubble
        avatar={{ title: '助手' }}
        originData={message({ tools: [command], open: true })}
      />,
    );
    const glyph = (name: string) =>
      container.querySelector(`[data-flow-glyph="${name}"]`);
    for (const name of [
      'assistant',
      'command',
      'copy',
      'like',
      'dislike',
      'right',
    ]) {
      expect(glyph(name)).toHaveAttribute('aria-hidden', 'true');
      expect(glyph(name)?.querySelector('svg')).toHaveAttribute(
        'stroke',
        'currentColor',
      );
    }
    rerender(
      <Bubble
        avatar={{ title: '助手', avatar: '🤖' }}
        originData={message({ tools: [custom], open: true })}
      />,
    );
    expect(screen.getByTestId('host-icon')).toHaveTextContent('R');
    expect(screen.getByTestId('bubble-avatar')).toHaveTextContent('🤖');
    expect(glyph('assistant')).toBeNull();
  });
  it.each([
    ['Enter', 'execute', '已确认'],
    ['Escape', 'discard', '已放弃'],
  ])(
    'handles %s on the focused plan and preserves the review',
    async (key, action, label) => {
      const onDecision = vi.fn();
      render(
        <FlowDecisionCard
          decision={{
            type: 'plan',
            title: '发布前检查',
            description: '检查清单',
            onDecision,
          }}
        />,
      );
      const card = screen.getByText('发布前检查').closest('[tabindex]')!;
      fireEvent.keyDown(card, { key, shiftKey: true });
      expect(onDecision).not.toHaveBeenCalled();
      fireEvent.keyDown(card, { key });
      await screen.findByText(label);
      expect(onDecision).toHaveBeenCalledWith(action, undefined);
      expect(screen.getByText('检查清单')).toBeVisible();
      expect(screen.queryAllByRole('button')).toHaveLength(0);
    },
  );

  it('keeps recommendation labels out of submitted answers', async () => {
    const onDecision = vi.fn();
    render(
      <FlowDecisionCard
        decision={{
          type: 'question',
          title: '选择读者',
          options: ['编辑', '开发者'],
          recommendedIndex: 1,
          onDecision,
        }}
      />,
    );
    fireEvent.click(screen.getByRole('radio', { name: /开发者.*推荐/ }));
    fireEvent.click(screen.getByRole('button', { name: /发\s*送/ }));
    await waitFor(() =>
      expect(onDecision).toHaveBeenCalledWith('answer', '开发者'),
    );
  });

  it('keeps the custom answer draft while switching between lettered options', async () => {
    const onDecision = vi.fn();
    render(
      <FlowDecisionCard
        decision={{
          type: 'question',
          title: '选择读者',
          options: ['产品', '设计'],
          onDecision,
        }}
      />,
    );
    const input = screen.getByRole('textbox');
    fireEvent.change(input, { target: { value: '测试同学' } });
    const preset = screen.getByRole('radio', { name: '设计' });
    fireEvent.click(preset);
    expect(preset).toBeChecked();
    await userEvent.click(screen.getByText('C'));
    expect(input).toHaveFocus();
    expect(input).toHaveValue('测试同学');
    expect(preset).not.toBeChecked();
    fireEvent.keyDown(input, { key: 'Enter', shiftKey: true });
    expect(onDecision).not.toHaveBeenCalled();
    fireEvent.keyDown(input, { key: 'Enter' });
    await screen.findByText(/问题澄清/);
    expect(onDecision).toHaveBeenCalledWith('answer', '测试同学');
  });

  it('keeps the flow layout opt-in and avoids a duplicate progress header for an empty turn', () => {
    const { container, rerender } = render(
      <Bubble originData={message({}, { extra: undefined })} />,
    );
    expect(container.querySelector('[data-conversation-flow]')).toBeNull();
    rerender(
      <Bubble
        originData={message(
          {},
          { isFinished: false, updateAt: Date.now(), content: '' },
        )}
      />,
    );
    expect(
      container.querySelector('[data-conversation-flow=assistant]'),
    ).toBeTruthy();
    expect(container.querySelector('[data-flow=process]')).toBeNull();
    expect(screen.getByRole('status')).toBeVisible();
  });

  it('keeps refusal visible after the approval disappears and exposes its detail', () => {
    render(
      <ToolUseBar
        tools={[
          call('授权', 'app', {
            decision: {
              type: 'app',
              title: '访问应用',
              result: { action: 'reject' },
            },
          }),
        ]}
      />,
    );
    fireEvent.click(screen.getByText(/用户已拒绝/));
    expect(screen.getByText(/审批结果/)).toBeVisible();
    expect(screen.queryByText('访问应用')).toBeNull();
  });

  it('formats duration and translates actions without changing supplied labels', () => {
    expect(formatDuration(3659000)).toBe('1h 59s');
    expect(formatDuration(-200)).toBe('0s');
    expect(toolTitle(call('*.md', 'glob'), false)).toBe('已查找 Markdown 文件');
    expect(toolTitle(call('^TODO', 'grep', { scope: 'docs/' }), false)).toBe(
      '已在 docs 中查找以 TODO 开头的行',
    );
    expect(toolTitle({ ...read, toolName: 'Read' }, true)).toBeUndefined();
  });
  it('renders partial search results, safe links, changes, tasks and playable media', () => {
    const open = vi.fn();
    const change = {
      name: 'index.ts',
      added: 1,
      removed: 1,
      diff: '- before\n+ after',
    };
    const tools = [
      {
        ...call('知识库', 'mind', {
          sources: [
            { title: '知识库文档', summary: '摘要', onClick: open },
            { title: '指南', url: 'https://example.org' },
            { title: '不可用', url: 'javascript:alert(1)' },
          ],
        }),
        errorMessage: '部分来源不可用',
      },
      call('生成结果', 'generate-video', {
        progress: 100,
        media: [
          { name: '视频', type: 'video', url: '/preview.mp4' },
          { name: '封面', type: 'image', url: '/image.png' },
        ],
      }),
      call('计划', 'plan', {
        tasks: [
          { title: '准备', status: 'done' },
          { title: '生成', status: 'running' },
          { title: '汇总', status: 'pending' },
          { title: '重试', status: 'error' },
        ],
      }),
      call('index.ts', 'edit', { change }),
      call('无结果', 'search', { sources: [], purpose: '网页搜索' }),
    ];
    render(
      <Bubble
        originData={message({
          defaultOpen: true,
          tools,
          changes: [change],
          sources: [{ title: '指南来源' }],
        })}
      />,
    );
    fireEvent.click(screen.getByText('知识库文档'));
    expect(open).toHaveBeenCalledOnce();
    expect(screen.getByText('指南')).toHaveAttribute(
      'href',
      'https://example.org',
    );
    expect(screen.getByText('不可用').closest('a')).toBeNull();
    expect(screen.getByText('部分来源不可用')).toBeVisible();
    const play = screen.getByRole('button', { name: '播放 视频' });
    expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.click(play);
    const video = within(screen.getByRole('dialog')).getByLabelText('视频');
    expect(video).toHaveAttribute('autoplay');
    expect(video).toHaveAttribute('controls');
    expect(video).toHaveAttribute('src', '/preview.mp4');
    expect(video.parentElement?.querySelector('a[download]')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Close|关\s*闭/i }));
    expect(screen.getByAltText('封面')).toBeTruthy();
    fireEvent.click(screen.getByText('计划'));
    expect(screen.getByText('汇总')).toBeVisible();
    fireEvent.click(screen.getByText('已编辑 index.ts'));
    expect(screen.getAllByText('+ after')[0]).toBeVisible();
    fireEvent.click(screen.getByText('已找到 0 个相关网页'));
    expect(screen.getByText('未找到匹配内容')).toBeVisible();
  });
  it.each([
    ['plan', '执行计划', 'execute', '已确认'],
    ['connection', '连接', 'connect', '已连接'],
    ['recommendation', '添加', 'add', '已添加'],
    ['system', '取消', 'cancel', '已取消'],
  ] as const)(
    'records a %s decision in place',
    async (type, label, key, receipt) => {
      const onDecision = vi.fn();
      render(
        <FlowDecisionCard decision={{ type, title: '选择', onDecision }} />,
      );
      fireEvent.click(
        screen.getByRole('button', {
          name: new RegExp(label.split('').join('\\s*')),
        }),
      );
      await screen.findByText(receipt);
      expect(onDecision).toHaveBeenCalledWith(key, undefined);
    },
  );
  it.each(['website', 'app', 'video'] as const)(
    'handles focused Enter for %s approval only once',
    async (type) => {
      const onDecision = vi.fn();
      const onDecisionChange = vi.fn();
      render(
        <ToolUseBar
          tools={[
            call('授权', 'tool', {
              decision: { type, title: '同意访问', onDecision },
            }),
          ]}
          onDecisionChange={onDecisionChange}
        />,
      );
      const target = screen.getByText('同意访问').closest('[tabindex]')!;
      fireEvent.keyDown(target, { key: 'Enter', isComposing: true });
      expect(onDecision).not.toHaveBeenCalled();
      fireEvent.keyDown(target, { key: 'Enter' });
      fireEvent.keyDown(target, { key: 'Enter' });
      await waitFor(() =>
        expect(onDecisionChange).toHaveBeenCalledWith('授权', {
          action: 'allow',
          answer: undefined,
        }),
      );
      expect(onDecision).toHaveBeenCalledOnce();
      expect(screen.queryByText('同意访问')).toBeNull();
    },
  );
  it('hides transient rows in history, and shows only successful goal receipts', () => {
    const tools = [
      call('创建目标', 'receipt'),
      { ...call('更新失败', 'receipt'), status: 'error' as const },
      { ...call('重连中', 'retry'), status: 'loading' as const },
      call('重连成功', 'retry'),
      call('通知', 'notice'),
      call('结束', 'loop'),
    ];
    const { rerender } = render(<ToolUseBar tools={tools} />);
    expect(screen.queryByText('更新失败')).toBeNull();
    expect(screen.getByText('重连中')).toBeVisible();
    expect(screen.queryByText('重连成功')).toBeNull();
    rerender(<ToolUseBar tools={tools} history />);
    expect(screen.queryByText('重连中')).toBeNull();
    expect(screen.queryByText('通知')).toBeNull();
    expect(screen.getByText('创建目标')).toBeVisible();
    expect(screen.getByText('结束')).toBeVisible();
  });
  it('supports stopped responses and a host continuation action', () => {
    const onReply = vi.fn();
    render(
      <Bubble
        originData={message(
          { background: true },
          { isAborted: true, isFinished: false },
        )}
        onReply={onReply}
      />,
    );
    expect(screen.getByText('之前的任务有新进展')).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: /继\s*续/ }));
    expect(onReply).toHaveBeenCalledWith('继续');
  });
  it('opens a save form and switches worktrees only on selection', async () => {
    const onSave = vi.fn(),
      onSwitch = vi.fn();
    const destinations = [
      { id: '1', name: '本地' },
      { id: '2', name: '文档库' },
    ];
    render(
      <Bubble
        originData={message({
          knowledge: { destinations, onSave },
          worktree: { destinations, current: '1', onSwitch },
        })}
      />,
    );
    fireEvent.click(screen.getByLabelText('切换工作树'));
    fireEvent.click(await screen.findByText('文档库'));
    await screen.findByText('已切换到 文档库');
    expect(onSwitch).toHaveBeenCalledWith('2');
    fireEvent.click(screen.getByLabelText('保存至知识库'));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByRole('textbox')).toHaveValue('回答');
    fireEvent.mouseDown(within(dialog).getByRole('combobox'));
    const option = await waitFor(
      () =>
        document.querySelector('.ant-select-item-option-content') ??
        Promise.reject(),
    );
    fireEvent.click(option);
    fireEvent.click(within(dialog).getByRole('button', { name: /确\s*定|OK/ }));
    await waitFor(() => expect(onSave).toHaveBeenCalledWith('1', '回答'));
  });
  it('keeps footnote navigation scoped and details accessible', async () => {
    const { container } = render(
      <Bubble
        originData={message(
          {},
          {
            content:
              '测试[^1]\n\n<details open><summary>详情</summary>\n\n**说明**\n\n</details>\n\n[^1]: 来源正文',
          },
        )}
      />,
    );
    expect(await screen.findByText('说明')).toHaveProperty('tagName', 'STRONG');
    const link = container.querySelector('a[href="#user-content-fn-1"]')!;
    expect(screen.getByText('说明').closest('details')).toHaveAttribute('open');
    expect(
      container.querySelector('summary [data-flow-glyph=right]'),
    ).toBeTruthy();
    expect(link).toBeTruthy();
    const note = container.querySelector('li[id="user-content-fn-1"]')!;
    expect(note).toHaveAttribute('data-number', '1');
    expect(link).toHaveAttribute('role', 'doc-noteref');
    expect(note.querySelector('[role=doc-backlink]')).toHaveAccessibleName(
      '返回引用处',
    );
    const scroll = vi.fn();
    Object.assign(note, { scrollIntoView: scroll });
    fireEvent.click(link);
    expect(scroll).toHaveBeenCalledOnce();
    expect(document.activeElement).toBe(note);
    fireEvent.click(note);
    expect(document.activeElement).toBe(link);
  });
  it('numbers named footnotes by first appearance and keeps repeated references linked', async () => {
    const { container } = render(
      <Bubble
        originData={message(
          {},
          {
            content:
              '说明[^b] 和补充[^a]，再次引用[^b]。\n\n[^a]: 第二项\n\n[^b]: 第一项',
          },
        )}
      />,
    );
    const links = await screen.findAllByRole('doc-noteref');
    expect(links.map((link) => link.textContent)).toEqual(['1', '2', '1']);
    const notes = container.querySelectorAll('[data-flow=note]');
    expect(notes[0]).toHaveTextContent('第一项');
    expect(notes[1]).toHaveAttribute('data-number', '2');
    fireEvent.click(links[2]);
    expect(document.activeElement).toBe(notes[0]);
    fireEvent.click(
      within(notes[0] as HTMLElement).getAllByRole('doc-backlink')[1],
    );
    expect(document.activeElement).toBe(links[2]);
  });
  it('groups consecutive calls only, preserving intent, site, standalone results and decisions', () => {
    const list = [
      read,
      command,
      call('view', 'view-images'),
      read,
      call('new', 'read', { purpose: '复核' }),
      call('s', 'tool', { decision: { type: 'plan', title: '计划' } }),
    ];
    expect(groupTools(list, 'balanced').map((x) => x.length)).toEqual([
      2, 1, 1, 1, 1,
    ]);
    expect(groupTools(list, 'compact').map((x) => x.length)).toEqual([
      2, 1, 1, 1, 1,
    ]);
    expect(groupTools(list, 'detailed').map((x) => x.length)).toEqual([
      1, 1, 1, 2, 1,
    ]);
    const browser = (scope: string) => call('browse', 'browser', { scope });
    expect(
      groupTools([browser('a'), browser('a'), browser('b')], 'detailed'),
    ).toHaveLength(2);
  });
  it('keeps controlled group and child expansion distinct and supports keyboard activation', () => {
    const onExpandedKeysChange = vi.fn();
    const props = { tools: [read, command], onExpandedKeysChange };
    const { rerender } = render(<ToolUseBar {...props} expandedKeys={[]} />);
    fireEvent.keyDown(screen.getByRole('button', { name: '核对文档' }), {
      key: 'Enter',
    });
    expect(onExpandedKeysChange).toHaveBeenCalledWith(['group:README.md'], []);
    expect(screen.queryByText('已读取 README.md')).toBeNull();
    rerender(
      <ToolUseBar {...props} expandedKeys={['group:README.md', 'README.md']} />,
    );
    expect(screen.getByText('文档内容')).toBeTruthy();
    fireEvent.keyDown(screen.getByText('已读取 README.md').parentElement!, {
      key: ' ',
    });
    expect(onExpandedKeysChange).toHaveBeenLastCalledWith(
      ['group:README.md'],
      ['README.md'],
    );
  });
  it('switches the live action and expandable defaults by density and replay', () => {
    const tools = [read, { ...command, status: 'loading' as const }];
    const { rerender } = render(<ToolUseBar tools={tools} />);
    expect(screen.getByText(/正在执行/)).toBeTruthy();
    rerender(<ToolUseBar tools={tools} density="compact" />);
    expect(screen.queryByText(/正在执行/)).toBeNull();
    rerender(<ToolUseBar tools={tools} density="detailed" />);
    expect(screen.getByText('2 files changed')).toBeTruthy();
    rerender(<ToolUseBar tools={tools} density="detailed" history />);
    expect(screen.queryByText('2 files changed')).toBeNull();
  });
  it('keeps approvals available when details close and shows a rejection receipt', async () => {
    const onDecision = vi.fn();
    render(
      <ToolUseBar
        tools={[
          call('检查', 'command', {
            command: 'pwd',
            decision: { type: 'command', title: '批准运行', onDecision },
          }),
        ]}
      />,
    );
    fireEvent.click(screen.getByText('已执行 检查'));
    expect(screen.getByText('$ pwd')).toBeTruthy();
    fireEvent.click(screen.getByText('已执行 检查'));
    fireEvent.keyDown(screen.getByText('批准运行'), { key: 'Escape' });
    await screen.findByText(/用户已拒绝/);
    expect(onDecision).toHaveBeenCalledWith('reject', undefined);
    expect(screen.queryByText('批准运行')).toBeNull();
  });
  it('retains a custom answer after failure and records successful submission', async () => {
    const onDecision = vi
      .fn()
      .mockRejectedValueOnce(new Error('重试回答'))
      .mockResolvedValue(undefined);
    render(
      <FlowDecisionCard
        decision={{
          type: 'question',
          title: '说明用途',
          options: ['测试'],
          onDecision,
        }}
      />,
    );
    const input = screen.getByRole('textbox');
    fireEvent.change(input, { target: { value: '补充说明' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    await screen.findByText('重试回答');
    fireEvent.keyDown(input, { key: 'Enter' });
    await waitFor(() => expect(screen.queryByRole('textbox')).toBeNull());
    expect(onDecision).toHaveBeenCalledWith('answer', '补充说明');
    expect(screen.getByText(/问题澄清/)).toBeTruthy();
  });
  it('renders the process before content, collapses on failure and preserves output on replay', async () => {
    const onClick = vi.fn();
    const flow = { tools: [read, call('连接', 'notice')] };
    const { rerender } = render(
      <Bubble originData={message(flow, { content: '', isFinished: false })} />,
    );
    expect(screen.getByText('已读取 README.md')).toBeVisible();
    const done = message(
      {
        ...flow,
        notice: {
          description: '任务失败',
          actions: [{ key: 'retry', label: '重新尝试', onClick }],
        },
      },
      { content: '部分结果' },
    );
    rerender(<Bubble originData={done} />);
    expect(screen.getByText('已读取 README.md')).not.toBeVisible();
    expect(await screen.findByText('部分结果')).toBeVisible();
    fireEvent.click(screen.getByText('重新尝试'));
    expect(onClick).toHaveBeenCalledOnce();
    rerender(<Bubble originData={{ ...done, isLast: false }} />);
    expect(screen.queryByText('重新尝试')).toBeNull();
    expect(screen.getByText('任务失败')).toBeVisible();
    fireEvent.click(screen.getByText('已处理 4m 19s'));
    expect(screen.queryByText('连接')).toBeNull();
    expect(screen.getByText('已读取 README.md')).toBeVisible();
  });
  it('only edits the latest user message while idle, and toggles feedback', async () => {
    const onEdit = vi.fn(),
      onLike = vi.fn(),
      onLikeCancel = vi.fn();
    const user = message(
      { onEdit },
      { id: 'question', role: 'user', content: '提问' },
    );
    const list = [{ ...user, id: 'previous' }, user];
    const { rerender } = render(
      <BubbleList bubbleList={[...list, message({}, { isFinished: false })]} />,
    );
    expect(screen.queryByLabelText('编辑')).toBeNull();
    rerender(
      <BubbleList
        bubbleList={[...list, message()]}
        onLike={onLike}
        onLikeCancel={onLikeCancel}
      />,
    );
    fireEvent.click(screen.getByLabelText('编辑'));
    fireEvent.change(screen.getByRole('textbox'), {
      target: { value: '修改内容' },
    });
    fireEvent.click(screen.getByRole('button', { name: /发\s*送/ }));
    expect(onEdit).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'question' }),
      '修改内容',
    );
    fireEvent.click(screen.getByLabelText('赞'));
    await waitFor(() =>
      expect(screen.getByLabelText('赞')).toHaveAttribute(
        'aria-pressed',
        'true',
      ),
    );
    fireEvent.click(screen.getByLabelText('赞'));
    expect(onLikeCancel).toHaveBeenCalledOnce();
  });
  it('renders inline syntax, references and safe code without rewriting fenced text', async () => {
    const onOpen = vi.fn();
    const { container } = render(
      <Bubble
        originData={message(
          { files: { 'demo.md': { status: 'available', onOpen } } },
          {
            content: '==标记== x^2^ H~2~O `demo.md`\n\n```text\n==原文==\n```',
          },
        )}
      />,
    );
    expect(await screen.findByText('标记')).toHaveProperty('tagName', 'MARK');
    expect(container.querySelector('sup')?.textContent).toBe('2');
    expect(container.querySelector('sub')?.textContent).toBe('2');
    fireEvent.click(screen.getByText('demo.md'));
    expect(onOpen).toHaveBeenCalledOnce();
    expect(container.querySelector('pre')?.textContent).toContain('==原文==');
  });
  it('counts down and removes temporary notices', () => {
    vi.useFakeTimers();
    try {
      const { unmount } = render(
        <FlowNotice description="暂缓发送" until={Date.now() + 2000} />,
      );
      expect(within(screen.getByRole('alert')).getByText('00:02')).toBeTruthy();
      act(() => vi.advanceTimersByTime(2000));
      expect(screen.queryByRole('alert')).toBeNull();
      unmount();
    } finally {
      vi.useRealTimers();
    }
  });
  it('localizes English UI and switches between group and application scopes', async () => {
    const provider = { language: 'en-US' as const, locale: enLabels };
    const tools = [
      call('one', 'app', { scope: 'Editor' }),
      call('two', 'app', { scope: 'Editor' }),
      call('three', 'app', { scope: 'Browser' }),
      call('test-*', 'glob'),
      call('TODO', 'grep'),
      call('README', 'edit'),
      call('GUIDE', 'edit'),
      {
        ...call('book', 'fetch', {
          sources: [{ title: 'Page', summary: 'Part 1' }],
        }),
        status: 'loading' as const,
      },
      { ...call('problem', 'read'), status: 'error' as const },
    ];
    const { rerender } = render(
      <I18nContext.Provider value={provider}>
        <ToolUseBar tools={tools} density="detailed" disableAnimation />
      </I18nContext.Provider>,
    );
    expect(screen.getByText('Control Editor 2 calls')).toBeVisible();
    expect(screen.getByText('Edit files 2 calls')).toBeVisible();
    fireEvent.click(screen.getByText('Find files 2 calls'));
    expect(
      screen.getByText('Done · Find files starting with test-'),
    ).toBeVisible();
    expect(screen.getByText('Done · Search files for “TODO”')).toBeVisible();
    expect(screen.getByText('Read problem failed')).toBeVisible();
    expect(screen.queryByText('Part 1')).toBeNull();
    rerender(
      <I18nContext.Provider value={provider}>
        <ToolUseBar tools={tools} density="detailed" />
      </I18nContext.Provider>,
    );
    expect(screen.getByText('Part 1')).toBeVisible();
  });
  it('supports selecting a radio option, settled callbacks, and Enter without duplicate decisions', async () => {
    const change = vi.fn();
    const tools = [
      call('q', 'tool', {
        decision: {
          type: 'question',
          title: 'Who?',
          options: ['Design', 'Engineering'],
          onDecision: vi.fn(),
        },
      }),
    ];
    render(
      <I18nContext.Provider value={{ language: 'en-US', locale: enLabels }}>
        <Bubble
          originData={message(
            { tools, onDecisionChange: change },
            { isFinished: false, content: '', updateAt: Date.now() },
          )}
        />
      </I18nContext.Provider>,
    );
    expect(screen.getByText(/Waiting for answer/)).toBeVisible();
    fireEvent.click(screen.getByText('Engineering'));
    fireEvent.click(screen.getByText('Send'));
    await waitFor(() =>
      expect(change).toHaveBeenCalledWith('q', {
        action: 'answer',
        answer: 'Engineering',
      }),
    );
    expect(screen.queryByText(/Waiting for answer/)).toBeNull();
    expect(screen.getByText(/Clarification/)).toBeTruthy();
  });
  it('shows deadline-free toasts briefly and supports recovery action receipts', async () => {
    vi.useFakeTimers();
    const { rerender } = render(
      <FlowNotice variant="toast" description="网络不可用" duration={900} />,
    );
    act(() => vi.advanceTimersByTime(900));
    expect(screen.queryByRole('alert')).toBeNull();
    vi.useRealTimers();
    rerender(
      <FlowNotice
        variant="section"
        title="连接失败"
        description="刷新页面"
        actions={[
          {
            key: 'recover',
            label: '重新连接',
            receipt: '已恢复',
            primary: true,
            onClick: vi.fn(),
          },
        ]}
      />,
    );
    fireEvent.click(await screen.findByText('重新连接'));
    await screen.findByText('已恢复');
  });
  it('renders approval, review and connection labels in English', () => {
    const { rerender } = render(<div />);
    for (const type of [
      'command',
      'video',
      'plan',
      'recommendation',
      'connection',
    ] as const) {
      rerender(
        <I18nContext.Provider value={{ language: 'en-US', locale: enLabels }}>
          <FlowDecisionCard key={type} decision={{ type, title: 'Decision' }} />
        </I18nContext.Provider>,
      );
      expect(
        screen.getByText(
          {
            command: 'Allow once',
            video: 'Generate',
            plan: 'Run plan',
            recommendation: 'Add',
            connection: 'Connect',
          }[type],
        ),
      ).toBeTruthy();
    }
  });
  it('preserves activation, custom controls and controlled process changes', () => {
    const click = vi.fn(),
      active = vi.fn(),
      onOpenChange = vi.fn();
    const tools = [
      {
        ...read,
        flow: { kind: 'tool' as const },
        toolName: (
          <>
            <button type="button">自定义</button>
            <label>
              <span>标签</span>
            </label>
            <span role="button">
              <span>操作</span>
            </span>
            <span role="link">
              <span>链接</span>
            </span>
          </>
        ),
      },
    ];
    render(
      <Bubble
        originData={message({
          tools,
          open: true,
          onToolClick: click,
          onActiveKeysChange: active,
          onOpenChange,
        })}
      />,
    );
    for (const label of ['自定义', '标签', '操作', '链接']) {
      fireEvent.click(screen.getByText(label));
    }
    expect(click).not.toHaveBeenCalled();
    expect(active).not.toHaveBeenCalled();
    fireEvent.click(screen.getByTestId('tool-user-item-tool-bar'));
    expect(click).toHaveBeenCalledWith('README.md');
    expect(active).toHaveBeenCalledWith(['README.md']);
    fireEvent.click(screen.getByText('已处理 4m 19s'));
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(screen.getByText('自定义')).toBeVisible();
  });
});
