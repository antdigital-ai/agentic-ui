---
title: ToolUseBar 工具使用栏
atomId: ToolUseBar
group:
  title: 对话流
  order: 3
---

# ToolUseBar 组件

ToolUseBar 是一个用于显示工具调用列表的组件，支持工具状态显示和交互功能。

## AI SDK 工具调用 {#ai-tool-parts}

`mapAIToolParts(parts, options)` 接收静态 `tool-*` 或 `dynamic-tool` 消息片段，返回 `ToolCall[]`。先从消息的 parts 中筛出工具片段，再传给映射函数。无需安装模型 SDK。

<code src="../demos/tool-approval.tsx" description="单次审批与自定义结果，仅修改本地示例状态"></code>

| Property | Description | Type | Default | Version |
| --- | --- | --- | --- | --- |
| inputRender | 展示或脱敏参数，返回 null 可隐藏 | `(part: AIToolPart) => React.ReactNode` | JSON | Unreleased |
| onApproval | 用审批 ID 回传本次决定，未提供时按钮禁用 | `(response: { id: string; approved: boolean }) => void \| Promise<unknown>` | - | Unreleased |
| onRetry | 失败后请求重试 | `(part: AIToolPart) => void \| Promise<void>` | - | Unreleased |
| outputRender | 自定义完成态结果 | `(part: AIToolPart) => React.ReactNode` | JSON | Unreleased |
| statusRender | 自定义状态文字 | `(part: AIToolPart) => React.ReactNode` | 内置中英文状态 | Unreleased |
| titleRender | 自定义工具名称 | `(part: AIToolPart) => React.ReactNode` | 工具标题或名称 | Unreleased |

