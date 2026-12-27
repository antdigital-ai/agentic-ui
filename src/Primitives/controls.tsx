import classNames from 'clsx';
import React from 'react';
import { Base, Node, useBase } from './base';
import { useMergedState } from './state';
import useId from './useId';
export interface ButtonProps extends Omit<
  React.ButtonHTMLAttributes<HTMLButtonElement>,
  'type'
> {
  htmlType?: 'submit' | 'reset' | 'button';
  type?: string;
  variant?: string;
  shape?: string;
  size?: string;
  block?: boolean;
  danger?: boolean;
  loading?: boolean;
  icon?: Node;
  autoInsertSpace?: boolean;
}
export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      children,
      icon,
      loading,
      disabled,
      type,
      variant,
      htmlType = 'button',
      size,
      shape,
      block,
      danger,
      autoInsertSpace: _autoInsertSpace,
      className,
      style,
      color,
      ...props
    },
    ref,
  ) => {
    const { cls, componentSize, control } = useBase('btn');
    const kind =
      type ?? (variant === 'solid' ? 'primary' : variant) ?? 'default';
    return (
      <button
        {...props}
        ref={ref}
        type={htmlType}
        disabled={disabled || loading}
        aria-busy={loading}
        className={classNames(cls, cls + '-' + kind, control, className)}
        data-danger={danger || color === 'danger'}
        data-kind={kind}
        data-size={size ?? componentSize}
        data-shape={shape}
        style={{ width: block ? '100%' : undefined, ...style }}
      >
        {loading ? <span className="aui-spin" /> : icon}
        {typeof children === 'string' ? <span>{children}</span> : children}
      </button>
    );
  },
);
export type InputRef = HTMLInputElement;
interface InputProps extends Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  'size' | 'prefix'
> {
  size?: string;
  prefix?: Node;
  variant?: string;
  allowClear?: boolean;
  onClear?: () => void;
  onPressEnter?: React.KeyboardEventHandler<HTMLInputElement>;
}
const TextInput = React.forwardRef<InputRef, InputProps>(
  (
    {
      prefix,
      variant,
      allowClear,
      onClear,
      size,
      onPressEnter,
      onKeyDown,
      style,
      className,
      ...props
    },
    ref,
  ) => {
    const { cls, componentSize, control } = useBase('input');
    const affixed = !!prefix || !!allowClear;
    const element = React.useRef<HTMLInputElement>(null);
    React.useImperativeHandle(ref, () => element.current!);
    const input = (
      <input
        {...props}
        ref={element}
        data-size={size ?? componentSize}
        className={classNames(cls, !affixed && control, className)}
        style={{
          width: '100%',
          ...(affixed
            ? {
                minWidth: 0,
                flex: 1,
                border: 0,
                padding: 0,
                outline: 0,
                background: 'transparent',
                color: 'inherit',
                font: 'inherit',
              }
            : {}),
          ...(variant === 'borderless'
            ? { background: 'transparent', border: 0 }
            : {}),
          ...style,
        }}
        onKeyDown={(e) => {
          onKeyDown?.(e);
          if (e.key === 'Enter' && !e.nativeEvent.isComposing)
            onPressEnter?.(e);
        }}
      />
    );
    if (!prefix && !allowClear) return input;
    return (
      <span
        className={classNames(
          cls + '-affix-wrapper',
          cls + '-' + (variant ?? 'outlined'),
          control,
        )}
        data-size={size ?? componentSize}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 4,
          width: '100%',
          ...(variant === 'borderless'
            ? { background: 'transparent', border: 0 }
            : {}),
        }}
      >
        {prefix}
        {input}
        {allowClear && props.value !== '' && (
          <button
            className={cls + '-clear-icon aui-option'}
            style={{ padding: 0, lineHeight: 1 }}
            type="button"
            aria-label="Clear"
            disabled={props.disabled || props.readOnly}
            onClick={() => {
              const node = element.current!;
              Object.getOwnPropertyDescriptor(
                HTMLInputElement.prototype,
                'value',
              )?.set?.call(node, '');
              node.dispatchEvent(new Event('input', { bubbles: true }));
              onClear?.();
              node.focus();
            }}
          >
            ×
          </button>
        )}
      </span>
    );
  },
);
const TextArea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement> & {
    size?: string;
    autoSize?: boolean | { minRows?: number; maxRows?: number };
  }
