import React from 'react';
import type { AgenticComponentTokenMap } from '../Hooks/useStyle';

const defaults = {
  colorErrorText: '#bc2938',
  colorWarningText: '#996900',
  colorSuccessText: '#16865a',
  colorWhite: '#fff',
  colorWarningBgHover: '#ffedbc',
  borderRadiusXS: 2,
  fontFamilyCode: 'ui-monospace,monospace',
  colorPrimary: '#2563eb',
  colorPrimaryBg: '#eff6ff',
  colorPrimaryBgHover: '#dbeafe',
  colorPrimaryBorder: '#bfdbfe',
  colorPrimaryBorderHover: '#60a5fa',
  colorLink: '#2563eb',
  colorLinkActive: '#1d4ed8',
  colorLinkHover: '#3b82f6',
  colorSuccess: '#16865a',
  colorError: '#dc3545',
  colorErrorBg: '#fff1f0',
  colorErrorBgHover: '#ffe4e2',
  colorInfoBg: '#edf5ff',
  colorSuccessBg: '#edfcf4',
  colorWarningBg: '#fff8e6',
  colorText: '#20242c',
  colorTextHeading: '#13161b',
  colorTextSecondary: '#525966',
  colorTextTertiary: '#767f8c',
  colorTextDescription: '#646d7a',
  colorTextDisabled: '#999faa',
  colorTextQuaternary: '#a0a7b2',
  colorTextLightSolid: '#fff',
  colorBorder: '#d6dae0',
  colorBorderSecondary: '#e6e9ef',
  colorSplit: 'rgba(128,128,128,.18)',
  colorFillAlter: 'rgba(128,128,128,.05)',
  colorFillSecondary: 'rgba(128,128,128,.14)',
  colorFillTertiary: 'rgba(128,128,128,.1)',
  colorFillQuaternary: 'rgba(128,128,128,.06)',
  colorBgContainer: '#fff',
  colorBgElevated: '#fff',
  colorBgLayout: '#f6f7f9',
  colorBgMask: 'rgba(0,0,0,.45)',
  boxShadow: '0 4px 18px #0002',
  boxShadowSecondary: '0 6px 24px #0002',
  boxShadowTertiary: '0 1px 5px #0001',
  controlHeightLG: 40,
  controlItemBgHover: 'rgba(128,128,128,.08)',
  borderRadius: 6,
  borderRadiusLG: 10,
  borderRadiusSM: 4,
  lineWidth: 1,
  lineWidthFocus: 2,
  fontSize: 14,
  fontSizeLG: 16,
  fontSizeSM: 12,
  fontSizeHeading2: 30,
  fontSizeHeading3: 24,
  fontWeightStrong: 600,
  fontFamily: 'system-ui,sans-serif',
  lineHeight: 1.57,
  lineHeightHeading3: 1.35,
  lineHeightHeading4: 1.4,
  lineHeightSM: 1.5,
  padding: 16,
  paddingXXS: 4,
  paddingXS: 8,
  paddingSM: 12,
  paddingMD: 20,
  paddingLG: 24,
  margin: 16,
  marginXXS: 4,
  marginXS: 8,
  marginSM: 12,
  marginMD: 20,
  marginLG: 24,
  motionDurationFast: '0.1s',
  motionDurationMid: '0.2s',
  motionEaseInOut: 'ease-in-out',
  motionEaseOut: 'ease-out',
  opacityLoading: 0.65,
};
export type ThemeToken = typeof defaults;
const darkAlgorithm = () => ({
  ...defaults,
  colorText: '#eeeef1',
  colorTextSecondary: '#c1c5ce',
  colorTextHeading: '#fff',
  colorTextTertiary: '#a4a9b2',
  colorTextDescription: '#bac1cc',
  colorBgLayout: '#141519',
  colorBgContainer: '#1c1d22',
  colorBgElevated: '#25262c',
  colorBorder: '#43454c',
  colorBorderSecondary: '#36383e',
  colorPrimaryBg: '#162c4c',
  colorPrimaryBgHover: '#193c65',
  colorErrorBg: '#451e25',
  colorInfoBg: '#182d47',
  colorSuccessBg: '#173729',
  colorWarningBg: '#493318',
});
export interface ThemeConfig {
  token?: Partial<ThemeToken>;
  algorithm?: () => ThemeToken;
  components?: Partial<AgenticComponentTokenMap>;
}
export interface ConfigProviderProps {
  children?: React.ReactNode;
  prefixCls?: string;
  iconPrefixCls?: string;
  locale?: { locale: string };
  direction?: 'ltr' | 'rtl';
  theme?: ThemeConfig;
  componentSize?: string;
  csp?: { nonce?: string };
  getPopupContainer?: (trigger?: HTMLElement) => HTMLElement;
  getTargetContainer?: () => HTMLElement | Window;
}
function prefix(root: string) {
  return (suffix?: string, custom?: string) =>
    custom || (suffix ? root + '-' + suffix : root);
}
const ConfigContext = React.createContext<
  Omit<ConfigProviderProps, 'children'> & {
    getPrefixCls: ReturnType<typeof prefix>;
    token: ThemeToken;
  }
>({ getPrefixCls: prefix('ant'), token: defaults });
function Provider({ children, ...props }: ConfigProviderProps) {
  const parent = React.useContext(ConfigContext);
  const algorithm = props.theme?.algorithm;
  const overrides = props.theme?.token;
  const token = React.useMemo(
    () =>
      algorithm || overrides
        ? { ...(algorithm?.() ?? parent.token), ...overrides }
        : parent.token,
    [algorithm, overrides, parent.token],
  );
  const value = React.useMemo(
    () => ({
      ...parent,
      ...props,
      getPrefixCls: props.prefixCls
        ? prefix(props.prefixCls)
        : parent.getPrefixCls,
      token,
      theme: {
        ...parent.theme,
        ...props.theme,
        components: { ...parent.theme?.components, ...props.theme?.components },
      },
    }),
    [
      parent,
      token,
      props.prefixCls,
      props.iconPrefixCls,
      props.locale,
      props.direction,
      props.theme,
      props.componentSize,
      props.csp,
      props.getPopupContainer,
      props.getTargetContainer,
    ],
  );
  return (
    <ConfigContext.Provider value={value}>{children}</ConfigContext.Provider>
  );
}
export const ConfigProvider = Object.assign(Provider, { ConfigContext });
export const theme = {
  darkAlgorithm,
  defaultAlgorithm: () => defaults,
  useToken() {
    const { token = defaults, theme } = React.useContext(ConfigContext);
    return { token, theme, hashId: '' };
  },
};
export function useConfig() {
  const config = React.useContext(ConfigContext);
  return config.token ? config : { ...config, token: defaults };
}
