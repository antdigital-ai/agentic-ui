import classNames from 'clsx';
import React from 'react';
import { Base, Node, useBase } from './base';
import { Spin } from './layout';
import { Modal } from './overlay';
import { useMergedState } from './state';

interface Preview {
  visible?: boolean;
  open?: boolean;
  onVisibleChange?: (visible: boolean) => void;
  onOpenChange?: (open: boolean) => void;
  src?: string;
  scaleStep?: number;
  mask?: Node;
  getContainer?: () => HTMLElement;
}
export interface ImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  'data-be'?: string;
  'data-testid'?: string;
  preview?: boolean | Preview;
  rootClassName?: string;
  fallback?: string;
}
interface Source {
  src: string;
  alt?: string;
}
const Gallery = React.createContext<Map<HTMLImageElement, Source> | null>(null);
function PreviewGroup({ children }: Base) {
  const [images] = React.useState(() => new Map<HTMLImageElement, Source>());
  return <Gallery.Provider value={images}>{children}</Gallery.Provider>;
}
function Picture({
  'data-be': be,
  'data-testid': testId,
  preview = true,
  rootClassName,
  src,
  alt,
  onClick,
  onError,
  fallback,
  style,
  className,
  ...props
}: ImageProps) {
  const { cls, locale } = useBase('image');
  const english = locale?.locale.startsWith('en') ?? true;
  const config = typeof preview === 'object' ? preview : {};
  const [visible, set] = useMergedState(false, {
    value: config.visible ?? config.open,
    onChange: config.onVisibleChange ?? config.onOpenChange,
  });
  const [failed, setFailed] = React.useState<string>();
  const [scale, zoom] = React.useState(1);
  const url = failed && failed === src ? fallback : src;
  const image = React.useRef<HTMLImageElement>(null);
  const gallery = React.useContext(Gallery);
  const previewUrl = config.src ?? url;
  const grouped =
    !!preview && config.visible === undefined && config.open === undefined;
  React.useEffect(() => {
    const element = image.current;
    if (!element || !gallery || !previewUrl || !grouped) return;
    gallery.set(element, { src: previewUrl, alt });
    return () => {
      gallery.delete(element);
    };
  }, [previewUrl, alt, grouped, gallery]);
  const [offset, move] = React.useState(0);
  const entries =
    visible && gallery && grouped
      ? Array.from(gallery.entries()).sort(([a], [b]) =>
          a.compareDocumentPosition(b) &
          globalThis.Node.DOCUMENT_POSITION_FOLLOWING
            ? -1
            : 1,
        )
      : [];
  const current = entries.findIndex(([node]) => node === image.current);
  const index = entries.length
    ? (current + (offset % entries.length) + entries.length) % entries.length
    : 0;
  const source = entries[index]?.[1] ?? { src: previewUrl, alt };
  const step = React.useCallback((delta: number) => {
    move((value) => value + delta);
    zoom(1);
  }, []);
  React.useEffect(() => {
    if (!visible || entries.length < 2) return;
    function navigate(e: KeyboardEvent) {
      if (e.key === 'ArrowLeft') step(-1);
      if (e.key === 'ArrowRight') step(1);
    }
    document.addEventListener('keydown', navigate);
    return () => document.removeEventListener('keydown', navigate);
  }, [visible, entries.length, step]);

  return (
    <>
      <span
        data-be={be}
        data-testid={testId}
        className={classNames(cls, rootClassName)}
        style={{ display: 'inline-block', maxWidth: '100%' }}
      >
        <img
          {...props}
          ref={image}
          tabIndex={props.tabIndex ?? (preview ? 0 : undefined)}
          onKeyDown={(e) => {
            props.onKeyDown?.(e);
            if (
              preview &&
              !e.defaultPrevented &&
              (e.key === 'Enter' || e.key === ' ')
            ) {
              e.preventDefault();
              e.currentTarget.click();
            }
          }}
          alt={alt}
          className={classNames(cls + '-img', className)}
          src={url || undefined}
          style={{
            maxWidth: '100%',
            cursor: preview ? 'zoom-in' : undefined,
            ...style,
          }}
          onClick={(e) => {
            onClick?.(e);
            if (preview && !e.defaultPrevented) set(true);
          }}
          onError={(e) => {
            if (fallback) setFailed(src);
            onError?.(e);
          }}
        />
      </span>
      {preview && visible && (
        <Modal
          open
          width="fit-content"
          footer={null}
          onCancel={() => {
            set(false);
            move(0);
            zoom(1);
          }}
        >
          <div
            className={cls + '-preview'}
            style={{ overflow: 'auto', maxHeight: '78vh' }}
          >
            <img
              className={cls + '-preview-img'}
              src={source.src}
              alt={source.alt}
              style={{
                maxWidth: '85vw',
                maxHeight: '75vh',
                transform: 'scale(' + scale + ')',
                transformOrigin: 'top left',
              }}
            />
          </div>
          {entries.length > 1 && (
            <>
              <button
                type="button"
                aria-label={english ? 'Previous image' : '上一张'}
                onClick={() => step(-1)}
              >
                ‹
              </button>
              <span aria-live="polite">
                {index + 1} / {entries.length}
              </span>
              <button
                type="button"
                aria-label={english ? 'Next image' : '下一张'}
                onClick={() => step(1)}
              >
                ›
              </button>
            </>
          )}
          <button
            type="button"
            aria-label={english ? 'Zoom out' : '缩小'}
            onClick={() => zoom(Math.max(1, scale - (config.scaleStep ?? 0.5)))}
          >
            −
          </button>
          <button
            type="button"
            aria-label={english ? 'Zoom in' : '放大'}
            onClick={() => zoom(Math.min(5, scale + (config.scaleStep ?? 0.5)))}
          >
            +
          </button>
        </Modal>
      )}
    </>
  );
}
export const Image = Object.assign(Picture, { PreviewGroup });

