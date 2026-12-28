import {
  genStyleHooks,
  resetComponent,
  type GenStyleFn,
} from '../../../../Hooks/useStyle';

const genStyle: GenStyleFn<'ChartToolBar'> = (token) => ({
  [token.componentCls]: {
    '--chart-heading': '#202938',
    '--chart-muted': '#52637a',
    '--chart-hover': 'rgba(25, 94, 205, 0.09)',
    '&-dark': {
      '--chart-heading': '#f1f5f9',
      '--chart-muted': '#c2cbd9',
      '--chart-hover': 'rgba(255,255,255,0.14)',
    },
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '8px 16px',
    paddingBottom: token.paddingSM,
    minWidth: 0,
    '&-header-title': {
      display: 'flex',
      alignItems: 'center',
      color: 'var(--chart-heading)',
      fontSize: 15,
      fontWeight: 600,
      lineHeight: '24px',
      overflowWrap: 'anywhere',
      minWidth: 0,
      maxWidth: '100%',
      '&:empty': { display: 'none' },
    },
    '&-header-actions, &-tools': {
      display: 'flex',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: 8,
      maxWidth: '100%',
      minWidth: 0,
      '&:empty': { display: 'none' },
    },
    '&-header-actions': { justifyContent: 'space-between' },
    '&-time': {
      display: 'inline-flex',
      alignItems: 'center',
      gap: 5,
      minWidth: 0,
      color: 'var(--chart-muted)',
    },
    '&-time-icon': { flexShrink: 0 },
    '&-data-time': {
      fontSize: token.fontSizeSM,
      lineHeight: '20px',
      overflowWrap: 'anywhere',
    },
    '&-download-btn, &-copy-btn': {
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      width: 32,
      height: 32,
      padding: 0,
      fontSize: 16,
      flexShrink: 0,
      color: 'var(--chart-muted)',
      background: 'transparent',
      border: 0,
      cursor: 'pointer',
      borderRadius: token.borderRadius,
      '&:hover, &:focus-visible': {
        color: 'var(--chart-heading)',
        background: 'var(--chart-hover)',
      },
      '&:focus-visible': {
        outline: '2px solid ' + token.colorPrimary,
        outlineOffset: 1,
      },
      '@media (pointer: coarse)': { width: 40, height: 40 },
    },
  },
});

/**
 * ChartToolBar Style
 * @param prefixCls
 * @returns
 */
const useGenStyle = genStyleHooks('ChartToolBar', (token, info) => [
  resetComponent(token),
  genStyle(token, info),
]);

export function useStyle(prefixCls?: string) {
  const [, hashId] = useGenStyle(prefixCls ?? 'ChartToolBar');
  return { hashId };
}
