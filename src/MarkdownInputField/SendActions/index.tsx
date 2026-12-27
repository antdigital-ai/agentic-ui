import { EllipsisVertical } from '@sofa-design/icons';
import { Button, Popover } from '../../Primitives';
import classNames from 'clsx';
import RcResizeObserver from '../../Primitives/ResizeObserver';
import React, { useContext, useMemo } from 'react';
import { ActionIconBox } from '../../Components/ActionIconBox';
import { I18nContext } from '../../I18n';
import type { AttachmentButtonProps } from '../AttachmentButton';
import { AttachmentButton } from '../AttachmentButton';
import type { AttachmentFile } from '../AttachmentButton/types';
import type { SendButtonCustomizationProps } from '../SendButton';
import { SendButton, resolveSendDisabled } from '../SendButton';
import { MARKDOWN_INPUT_FIELD_TEST_IDS } from '../testIds';
import type { FileUploadStatus, FileUploadSummary } from '../types/shared';
import type { ActionsSlotState } from '../types/slots';
import type { CreateRecognizer } from '../VoiceInput';
import { VoiceInputButton } from '../VoiceInput';

export interface SendActionsProps {
  /** 附件配置 */
  attachment?: {
    enable?: boolean;
    supportedFormat?: AttachmentButtonProps['supportedFormat'];
    fileMap?: Map<string, AttachmentFile>;
    onFileMapChange?: (fileMap?: Map<string, AttachmentFile>) => void;
    onDelete?: (file: AttachmentFile) => Promise<void>;
    upload?: (file: AttachmentFile) => Promise<string | undefined>;
  } & AttachmentButtonProps;

  /** 语音识别器 */
  voiceRecognizer?: CreateRecognizer;

  /** 当前输入值 */
  value?: string;

  /** 是否禁用 */
  disabled?: boolean;

  /** 是否正在输入 */
  typing?: boolean;

  /** 是否加载中 */
  isLoading?: boolean;

  /** 文件上传是否完成 */
  fileUploadDone?: boolean;

  /** 文件上传状态 */
  fileUploadStatus?: FileUploadStatus;

  /** 文件上传状态统计 */
  fileUploadSummary?: FileUploadSummary;

  /** 是否正在录音 */
  recording?: boolean;

  /** 是否折叠操作按钮 */
  collapseSendActions?: boolean;

  /** 是否允许空内容提交 */
  allowEmptySubmit?: boolean;

  /** 上传图片回调 */
  uploadImage?: (forGallery?: boolean) => Promise<void>;

  /** 开始录音回调 */
  onStartRecording?: () => Promise<void>;

  /** 停止录音回调 */
  onStopRecording?: () => Promise<void>;

  /** 发送消息回调 */
  onSend?: () => void;
  showContinue?: boolean;

  /** 停止操作回调 */
  onStop?: () => void;

  /**
   * 自定义渲染函数
   *
   * 入参为 {@link ActionsSlotState}（与公开 API
   * `MarkdownInputFieldProps.actionsRender` 同签名）。
   */
  actionsRender?: (
    state: ActionsSlotState,
    defaultActions: React.ReactNode[],
  ) => React.ReactNode[];

  /** CSS 类名前缀 */
  prefixCls?: string;

  /** hash ID */
  hashId?: string;

  /** 是否有工具栏 */
  hasTools?: boolean;

  /** resize 回调 */
  onResize?: (width: number) => void;

  /** 发送按钮配置 */
  sendButtonProps?: SendButtonCustomizationProps;

  /** 触发发送的快捷键 */
  triggerSendKey?: 'Enter' | 'Mod+Enter';
}

/**
 * SendActions 组件 - 发送操作按钮区域
 *
 * @description 封装发送操作相关的按钮，包括附件上传、语音输入、发送按钮等
 */
