import React from 'react';
import { useRefFunction } from '../../Hooks/useRefFunction';
import type { MarkdownEditorInstance } from '../../MarkdownEditor';
import type { AttachmentFile } from '../AttachmentButton/types';
import type { MarkdownInputFieldProps } from '../types/MarkdownInputFieldProps';

interface UseSendHandlerParams {
  props: Pick<
    MarkdownInputFieldProps,
    'disabled' | 'typing' | 'onSend' | 'onContinue' | 'allowEmptySubmit'
  >;
  canSubmit?: (value: string) => boolean;
  /** 来自 SendButton 的可选额外禁用，独立于 props.disabled */
  sendDisabled?: boolean;
  markdownEditorRef: React.MutableRefObject<
    MarkdownEditorInstance | null | undefined
  >;
  /** 防止快速连续触发 onSend；keyboard / 按钮共用 */
  isSendingRef: React.MutableRefObject<boolean>;
  isLoading: boolean;
  setIsLoading: (loading: boolean) => void;
  value: string;
  setValue: (value: string) => void;
  setFileMap?: (fileMap?: Map<string, AttachmentFile>) => void;
  /** 录音中触发发送时需要先停止录音 */
  recording: boolean;
  stopRecording: () => Promise<void>;
  /** 输入历史：发送成功后记录一条（可选，未启用时不记录） */
  pushHistory?: (value: string) => void;
  /** 输入历史：发送 / 清空后重置导航游标（可选） */
  resetHistory?: () => void;
  /** 发送前 gate：返回 true 拦截发送（对齐 IDE guiSlashSendGate） */
  shouldBlockSend?: () => boolean;
  /** 发送成功回调（草稿 commit reason: 'send' 等） */
  onSendSuccess?: () => void;
}

/**
 * 发送消息处理 Hook。
 *
 * 由原 useMarkdownInputFieldHandlers 拆分而来，专门负责：
 *  - 多重发送守卫（disabled / typing / isLoading / isSendingRef / sendDisabled）
 *  - 录音状态下先停止再发送
 *  - 调用 onSend、清空内容、清空 fileMap、维护 isLoading
 *  - 处理 onSend 抛错时的 console + rethrow
 */
export const useSendHandler = ({
  props,
  canSubmit,
  sendDisabled,
  markdownEditorRef,
  isSendingRef,
  isLoading,
  setIsLoading,
  value,
  setValue,
  setFileMap,
  recording,
  stopRecording,
  pushHistory,
  resetHistory,
  shouldBlockSend,
  onSendSuccess,
}: UseSendHandlerParams) => {
  const sendMessage = useRefFunction(async (submittedValue?: string) => {
    // 整体输入禁用
    if (props.disabled) return;
    if (props.typing) return;
    // 防止重复触发：发送中
    if (isLoading) return;
    // ref 守卫：防止 React 异步 setState 期间被再次触发
    if (isSendingRef.current) return;
    // 发送按钮独立禁用（如未上传完成）
    if (sendDisabled) return;
    if (!props.onSend && !props.onContinue) return;
    // 发送前 gate：未配置 slash chip 等场景拦截（对齐 IDE guiSlashSendGate）
    if (submittedValue === undefined && shouldBlockSend?.()) return;

    // Acquire before the first await so recording and followup sends share the
    // same lock as keyboard and button submissions.
    isSendingRef.current = true;
    try {
      if (recording) await stopRecording();
      const mdValue =
        submittedValue ?? markdownEditorRef.current?.store?.getMDContent();

      if (submittedValue === undefined && mdValue !== value && mdValue) {
        setValue(mdValue);
      }

      // 纯空白视为空内容：trim 后为空时统一以空串处理，
      // 这样 allowEmptySubmit 场景下「只有空格」与「完全为空」语义一致。
      const trimmedMdValue = (mdValue ?? '').trim();
      const effectiveValue = trimmedMdValue ? mdValue || '' : '';

      const resume =
        !trimmedMdValue && submittedValue === undefined && props.onContinue;
      if (!resume && !props.allowEmptySubmit && !trimmedMdValue) return;
      if (canSubmit && !canSubmit(effectiveValue)) return;
      if (resume) {
        setIsLoading(true);
        await resume();
        return;
      }
      if (!props.onSend) return;
      setIsLoading(true);
      await props.onSend(effectiveValue);
      // 发送成功后记录输入历史，供 ↑/↓ 导航回溯（对齐 IDE chat 行为）
      pushHistory?.(effectiveValue);
      markdownEditorRef?.current?.store?.clearContent();
      setValue('');
      setFileMap?.(new Map());
      resetHistory?.();
      onSendSuccess?.();
    } catch (error) {
      console.error('Send message failed:', error);
      throw error;
    } finally {
      setIsLoading(false);
      isSendingRef.current = false;
    }
  });

  return { sendMessage };
};
