import { useCallback } from 'react';
import {
  INPUT_FIELD_EDITOR_CONTENT_PADDING_MOBILE_CSS_VAR,
  MOBILE_INPUT_FIELD_EDITOR_CONTENT_PADDING_DEFAULT,
} from '../Constants/contentPaddingVars';
import { MOBILE_BREAKPOINT, MOBILE_PADDING } from '../Constants/mobile';
import {
  ChatTokenType,
  GenerateStyle,
  resetComponent,
  useEditorStyleRegister,
} from '../Hooks/useStyle';
import { Keyframes } from '../Primitives/css';

// MarkdownInputField 样式常量
// Glow border effect constants - 辉光边框效果常量
const GLOW_BORDER_OFFSET = 2; // px - 辉光边框偏移量
const GLOW_BORDER_TOTAL_OFFSET = GLOW_BORDER_OFFSET * 2; // 2px - 总偏移量（上下左右）

// CSS helpers for glow border effect - 辉光边框效果的 CSS 助手函数
// const getGlowBorderOffset = () => `-${GLOW_BORDER_OFFSET}px`;
// 不需要 calc() 包裹的所有关键字
const DIRECT_RETURN_KEYWORDS: ReadonlySet<string> = new Set([
  'auto',
  'inherit',
  'initial',
  'unset',
  'revert',
  'revert-layer', // CSS 全局关键字
  'min-content',
  'max-content', // CSS 内在尺寸关键字
]);

// 为任意尺寸值添加辉光边框偏移 - Add glow border offset to any size value
export const addGlowBorderOffset = (size: string | number): string => {
  // 数字类型直接处理
  if (typeof size === 'number') return `${size + GLOW_BORDER_TOTAL_OFFSET}px`;

  const val = size.trim();

  // 空字符串防御
  if (val === '') return `${GLOW_BORDER_TOTAL_OFFSET}px`;

  const valLower = val.toLowerCase();

  // 直接返回的关键字或 fit-content() 函数（忽略大小写）
  if (
    DIRECT_RETURN_KEYWORDS.has(valLower) ||
    /^fit-content\s*\(.*\)$/i.test(val)
  ) {
    return val;
  }

  // 纯数字字符串 -> 添加偏移并转为 px
  if (/^-?\d+(\.\d+)?$/.test(val)) {
    return `${parseFloat(val) + GLOW_BORDER_TOTAL_OFFSET}px`;
  }

  // 其他值用 calc() 包裹
  return `calc(${val} + ${GLOW_BORDER_TOTAL_OFFSET}px)`;
};

// Input field padding constants - 输入字段内边距常量
const INPUT_FIELD_PADDING = {
  NONE: '0px',
  SMALL: `${GLOW_BORDER_OFFSET}px`,
} as const;

// MarkdownInputField 中 code block 的默认高度，避免初始占位过高
const DEFAULT_INPUT_CODE_BLOCK_HEIGHT = 120;

/** 输入框内编辑器正文默认字号（覆盖 MarkdownEditor content 的 15px / paragraph-lg） */
const INPUT_FIELD_EDITOR_CONTENT_FONT_SIZE = 14;

// 定义旋转动画
const stopIconRotate = new Keyframes('stopIconRotate', {
  '0%': {
    transform: 'rotate(0deg)',
  },
  '100%': {
    transform: 'rotate(360deg)',
  },
});
const genStyle: GenerateStyle<
  ChatTokenType & { disableHoverAnimation?: boolean }
