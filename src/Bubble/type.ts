import { TooltipProps } from '../Primitives';
import { ReactNode } from 'react';
import { MarkdownEditorProps } from '../MarkdownEditor/types';
import { AttachmentFile } from '../MarkdownInputField/AttachmentButton/types';
import type { FileMapViewProps } from '../MarkdownInputField/FileMapView';
import type { QuoteProps } from '../Quote';
import {
  BaseStyleProps,
  BubbleMetaData,
  MessageBubbleData,
  MultiClassNameProps,
  MultiStyleProps,
  WithFalse,
} from '../Types';
import type { UseSpeechAdapter } from './MessagesContent/VoiceButton';
import { BubbleExtraProps } from './types/BubbleExtra';
import { DocInfoListProps } from './types/DocInfo';

/**
 * 气泡命令式操作句柄
 * @description 通过 bubbleRef 暴露给父组件的命令式方法
 */
export interface BubbleImperativeHandle {
  /** 更新消息项数据 */
  setMessageItem?: (id: string, data: Partial<MessageBubbleData>) => void;
}

/**
 * 基础样式属性
 * @deprecated @since 2.29.0 请使用 BaseStyleProps from '../Types'
 */
export type BubbleStyleProps = BaseStyleProps;

/**
 * 气泡样式配置（简洁版）
 * @description 推荐使用的气泡样式配置接口，属性名不带 bubble 前缀
 */
export interface BubbleSlotStyles {
  /** 气泡根容器 */
  root?: React.CSSProperties;
  /** 头像标题区域 */
  avatarTitle?: React.CSSProperties;
  /** 主容器 */
  container?: React.CSSProperties;
  /** 加载图标 */
  loadingIcon?: React.CSSProperties;
  /** 名称区域 */
  name?: React.CSSProperties;
  /** 内容 */
  content?: React.CSSProperties;
  /** 内容前置区域 */
  before?: React.CSSProperties;
  /** 内容后置区域 */
  after?: React.CSSProperties;
  /** 标题 */
  title?: React.CSSProperties;
  /** 头像 */
  avatar?: React.CSSProperties;
  /** 额外内容 */
  extra?: React.CSSProperties;
}

/**
 * 气泡类名配置（简洁版）
 * @description 推荐使用的气泡类名配置接口，属性名不带 bubble 前缀
 */
export interface BubbleSlotClassNames {
  /** 气泡根容器 */
  root?: string;
  /** 头像标题区域 */
  avatarTitle?: string;
  /** 主容器 */
  container?: string;
  /** 加载图标 */
  loadingIcon?: string;
  /** 名称区域 */
  name?: string;
  /** 内容 */
  content?: string;
  /** 内容前置区域 */
  before?: string;
  /** 内容后置区域 */
  after?: string;
  /** 标题 */
  title?: string;
  /** 头像 */
  avatar?: string;
  /** 额外内容 */
  extra?: string;
}

/**
 * 气泡样式配置
 * @description 气泡组件各部分的样式配置
 * @deprecated @since 2.30.0 属性名带有冗余的 bubble 前缀，建议使用 BubbleSlotStyles 替代
 */
export interface BubbleStyles {
  /**
   * 气泡根容器的自定义样式
   */
  bubbleStyle?: React.CSSProperties;

  /**
   * 头像标题区域的自定义样式
   */
  bubbleAvatarTitleStyle?: React.CSSProperties;

  /**
   * 主容器的自定义样式
   */
  bubbleContainerStyle?: React.CSSProperties;

  /**
   * 加载图标的自定义样式
   */
  bubbleLoadingIconStyle?: React.CSSProperties;

  /**
   * 名称区域的自定义样式
   */
  bubbleNameStyle?: React.CSSProperties;

  /**
   * 内容的自定义样式
   */
  bubbleListItemContentStyle?: React.CSSProperties;

  /**
   * 内容前置区域的自定义样式
   */
  bubbleListItemBeforeStyle?: React.CSSProperties;

