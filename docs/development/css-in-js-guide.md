---
nav:
  title: 项目研发
  order: 3
group:
  title: 开发指南
  order: 6
---

# 独立主题与样式 {#independent-styles}

包名沿用 `@ant-design/agentic-ui`。安装时无需再提供 Ant Design。原先依靠宿主 ConfigProvider 传递的语言、主题和弹层容器需要改为本库的 ConfigProvider。默认类名前缀仍为 `ant`，可用 `prefixCls` 改写。内部 DOM 和样式规则有变化，业务选择器优先使用组件提供的 `classNames`、`styles` 和渲染回调。

```tsx pure
import React from 'react';
import { ConfigProvider, theme } from '@ant-design/agentic-ui';
import { Button, zhCN } from '@ant-design/agentic-ui/Primitives';
import '@ant-design/agentic-ui/palette.css';

export default function Panel() {
  return (
    <ConfigProvider
      locale={zhCN}
      prefixCls="assistant"
      theme={{
        algorithm: theme.darkAlgorithm,
        token: { colorPrimary: '#5454cb', borderRadius: 10 },
      }}
    >
      <Button type="primary">继续</Button>
    </ConfigProvider>
  );
}
```

调色板是可选的全局 CSS，提供聊天、编辑器和工作区使用的语义变量。可在根元素设置 `data-prefers-color="dark"` 同步暗色变量。已由业务系统提供这些变量时可省略导入。组件样式在客户端挂载时注入，严格 CSP 可传入 `csp={{ nonce }}`。服务端渲染仅输出组件标记。

## 组件样式 {#component-styles}

在模块顶层创建样式钩子，组件内使用与 DOM 相同的前缀。数字长度自动追加 px，透明度、行高等无单位属性除外。支持嵌套选择器、媒体查询、关键帧和组件级 token。

```tsx pure
import { genStyleHooks } from '@ant-design/agentic-ui';

export const useStyle = genStyleHooks('ResultPanel', (token) => ({
  [token.componentCls]: {
    padding: token.paddingSM,
    color: token.colorText,
    '&:focus-visible': { outline: `2px solid ${token.colorPrimary}` },
    '@media (max-width: 600px)': { padding: token.paddingXS },
  },
}));
```

相同内容和 nonce 的样式表由组件实例共享，最后一个实例卸载时释放。组件级 token 的类型扩展示例见[组件开发指南](./component-development-guide.md)。

## AI 交互定制 {#ai-customization}

| 场景 | 接入位置 | 可以替换的内容 |
| --- | --- | --- |
| 工具调用 | [ToolUseBar](../components/tool-use-bar.md#ai-tool-parts) | 输入脱敏、状态、结果卡片、单次审批与重试 |
| 智能输入 | [MarkdownInputField](../components/markdownInputField.md) | toolsRender、actionsRender、quickActionRender |
| 对话流 | [Bubble](../components/bubble.md) | 消息角色、工具分组、引用和反馈操作 |
| 产物预览 | [Workspace](../components/workspace.md) | 文件预览、自定义页签、下载与分享 |

基础控件只覆盖本库使用到的接口。原生选择器使用 select，数字输入使用 input[type=number]。自定义测试建议按角色和可访问名称查询。
