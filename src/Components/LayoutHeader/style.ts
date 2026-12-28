import { genStyleHooks, type GenStyleFn } from '../../Hooks/useStyle';

const genStyle: GenStyleFn<'LayoutHeader'> = (token) => {
  return {
    [token.componentCls]: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      flexWrap: 'wrap',
      rowGap: 4,
      padding: '0 var(--padding-4x)',
      backgroundColor: 'var(--color-gray-bg-page-light)',
      minHeight: '48px',
      flexShrink: 0,
      zIndex: 10,
      borderTopLeftRadius: 'inherit',
      borderTopRightRadius: 'inherit',

      // 左侧区域样式
      [`${token.componentCls}-left`]: {
        display: 'flex',
        alignItems: 'center',
        gap: 'var(--margin-2x)',
        maxWidth: '100%',
        flexWrap: 'wrap',

        '&-title': {
          fontSize: 'var(--font-size-lg)',
          fontWeight: 600,
          color: 'var(--color-gray-text-default)',
          margin: 0,
          lineHeight: '1.4',
          overflowWrap: 'anywhere',
        },

        '&-separator': {
          width: '1px',
          height: '24px',
          backgroundColor: 'var(--color-gray-border-light)',
        },
      },

      // 右侧区域样式
      [`${token.componentCls}-right`]: {
        display: 'flex',
        alignItems: 'center',
        gap: 'var(--margin-2x)',
        maxWidth: '100%',
        flexWrap: 'wrap',
      },
    },
  };
};

const useGenStyle = genStyleHooks('LayoutHeader', genStyle);

export const useLayoutHeaderStyle = (prefixCls: string) => {
  const [, hashId] = useGenStyle(prefixCls);
  return { hashId };
};
