import {
  FlowDecisionCard,
  ToolUseBar,
  type FlowDecision,
  type FlowStep,
} from '@ant-design/agentic-ui';
import React, { useState } from 'react';
import { FlowIcon } from '../../../../src/ConversationFlow/FlowIcon';
import type { ExampleProps } from './catalog';
import { tool, video } from './samples';

const approvals: Record<string, [FlowStep['kind'], string, FlowDecision]> = {
  'code-terminal-approval': [
    'command',
    '核对文件变更',
    {
      type: 'command',
      title: '允许运行这条命令？',
      description: <code>git diff --stat</code>,
    },
  ],
  'video-approval': [
    'generate-video',
    '项目趋势',
    {
      type: 'video',
      title: '生成视频「项目趋势」？',
      description: '5 秒 · 16:9 · 480 × 270 · 预计消耗 10 积分',
    },
  ],
  'work-site-approval': [
    'browser',
    '项目文档',
    {
      type: 'website',
      icon: <FlowIcon name="globe" />,
      title: '允许访问 ant.design？',
      description: '读取站点上的组件文档。',
    },
  ],
  'work-app-approval': [
    'app',
    '操作表格应用',
    {
      type: 'app',
      icon: <FlowIcon name="app" />,
      title: '允许操作表格应用？',
      description: '整理当前工作表的数据。',
    },
  ],
};

export function Decisions({ id, state, variant }: ExampleProps) {
  const [result, setResult] = useState<FlowDecision['result']>();
  const approval = approvals[id];
  if (approval) {
    const [kind, label, config] = approval;
    const decision: FlowDecision = {
      ...config,
      onDecision: (action) => setResult({ action }),
      result:
        result ??
        (state ? { action: state === 1 ? 'allow' : 'reject' } : undefined),
    };
    const allowed = decision.result && decision.result.action !== 'reject';
    const step = tool(
      kind,
      label,
      {
        decision,
        command: kind === 'command' ? 'git diff --stat' : undefined,
        media: kind === 'generate-video' && allowed ? [video] : undefined,
      },
      kind === 'command' ? undefined : (config.description ?? config.title),
    );
    return (
      <ToolUseBar
        tools={[{ ...step, status: decision.result ? 'success' : 'loading' }]}
        defaultExpandedKeys={[]}
      />
    );
  }
  const onDecision = () => {};
  const presets: Record<string, FlowDecision> = {
    'plan-v2-review': {
      type: 'plan',
      title: '完善项目指南',
      description: (
        <ol>
          <li>核对开发环境和依赖。</li>
          <li>更新 README.md 中的启动步骤。</li>
        </ol>
      ),
      result: state
        ? { action: state === 1 ? 'execute' : 'discard' }
        : undefined,
    },
    'ask-user-question': {
      type: 'question',
      title: '项目指南写给谁看？',
      options: ['首次加入项目的同学', '已有经验的开发者'],
      recommendedIndex: 0,
      result: state
        ? {
            action: ['', 'answer', 'skip', 'cancel', 'none'][state],
            answer: state === 1 ? '首次加入项目的同学' : undefined,
          }
        : undefined,
    },
    'work-expert-service': {
      type: 'connection',
      title: '项目文档服务',
      description: '读取已授权的项目资料。',
      extra: (
        <details>
          <summary>查看专家全部服务</summary>项目文档、日历和表格
        </details>
      ),
      icon: <FlowIcon name="book" />,
      actions: [
        {
          key: 'stop',
          label: '停止任务',
          receipt: '已停止',
          onClick: onDecision,
        },
        {
          key: 'connect',
          label: '立即连接',
          primary: true,
          receipt: '已连接',
          onClick: onDecision,
        },
      ],
      result: state
        ? { action: 'connect', receipt: state === 1 ? '已连接' : '连接失败' }
        : undefined,
    },
    'system-feature-card': {
      type: 'system',
      title: '本机电脑',
      description: '连接后可查看这台电脑上的对话。',
      icon: <FlowIcon name="app" />,
      actions: [
        {
          key: 'connect',
          label: state === 2 ? '重试' : '连接',
          primary: true,
          receipt: '已连接',
          onClick: onDecision,
        },
      ],
      result: state === 1 ? { action: 'connect' } : undefined,
    },
    'market-recommendation': {
      type: 'recommendation',
      title: ['文档专家', '文档校对技能', '文档连接器'][variant],
      description: [
        '生成项目指南和常见问题。',
        '检查文档中的失效链接。',
        '同步知识库中的项目资料。',
      ][variant],
      icon: <FlowIcon name="shop" />,
      result: state ? { action: state === 1 ? 'add' : 'skip' } : undefined,
    },
  };
  return <FlowDecisionCard decision={{ ...presets[id], onDecision }} />;
}
