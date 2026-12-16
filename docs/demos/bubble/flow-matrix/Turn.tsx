import {
  Bubble,
  ToolUseBar,
  type ConversationFlowConfig,
  type ToolCall,
  type ToolDensity,
} from '@ant-design/agentic-ui';
import React, { useEffect, useState } from 'react';
import { FlowIcon } from '../../../../src/ConversationFlow/FlowIcon';
import type { ExampleProps } from './catalog';
import { attachments, change, images, sources, tool, video } from './samples';

const retries = [
  '正在重新连接网络 2/5',
  '正在等待首次响应',
  '等待 3 秒后重试',
  '正在重新连接模型 2/5',
  '正在重新连接模型',
  '正在重新生成回答 2/5',
  '正在重新获取回答 2/5',
  '正在重新请求模型 2/5',
  '正在恢复回答 2/5',
];

function steps({ id, variant, state }: ExampleProps): ToolCall[] {
  const running = state === 0,
    failed = state === 3;
  const read = tool('read', 'README.md', {}, '安装依赖后，运行 pnpm start。');
  const edit = tool('edit', 'README.md', { change });
  const command = tool('command', '核对改动', {
    command: 'git diff --stat',
    output: 'README.md | 3 ++-',
  });
  const glob = tool(
    'glob',
    ['README.md', '*.md', 'README*'][variant],
    {},
    'README.md',
  );
  const grep = tool(
    'grep',
    '^安装',
    { scope: variant ? 'docs/' : 'README.md' },
    'README.md:12 安装依赖',
  );
  const agent = tool('agent', '文档助手', {}, '核对安装命令和本地启动步骤。');
  const stop = tool('loop', '循环任务已停止 · 共 2 轮 · 用时 2 分 48 秒');
  switch (id) {
    case 'turn-summary':
      if (running && variant)
        return [
          {
            ...command,
            flow: {
              kind: 'command',
              command: command.flow?.command,
              decision:
                variant === 1
                  ? {
                      type: 'command',
                      title: '允许运行这条命令？',
                      description: 'git diff --stat',
                      onDecision: () => {},
                    }
                  : {
                      type: 'question',
                      title: '示例面向哪类读者？',
                      options: ['首次使用', '有开发经验'],
                      recommendedIndex: 0,
                      onDecision: () => {},
                    },
            },
          },
        ];
      return [read, command];
    case 'plan-card':
      return [
        tool('plan', variant ? '更新项目文档' : '当前计划', {
          tasks: [
            {
              title: '核对项目配置',
              status: variant || !running ? 'done' : 'running',
            },
            {
              title: '补充启动步骤',
              status: failed
                ? 'error'
                : running
                  ? variant
                    ? 'running'
                    : 'pending'
                  : 'done',
            },
            {
              title: '确认文件变更',
              status: failed || running ? 'pending' : 'done',
            },
          ],
        }),
      ];
    case 'goal-create':
      return [
        tool(
          'receipt',
          '已创建目标 · 完善项目指南',
          {},
          '补充环境准备、启动命令和常见问题。',
        ),
      ];
    case 'goal-receipt':
      return [
        tool(
          'receipt',
          [
            '目标已完成',
            '目标受阻 · 缺少项目访问权限',
            '目标预算已调整为 20,000 Token',
          ][variant],
        ),
      ];
    case 'loop-receipt':
      return [
        failed || variant === 2
          ? tool('loop', '循环任务失败 · 共 2 轮 · 用时 2 分 48 秒')
          : variant === 1
            ? stop
            : tool('loop', '循环任务已完成 · 共 3 轮 · 用时 3 分 32 秒'),
      ];
    case 'narrative':
      return failed
        ? []
        : [tool('message', '我先核对项目配置，再补充缺少的启动步骤。')];
    case 'tool-group':
      return [read, command, edit].map((t) => ({
        ...t,
        flow: { ...t.flow!, purpose: '核对并更新启动指南' },
      }));
    case 'group-commands':
      return [
        command,
        tool('command', '检查工作区', {
          command: 'git status --short',
          output: ' M README.md',
        }),
      ];
    case 'group-reads':
      return [read, tool('read', 'package.json', {}, '项目使用 pnpm 启动。')];
    case 'group-edits':
      return [
        edit,
        tool('edit', '指南.md', { change: { ...change, name: '指南.md' } }),
      ];
    case 'group-searches':
      return [glob, grep];
    case 'subagent-calls':
      return [
        agent,
        tool('agent', '校对助手', {}, '检查文件名和链接是否有效。'),
      ];
    case 'tool-call':
      return [
        variant
          ? tool('command', 'git diff --stat', {
              command: 'git diff --stat',
              output: 'README.md | 3 ++-',
            })
          : command,
      ];
    case 'tool-glob':
      return [glob];
    case 'file-search':
      return [grep];
    case 'read-file':
      return [read];
    case 'file-edit':
      return [edit];
    case 'read-image':
    case 'generate-image':
    case 'generate-video': {
      const films = id === 'generate-video',
        view = id === 'read-image';
      return [
        tool(
          view ? 'view-images' : films ? 'generate-video' : 'generate-image',
          '项目趋势',
          {
            progress: running && !view ? 56 : undefined,
            media: running || failed ? undefined : films ? [video] : images,
          },
        ),
      ];
    }
    case 'tool-mind-citations':
      return [
        tool(
          'mind',
          variant ? '在 2 个知识库中检索启动步骤' : '项目知识库 · 启动步骤',
          { sources: variant ? sources : sources.slice(0, 1) },
        ),
      ];
    case 'web-search':
      return [tool('search', 'Agentic UI', { sources })];
    case 'tool-fetch':
      return [tool('fetch', '组件文档', { sources })];
    case 'tool-navigation':
      return [
        tool('browser', variant ? '浏览器 · 项目指南' : 'Chrome · 项目指南', {
          sources: [sources[0]],
        }),
      ];
    case 'tool-computer':
      return [
        tool('app', '在表格中汇总项目进度', {}, '选中 A1:D6，按日期排序。'),
      ];
    case 'goal-details':
      return [
        tool(
          'goal',
          '完善项目指南',
          {},
          '目标进行中 · 已核对项目配置，待补充启动命令。',
        ),
      ];
    case 'generic-tool-call':
      return [
        tool('tool', '日历 · 查询本周安排', {}, '周五 14:00 评审项目指南'),
      ];
    case 'tool-skill':
      return [
        tool('skill', '文档检查', {}, '检测文档中的失效链接和缺失标题。'),
      ];
    case 'tool-subagent':
      return [agent];
    case 'subagent-team':
      return ['文档助手', '校对助手'].map((target, i) => ({
        ...tool('member', target, {}, i ? '检查链接和格式' : '整理启动步骤'),
        icon: <FlowIcon name={i ? 'done' : 'edit'} />,
      }));
    case 'thought':
      return failed
        ? []
        : [
            tool(
              'thinking',
              running ? '正在思考' : '已完成思考',
              {},
              '梳理启动流程\n核对说明与脚本是否一致。',
            ),
          ];
    case 'model-fallback':
      return running
        ? [tool('model', '正在切换至备用模型', { transient: true })]
        : [];
    case 'compressing':
      return failed
        ? []
        : [
            tool(
              'compact',
              running
                ? '正在压缩上下文'
                : [
                    '上下文已压缩',
                    '上下文已压缩',
                    '已手动压缩上下文',
                    '上下文充足，无需压缩',
                  ][variant],
              {},
              variant === 1
                ? '已保留项目路径、启动步骤和任务进度。'
                : undefined,
            ),
          ];
    case 'model-retry':
      return [tool('retry', retries[variant])];
    case 'session-model-change':
      return [tool('model', '模型已从 GLM-5.3 切换为 GPT-5 mini')];
    case 'session-fork':
      return [tool('branch', '已从此处创建会话分支')];
    default:
      return [];
  }
}

