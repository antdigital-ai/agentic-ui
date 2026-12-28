import React from 'react';
import { useConfig } from './config';
export interface CSSObject {
  [key: string]: CSSInterpolation;
}
export type CSSInterpolation =
  | CSSObject
  | React.CSSProperties
  | Keyframes
  | number
  | string
  | boolean
  | null
  | undefined
  | readonly CSSInterpolation[];
export class Keyframes {
  constructor(
    readonly name: string,
    readonly frames: CSSObject,
  ) {}
  toString() {
    return this.name;
  }
}
const unitless =
  /^(?:animationIterationCount|aspectRatio|borderImage(?:Outset|Slice|Width)|columnCount|columns|flex(?:Grow|Shrink|Positive|Negative|Order)?|grid(?:Row|Column)(?:End|Span|Start)?|fontWeight|lineHeight|opacity|order|orphans|scale|tabSize|widows|zIndex|zoom|fillOpacity|floodOpacity|stopOpacity|stroke(?:Dasharray|Dashoffset|Miterlimit|Opacity|Width)|WebkitLineClamp)$/;
function property(k: string) {
  return k.startsWith('--')
    ? k
    : k.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase()).replace(/^ms-/, '-ms-');
}
// Keep commas inside :is(), :not() and attribute values intact.
function selectors(key: string) {
  const list: string[] = [];
  let depth = 0,
    start = 0;
  for (let i = 0; i < key.length; i++) {
    if ('(['.includes(key[i])) depth++;
    if (')]'.includes(key[i])) depth--;
    if (key[i] === ',' && !depth) {
      list.push(key.slice(start, i).trim());
      start = i + 1;
    }
  }
  return [...list, key.slice(start).trim()];
}
export function compileStyles(style: CSSInterpolation) {
  const animations = new Map<string, string>();
  function render(value: CSSInterpolation, parents: string[]): string {
    if (!value || typeof value !== 'object')
      return typeof value === 'string' ? value : '';
    if (Array.isArray(value))
      return value.map((entry) => render(entry, parents)).join('');
    let declarations = '',
      children = '';
    for (const [k, v] of Object.entries(value)) {
      if (v == null || typeof v === 'boolean') continue;
      if (v instanceof Keyframes) {
        animations.set(v.name, render(v.frames, []));
        declarations += property(k) + ':' + v.name + ';';
      } else if (k.startsWith('@')) {
        children +=
          k + '{' + render(v, k.includes('keyframes') ? [] : parents) + '}';
      } else if (typeof v === 'object' && !Array.isArray(v)) {
        const keys = selectors(k);
        const next = parents.length
          ? parents.flatMap((parent) =>
              keys.map((child) =>
                child.includes('&')
                  ? child.replace(/&/g, () => parent)
                  : parent + ' ' + child,
              ),
            )
          : keys;
        children += render(v, next);
      } else {
        for (const entry of Array.isArray(v) ? v : [v]) {
          const px =
            typeof entry === 'number' &&
            entry !== 0 &&
            !unitless.test(k) &&
            !k.startsWith('--');
          declarations += property(k) + ':' + entry + (px ? 'px' : '') + ';';
        }
      }
    }
    return (
      (declarations && parents.length
        ? parents.join(',') + '{' + declarations + '}'
        : declarations) + children
    );
  }
  const body = render(style, []);
  return (
    Array.from(
      animations,
      ([name, rules]) => '@keyframes ' + name + '{' + rules + '}',
    ).join('') + body
  );
}
const sheets = new Map<string, { node: HTMLStyleElement; count: number }>();
const useInsert =
  React.useInsertionEffect ??
  (typeof document === 'undefined' ? React.useEffect : React.useLayoutEffect);
export function useSheet(name: string, css: string) {
  const { csp } = useConfig();
  const nonce = csp?.nonce;
  useInsert(() => {
    if (!css || typeof document === 'undefined') return;
    const key = (nonce || '') + '|' + css;
    let item = sheets.get(key);
    if (!item) {
      const node = document.createElement('style');
      if (nonce) node.nonce = nonce;
      node.dataset.agentic = name;
      node.textContent = css;
      document.head.appendChild(node);
      item = { node, count: 0 };
      sheets.set(key, item);
    }
    const sheet = item;
    sheet.count++;
    return () => {
      if (--sheet.count === 0) {
        sheet.node.remove();
        sheets.delete(key);
      }
    };
  }, [css, name, nonce]);
}