export interface DataNode {
  key: React.Key;
  title?: Node;
  children?: DataNode[];
  isLeaf?: boolean;
  disabled?: boolean;
  selectable?: boolean;
}
export type EventDataNode<T> = T & { expanded: boolean };
export interface TreeNodeAttribute {
  eventKey: React.Key;
  isLeaf: boolean;
  expanded: boolean;
}
export interface TreeProps extends Base {
  treeData?: DataNode[];
  expandedKeys?: React.Key[];
  showIcon?: boolean;
  blockNode?: boolean;
  showLine?: boolean | object;
  icon?: (node: TreeNodeAttribute) => Node;
  onExpand?: (keys: React.Key[]) => void;
  loadData?: (node: EventDataNode<DataNode>) => Promise<unknown>;
  onSelect?: (
    keys: React.Key[],
    info: { selected: boolean; node: DataNode },
  ) => void;
}
export function Tree({
  treeData = [],
  expandedKeys,
  onExpand,
  onSelect,
  showIcon,
  showLine,
  blockNode,
  icon,
  loadData,
  className,
  style,
}: TreeProps) {
  const { cls, token } = useBase('tree');
  const [keys, set] = useMergedState<React.Key[]>([], {
    value: expandedKeys,
    onChange: onExpand,
  });
  const [selected, select] = React.useState<React.Key>();
  const [pending, setPending] = React.useState(new Set<React.Key>());
  function branch(nodes: DataNode[], depth = 0): Node {
    return nodes.map((node) => {
      const { key, children = [], title, disabled } = node;
      const expanded = keys.includes(key),
        leaf = node.isLeaf ?? !children.length;
      const toggle = async () => {
        if (disabled || pending.has(key) || leaf) return;
        set(expanded ? keys.filter((k) => k !== key) : keys.concat(key));
        if (!expanded && !children.length && loadData) {
          setPending((prev) => new Set(prev).add(key));
          try {
            await loadData({ ...node, expanded: true });
          } catch {
            set((prev) => prev.filter((k) => k !== key));
          } finally {
            setPending((prev) => {
              const next = new Set(prev);
              next.delete(key);
              return next;
            });
          }
        }
      };
      function choose() {
        if (disabled || node.selectable === false) return;
        const next = key !== selected;
        select(next ? key : undefined);
        onSelect?.(next ? [key] : [], { node, selected: next });
      }
      return (
        <React.Fragment key={key}>
          <div
            className={classNames(
              cls + '-treenode',
              disabled && cls + '-treenode-disabled',
            )}
            role="treeitem"
            aria-level={depth + 1}
            aria-selected={selected === key}
            aria-expanded={leaf ? undefined : expanded}
            aria-disabled={disabled}
            tabIndex={disabled ? -1 : 0}
            style={{
              marginInlineStart: depth * 16,
              borderInlineStart:
                depth && showLine
                  ? '1px solid ' + token.colorBorderSecondary
                  : undefined,
              display: 'flex',
              alignItems: 'center',
              background: selected === key ? token.colorPrimaryBg : undefined,
            }}
            onKeyDown={(e) => {
              if (e.target !== e.currentTarget) return;
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                choose();
              }
              if (e.key === (expanded ? 'ArrowLeft' : 'ArrowRight'))
                void toggle();
            }}
          >
            {leaf ? (
              <span
                className={cls + '-switcher ' + cls + '-switcher-noop'}
                style={{ width: 22 }}
              />
            ) : (
              <button
                type="button"
                className={classNames(
                  cls + '-switcher',
                  cls + '-switcher_' + (expanded ? 'open' : 'close'),
                  'aui-option',
                )}
                style={{ width: 22, padding: 2 }}
                aria-label={expanded ? 'Collapse' : 'Expand'}
                disabled={disabled || pending.has(key)}
                onClick={toggle}
              >
                {pending.has(key) ? '…' : expanded ? '▾' : '▸'}
              </button>
            )}
            <span
              className={classNames(
                cls + '-node-content-wrapper',
                selected === key && cls + '-node-selected',
              )}
              style={{
                display: 'flex',
                minWidth: 0,
                flex: blockNode ? 1 : undefined,
                alignItems: 'center',
                cursor: disabled ? 'default' : 'pointer',
              }}
              onClick={choose}
            >
              {showIcon && icon?.({ eventKey: key, isLeaf: leaf, expanded })}
              <span className={cls + '-title'} style={{ flex: 1, minWidth: 0 }}>
                {title}
              </span>
            </span>
          </div>
          {expanded && branch(children, depth + 1)}
        </React.Fragment>
      );
    });
  }
  return (
    <div role="tree" className={classNames(cls, className)} style={style}>
      {branch(treeData)}
    </div>
  );
}
interface AnchorItem {
  key?: React.Key;
  href: string;
  title: Node;
  children?: AnchorItem[];
}
export interface AnchorProps extends Base {
  items?: AnchorItem[];
  offsetTop?: number;
  onClick?: (
    event: React.MouseEvent<HTMLAnchorElement>,
    item: AnchorItem,
  ) => void;
  affix?: boolean;
  targetOffset?: number;
  getContainer?: () => HTMLElement | Window;
}
export function Anchor({
  items,
  offsetTop,
  style,
  onClick,
  className,
}: AnchorProps) {
  const { cls } = useBase('anchor');
  function links(nodes: AnchorItem[]): Node {
    return nodes.map((item) => (
      <div
        key={item.key ?? item.href}
        className={cls + '-link'}
        style={{ paddingInlineStart: 10 }}
      >
        <a
          href={item.href}
          title={typeof item.title === 'string' ? item.title : undefined}
          className={cls + '-link-title'}
          onClick={(e) => onClick?.(e, item)}
        >
          {item.title}
        </a>
        {item.children && links(item.children)}
      </div>
    ));
  }
  return (
    <nav
      className={classNames(cls, cls + '-wrapper', className)}
      style={{ top: offsetTop, ...style }}
    >
      {links(items ?? [])}
    </nav>
  );
}
interface RowProps<T> extends Base {
  dataSource?: readonly T[];
  rowKey?: keyof T | ((row: T, index: number) => React.Key);
}
function getKey<T>(row: T, i: number, key: RowProps<T>['rowKey']) {
  return typeof key === 'function' ? key(row, i) : key ? String(row[key]) : i;
}
export function List<T>({
  dataSource = [],
  rowKey,
  loading,
  footer,
  renderItem,
  locale,
  style,
}: RowProps<T> & {
  loading?: boolean;
  split?: boolean;
  footer?: Node;
  locale?: { emptyText?: Node };
  renderItem: (row: T, i: number) => Node;
}) {
  const { cls } = useBase('list');
  return (
    <div className={cls} style={style}>
      {loading ? (
        <Spin />
      ) : dataSource.length ? (
        <ul
          className={cls + '-items'}
          style={{ listStyle: 'none', padding: 0 }}
        >
          {dataSource.map((row, i) => (
            <React.Fragment key={getKey(row, i, rowKey)}>
              {renderItem(row, i)}
            </React.Fragment>
          ))}
        </ul>
      ) : (
        locale?.emptyText
      )}
      {footer}
    </div>
  );
}
List.Item = ({
  actions,
  children,
  className,
  ...props
}: React.HTMLAttributes<HTMLLIElement> & { actions?: Node[] }) => {
  const { cls } = useBase('list-item');
  return (
    <li
      {...props}
      className={classNames(cls, className)}
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 8,
        minWidth: 0,
        ...props.style,
      }}
    >
      {children}
      {actions && (
        <div
          className={cls + '-action'}
          style={{
            display: 'flex',
            flexShrink: 0,
            alignItems: 'center',
            gap: 8,
          }}
        >
          {actions}
        </div>
      )}
    </li>
  );
};
interface Column<T> {
  key?: React.Key;
  dataIndex?: string | number;
  title?: Node;
  width?: number | string;
  render?(value: unknown, row: T, index: number): Node;
}
export function Table<T>({
  dataSource = [],
  columns = [],
  style,
  rowKey,
  scroll,
}: RowProps<T> & {
  columns?: Column<T>[];
  pagination?: boolean | object;
  scroll?: { x?: number | string; y?: number | string };
}) {
  const { cls, token } = useBase('table');
  const cell = {
    padding: 8,
    borderBottom: '1px solid ' + token.colorBorderSecondary,
  };
  return (
    <div
      className={cls}
      style={{ overflow: 'auto', maxHeight: scroll?.y, ...style }}
    >
      <table
        style={{
          borderCollapse: 'collapse',
          width: '100%',
          minWidth: scroll?.x,
        }}
      >
        <thead>
          <tr>
            {columns.map((c, i) => (
              <th
                key={c.key ?? i}
                style={{ ...cell, width: c.width, textAlign: 'start' }}
              >
                {c.title}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {dataSource.map((row, i) => (
            <tr key={getKey(row, i, rowKey)}>
              {columns.map((c, j) => {
                const value = row[(c.dataIndex ?? c.key) as keyof T];
                return (
                  <td key={c.key ?? j} style={cell}>
                    {c.render
                      ? c.render(value, row, i)
                      : React.isValidElement(value)
                        ? value
                        : String(value ?? '')}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
export interface DescriptionsItemType {
  key?: React.Key;
  label?: Node;
  children?: Node;
  span?: number;
}
function Description({ label, children }: DescriptionsItemType) {
  return (
    <div style={{ display: 'flex', gap: 10, padding: 8 }}>
      <dt>{label}</dt>
      <dd style={{ margin: 0 }}>{children}</dd>
    </div>
  );
}
export function Descriptions({
  column = 1,
  children,
  items,
  style,
  bordered,
}: Base & {
  column?: number | object;
  items?: DescriptionsItemType[];
  bordered?: boolean;
}) {
  const { cls } = useBase('descriptions');
  return (
    <dl
      className={cls}
      style={{
        display: 'grid',
        gridTemplateColumns:
          typeof column === 'number'
            ? 'repeat(' + column + ',minmax(0,1fr))'
            : 'repeat(auto-fit,minmax(min(100%,260px),1fr))',
        border: bordered ? '1px solid #8883' : undefined,
        ...style,
      }}
    >
      {items?.map(({ key, ...item }, i) => (
        <Description key={key ?? i} {...item} />
      )) ?? children}
    </dl>
  );
}
Descriptions.Item = Description;
export function Tabs({
  items = [],
  activeKey,
  onChange,
  style,
  tabBarGutter,
}: Base & {
  items?: { key: string; label?: Node; children?: Node; disabled?: boolean }[];
  activeKey?: string;
  onChange?: (key: string) => void;
  tabBarGutter?: number;
}) {
  const [key, set] = useMergedState(items[0]?.key, {
    value: activeKey,
    onChange,
  });
  const { cls } = useBase('tabs');
  return (
    <div className={cls} style={style}>
      <div
        className={cls + '-nav'}
        role="tablist"
        style={{
          display: 'flex',
          gap: tabBarGutter,
          overflowX: 'auto',
          whiteSpace: 'nowrap',
        }}
      >
        {items.map((o) => (
          <button
            type="button"
            role="tab"
            aria-selected={o.key === key}
            disabled={o.disabled}
            key={o.key}
            className={classNames(
              'aui-option',
              cls + '-tab',
              key === o.key && cls + '-tab-active',
            )}
            style={{ fontWeight: key === o.key ? 600 : 400 }}
            onClick={() => set(o.key)}
          >
            {o.label}
          </button>
        ))}
      </div>
      <div role="tabpanel">{items.find((o) => o.key === key)?.children}</div>
    </div>
  );
}
