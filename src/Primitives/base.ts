import React from 'react';
import type { ThemeToken } from './config';
import { useConfig } from './config';
import { useSheet } from './css';
export type Node = React.ReactNode;
export interface Base {
  children?: Node;
  className?: string;
  style?: React.CSSProperties;
  id?: string;
  size?: string | number;
}
const cache = new WeakMap<ThemeToken, { css: string; control: string }>();
function controlSheet(t: ThemeToken) {
  const cached = cache.get(t);
  if (cached) return cached;
  const css = `
 .aui-control{font:inherit;font-size:${t.fontSize}px;box-sizing:border-box;border-radius:${t.borderRadius}px;color:${t.colorText};background:${t.colorBgContainer};border:1px solid ${t.colorBorder};padding:4px 11px;line-height:1.57;min-width:0}
 label[data-agentic-required=true]::before{content:"*";margin-inline-end:4px;color:${t.colorError}}
 [data-form-control]>select.aui-control{width:100%}
 button.aui-control{display:inline-flex;gap:6px;align-items:center;justify-content:center;cursor:pointer;white-space:nowrap}
 .aui-control:focus-visible,span.aui-control:focus-within,label.aui-control:focus-within{outline:2px solid ${t.colorPrimary};outline-offset:2px}
 button.aui-control:hover:enabled{border-color:${t.colorPrimary};color:${t.colorPrimary}}
 .aui-control::placeholder,.aui-control input::placeholder{color:${t.colorTextDisabled}}
 .aui-control:disabled{opacity:.5;cursor:not-allowed}
 .aui-control[data-size=small]{padding:0 7px;font-size:${t.fontSize}px}
 .aui-control[data-size=large]{padding:6px 15px;font-size:${t.fontSizeLG}px}
 .aui-control[data-kind=text],.aui-control[data-kind=link]{border-color:transparent;background:transparent}
 .aui-control[data-kind=link]{color:${t.colorLink}}
 .aui-control[data-kind=primary],.aui-control[data-kind=primary]:enabled:hover{background:${t.colorPrimary};border-color:transparent;color:white}
 .aui-control[data-danger=true]{color:${t.colorError}}
 .aui-control[data-danger=true][data-kind=primary]{background:${t.colorError};color:white}
 .aui-control[data-shape=circle]{border-radius:50%;aspect-ratio:1;padding:5px}
 .aui-control[data-shape=round]{border-radius:100px}
 .aui-option{font:inherit;color:inherit;cursor:pointer;border:0;border-radius:5px;padding:5px 10px;background:transparent;text-align:start}
 .aui-option:enabled:hover,.aui-option:focus-visible{background:rgba(128,128,128,.12)}
 .aui-option:disabled{cursor:not-allowed;opacity:.5}
 .aui-spin{display:inline-block;width:1em;height:1em;box-sizing:border-box;border-radius:50%;border:2px solid currentColor;border-right-color:transparent;animation:aui-spin .8s linear infinite}
 @keyframes aui-spin{to{transform:rotate(360deg)}}
 @media(prefers-reduced-motion:reduce){.aui-spin{animation:none}}
 `;
  let code = 0;
  for (let i = 0; i < css.length; i++) {
    code = (Math.imul(code, 31) + css.charCodeAt(i)) | 0;
  }
  const control = 'aui-control-' + (code >>> 0).toString(36);
  const sheet = { control, css: css.replace(/\.aui-control/g, '.' + control) };
  cache.set(t, sheet);
  return sheet;
}
export function useBase(name: string) {
  const config = useConfig();
  const { control, css } = controlSheet(config.token);
  useSheet('controls', css);
  return { ...config, control, cls: config.getPrefixCls(name) };
}
export function gap(size?: string | number) {
  return typeof size === 'number'
    ? size
    : size === 'large'
      ? 24
      : size === 'middle'
        ? 16
        : 8;
}