  /**
   * 内容后置区域的自定义样式
   */
  bubbleListItemAfterStyle?: React.CSSProperties;

  /**
   * 标题的自定义样式
   */
  bubbleListItemTitleStyle?: React.CSSProperties;

  /**
   * 头像的自定义样式
   */
  bubbleListItemAvatarStyle?: React.CSSProperties;

  /**
   * 额外内容的自定义样式
   */
  bubbleListItemExtraStyle?: React.CSSProperties;

  /**
   * 气泡列表项的自定义样式
   */
  bubbleListItemStyle?: React.CSSProperties;

  /**
   * 左侧气泡内容的自定义样式
   */
  bubbleListLeftItemContentStyle?: React.CSSProperties;

  /**
   * 右侧气泡内容的自定义样式
   */
  bubbleListRightItemContentStyle?: React.CSSProperties;
}

/**
 * 气泡类名配置
 * @description 气泡组件各部分的类名配置
 * @deprecated @since 2.30.0 属性名带有冗余的 bubble 前缀，建议使用 BubbleSlotClassNames 替代
 */
export interface BubbleClassNames {
  /**
   * 气泡根容器的自定义类名
   */
  bubbleClassName?: string;

  /**
   * 头像标题区域的自定义类名
   */
  bubbleAvatarTitleClassName?: string;

  /**
   * 主容器的自定义类名
   */
  bubbleContainerClassName?: string;

  /**
   * 加载图标的自定义类名
   */
  bubbleLoadingIconClassName?: string;

  /**
   * 名称区域的自定义类名
   */
  bubbleNameClassName?: string;

  /**
   * 内容的自定义类名
   */
  bubbleListItemContentClassName?: string;

  /**
   * 内容前置区域的自定义类名
   */
  bubbleListItemBeforeClassName?: string;

  /**
   * 内容后置区域的自定义类名
   */
  bubbleListItemAfterClassName?: string;

  /**
   * 标题的自定义类名
   */
  bubbleListItemTitleClassName?: string;

  /**
   * 头像的自定义类名
   */
  bubbleListItemAvatarClassName?: string;

  /**
   * 额外内容的自定义类名
   */
  bubbleListItemExtraClassName?: string;

  /**
   * 气泡列表项的自定义类名
   */
  bubbleListItemClassName?: string;
}

/**
 * 气泡项样式属性
 * @description 包含单一根样式和多个子元素样式的完整配置
 */
export interface BubbleItemStyleProps
  extends
    BubbleStyleProps,
    MultiStyleProps<BubbleStyles & BubbleSlotStyles>,
    MultiClassNameProps<BubbleClassNames & BubbleSlotClassNames> {}

// 从统一类型文件导出，避免重复定义
export type { BubbleMetaData, MessageBubbleData } from '../Types';

/**
 * 自定义配置
 */
export interface CustomConfig {
  /**
   * 提示框配置
   */
  TooltipProps?: TooltipProps;

  /**
   * 弹出框配置
   */
  PopoverProps?: {
    titleStyle?: React.CSSProperties;
    contentStyle?: React.CSSProperties;
  };
}

// 从统一类型文件导出，避免重复定义
export type { WithFalse } from '../Types';

/**
 * 气泡渲染配置
 */
