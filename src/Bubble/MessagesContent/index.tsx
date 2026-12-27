import { ExportOutlined } from '../../Primitives/icons';
import { ConfigProvider, Popover, Tooltip, Typography } from '../../Primitives';
import classNames from 'clsx';
import React, { useContext, useMemo } from 'react';
import { ActionIconBox } from '../../Components/ActionIconBox';
import { FlowMessage } from '../../ConversationFlow/FlowMessage';
import { useFlowMarkdown } from '../../ConversationFlow/markdown';
import { useAdaptiveTooltipProps } from '../../Hooks/useAdaptiveTooltipProps';
import { useRefFunction } from '../../Hooks/useRefFunction';
import { I18nContext } from '../../I18n';
import { Chunk, WhiteBoxProcessInterface } from '../../ThoughtChainList/types';
import { BubbleConfigContext } from '../BubbleConfigProvide';
import { BubbleProps, MessageBubbleData } from '../type';
import {
  normalizeBubbleClassNames,
  normalizeBubbleStyles,
} from '../utils/normalizeBubbleStyles';
import { BubbleExtra } from './BubbleExtra';
import { DocInfoList } from './DocInfo';
import { EXCEPTION } from './EXCEPTION';
import { MarkdownPreview } from './MarkdownPreview';
import { ReadonlyMarkdownContent } from './ReadonlyMarkdownContent';
import { useMessagesContentStyle } from './style';

export const LOADING_FLAT = '...';
const THINKING_FALLBACK_TEXT = '思考中...';
const THINKING_DOT_INDICES = [0, 1, 2] as const;
const USER_MESSAGE_CONTENT_STYLE: React.CSSProperties = { color: '#343A45' };
const BOT_MESSAGE_CONTENT_STYLE: React.CSSProperties = {};

/**
 * BubbleMessageDisplay 组件 - 聊天气泡消息显示组件
 *
 * 该组件负责渲染聊天气泡中的消息内容，支持多种内容类型的显示，
 * 包括Markdown、异常消息、加载状态等。提供完整的交互功能。
 *
 * @component
 * @description 聊天气泡消息显示组件，处理各种消息内容的渲染
 * @param {BubbleProps & {content: MessageBubbleData['content'], bubbleListItemExtraStyle?: React.CSSProperties}} props - 组件属性
 * @param {string} props.content - 消息内容
 * @param {React.CSSProperties} [props.bubbleListItemExtraStyle] - 额外样式
 * @param {MutableRefObject} [props.bubbleRef] - 气泡引用
 * @param {boolean} [props.readonly] - 是否只读模式
 * @param {BubbleRenderConfig} [props.bubbleRenderConfig] - 渲染配置
 * @param {BubbleMetaData} [props.avatar] - 头像元数据
 *
 * @example
 * ```tsx
 * <BubbleMessageDisplay
 *   content="这是一条消息内容"
 *   readonly={false}
 *   bubbleRef={bubbleRef}
 * />
 * ```
 *
 * @returns {React.ReactElement} 渲染的消息显示组件
 *
 * @remarks
 * - 组件会自动处理 Markdown 内容的渲染
 * - 支持异常消息的特殊展示
 * - 提供完整的交互操作（点赞、点踩、复制等）
 * - 可以通过 extraRender 完全自定义额外操作区域
 *
 * @see {@link BubbleProps} 了解更多关于聊天项属性的信息
 * @see {@link BaseChatProps} 了解更多关于基础聊天属性的信息
 */
export const BubbleMessageDisplay: React.FC<
  BubbleProps & {
    content: MessageBubbleData['content'];
    bubbleListItemExtraStyle?: React.CSSProperties;
    contentAfterDom?: React.ReactNode;
  }