interface TurnProps extends ExampleProps {
  details: boolean;
  density: ToolDensity;
}
export function Turn(props: TurnProps) {
  const { id, variant, details, density } = props;
  const [retryProgress, setRetryProgress] = useState<number>();
  const retrying = retryProgress != null && retryProgress < 100;
  useEffect(() => {
    if (!retrying) return;
    const timer = setInterval(
      () => setRetryProgress((previous) => Math.min(100, (previous ?? 0) + 10)),
      240,
    );
    return () => clearInterval(timer);
  }, [retrying]);
  const state = retryProgress == null ? props.state : retrying ? 0 : 2;
  const [now] = useState(Date.now);
  const [text, setText] = useState(
    variant === 3
      ? '请核对项目说明，补充安装依赖、启动服务和验证结果的完整步骤。'.repeat(5)
      : '请补充项目启动说明。',
  );
  if (id === 'user-message')
    return (
      <div style={{ paddingBottom: 40 }}>
        <Bubble
          originData={{
            id,
            role: 'user',
            content: text,
            createAt: now,
            updateAt: now,
            isFinished: true,
            fileMap:
              variant === 1
                ? attachments(['项目说明.pdf'])
                : variant === 2
                  ? attachments([], 2)
                  : undefined,
            extra: { flow: { onEdit: (_, value) => setText(value) } },
          }}
        />
      </div>
    );
  const identity = id === 'identity',
    footer = id === 'turn-running-footer';
  const running = state === 0 && !identity,
    failed = state === 3,
    history = state === 4;
  const rows = steps({ ...props, state });
  const canRetry = id === 'plan-card' || id === 'generate-video';
  if (id === 'loop-receipt' && !running) {
    rows.unshift(tool('read', 'README.md', {}, '已核对循环任务中的项目指南。'));
  }
  if (id.startsWith('session-')) return <ToolUseBar tools={rows} />;
  const tools = rows.map((row, i): ToolCall => {
    const last = i === rows.length - 1,
      error = failed && last,
      loading = running && last;
    return {
      ...row,
      flow:
        canRetry && row.flow
          ? {
              ...row.flow,
              onRetry: () => setRetryProgress(0),
              retryDescription:
                id === 'generate-video'
                  ? '5 秒 · 16:9 · 480 × 270 · 预计消耗 10 积分'
                  : undefined,
              progress:
                id === 'generate-video' && retrying
                  ? retryProgress
                  : row.flow.progress,
            }
          : row.flow,
      status: error ? 'error' : loading ? 'loading' : 'success',
      errorMessage:
        error && id !== 'loop-receipt'
          ? '本步骤未完成，请检查输入和访问权限。'
          : undefined,
    };
  });
  const flow: ConversationFlowConfig = {
    tools,
    density,
    history,
    defaultOpen: running || state === 2 || failed || history,
    defaultExpandedKeys: details
      ? tools.flatMap((t) => [t.id, 'group:' + t.id])
      : undefined,
    progress:
      footer && variant === 1
        ? 'tokens'
        : footer && variant === 2
          ? 'avatar'
          : 'icon',
    tokens: 1368,
    tips: ['正在核对项目配置', '正在整理说明'],
    notice:
      failed && !canRetry && id !== 'loop-receipt'
        ? { description: '本轮未完成。', variant: 'inline', severity: 'error' }
        : undefined,
  };
  return (
    <Bubble
      avatar={{
        title: '项目助理',
        avatar:
          identity && variant === 1
            ? images[0].url
            : identity && variant === 2
              ? '🤖'
              : undefined,
      }}
      originData={{
        id,
        role: 'assistant',
        content: identity
          ? '已准备好核对项目指南。'
          : running || failed
            ? ''
            : '已完成项目指南核对。',
        createAt: now - 38000,
        updateAt: now - (footer && variant === 3 ? 9000 : 0),
        isFinished: !running,
        extra: { flow },
      }}
    />
  );
}
