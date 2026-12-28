import { genStyleHooks, type GenStyleFn } from '../../../Hooks/useStyle';

const genStyle: GenStyleFn<'DonutChart'> = (token) => {
  return {
    [token.componentCls]: {
      display: 'flex',
      flexDirection: 'column',

      '&-toolbar-wrapper': {
        marginBottom: 16,
        [`@media (max-width: 768px)`]: {
          marginBottom: 12,
        },
      },

      '&-content': {
        display: 'grid',
        gap: 16,
        gridTemplateColumns:
          'repeat(auto-fit, minmax(min(100%,var(--donut-item-min-width, 200px)), 1fr))',
        [`@media (max-width: 480px)`]: {
          gap: 8,
        },
      },

      '&-toolbar': {
        display: 'flex',
        justifyContent: 'space-between',
        marginBottom: 8,
        [`@media (max-width: 768px)`]: {
          flexDirection: 'column',
          gap: 8,
          marginBottom: 6,
        },
      },

      '&-chart-wrapper': {
        overflow: 'visible',
        [`@media (max-width: 768px)`]: {
          marginBottom: 12,
        },
      },

      '&-row': {
        flexWrap: 'wrap',
        justifyContent: 'center',
        rowGap: 12,
        display: 'flex',
        alignItems: 'center',
        flexDirection: 'row',
        overflow: 'visible',
        [`@media (max-width: 768px)`]: {
          flexDirection: 'column',
          alignItems: 'stretch',
        },
      },

      '&-chart': {
        maxWidth: '100%',
        width: 'var(--donut-chart-width, 200px)',
        height: 'var(--donut-chart-height, 200px)',
        overflow: 'visible',
        [`@media (max-width: 768px)`]: {
          alignSelf: 'center',
          marginBottom: 8,
        },
      },

      '&-single': {
        width: '100%',
        height: 'var(--donut-chart-height, 200px)',
        [`@media (max-width: 768px)`]: {
          height: 'var(--donut-chart-height, 180px)',
        },
      },

      '&-legend': {
        maxWidth: 'calc(100% - 12px)',
        minWidth: 0,
        marginLeft: 12,
        [`@media (max-width: 768px)`]: {
          marginLeft: 0,
          marginTop: 8,
        },
      },

      '&-legend-item': {
        display: 'flex',
        alignItems: 'center',
        fontSize: 12,
        padding: '4px 0',
        [`@media (max-width: 768px)`]: {
          fontSize: 11,
          marginBottom: 4,
          padding: '4px 0',
          minHeight: '24px',
        },
      },

      '&-legend-color': {
        display: 'inline-block',
        width: 12,
        height: 12,
        borderRadius: 4,
        background: 'var(--donut-legend-color, #ccc)',
        marginRight: 6,
        flexShrink: 0,
        [`@media (max-width: 768px)`]: {
          width: 10,
          height: 10,
          borderRadius: 4,
          marginRight: 4,
        },
      },

      '&-legend-label': {
        flex: 1,
        color: 'var(--color-gray-text-secondary)',
        fontSize: 13,
        whiteSpace: 'nowrap',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        [`@media (max-width: 768px)`]: {
          fontSize: 11,
          flex: '0 1 auto',
          minWidth: '60px',
        },
      },

      '&-legend-value': {
        color: 'var(--color-gray-text-default)',
        fontSize: 13,
        fontWeight: 500,
        marginLeft: 15,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-end',
        [`@media (max-width: 768px)`]: {
          fontSize: 11,
          fontWeight: 400,
          marginLeft: 8,
        },
      },

      '&-legend-percent': {
        marginLeft: 8,
        fontSize: 12,
        color: 'var(--color-gray-text-default)',
        [`@media (max-width: 768px)`]: {
          marginLeft: 0,
          fontSize: 10,
          marginTop: 1,
        },
      },

      '&-legend-pagination': {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        marginTop: 8,
        paddingTop: 8,
        borderTop: '1px solid rgba(0,0,0,0.06)',
      },

      '&-statistic-container': {
        display: 'flex',
        gap: '16px',
        marginBottom: '16px',
        flexWrap: 'wrap',
        alignItems: 'flex-start',
      },

      // 响应式网格调整
      [`@media (max-width: 768px)`]: {
        gap: 12,
        gridTemplateColumns: '1fr',
      },

      [`@media (max-width: 480px)`]: {
        gap: 8,
      },
    },
  };
};

const useGenStyle = genStyleHooks('DonutChart', genStyle);

export function useStyle(prefixCls?: string) {
  const [, hashId] = useGenStyle(prefixCls ?? 'DonutChart');
  return { hashId };
}