export const SendActions: React.FC<SendActionsProps> = ({
  attachment,
  voiceRecognizer,
  value,
  disabled,
  typing,
  isLoading,
  fileUploadDone = true,
  fileUploadStatus = fileUploadDone ? 'done' : 'uploading',
  fileUploadSummary,
  recording = false,
  collapseSendActions = false,
  allowEmptySubmit = false,
  uploadImage,
  onStartRecording,
  onStopRecording,
  onSend,
  showContinue,
  onStop,
  actionsRender,
  prefixCls = 'ant-agentic-md-input-field',
  hashId = '',
  hasTools = false,
  onResize,
  sendButtonProps,
  triggerSendKey,
}) => {
  const fileMap = attachment?.fileMap;
  const sendDisabled = resolveSendDisabled(sendButtonProps, fileUploadStatus);

  const defaultActionsLen = [
    attachment?.enable ? '()' : null,
    voiceRecognizer ? '()' : null,
    '()',
  ].filter(Boolean).length;
  const { locale } = useContext(I18nContext);
  /**
   * 默认发送操作按钮
   */
  const defaultActions = useMemo(() => {
    return [
      attachment?.enable ? (
        <AttachmentButton
          uploadImage={uploadImage || (() => Promise.resolve())}
          key="attachment-button"
          title={
            collapseSendActions && defaultActionsLen > 2
              ? locale?.['input.fileUpload'] || '文件上传'
              : ''
          }
          {...attachment}
          fileMap={fileMap}
          onFileMapChange={(fileMap) => {
            attachment?.onFileMapChange?.(fileMap);
          }}
          disabled={!fileUploadDone || attachment?.disabled || !!typing}
        />
      ) : null,
      voiceRecognizer ? (
        <VoiceInputButton
          key="voice-input-button"
          title={
            collapseSendActions && defaultActionsLen > 2
              ? locale?.['input.voiceInput'] || '语音输入'
              : ''
          }
          recording={recording}
          disabled={disabled || !!typing}
          onStart={onStartRecording || (() => Promise.resolve())}
          onStop={onStopRecording || (() => Promise.resolve())}
        />
      ) : null,
      showContinue && !typing && !isLoading ? (
        <Button
          key="continue"
          type="primary"
          size="small"
          data-testid="send-button"
          disabled={disabled || sendDisabled}
          onClick={onSend}
          onKeyDown={(e) => e.stopPropagation()}
        >
          {locale?.['input.sendButtonAriaLabel.continue'] ?? '继续'}
        </Button>
      ) : (
        <SendButton
          key="send-button"
          typing={!!typing || !!isLoading}
          isSendable={
            allowEmptySubmit ||
            !!value?.trim() ||
            (fileMap && fileMap.size > 0) ||
            recording
          }
          onClick={() => {
            if (typing || isLoading) {
              onStop?.();
              return;
            }
            onSend?.();
          }}
          triggerSendKey={triggerSendKey}
          {...sendButtonProps}
          disabled={disabled || sendDisabled}
        />
      ),
    ].filter(Boolean);
  }, [
    attachment,
    fileUploadDone,
    sendDisabled,
    value,
    collapseSendActions,
    isLoading,
    disabled,
    typing,
    recording,
    voiceRecognizer,
    allowEmptySubmit,
    uploadImage,
    onStartRecording,
    onStopRecording,
    onSend,
    showContinue,
    locale,
    onStop,
    fileMap,
    sendButtonProps,
    triggerSendKey,
  ]);

  const actionsList = actionsRender
    ? actionsRender(
        {
          // SlotRenderState 公共字段
          value,
          isHover: false,
          isLoading: !!isLoading,
          fileMap,
          onFileMapChange: attachment?.onFileMapChange,
          fileUploadStatus,
          fileUploadSummary,
          attachment,
          disabled,
          typing,
          // ActionsSlotState 专属
          collapseSendActions,
        },
        defaultActions,
      )
    : defaultActions;

  return (
    <RcResizeObserver
      onResize={(e) => {
        onResize?.(e.offsetWidth);
      }}
    >
      <div
        contentEditable={false}
        onClick={(e) => {
          e.stopPropagation();
          e.preventDefault();
        }}
        onKeyDown={(e) => {
          e.stopPropagation();
          e.preventDefault();
        }}
        className={classNames(
          `${prefixCls}-send-actions`,
          {
            [`${prefixCls}-send-has-tools`]: hasTools,
          },
          hashId,
        )}
        data-testid={MARKDOWN_INPUT_FIELD_TEST_IDS.SEND_ACTIONS}
      >
        {collapseSendActions && actionsList.length > 2 ? (
          <>
            <Popover
              trigger="click"
              styles={
                {
                  body: {
                    padding: 4,
                  },
                  content: {
                    padding: 4,
                  },
                } as any
              }
              arrow={false}
              content={
                <div
                  style={{
                    width: 100,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                  }}
                >
                  {actionsList?.filter((item) => {
                    if (
                      React.isValidElement(item) &&
                      item?.key === 'send-button'
                    ) {
                      return false;
                    }
                    return true;
                  })}
                </div>
              }
            >
              <ActionIconBox
                style={{
                  fontSize: 16,
                  color: 'var(--color-gray-text-secondary)',
                }}
                data-testid={MARKDOWN_INPUT_FIELD_TEST_IDS.MORE_ACTIONS}
              >
                <EllipsisVertical />
              </ActionIconBox>
            </Popover>
            {actionsList.find((item) => {
              if (React.isValidElement(item) && item?.key === 'send-button') {
                return true;
              }
              return false;
            })}
          </>
        ) : (
          actionsList
        )}
      </div>
    </RcResizeObserver>
  );
};
