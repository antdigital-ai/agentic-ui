import classNames from 'clsx';
import copy from 'copy-to-clipboard';
import React from 'react';
import { Base, Node, gap, useBase } from './base';
import { useConfig } from './config';
import { Button } from './controls';
interface FlexProps extends React.HTMLAttributes<HTMLDivElement> {
  vertical?: boolean;
  align?: string;
  justify?: string;
  gap?: string | number;
  wrap?: boolean | 'wrap' | 'nowrap' | 'wrap-reverse';
}
export const Flex = React.forwardRef<HTMLDivElement, FlexProps>(
  (
    { vertical, align, justify, gap: g, wrap, style, className, ...props },
    ref,
  ) => {
    const { getPrefixCls } = useConfig();
    return (
      <div
        {...props}
        ref={ref}
        className={classNames(getPrefixCls('flex'), className)}
        style={{
          display: 'flex',
          flexDirection: vertical ? 'column' : 'row',
          alignItems: align,
          justifyContent: justify,
          gap: g === undefined ? undefined : gap(g),
          flexWrap: typeof wrap === 'string' ? wrap : wrap ? 'wrap' : undefined,
          ...style,
        }}
      />
    );
  },
);
export function Space({
  direction,
  size,
  align = direction === 'vertical' ? 'stretch' : 'center',
  ...props
}: Omit<FlexProps, 'gap'> & {
  direction?: string;
  size?: number | string | [number, number];
}) {
  const { getPrefixCls, token } = useConfig();
  return (
    <Flex
      {...props}
      className={classNames(getPrefixCls('space'), props.className)}
      vertical={direction === 'vertical'}
      align={align}
      style={{
        display: 'inline-flex',
        fontSize: token.fontSize,
        minWidth: 0,
        maxWidth: '100%',
        gap: Array.isArray(size) ? size[1] + 'px ' + size[0] + 'px' : gap(size),
        ...props.style,
      }}
    />
  );
}
export function Divider({
  type,
  style,
  className,
  children,
}: Base & { type?: string }) {
  const { cls, token } = useBase('divider');
  return (
    <div
      role="separator"
      className={classNames(cls, className)}
      style={{
        display: 'flex',
        alignItems: 'center',
        ...(type === 'vertical'
          ? {
              height: '1em',
              marginInline: 8,
              borderInlineStart: '1px solid ' + token.colorSplit,
            }
          : { marginBlock: 16, borderTop: '1px solid ' + token.colorSplit }),
        ...style,
      }}
    >
      {children}
    </div>
  );
}
interface TextProps extends Base {
  type?: string;
  copyable?: boolean | { text?: string };
  strong?: boolean;
  code?: boolean;
  ellipsis?: boolean | { tooltip?: Node; rows?: number };
  level?: number;
}
function Text({
  type,
  strong,
  code,
  ellipsis,
  level,
  copyable,
  style,
  className,
  children,
  ...props
}: TextProps): React.ReactElement {
  const { cls, token } = useBase('typography');
  const rows = typeof ellipsis === 'object' ? ellipsis.rows : undefined;
  const tooltip = typeof ellipsis === 'object' ? ellipsis.tooltip : undefined;
  const Tag = level ? 'h' + level : code ? 'code' : strong ? 'strong' : 'span';
  const color =
    type === 'secondary'
      ? token.colorTextSecondary
      : type === 'danger'
        ? token.colorError
        : type === 'success'
          ? token.colorSuccess
          : undefined;
  return React.createElement(
    Tag,
    {
      ...props,
      title: typeof tooltip === 'string' ? tooltip : undefined,
      className: classNames(cls, className),
      style: {
        color: color ?? token.colorText,
        fontSize: level ? [0, 38, 30, 24, 20, 16][level] : token.fontSize,
        lineHeight: level ? 1.4 : token.lineHeight,
        fontWeight: strong || level ? 600 : undefined,
        ...(code
          ? {
              padding: '0.1em 0.35em',
              borderRadius: token.borderRadiusSM,
              background: token.colorFillTertiary,
              fontFamily: token.fontFamilyCode,
              fontSize: '0.9em',
            }
          : {}),
        ...(ellipsis
          ? {
              ...(rows && rows > 1
                ? {
                    display: '-webkit-box',
                    WebkitLineClamp: rows,
                    WebkitBoxOrient: 'vertical',
                    whiteSpace: 'normal',
                    overflowWrap: 'anywhere',
                  }
                : { display: 'block', whiteSpace: 'nowrap' }),
              textOverflow: 'ellipsis',
              overflow: 'hidden',
            }
          : {}),
        ...style,
      },
    },
    children,
    copyable && (
      <button
        type="button"
        aria-label="Copy"
        className="aui-option"
        onClick={() =>
          copy(
            (typeof copyable === 'object' && copyable.text) || String(children),
          )
        }
      >
        ⧉
      </button>
    ),
  );
}
export const Typography = Object.assign(
  ({ children, style }: Base) => <article style={style}>{children}</article>,
  {
    Text,
    Title: ({ level = 1, ...props }: TextProps) => (
      <Text {...props} level={level} />
    ),
    Paragraph: ({ style, ...props }: TextProps) => (
      <Text
        {...props}
        style={{ display: 'block', marginBlockEnd: 12, ...style }}
      />
    ),
  },
);
export interface AvatarProps extends Omit<
  React.HTMLAttributes<HTMLSpanElement>,
  'children'
