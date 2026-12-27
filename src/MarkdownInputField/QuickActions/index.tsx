import classNames from 'clsx';
import RcResizeObserver from '../../Primitives/ResizeObserver';
import React, { useState } from 'react';
import { useRefFunction } from '../../Hooks/useRefFunction';
import type { MarkdownEditorInstance } from '../../MarkdownEditor';
import type { AttachmentFile } from '../AttachmentButton/types';
import Enlargement from '../Enlargement';
import { RefinePromptButton } from '../RefinePromptButton';
import { MARKDOWN_INPUT_FIELD_TEST_IDS } from '../testIds';
import type { FileUploadStatus } from '../types/shared';

/**
 * `quickActionRender` 入参的派生子集类型。
 *
 * 公开 API（`MarkdownInputFieldProps.quickActionRender`）的入参是
 * `MarkdownInputFieldProps & attachment & { ... }` 的「上帝接口」类型，下游
 * `QuickActions` 内部实际只透传以下稳定字段；用此命名子集替代历史 `props: any`，
 * 既保持运行时行为不变，又恢复编辑器侧的类型提示。
 */
export interface QuickActionRenderProps {
  value?: string;
  fileMap?: Map<string, AttachmentFile>;
  onFileMapChange?: (fileMap?: Map<string, AttachmentFile>) => void;
  isHover: boolean;
  isLoading: boolean;
  fileUploadStatus: FileUploadStatus;
}

export interface QuickActionsProps {
  /** 当前输入值 */
  value?: string;

  /** 文件映射表 */
  fileMap?: Map<string, AttachmentFile>;

  /** 文件映射表变化回调 */
  onFileMapChange?: (fileMap?: Map<string, AttachmentFile>) => void;

  /** 是否悬停 */
  isHover?: boolean;

  /** 是否加载中 */
  isLoading?: boolean;

  /** 是否禁用 */
  disabled?: boolean;

  /** 文件上传状态 */
  fileUploadStatus?: FileUploadStatus;

  /** 提示词优化配置 */
  refinePrompt?: {
    enable: boolean;
    onRefine: (input: string) => Promise<string>;
  };

  /** Markdown 编辑器实例 */
  editorRef?: React.MutableRefObject<MarkdownEditorInstance | null | undefined>;

  /** 值变化回调 */
  onValueChange?: (value: string) => void;

  /** 自定义渲染函数（与公开 API `MarkdownInputFieldProps.quickActionRender` 同签名） */
  quickActionRender?: (props: QuickActionRenderProps) => React.ReactNode[];

  /** CSS 类名前缀 */
  prefixCls?: string;

  /** hash ID */
  hashId?: string;

  /** resize 回调 */
  onResize?: (width: number, rightOffset: number) => void;

  /** 是否支持编辑器放大功能 */
  enlargeable?: boolean;

  /** 是否处于放大状态 */
  isEnlarged?: boolean;

  /** 放大按钮点击回调 */
  onEnlargeClick?: () => void;
}

/**
 * QuickActions 组件 - 快速操作区域
 *
 * @description 在编辑区域右上角渲染快速操作按钮，包括提示词优化等功能
 */
export const QuickActions = React.forwardRef<HTMLDivElement, QuickActionsProps>(
  (
    {
      value,
      fileMap,
      onFileMapChange,
      isHover = false,
      isLoading = false,
      disabled = false,
      fileUploadStatus = 'done',
      refinePrompt,
      editorRef,
      onValueChange,
      quickActionRender,
      prefixCls = 'ant-agentic-md-input-field',
      hashId = '',
      onResize,
      isEnlarged = false,
      onEnlargeClick,
      enlargeable = false,
    },
    ref,
  ) => {
    const [refineStatus, setRefineStatus] = useState<'idle' | 'loading'>(
      'idle',
    );

    /**
     * 统一应用内容到编辑器与受控值
     */
    const applyEditorContent = useRefFunction((text: string) => {
      editorRef?.current?.store?.setMDContent(text);
      onValueChange?.(text);
    });

    /**
     * 处理提示词优化
     */
    const handleRefine = useRefFunction(async () => {
      if (!refinePrompt?.enable) return;
      if (!refinePrompt?.onRefine) return;
      if (refineStatus === 'loading') return;
      const current =
        editorRef?.current?.store?.getMDContent?.() ?? value ?? '';
      setRefineStatus('loading');
      try {
        const refined = await refinePrompt.onRefine(current);
        applyEditorContent(refined ?? '');
        setRefineStatus('idle');
      } catch (e) {
        setRefineStatus('idle');
      }
    });

    return (
      <RcResizeObserver
        onResize={(e) => {
          try {
            if (typeof window === 'undefined') {
              onResize?.(e.offsetWidth, 0);
              return;
            }
            const element = ref && 'current' in ref ? ref.current : null;
            if (!element) {
              onResize?.(e.offsetWidth, 0);
              return;
            }
            const styles = window.getComputedStyle(element as Element);
            const right = parseFloat(styles.right || '0');
            const rightOffset = Number.isNaN(right) ? 0 : right;
            onResize?.(e.offsetWidth, rightOffset);
          } catch {}
        }}
      >
        <div
          ref={ref}
          onBlur={(e) => {
            e.stopPropagation();
          }}
          onFocus={(e) => {
            e.stopPropagation();
          }}
          contentEditable={false}
          onClick={(e) => {
            e.stopPropagation();
            e.preventDefault();
          }}
          onKeyDown={(e) => {
            e.stopPropagation();
            e.preventDefault();
          }}
          className={classNames(`${prefixCls}-quick-actions`, hashId, {
            [`${prefixCls}-quick-actions-vertical`]: enlargeable,
          })}
          data-testid={MARKDOWN_INPUT_FIELD_TEST_IDS.QUICK_ACTIONS}
        >
          {[
            // Enlargement组件 - 显示在最上方
            enlargeable && (
              <Enlargement
                key="enlargement"
                isEnlarged={isEnlarged}
                onEnlargeClick={onEnlargeClick}
              />
            ),
            // 自定义快速操作按钮
            ...(quickActionRender
              ? quickActionRender({
                  value,
                  fileMap,
                  onFileMapChange,
                  isHover,
                  isLoading,
                  fileUploadStatus,
                  // 仅透传子集字段；公开类型为 `MarkdownInputFieldProps & attachment & ...`，
                  // 这里的实际可用字段在 JSDoc 中已说明，类型层用 `as` 收敛而非 `as any`。
                } as QuickActionRenderProps)
              : []),
            // 提示词优化按钮（有 refinePrompt 即渲染，enable 由 handleRefine 内校验）
            ...(refinePrompt
              ? [
                  <RefinePromptButton
                    key="refine-prompt"
                    isHover={isHover}
                    disabled={disabled}
                    status={refineStatus}
                    onRefine={handleRefine}
                  />,
                ]
              : []),
          ].filter(Boolean)}
        </div>
      </RcResizeObserver>
    );
  },
);

QuickActions.displayName = 'QuickActions';
