import * as React from 'react';

/** 停止图标外圈浅色盘（与发送按钮语义一致，可被 props 覆盖） */
export const STOP_ICON_DISK_FILL =
  'var(--color-gray-bg-card-white, var(--color-bg-container, #ffffff))';
/** 停止图标内圈晕环主色 */
export const STOP_ICON_HALO_FILL =
  'var(--color-primary-control-fill-primary, var(--color-primary, #1677ff))';

export type StopIconProps = React.SVGProps<SVGSVGElement> & {
  /** 外圈浅色盘（默认语义 token，可被覆盖） */
  diskFill?: string;
  /** 半透明晕圈（默认主色 token） */
  haloFill?: string;
};

export function StopIcon({
  diskFill = STOP_ICON_DISK_FILL,
  haloFill = STOP_ICON_HALO_FILL,
  style,
  ...props
}: StopIconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      width={32}
      height={32}
      role="img"
      aria-label="StopIcon"
      viewBox="0 0 32 32"
      style={{
        color: haloFill,
        ...style,
      }}
      {...props}
    >
      <circle cx={16} cy={16} r={16} fill={diskFill} />
      <circle
        cx={16}
        cy={16}
        r={15}
        stroke={haloFill}
        strokeWidth={2}
        strokeOpacity={0.1294}
      />
      <circle
        className="stop-icon-ring"
        cx={16}
        cy={16}
        r={15}
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        pathLength={100}
        strokeDasharray="23 77"
        transform="rotate(-176.4 16 16)"
      />
      <rect
        x={10.667}
        y={10.667}
        width={10.666}
        height={10.666}
        rx={2.2}
        fill="currentColor"
      />
    </svg>
  );
}
