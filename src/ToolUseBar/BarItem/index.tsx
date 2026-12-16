import classNames from 'clsx';
import { useMergedState } from 'rc-util';
import React, { memo, useMemo } from 'react';
import { useRefFunction } from '../../Hooks/useRefFunction';
import {
  ToolContent,
  ToolExpand,
  ToolHeaderRight,
  ToolImage,
  ToolTime,
} from './Content';

export interface ToolCall {
  flow?: import('../../ConversationFlow/types').FlowStep;
  id: string;
  toolName: React.ReactNode;
  toolTarget: React.ReactNode;
  time?: React.ReactNode;
  icon?: React.ReactNode;
  errorMessage?: string;
  type?: 'summary' | 'normal' | string;
  content?: React.ReactNode;
  status?: 'idle' | 'loading' | 'success' | 'error';
  testId?: string;
}

export interface ToolUseBarItemProps {
  tool: ToolCall;
  prefixCls: string;
  hashId: string;
  onClick?: (id: string) => void;
  isActive?: boolean;
  onActiveChange?: (id: string, active: boolean) => void;
  isExpanded?: boolean;
  onExpandedChange?: (id: string, expanded: boolean) => void;
  defaultExpanded?: boolean;
  light?: boolean;
  disableAnimation?: boolean;
}

const ToolUseBarItemComponent: React.FC<ToolUseBarItemProps> = ({
  tool,
  prefixCls,
  hashId,
  onClick,
  isActive,
  onActiveChange,
  isExpanded,
  onExpandedChange,
  defaultExpanded,
  light = false,
  disableAnimation = false,
}) => {
  // 使用 useMergedState 来管理展开状态
  const [expanded, setExpanded] = useMergedState(defaultExpanded ?? false, {
    value: isExpanded,
    onChange: onExpandedChange
      ? (value) => onExpandedChange(tool.id, value)
      : undefined,
  });

  const showContent = useMemo(() => {
    return !!(tool.status === 'error' && tool.errorMessage) || !!tool.content;
  }, [tool.status, tool.errorMessage, tool.content]);

  // 使用 useMemo 优化样式类名
  const toolClassName = useMemo(() => {
    return classNames(`${prefixCls}-tool ${hashId}`, {
      [`${prefixCls}-tool-success`]: tool.status === 'success',
      [`${prefixCls}-tool-loading`]: tool.status === 'loading',
      [`${prefixCls}-tool-loading-light`]: tool.status === 'loading' && light,
      [`${prefixCls}-tool-error`]: tool.status === 'error',
      [`${prefixCls}-tool-idle`]: tool.status === 'idle',
      [`${prefixCls}-tool-active`]: isActive && !expanded,
      [`${prefixCls}-tool-expanded`]: expanded,
      [`${prefixCls}-tool-light`]: light,
    });
  }, [prefixCls, hashId, tool.status, light, isActive, expanded]);

  const toolBarClassName = useMemo(() => {
    return classNames(`${prefixCls}-tool-bar`, hashId);
  }, [prefixCls, hashId]);

  const toolHeaderClassName = useMemo(() => {
    return classNames(`${prefixCls}-tool-header`, hashId);
  }, [prefixCls, hashId]);

  const interactive = showContent || !!onClick || !!onActiveChange;

  const activate = useRefFunction(() => {
    onClick?.(tool.id);
    if (showContent) {
      setExpanded(!expanded);
    } else {
      onActiveChange?.(tool.id, !isActive);
    }
  });

  const handleClick = useRefFunction((e: React.MouseEvent<HTMLDivElement>) => {
    // A click may originate on an icon or span inside a custom control.
    const control = (e.target as Element).closest(
      'a, button, input, textarea, select, label, [role="button"], [role="link"], [contenteditable="true"]',
    );
    if (control && control !== e.currentTarget) return;
    activate();
  });

  const handleKeyDown = useRefFunction(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (
        e.target !== e.currentTarget ||
        e.defaultPrevented ||
        e.nativeEvent.isComposing ||
        (e.key !== 'Enter' && e.key !== ' ')
      )
        return;
      e.preventDefault();
      if (!e.repeat) activate();
    },
  );

  const handleExpandClick = useRefFunction(
    (e: React.MouseEvent<HTMLDivElement>) => {
      e.stopPropagation(); // 阻止事件冒泡到父元素
      setExpanded(!expanded);
    },
  );

  if (tool.type === 'summary') {
    return (
      <ToolContent
        tool={tool}
        prefixCls={prefixCls}
        hashId={hashId}
        light={light}
        showContent={true}
        expanded={true}
        disableAnimation={disableAnimation}
      />
    );
  }

  return (
    <div
      key={tool.id}
      data-testid={tool.testId ?? 'ToolUserItem'}
      className={classNames(toolClassName, {
        [`${prefixCls}-tool-collapsed`]: !showContent,
      })}
    >
      <div
        className={classNames(toolBarClassName, {
          [`${prefixCls}-tool-bar-collapsed`]: !showContent,
        })}
        data-testid="tool-user-item-tool-bar"
        role={interactive ? 'button' : undefined}
        tabIndex={interactive ? 0 : undefined}
        aria-expanded={showContent ? expanded : undefined}
        aria-pressed={!showContent && onActiveChange ? !!isActive : undefined}
        onClick={interactive ? handleClick : undefined}
        onKeyDown={interactive ? handleKeyDown : undefined}
      >
        <div
          className={toolHeaderClassName}
          data-testid="tool-user-item-tool-header"
        >
          <ToolImage
            tool={tool}
            prefixCls={prefixCls}
            hashId={hashId}
            disableAnimation={disableAnimation}
          />
        </div>
        <ToolHeaderRight
          tool={tool}
          prefixCls={prefixCls}
          hashId={hashId}
          light={light}
          disableAnimation={disableAnimation}
        />
        {tool.time || showContent ? (
          <div className={classNames(`${prefixCls}-tool-time-expand`, hashId)}>
            <ToolTime tool={tool} prefixCls={prefixCls} hashId={hashId} />
            <ToolExpand
              showContent={showContent}
              expanded={expanded}
              prefixCls={prefixCls}
              hashId={hashId}
              onExpandClick={handleExpandClick}
              disableAnimation={disableAnimation}
            />
          </div>
        ) : null}
      </div>
      <ToolContent
        tool={tool}
        prefixCls={prefixCls}
        hashId={hashId}
        light={light}
        showContent={showContent}
        expanded={expanded}
        disableAnimation={disableAnimation}
      />
    </div>
  );
};

// 使用 memo 优化组件，避免不必要的重新渲染
export const ToolUseBarItem = memo(ToolUseBarItemComponent);
