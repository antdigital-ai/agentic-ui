import React from 'react';
import { useConfig, type ThemeToken } from '../../Primitives/config';
import {
  compileStyles,
  useSheet,
  type CSSInterpolation,
} from '../../Primitives/css';

export type { CSSInterpolation };
// Augmented by individual component style modules.
export interface AgenticComponentTokenMap {}
type ComponentToken<C extends string> = C extends keyof AgenticComponentTokenMap
  ? NonNullable<AgenticComponentTokenMap[C]>
  : Record<never, never>;
export type FullToken<C extends string = string> = ThemeToken &
  ComponentToken<C> & {
    componentCls: string;
    prefixCls: string;
    antCls: string;
    iconCls: string;
    chatCls: string;
    themeId?: number;
    calc: typeof calc;
    min: typeof Math.min;
    max: typeof Math.max;
  };
export type ChatTokenType = FullToken & { placeholderContent?: string };
export type GenStyleFn<C extends string = string> = (
  token: FullToken<C>,
  info: { prefixCls: string; rootPrefixCls: string },
) => CSSInterpolation;
export type GenerateStyle<T = ChatTokenType> = (
  token: T,
) => Record<string, CSSInterpolation>;
export const resetComponent: GenerateStyle = (token) => ({
  [token.componentCls]: {
    boxSizing: 'border-box',
    margin: 0,
    padding: 0,
    color: token.colorText,
    fontSize: '1em',
    lineHeight: token.lineHeight,
    listStyle: 'none',
    'svg.sofa-icons-icon > g': { clipPath: 'none!important' },
  },
});
function calc(n: number) {
  return {
    add: (v: number) => calc(n + v),
    sub: (v: number) => calc(n - v),
    mul: (v: number) => calc(n * v),
    div: (v: number) => calc(n / v),
    equal: () => n,
  };
}
function makeToken(config: ReturnType<typeof useConfig>, prefixCls: string) {
  return {
    ...config.token,
    componentCls: '.' + prefixCls,
    prefixCls,
    antCls: '.' + config.getPrefixCls(),
    iconCls: '.' + (config.iconPrefixCls || 'anticon'),
    chatCls: '.' + config.getPrefixCls('agentic-ui'),
    calc,
    min: Math.min,
    max: Math.max,
  };
}
export function genStyleHooks<C extends string>(
  name: C,
  style: GenStyleFn<C>,
  defaults?: (token: ThemeToken) => ComponentToken<C>,
) {
  // Locale, popup containers and other provider options do not change CSS.
  const cache = new WeakMap<ThemeToken, WeakMap<object, Map<string, string>>>();
  return function useGeneratedStyle(prefixCls: string, rootCls?: string) {
    const config = useConfig();
    const rootPrefixCls = rootCls || config.getPrefixCls();
    const overrides =
      config.theme?.components?.[name as keyof AgenticComponentTokenMap];
    let byOverride = cache.get(config.token);
    if (!byOverride) {
      byOverride = new WeakMap();
      cache.set(config.token, byOverride);
    }
    const scope = overrides ?? config.token;
    let byPrefix = byOverride.get(scope);
    if (!byPrefix) {
      byPrefix = new Map();
      byOverride.set(scope, byPrefix);
    }
    const key = [
      prefixCls,
      rootPrefixCls,
      config.getPrefixCls(),
      config.iconPrefixCls,
    ].join('|');
    let css = byPrefix.get(key);
    if (css === undefined) {
      const token = {
        ...makeToken(config, prefixCls),
        ...(defaults?.(config.token) ?? {}),
        ...overrides,
      } as unknown as FullToken<C>;
      css = compileStyles(style(token, { prefixCls, rootPrefixCls }));
      byPrefix.set(key, css);
    }
    useSheet(name, css);
    return [null, '', undefined] as const;
  };
}
export const genComponentStyleHook = genStyleHooks;
export function genSubStyleComponent<C extends string>(
  name: C,
  style: GenStyleFn<C>,
) {
  const useStyle = genStyleHooks(name, style);
  return function SubStyle({ prefixCls }: { prefixCls: string }) {
    useStyle(prefixCls);
    return null;
  };
}
export function useEditorStyleRegister(
  componentName: string,
  styleFn: (token: ChatTokenType) => CSSInterpolation,
) {
  const config = useConfig();
  const css = React.useMemo(
    () =>
      compileStyles(
        styleFn(makeToken(config, config.getPrefixCls(componentName))),
      ),
    [componentName, config, styleFn],
  );
  useSheet(componentName, css);
  return { hashId: '' };
}
