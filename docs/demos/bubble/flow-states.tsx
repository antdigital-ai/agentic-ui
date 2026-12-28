import {
  Bubble,
  FlowDecisionCard,
  FlowNotice,
  MarkdownInputField,
  ToolUseBar,
  type FlowDecision,
  type FlowNoticeProps,
  type ToolCall,
} from '@ant-design/agentic-ui';
import { Button, Flex, Select, Tabs } from '@ant-design/agentic-ui/Primitives';
import React, { useState } from 'react';
import { FlowIcon } from '../../../src/ConversationFlow/FlowIcon';

const choices: FlowDecision[] = [
  {
    type: 'plan',
    title: '统一对话卡片的颜色',
    description: (
      <ol>
        <li>核对标题、辅助文字和按钮。</li>
        <li>在浅色和深色主题下检查对比度。</li>
      </ol>
    ),
  },
  {
    type: 'website',
    title: '允许访问 example.com？',
    icon: <FlowIcon name="globe" />,
  },
  { type: 'app', title: '允许操作 Chrome？', icon: <FlowIcon name="app" /> },
  {
    type: 'video',
    title: '生成视频「山湖日出」？',
    description: '5 秒 · 16:9 · 720p，预计消耗 10 积分。',
  },
  {
    type: 'connection',
    title: '连接文档服务',
    description: '读取已授权的项目资料。',
    icon: <FlowIcon name="book" />,
  },
  {
    type: 'recommendation',
    title: '发票审核专家',
    description: '核对抬头、金额和报销日期。',
  },
  {
    type: 'system',
    title: '本机电脑',
    description: '查看这台电脑上的对话。',
    icon: <FlowIcon name="app" />,
  },
  {
    type: 'question',
    title: '这份变更摘要主要给谁看？',
    options: ['产品和设计同学', '开发同学'],
  },
];

const interruptions: FlowNoticeProps[] = [
  { title: '本周额度已用尽', description: '额度将在今天 17:00 刷新。' },
  { description: '模型长时间未返回内容，本轮未完成。', variant: 'inline' },
  {
    description:
      '本地服务连接中断，任务状态尚未确认。请先查看该会话的后续状态。',
    severity: 'warning',
  },
  { description: '消息未发送，请检查网络后重试。', variant: 'toast' },
  { description: '请输入完整的服务地址。', variant: 'field' },
  {
    title: '暂时无法预览此文件',
    description: '请刷新后重试。',
    variant: 'section',
  },
];

const tools: ToolCall[] = [
  {
    id: 'goal',
    toolName: '已创建目标',
    toolTarget: '整理分支改动摘要',
    status: 'success',
    flow: { kind: 'receipt' },
  },
  {
    id: 'think',
    toolName: '已完成思考',
    toolTarget: '',
    content: '先核对项目文档，再整理需要补充的说明。',
    flow: { kind: 'thinking' },
  },
  {
    id: 'files',
    toolName: '',
    toolTarget: '*.md',
    status: 'success',
    flow: { kind: 'glob', output: 'README.md\nGUIDE.md' },
  },
  {
    id: 'find',
    toolName: '',
    toolTarget: '^TODO',
    status: 'success',
    flow: {
      kind: 'grep',
      scope: 'docs/',
      output: 'docs/guide.md:5 TODO 更新说明',
    },
  },
  {
    id: 'skill',
    toolName: '',
    toolTarget: '文档检查',
    status: 'success',
    flow: { kind: 'skill' },
  },
  {
    id: 'agent',
    toolName: 'Review',
    toolTarget: '已核对 2 个变更文件',
    icon: <FlowIcon name="assistant" />,
    flow: { kind: 'member' },
    content: '两份指南中的配图一致。',
  },
  {
    id: 'browser',
    toolName: '已打开',
    toolTarget: '项目文档',
    icon: <FlowIcon name="globe" />,
    flow: {
      kind: 'browser',
      scope: 'example.org',
      sources: [{ title: '项目文档', url: 'https://example.org' }],
    },
  },
  {
    id: 'kb',
    toolName: '检索知识库',
    toolTarget: '启动指南',
    status: 'success',
    flow: {
      kind: 'mind',
      sources: [
        { title: '本地开发', summary: '安装依赖并运行项目。' },
        { title: '常见问题', summary: '遇到端口占用时，换用空闲端口。' },
      ],
    },
  },
  {
    id: 'compact',
    toolName: '上下文已压缩',
    toolTarget: '',
    content: '已核对 README.md 与 GUIDE.md 的改动。',
    flow: { kind: 'compact' },
  },
  {
    id: 'model',
    toolName: '正在切换模型',
    toolTarget: '',
    flow: { kind: 'model' },
  },
  {
    id: 'retry',
    toolName: '正在重新连接模型',
    toolTarget: '2/5',
    status: 'loading',
    flow: { kind: 'retry' },
    content: '模型响应超时，正在恢复。',
  },
];