`onApproval` 可接入 [AI SDK 的 addToolApprovalResponse](https://ai-sdk.dev/docs/ai-sdk-ui/chatbot-tool-usage)。组件只回传选择，工具执行、鉴权和结果回写由业务端负责。对包含密钥或个人信息的参数和结果，请先脱敏。回放旧消息时设置 `history` 隐藏审批操作。

## 代码演示

### 轻量思考

```tsx
import { ToolUseBarThink } from '@ant-design/agentic-ui';
import { useState, useEffect } from 'react';

const fullThinkContent = `（示例）根据检索结果整理要点：时间地点、核心结论、待确认项。以下为流式输出占位正文。`;

export default () => {
  const [thinkContent, setThinkContent] = useState('');
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    if (currentIndex < fullThinkContent.length) {
      const timer = setTimeout(() => {
        // 每次添加一定数量的字符，模拟思考流
        const chunkSize = Math.floor(Math.random() * 10) + 5; // 每次添加5-15个字符
        setThinkContent(fullThinkContent.slice(0, currentIndex + chunkSize));
        setCurrentIndex(currentIndex + chunkSize);
      }, 100); // 每100ms添加一次

      return () => clearTimeout(timer);
    }
  }, [currentIndex]);

  return (
    <ToolUseBarThink
      light
      toolName="轻量思考"
      thinkContent={thinkContent}
      isThinkLoading={currentIndex < fullThinkContent.length}
    />
  );
};
```

<code src="../demos/tool-use-bar-basic.tsx" description="基础用法 - 多状态工具列表"></code>

<code src="../demos/tool-use-bar-active-keys.tsx" description="受控激活 - activeKeys"></code>

<code src="../demos/tool-use-bar-expanded-keys.tsx" description="受控展开 - expandedKeys"></code>

<code src="../demos/tool-use-bar-think-standalone.tsx" description="深度思考 - ToolUseBarThink"></code>

<code src="../demos/tool-use-bar-think-simple.tsx" description="深度思考 - 多状态对比"></code>

## API

### 对话流模式 {#flow-mode}

传入 `density` 或为工具设置 `flow` 时启用。均衡档在执行中轮播最近动作，精简档仅显示汇总。两档按 `flow.groupKey` 或 `flow.purpose` 分组，缺省时按同类工具分组。详细档按工具类型和站点或应用分组，自动展开单条命令和文件修改。用 `expandedKeys` 控制展开，组键为 `group:` 加首条工具 ID，子项键为工具 ID。为工具使用唯一 ID，避开组键。示例见 [对话流](./bubble.md#conversation-flow)。

可在[对话流组件矩阵](./bubble.md#conversation-flow)中选择「工具聚合」「连续终端命令」「多文件读取」「多文件编辑」「文件检索组」或「子 Agent 聚合」，切换详细、均衡、精简三档。多文件编辑组中每项都提供 `change` 时，组标题会汇总新增和删除的行数。跨类型工具仅提供 `groupKey` 时显示调用次数，可用 `purpose` 指定更具体的标题。

流式更新时，替换 `tools` 数组和有变化的工具对象，保留其余对象的引用。这样即使展开了很长的工具组，更新某一项时也能复用其他行。

| flow.kind | 可选数据与交互 |
| --- | --- |
| read、edit、command、glob、grep | output、change、command、scope，保留输出和差异格式。toolName 留空时根据 toolTarget 与 status 生成标题 |
| fetch、browser、app、search、mind | scope 区分站点或应用，sources 展示链接或摘要，部分失败时可同时提供 errorMessage |
| skill、goal、agent、tool | 通过 icon、toolName、toolTarget 和 content 展示对象、调用目的和详情 |
| member、thinking、message、plan | 成员头像、思考详情、中间正文和 tasks 清单，独立成行 |
| view-images、generate-image、generate-video、presentation | media 提供图片或视频，progress 表示百分比，actions 提供继续、下载或重试 |
| receipt、loop、background、compact、model、branch | 目标成功回执、循环结束、后台等待、上下文压缩、模型变更、会话分支。循环结束时仅传一次 |
| retry、notice | 恢复进度和即时提示，回看时隐藏。其他临时行可指定 transient |

所有类型均可设置 `decision` 以请求用户操作，或提供 `actions`。按钮的 `onClick` 可返回 Promise，执行期间禁止重复点击。自定义详情可继续传入 React 节点作为 `content`。

计划任务通过 `kind: 'plan'` 和 `tasks` 显示为独立卡片。视频生成中显示点阵进度，完成后点击封面进入播放浮层。失败后传入下列字段可重试，回看时隐藏重试入口。

| Property | Description | Type | Default | Version |
| --- | --- | --- | --- | --- |
| `flow.onRetry` | 计划失败时在卡内触发，视频失败时在详情中重新确认后触发。宿主更新原工具的 `status`、`progress`、`tasks` 或 `media` | `() => void \| Promise<void>` | - | Unreleased |
| `flow.retryDescription` | 视频重新确认时展示的时长、画幅、分辨率和预计消耗，省略时沿用 `decision.description` | `React.ReactNode` | - | Unreleased |

### ToolUseBarProps

| 属性                 | 说明                                                         | 类型                                                      | 默认值  | 版本 |
| -------------------- | ------------------------------------------------------------ | --------------------------------------------------------- | ------- | ---- |
| activeKeys           | 激活的工具 ID 数组                                           | `string[]`                                                | `[]`    | -    |
| className            | 自定义类名                                                   | `string`                                                  | -       | -    |
| defaultActiveKeys    | 默认激活的工具 ID 数组                                       | `string[]`                                                | `[]`    | -    |
| defaultExpandedKeys  | 默认展开的工具 ID 数组                                       | `string[]`                                                | `[]`    | -    |
| density | 对话流展示档位 | `ToolDensity` | - | Unreleased |
| disableAnimation     | 关闭动画，在性能较弱设备上可减少卡顿                         | `boolean`                                                 | `false` | -    |
| expandedKeys         | 展开的工具 ID 数组                                           | `string[]`                                                | `[]`    | -    |
| history | 在对话流模式中回看历史 | `boolean` | `false` | Unreleased |
| light                | 启用亮色/轻量模式                                            | `boolean`                                                 | `false` | -    |
| onActiveKeysChange   | 激活状态变化回调                                             | `(activeKeys: string[]) => void`                          | -       | -    |
| onDecisionChange | 用户完成决策后触发 | `ToolUseBarProps['onDecisionChange']` | - | Unreleased |
| onExpandedKeysChange | 展开状态变化回调，`removedKeys` 为本次操作中被收起的工具项ID | `(expandedKeys: string[], removedKeys: string[]) => void` | -       | -    |
| onToolClick          | 工具点击回调                                                 | `(id: string) => void`                                    | -       | -    |
| style                | 自定义样式                                                   | `React.CSSProperties`                                     | -       | -    |
| testId               | 测试 ID                                                      | `string`                                                  | -       | -    |
| tools                | 工具列表                                                     | `ToolCall[]`                                              | -       | -    |

### ToolCall

| 属性         | 说明                               | 类型                                          | 默认值 | 版本 |
| ------------ | ---------------------------------- | --------------------------------------------- | ------ | ---- |
| content      | 工具详细内容，展开后显示           | `React.ReactNode`                             | -      | -    |
| errorMessage | 错误信息，仅在 error 状态下有效    | `string`                                      | -      | -    |
| flow | 工具类型、聚合、决策及结构化结果 | `FlowStep` | - | Unreleased |
| icon         | 自定义图标                         | `React.ReactNode`                             | -      | -    |
| id           | 工具唯一标识                       | `string`                                      | -      | -    |
| status       | 工具状态                           | `'idle' \| 'loading' \| 'success' \| 'error'` | -      | -    |
| testId       | 工具项根节点的 `data-testid`         | `string`                                      | -      | -    |
| time         | 时间信息                           | `React.ReactNode`                             | -      | -    |
| toolName     | 工具名称                           | `React.ReactNode`                             | -      | -    |
| toolTarget   | 工具目标，字符串和数字显示原生提示 | `React.ReactNode`                             | -      | -    |
| type         | 工具类型，'summary' 为特殊的总结项 | `'summary' \| 'normal' \| string`             | -      | -    |

## 键盘操作

使用 Tab 或 Shift+Tab 在可操作的工具行之间移动焦点。按 Enter 或空格可展开或收起详情，读屏软件可通过 `aria-expanded` 获取当前状态。展开箭头与行头共用一个焦点。

没有详情的工具行只有配置了 `onToolClick` 或 `onActiveKeysChange` 才会进入 Tab 顺序。工具名称或目标中的链接和按钮保留各自的键盘操作。

## 状态样式

组件会根据工具状态显示不同的样式：

- `idle`: 空闲状态
- `loading`: 加载状态（带有旋转动画）
- `success`: 成功状态
- `error`: 错误状态
- `active`: 激活状态（通过 activeKeys 控制）

## ToolUseBarThink 独立组件

`ToolUseBarThink` 是一个独立的「深度思考」展示组件，与 `ToolUseBar` 同属工具调用展示族但拥有独立的样式与交互（默认展开收起、Loading 浮动展开按钮、二级展开收起、`light` 轻量模式等）。

完整 API、行为说明与示例请参阅 [ToolUseBarThink 深度思考](./tool-use-bar-think)。下方仅列出与 `ToolUseBar` 共同出现时的常用属性快速参考：

| 属性                                       | 说明                                  | 类型                                  | 默认值  |
| ------------------------------------------ | ------------------------------------- | ------------------------------------- | ------- |
| toolName                                   | 工具/思考名称                         | `React.ReactNode`                     | -       |
| toolTarget                                 | 工具目标 / 主题                       | `React.ReactNode`                     | -       |
| time                                       | 时间信息                              | `React.ReactNode`                     | -       |
| icon                                       | 自定义图标                            | `React.ReactNode`                     | -       |
| thinkContent                               | 思考内容（支持流式追加）              | `React.ReactNode`                     | -       |
| status                                     | 组件状态                              | `'loading' \| 'success' \| 'error'`   | -       |
| light                                      | 轻量 / 行内模式                       | `boolean`                             | `false` |
| expanded / defaultExpanded                 | 展开状态（受控 / 非受控）             | `boolean`                             | `false` |
| onExpandedChange                           | 展开状态变化回调                      | `(expanded: boolean) => void`         | -       |
| floatingExpanded / defaultFloatingExpanded | Loading 浮动展开按钮（受控 / 非受控） | `boolean`                             | `false` |
| onFloatingExpandedChange                   | 浮动展开状态变化回调                  | `(floatingExpanded: boolean) => void` | -       |

## 注意事项

1. `activeKeys` 数组中的 ID 必须与 `tools` 中的 `id` 匹配
2. 如果不提供 `onActiveKeysChange`，`activeKeys` 将不会生效
3. 组件支持多选激活，可以同时激活多个工具项
4. 点击已激活的工具项会取消激活状态
5. `expandedKeys` 数组中的 ID 必须与 `tools` 中的 `id` 匹配
6. 如果不提供 `onExpandedKeysChange`，展开状态将使用内部状态管理
7. 只有包含 `content` 或 `errorMessage` 的工具项才会显示展开按钮
8. 支持受控和非受控两种展开模式
