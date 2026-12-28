import { useCallback } from 'react';
import {
  ChatTokenType,
  CSSInterpolation,
  resetComponent,
  useEditorStyleRegister,
} from '../Hooks/useStyle';
import { BubbleProps } from './type';

/** 气泡内容最大宽度上限（与 Markdown 编辑器内容容器对齐） */
const BUBBLE_CONTENT_MAX_WIDTH = 'min(860px,100%)';
/** 气泡内容圆角，与设计系统对齐 */
const BUBBLE_CONTENT_RADIUS = '12px';
/** 用户气泡最大宽度（设计稿约束） */
const USER_BUBBLE_MAX_WIDTH = '668px';

const genStyle = (token: ChatTokenType) => {
  const bubble = token.componentCls + '-bubble';
  const files = token.antCls + '-agentic-md-editor-file-view-list';
  return {
    '@keyframes agenticFlowAvatar': {
      '50%': { transform: 'translateY(-2px)', opacity: 0.7 },
    },
    [token.componentCls]: {
      '&-bubble': {
        position: 'relative',
        maxWidth: '100vw',
        cursor: 'pointer',
        '&[data-conversation-flow]': {
          minWidth: 0,
          maxWidth: '100%',
          [`& ${bubble}-avatar-title`]: {
            alignItems: 'center',
            gap: token.marginXS,
            maxWidth: '100%',
            paddingInline: 0,
            fontSize: token.fontSize,
          },
          [`& ${bubble}-avatar, & ${bubble}-avatar-emoji, & [data-flow-avatar]`]:
            {
              flex: '0 0 20px',
              width: 20,
              height: 20,
              lineHeight: '20px',
              fontSize: 16,
              '& img': { objectFit: 'cover' },
              '&[data-flow-assistant]': {
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: token.colorPrimary,
                backgroundColor: token.colorPrimaryBg,
              },
            },
          [`& ${bubble}-title, & ${bubble}-title-name`]: {
            minWidth: 0,
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            fontSize: 'inherit',
          },
          [`& ${bubble}-content, & ${bubble}-after`]: {
            boxSizing: 'border-box',
          },
          [`& ${bubble}-content-user`]: {
            padding: `${token.paddingXS}px ${token.paddingSM}px`,
            maxWidth: `min(90%,${USER_BUBBLE_MAX_WIDTH})`,
          },
          [`& > ${bubble}-after > div`]: { flex: '1 1 auto' },
          // The user toolbar appears below the text on hover or keyboard focus.
          [`& > ${bubble}-after-user`]: { marginBlockStart: 28 },
          [`& ${files}`]: {
            flexWrap: 'wrap',
            maxWidth: '100%',
            padding: 0,
            gap: token.marginXS,
            '&-image': {
              flexShrink: 0,
              background: token.colorFillQuaternary,
              borderRadius: token.borderRadius,
              overflow: 'hidden',
              '& img': { objectFit: 'contain' },
            },
            '&-video-row, &-video-thumb': { maxWidth: '100%' },
            '&-vertical': {
              display: 'grid',
              width: '100%',
              gridTemplateColumns:
                'repeat(auto-fill,minmax(min(100%,220px),1fr))',
            },
            '&-item, &-more-file-container': {
              width: '100%',
              minWidth: 0,
              boxSizing: 'border-box',
              margin: 0,
              padding: token.paddingXS,
              borderRadius: token.borderRadiusLG,
              boxShadow: 'inset 0 0 0 1px ' + token.colorBorderSecondary,
            },
            '&-item-file-icon': { flexShrink: 0 },
            '&-item-file-info': { flex: 1, minWidth: 0 },
            '&-item-file-name, &-item-file-name-text': {
              width: '100%',
              maxWidth: '100%',
            },
          },
          [`& ${files}-vertical${files}-right`]: {
            // Fill from the message edge while retaining the content direction.
            direction: 'rtl',
            '& > *': { direction: 'ltr' },
          },
          [`&${token.antCls}-flex-rtl ${files}-vertical${files}-right`]: {
            direction: 'ltr',
            '& > *': { direction: 'rtl' },
          },
        },

        '&&-compact': {
          padding: 'var(--padding-0-5x)',
        },
        '&:hover, &:focus-within': {
          [`${token.componentCls}-bubble-title-time`]: {
            visibility: 'visible',
          },
        },
      },

      '.agentic-md-editor-code': {
        borderRadius: '12px !important',
        overflow: 'auto',
        padding: 'var(--padding-3x)',
      },
      '&-bubble-avatar': {
        width: 40,
        height: 40,
      },
      '&-bubble-avatar-title': {
        '& [data-flow-avatar=active]': {
          display: 'inline-flex',
          animation: 'agenticFlowAvatar 1.6s ease-in-out infinite',
          '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
        },
        lineHeight: '20px',
        textAlign: 'justify',
        letterSpacing: 'normal',
        color: 'var(--color-gray-text-default)',
        fontSize: '1em',
        display: 'flex',
        gap: 'var(--margin-1x)',
        '&-pure': {
          paddingLeft: '20px',
        },
        '&-quote': {
          marginBottom: '0px',
          flexDirection: 'column',
        },
      },
      '&-bubble-avatar-emoji': {
        fontSize: 24,
        textAlign: 'center',
        lineHeight: '36px',
      },
      '&-bubble-container': {
        width: '100%',
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
        '&-pure': {
          gap: 8,
        },
        '&-right': {
          alignItems: 'flex-end',
        },
        '&-left': {
          alignItems: 'flex-start',
        },
      },
      '&-bubble-content': {
        fontSize: '1em',
        minHeight: '2em',
        maxWidth: BUBBLE_CONTENT_MAX_WIDTH,
        justifyContent: 'center',
        gap: 0,
        lineHeight: '22px',
        padding: 0,
        backdropFilter: 'blur(10px)',
        color: 'var(--color-gray-text-secondary)',
        width: 'max-content',
        borderRadius: BUBBLE_CONTENT_RADIUS,
        background: 'var(--color-gray-bg-card-white)',
        boxShadow: 'var(--shadow-control-base)',
        display: 'flex',
        flexDirection: 'column',
        zIndex: 0,
        '&&-compact': {
          minHeight: '38px',
          padding: '0px',
        },
        '&&-pure': {
          width: '100%',
          boxShadow: 'none !important',
          background: 'transparent',
          backgroundColor: 'transparent',
          color: 'var(--color-gray-text-default)',
        },
        '&-standalone': {
          maxWidth: BUBBLE_CONTENT_MAX_WIDTH,
        },
        // 换行仅作用于 Markdown 正文节点（不再对 bubble-content 使用 `*`）
        [`& ${token.antCls}-agentic-md-editor-content div[data-be="paragraph"],
          & ${token.antCls}-agentic-md-editor-content h1,
          & ${token.antCls}-agentic-md-editor-content h2,
          & ${token.antCls}-agentic-md-editor-content h3,
          & ${token.antCls}-agentic-md-editor-content h4,
          & ${token.antCls}-agentic-md-editor-content h5,
          & ${token.antCls}-agentic-md-editor-content h6,
          & ${token.antCls}-agentic-md-editor-content li,
          & ${token.antCls}-agentic-md-editor-content blockquote`]: {
          whiteSpace: 'normal',
          wordBreak: 'normal',
          textWrap: 'wrap',
          overflowWrap: 'break-word',
        },
        // 代码块统一规则：换行 + 圆角 + 滚动（合并自原本两段重复的 [data-be="code"] 选择器）
        [`& ${token.antCls}-agentic-md-editor-content div[data-be="code"]`]: {
          whiteSpace: 'pre-wrap',
          wordBreak: 'break-all',
          borderRadius: BUBBLE_CONTENT_RADIUS,
          overflow: 'auto',
        },
        video: {
          borderRadius: BUBBLE_CONTENT_RADIUS,
          overflow: 'auto',
        },
        [`div[data-be="paragraph"]`]: {
          color: 'var(--color-gray-text-default)',
          font: 'var(--font-text-paragraph-lg)',
          letterSpacing: 'var(--letter-spacing-paragraph-lg, normal)',
        },
        img: {
          borderRadius: BUBBLE_CONTENT_RADIUS,
          overflow: 'auto',
        },
      },
      '&-bubble-after': {
        width: 'max-content',
        minWidth: '0px',
        display: 'flex',
        maxWidth: BUBBLE_CONTENT_MAX_WIDTH,
        '&-left': {
          justifyContent: 'flex-start',
          maxWidth: BUBBLE_CONTENT_MAX_WIDTH,
        },
        '&-right': {
          justifyContent: 'flex-end',
          maxWidth: BUBBLE_CONTENT_MAX_WIDTH,
        },
      },
      '&-bubble-before': {
        width: 'max-content',
        minWidth: '0px',
        maxWidth: BUBBLE_CONTENT_MAX_WIDTH,
      },
      '&-bubble-content-right': {
        maxWidth: '75%',
        borderRadius: '16px 16px 2px 16px',
        background:
          'var(--color-primary-control-fill-tag, var(--color-primary-control-fill-secondary-active, rgba(230, 244, 255, 0.92)))',
        color: 'var(--color-gray-text-default, rgba(20, 22, 28, 0.88))',
        boxShadow: 'none',
        // inline-code 基础规则用 code.cls（元素+类）选择器，需匹配相同结构才能覆盖
        [`& code${token.antCls}-agentic-md-editor-content-inline-code`]: {
          background: 'var(--color-primary-a7)',
        },
        // blockquote 竖条：gray-control-fill-secondary（gray-a2）在蓝色背景上消失
        [`& ${token.antCls}-agentic-md-editor-content blockquote::before`]: {
          backgroundColor: 'var(--color-primary-a7)',
        },
        // hr 分割线：gray-border-light（gray-a3）在蓝色背景上不可见
        [`& ${token.antCls}-agentic-md-editor-content hr`]: {
          borderTopColor: 'var(--color-primary-a7)',
        },
        // 链接下划线：gray-border-light 在蓝色背景上不可见
        [`& ${token.antCls}-agentic-md-editor-content a`]: {
          textDecorationColor: 'var(--color-primary-a7)',
        },
        '&&-pure': {
          background: 'var(--color-primary-control-fill-primary)',
        },
      },

      // 用户消息特定样式
      '&-bubble-user': {
        '&-avatar-title-user': {
          flexDirection: 'row-reverse', // 用户消息头像和标题顺序相反
          justifyContent: 'flex-end',
        },
        '&-container-user': {
          alignItems: 'flex-end',
          maxWidth: `max(${USER_BUBBLE_MAX_WIDTH},75%)`,
        },
        '&-content-user': {
          background: 'var(--color-primary-bg-card-light)',
          color: 'var(--color-gray-text-default)',
          borderRadius: '12px 12px 2px 12px',
          maxWidth: USER_BUBBLE_MAX_WIDTH,
          // inline-code 基础规则用 code.cls（元素+类）选择器，需匹配相同结构才能覆盖
          [`& code${token.antCls}-agentic-md-editor-content-inline-code`]: {
            background: 'var(--color-primary-control-fill-secondary-active)',
          },
          // blockquote 竖条：gray-control-fill-secondary（gray-a2）在浅蓝背景上消失
          [`& ${token.antCls}-agentic-md-editor-content blockquote::before`]: {
            backgroundColor: 'var(--color-primary-control-fill-primary)',
          },
          // hr 分割线：gray-border-light（gray-a3）在浅蓝背景上不可见
          [`& ${token.antCls}-agentic-md-editor-content hr`]: {
            borderTopColor: 'var(--color-primary-a5)',
          },
          // 链接下划线：gray-border-light 在浅蓝背景上不可见
          [`& ${token.antCls}-agentic-md-editor-content a`]: {
            textDecorationColor: 'var(--color-primary-a5)',
          },
          '&&-pure': {
            background: 'var(--color-primary-control-fill-primary)',
          },
        },
        '&-before-user': {
          justifyContent: 'flex-end',
        },
        '&-after-user': {
          justifyContent: 'flex-end',
        },
      },

      // AI消息特定样式
      '&-bubble-ai': {
        '&-avatar-title-ai': {
          flexDirection: 'row', // AI消息头像和标题正常顺序
          justifyContent: 'flex-start',
        },
        '&-container-ai': {
          alignItems: 'flex-start',
        },
        '&-content-ai': {
          background: 'var(--color-gray-bg-card-white)',
          color: 'var(--color-gray-text-secondary)',
          borderRadius: '12px',
          '&&-pure': {
            boxShadow: 'none',
            backgroundColor: 'transparent',
            color: 'var(--color-gray-text-default)',
          },
        },
        '&-before-ai': {
          justifyContent: 'flex-start',
        },
        '&-after-ai': {
          justifyContent: 'flex-start',
        },
      },
    },
  };
};

/**
 * 注册 Bubble 组件样式。
 *
 * 名称样式由 BubbleTitle 的稳定语义类负责，自定义类名不再创建独立样式缓存。
 *
 * @param prefixCls 组件前缀
 * @param _classNames 保留内部调用兼容性
 */
export function useStyle(
  prefixCls?: string,
  _classNames?: BubbleProps['classNames'],
) {
  return useEditorStyleRegister(
    `ListItem-${prefixCls}`,
    useCallback(
      (token: ChatTokenType) => {
        const proChatToken = {
          ...token,
          componentCls: `.${prefixCls}`,
        };

        return [
          resetComponent(proChatToken),
          genStyle(proChatToken),
        ] as CSSInterpolation[];
      },
      [prefixCls],
    ),
  );
}