> = ({ content, bubbleRef, readonly, contentAfterDom, ...props }) => {
  /**
   * 获取聊天配置上下文
   * @type {ChatConfigContext}
   */
  const context = useContext(BubbleConfigContext);
  const { locale } = useContext(I18nContext);

  const [isExtraNull, setIsExtraNull] = React.useState(false);
  const styles = useMemo(
    () => normalizeBubbleStyles(props.styles),
    [props.styles],
  );
  const slotClassNames = useMemo(
    () => normalizeBubbleClassNames(props.classNames),
    [props.classNames],
  );

  const [nodeList, setNodeList] = React.useState<
    {
      id: any;
      placeholder: any;
      origin_text: any;
      url: any;
      origin_url: any;
    }[]
  >([]);
  const { getPrefixCls } = useContext(ConfigProvider.ConfigContext);
  const chatCls = getPrefixCls('agentic-ui');
  const baseChatCls = `${chatCls}-display`;
  const { hashId } = useMessagesContentStyle(baseChatCls);

  const docTagTooltipProps = useAdaptiveTooltipProps('informational');
  const markdownRenderConfig = useMemo(() => {
    const mode =
      props.renderMode ??
      props.renderType ??
      props.markdownRenderConfig?.renderMode ??
      props.markdownRenderConfig?.renderType;
    return mode
      ? { ...props.markdownRenderConfig, renderMode: mode }
      : props.markdownRenderConfig;
  }, [props.markdownRenderConfig, props.renderMode, props.renderType]);

  const handleFootnoteDefinitionChange = useRefFunction(
    (list: typeof nodeList) => {
      setNodeList((previous) => {
        const unchanged =
          previous.length === list.length &&
          previous.every((item, index) => {
            const next = list[index];
            return (
              item.id === next.id &&
              item.placeholder === next.placeholder &&
              item.origin_text === next.origin_text &&
              item.url === next.url &&
              item.origin_url === next.origin_url
            );
          });
        return unchanged ? previous : list;
      });
      props.markdownRenderConfig?.fncProps?.onFootnoteDefinitionChange?.(list);
    },
  );

  const typing = useMemo(() => {
    return (
      props.originData?.isAborted !== true &&
      props.originData?.isFinished === false &&
      props.originData?.extra?.isHistory === undefined &&
      props.originData?.isFinished !== undefined
    );
  }, [
    props.originData?.isAborted,
    props.originData?.isFinished,
    props.originData?.extra?.isHistory,
  ]);

  // 处理 beforeContent 和 afterContent
  const beforeContent = props.bubbleRenderConfig?.beforeMessageRender
    ? props.bubbleRenderConfig.beforeMessageRender(props, null)
    : null;
  const afterContent = props.bubbleRenderConfig?.afterMessageRender
    ? props.bubbleRenderConfig.afterMessageRender(props, contentAfterDom)
    : contentAfterDom;

  const mdReferenceRender = React.useCallback(
    (mdProps: { children?: React.ReactNode }, _: React.ReactNode) => {
      const reference_url_info_list =
        props.originData?.extra?.reference_url_info_list || [];
      const item =
        reference_url_info_list.find(
          (row: { placeholder: string; docId: string }) =>
            row.placeholder === `[${mdProps.children}]` ||
            row.placeholder === `[^${mdProps.children}]`,
        ) ||
        nodeList.find(
          (item) =>
            item.placeholder ===
              (mdProps as { identifier?: string }).identifier ||
            item.id === (mdProps as { identifier?: string }).identifier,
        );

      if (!item) return;
      if (!item.origin_text) return null;
      return (
        <Popover
          destroyOnHidden
          title={
            <div
              className={classNames(
                `${baseChatCls}-messages-content-popover-title`,
                hashId,
              )}
              style={props.customConfig?.PopoverProps?.titleStyle}
            >
              <div>
                {locale?.['chat.message.referenceDocument'] || '参考文档'}
              </div>
              {item.origin_url ? (
                <ActionIconBox
                  title={locale?.['chat.message.viewOriginal'] || '查看原文'}
                  tooltipProps={props.customConfig?.TooltipProps}
                  onClick={() => {
                    if (
                      props.markdownRenderConfig?.fncProps?.onOriginUrlClick
                    ) {
                      props.markdownRenderConfig.fncProps.onOriginUrlClick(
                        item.origin_url,
                      );
                      return;
                    }
                    window.open(item.origin_url);
                  }}
                >
                  <ExportOutlined />
                </ActionIconBox>
              ) : null}
            </div>
          }
          content={
            <div
              className={classNames(
                `${baseChatCls}-messages-content-popover-content`,
                hashId,
              )}
              style={props.customConfig?.PopoverProps?.contentStyle}
            >
              <ReadonlyMarkdownContent
                tableConfig={{ actions: { fullScreen: 'modal' } }}
                style={{
                  padding: 0,
                  width: '100%',
                }}
                content={item.origin_text.trim()}
              />
              {item.docId && item.doc_name ? (
                <Tooltip
                  mouseEnterDelay={0.3}
                  title={
                    <Typography.Text copyable={{ text: item.docId }}>
                      {item.docId}
                    </Typography.Text>
                  }
                  {...docTagTooltipProps}
                >
                  <div
                    className={classNames(
                      `${baseChatCls}-messages-content-doc-tag`,
                      hashId,
                    )}
                  >
                    <img
                      className={classNames(
                        `${baseChatCls}-messages-content-doc-tag-icon`,
                        hashId,
                      )}
                      src={
                        'https://mdn.alipayobjects.com/huamei_ptjqan/afts/img/A*kF_GTppRbp4AAAAAAAAAAAAADkN6AQ/original'
                      }
                    />
                    <div
                      className={classNames(
                        `${baseChatCls}-messages-content-doc-name`,
                        hashId,
                      )}
                    >
                      {item.doc_name}
                    </div>
                  </div>
                </Tooltip>
              ) : null}
            </div>
          }
        >
          {_}
        </Popover>
      );
    },
    [
      nodeList,
      props.originData?.extra?.reference_url_info_list,
      props.customConfig?.PopoverProps?.titleStyle,
      props.customConfig?.PopoverProps?.contentStyle,
      props.customConfig?.TooltipProps,
      props.markdownRenderConfig?.fncProps?.onOriginUrlClick,
      locale,
      baseChatCls,
      hashId,
      docTagTooltipProps,
    ],
  );

  const markdownPreviewFncProps = useMemo(
    () => ({
      render: mdReferenceRender,
      ...(props.markdownRenderConfig?.fncProps || {}),
      onFootnoteDefinitionChange: handleFootnoteDefinitionChange,
    }),
    [
      mdReferenceRender,
      handleFootnoteDefinitionChange,
      props.markdownRenderConfig?.fncProps,
      // The renderer extracts definitions after mounting. Refresh its footnote
      // render callback when definitions change, while retaining history bodies.
      nodeList,
    ],
  );

  const renderDefaultExtra = () =>
    props.bubbleRenderConfig?.extraRender === false ? null : (
      <BubbleExtra
        placement={props.placement}
        style={
          props.bubbleListItemExtraStyle ?? styles?.bubbleListItemExtraStyle
        }
        className={slotClassNames?.bubbleListItemExtraClassName}
        readonly={readonly}
        rightRender={props.bubbleRenderConfig?.extraRightRender}
        onReply={props.onReply}
        onCancelLike={props.onCancelLike}
        onLikeCancel={props.onLikeCancel}
        shouldShowCopy={props.shouldShowCopy}
        useSpeech={props.useSpeech}
        shouldShowVoice={props.shouldShowVoice}
        onDisLike={
          props.onDisLike
            ? async () => {
                try {
                  await props.onDisLike?.(props.originData as any);
                  bubbleRef?.current?.setMessageItem?.(props.id!, {
                    feedback: 'thumbsDown',
                  } as any);
                } catch (error) {}
              }
            : undefined
        }
        onDislike={
          props.onDislike
            ? async () => {
                try {
                  await props.onDislike?.(props.originData as any);
                  bubbleRef?.current?.setMessageItem?.(props.id!, {
                    feedback: 'thumbsDown',
                  } as any);
                } catch (error) {}
              }
            : undefined
        }
        bubble={props as any}
        onRenderExtraNull={setIsExtraNull}
        onLike={
          props.onLike
            ? async () => {
                try {
                  await props.onLike?.(props.originData as any);
                  bubbleRef?.current?.setMessageItem?.(props.id!, {
                    feedback: 'thumbsUp',
                  } as any);
                } catch (error) {}
              }
            : undefined
        }
      />
    );

  const flow = props.originData?.extra?.flow;
  const flowMarkdown = useFlowMarkdown(markdownRenderConfig, flow);
  if (flow && props.originData) {
    const rightRender = props.bubbleRenderConfig?.extraRightRender;
    return (
      <FlowMessage
        message={props.originData}
        bubble={{ ...props, bubbleRef, readonly }}
        flow={flow}
        toolbar={
          rightRender === false
            ? null
            : rightRender
              ? renderDefaultExtra()
              : undefined
        }
      >
        {typeof content === 'string' ? (
          <MarkdownPreview
            readonly={readonly}
            markdownRenderConfig={flowMarkdown}
            beforeContent={beforeContent}
            afterContent={afterContent}
            fncProps={markdownPreviewFncProps}
            typing={typing}
            placement={props.placement}
            originData={props.originData}
            htmlRef={props.bubbleListRef}
            content={content === LOADING_FLAT ? '' : content}
          />
        ) : (
          <>
            {beforeContent}
            {content}
            {afterContent}
          </>
        )}
      </FlowMessage>
    );
  }

  // 外壳响应所有事件与布局配置；MarkdownPreview 单独缓存开销较大的正文。
  const messageContent = (() => {
    if (
      content === LOADING_FLAT ||
      (!props.originData?.isFinished && (content === '' || content == null))
    ) {
      if (context?.thoughtChain?.alwaysRender !== true) {
        return (
          <div
            className={classNames(
              'agent-item-default-content',
              `${baseChatCls}-messages-content-loading`,
              context?.compact
                ? `${baseChatCls}-messages-content-loading-compact`
                : `${baseChatCls}-messages-content-loading-default`,
              hashId,
            )}
            data-testid="message-content"
            role="status"
            aria-live="polite"
            aria-atomic="true"
            aria-label={
              locale?.['chat.message.thinking'] || THINKING_FALLBACK_TEXT
            }
          >
            <span
              className={classNames(
                `${baseChatCls}-messages-content-loading-dots`,
                slotClassNames?.bubbleLoadingIconClassName,
              )}
              style={styles?.bubbleLoadingIconStyle}
              data-testid="message-thinking-dots"
              aria-hidden="true"
            >
              {THINKING_DOT_INDICES.map((dotIndex) => (
                <span
                  key={dotIndex}
                  className={`${baseChatCls}-messages-content-loading-dot`}
                  data-testid="message-thinking-dot"
                />
              ))}
            </span>
          </div>
        );
      }
      return null;
    }

    const defaultExtra = renderDefaultExtra();
    const extra =
      props.bubbleRenderConfig?.extraRender !== false &&
      props.bubbleRenderConfig?.extraRender
        ? props.bubbleRenderConfig.extraRender(
            props as BubbleProps,
            defaultExtra,
          )
        : defaultExtra;

    const extraVisible = extra !== defaultExtra || !isExtraNull;

    if (typeof content !== 'string' && content != null) {
      return (
        <div
          className={classNames(
            'agent-item-default-content',
            `${baseChatCls}-messages-content-message`,
            hashId,
          )}
          data-testid="message-box-content"
          onDoubleClick={props.onDoubleClick}
        >
          {beforeContent}
          {content}
          {afterContent}
          {extra}
        </div>
      );
    }

    if (
      props.placement !== 'left' ||
      props.originData?.extra?.tags?.includes('REJECT_TO_ANSWER') ||
      props.originData?.role === 'bot'
    ) {
      return (
        <div
          className={classNames(
            'agent-item-default-content',
            `${baseChatCls}-messages-content-message`,
            hashId,
          )}
          data-testid="message-box-content"
          onDoubleClick={props.onDoubleClick}
        >
          <MarkdownPreview
            readonly={readonly}
            beforeContent={beforeContent}
            afterContent={afterContent}
            placement={props.placement}
            markdownRenderConfig={markdownRenderConfig}
            isFinished={true}
            style={
              props.originData?.role === 'bot'
                ? BOT_MESSAGE_CONTENT_STYLE
                : USER_MESSAGE_CONTENT_STYLE
            }
            extra={extra}
            extraVisible={extraVisible}
            typing={false}
            originData={props.originData}
            content={content as string}
          />
        </div>
      );
    }
    // answerStatus= 'EXCEPTION'时 一定是异常情况
    if (
      props.originData?.extra?.answerStatus === 'EXCEPTION' ||
      (props.originData?.extra?.answerStatus && !props.originData?.content)
    ) {
      return (
        <EXCEPTION
          content={props.originData.content as string}
          originData={props.originData}
          extra={extra}
        />
      );
    }

    const docInfoList = [props.originData?.extra?.white_box_process]
      .flat(1)
      .filter(Boolean) as WhiteBoxProcessInterface[];
    let docInfoDom = null;

    if (
      docInfoList.length > 0 &&
      docInfoList.some((item) => (item?.output?.chunks?.length || 0) > 0) &&
      props.docListProps?.enable !== false
    ) {
      docInfoDom = (
        <DocInfoList
          options={
            docInfoList
              .map((item) => item.output?.chunks)
              .flat(1)
              .filter((item) => item) as Chunk[]
          }
          {...props.docListProps}
          reference_url_info_list={
            props.docListProps?.reference_url_info_list ||
            props.originData?.extra?.reference_url_info_list ||
            []
          }
        />
      );
    }

    return (
      <MarkdownPreview
        readonly={readonly}
        markdownRenderConfig={markdownRenderConfig}
        isFinished={props.originData?.isFinished}
        beforeContent={beforeContent}
        afterContent={afterContent}
        fncProps={markdownPreviewFncProps}
        typing={typing}
        placement={props.placement}
        docListNode={docInfoDom}
        extra={extra}
        extraVisible={extraVisible}
        htmlRef={props.bubbleListRef}
        content={
          props.originData?.isFinished &&
          props.originData?.extra?.answerStatus === 'EXCEPTION'
            ? (content as string) ||
              locale?.['chat.message.generateFailed'] ||
              '生成回答失败，请重试'
            : (content as string) || ''
        }
        originData={props.originData}
      />
    );
  })();

  return messageContent;
};