> = (token) => {
  const hoverStyle = token.disableHoverAnimation
    ? {}
    : {
        '&:hover': {
          boxShadow: 'var(--shadow-control-lg)',
        },
      };

  return {
    [token.componentCls]: {
      width: '100%',
      height: '100%',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: INPUT_FIELD_PADDING.NONE,
      background: 'var(--color-gray-bg-card-white)',
      borderRadius: '12px',
      minHeight: '48px',
      maxWidth: 980,
      position: 'relative',
      transition: 'box-shadow 0.3s',
      '> * ': {
        boxSizing: 'border-box',
      },
      boxShadow: 'var(--shadow-control-base)',
      ...hoverStyle,
      '&-focused': {
        boxShadow: 'var(--shadow-control-lg)',
      },

      '&-enlarged': {
        [`${token.componentCls}-editor`]: {
          flex: 1,
          height: '100%',
          maxHeight: 'none',
          overflow: 'hidden',
          width: '100%',
        },
        [`${token.componentCls}-editor-content`]: {
          flex: 1,
          height: '100%',
          minHeight: '100%',
          maxHeight: 'none',
          overflow: 'auto',
          width: '100%',
        },
      },

      '&-border-wrapper': {
        width: '100%',
        zIndex: 9,
        height: '100%',
        boxSizing: 'border-box',
      },
      '&-content-wrapper': {
        backgroundColor: 'var(--color-gray-bg-card-white)',
        display: 'flex',
        flexDirection: 'column',
        width: '100%',
        height: '100%',
        borderRadius: 'inherit',
      },
      '&-editor': {
        boxSizing: 'border-box',
        borderRadius: 'inherit',
        backgroundColor: 'var(--color-gray-bg-card-white)',
        width: '100%',
        zIndex: 9,
        maxHeight: 400,
        height: '100%',
        overflowY: 'visible',
        cursor: 'text',
        scrollbarColor: 'var(--color-gray-text-secondary) transparent',
        scrollbarWidth: 'thin',
        '&&-disabled': {
          backgroundColor: 'rgba(0,0,0,0.04)',
          cursor: 'not-allowed',
        },
        'div[data-be="paragraph"]': {
          margin: '0 !important',
          padding: '0 !important',
        },
        [`${token.antCls}-agentic-md-editor-content`]: {
          fontSize: INPUT_FIELD_EDITOR_CONTENT_FONT_SIZE,
          font: `var(--font-text-paragraph-base, ${INPUT_FIELD_EDITOR_CONTENT_FONT_SIZE}px / ${token.lineHeight} ${token.fontFamily})`,
          letterSpacing: 'var(--letter-spacing-paragraph-base, normal)',
        },
      },
      // 仅覆盖 MarkdownInputField 内的代码块默认高度（void / SimpleCodeBlock / Ace 共用外壳）
      '& [data-be="code"]': {
        height: `${DEFAULT_INPUT_CODE_BLOCK_HEIGHT}px !important`,
        minHeight: `${DEFAULT_INPUT_CODE_BLOCK_HEIGHT}px !important`,
        maxHeight: `${DEFAULT_INPUT_CODE_BLOCK_HEIGHT}px !important`,
        minWidth: '0 !important',
        maxWidth: '100% !important',
        margin: '0.5em 0 !important',
        padding: '8px 12px !important',
        boxSizing: 'border-box',
        background: 'var(--color-gray-bg-card-light) !important',
        color:
          'var(--color-gray-text-default, rgba(20, 22, 28, 0.88)) !important',
        '& textarea': {
          minHeight: '0 !important',
          height: '100% !important',
        },
      },
      '&-editor-content': {
        display: 'flex',
        flexDirection: 'column',
        flex: 1,
        maxHeight: 'inherit',
        minHeight: 0,
        borderRadius: 'inherit',
        overflow: 'hidden',
        position: 'relative',
        [`@media (max-width: ${MOBILE_BREAKPOINT})`]: {
          [INPUT_FIELD_EDITOR_CONTENT_PADDING_MOBILE_CSS_VAR]:
            MOBILE_INPUT_FIELD_EDITOR_CONTENT_PADDING_DEFAULT,
          padding: `var(${INPUT_FIELD_EDITOR_CONTENT_PADDING_MOBILE_CSS_VAR}, ${MOBILE_PADDING})`,
        },
      },
      '&-has-tools-wrapper': {
        borderBottomLeftRadius: 0,
        borderBottomRightRadius: 0,
      },
      '&&-disabled': {
        backgroundColor: 'rgba(0,0,0,0.04)',
        cursor: 'not-allowed',
        opacity: 0.5,
        padding: 0,
      },
      '&-loading': {
        cursor: 'not-allowed',
      },
      '&-typing': {
        cursor: 'not-allowed',
      },
      '&-typing-hint': {
        position: 'absolute',
        left: 'var(--padding-3x)',
        top: '10%',
        pointerEvents: 'none',
        zIndex: 10,
        display: 'flex',
        alignItems: 'center',
        gap: 6,
        color: 'rgba(0,0,0,0.35)',
        fontSize: 13,
        userSelect: 'none',
      },
      '&-typing-hint-dots': {
        display: 'inline-flex',
        gap: 3,
        alignItems: 'center',
      },
      '&-send-tools': {
        boxSizing: 'border-box',
        display: 'flex',
        gap: '8px',
        alignItems: 'center',
        font: 'var(--font-text-body-base)',
        color: 'var(--color-gray-text-default)',
      },
      // 输入框工具行附加组件（分支触发器 / 上下文用量指示）
      '&-composer-extras': {
        display: 'flex',
        gap: '8px',
        alignItems: 'center',
        minWidth: 0,
      },
      '&-skill-mode &-editor-content': {
        borderRadius: 0,
      },
      '&-tools-wrapper': {
        // 使用 minHeight，避免在 border-box 下固定 height 与 paddingBottom
        // 争用导致内容区 < 32px、Toggle 工具与发送区纵向错位
        minHeight: '32px',
        backgroundColor: 'var(--color-gray-bg-card-white)',
        display: 'flex',
        boxSizing: 'border-box',
        borderRadius: 0,
        borderBottomLeftRadius: 'inherit',
        borderBottomRightRadius: 'inherit',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 8,
        width: '100%',
        paddingLeft: 'var(--padding-3x)',
        paddingRight: 'var(--padding-3x)',
        paddingBottom: 'var(--padding-3x)',
        [`@media (max-width: ${MOBILE_BREAKPOINT})`]: {
          paddingLeft: MOBILE_PADDING,
          paddingRight: MOBILE_PADDING,
          paddingBottom: MOBILE_PADDING,
        },
      },
      '&-send-actions': {
        position: 'absolute',
        userSelect: 'none',
        right: 12,
        bottom: 8,
        boxSizing: 'border-box',
        zIndex: 99,
        display: 'flex',
        gap: '4px',
        alignItems: 'center',
        font: 'var(--font-text-body-base)',
        color: 'var(--color-gray-text-default)',
      },
      '&-quick-actions': {
        position: 'absolute',
        userSelect: 'none',
        width: '32px',
        top: 12,
        right: 12,
        boxSizing: 'border-box',
        zIndex: 99,
        display: 'flex',
        gap: '8px',
        alignItems: 'center',
        justifyContent: 'center',
        '&-vertical': {
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'flex-start',
          height: 'auto',
          minHeight: '60px', // 确保有足够的高度显示多个按钮
        },
      },
      '&-send-has-tools': {
        boxSizing: 'border-box',
        position: 'relative',
        left: 'inherit',
        right: 'inherit',
        bottom: 'inherit',
        top: 'inherit',
      },

      // 旋转动画样式
      '.stop-icon-ring': {
        transition: 'transform 0.1s ',
        transformOrigin: '16px 16px',
        animationName: stopIconRotate,
        animationDuration: '1s',
        animationTimingFunction: 'linear',
        animationIterationCount: 'infinite',
      },
    },

    // 拖拽文件覆盖层（对齐 dtcoder-ide chat-dnd-overlay 视觉）
    [`${token.componentCls}-dnd-overlay`]: {
      position: 'absolute',
      inset: 0,
      zIndex: 1000,
      borderRadius: 'inherit',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      pointerEvents: 'none',
      backgroundColor: 'var(--color-primary-hover, rgba(22, 119, 255, 0.08))',
      border: `1.5px dashed ${token.colorPrimary}`,
      boxSizing: 'border-box',
    },
    [`${token.componentCls}-dnd-overlay-text`]: {
      display: 'inline-flex',
      alignItems: 'center',
      gap: 6,
      padding: '6px 12px',
      borderRadius: token.borderRadiusLG,
      backgroundColor: 'var(--color-gray-bg-card-white)',
      color: 'var(--color-gray-text-default)',
      font: 'var(--font-text-paragraph-base)',
      boxShadow: 'var(--shadow-control-base)',
    },

    // 建议问题区（对齐 dtcoder-ide interactive-input-followups 布局）
    [`${token.componentCls}-followups`]: {
      display: 'flex',
      flexWrap: 'wrap',
      gap: '8px',
      width: '100%',
      maxWidth: 980,
      marginTop: '12px',
      font: 'var(--font-text-body-base)',
    },
    [`${token.componentCls}-followups-item`]: {
      display: 'inline-flex',
      alignItems: 'center',
      gap: 6,
      maxWidth: '100%',
      padding: '5px 12px',
      border: `1px solid ${token.colorBorderSecondary}`,
      borderRadius: '999px',
      backgroundColor: 'var(--color-gray-bg-card-white)',
      color: 'var(--color-gray-text-default)',
      font: 'var(--font-text-paragraph-base)',
      cursor: 'pointer',
      transition: 'all 0.2s ease',
      '&:hover': {
        borderColor: token.colorPrimary,
        color: token.colorPrimary,
        backgroundColor: token.colorBgContainer,
      },
      '&:focus-visible': {
        outline: `2px solid ${token.colorPrimary}`,
        outlineOffset: 1,
      },
    },
    [`${token.componentCls}-followups-item-icon`]: {
      display: 'inline-flex',
      alignItems: 'center',
      flexShrink: 0,
    },
    [`${token.componentCls}-followups-item-text`]: {
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      whiteSpace: 'nowrap',
    },
    [`${token.componentCls}-before-tools`]: {
      display: 'flex',
      gap: 8,
      width: '100%',
      maxWidth: '980px',
      marginBottom: '12px',
      font: 'var(--font-text-body-base)',
      color: 'var(--color-gray-text-default)',
      '> div': {
        cursor: 'pointer',
      },
    },

    [`${token.componentCls}-top-area`]: {
      display: 'flex',
      width: '100%',
      maxWidth: '980px',
      marginBottom: '8px',
      font: 'var(--font-text-body-base)',
      color: 'var(--color-gray-text-default)',
    },
  };
};

/**
 * Probubble
 * @param prefixCls
 * @param disableHoverAnimation 是否禁用 hover 动画
 * @returns
 */
export function useStyle(prefixCls?: string, disableHoverAnimation?: boolean) {
  return useEditorStyleRegister(
    'MarkdownInputField',
    useCallback(
      (token: ChatTokenType) => {
        const proChatToken = {
          ...token,
          componentCls: `.${prefixCls}`,
          disableHoverAnimation,
        };

        return [resetComponent(proChatToken), genStyle(proChatToken)];
      },
      [prefixCls, disableHoverAnimation],
    ),
  );
}
