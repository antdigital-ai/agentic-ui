import React from 'react';
import {
  Elements,
  MarkdownEditorInstance,
  MarkdownEditorProps,
} from '../../MarkdownEditor';
import type { ComposerSlashChip } from '../../MarkdownEditor/editor/elements/ComposerChip/types';
import type { FollowupItem } from '../Followups';
import type { SendButtonCustomizationProps } from '../SendButton';
import type { SkillModeConfig } from '../SkillModeBar';
import type { SuggestionProps } from '../Suggestion';
import type { CreateRecognizer } from '../VoiceInput';
import type { AttachmentConfig } from './attachment';
import type { ActionsSlotState, SlotRenderState } from './slots';

export type { ActionsSlotState, FollowupItem, SlotRenderState };

/**
 * Markdown 输入字段的属性接口
 *
 * @interface MarkdownInputFieldProps
 * @property {string} [value] - 输入字段的当前文本值
 * @property {function} [onChange] - 当输入值改变时触发的回调函数
 * @property {string} [placeholder] - 输入字段的占位文本
 * @property {React.CSSProperties} [style] - 应用于输入字段的内联样式
 * @property {string} [className] - 应用于输入字段的 CSS 类名
 * @property {boolean} [disabled] - 是否禁用输入字段
 * @property {boolean} [typing] - AI 回复中等场景下为 true，输入区只读并显示提示
 * @property {'Enter'} [triggerSendKey] - 触发发送操作的键盘快捷键（Enter 发送，Shift+Enter 换行）
 * @property {function} [onSend] - 当内容发送时触发的异步回调函数
 */

