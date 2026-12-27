import { Flex } from '../Primitives';
import classNames from 'clsx';
import React from 'react';

import {
  genStyleHooks,
  resetComponent,
  type GenStyleFn,
} from '../Hooks/useStyle';
import { formatTime } from '../Utils/formatTime';
import { BubbleProps, MessageBubbleData } from './type';
import { hasRenderableContent } from './utils/hasRenderableContent';

const TITLE_GAP = 8;

const getFlexDirection = (
  placement: BubbleProps['placement'],
): React.CSSProperties['flexDirection'] => {
  return placement === 'left' ? 'row' : 'row-reverse';
};

/**
 * BubbleTitle 组件属性
 */
export interface TitleProps {
  /** 标题内容 */
  title: React.ReactNode;
  /** 布局位置 */
  placement?: BubbleProps['placement'];
  /** 时间信息 */
  time?: MessageBubbleData['updateAt'] | MessageBubbleData['createAt'];
  /** 自定义类名 */
  className?: string;
  /** 前缀类名 */
  prefixClass?: string;
  /** 自定义样式 */
  style?: React.CSSProperties;
  /** 气泡名称类名 */
  bubbleNameClassName?: string;
  /** 名称区域样式 */
  bubbleNameStyle?: React.CSSProperties;
  /** 引用内容 */
  quote?: React.ReactNode;
}

const genStyle: GenStyleFn<'BubbleTitle'> = (token) => {
  return {
    [token.componentCls]: {
      font: 'var(--font-text-h6-base)',
      letterSpacing: ['var(--letter-spacing-h6-base, normal)', 'normal'],
      textAlign: 'justify',
      color: 'var(--color-gray-text-default)',
      '&-name': {
        fontWeight: 600,
        fontSize: '1em',
        color: 'var(--color-gray-text-default)',
        display: 'flex',
        alignItems: 'center',
      },
      '&-time': {
        visibility: 'hidden',
        font: 'var(--font-text-body-sm)',
        letterSpacing: 'var(--letter-spacing-body-sm, normal)',
        color: 'var(--color-gray-text-light)',
      },
      '&:hover, &:focus-within': {
        [`${token.componentCls}-time`]: {
          visibility: 'visible',
        },
      },
    },
  };
};

const useGenStyle = genStyleHooks('BubbleTitle', (token, info) => [
  resetComponent(token),
  genStyle(token, info),
]);

const useStyle = (prefixCls?: string) => {
  const [, hashId] = useGenStyle(prefixCls ?? 'BubbleTitle');
  return { hashId };
};

/**
 * BubbleTitle 组件
 *
 * 显示聊天气泡的标题和时间，支持左右布局
 *
 * @example
 * ```tsx
 * <BubbleTitle
 *   title="AI助手"
 *   time={new Date()}
 *   placement="left"
 * />
 * ```
 */
const BubbleTitleComponent: React.FC<TitleProps> = ({
  style,
  prefixClass = 'BubbleTitle',
  className,
  placement,
  time,
  bubbleNameClassName,
  bubbleNameStyle,
  quote,
  title,
}) => {
  const { hashId } = useStyle(prefixClass);
  const hasTitle = hasRenderableContent(title);
  const hasTime = time !== undefined && time !== null;
  if (!hasTitle && !hasTime)
    return hasRenderableContent(quote) ? <>{quote}</> : null;

  const flexStyle: React.CSSProperties = {
    flexDirection: getFlexDirection(placement),
    display: 'flex',
    alignItems: 'center',
    ...style,
  };

  return (
    <>
      <Flex
        className={classNames(hashId, prefixClass, className)}
        style={flexStyle}
        gap={TITLE_GAP}
        data-testid="bubble-title"
      >
        {hasTitle && (
          <span
            className={classNames(`${prefixClass}-name`, bubbleNameClassName)}
            style={bubbleNameStyle}
          >
            {title}
          </span>
        )}
        {hasTime && (
          <time
            className={classNames(`${prefixClass}-time`, hashId)}
            data-testid="bubble-time"
          >
            {formatTime(time)}
          </time>
        )}
      </Flex>
      {quote}
    </>
  );
};

export const BubbleTitle = React.memo(BubbleTitleComponent);
BubbleTitle.displayName = 'BubbleTitle';
