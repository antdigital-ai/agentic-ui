import {
  Bubble,
  ToolUseBar,
  type ConversationFlowConfig,
} from '@ant-design/agentic-ui';
import React, { useState } from 'react';
import { FlowIcon } from '../../../../src/ConversationFlow/FlowIcon';
import type { ExampleProps } from './catalog';
import { attachments, change, sources, tool } from './samples';

const content: Record<string, string> = {
  'background-return': '已在 README.md 补充变更说明，并核对了改动行数。',
  'final-reply':
    '### 项目启动说明\n\n已补充安装依赖和本地启动步骤。\n\n1. 运行 `pnpm install`。\n2. 运行 `pnpm start`。',
  'markdown-text':
    '项目已准备就绪。首次启动前请先安装依赖。\n\n启动成功后，可以在浏览器中查看文档。',
  'markdown-bold': '请先 **安装依赖**，再启动项目。',
  'markdown-plain': '运行 `pnpm start` 启动文档站。',
  'markdown-available': '打开 `README.md` 查看启动说明。',
  'markdown-missing': '旧版指南 `guide.md` 已移除。',
  'markdown-refreshing': '正在重新检查 `README.md`。',
  'markdown-url':
    '阅读 [项目文档](https://github.com/ant-design/agentic-ui) 了解详情。',
  'markdown-unordered': '- 安装 Node.js\n- 安装 pnpm\n  - 检查版本',
  'markdown-ordered': '1. 安装依赖\n2. 启动服务\n3. 打开文档',
  'markdown-task-list': '- [x] 安装依赖\n- [ ] 启动项目',
  'markdown-details':
    '<details><summary>查看检查项</summary>\n\n- 环境已就绪\n- 启动脚本已核对\n\n</details>',
  'markdown-footnotes':
    '项目使用 pnpm 管理依赖。[^1]\n\n[^1]: 版本以项目配置文件为准。',
  'markdown-highlight': '项目已经 ==完成配置==，可以启动。',
  'markdown-sup-sub': '面积为 12 m^2^，水的分子式为 H~2~O。',
  'markdown-kbd': '按 <kbd>Shift</kbd> + <kbd>Enter</kbd> 换行。',
  'markdown-quote': '> 首次启动前，请确认依赖已安装。',
  'markdown-block':
    '```ts\nconst steps = ["install", "start"];\nconsole.log(steps);\n```',
  'markdown-table':
    '| 步骤 | 命令 | 状态 |\n| --- | --- | --- |\n| 安装 | pnpm install | 完成 |\n| 启动 | pnpm start | 待执行 |',
  'markdown-mermaid':
    '```mermaid\nflowchart LR\n A[安装] --> B[启动] --> C[检查]\n```',
  'markdown-math-inline': '直角三角形满足 $$a^2+b^2=c^2$$。',
  'markdown-math-block': '$$\n\\sum_{i=1}^{n} i = \\frac{n(n+1)}{2}\n$$',
  'reply-mind-citations': '根据项目文档，安装完成后即可启动。',
  'loop-summary':
    '### 三轮检查已结束\n\n共检查 12 个文件，修订 2 处启动说明。最后一轮没有新增问题。',
  'code-card': '更新了启动说明和开发指南。',
};
const fileNames = [
  '项目指南.pdf',
  '项目进度.pptx',
  '项目说明.docx',
  '进度统计.xlsx',
  '项目报告.html',
];

function Delivery({ state, variant, id }: ExampleProps) {
  const [stage, setStage] = useState(state);
  const [opened, setOpened] = useState('');
  const ppt = id === 'ppt-progress';
  if (ppt && stage !== 3) {
    const status = stage === 5 ? 'error' : stage === 4 ? 'success' : 'loading';
    const step = tool(
      'presentation',
      [
        '正在生成项目进度',
        '项目进度待继续',
        '正在编辑项目进度',
        '',
        '已停止生成项目进度',
        '项目进度生成失败',
      ][stage] + ' · 项目进度.pptx',
      {
        progress: [40, 60, 80, 100, 60, 45][stage],
        actions: [
          {
            key: 'advance',
            label:
              stage === 5
                ? '重试'
                : stage === 1 || stage === 4
                  ? '继续生成'
                  : '完成生成',
            primary: true,
            onClick: () =>
              setStage(stage === 5 ? 0 : stage === 1 || stage === 4 ? 2 : 3),
          },
        ],
      },
    );
    return <ToolUseBar tools={[{ ...step, status }]} />;
  }
  const names = ppt
    ? [fileNames[1]]
    : id === 'artifact'
      ? [fileNames[variant]]
      : id === 'artifact-images'
        ? []
        : id === 'artifact-mixed'
          ? fileNames.slice(0, variant ? 3 : 1)
          : variant
            ? [...fileNames, '会议记录.docx', '开发规范.pdf']
            : fileNames.slice(0, 3);
  const photos = id === 'artifact-images' || id === 'artifact-mixed' ? 3 : 0;
  return (
    <>
      <Bubble
        originData={{
          id,
          role: 'assistant',
          createAt: 0,
          updateAt: 1000,
          isFinished: true,
          content: photos
            ? '已整理项目趋势图和相关资料。'
            : '已整理好项目资料。',
          fileMap: attachments(names, photos),
          extra: { flow: {} },
        }}
        fileViewConfig={{ onFileClick: (file) => setOpened(file.name) }}
      />
      {opened && <small role="status">已选择 {opened}</small>}
    </>
  );
}

export function Results(props: ExampleProps) {
  const { id } = props;
  const [receipt, setReceipt] = useState('');
  const [current, setCurrent] = useState('main');
  if (id.startsWith('artifact') || id === 'ppt-progress')
    return <Delivery {...props} />;
  const flow: ConversationFlowConfig = {
    background: id === 'background-return',
    sources: id === 'reply-mind-citations' ? sources : undefined,
    changes:
      id === 'code-card'
        ? [change, { ...change, name: '开发指南.md' }]
        : undefined,
    files: {
      'README.md': {
        status: id === 'markdown-refreshing' ? 'checking' : 'available',
        onOpen: () => setReceipt('README.md · 使用 pnpm start 启动文档站。'),
      },
      'guide.md': { status: 'missing' },
    },
  };
  if (id === 'reply-actions-knowledge')
    flow.knowledge = {
      destinations: [{ id: 'docs', name: '项目文档库' }],
      onSave: (_, name) => setReceipt('已保存 ' + name),
    };
  if (id === 'reply-actions-code') {
    flow.actions = [
      {
        key: 'quote',
        label: '引用',
        icon: <FlowIcon name="comment" />,
        onClick: () => setReceipt('已引用本条回复'),
      },
    ];
    flow.worktree = {
      current,
      destinations: [
        { id: 'main', name: '本地' },
        { id: 'docs', name: 'docs-update' },
      ],
      onSwitch: (key) => {
        setCurrent(key);
        setReceipt('已切换至 ' + key);
      },
      onCreate: () => setReceipt('已请求创建工作树'),
    };
  }
  return (
    <>
      <Bubble
        originData={{
          id,
          role: 'assistant',
          content: content[id] ?? '启动说明已更新。',
          createAt: 0,
          updateAt: 38000,
          isFinished: true,
          extra: { flow },
        }}
      />
      {receipt && <small role="status">{receipt}</small>}
    </>
  );
}
