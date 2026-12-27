import { DislikeFilled, LikeFilled } from '../../Primitives/icons';
import { ConfigProvider, Divider } from '../../Primitives';
import classNames from 'clsx';
import copy from 'copy-to-clipboard';

import React, { useContext, useEffect, useMemo, useState } from 'react';
import { ActionIconBox } from '../../Components/ActionIconBox';
import { Loading } from '../../Components/Loading';
import { CopyLottie } from '../../Components/lotties/bubble-actions/Copy';
import { DislikeLottie } from '../../Components/lotties/bubble-actions/Dislike';
import { LikeLottie } from '../../Components/lotties/bubble-actions/Like';
import { RefreshLottie } from '../../Components/lotties/bubble-actions/Refresh';
import { useLocale } from '../../I18n';
import { BubbleConfigContext } from '../BubbleConfigProvide';
import { BubbleExtraProps } from '../types/BubbleExtra';
import { hasRenderableContent } from '../utils/hasRenderableContent';
import { CopyButton } from './CopyButton';
import { VoiceButton } from './VoiceButton';

const getTextContent = (content: React.ReactNode) =>
  typeof content === 'string' || typeof content === 'number'
    ? String(content)
    : '';

/**
 * BubbleExtra 组件用于显示聊天项的额外操作按钮，如点赞、踩、复制等。
 *
 * @param {BubbleExtraProps} props - 组件的属性。
 * @param {Function} props.onReply - 回复操作的回调函数。
 * @param {Object} props.bubble - 聊天项的数据对象。
 * @param {boolean} props.readonly - 是否为只读模式。
 * @param {Function} [props.onLike] - 点赞操作的回调函数。
 * @param {Function} [props.onDislike] - 踩操作的回调函数（符合命名规范）
 * @param {Function} [props.onDisLike] - 踩操作的回调函数（已废弃，请使用 onDislike）
 *
 * @returns {JSX.Element} 返回一个包含操作按钮的 JSX 元素。
 *
 * @example
 * ```tsx
 * <BubbleExtra
 *   onReply={handleReply}
 *   bubble={bubbleData}
 *   readonly={false}
 *   onLike={handleLike}
 *   onDisLike={handleDisLike}
 * />
 * ```
 */