export type MarkdownInputFieldProps = {
  /** Keep the draft editable while preventing submission. */
  sendNotice?: import('../../ConversationFlow/types').FlowNoticeProps & {
    block?: boolean;
    /** Enforce this notice only above the limit, without truncating the draft. */
    maxLength?: number;
    /** Queue text until the current turn has recovered, then call onSend in order. */
    queue?: boolean;
  };
  /**
   * 当前的 markdown 文本值。
   * @example value="# Hello World"
   */
  value?: string;

  /**
   * 当输入值改变时触发的回调函数。
   * @param value The new markdown text value
   * @example onChange={(newValue) => setMarkdown(newValue)}
   */
  onChange?: (value: string) => void;

  /**
   * 输入字段的占位文本。
   * @example placeholder="Type markdown here..."
   */
  placeholder?: string;

  /**
   * 应用于输入字段的内联样式。
   * @example style={{ minHeight: '200px' }}
   */
  style?: React.CSSProperties;

  /**
   * 应用于输入字段的 CSS 类名。
   * @example className="custom-markdown-input"
   */
  className?: string;

  /**
   * 是否禁用输入字段。
   * @example disabled={isSubmitting}
   */
  disabled?: boolean;

  /**
   * 为 true 时表示 AI 正在回复等场景：输入区只读、展示 typing 提示，且不可上传附件或语音输入。
   * @example typing={isAssistantStreaming}
   */
  typing?: boolean;

  /**
   * 触发发送操作的键盘快捷键。
   * - 'Enter': 回车键触发发送，Shift+Enter 换行
   * - 'Mod+Enter': Command/Ctrl + Enter 发送，Enter 换行
   * @default 'Enter'
   */
  triggerSendKey?: 'Enter' | 'Mod+Enter';

  /**
   * 当内容发送时触发的异步回调函数。
   * 返回一个 Promise 对象，当发送成功后 resolve。
   * @param value The current markdown text value
   * @example onSend={async (text) => await submitMessage(text)}
   */
  onSend?: (value: string) => Promise<void>;
  /** Resume a stopped response when the composer is empty. */
  onContinue?: () => void | Promise<void>;

  /**
   * 正在输入中时点击发送按钮的回调函数。
   * @example onStop={() => console.log('Sending...')}
   */
  onStop?: () => void;

  /**
   * 当输入字段获得焦点时触发的回调函数。
   * @description 通过 markdownProps.onFocus 传递，当编辑器获得焦点时触发
   * @param value 当前的 markdown 文本值
   * @param schema 当前的编辑器 schema
   * @example onFocus={(value, schema) => console.log('Input focused:', value)}
   */
  onFocus?: (
    value: string,
    schema: Elements[],
    e: React.FocusEvent<HTMLDivElement, Element>,
  ) => void;

  /**
   * 当输入字段失去焦点时触发的回调函数。
   * @description 通过 markdownProps.onBlur 传递，当编辑器失去焦点时触发
   * @param value 当前的 markdown 文本值
   * @param schema 当前的编辑器 schema
   * @example onBlur={(value, schema) => console.log('Input blurred:', value)}
   */
  onBlur?: (
    value: string,
    schema: Elements[],
    e: React.MouseEvent<HTMLDivElement, Element>,
  ) => void;

  tagInputProps?: MarkdownEditorProps['tagInputProps'];

  /**
   * Internal suggestion dropdown configuration.
   * Set `enabled: false` when tag suggestions are not used. Shadow DOM hosts
   * can provide `getPopupContainer` to keep the trigger and popup in one root.
   * @default { enabled: true }
   */
  suggestionProps?: SuggestionProps;
  /**
   * 背景颜色列表 - 用于生成渐变背景效果
   * @description 推荐使用 3-4 种颜色以获得最佳视觉效果
   * @default ['#CD36FF', '#FFD972', '#eff0f1']
   */
  bgColorList?: string[];
  borderRadius?: number;

  /**
   * 在工具区上方插入自定义节点
   *
   * @param state Slot 渲染状态（{@link SlotRenderState}）。
   * @returns 要渲染的节点（单个 ReactNode）。
   *
   * **Breaking change（v2.32.0）**：入参类型从
   * `MarkdownInputFieldProps & { isHover, isLoading }` 收敛为 {@link SlotRenderState}。
   * 不再可访问完整 props，请通过 `state.attachment` / `state.value` 等显式字段访问。
   *
   * @example
   * ```tsx
   * <MarkdownInputField
   *   beforeToolsRender={(state) => state.isHover ? <Tip /> : null}
   * />
   * ```
   */
  beforeToolsRender?: (state: SlotRenderState) => React.ReactNode;

  /**
   * 附件配置
   * @description 配置附件功能，可以启用或禁用附件上传，并自定义附件按钮的属性。
   *              默认 `enable: false`，需显式开启文件上传。
   * @default { enable: false }
   * @example
   * ```tsx
   * <MarkdownInputField
   *   attachment={{
   *     enable: true,
   *     accept: '.pdf,.doc,.docx',
   *     maxFileSize: 10 * 1024 * 1024, // 10MB（字节）
   *     upload: async (file) => URL.createObjectURL(file),
   *   }}
   * />
   * ```
   */
  attachment?: AttachmentConfig;

  /**
   * 语音输入配置
   * @description 由外部提供语音转写实现，组件仅负责控制与UI，传空不展示语音输入按钮。
   *
   * onPartial `onPartial(text)` 为根据语音识别出的的最新片段。拿到后根据上一句起始位置替换
   */
  voiceRecognizer?: CreateRecognizer;

  /**
   * 自定义发送区操作按钮渲染函数（输入框右下角）
   *
   * @param state Slot 渲染状态（{@link ActionsSlotState}），含 `collapseSendActions`。
   * @param defaultActions 默认按钮列表（附件 / 语音 / 发送）。
   * @returns 要渲染的按钮节点数组。
   *
   * **Breaking change（v2.32.0）**：入参类型从「上帝接口」
   * `MarkdownInputFieldProps & MarkdownInputFieldProps['attachment'] & {...}` 收敛为
   * {@link ActionsSlotState}。请将 `props.xxx`（来自 attachment）改为
   * `state.attachment?.xxx`，将 `props.value` 等改为 `state.value`。
   *
   * @example
   * ```tsx
   * <MarkdownInputField
   *   actionsRender={(state, defaultActions) => [
   *     <CustomButton key="custom" disabled={state.isLoading} />,
   *     ...defaultActions,
   *   ]}
   * />
   * ```
   */
  actionsRender?: (
    state: ActionsSlotState,
    defaultActions: React.ReactNode[],
  ) => React.ReactNode[];

  /**
   * 自定义工具栏渲染函数（输入框底部独占一行）
   *
   * @param state Slot 渲染状态（{@link SlotRenderState}）。
   * @returns 要渲染的工具栏节点数组。
   *
   * **Breaking change（v2.32.0）**：入参类型从「上帝接口」收敛为 {@link SlotRenderState}。
   * 详见 {@link actionsRender} 的迁移说明。
   *
   * @example
   * ```tsx
   * <MarkdownInputField
   *   toolsRender={(state) => [
   *     <FormatButton key="format" disabled={state.disabled} />,
   *     <EmojiPicker key="emoji" />,
   *   ]}
   * />
   * ```
   */
  toolsRender?: (state: SlotRenderState) => React.ReactNode[];

  /**
   * 自定义右上操作按钮渲染函数
   *
   * 在编辑区域右上角、贴靠右侧渲染一组操作按钮，组件会根据其宽度自动为编辑区
   * 预留右侧内边距以避免遮挡文本。
   *
   * @param state Slot 渲染状态（{@link SlotRenderState}）。
   * @returns 要渲染的按钮节点数组。
   *
   * **Breaking change（v2.32.0）**：入参类型从「上帝接口」收敛为 {@link SlotRenderState}。
   * 详见 {@link actionsRender} 的迁移说明。
   *
   * @example
   * ```tsx
   * <MarkdownInputField
   *   quickActionRender={(state) => [<MyQuickAction key="qa" />]}
   * />
   * ```
   */
  quickActionRender?: (state: SlotRenderState) => React.ReactNode[];

  /**
   * 提示词优化配置
   * @description 提示词优化功能，透传当前文本A，返回优化后的文本B。
   * enable=true 时展示；点击后调用 onRefine，将当前文本A传入，使用返回文本B替换输入框内容。
   */
  refinePrompt?: {
    enable: boolean;
    onRefine: (input: string) => Promise<string>;
  };
  /**
   * 放大功能配置
   * @description 仅保留对象形态：{ enable: boolean }
   * @default { enable: false }
   * @example
   * ```tsx
   * <MarkdownInputField enlargeable={{ enable: true }} />
   * ```
   */
  enlargeable?: {
    enable?: boolean;
    /** 放大状态下的目标高度（px），默认 980 */
    height?: number;
  };

  /**
   * Markdown 编辑器实例的引用
   * @description 用于获取编辑器实例，可以通过该实例调用编辑器的方法
   * @type {React.MutableRefObject<MarkdownEditorInstance | undefined>}
   * @example
   * ```tsx
   * const editorRef = useRef<MarkdownEditorInstance | null>(null);
   *
   * <MarkdownInputField
   *   inputRef={editorRef}
   * />
   *
   * // 使用编辑器实例
   * editorRef.current?.store?.clearContent();
   * ```
   */
  inputRef?: React.MutableRefObject<MarkdownEditorInstance | null | undefined>;

  /**
   * 自定义叶子节点渲染函数
   * @description 用于自定义文本节点的渲染方式，可以控制文本的样式和行为
   * @param props - 叶子节点渲染属性
   * @param defaultDom - 默认的叶子节点渲染结果
   * @returns 自定义的叶子节点渲染结果
   * @example
   * ```tsx
   * <MarkdownInputField
   *   leafRender={(props, defaultDom) => {
   *     if (props.leaf.bold) {
   *       return <strong style={{ color: 'red' }}>{props.children}</strong>;
   *     }
   *     return defaultDom;
   *   }}
   * />
   * ```
   */
  leafRender?: MarkdownEditorProps['leafRender'];

  /**
   * Markdown 编辑器的其他配置项
   */
  markdownProps?: MarkdownEditorProps;

  /**
   * 粘贴配置
   * @description 配置粘贴到编辑器时支持的内容类型
   * @example
   * ```tsx
   * <MarkdownInputField
   *   pasteConfig={{
   *     enabled: true,
   *     allowedTypes: ['text/plain', 'text/html', 'text/markdown']
   *   }}
   * />
   * ```
   */
  pasteConfig?: {
    /**
     * 是否启用粘贴功能
     * @default true
     */
    enabled?: boolean;
    /**
     * 允许的粘贴内容类型
     * MarkdownInputField 默认为 ['text/plain']，仅粘贴纯文本
     */
    allowedTypes?: Array<
      | 'application/x-slate-md-fragment'
      | 'text/html'
      | 'Files'
      | 'text/markdown'
      | 'text/plain'
    >;
    /**
     * 是否仅插入纯文本，不处理 HTML、链接、Markdown 解析等
     * MarkdownInputField 默认为 true
     */
    plainTextOnly?: boolean;
  };

  /**
   * 技能模式配置
   * @description 配置技能模式的显示和行为，可以显示特定的技能或AI助手模式
   * @example
   * ```tsx
   * <MarkdownInputField
   *   skillMode={{
   *     open: skillModeEnabled,
   *     title: "AI助手模式",
   *     rightContent: [
   *       <Tag key="version">v2.0</Tag>,
   *       <Button key="settings" size="small">设置</Button>
   *     ],
   *     closable: true
   *   }}
   *   onSkillModeOpenChange={(open) => {
   *     console.log(`技能模式${open ? '打开' : '关闭'}`);
   *     setSkillModeEnabled(open);
   *   }}
   * />
   * ```
   */
  skillMode?: SkillModeConfig;

  /**
   * 技能模式开关状态变化时触发的回调函数
   * @description 监听技能模式 open 状态的所有变化，包括用户点击关闭按钮和外部直接修改状态
   * @param open 新的开关状态
   * @example onSkillModeOpenChange={(open) => {
   *   console.log(`技能模式${open ? '打开' : '关闭'}`);
   *   setSkillModeEnabled(open);
   * }}
   */
  onSkillModeOpenChange?: (open: boolean) => void;

  /**
   * 是否允许在内容为空时也触发发送
   * @description 默认情况下输入内容为空（且无附件、未录音）时点击发送按钮不会触发 onSend。开启该配置后即使内容为空字符串也会调用 onSend('')。
   * @default false
   * @example
   * <MarkdownInputField allowEmptySubmit onSend={(v) => submit(v)} /> // v 可能为 ''
   */
  allowEmptySubmit?: boolean;

  /**
   * 是否显示顶部操作区域
   * @description 控制是否渲染顶部操作区域组件
   * @default false
   * @example
   * <MarkdownInputField isShowTopOperatingArea={false} />
   */
  isShowTopOperatingArea?: boolean;

  /**
   * 顶部操作区域回到顶部/底部功能的目标元素引用
   * @description 传递给 TopOperatingArea 组件中 BackTo 功能的目标滚动容器引用，如果不传则默认为 window
   * @example
   * ```tsx
   * const scrollRef = useRef<HTMLDivElement>(null);
   *
   * <div ref={scrollRef} style={{ height: '400px', overflow: 'auto' }}>
   *   <MarkdownInputField targetRef={scrollRef} />
   * </div>
   * ```
   */
  targetRef?: React.RefObject<HTMLDivElement | null>;

  /**
   * 测试 ID
   * @description 用于 E2E 或自动化测试中的 `data-testid` 属性，覆盖根元素的默认 `markdown-input-field`
   */
  testId?: string;

  /**
   * 顶部操作区域自定义操作按钮渲染函数
   * @description 用于在顶部操作区域中央渲染自定义操作按钮
   * @returns 要渲染的操作按钮节点
   * @example
   * ```tsx
   * <MarkdownInputField
   *   operationBtnRender={() => (
   *     <>
   *       <Button>按钮1</Button>
   *       <Button>按钮2</Button>
   *     </>
   *   )}
   * />
   * ```
   */
  operationBtnRender?: () => React.ReactNode;

  /**
   * 是否在顶部操作区域显示回到顶部/底部按钮
   * @description 控制顶部操作区域右侧是否显示回到顶部和回到底部的按钮功能
   * - 当为 `true` 时，显示回到顶部和回到底部按钮
   * - 当为 `false` 时，隐藏这些按钮
   * - 按钮会根据滚动位置自动判断是否显示（需要滚动距离大于5px）
   * @default true
   * @example
   * ```tsx
   * <MarkdownInputField
   *   isShowTopOperatingArea={true}
   *   isShowBackTo={false} // 隐藏回到顶部/底部按钮
   *   targetRef={scrollRef}
   * />
   * ```
   */
  isShowBackTo?: boolean;

  /**
   * 输入框的最大高度（像素）
   * @description 设置输入框的最大高度，超出部分将显示滚动条。如果同时设置了 style.maxHeight，则以该属性优先
   * @example
   * ```tsx
   * <MarkdownInputField maxHeight={300} />
   * ```
   */
  maxHeight?: number | string;

  /**
   * 输入文本的最大字符数限制
   * @description 限制输入文本的最大字符数，超出限制后将无法继续输入
   * @example
   * ```tsx
   * <MarkdownInputField maxLength={500} />
   * ```
   */
  maxLength?: number;

  /**
   * 当输入达到最大长度限制时的回调函数
   * @description 当用户尝试输入超出最大长度限制的内容时触发
   * @example
   * ```tsx
   * <MarkdownInputField
   *   maxLength={100}
   *   onMaxLengthExceeded={() => {
   *     message.warning('已达到最大字数限制');
   *   }}
   * />
   * ```
   */
  onMaxLengthExceeded?: (value: string) => void;

  /**
   * 发送按钮配置
   * @description 自定义发送按钮的样式和行为
   */
  sendButtonProps?: SendButtonCustomizationProps;

  /**
   * 是否禁用 hover 动画
   * @description 控制是否在鼠标悬停时显示阴影动画效果
   * @default false
   * @example
   * ```tsx
   * <MarkdownInputField disableHoverAnimation={true} />
   * ```
   */
  disableHoverAnimation?: boolean;

  /**
   * 是否禁用聚焦边框光束动画
   * @description 聚焦时沿边框移动的彩色光束（一次聚焦播一轮）；聚焦常驻阴影不受影响
   * @default false
   * @example
   * ```tsx
   * <MarkdownInputField disableFocusAnimation={true} />
   * ```
   */
  disableFocusAnimation?: boolean;

  /**
   * 输入历史导航配置
   * @description 开启后，发送过的内容进入内存历史栈；光标位于内容开头时按 ↑ 回溯、
   * 位于末尾时按 ↓ 前进（对齐桌面 IDE 聊天输入框行为）。回溯前会把当前编辑中的
   * 内容暂存，按 ↓ 到栈顶可找回。
   * @example
   * ```tsx
   * <MarkdownInputField inputHistory={{ enable: true, maxLength: 50 }} />
   * ```
   */
  inputHistory?: {
    /** 是否启用历史导航 */
    enable?: boolean;
    /** 历史记录上限，超过后移除最旧一条，默认 100 */
    maxLength?: number;
  };

  /**
   * 内联原子 chip 配置（对齐 dtcoder-ide composer slash/mention 节点）
   * @description 开启后编辑器支持 `composer-chip` 内联原子节点：
   * slash 命令 chip（`/name`）、@file/@folder、@symbol 引用 chip。
   * 宿主可通过 insertChip 在选区插入，发送文本自动序列化（`/name`、`@path`）。
   * @example
   * ```tsx
   * <MarkdownInputField
   *   composerChips={{
   *     enable: true,
   *     onSlashChipGate: (chips) => {
   *       message.warning(`请先配置 ${chips[0].name}`);
   *       return true; // 阻止发送
   *     },
   *   }}
   * />
   * ```
   */
  composerChips?: {
    /** 是否启用 chip 体系，默认 false */
    enable?: boolean;
    /**
     * 发送前 gate：输入中存在未配置 payload 的 slash chip 时触发。
     * 返回 true（默认）阻止发送；返回 false 放行。
     */
    onSlashChipGate?: (chips: ComposerSlashChip[]) => boolean;
    /**
     * 点击 slash chip 回调（宿主打开结构化配置浮层）。
     * chip 参数为只读数据，配置完成后用 inputRef 更新节点。
     */
    onSlashChipClick?: (chip: ComposerSlashChip) => void;
  };

  /**
   * 长文本粘贴折叠（对齐 dtcoder-ide pastedLongText）
   * @description 纯文本粘贴超过阈值（1200 字符 / 12 行）时折叠为单个
   * 原子 chip 块，避免一次粘贴撑爆输入框。chip 展示统计，发送时还原原文。
   * @default { enable: false }
   * @example
   * ```tsx
   * <MarkdownInputField longTextFold={{ enable: true }} />
   * ```
   */
  longTextFold?: {
    enable?: boolean;
  };

  /**
   * 草稿恢复配置（对齐 dtcoder-ide fragment 级草稿）
   * @description 传入 draftKey 后自动持久化输入内容：输入停顿 / 失焦 / 发送 /
   * 切换会话时提交；draftKey 变化时恢复对应草稿。
   * @example
   * ```tsx
   * <MarkdownInputField
   *   draft={{
   *     draftKey: sessionId,
   *     onDraftCommit: (value, reason) => saveDraft(value, reason),
   *   }}
   * />
   * ```
   */
  draft?: {
    /** 草稿身份 key（会话 id）；变化触发 switch commit + 恢复 */
    draftKey?: string;
    /** 自定义存储，默认 localStorage */
    storage?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
    /** idle 提交延时 ms，默认 180 */
    idleDelay?: number;
    /** 草稿提交回调；返回 false 表示宿主自行持久化（hook 跳过写入） */
    onDraftCommit?: (
      value: string,
      reason: 'idle' | 'blur' | 'send' | 'switch' | 'unmount',
    ) => boolean | void;
    /** 草稿恢复回调；返回 true 表示宿主已处理恢复 */
    onDraftRestore?: (value: string) => boolean;
  };

  /**
   * 上下文用量指示（对齐 dtcoder-ide ContextUsageIndicator）
   * @description 在工具栏渲染环形用量指示器，点击触发回调。
   * @example
   * ```tsx
   * <MarkdownInputField
   *   contextUsage={{
   *     usedTokens: 42000,
   *     contextWindow: 128000,
   *     onClick: (info) => openUsagePanel(info),
   *   }}
   * />
   * ```
   */
  contextUsage?: {
    /** 已占用 token 数；<= 0 不渲染 */
    usedTokens: number;
    /** 上下文窗口总量 */
    contextWindow: number;
    /** 分类明细（宿主面板展示用） */
    categories?: Array<{
      key: string;
      name: string;
      tokenCount: number;
      color?: string;
      items?: Array<{ label: string; estimatedTokens: number }>;
    }>;
    /** 高用量阈值百分比，默认 80 */
    highUsageThreshold?: number;
    /** 点击回调（传入后不渲染内置面板） */
    onClick?: (info: {
      usedTokens: number;
      contextWindow: number;
      percent: number;
    }) => void;
    /** 内置面板文案 */
    panelLabels?: Partial<
      import('../ContextUsage/ContextUsagePanel').ContextUsagePanelLabels
    >;
    /** 压缩回调（内置面板 compact 按钮） */
    onCompact?: () => void;
    /** 压缩禁用（会话处理中） */
    compactDisabled?: boolean;
    /** 压缩中 */
    compacting?: boolean;
  };

  /**
   * 分支选择（对齐 dtcoder-ide ComposerBranchTrigger）
   * @description 在工具栏渲染分支触发器：分支图标 + 当前分支名 + 下拉菜单。
   * @example
   * ```tsx
   * <MarkdownInputField
   *     branch={{
   *       branchName: 'main',
   *       branches: [{ name: 'main', displayName: 'main', isRemote: false, isCurrent: true }],
   *       onSelectBranch: (name) => switchBranch(name),
   *     }}
   *   />
   * ```
   */
  branch?: {
    /** 当前分支名；空时不渲染 */
    branchName?: string | null;
    /** tooltip 文案 */
    tooltipTitle?: string;
    /** 可切换分支列表；不传仅展示当前分支 */
    branches?: Array<{
      name: string;
      displayName: string;
      isRemote: boolean;
      isCurrent: boolean;
    }>;
    /** 当前分支未提交概览（文件数 / ±行数） */
    currentBranchOverview?: {
      fileCount: number;
      insertions: number;
      deletions: number;
    } | null;
    /** 切换中（true 全局 spinner，或传分支名仅对该分支 spinner） */
    switching?: boolean | string;
    /** 禁用（会话锁定时仅展示） */
    disabled?: boolean;
    /** 选择分支回调 */
    onSelectBranch?: (branchName: string) => void;
    /** 搜索回调（远程过滤场景） */
    onSearch?: (query: string) => void;
    /** 新建分支回调（不传不显示入口） */
    onCreateBranch?: () => void;
    /** 分支列表加载中 */
    loading?: boolean;
    /** 菜单文案 */
    labels?: {
      searchPlaceholder?: string;
      switchHeading?: string;
      loading?: string;
      empty?: string;
      noMatch?: string;
      remote?: string;
      create?: string;
      uncommittedFiles?: (count: number) => string;
    };
  };

  /**
   * 建议问题（followups）配置
   * @description 在输入框下方渲染可点击的建议问题。点击默认直接调用 onSend 发送该文本；
   * 条目设置 fillOnly 时仅回填输入框不发送（对齐 dtcoder-ide ChatFollowups 交互）。
   * @example
   * ```tsx
   * <MarkdownInputField
   *   followups={{
   *     items: [
   *       { text: '解释这段代码' },
   *       { text: '补充单元测试', fillOnly: true },
   *     ],
   *   }}
   * />
   * ```
   */
  followups?: {
    /** 建议问题列表 */
    items?: FollowupItem[];
  };

  /**
   * 主题模式
   * @description 控制组件的明暗主题样式
   * @default 'light'
   * @example
   * ```tsx
   * <MarkdownInputField theme="dark" />
   * ```
   */
  theme?: 'light' | 'dark';
};
