import type { Plugin } from 'unified';

/**
 * 运行期可切换的开关：processor 在流式会话中保持同一实例（避免 chart/代码块
 * 因 processor 变更而卸载重挂），故用一个稳定的可变对象控制是否拆分 token。
 */
export interface StreamingTokenState {
  /** 为 true 时把文本节点拆成 token span，供 GPT 风格逐词淡入动画使用 */
  enabled: boolean;
}

/** token span 的类名：CSS 仅在流式容器内对其应用淡入动画 */
export const STREAM_TOKEN_CLASS = 'stream-token';

/** 这些标签内的文本不拆分（代码、表格、样式、脚本保持原样） */
const SKIP_TAGS = new Set([
  'code',
  'pre',
  'style',
  'script',
  'textarea',
  'table',
]);

/** 公式渲染（KaTeX）自带复杂结构，拆分会破坏布局 */
const isMathElement = (node: HastElement): boolean => {
  const className = node.properties?.className;
  if (!className) return false;
  const list = Array.isArray(className) ? className : [String(className)];
  return list.some(
    (cls) => typeof cls === 'string' && cls.toLowerCase().includes('katex'),
  );
};

interface HastText {
  type: 'text';
  value: string;
}

interface HastElement {
  type: 'element';
  tagName: string;
  data?: { streamingToken?: boolean };
  properties?: Record<string, unknown> & { className?: unknown };
  children?: HastNode[];
}

type HastNode =
  | HastText
  | HastElement
  | { type: string; children?: HastNode[] };

const isText = (node: HastNode): node is HastText =>
  (node as HastText).type === 'text';

const isElement = (node: HastNode): node is HastElement =>
  (node as HastElement).type === 'element';

// A single paragraph or list can be arbitrarily large even in a windowed
// document. Keep token positions stable on append and leave the suffix intact.
const MAX_TOKENS_PER_BLOCK = 256;

function appendText(next: HastNode[], value: string, remaining: number) {
  let cursor = 0;
  const words = /\S+/g;
  let match: RegExpExecArray | null;
  while (remaining > 0 && (match = words.exec(value))) {
    if (cursor < match.index) {
      next.push({ type: 'text', value: value.slice(cursor, match.index) });
    }
    next.push({
      type: 'element',
      tagName: 'span',
      data: { streamingToken: true },
      properties: { className: [STREAM_TOKEN_CLASS] },
      children: [{ type: 'text', value: match[0] }],
    });
    cursor = words.lastIndex;
    remaining--;
  }
  if (cursor < value.length || !value) {
    next.push({ type: 'text', value: value.slice(cursor) });
  }
  return remaining;
}

const isSkipped = (node: HastNode): boolean =>
  isElement(node) && (SKIP_TAGS.has(node.tagName) || isMathElement(node));

const transformChildren = (
  parent: { children?: HastNode[] },
  remaining: number,
): number => {
  const children = parent.children;
  if (!children?.length) return remaining;

  const next: HastNode[] = [];
  for (const child of children) {
    if (!remaining) {
      next.push(child);
    } else if (isText(child)) {
      remaining = appendText(next, child.value, remaining);
    } else {
      if (!isSkipped(child)) remaining = transformChildren(child, remaining);
      next.push(child);
    }
  }
  parent.children = next;
  return remaining;
};

/**
 * rehype 插件：流式开启时把可见文本拆成 token span，配合 CSS 实现 GPT 风格的
 * 逐词淡入。已渲染的 token 在重解析时按位置复用 DOM、动画不重放，仅新增 token
 * 挂载时各自淡入一次。
 */
export const createStreamingTokenPlugin = (
  state: StreamingTokenState,
): Plugin => {
  return () => (tree: unknown) => {
    if (!state.enabled) return;
    transformChildren(tree as { children?: HastNode[] }, MAX_TOKENS_PER_BLOCK);
  };
};
