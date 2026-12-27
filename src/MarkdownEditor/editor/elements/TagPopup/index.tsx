import { ChevronDown } from '@sofa-design/icons';
import { ConfigProvider, Dropdown, MenuProps } from '../../../../Primitives';
import classNames from 'clsx';
import React, {
  MouseEvent,
  ReactNode,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { BaseEditor } from 'slate';
import { ReactEditor, useSlateStatic } from 'slate-react';
import { useRefFunction } from '../../../../Hooks/useRefFunction';
import { SuggestionContext } from '../../../../MarkdownInputField/Suggestion/SuggestionContext';
import { findElementPath } from '../../utils/findElementPath';
import { ChipWave } from './ChipWave';
import { consumeTagChipWave, prefersReducedMotion } from './chipWaveMotion';

type TagPopupItem = Array<{
  label: string;
  key: string | number;
  onClick?: (v: string) => void;
}>;

const EMPTY_ITEMS: TagPopupItem = [];

type SuggestionContextValue = React.ContextType<typeof SuggestionContext>;

type RenderProps = TagPopupProps & {
  text?: string;
  placeholder?: string;
  autoOpen?: boolean;
  onSelect?: (
    value: string,
    path?: number[],
    tagNode?: Record<string, any>,
  ) => void;
};

export type TagPopupProps = {
  /**
   * 子元素内容
   */
  children?: React.ReactNode;
  /**
   * 下拉菜单项列表或返回下拉菜单项列表的函数
   */
  items?: TagPopupItem | ((props: RenderProps) => Promise<TagPopupItem>);
  /**
   * 组件CSS前缀类名
   */
  prefixCls?: string | string[] | false;
  /**
   * 自定义下拉菜单渲染函数
   * @param defaultNode 默认渲染的节点
   * @param props 组件属性
   */
  dropdownRender?: (
    defaultNode: ReactNode,
    props: RenderProps,
  ) => React.ReactNode;
  /**
   * 下拉菜单的自定义样式
   */
  dropdownStyle?: React.CSSProperties;
  /**
   * 菜单属性配置
   */
  menu?: MenuProps;
  /**
   * 当没有数据时显示的内容
   */
  notFoundContent?: React.ReactNode;
  /**
   * 下拉菜单主体的样式
   */
  bodyStyle?: React.CSSProperties;
  /**
   * 组件自定义类名
   */
  className?: string;
  /**
   * 控制下拉菜单是否展开
   */
  open?: boolean;
  /**
   * 下拉菜单展开状态变化的回调函数
   * @param open 是否展开
   */
  onOpenChange?: (open: boolean) => void;
  /**
   * 在弹出框打开之前的回调函数
   * 可以用于控制弹出框是否打开
   * @param open 是否打开
   * @param props 组件属性
   * @returns 是否允许打开
   */
  beforeOpenChange?: (open: boolean, props: RenderProps) => boolean;
  /**
   * 自定义标签渲染函数
   * @param props 组件属性
   * @param defaultDom 默认渲染的DOM
   * @returns 自定义渲染的React节点
   */
  tagRender?: (
    props: Omit<RenderProps, 'onSelect'> & {
      onSelect: (value: string, tagNode?: Record<string, any>) => void;
    },
    defaultDom: ReactNode,
  ) => React.ReactNode;
  /**
   * 自定义标签文本渲染函数
   * @param props 组件属性
   * @param text 文本内容
   * @returns 处理后的文本
   */
  tagTextRender?: (props: RenderProps, text: string) => string;
  /**
   * 标签文本的样式，可以是样式对象或返回样式对象的函数
   */
  tagTextStyle?:
    | ((props: RenderProps) => React.CSSProperties)
    | React.CSSProperties;
  /**
   * 标签文本的类名
   */
  tagTextClassName?: string;
  /**
   * 输入值改变时触发的回调函数
   * @param value 输入的值
   * @param props 组件属性
   * @returns
   */
  onChange?: (value: string, props: RenderProps) => void;

  type?: 'panel' | 'dropdown';
};

/**
 * TagPopup 组件 - 在编辑器中显示一个标签弹出选择框
 *
 * 该组件在编辑器中创建一个交互式标签选择弹出框，允许用户从预定义列表中选择标签。
 * 当选择一个标签时，会调用提供的回调函数并关闭弹出框。该组件与 Slate 编辑器集成，
 * 可以感知当前的节点路径。
 *
 * @param props - 组件属性
 * @param props.items - 可选的下拉菜单项列表
 * @param props.onSelect - 当选择一个项时的回调函数，接收所选项的键和路径
 * @param props.children - 触发器元素内容
 * @param props.dropdownRender - 自定义下拉菜单渲染函数
 * @param props.dropdownStyle - 下拉菜单的样式
 * @param props.menu - 自定义菜单配置
 * @param props.notFoundContent - 未找到内容时显示的内容
 * @param props.className - 组件的额外 CSS 类名
 * @param props.open - 控制下拉菜单是否打开
 * @param props.onOpenChange - 下拉菜单打开状态变化时的回调
 * @param props.text - 包含文本内容
 *
 * @returns 一个带有下拉菜单的标签弹出组件
 */
const getNodePath = (
  editor: BaseEditor & ReactEditor,
  domRef: React.RefObject<HTMLDivElement | null>,
) => {
  if (!domRef.current) return null;
  try {
    const slateNode = ReactEditor.toSlateNode(editor, domRef.current);
    return (
      findElementPath(editor, slateNode, { matchKey: true, search: true }) ||
      null
    );
  } catch (error) {
    // 如果无法从 DOM 节点解析 Slate 节点，返回 null
    // 这在测试环境或某些边缘情况下可能会发生
    return null;
  }
};

const updateNodeContext = (
  editor: BaseEditor & ReactEditor,
  domRef: React.RefObject<HTMLDivElement | null>,
  suggestionContext: SuggestionContextValue,
  props: RenderProps,
  onSelect: RenderProps['onSelect'],
  pathRef: React.MutableRefObject<number[] | null | undefined>,
) => {
  const path = getNodePath(editor, domRef);
  if (!path) return;

  pathRef.current = path;

  if (suggestionContext?.triggerNodeContext) {
    suggestionContext.triggerNodeContext.current = {
      ...props,
      text: props.text,
    };
  }

  if (suggestionContext?.onSelectRef) {
    suggestionContext.onSelectRef.current = (newValue: string) => {
      const currentPath = getNodePath(editor, domRef);
      // path 已在上方守卫，currentPath 失败时回退 path 即可
      onSelect?.(newValue, currentPath || path);
      suggestionContext.setOpen?.(false);
    };
  }
};

const initializeAutoOpen = (
  autoOpen: boolean | undefined,
  type: string | undefined,
  setOpen: (open: boolean) => void,
  suggestionContext: SuggestionContextValue,
) => {
  if (!autoOpen) return;

  if (type === 'dropdown') {
    setOpen(true);
    return;
  }

  suggestionContext?.setOpen?.(true);
};

const handleMouseEnter = (domRef: React.RefObject<HTMLDivElement | null>) => {
  const target = domRef.current;
  if (!target) return;
  target.removeAttribute('data-no-focus');
};

const handleMouseLeave = (domRef: React.RefObject<HTMLDivElement | null>) => {
  const target = domRef.current;
  if (!target) return;
  target.setAttribute('data-no-focus', '');
};

const createDefaultDom = (
  domRef: React.RefObject<HTMLDivElement | null>,
  baseCls: string,
  loading: boolean,
  selectedItems: TagPopupItem,
  children: React.ReactNode,
  text: string | undefined,
  placeholder: string | undefined,
  isOpen: boolean,
  chipWaveNode?: React.ReactNode,
) => {
  const isEmpty = !text?.trim();
  const hasItems = selectedItems?.length > 0;

  return (
    <div
      ref={domRef}
      data-tag-popup-input
      data-no-focus
      className={classNames(`${baseCls}-input`, {
        empty: isEmpty,
        [`${baseCls}-loading`]: loading,
        [`${baseCls}-has-arrow`]: hasItems,
      })}
      onMouseEnter={() => handleMouseEnter(domRef)}
      onMouseLeave={() => handleMouseLeave(domRef)}
      title={placeholder}
      contentEditable={!hasItems ? undefined : false}
    >
      {chipWaveNode ?? children}
      {hasItems && (
        <ChevronDown
          className={classNames(`${baseCls}-arrow`, {
            empty: isEmpty,
            open: isOpen,
          })}
        />
      )}
    </div>
  );
};

const getRenderDom = (
  tagRender: TagPopupProps['tagRender'],
  props: RenderProps,
  defaultDom: ReactNode,
  onSelect: RenderProps['onSelect'],
  currentNodePath: React.MutableRefObject<number[] | null | undefined>,
) => {
  if (!tagRender) return defaultDom;

  return tagRender(
    {
      ...props,
      text: props.text,
      onSelect: (value: string, tagNode?: Record<string, any>) => {
        onSelect?.(value?.trim() || '', currentNodePath.current || [], tagNode);
      },
    },
    defaultDom,
  );
};

const handlePanelClick = (
  suggestionContext: SuggestionContextValue,
  props: RenderProps,
  onSelect: RenderProps['onSelect'],
  currentNodePath: React.MutableRefObject<number[] | null | undefined>,
) => {
  if (suggestionContext?.triggerNodeContext) {
    suggestionContext.triggerNodeContext.current = {
      ...props,
      text: props.text,
    };
  }

  if (suggestionContext?.onSelectRef) {
    suggestionContext.onSelectRef.current = (newValue: string) => {
      onSelect?.(newValue?.trim() || '', currentNodePath.current || []);
      suggestionContext?.setOpen?.(false);
    };
  }

  suggestionContext?.setOpen?.(true);
};

const canOpen = (
  props: RenderProps,
  placeholder: string | undefined,
): boolean => {
  if (!props.beforeOpenChange) return true;

  return props.beforeOpenChange(true, {
    ...props,
    text: props.text,
    placeholder,
  });
};

const handleClick = (
  e: MouseEvent,
  props: RenderProps,
  placeholder: string | undefined,
  type: string | undefined,
  suggestionContext: SuggestionContextValue,
  onSelect: RenderProps['onSelect'],
  currentNodePath: React.MutableRefObject<number[] | null | undefined>,
) => {
  e.preventDefault();
  e.stopPropagation();

  if (!canOpen(props, placeholder)) return;
  if (type === 'dropdown') return;

  handlePanelClick(suggestionContext, props, onSelect, currentNodePath);
};

interface TagPopupContentProps extends RenderProps {
  suggestionContext: SuggestionContextValue;
}

const TagPopupContent = React.memo(function TagPopupContent({
  suggestionContext,
  ...props
}: TagPopupContentProps) {
  const { items, children, type } = props;
  const editor = useSlateStatic();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = React.useState(false);
  const [chipWavePlaying, setChipWavePlaying] = useState(false);
  const domRef = useRef<HTMLDivElement>(null);
  const nodeDomRef = useRef<HTMLDivElement>(null);
  const antdContext = useContext(ConfigProvider.ConfigContext);
  const baseCls = antdContext?.getPrefixCls('agentic-md-editor-tag-popup');
  const currentNodePath = useRef<number[] | null>(null);
  // Resolve the path when selecting: unrelated edits can move this tag without
  // changing its text, and do not require a subscription to the whole document.
  const onSelect = useRefFunction<NonNullable<RenderProps['onSelect']>>(
    (...args) => {
      const [value, , tagNode] = args;
      const currentPath = getNodePath(editor, nodeDomRef);
      // Shared suggestions can complete after the tag has moved or disappeared.
      // A cached DOM path must never target the new occupant of that position.
      if (!currentPath) return;
      currentNodePath.current = currentPath;
      if (args.length > 2) {
        props.onSelect?.(value, currentPath, tagNode);
      } else {
        props.onSelect?.(value, currentPath);
      }
    },
  );
  const isDropdown = type === 'dropdown';
  const dropdownOpen = props.open ?? open;
  const isOpen = isDropdown ? dropdownOpen : suggestionContext?.open || false;
  // 已尝试认领的文本：同一文本只认领一次，避免该文本上的后续
  // rerender（选区变化等）反复触发消费检查
  const chipWaveClaimedTextRef = useRef<string | null | undefined>(null);

  useEffect(() => {
    // 插入波浪动画（对齐 dtcoder-ide composerChipShimmer）：
    // onSelect 登记的一次性插入意图，key 为 chip 最终文本；props.text
    // 同步到位后认领，成功即播放一轮。Set.delete 保证只播一次。
    // prefers-reduced-motion 下直接丢弃意图（不渲染动画形态）。
    if (
      chipWaveClaimedTextRef.current !== props.text &&
      !prefersReducedMotion()
    ) {
      chipWaveClaimedTextRef.current = props.text;
      if (props.text && consumeTagChipWave(editor, props.text)) {
        setChipWavePlaying(true);
      }
    }
  }, [editor, props.text]);

  useEffect(() => {
    updateNodeContext(
      editor,
      nodeDomRef,
      suggestionContext,
      props,
      onSelect,
      currentNodePath,
    );
  }, [editor, props.text]);

  const [loadedItems, setLoadedItems] = useState<TagPopupItem>(EMPTY_ITEMS);
  // Static menu updates are already props; mirroring them in state costs another
  // render per tag and briefly displays the previous menu.
  const selectedItems =
    typeof items === 'function' ? loadedItems : (items ?? EMPTY_ITEMS);

  useEffect(() => {
    // Panel suggestions are loaded once by the shared Suggestion component.
    // A closed dropdown must not issue a request for every tag in the document.
    if (typeof items !== 'function' || !isDropdown || !dropdownOpen) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    const loadItems = async () => {
      try {
        const result = await items(props);
        if (!cancelled && Array.isArray(result)) {
          setLoadedItems(result);
        }
      } catch (error) {
        if (!cancelled && process.env.NODE_ENV !== 'production') {
          console.warn('[TagPopup] items() loading failed:', error);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void loadItems();
    return () => {
      cancelled = true;
    };
    // The loader receives the current props when the popup opens or text changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dropdownOpen, isDropdown, items, props.text]);

  useEffect(() => {
    props.onChange?.(props.text || '', {
      ...props,
      text: props.text,
      onSelect: (value: string) => {
        onSelect?.(value?.trim() || '', currentNodePath.current || []);
      },
    });
  }, [props.text, suggestionContext?.open]);

  useEffect(() => {
    initializeAutoOpen(props.autoOpen, type, setOpen, suggestionContext);
  }, []);

  const placeholder = props.placeholder;
  // 插入波浪动画（对齐 dtcoder-ide composerChipShimmer）：认领成功的那一次
  // 渲染播放波形态，动画结束或未认领时透传 children 原样渲染。
  const chipWaveNode = (
    <ChipWave
      playing={chipWavePlaying}
      text={props.text || ''}
      prefixCls={baseCls}
      onFinished={() => setChipWavePlaying(false)}
    >
      {children}
    </ChipWave>
  );
  const defaultDom = createDefaultDom(
    domRef,
    baseCls,
    loading,
    selectedItems,
    children,
    props.text,
    placeholder,
    isOpen,
    chipWaveNode,
  );
  const renderDom = getRenderDom(
    props.tagRender,
    props,
    defaultDom,
    onSelect,
    currentNodePath,
  );
  // 预先计算容器 className 与 style，减少 JSX 中的嵌套
  const containerClassName = classNames(
    baseCls,
    props.className,
    props.prefixCls,
    props.tagTextClassName,
    `${baseCls}-type-${type}`,
  );

  const containerStyle = {
    ...(typeof props.tagTextStyle === 'function'
      ? props.tagTextStyle({
          ...props,
          text: props.text,
          placeholder,
        })
      : props.tagTextStyle),
  };

  const handleContainerClick = (e: MouseEvent) =>
    handleClick(
      e,
      props,
      placeholder,
      type,
      suggestionContext,
      onSelect,
      currentNodePath,
    );

  const dropdownMenu = {
    items: selectedItems as MenuProps['items'],
    onClick: (e: any) => {
      onSelect?.(e.key?.trim() || '', currentNodePath.current || []);
      suggestionContext?.setOpen?.(false);
      setOpen(false);
      props.onOpenChange?.(false);
    },
  } as MenuProps;

  const content = isDropdown ? (
    <Dropdown
      trigger={['click']}
      open={dropdownOpen}
      onOpenChange={(nextOpen) => {
        if (nextOpen && !canOpen(props, placeholder)) return;
        setOpen(nextOpen);
        props.onOpenChange?.(nextOpen);
      }}
      menu={dropdownMenu}
    >
      {renderDom}
    </Dropdown>
  ) : (
    renderDom
  );

  return (
    <div
      ref={nodeDomRef}
      className={containerClassName}
      style={containerStyle}
      onClick={handleContainerClick}
    >
      {content}
    </div>
  );
});

export const TagPopup = React.memo(function TagPopup(props: RenderProps) {
  const context = useContext(SuggestionContext);
  // Dropdown tags use their own open state. A shared panel opening elsewhere
  // must not rerender every dropdown or repeat its onChange callback.
  const panelOpen = props.type === 'dropdown' ? undefined : context?.open;
  const suggestionContext = useMemo(
    () => ({
      open: panelOpen,
      setOpen: context?.setOpen,
      isRender: context?.isRender,
      onSelectRef: context?.onSelectRef,
      triggerNodeContext: context?.triggerNodeContext,
    }),
    [
      panelOpen,
      context?.setOpen,
      context?.isRender,
      context?.onSelectRef,
      context?.triggerNodeContext,
    ],
  );
  return <TagPopupContent {...props} suggestionContext={suggestionContext} />;
});