export default function FlowStates() {
  const [choice, setChoice] = useState(0);
  const [notice, setNotice] = useState(0);
  const [key, setKey] = useState(0);
  const [deadline, setDeadline] = useState<number>();
  const [slide, setSlide] = useState(false);
  const [saved, setSaved] = useState('');
  const restart = () => setKey((value) => value + 1);
  const decision = choices[choice];
  return (
    <Tabs
      tabBarGutter={12}
      items={[
        {
          key: 'decisions',
          label: '用户介入',
          children: (
            <Flex vertical gap={12}>
              <Flex wrap gap={8}>
                <Select
                  style={{ flex: '1 1 140px', minWidth: 0, maxWidth: 320 }}
                  value={choice}
                  onChange={setChoice}
                  options={choices.map((item, value) => ({
                    value,
                    label: item.title,
                  }))}
                />
                <Button onClick={restart}>重新体验</Button>
              </Flex>
              <FlowDecisionCard
                key={choice + '-' + key}
                decision={{
                  ...decision,
                  onDecision: async () => {
                    await new Promise((resolve) => setTimeout(resolve, 400));
                  },
                }}
              />
            </Flex>
          ),
        },
        {
          key: 'steps',
          label: '工具与恢复',
          children: <ToolUseBar tools={tools} density="detailed" />,
        },
        {
          key: 'delivery',
          label: '产物与来源',
          children: (
            <Flex vertical gap={12}>
              <ToolUseBar
                tools={[
                  {
                    id: 'ppt',
                    toolName: slide ? '演示文稿已生成' : '演示文稿待继续',
                    toolTarget: '培训材料.pptx',
                    status: slide ? 'success' : 'idle',
                    flow: {
                      kind: 'presentation',
                      progress: slide ? 100 : 60,
                      actions: slide
                        ? []
                        : [
                            {
                              key: 'resume',
                              label: '继续生成',
                              onClick: () => setSlide(true),
                            },
                          ],
                    },
                  },
                ]}
              />
              <Bubble
                originData={{
                  id: 'delivery',
                  role: 'assistant',
                  createAt: 0,
                  updateAt: 1000,
                  isFinished: true,
                  content:
                    '### 项目启动说明\n\n请先确认 ==依赖已安装==。[^1]\n\n<details><summary>查看检查项</summary>\n\n- [x] 核对配置\n- [x] 验证启动命令\n\n</details>\n\n[^1]: 来自本地开发指南。',
                  fileMap:
                    typeof File === 'undefined'
                      ? undefined
                      : new Map(
                          Array.from({ length: 7 }, (_, i) => {
                            const name = '指南-' + (i + 1) + '.md';
                            return [
                              name,
                              Object.assign(
                                new File(['# 项目说明'], name, {
                                  type: 'text/markdown',
                                }),
                                {
                                  url: 'data:text/plain;charset=utf-8,%23%20Guide',
                                  uuid: name,
                                },
                              ),
                            ];
                          }),
                        ),
                  extra: {
                    flow: {
                      background: true,
                      sources: [
                        {
                          title: '开发指南',
                          summary: '核对本地启动所需的配置与依赖。',
                        },
                      ],
                      knowledge: {
                        destinations: [{ id: 'docs', name: '项目文档库' }],
                        onSave: (_, name) => setSaved(name),
                      },
                      worktree: {
                        current: 'main',
                        destinations: [
                          { id: 'main', name: '本地' },
                          { id: 'docs', name: 'docs-update' },
                        ],
                        onSwitch: () => {},
                        onCreate: () => {},
                      },
                    },
                  },
                }}
                avatar={{ title: '项目助理' }}
                fileViewConfig={{ onFileClick: (file) => setSaved(file.name) }}
              />
              {saved && <small>示例记录 · {saved}</small>}
            </Flex>
          ),
        },
        {
          key: 'errors',
          label: '异常与发送限制',
          children: (
            <Flex vertical gap={12}>
              <Flex wrap gap={8}>
                <Select
                  value={notice}
                  onChange={setNotice}
                  options={[
                    '额度不足',
                    '模型超时',
                    '连接中断',
                    '消息提示',
                    '字段校验',
                    '预览失败',
                  ].map((label, value) => ({ label, value }))}
                />
                <Button onClick={restart}>重新体验</Button>
              </Flex>
              <FlowNotice
                key={notice + '-' + key}
                {...interruptions[notice]}
                actions={[
                  {
                    key: 'retry',
                    label: '重试',
                    receipt: '已请求重试',
                    onClick: () => {},
                  },
                ]}
              />
              <div>
                <Button onClick={() => setDeadline(Date.now() + 10000)}>
                  限制发送 10 秒
                </Button>
              </div>
              <MarkdownInputField
                sendNotice={
                  deadline
                    ? { description: '后可再次发送', until: deadline }
                    : undefined
                }
                placeholder="输入草稿，测试发送限制"
                onSend={async (value) => {
                  setSaved(value);
                }}
              />
              {saved && <small>示例记录 · {saved}</small>}
            </Flex>
          ),
        },
      ]}
    />
  );
}
