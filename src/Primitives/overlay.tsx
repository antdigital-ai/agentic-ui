import classNames from 'clsx';
import React from 'react';
import { createPortal } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { Base, Node, useBase } from './base';
import { useConfig } from './config';
import { Button, ButtonProps } from './controls';
import { useMergedState } from './state';
import useId from './useId';
type Content = Node | (() => Node);
function resolve(value: Content) {
  return typeof value === 'function' ? value() : value;
}
export interface TooltipProps extends Base {
  title?: Content;
  placement?: string;
  trigger?: string | string[];
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  arrow?: boolean | object;
  mouseEnterDelay?: number;
  mouseLeaveDelay?: number;
  getPopupContainer?: (target: HTMLElement) => HTMLElement;
  overlayClassName?: string;
  overlayStyle?: React.CSSProperties;
  styles?: Record<string, React.CSSProperties>;
  classNames?: Record<string, string>;
  align?: { offset?: number[]; points?: string[] };
  forceRender?: boolean;
  destroyOnHidden?: boolean;
  destroyTooltipOnHide?: boolean;
  disabled?: boolean;
  autoFocus?: boolean;
  color?: string;
}
interface PopupProps extends TooltipProps {
  kind?: string;
  content?: Content;
  onDismiss?: () => void;
}
function Popup({
  kind = 'popover',
  title,
  children,
  trigger = 'hover',
  placement = 'top',
  content,
  open,
  defaultOpen = false,
  onOpenChange,
  disabled,
  mouseEnterDelay = 0.1,
  mouseLeaveDelay = 0.1,
  styles,
  style,
  className,
  overlayStyle,
  overlayClassName,
  classNames: classes,
  getPopupContainer,
  align,
  forceRender,
  destroyOnHidden,
  autoFocus,
  color,
}: PopupProps) {
  const config = useBase(kind);
  const { token, cls } = config;
  const [shown, set] = useMergedState(defaultOpen, {
    value: open,
    onChange: onOpenChange,
  });
  const triggerEl = React.useRef<HTMLElement | null>(null);
  const child =
    React.isValidElement<
      React.HTMLAttributes<HTMLElement> & { ref?: React.Ref<HTMLElement> }
    >(children) && typeof children.type === 'string'
      ? children
      : null;
  const childRef =
    Number.parseInt(React.version, 10) >= 19
      ? child?.props.ref
      : (child as { ref?: React.Ref<HTMLElement> } | null)?.ref;
  const attach = React.useCallback(
    (node: HTMLElement | null) => {
      triggerEl.current = node;
      if (typeof childRef === 'function') childRef(node);
      else if (childRef)
        (childRef as React.MutableRefObject<HTMLElement | null>).current = node;
    },
    [childRef],
  );
  const panel = React.useRef<HTMLDivElement>(null);
  const timer = React.useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );
  const id = useId();
  const tooltip = kind === 'tooltip';
  const enabled = !disabled && (!!title || !!content);
  const active = shown && enabled;
  function schedule(next: boolean, delay = 0) {
    clearTimeout(timer.current);
    if (delay) timer.current = setTimeout(() => set(next), delay * 1000);
    else set(next);
  }
  React.useEffect(() => () => clearTimeout(timer.current), []);
  React.useEffect(() => {
    if (!active) return;
    function outside(e: Event) {
      if (
        !panel.current?.contains(e.target as NodeTarget) &&
        !triggerEl.current?.contains(e.target as NodeTarget)
      )
        schedule(false);
    }
    function escape(e: KeyboardEvent) {
      if (e.key === 'Escape') schedule(false);
    }
    document.addEventListener('pointerdown', outside, true);
    document.addEventListener('mousedown', outside, true);
    document.addEventListener('keydown', escape);
    if (autoFocus)
      panel.current
        ?.querySelector<HTMLElement>('input,button,[tabindex]')
        ?.focus();
    return () => {
      document.removeEventListener('pointerdown', outside, true);
      document.removeEventListener('mousedown', outside, true);
      document.removeEventListener('keydown', escape);
    };
  }, [active, autoFocus]);
  React.useLayoutEffect(() => {
    const el = panel.current,
      anchor = triggerEl.current;
    if (!active || !el || !anchor) return;
    const position = () => {
      const box = (
        child ? anchor : (anchor.firstElementChild ?? anchor)
      ).getBoundingClientRect();
      const { width: w, height: h } = el.getBoundingClientRect();
      let x = box.left + (box.width - w) / 2,
        y = box.top + (box.height - h) / 2;
      if (align?.points) {
        x = align.points[0] === 'tr' ? box.right - w : box.left;
        y = box.bottom;
      } else if (placement.startsWith('left')) x = box.left - w - 6;
      else if (placement.startsWith('right')) x = box.right + 6;
      else {
        const above = placement.startsWith('top');
        y = (
          above
            ? box.top >= h + 6
            : box.bottom + h + 6 > innerHeight && box.top >= h + 6
        )
          ? box.top - h - 6
          : box.bottom + 6;
        if (placement.endsWith('Left')) x = box.left;
        if (placement.endsWith('Right')) x = box.right - w;
      }
      el.style.left =
        Math.max(
          4,
          Math.min(x + (align?.offset?.[0] ?? 0), window.innerWidth - w - 4),
        ) + 'px';
      el.style.top =
        Math.max(
          4,
          Math.min(y + (align?.offset?.[1] ?? 0), window.innerHeight - h - 4),
        ) + 'px';
    };
    position();
    let frame: number | undefined;
    const schedulePosition = () => {
      if (frame !== undefined) return;
      frame = requestAnimationFrame(() => {
        frame = undefined;
        position();
      });
    };
    window.addEventListener('resize', schedulePosition);
    window.addEventListener('scroll', schedulePosition, true);
    return () => {
      if (frame !== undefined) cancelAnimationFrame(frame);
      window.removeEventListener('resize', schedulePosition);
      window.removeEventListener('scroll', schedulePosition, true);
    };
  }, [active, placement, align, content, title]);
  const has = (event: string) => enabled && trigger.includes(event);
  const container = getPopupContainer ?? config.getPopupContainer;
  const host =
    typeof document === 'undefined'
      ? null
      : (triggerEl.current &&
          container?.(
            child
              ? triggerEl.current
              : (triggerEl.current.firstElementChild as HTMLElement) ||
                  triggerEl.current,
          )) ||
        document.body;
  const original = child?.props;
  const events: React.HTMLAttributes<HTMLElement> = {
    'aria-describedby': active && tooltip ? id : original?.['aria-describedby'],
    onMouseEnter: (e) => {
      original?.onMouseEnter?.(e);
      if (has('hover')) schedule(true, mouseEnterDelay);
    },
    onMouseLeave: (e) => {
      original?.onMouseLeave?.(e);
      if (has('hover')) schedule(false, mouseLeaveDelay);
    },
    onFocus: (e) => {
      original?.onFocus?.(e);
      if (has('focus') || (tooltip && has('hover'))) schedule(true);
    },
    onBlur: (e) => {
      original?.onBlur?.(e);
      if (has('focus') || tooltip) schedule(false, mouseLeaveDelay);
    },
    onContextMenu: (e) => {
      original?.onContextMenu?.(e);
      if (has('contextMenu')) {
        e.preventDefault();
        schedule(true);
      }
    },
    onClickCapture: (e) => {
      original?.onClickCapture?.(e);
      if (has('click')) schedule(!shown);
    },
  };
  return (
    <>
      {child ? (
        React.cloneElement(child, {
          ...events,
          ref: attach,
          className:
            classNames(
              original?.className,
              kind === 'dropdown' && cls + '-trigger',
              className,
              active && cls + '-open',
            ) || undefined,
          style: style ? { ...original?.style, ...style } : original?.style,
        })
      ) : (
        <span
          {...events}
          ref={attach}
          style={{ display: 'contents', ...style }}
          className={
            classNames(
              className,
              kind === 'dropdown' && cls + '-trigger',
              active && cls + '-open',
            ) || undefined
          }
        >
          {children}
        </span>
      )}
      {host &&
        (active || (forceRender && !destroyOnHidden)) &&
        createPortal(
          <div
            ref={panel}
            id={id}
            hidden={!active}
            role={tooltip ? 'tooltip' : undefined}
            className={classNames(
              cls,
              cls + '-placement-' + placement,
              overlayClassName,
              classes?.root,
            )}
            onMouseEnter={() => clearTimeout(timer.current)}
            onMouseLeave={() =>
              has('hover') && schedule(false, mouseLeaveDelay)
            }
            style={{
              position: 'fixed',
              zIndex: 1100,
              maxWidth: 'min(92vw, 640px)',
              boxSizing: 'border-box',
              overflowWrap: 'anywhere',
              maxHeight: '90vh',
              overflow: 'auto',
              background:
                color ?? (tooltip ? '#252930' : token.colorBgElevated),
              color: tooltip ? 'white' : token.colorText,
              boxShadow: token.boxShadowSecondary,
              borderRadius: token.borderRadiusLG,
              fontSize: token.fontSize,
              ...overlayStyle,
              ...styles?.root,
            }}
          >
            <div
              className={classNames(
                cls + '-inner',
                classes?.body,
                classes?.container,
              )}
              style={{
                padding: tooltip ? '5px 9px' : kind === 'dropdown' ? 4 : 12,
                ...styles?.body,
                ...styles?.container,
              }}
            >
              {title != null && (
                <div className={cls + '-title'} style={styles?.title}>
                  {resolve(title)}
                </div>
              )}
              {content != null && (
                <div className={cls + '-inner-content'} style={styles?.content}>
                  {resolve(content)}
                </div>
              )}
            </div>
          </div>,
          host,
        )}
    </>
  );
}
type NodeTarget = globalThis.Node;
export function Tooltip(props: TooltipProps) {
  return <Popup {...props} kind="tooltip" />;
}
export function Popover(props: PopupProps) {
  return <Popup {...props} />;
}
export function Popconfirm({
  onConfirm,
  onCancel,
  open,
  onOpenChange,
  ...props
}: TooltipProps & {
  onConfirm?: (e: React.MouseEvent) => unknown;
  onCancel?: (e: React.MouseEvent) => void;
}) {
  const [visible, set] = useMergedState(false, {
    value: open,
    onChange: onOpenChange,
  });
  const en = useConfig().locale?.locale.startsWith('en') ?? true;
  const [loading, busy] = React.useState(false);
  return (
    <Popup
      {...props}
      trigger="click"
      open={visible}
      onOpenChange={set}
      content={
        <div style={{ marginTop: 8, display: 'flex', gap: 6 }}>
          <Button
            onClick={(e) => {
              onCancel?.(e);
              set(false);
            }}
          >
            {en ? 'Cancel' : '取消'}
          </Button>
          <Button
            type="primary"
            loading={loading}
            onClick={async (e) => {
              busy(true);
              try {
                await onConfirm?.(e);
                set(false);
              } finally {
                busy(false);
              }
            }}
          >
            {en ? 'OK' : '确定'}
          </Button>
        </div>
      }
    />
  );
}
export interface MenuClick {
  key: string;
  domEvent: React.MouseEvent;
  keyPath: string[];
}
export interface ItemType {
  key?: React.Key;
  type?: string;
  label?: Node;
  title?: Node;
  icon?: Node;
  danger?: boolean;
  disabled?: boolean;
  children?: (ItemType | null)[];
  onClick?: (event: MenuClick) => void;
  className?: string;
  style?: React.CSSProperties;
}
export interface MenuProps extends Base {
  items?: (ItemType | null)[];
  onClick?: (event: MenuClick) => void;
  onKeyDown?: React.KeyboardEventHandler<HTMLDivElement>;
  selectedKeys?: string[];
  selectable?: boolean;
  _internalDisableMenuItemTitleTooltip?: boolean;
}
export function Menu({
  items,
  onClick,
  selectedKeys,
  onKeyDown,
  style,
  className,
}: MenuProps) {
  const { cls: base, token } = useBase('menu');
  const cls = className ?? base;
  return (
    <div
      role="menu"
      className={classNames(cls, className)}
      style={{ minWidth: 100, ...style }}
      onKeyDown={(e) => {
        if (['ArrowUp', 'ArrowDown'].includes(e.key)) {
          const all = Array.from(
            e.currentTarget.querySelectorAll<HTMLButtonElement>(
              'button:enabled',
            ),
          );
          const next =
            all[
              (all.indexOf(document.activeElement as HTMLButtonElement) +
                (e.key === 'ArrowUp' ? -1 : 1) +
                all.length) %
                all.length
            ];
          next?.focus();
          e.preventDefault();
        }
        onKeyDown?.(e);
      }}
    >
      {items?.map((item, i) => {
        if (!item) return null;
        const key = String(item.key ?? i);
        if (item.type === 'divider') return <hr key={key} />;
        if (item.children)
          return (
            <details key={key} open={item.type === 'group'}>
              <summary>
                {item.icon}
                {item.label}
              </summary>
              <Menu items={item.children} onClick={onClick} />
            </details>
          );
        return (
          <button
            key={key}
            role="menuitem"
            type="button"
            disabled={item.disabled}
            className={classNames(
              cls + '-item',
              'aui-option',
              item.className,
              selectedKeys?.includes(key) && cls + '-item-selected',
            )}
            style={{
              display: 'flex',
              gap: 6,
              alignItems: 'center',
              width: '100%',
              color: item.danger ? token.colorError : undefined,
              ...item.style,
            }}
            onClick={(domEvent) => {
              const e = { key, domEvent, keyPath: [key] };
              item.onClick?.(e);
              onClick?.(e);
            }}
          >
            {item.icon}
            {item.label ?? item.title}
          </button>
        );
      })}
    </div>
  );
}
export interface DropdownProps extends TooltipProps {
  menu?: MenuProps;
  popupRender?: (node: React.ReactNode) => Node;
}
export function Dropdown({
  menu,
  popupRender,
  open,
  defaultOpen,
  onOpenChange,
  ...props
}: DropdownProps) {
  const [visible, set] = useMergedState(defaultOpen ?? false, {
    value: open,
    onChange: onOpenChange,
  });
  const node = (
    <Menu
      className={useConfig().getPrefixCls('dropdown-menu')}
      {...menu}
      onClick={(event) => {
        menu?.onClick?.(event);
        set(false);
      }}
    />
  );
  return (
    <Popup
      placement="bottomLeft"
      {...props}
      kind="dropdown"
      open={visible}
      onOpenChange={set}
      content={() => (popupRender ? popupRender(node) : node)}
    />
  );
}
export interface ModalProps extends Base {
  icon?: Node;
  title?: Node;
  content?: Node;
  open?: boolean;
  width?: number | string;
  footer?: Node;
  closable?: boolean;
  centered?: boolean;
  destroyOnClose?: boolean;
  destroyOnHidden?: boolean;
  confirmLoading?: boolean;
  okButtonProps?: ButtonProps;
  okText?: Node;
  cancelText?: Node;
  onOk?: (event: React.MouseEvent<HTMLButtonElement>) => unknown;
  onCancel?: (event: React.MouseEvent | KeyboardEvent) => void;
  afterClose?: () => void;
  afterOpenChange?: (open: boolean) => void;
  styles?: Record<string, React.CSSProperties>;
  drawer?: boolean;
}
function Dialog({
  open,
  title,
  children,
  width,
  footer,
  style,
  styles,
  onOk,
  onCancel,
  afterClose,
  afterOpenChange,
  closable = true,
  drawer,
  okButtonProps,
  confirmLoading,
  okText,
  cancelText,
  size,
}: ModalProps) {
  const { cls, token, locale } = useBase(drawer ? 'drawer' : 'modal');
  const ref = React.useRef<HTMLDivElement>(null);
  const en = locale?.locale.startsWith('en') ?? true;
  const latest = React.useRef({ onCancel, afterClose, afterOpenChange });
  latest.current = { onCancel, afterClose, afterOpenChange };
  const id = useId();
  const wasOpen = React.useRef(false);
  React.useEffect(() => {
    if (!open) {
      if (wasOpen.current) {
        latest.current.afterClose?.();
        latest.current.afterOpenChange?.(false);
      }
      wasOpen.current = false;
      return;
    }
    wasOpen.current = true;
    latest.current.afterOpenChange?.(true);
    const previous = document.activeElement as HTMLElement;
    const dialog = ref.current;
    if (!dialog?.contains(previous)) dialog?.focus();
    function keyboard(e: KeyboardEvent) {
      if (e.key === 'Escape' && dialog?.contains(document.activeElement))
        latest.current.onCancel?.(e);
      if (e.key !== 'Tab' || !dialog) return;
      const all = dialog.querySelectorAll<HTMLElement>(
        'button:enabled,a[href],input:enabled,textarea:enabled,select:enabled,[tabindex="0"]',
      );
      const first = all[0],
        last = all[all.length - 1];
      if (!first) {
        e.preventDefault();
        return;
      }
      if (
        e.shiftKey &&
        (document.activeElement === first || document.activeElement === dialog)
      ) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
    document.addEventListener('keydown', keyboard);
    return () => {
      document.removeEventListener('keydown', keyboard);
      previous?.focus?.();
    };
  }, [open]);
  if (!open || typeof document === 'undefined') return null;
  return createPortal(
    <div
      className={cls + '-wrap'}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1050,
        display: 'flex',
        justifyContent: drawer ? 'flex-end' : 'center',
        alignItems: drawer ? 'stretch' : 'center',
        background: token.colorBgMask,
      }}
      onClick={(e) => {
        e.stopPropagation();
        if (e.target === e.currentTarget) onCancel?.(e);
      }}
    >
      <div
        ref={ref}
        className={classNames(cls, cls + '-container')}
        role="dialog"
        tabIndex={-1}
        aria-modal="true"
        aria-labelledby={title ? id : undefined}
        style={{
          width: width ?? (drawer ? (size ?? 400) : 520),
          maxWidth: '96vw',
          maxHeight: drawer ? '100vh' : '92vh',
          overflow: 'auto',
          outline: 0,
          background: token.colorBgElevated,
          color: token.colorText,
          borderRadius: drawer ? 0 : 12,
          padding: 20,
          boxShadow: token.boxShadow,
          ...style,
          ...styles?.container,
          ...styles?.content,
        }}
      >
        {closable && (
          <button
            className={cls + '-close aui-option'}
            style={{ float: 'right' }}
            type="button"
            onClick={onCancel}
            aria-label={en ? 'Close' : '关闭'}
          >
            ×
          </button>
        )}
        {title && (
          <div
            id={id}
            className={cls + '-title'}
            style={{ fontWeight: 600, marginBottom: 16, ...styles?.header }}
          >
            {title}
          </div>
        )}
        <div className={cls + '-body'} style={styles?.body}>
          {children}
        </div>
        {footer !== null && (
          <div
            className={cls + '-footer'}
            style={{
              display: 'flex',
              justifyContent: 'flex-end',
              gap: 8,
              marginTop: 18,
              ...styles?.footer,
            }}
          >
            {footer ?? (
              <>
                <Button onClick={onCancel}>
                  {cancelText ?? (en ? 'Cancel' : '取消')}
                </Button>
                <Button
                  type="primary"
                  onClick={onOk}
                  loading={confirmLoading}
                  {...okButtonProps}
                >
                  {okText ?? (en ? 'OK' : '确定')}
                </Button>
              </>
            )}
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
function confirm(props: ModalProps) {
  const host = document.createElement('div');
  document.body.appendChild(host);
  const root = createRoot(host);
  const destroy = () => {
    root.unmount();
    host.remove();
  };
  function Confirmation() {
    const [busy, set] = React.useState(false);
    return (
      <Dialog
        {...props}
        open
        confirmLoading={busy}
        onOk={async (e) => {
          set(true);
          try {
            await props.onOk?.(e);
            destroy();
          } catch {
            set(false);
          }
        }}
        onCancel={(e) => {
          props.onCancel?.(e);
          destroy();
        }}
      >
        {props.icon}
        {props.content}
      </Dialog>
    );
  }
  root.render(<Confirmation />);
  return { destroy };
}
export const Modal = Object.assign(Dialog, { confirm });
export type HookAPI = Record<
  'info' | 'success' | 'error' | 'warning' | 'confirm',
  typeof confirm
>;
export function Drawer({
  onClose,
  ...props
}: ModalProps & { onClose?: () => void }) {
  return <Dialog {...props} drawer footer={null} onCancel={onClose} />;
}
function notify(content: Node, duration = 3) {
  if (typeof document === 'undefined') return;
  const host = document.createElement('div');
  host.setAttribute('role', 'status');
  host.style.cssText =
    'position:fixed;top:24px;left:50%;transform:translateX(-50%);width:max-content;max-width:calc(100vw - 32px);box-sizing:border-box;overflow-wrap:anywhere;background:#242730;color:white;z-index:2100;padding:8px 16px;border-radius:10px';
  document.body.appendChild(host);
  const root = createRoot(host);
  root.render(<>{content}</>);
  const hide = () => {
    root.unmount();
    host.remove();
  };
  if (duration) setTimeout(hide, duration * 1000);
  return hide;
}
export const message = {
  success: notify,
  error: notify,
  warning: notify,
  info: notify,
  loading: notify,
};