export interface BubbleRenderConfig<T = Record<string, any>> {
  titleRender?: WithFalse<
    (props: BubbleProps<T>, defaultDom: ReactNode) => ReactNode
  >;
  contentRender?: WithFalse<
    (props: BubbleProps<T>, defaultDom: ReactNode) => ReactNode
  >;
  contentAfterRender?: WithFalse<
    (props: BubbleProps<T>, defaultDom: ReactNode) => ReactNode
  >;
  contentBeforeRender?: WithFalse<
    (props: BubbleProps<T>, defaultDom: ReactNode) => ReactNode
  >;
  /**
   * afterContent 的 render 方法
   * @description 用于渲染在 content 后面的内容
   */
  afterMessageRender?: WithFalse<
    (props: BubbleProps<T>, defaultDom: ReactNode) => ReactNode
  >;
  /**
   * beforeContent 的 render 方法
   * @description 用于渲染在 content 前面的内容
   */
  beforeMessageRender?: WithFalse<
    (props: BubbleProps<T>, defaultDom: ReactNode) => ReactNode
  >;
  avatarRender?: WithFalse<
    (props: BubbleProps<T>, defaultDom: ReactNode) => ReactNode
  >;
  customConfig?: CustomConfig;
  render?: WithFalse<
    (
      props: BubbleProps<T>,
      domsMap: {
        avatar: ReactNode;
        title: ReactNode;
        header: ReactNode;
        messageContent: ReactNode;
        itemDom: ReactNode;
        extra: ReactNode;
      },
      defaultDom: ReactNode,
    ) => ReactNode
  >;
  extraRender?: BubbleExtraProps['render'];
  extraRightRender?: BubbleExtraProps['rightRender'];
}

/**
 * 气泡组件属性
 */
export interface BubbleProps<
  T = Record<string, any>,