>(({ autoSize, size, style, className, ...props }, ref) => {
  const { cls, control } = useBase('input');
  const input = React.useRef<HTMLTextAreaElement>(null);
  React.useImperativeHandle(ref, () => input.current!);
  const resize = () => {
    const el = input.current;
    if (!autoSize || !el) return;
    const { minRows = 1, maxRows = Infinity } =
      typeof autoSize === 'object' ? autoSize : {};
    const line = parseFloat(getComputedStyle(el).lineHeight) || 22;
    el.style.height = 'auto';
    el.style.height =
      Math.max(
        line * minRows + 12,
        Math.min(el.scrollHeight + 2, line * maxRows + 12),
      ) + 'px';
  };
  React.useEffect(resize, [props.value, autoSize]);
  return (
    <textarea
      {...props}
      data-size={size}
      className={classNames(cls, control, className)}
      ref={input}
      style={{ width: '100%', ...style }}
      onInput={(e) => {
        resize();
        props.onInput?.(e);
      }}
    />
  );
});
function Search({
  enterButton,
  onSearch,
  ...props
}: InputProps & { enterButton?: Node; onSearch?: (value: string) => void }) {
  const ref = React.useRef<InputRef>(null);
  const submit = () => onSearch?.(ref.current?.value ?? '');
  return (
    <span style={{ display: 'flex' }}>
      <TextInput {...props} ref={ref} onPressEnter={submit} />
      <Button onClick={submit}>
        {enterButton === true ? '⌕' : enterButton}
      </Button>
    </span>
  );
}
export const Input = Object.assign(TextInput, { TextArea, Search });
export function InputNumber({
  addonAfter,
  onChange,
  value,
  ...props
}: Omit<InputProps, 'onChange' | 'value'> & {
  addonAfter?: Node;
  value?: number | null;
  onChange?: (v: number | null) => void;
}) {
  return (
    <>
      <Input
        {...props}
        type="number"
        value={value ?? ''}
        onChange={(e) =>
          onChange?.(e.target.value === '' ? null : e.target.valueAsNumber)
        }
      />
      {addonAfter}
    </>
  );
}
export type CheckboxChangeEvent = React.ChangeEvent<HTMLInputElement>;
export function Checkbox({
  children,
  style,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement>) {
  const { cls } = useBase('checkbox');
  return (
    <label className={cls + '-wrapper'} style={style}>
      <span className={classNames(cls, props.checked && cls + '-checked')}>
        <input {...props} type="checkbox" className={cls + '-input'} />
        <span className={cls + '-inner'} />
      </span>
      {children}
    </label>
  );
}
type Value = string | number;
interface Option<T> {
  search?: string;
  value: T;
  label?: Node;
  icon?: Node;
  disabled?: boolean;
  className?: string;
  title?: string;
}
export interface SegmentedProps<T extends Value = Value> extends Base {
  options: (T | Option<T>)[];
  value?: T;
  defaultValue?: T;
  disabled?: boolean;
  onChange?: (value: T) => void;
  block?: boolean;
  'aria-label'?: string;
}
export function Segmented<T extends Value = Value>({
  options,
  value,
  defaultValue,
  onChange,
  disabled,
  block,
  className,
  style,
  size,
  ...props
}: SegmentedProps<T>) {
  const { cls, token } = useBase('segmented');
  const items = options.map((o) =>
    typeof o === 'object' ? o : ({ value: o } as Option<T>),
  );
  const [active, set] = useMergedState<T>(defaultValue ?? items[0]?.value, {
    value,
    onChange,
  });
  return (
    <div
      {...props}
      role="radiogroup"
      className={classNames(cls, className)}
      style={{
        display: block ? 'flex' : 'inline-flex',
        boxSizing: 'border-box',
        maxWidth: '100%',
        overflowX: 'auto',
        background: token.colorFillTertiary,
        fontSize: token.fontSize,
        padding: 2,
        borderRadius: 8,
        ...style,
      }}
    >
      <div
        className={cls + '-group'}
        style={{ display: 'flex', minWidth: '100%', width: 'max-content' }}
      >
        {items.map((o) => (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={o.value === active}
            disabled={disabled || o.disabled}
            title={o.title}
            className={classNames(
              cls + '-item',
              'aui-option',
              o.className,
              (disabled || o.disabled) && cls + '-item-disabled',
              active === o.value && cls + '-item-selected',
            )}
            style={{
              flex: block ? '1 0 auto' : 'none',
              whiteSpace: 'nowrap',
              textAlign: 'center',
              padding: size === 'small' ? '1px 6px' : '3px 8px',
              background:
                active === o.value ? token.colorBgContainer : undefined,
            }}
            onKeyDown={(e) => {
              if (
                !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(
                  e.key,
                )
              )
                return;
              e.preventDefault();
              const group = Array.from(
                e.currentTarget.parentElement!.querySelectorAll<HTMLButtonElement>(
                  'button:not(:disabled)',
                ),
              );
              const next =
                group[
                  (group.indexOf(e.currentTarget) +
                    group.length +
                    (['ArrowRight', 'ArrowDown'].includes(e.key) ? 1 : -1)) %
                    group.length
                ];
              next?.focus();
              next?.click();
            }}
            onClick={() => set(o.value)}
          >
            <span className={cls + '-item-label'}>
              {o.icon}
              {o.label ?? o.value}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
interface SelectProps<T extends Value> extends Base {
  value?: T;
  options?: Option<T>[];
  onChange?: (value: T, option: Option<T>) => void;
  placeholder?: string;
  disabled?: boolean;
  readOnly?: boolean;
  showSearch?: boolean;
  filterOption?: boolean | ((text: string, item?: Option<T>) => boolean);
  onClick?: React.MouseEventHandler<HTMLSelectElement>;
  'aria-label'?: string;
}
export function Select<T extends Value>({
  value,
  options,
  children,
  onChange,
  placeholder,
  disabled,
  readOnly,
  showSearch,
  filterOption,
  style,
  className,
  size,
  ...props
}: SelectProps<T>) {
  const { cls, control, token } = useBase('select');
  const id = useId();
  const [query, setQuery] = React.useState<string | null>(null);
  const [index, highlight] = React.useState(0);
  const [selected, setSelected] = useMergedState<T | undefined>(undefined, {
    value,
  });
  const choose = (item: Option<T>) => {
    if (item.disabled) return;
    setSelected(item.value);
    setQuery(null);
    onChange?.(item.value, item);
  };
  if (showSearch && options) {
    const label =
      options.find((o) => o.value === selected)?.label ?? placeholder;
    const list = options.filter(
      (o) =>
        !query ||
        filterOption === false ||
        (typeof filterOption === 'function'
          ? filterOption(query, o)
          : String(o.label ?? o.value)
              .toLowerCase()
              .includes(query.toLowerCase())),
    );
    const active = list[index]?.disabled ? -1 : index;
    const open = query !== null && !disabled && !readOnly;
    const start = () => {
      setQuery('');
      highlight(0);
    };
    return (
      <div
        style={{
          position: 'relative',
          minWidth: 0,
          maxWidth: '100%',
          ...style,
        }}
      >
        <input
          role="combobox"
          type="text"
          autoComplete="off"
          aria-autocomplete="list"
          aria-label={props['aria-label']}
          id={props.id}
          aria-expanded={open}
          aria-controls={open ? id : undefined}
          aria-activedescendant={
            open && list[active] ? id + '-' + active : undefined
          }
          value={query ?? String(label ?? '')}
          placeholder={String(label ?? '')}
          disabled={disabled}
          readOnly={readOnly}
          data-size={size}
          className={classNames(cls, control, className)}
          style={{
            width: '100%',
            paddingInlineEnd: 26,
            textOverflow: 'ellipsis',
          }}
          onFocus={() => {
            if (!readOnly) start();
          }}
          onClick={() => {
            if (!open && !readOnly) start();
          }}
          onBlur={() => setQuery(null)}
          onChange={(e) => {
            setQuery(e.target.value);
            highlight(0);
          }}
          onKeyDown={(e) => {
            if (e.nativeEvent.isComposing || readOnly) return;
            if (e.key === 'Escape' && open) {
              e.stopPropagation();
              setQuery(null);
            }
            if (e.key === 'Enter' && open) {
              e.preventDefault();
              if (list[active]) choose(list[active]);
            }
            if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && list.length) {
              e.preventDefault();
              if (!open) {
                start();
                return;
              }
              const step = e.key === 'ArrowDown' ? 1 : -1;
              for (let i = 1; i <= list.length; i++) {
                const next = (index + step * i + list.length) % list.length;
                if (!list[next].disabled) {
                  highlight(next);
                  document
                    .getElementById(id + '-' + next)
                    ?.scrollIntoView?.({ block: 'nearest' });
                  break;
                }
              }
            }
          }}
        />
        <span
          aria-hidden
          style={{
            position: 'absolute',
            insetInlineEnd: 12,
            top: '40%',
            width: 6,
            height: 6,
            border: 'solid currentColor',
            borderWidth: '0 1px 1px 0',
            transform: 'rotate(45deg)',
            pointerEvents: 'none',
          }}
        />
        {open && (
          <div
            role="listbox"
            id={id}
            style={{
              position: 'absolute',
              top: 'calc(100% + 4px)',
              insetInline: 0,
              maxHeight: 'min(36vh,240px)',
              overflowY: 'auto',
              zIndex: 1000,
              borderRadius: token.borderRadius,
              padding: 4,
              boxShadow: token.boxShadowSecondary,
              background: token.colorBgElevated,
              color: token.colorText,
            }}
          >
            {list.map((o, i) => (
              <button
                type="button"
                key={o.value}
                role="option"
                tabIndex={-1}
                disabled={o.disabled}
                aria-selected={selected === o.value}
                id={id + '-' + i}
                className="aui-option"
                style={{
                  display: 'block',
                  width: '100%',
                  background: i === active ? token.colorPrimaryBg : undefined,
                }}
                onMouseDown={(e) => e.preventDefault()}
                onMouseMove={() => highlight(i)}
                onClick={() => choose(o)}
              >
                {o.label ?? o.value}
              </button>
            ))}
            {!list.length && (
              <div role="status" style={{ padding: 8 }}>
                {placeholder ?? '—'}
              </div>
            )}
          </div>
        )}
      </div>
    );
  }
  return (
    <select
      {...props}
      data-size={size}
      disabled={disabled || readOnly}
      className={classNames(cls, control, className)}
      value={selected ?? (placeholder ? '' : undefined)}
      onChange={(e) => {
        const opt = options?.find(
          (o) => String(o.value) === e.target.value,
        ) ?? { value: e.target.value as T };
        choose(opt);
      }}
      style={style}
    >
      {placeholder && (
        <option disabled value="">
          {placeholder}
        </option>
      )}
      {options?.map((o) => (
        <option key={o.value} disabled={o.disabled} value={o.value}>
          {o.label ?? o.value}
        </option>
      )) ?? children}
    </select>
  );
}
Select.Option = 'option' as const;
export function AutoComplete({
  options = [],
  filterOption,
  onSelect,
  onChange,
  children,
  ...props
}: Omit<InputProps, 'onChange' | 'onSelect'> & {
  options?: Option<string>[];
  filterOption?: (text: string, item?: Option<string>) => boolean;
  onChange?: (v: string) => void;
  onSelect?: (v: string) => void;
}) {
  const id = useId();
  const [index, highlight] = React.useState(-1);
  const items = options.filter(
    (o) => !filterOption || filterOption(String(props.value ?? ''), o),
  );
  function select(item: Option<string>) {
    if (item.disabled) return;
    onChange?.(item.value);
    onSelect?.(item.value);
  }
  return (
    <>
      <Input
        {...(React.isValidElement<InputProps>(children) ? children.props : {})}
        {...props}
        role="combobox"
        aria-controls={id}
        aria-expanded={!!items.length}
        aria-autocomplete="list"
        aria-activedescendant={items[index] ? id + '-' + index : undefined}
        onChange={(e) => {
          highlight(-1);
          onChange?.(e.target.value);
        }}
        onKeyDown={(e) => {
          if (!e.nativeEvent.isComposing && items.length) {
            if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
              e.preventDefault();
              const next =
                e.key === 'ArrowUp'
                  ? index <= 0
                    ? items.length - 1
                    : index - 1
                  : (index + 1) % items.length;
              highlight(next);
              document
                .getElementById(id + '-' + next)
                ?.scrollIntoView?.({ block: 'nearest' });
            }
            if (e.key === 'Enter' && items[index]) {
              e.preventDefault();
              select(items[index]);
            }
          }
          props.onKeyDown?.(e);
        }}
      />
      <div id={id} role="listbox" style={{ maxHeight: 240, overflowY: 'auto' }}>
        {items.map((o, i) => (
          <button
            id={id + '-' + i}
            key={o.value}
            role="option"
            aria-selected={index === i}
            className="aui-option"
            disabled={o.disabled}
            tabIndex={-1}
            type="button"
            style={{
              width: '100%',
              display: 'block',
              background: index === i ? '#8882' : undefined,
            }}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => select(o)}
          >
            {o.label ?? o.value}
          </button>
        ))}
      </div>
    </>
  );
}
export function ColorPicker({
  value,
  style,
  onChange,
  presets,
}: Base & {
  value?: string | null;
  onChange?: (color: { toHexString: () => string }) => void;
  presets?: { label: string; colors: string[] }[];
}) {
  const id = useId();
  const hex = (color: string) =>
    color.startsWith('rgb')
      ? '#' +
        color
          .match(/\d+/g)
          ?.slice(0, 3)
          .map((n) => Number(n).toString(16).padStart(2, '0'))
          .join('')
      : color;
  return (
    <>
      <input
        type="color"
        list={id}
        style={style}
        value={hex(value || '#000000')}
        onChange={(e) => {
          const color = e.target.value;
          onChange?.({ toHexString: () => color });
        }}
      />
      <datalist id={id}>
        {presets?.flatMap((p) =>
          p.colors.map((c) => <option key={c} value={hex(c)} />),
        )}
      </datalist>
    </>
  );
}
export function Slider({
  onChange,
  marks,
  tooltip,
  ...props
}: Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange'> & {
  onChange?: (v: number) => void;
  marks?: Record<number, Node>;
  tooltip?: { formatter?: (value: number) => Node };
}) {
  const id = useId();
  return (
    <>
      <input
        {...props}
        title={
          tooltip?.formatter
            ? String(tooltip.formatter(Number(props.value)))
            : undefined
        }
        list={id}
        type="range"
        onChange={(e) => onChange?.(e.target.valueAsNumber)}
      />
      <datalist id={id}>
        {Object.entries(marks ?? {}).map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </datalist>
    </>
  );
}
export function Switch({
  checked,
  onChange,
  checkedChildren,
  unCheckedChildren,
  size,
  style,
  className,
  ...props
}: Base & {
  checked?: boolean;
  'aria-label'?: string;
  onChange?: (checked: boolean) => void;
  checkedChildren?: Node;
  unCheckedChildren?: Node;
}) {
  const { token, cls, componentSize, direction } = useBase('switch');
  const small = (size ?? componentSize) === 'small';
  const diameter = small ? 12 : 18;
  const [active, setActive] = useMergedState(false, {
    value: checked,
    onChange: (next) => onChange?.(next),
  });
  return (
    <button
      {...props}
      className={classNames(cls, className)}
      type="button"
      role="switch"
      dir={direction}
      aria-checked={active}
      onClick={() => setActive(!active)}
      style={{
        border: 0,
        borderRadius: diameter,
        position: 'relative',
        flexShrink: 0,
        boxSizing: 'border-box',
        minWidth: small ? 28 : 44,
        paddingBlock: 0,
        verticalAlign: 'middle',
        height: diameter + 4,
        paddingInlineStart: active ? 6 : diameter + 4,
        paddingInlineEnd: active ? diameter + 4 : 6,
        fontSize: token.fontSizeSM,
        lineHeight: 1,
        cursor: 'pointer',
        color: 'white',
        background: active ? token.colorPrimary : token.colorTextDisabled,
        ...style,
      }}
    >
      <span
        aria-hidden
        style={{
          position: 'absolute',
          insetInlineStart: active ? 'auto' : 2,
          insetInlineEnd: active ? 2 : 'auto',
          top: 2,
          width: diameter,
          height: diameter,
          borderRadius: '50%',
          background: token.colorWhite,
          boxShadow: token.boxShadowTertiary,
        }}
      />
      {active ? checkedChildren : unCheckedChildren}
    </button>
  );
}
const RadioContext = React.createContext<{
  name?: string;
  solid?: boolean;
  value?: Value;
  onChange?: React.ChangeEventHandler<HTMLInputElement>;
}>({});
function RadioGroup({
  children,
  value,
  onChange,
  buttonStyle,
  style,
  className,
}: Base & {
  value?: Value;
  buttonStyle?: string;
  onChange?: React.ChangeEventHandler<HTMLInputElement>;
}) {
  const name = useId();
  return (
    <RadioContext.Provider
      value={{ name, value, onChange, solid: buttonStyle === 'solid' }}
    >
      <div
        role="radiogroup"
        className={className}
        style={{
          display: 'inline-flex',
          flexWrap: 'wrap',
          gap: 4,
          minWidth: 0,
          ...style,
        }}
      >
        {children}
      </div>
    </RadioContext.Provider>
  );
}
function RadioButton({
  children,
  value,
  style,
  className,
}: Base & { value: Value }) {
  const radio = React.useContext(RadioContext);
  const { control, cls, token } = useBase('radio-button');
  const selected = radio.value === value;
  return (
    <label
      className={classNames(cls, control, className)}
      style={{
        position: 'relative',
        cursor: 'pointer',
        paddingInline: 10,
        borderColor: selected ? token.colorPrimary : undefined,
        background: selected
          ? radio.solid
            ? token.colorPrimary
            : token.colorPrimaryBg
          : undefined,
        color: selected
          ? radio.solid
            ? token.colorWhite
            : token.colorPrimary
          : undefined,
        ...style,
      }}
    >
      <input
        type="radio"
        name={radio.name}
        checked={selected}
        readOnly={!radio.onChange}
        value={value}
        onChange={radio.onChange}
        style={{
          position: 'absolute',
          opacity: 0,
          inset: 0,
          margin: 0,
          width: '100%',
          height: '100%',
          cursor: 'inherit',
        }}
      />
      {children}
    </label>
  );
}
export const Radio = { Group: RadioGroup, Button: RadioButton };
export function Upload({
  children,
  accept,
  beforeUpload,
  maxCount,
}: Base & {
  accept?: string;
  beforeUpload?: (file: File) => unknown;
  maxCount?: number;
  showUploadList?: boolean;
}) {
  const ref = React.useRef<HTMLInputElement>(null);
  return (
    <>
      <input
        ref={ref}
        type="file"
        hidden
        accept={accept}
        multiple={maxCount !== 1}
        onChange={(e) => {
          Array.from(e.target.files ?? [])
            .slice(0, maxCount)
            .forEach((file) => beforeUpload?.(file));
          e.target.value = '';
        }}
      />
      <span onClick={() => ref.current?.click()}>{children}</span>
    </>
  );
}