> {
  children?: Node;
  size?: number | string;
  src?: Node;
  icon?: Node;
  shape?: string;
  alt?: string;
  prefixCls?: string;
  gap?: number;
  srcSet?: string;
  crossOrigin?: React.ImgHTMLAttributes<HTMLImageElement>['crossOrigin'];
  rootClassName?: string;
}
export function Avatar({
  children,
  src,
  icon,
  alt,
  size = 32,
  shape,
  style,
  className,
  gap,
  prefixCls,
  rootClassName,
  crossOrigin,
  srcSet,
  ...props
}: AvatarProps) {
  const { cls, token } = useBase('avatar');
  const width =
    typeof size === 'number'
      ? size
      : size === 'large'
        ? 40
        : size === 'small'
          ? 24
          : 32;
  const [broken, setBroken] = React.useState('');
  return (
    <span
      {...props}
      className={classNames(
        prefixCls ?? cls,
        rootClassName,
        className,
        src && cls + '-image',
      )}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        background: token.colorFillSecondary,
        width,
        height: width,
        overflow: 'hidden',
        borderRadius: shape === 'square' ? 6 : '50%',
        ...style,
      }}
    >
      {src && src !== broken ? (
        typeof src === 'string' ? (
          <img
            width="100%"
            height="100%"
            style={{ objectFit: 'cover' }}
            src={src}
            alt={alt}
            srcSet={srcSet}
            crossOrigin={crossOrigin}
            onError={() => setBroken(src)}
          />
        ) : (
          src
        )
      ) : (
        (icon ?? (
          <span className={cls + '-string'} style={{ paddingInline: gap }}>
            {children}
          </span>
        ))
      )}
    </span>
  );
}
export function Card({
  title,
  extra,
  style,
  children,
  styles,
  variant,
  size,
  hoverable,
  className,
  onClick,
}: Base & {
  title?: Node;
  extra?: Node;
  styles?: Record<string, React.CSSProperties>;
  variant?: string;
  hoverable?: boolean;
  onClick?: React.MouseEventHandler<HTMLDivElement>;
}) {
  const { cls, token } = useBase('card');
  return (
    <div
      className={classNames(cls, className)}
      onClick={onClick}
      style={{
        minWidth: 0,
        boxSizing: 'border-box',
        cursor: hoverable ? 'pointer' : undefined,
        background: token.colorBgContainer,
        color: token.colorText,
        border:
          variant === 'borderless'
            ? undefined
            : '1px solid ' + token.colorBorderSecondary,
        borderRadius: token.borderRadiusLG,
        ...style,
      }}
    >
      {(title || extra) && (
        <Flex
          justify="space-between"
          align="center"
          wrap
          gap={8}
          style={{
            overflowWrap: 'anywhere',
            padding: size === 'small' ? '10px 12px' : '14px 24px',
            borderBottom: '1px solid ' + token.colorBorderSecondary,
            ...styles?.header,
          }}
        >
          <strong className={cls + '-head-title'}>{title}</strong>
          {extra}
        </Flex>
      )}
      <div
        className={cls + '-body'}
        style={{ padding: size === 'small' ? 12 : 24, ...styles?.body }}
      >
        {children}
      </div>
    </div>
  );
}
export function Tag({
  icon,
  children,
  color,
  style,
}: Base & { icon?: Node; color?: string }) {
  const { cls, token } = useBase('tag');
  return (
    <span
      className={cls}
      style={{
        padding: '2px 7px',
        fontSize: 12,
        borderRadius: 5,
        background: token.colorFillTertiary,
        color:
          color === 'success'
            ? token.colorSuccess
            : color === 'error'
              ? token.colorError
              : color,
        ...style,
      }}
    >
      {icon}
      {children}
    </span>
  );
}
Tag.CheckableTag = ({
  checked,
  onChange,
  children,
}: Base & { checked: boolean; onChange?: (value: boolean) => void }) => (
  <Button
    type={checked ? 'primary' : 'text'}
    aria-pressed={checked}
    onClick={() => onChange?.(!checked)}
  >
    {children}
  </Button>
);
export function Badge({
  children,
  status,
  color,
  count,
  text,
  offset,
}: Base & {
  color?: string;
  count?: Node;
  status?: string;
  text?: Node;
  dot?: boolean;
  offset?: number[];
}) {
  return (
    <span style={{ position: 'relative' }}>
      {children}
      <sup
        style={{
          position: children ? 'absolute' : undefined,
          right: offset?.[0],
          top: offset?.[1],
          background: color ?? (status === 'success' ? 'green' : '#e54b55'),
          color: 'white',
          display: 'inline-block',
          borderRadius: 14,
          minWidth: 7,
          minHeight: 7,
        }}
      >
        {count}
      </sup>
      {text}
    </span>
  );
}
export function Statistic({
  value,
  title,
  suffix,
  valueStyle,
}: Base & {
  title?: Node;
  value?: Node;
  suffix?: Node;
  valueStyle?: React.CSSProperties;
}) {
  return (
    <div>
      {title}
      <div style={{ fontSize: 24, ...valueStyle }}>
        {value}
        {suffix}
      </div>
    </div>
  );
}
export function Alert({
  type,
  message,
  description,
  onClose,
  closable,
  style,
  showIcon,
}: Base & {
  type?: string;
  message?: Node;
  description?: Node;
  showIcon?: boolean;
  closable?: boolean;
  onClose?: () => void;
}) {
  const [closed, set] = React.useState(false);
  const { cls, token } = useBase('alert');
  return closed ? null : (
    <div
      role="alert"
      className={cls}
      style={{
        overflowWrap: 'anywhere',
        padding: 12,
        borderRadius: 8,
        background:
          type === 'error'
            ? token.colorErrorBg
            : type === 'success'
              ? token.colorSuccessBg
              : type === 'warning'
                ? token.colorWarningBg
                : token.colorInfoBg,
        ...style,
      }}
    >
      {showIcon && <span aria-hidden="true">ⓘ </span>}
      <span>{message}</span>
      {description && <div>{description}</div>}
      {closable && (
        <button
          type="button"
          className="aui-option"
          onClick={() => {
            set(true);
            onClose?.();
          }}
        >
          ×
        </button>
      )}
    </div>
  );
}
export function Empty({
  image,
  description,
  children,
  style,
}: Base & { image?: Node; description?: Node }) {
  const { cls, token, locale } = useBase('empty');
  return (
    <div
      className={cls}
      style={{
        textAlign: 'center',
        padding: 16,
        color: token.colorTextTertiary,
        ...style,
      }}
    >
      {image}
      <div className={cls + '-description'}>
        {description ??
          (locale?.locale.startsWith('en') ? 'No data' : '暂无数据')}
      </div>
      {children}
    </div>
  );
}
Empty.PRESENTED_IMAGE_SIMPLE = <div aria-hidden="true">▱</div>;
export function Result({
  title,
  subTitle,
  extra,
  icon,
  status,
  style,
}: Base & {
  title?: Node;
  subTitle?: Node;
  extra?: Node;
  icon?: Node;
  status?: string;
}) {
  const { cls } = useBase('result');
  return (
    <div
      className={classNames(cls, cls + '-' + status)}
      style={{ textAlign: 'center', padding: 24, ...style }}
    >
      {icon}
      <div className={cls + '-title'}>{title}</div>
      <div className={cls + '-subtitle'}>{subTitle}</div>
      {extra}
    </div>
  );
}
export function Spin({
  children,
  tip,
  indicator,
  style,
  size,
}: Base & { tip?: Node; indicator?: Node }) {
  const { cls, token } = useBase('spin');
  return (
    <span
      className={classNames(cls, cls + '-spinning')}
      role="status"
      style={{
        display: 'inline-flex',
        gap: 6,
        color: token.colorPrimary,
        fontSize: size === 'small' ? 14 : size === 'large' ? 30 : 20,
        ...style,
      }}
    >
      {indicator ?? <span className="aui-spin" />}
      {tip}
      {children}
    </span>
  );
}
export function Skeleton({
  avatar,
  title = true,
  paragraph,
  style,
  active,
}: Base & {
  avatar?: boolean | object;
  title?: boolean | object;
  paragraph?: boolean | { rows?: number; width?: unknown };
  active?: boolean;
}) {
  const { cls, token } = useBase('skeleton');
  const bg = token.colorFillSecondary;
  return (
    <div
      aria-busy
      className={classNames(cls, active && cls + '-active')}
      style={{ display: 'flex', gap: 10, ...style }}
    >
      {avatar && (
        <div
          className={cls + '-avatar'}
          style={{ width: 32, height: 32, borderRadius: '50%', background: bg }}
        />
      )}
      <div className={cls + '-content'} style={{ flex: 1 }}>
        {title && (
          <div
            className={cls + '-title'}
            style={{ width: '45%', height: 16, background: bg }}
          />
        )}
        {paragraph !== false && (
          <ul
            className={cls + '-paragraph'}
            style={{ listStyle: 'none', padding: 0 }}
          >
            {Array.from(
              {
                length:
                  typeof paragraph === 'object' ? (paragraph.rows ?? 3) : 3,
              },
              (_, i) => (
                <li
                  key={i}
                  style={{
                    marginBlock: 10,
                    height: 12,
                    background: bg,
                    borderRadius: 4,
                  }}
                />
              ),
            )}
          </ul>
        )}
      </div>
    </div>
  );
}
Skeleton.Image = ({ style }: Base & { active?: boolean }) => (
  <Skeleton
    style={{ height: 90, width: 120, background: '#8882', ...style }}
    title={false}
    paragraph={false}
  />
);
export interface ProgressProps extends Base {
  percent?: number;
  type?: string;
  strokeColor?: string | Record<string, string> | string[];
  trailColor?: string;
  strokeWidth?: number;
  showInfo?: boolean;
  status?: string;
  format?: (value: number) => Node;
}
export function Progress({
  percent = 0,
  type = 'line',
  strokeColor,
  trailColor,
  strokeWidth = 6,
  showInfo = true,
  format,
  size,
  style,
  status,
}: ProgressProps) {
  const { cls, token } = useBase('progress');
  const p = Math.max(0, Math.min(100, percent)),
    circle = type !== 'line',
    width = typeof size === 'number' ? size : 100;
  const color =
    typeof strokeColor === 'object'
      ? Object.values(strokeColor)[0]
      : (strokeColor ??
        (status === 'exception' ? token.colorError : token.colorPrimary));
  const track = trailColor ?? token.colorFillSecondary;
  return (
    <div
      className={classNames(cls, cls + '-' + type)}
      role="progressbar"
      aria-valuenow={p}
      style={{
        position: 'relative',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        width: circle ? width : '100%',
        ...style,
      }}
    >
      {circle ? (
        <svg width={width} height={width} viewBox="0 0 100 100">
          <circle
            cx="50"
            cy="50"
            r="44"
            fill="none"
            stroke={track}
            strokeWidth={strokeWidth}
          />
          <circle
            cx="50"
            cy="50"
            r="44"
            fill="none"
            stroke={color}
            strokeWidth={strokeWidth}
            transform="rotate(-90 50 50)"
            pathLength="100"
            strokeDasharray={p + ' 100'}
          />
        </svg>
      ) : (
        <div
          className={cls + '-inner'}
          style={{ flex: 1, background: track, borderRadius: 8 }}
        >
          <div
            className={cls + '-bg'}
            style={{
              background: color,
              width: p + '%',
              height: strokeWidth,
              borderRadius: 8,
            }}
          />
        </div>
      )}
      {showInfo && (
        <span
          className={cls + '-text'}
          style={{ position: circle ? 'absolute' : undefined }}
        >
          {format ? format(p) : p + '%'}
        </span>
      )}
    </div>
  );
}