export const BubbleExtra = ({
  onReply,
  bubble,
  readonly,
  pure,
  placement,
  ...props
}: BubbleExtraProps) => {
  const { getPrefixCls } = useContext(ConfigProvider.ConfigContext);
  const context = useContext(BubbleConfigContext);
  const locale = useLocale();
  const [feedbackLoading, setFeedbackLoading] = useState(false);

  // 获取聊天项的原始数据
  const originalData = bubble?.originData;
  const textContent = getTextContent(originalData?.content);

  const prefixCls = getPrefixCls('chat-item-extra');
  const chatCls = getPrefixCls('agentic-ui');

  // 判断是否已经点过赞或踩
  const alreadyFeedback = ['thumbsDown', 'thumbsUp'].includes(
    originalData?.feedback || '',
  );

  // 判断是否应该显示点赞
  const shouldShowLike =
    !originalData?.extra?.answerStatus &&
    !readonly &&
    (props.onLike || originalData?.feedback) &&
    originalData?.feedback !== 'thumbsDown';

  // 判断是否应该显示踩
  const shouldShowDisLike =
    !originalData?.extra?.answerStatus &&
    !readonly &&
    (props.onDislike || props.onDisLike || originalData?.feedback) &&
    originalData?.feedback !== 'thumbsUp';

  // 获取点赞按钮的标题文本
  const likeButtonTitle = useMemo(() => {
    if (alreadyFeedback && originalData?.feedback === 'thumbsUp') {
      // 已经点赞的情况
      if (props.onLikeCancel || props.onCancelLike) {
        return locale?.['chat.message.cancel-like'] || '取消点赞';
      } else {
        return locale?.['chat.message.feedback-success'] || '已经反馈过了哦';
      }
    } else {
      // 未点赞的情况
      return locale?.['chat.message.like'] || '喜欢';
    }
  }, [
    alreadyFeedback,
    originalData?.feedback,
    !!(props.onLikeCancel || props.onCancelLike),
    locale,
  ]);

  // 获取点踩按钮的标题文本
  const getDislikeButtonTitle = useMemo(() => {
    if (alreadyFeedback) {
      return locale?.['chat.message.feedback-success'] || '已经反馈过了哦';
    } else {
      return locale?.['chat.message.dislike'] || '不喜欢';
    }
  }, [alreadyFeedback, locale]);

  const typing =
    originalData?.isAborted !== true &&
    originalData?.isFinished === false &&
    originalData?.extra?.isHistory === undefined &&
    originalData?.isFinished !== undefined;

  const like = useMemo(
    () =>
      shouldShowLike && !typing ? (
        <ActionIconBox
          data-testid="like-button"
          active={originalData?.feedback === 'thumbsUp'}
          title={likeButtonTitle}
          onClick={async (e: any) => {
            e.preventDefault();
            e.stopPropagation();
            try {
              // 处理取消点赞
              if (alreadyFeedback) {
                // 如果已经点赞且支持取消点赞
                if (originalData?.feedback === 'thumbsUp') {
                  // 优先使用新的事件名，保持向后兼容
                  if (props.onLikeCancel) {
                    await props.onLikeCancel(bubble.originData as any);
                  } else if (props.onCancelLike) {
                    await props.onCancelLike(bubble.originData as any);
                  }
                }
                return;
              }
              await props.onLike?.();
            } catch (error) {
              // message.error('点赞失败，请重试');
            }
          }}
        >
          {(isHovered) =>
            originalData?.feedback === 'thumbsUp' ? (
              <LikeFilled />
            ) : (
              <LikeLottie active={isHovered} />
            )
          }
        </ActionIconBox>
      ) : null,
    [
      shouldShowLike,
      alreadyFeedback,
      originalData?.isFinished,
      typing,
      feedbackLoading,
      props.onLikeCancel,
      props.onCancelLike,
      props.onLike,
      originalData?.feedback,
      likeButtonTitle,
      bubble,
    ],
  );

  const disLike = useMemo(
    () =>
      shouldShowDisLike && !typing ? (
        <ActionIconBox
          data-testid="dislike-button"
          loading={feedbackLoading}
          onLoadingChange={setFeedbackLoading}
          title={getDislikeButtonTitle}
          onClick={async () => {
            try {
              if (alreadyFeedback) {
                // message.error('您已经点过赞或踩了');
                return;
              }
              // 优先使用新的事件名，保持向后兼容
              if (props.onDislike) {
                await props.onDislike();
              } else if (props.onDisLike) {
                await props.onDisLike();
              }
            } catch (error) {}
          }}
        >
          {(isHovered) =>
            originalData?.feedback === 'thumbsDown' ? (
              <DislikeFilled />
            ) : (
              <DislikeLottie active={isHovered} />
            )
          }
        </ActionIconBox>
      ) : null,
    [
      shouldShowDisLike,
      feedbackLoading,
      alreadyFeedback,
      originalData?.isFinished,
      typing,
      props.onDislike,
      props.onDisLike,
      originalData?.feedback,
      getDislikeButtonTitle,
    ],
  );

  /**
   * 判断是否应该显示复制选项。
   *
   * 复制选项显示需要满足以下条件：
   * 1. 基础条件（必须全部满足）：
   *    - `navigator.clipboard` API 可用。
   *    - 聊天项的原始数据包含内容
   *    - 聊天项的原始数据在额外字段中没有回答状态
   *    - 聊天项的内容不等于本地化的 'chat.message.aborted' 消息或其默认值 '回答已停止生成'
   * 2. 第4个条件：shouldShowCopy 控制
   *    - 如果用户传递了 shouldShowCopy 函数，则调用函数判断
   *    - 如果用户传递了 shouldShowCopy 布尔值，则直接使用该值
   *    - 如果用户未传递 shouldShowCopy（undefined），则默认为 true
   *
   * @constant
   * @type {boolean}
   */
  const shouldShowCopy = useMemo(() => {
    const defaultConditions =
      textContent &&
      !originalData?.extra?.answerStatus &&
      textContent !== (locale?.['chat.message.aborted'] || '回答已停止生成');

    if (!defaultConditions) {
      return false;
    }

    if (typeof props.shouldShowCopy === 'function') {
      return props.shouldShowCopy(bubble);
    } else if (typeof props.shouldShowCopy === 'boolean') {
      return props.shouldShowCopy;
    }

    return true;
  }, [
    props.shouldShowCopy,
    bubble,
    textContent,
    originalData?.extra?.answerStatus,
    locale,
  ]);

  const copyDom = useMemo(
    () =>
      shouldShowCopy ? (
        <CopyButton
          data-testid="chat-item-copy-button"
          title={locale?.['chat.message.copy'] || '复制'}
          onClick={() => {
            try {
              copy(getTextContent(bubble.originData?.content));
            } catch (error) {
              // 复制失败时静默处理
              console.error('复制失败:', error);
            }
          }}
          showTitle={false}
        >
          {(isHovered) => <CopyLottie active={isHovered} />}
        </CopyButton>
      ) : null,
    [shouldShowCopy, locale, textContent, bubble.originData],
  );

  const voiceDom = useMemo(() => {
    /**
     * 判断是否应该显示语音选项。
     *
     * 语音选项显示需要满足以下条件：
     * 基础条件（必须全部满足）：
     *    - 聊天项的原始数据包含内容
     *    - 聊天项的原始数据在额外字段中没有回答状态
     *    - 聊天项的内容不等于本地化的 'chat.message.aborted' 消息或其默认值 '回答已停止生成'
     * */
    const defaultShow =
      !!textContent &&
      !originalData?.extra?.answerStatus &&
      !typing &&
      textContent !== (locale?.['chat.message.aborted'] || '回答已停止生成');
    if (!props.shouldShowVoice || !defaultShow) return null;
    return (
      <VoiceButton
        text={textContent}
        defaultRate={1}
        rateOptions={[1.5, 1.25, 1, 0.75]}
        useSpeech={props.useSpeech}
      />
    );
  }, [
    props.shouldShowVoice,
    props.useSpeech,
    textContent,
    originalData?.extra?.answerStatus,
    typing,
    locale,
  ]);

  const dom = useMemo(
    () =>
      voiceDom || copyDom || like || disLike ? (
        // 入场 fade-in 动画由 CSS 控制（参见 Bubble/MessagesContent/style.ts
        // 中的 `-action-box` + `@keyframes -actionBoxFadeIn`）
        <div
          style={{
            display: 'flex',
            gap: 8,
            alignItems: 'center',
          }}
          className={classNames(`${prefixCls}-action-box`)}
        >
          {voiceDom}
          {copyDom}
          {(voiceDom || copyDom) && (like || disLike) && (
            <Divider
              type="vertical"
              style={{
                margin: '0px 2px',
              }}
            />
          )}
          {like}
          {disLike}
        </div>
      ) : null,
    [voiceDom, copyDom, like, disLike, prefixCls],
  );

  const reSend = useMemo(() => {
    if (originalData?.isAborted && !originalData.isFinished) {
      return (
        <span>{locale?.['chat.message.aborted'] || '回答已停止生成'}</span>
      );
    }
    if (!originalData?.extra?.preMessage?.content) return null;
    if (typing) return null;

    return (
      <ActionIconBox
        data-testid="reply-button"
        borderLess
        onClick={async () => {
          onReply?.(
            bubble.originData?.extra?.preMessage?.content ||
              locale?.['chat.message.retrySend'] ||
              '重新生成',
          );
        }}
        title={locale?.['chat.message.retrySend'] || '重新生成'}
      >
        {(isHovered) => (
          <div
            className={classNames(`${chatCls}-messages-content-retry`)}
            data-messages-content-retry
          >
            <RefreshLottie active={isHovered} />
            <span>{locale?.['chat.message.retrySend'] || '重新生成'}</span>
          </div>
        )}
      </ActionIconBox>
    );
  }, [
    originalData?.isAborted,
    typing,
    originalData?.isFinished,
    originalData?.extra?.preMessage?.content,
    onReply,
    chatCls,
    locale,
  ]);

  // 检查是否有任何内容需要渲染
  const hasLeftContent = (typing && originalData.content !== '...') || reSend;

  const rightDom =
    props.rightRender === false
      ? null
      : props.rightRender
        ? props.rightRender?.(
            {
              ...props,
              bubble,
              onReply,
              onRenderExtraNull: props.onRenderExtraNull,
            },
            {
              like,
              disLike,
              copy: copyDom,
              reply: reSend,
            },
          )
        : dom;

  const hasRightContent = originalData?.isAborted
    ? copyDom
    : props.rightRender === false
      ? false
      : hasRenderableContent(rightDom);

  const pureContent =
    props.rightRender === undefined
      ? [reSend, like, disLike, copyDom, voiceDom]
      : [reSend, originalData?.isAborted ? copyDom : rightDom];
  const isEmpty = pure
    ? !pureContent.some(hasRenderableContent)
    : (!hasLeftContent && !hasRightContent) ||
      (!copyDom && !!originalData?.isAborted && !reSend);

  useEffect(() => {
    props.onRenderExtraNull?.(isEmpty);
  }, [isEmpty, props.onRenderExtraNull]);

  // 如果没有任何内容，直接返回 null
  if (isEmpty) return null;
  if (pure) {
    if (!props.style && !props.className) return pureContent;
    return (
      <div
        className={classNames(`${prefixCls}-action-box`, props.className)}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          ...props.style,
        }}
      >
        {pureContent}
      </div>
    );
  }
  const inPopover = context?.extraShowOnHover;
  return (
    <div
      className={classNames(prefixCls, props.className)}
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        width: '100%',
        ...(inPopover
          ? { padding: 0 }
          : {
              paddingLeft: placement === 'right' ? 0 : 'var(--padding-5x)',
              paddingRight: placement === 'right' ? 0 : 'var(--padding-5x)',
              paddingTop: placement === 'right' ? 0 : 'var(--padding-1x)',
              paddingBottom: placement === 'right' ? 0 : 'var(--padding-2x)',
            }),
        color: 'var(--color-gray-text-secondary)',
        fontSize: context?.compact ? '11px' : '13px',
        gap: 4,
        ...props.style,
      }}
    >
      {typing && originalData.content !== '...' ? (
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <Loading style={{ fontSize: context?.compact ? 20 : 16 }} />
          <span>{locale?.['chat.message.generating'] || ''}</span>
        </div>
      ) : null}
      {reSend || null}
      {originalData?.isAborted ? copyDom : rightDom}
    </div>
  );
};