> extends BubbleItemStyleProps {
  time?: number;
  /**
   * 头像元数据
   */
  avatar?: BubbleMetaData;

  /**
   * 是否启用纯净模式
   */
  pure?: boolean;

  /** 引用消息配置，在用户气泡中展示 */
  quote?: QuoteProps;

  /**
   * 渲染配置
   */
  bubbleRenderConfig?: BubbleRenderConfig<T>;

  /**
   * 头像点击事件
   */
  onAvatarClick?: () => void;

  /**
   * 双击事件
   */
  onDoubleClick?: () => void;

  /**
   * 放置位置
   */
  placement?: 'left' | 'right';

  /**
   * 原始数据
   */
  originData?: T & MessageBubbleData;

  /**
   * 消息ID
   */
  id?: string;

  /**
   * 列表引用
   */
  bubbleListRef?: React.RefObject<HTMLDivElement | null>;

  /**
   * 是否只读，默认 true；false 时使用 Slate 编辑器
   */
  readonly?: boolean;

  /**
   * Markdown 渲染配置
   */
  markdownRenderConfig?: MarkdownEditorProps;

  /**
   * 渲染模式快捷设置
   * 未指定时，普通只读消息使用 MarkdownRenderer；需要 Slate 的配置或插件保留 Slate
   * - 'slate': 使用 Slate 编辑器渲染
   * - 'markdown': 使用轻量 MarkdownRenderer（无 Slate 实例，性能更优）
   * 等效于 markdownRenderConfig={{ renderMode }}
   */
  renderMode?: 'slate' | 'markdown';
  /**
   * 与 `renderMode` 等价，兼容部分协议字段（如 `renderType=markdown`）
   */
  renderType?: 'slate' | 'markdown';

  /**
   * 自定义配置
   */
  customConfig?: CustomConfig;

  /**
   * 依赖项数组
   */
  deps?: unknown[];

  /**
   * 不喜欢回调
   * @deprecated @since 2.29.0 请使用 onDislike 替代（符合命名规范），但为保持兼容性暂时保留
   */
  onDisLike?: (
    bubble: MessageBubbleData<Record<string, any>>,
  ) => Promise<void> | void;
  /** 不喜欢回调 */
  onDislike?: (
    bubble: MessageBubbleData<Record<string, any>>,
  ) => Promise<void> | void;

  /**
   * 喜欢回调
   */
  onLike?: (
    bubble: MessageBubbleData<Record<string, any>>,
  ) => Promise<void> | void;

  /**
   * 取消点赞的回调函数
   * @description 当用户点击取消点赞按钮时触发
   * @deprecated @since 2.29.0 请使用 onLikeCancel 替代（符合命名规范），但为保持兼容性暂时保留
   * @callback
   * @optional
   */
  onCancelLike?: (bubble: MessageBubbleData<Record<string, any>>) => void;
  /**
   * Like 子组件取消事件
   * @description 当用户点击取消点赞按钮时触发
   */
  onLikeCancel?: (bubble: MessageBubbleData<Record<string, any>>) => void;

  /**
   * 回复回调
   */
  onReply?: (message: string) => void;

  /**
   * 文档列表配置
   */
  docListProps?: DocInfoListProps & {
    enable?: boolean;
  };

  /**
   * 气泡引用
   * @description 支持命令式操作的气泡实例引用，包含 setMessageItem 等方法
   */
  bubbleRef?: React.MutableRefObject<BubbleImperativeHandle | null | undefined>;

  /**
   * 控制复制按钮的显示
   * @description 控制复制按钮是否显示的函数或布尔值
   * - 如果传入函数，则调用函数判断是否显示，函数接收 bubble 作为参数
   * - 如果传入布尔值，则直接使用该值控制显示
   * - 如果未传入（undefined），则使用默认逻辑判断
   * @param bubble - 聊天项的数据对象
   * @returns 是否显示复制按钮
   * @optional
   */
  shouldShowCopy?: boolean | ((bubble: BubbleExtraProps['bubble']) => boolean);

  /**
   * 控制语音按钮的显示
   * @description 控制语音按钮是否显示
   */
  shouldShowVoice?: boolean;

  /**
   * 外部语音适配器
   * @description 替换默认 Web Speech 实现，接入自定义 TTS 能力
   */
  useSpeech?: UseSpeechAdapter;

  /**
   * 预加载消息
   */
  preMessage?: MessageBubbleData;

  /**
   * 自定义“更多”操作渲染 DOM
   */
  renderFileMoreAction?: (file: AttachmentFile) => React.ReactNode;

  /**
   * 文件视图事件（新）
   * @description 与示例中的 fileViewEvents 对齐：通过回调拿到默认 handlers，并可返回局部覆盖实现
   */
  fileViewEvents?: (handlers: {
    onPreview: (file: AttachmentFile) => void;
    onDownload: (file: AttachmentFile) => void;
    onViewAll: (files: AttachmentFile[]) => void;
  }) => Partial<{
    onPreview: (file: AttachmentFile) => void;
    onDownload: (file: AttachmentFile) => void;
    onViewAll: (files: AttachmentFile[]) => void;
  }> | void;

  /**
   * 文件视图配置（新）
   * @description 与示例中的 fileViewConfig 对齐：控制样式与更多按钮、数量等
   */
  fileViewConfig?: {
    /** 自定义根容器 className */
    className?: string;
    /** 自定义根容器样式 */
    style?: React.CSSProperties;
    /** 自定义每个媒体（图片/视频）条目的渲染，透传 FileMapView */
    itemRender?: FileMapViewProps['itemRender'];
    /** 自定义普通文件卡片点击回调，透传 FileMapView */
    onFileClick?: FileMapViewProps['onFileClick'];
    /** 禁用普通文件卡片点击触发的默认预览行为，透传 FileMapView */
    disableDefaultFileClick?: FileMapViewProps['disableDefaultFileClick'];
    /** 最大展示条目数（默认 3） */
    maxDisplayCount?: number;
    /** 是否显示"查看更多"按钮 */
    showMoreButton?: boolean;
    /** 自定义悬浮动作区 */
    customSlot?: React.ReactNode | ((file: AttachmentFile) => React.ReactNode);
    /**
     * 自定义更多操作渲染
     * 兼容以下几种写法：
     * - (file) => ReactNode
     * - () => (file) => ReactNode
     * - () => ReactNode
     * - 直接传 ReactNode
     */
    renderFileMoreAction?:
      | React.ReactNode
      | ((file: AttachmentFile) => React.ReactNode)
      | (() => React.ReactNode)
      | (() => (file: AttachmentFile) => React.ReactNode);
  };
  userBubbleProps?: BubbleProps;
  /**
   * AI 气泡的属性配置
   */
  aiBubbleProps?: BubbleProps;
  /**
   * @deprecated @since 2.30.0 请使用 aiBubbleProps 替代（符合命名规范）
   */
  aIBubbleProps?: BubbleProps;
}
