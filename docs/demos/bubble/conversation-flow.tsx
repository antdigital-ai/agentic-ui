import {
  BubbleList,
  type MessageBubbleData,
  type ToolCall,
  type ToolDensity,
} from '@ant-design/agentic-ui';
import { Button, Flex, Segmented, Select } from '@ant-design/agentic-ui/Primitives';
import React, { useState } from 'react';
import { useHeightMotion } from '../../../src/ConversationFlow/motion';

const stages = [
  '核对中',
  '等待批准',
  '等待回答',
  '已完成',
  '连接中断',
  '历史回看',
];
const change = {
  name: 'README.md',
  added: 2,
  removed: 1,
  diff: '@@ -1 +1,2 @@\n- 启动项目\n+ 安装依赖 pnpm install\n+ 启动项目 pnpm start',
};

export default function Demo() {
  const [density, setDensity] = useState<ToolDensity>('balanced');
  const [stage, setStage] = useState(0);
  const [question, setQuestion] = useState(
    '核对项目指南，把缺少的本地启动步骤补到 README.md。',
  );
  const [start, setStart] = useState(Date.now);
  const replayRef = useHeightMotion<HTMLDivElement>(String(start));
  const [answer, setAnswer] = useState('');
  const [approval, setApproval] = useState('');
  const [playing, setPlaying] = useState(false);
  const [visibleSteps, setVisibleSteps] = useState(6);
  const [speed, setSpeed] = useState(1);
  React.useEffect(() => {
    if (!playing) return;
    // Replay only local fixture data. Never invoke an authorization callback.
    const timer = setTimeout(
      () => {
        if (stage === 0 && visibleSteps < 6)
          setVisibleSteps((count) => count + 1);
        else {
          if (stage === 2) setPlaying(false);
          setStage(stage + 1);
        }
      },
      (stage === 0 ? 1100 : 3500) / speed,
    );
    return () => clearTimeout(timer);
  }, [playing, stage, speed, visibleSteps]);
  function reset(next: number) {
    setPlaying(false);
    setVisibleSteps(6);
    setStart(Date.now());
    setStage(next);
    setAnswer('');
    setApproval('');
  }
  const purpose = '核对指南与项目配置';
  const tools: ToolCall[] = [
    {
      id: 'intent',
      toolName: '',
      toolTarget: '',
      flow: { kind: 'message' },
      content: '我先核对两份指南和启动脚本，再补上缺少的步骤。',
    },
    {
      id: 'plan',
      toolName: '当前计划',
      toolTarget: '',
      flow: {
        kind: 'plan',
        tasks: [
          { title: '读取项目说明', status: 'done' },
          { title: '核对启动脚本', status: stage === 0 ? 'running' : 'done' },
          { title: '更新快速开始', status: stage >= 3 ? 'done' : 'pending' },
        ],
      },
    },
    {
      id: 'read',
      toolName: '',
      toolTarget: 'README.md',
      status: 'success',
      flow: { kind: 'read', purpose, output: '# 快速开始\n启动项目' },
    },
    {
      id: 'guide',
      toolName: '',
      toolTarget: 'GUIDE.md',
      status: 'success',
      flow: { kind: 'read', purpose, output: 'pnpm install\npnpm start' },
    },
    {
      id: 'scripts',
      toolName: '',
      toolTarget: 'package.json',
      status: stage === 0 && visibleSteps === 5 ? 'loading' : 'success',
      flow: { kind: 'read', purpose, output: '"start": "rspress dev"' },
    },
    {
      id: 'check',
      toolName: '核对启动脚本',
      toolTarget: '',
      status: stage === 0 ? 'loading' : 'success',
      flow: {
        kind: 'command',
        purpose,
        command: 'pnpm run',
        output: stage === 0 ? '' : 'start · rspress dev',
      },
    },
  ];
  if (stage > 0)
    tools.push({
      id: 'review',
      toolName: '检查文档改动',
      toolTarget: '',
      status: stage === 1 ? 'idle' : 'success',
      flow: {
        kind: 'command',
        command: 'git diff --stat',
        decision: {
          type: 'command',
          title: '允许运行这条命令？',
          description: <code>git diff --stat</code>,
          result: stage === 1 ? undefined : { action: approval || 'allow' },
          onDecision: (action) => {
            setPlaying(false);
            setApproval(action);
            setStage(2);
          },
        },
      },
    });
  if (stage > 1)
    tools.push({
      id: 'audience',
      toolName: '',
      toolTarget: '',
      flow: {
        kind: 'tool',
        decision: {
          type: 'question',
          title: '启动说明主要写给谁？',
          options: ['刚加入项目的同学', '已有开发经验的同学'],
          result:
            stage === 2
              ? undefined
              : {
                  action: answer === 'skip' ? 'skip' : 'answer',
                  answer:
                    answer === 'skip'
                      ? undefined
                      : answer || '刚加入项目的同学',
                },
          onDecision: (_, value) => {
            setPlaying(false);
            setAnswer(value || 'skip');
            setStage(3);
          },
        },
      },
    });
  if (stage >= 3 && stage !== 4)
    tools.push({
      id: 'write',
      toolName: '',
      toolTarget: change.name,
      status: 'success',
      flow: { kind: 'edit', change },
    });
  const data: MessageBubbleData[] = [
    {
      id: 'prompt',
      role: 'user',
      content: question,
      createAt: start,
      updateAt: start,
      extra: {
        flow: {
          onEdit: (_, value) => {
            setQuestion(value);
            reset(0);
          },
        },
      },
    },
    {
      id: 'reply',
      role: 'assistant',
      createAt: start,
      updateAt: start,
      isFinished: stage >= 3,
      endTime: stage >= 3 ? start + 38000 : undefined,
      content:
        stage < 3
          ? ''
          : stage === 4
            ? '已核对两份项目说明。'
            : '已在 **README.md** 补充安装依赖和启动项目的步骤。\n\n首次启动时，依次运行 `pnpm install` 和 `pnpm start`。',
      extra: {
        flow: {
          density,
          tools: stage === 0 ? tools.slice(0, visibleSteps) : tools,
          history: stage === 5,
          changes: stage >= 3 && stage !== 4 ? [change] : undefined,
          notice:
            stage === 4
              ? {
                  variant: 'inline',
                  description: '连接中断，本轮未完成。',
                  actions: [
                    { key: 'retry', label: '重试', onClick: () => reset(0) },
                  ],
                }
              : undefined,
        },
      },
    },
  ];
  return (
    <div style={{ maxWidth: 760, marginInline: 'auto' }}>
      <Flex wrap gap={8} align="center" style={{ marginBottom: 20 }}>
        <Flex gap={8} align="center" wrap>
          <Segmented<ToolDensity>
            value={density}
            onChange={setDensity}
            options={[
              { label: '详细', value: 'detailed' },
              { label: '均衡', value: 'balanced' },
              { label: '精简', value: 'compact' },
            ]}
          />
          <Select
            style={{ width: 104 }}
            value={stage}
            onChange={reset}
            options={stages.map((label, value) => ({ label, value }))}
          />
        </Flex>
        <Flex gap={8} align="center" wrap>
          <Button
            onClick={() => {
              if (playing) {
                setPlaying(false);
                return;
              }
              reset(0);
              setVisibleSteps(1);
              setPlaying(true);
            }}
          >
            {playing ? '暂停播放' : '从头播放'}
          </Button>
          <Button
            disabled={stage >= 3}
            onClick={() => {
              setPlaying(false);
              if (stage === 0 && visibleSteps < 6)
                setVisibleSteps((count) => count + 1);
              else setStage(stage + 1);
            }}
          >
            下一步
          </Button>
          <Select
            style={{ width: 68 }}
            value={speed}
            onChange={setSpeed}
            options={[1, 2, 4, 8].map((value) => ({
              value,
              label: value + '×',
            }))}
          />
        </Flex>
      </Flex>
      <div ref={replayRef}>
        <BubbleList
          key={start}
          assistantMeta={{ title: '项目助理' }}
          bubbleList={data}
        />
      </div>
    </div>
  );
}
