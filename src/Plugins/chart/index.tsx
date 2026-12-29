import dayjs from 'dayjs';
import React, { useEffect, useMemo } from 'react';
import { RenderElementProps } from 'slate-react';
import { ErrorBoundary } from '../../MarkdownEditor/editor/elements/ErrorBoundary';
import { TableNode } from '../../MarkdownEditor/editor/elements/Table';
import { useEditorStore } from '../../MarkdownEditor/editor/store';
import { DragHandle } from '../../MarkdownEditor/editor/tools/DragHandle';
import { useMEditor } from '../../MarkdownEditor/hooks/editor';
import { ChartRender } from './ChartRender';
import { sortChartDataRowsByXField } from './utils';
import { chartColumns, chartGrid } from './utils/chartGrid';

/**
 * @fileoverview 图表插件主入口文件
 *
 * 该文件提供了完整的图表功能，包括：
 * - 多种图表类型的组件（饼图、柱状图、折线图、面积图等）
 * - 图表渲染和配置功能
 * - 数据处理和格式化工具
 * - 图表属性工具栏
 * - 图表标记和容器组件
 *
 * @author md-editor
 * @version 1.0.0
 * @since 2024
 */

// 图表属性工具栏
export { ChartAttrToolBar } from './ChartAttrToolBar';

// 图表标记组件
export * from './ChartMark';

// 图表渲染组件
export { ChartRender } from './ChartRender';

// 文档卡片栅格
export {
  DocCards,
  DEFAULT_FIELD_ALIASES as DocCardsDefaultFieldAliases,
  formatDisplayUrl as formatDocCardsDisplayUrl,
  isSafeHref as isDocCardsSafeHref,
  resolveDocCardsFields,
  splitTags as splitDocCardsTags,
} from './DocCards';
export type {
  DocCardsField,
  DocCardsFieldMap,
  DocCardsProps,
  ResolvedDocCardsFields,
} from './DocCards';

// 四象限图
export { QuadrantChart } from './QuadrantChart';
export type { QuadrantChartProps } from './QuadrantChart';

// 图表组件导出
export { default as AreaChart } from './AreaChart';
export { default as BarChart } from './BarChart';
export { default as BoxPlotChart } from './BoxPlotChart';
export { default as ChartStatistic } from './ChartStatistic';
export { default as DonutChart } from './DonutChart';
export { default as FunnelChart } from './FunnelChart';
export { default as HistogramChart } from './HistogramChart';
export { default as LineChart } from './LineChart';
export { default as RadarChart } from './RadarChart';
export { default as ScatterChart } from './ScatterChart';

// 图表类型导出
export type {
  AreaChartConfigItem,
  AreaChartDataItem,
  AreaChartProps,
} from './AreaChart';
export type {
  BarChartConfigItem,
  BarChartDataItem,
  BarChartProps,
} from './BarChart';
export type { BoxPlotChartDataItem, BoxPlotChartProps } from './BoxPlotChart';
export type {
  ChartStatisticClassNames,
  ChartStatisticProps,
  ChartStatisticStyles,
} from './ChartStatistic';
export type {
  DonutChartConfig,
  DonutChartData,
  DonutChartProps,
} from './DonutChart';
export type { FunnelChartDataItem, FunnelChartProps } from './FunnelChart';
export type {
  HistogramChartDataItem,
  HistogramChartProps,
} from './HistogramChart';
export type {
  LineChartConfigItem,
  LineChartDataItem,
  LineChartProps,
} from './LineChart';
export type { RadarChartDataItem } from './RadarChart';
export type { ScatterChartDataItem, ScatterChartProps } from './ScatterChart';

// 工具与常量导出
export { defaultColorList } from './const';
export { debounce as chartDebounce, stringFormatNumber } from './utils';

// 类型导出
export type {
  ChartClassNames,
  ChartStyles,
  ClassNameType,
} from './types/classNames';

// 复用组件与类型导出
export { ChartFilter, ChartToolBar, downloadChart } from './components';
export type {
  ChartFilterProps,
  ChartToolBarProps,
  FilterOption,
  RegionOption,
} from './components';

/**
 * 验证并格式化日期字符串
 * @param {string} dateString - 日期字符串
 * @returns {string} 格式化后的日期字符串
 */
function isValidDate(dateString: string) {
  const defaultDateFormats = [
    'YYYY-MM-DD',
    'YYYY-MM-DD HH:mm:ss',
    'YYYY/MM/DD',
    'YYYY/MM/DD HH:mm:ss',
    'DD/MM/YYYY',
    'DD/MM/YYYY HH:mm:ss',
    'MMMM D, YYYY',
    'MMMM D, YYYY h:mm A',
    'MMM D, YYYY',
    'MMM D, YYYY h:mm A',
    'ddd, MMM D, YYYY h:mm A',
  ];
  for (let i = 0; i < defaultDateFormats.length; i++) {
    if (dayjs(dateString, defaultDateFormats[i]).isValid()) {
      return dayjs(dateString).format(defaultDateFormats[i]);
    }
  }
  if (dayjs(dateString).isValid()) {
    return dayjs(dateString).format('YYYY-MM-DD');
  }
  return dateString;
}

/**
 * 转化数字，转化不成功继续用string
 * @param {string} value - 要转换的值
 * @returns {number|string} 转换后的数字或原字符串
 */
const numberString = (value: unknown) => {
  if (!value) return value;
  try {
    if (typeof value === 'number') return value;
    if (typeof value === 'string') {
      // The chart input uses en-US decimal notation, including grouped numbers.
      const formattedValue = Number(value.replace(/,/g, ''));
      if (!isNaN(formattedValue)) return formattedValue;
      return isValidDate(value);
    }
    return value;
  } catch (error) {
    return value;
  }
};

/**
 * 按类别分组数据
 * @param {any[]} data - 数据数组
 * @param {any} key - 分组键
 * @returns {Object} 分组后的数据对象
 */
const groupByCategory = (data: any[], key: any) => {
  return data.reduce((group, product) => {
    const category = product[key];
    group[category] = group[category] ?? [];
    group[category].push(product);
    return group;
  }, {});
};

/**
 * ChartElement 组件 - 图表元素组件
 *
 * 该组件用于在Markdown编辑器中渲染图表，支持多种图表类型和数据处理。
 * 提供图表配置、数据转换、错误处理等功能。
 *
 * @component
 * @description 图表元素组件，在编辑器中渲染各种类型的图表
 * @param {RenderElementProps} props - 组件属性
 * @param {Object} props.element - 图表元素数据
 * @param {Object} props.attributes - 元素属性
 * @param {React.ReactNode} props.children - 子元素
 *
 * @example
 * ```tsx
 * <ChartElement
 *   element={chartElement}
 *   attributes={attributes}
 *   children={children}
 * />
 * ```
 *
 * @returns {React.ReactElement} 渲染的图表元素组件
 *
 * @remarks
 * - 支持多种图表类型（饼图、柱状图、折线图、面积图等）
 * - 提供数据格式转换功能
 * - 支持日期和数字格式化
 * - 使用ErrorBoundary处理渲染错误
 * - 提供拖拽手柄功能
 * - 支持图表配置和自定义
 * - 集成编辑器状态管理
 * - 提供响应式布局
 */
export const ChartElement = (props: RenderElementProps) => {
  const { store, readonly, markdownContainerRef, rootContainer } =
    useEditorStore();
  const { element: node, attributes, children } = props;

  const chartData = useMemo(() => {
    const dataSource = node.otherProps?.dataSource || [];
    if (dataSource.length === 0) {
      return [];
    }

    // 获取第一行的 keys 作为参考
    const firstRowKeys = Object.keys(dataSource[0]).sort();

    // 处理数据并过滤掉最后一行（如果它的 keys 和第一行不同）
    const processed = dataSource.map((item: any) => {
      return {
        ...item,
        column_list: Object.keys(item),
      };
    });

    // 检查最后一行是否完整
    if (processed.length > 1) {
      const lastRow = processed[processed.length - 1];
      const lastRowKeys = Object.keys(lastRow)
        .filter((key) => key !== 'column_list')
        .sort();

      // 如果最后一行的 keys 和第一行不同，丢弃最后一行
      if (
        lastRowKeys.length !== firstRowKeys.length ||
        !lastRowKeys.every((key, index) => key === firstRowKeys[index])
      ) {
        return processed.slice(0, -1);
      }
    }

    return processed;
  }, [node.otherProps?.dataSource]);

  const columns = useMemo(
    () => (node as TableNode).otherProps?.columns || [],
    [(node as TableNode).otherProps?.columns],
  );

  // 检查图表是否未闭合
  const isUnclosed = node?.otherProps?.finished === false;

  // 获取编辑器更新函数
  const [, update] = useMEditor(node);

  // 判断是否是最后一个节点
  const isLastNode = useMemo(() => {
    try {
      return store.isLatestNode(node);
    } catch {
      return false;
    }
  }, [store, node]);

  // 如果不是最后一个节点，且未闭合，立即设置为完成
  useEffect(() => {
    if (isUnclosed && !readonly && !isLastNode) {
      // 检查 finished 是否仍然是 false（可能已经被其他逻辑更新）
      if (node?.otherProps?.finished === false) {
        update(
          {
            otherProps: {
              ...node?.otherProps,
              finished: true,
            },
          },
          node,
        );
      }
    }
  }, [isUnclosed, readonly, isLastNode, node, update]);

  // 5 秒超时机制：如果是最后一个节点且未闭合，5 秒后自动设置为完成
  useEffect(() => {
    if (isUnclosed && !readonly && isLastNode) {
      const timer = setTimeout(() => {
        // 检查 finished 是否仍然是 false（可能已经被其他逻辑更新）
        if (node?.otherProps?.finished === false) {
          update(
            {
              otherProps: {
                ...node?.otherProps,
                finished: true,
              },
            },
            node,
          );
        }
      }, 5000); // 5 秒超时

      return () => {
        clearTimeout(timer);
      };
    }
  }, [isUnclosed, readonly, isLastNode, node, update]);

  const [columnLength, setColumnLength] = React.useState(2);
  const config = useMemo(
    () => [node.otherProps?.config || node.otherProps].flat(1),
    [node.otherProps?.config, node.otherProps],
  );
  const htmlRef = React.useRef<HTMLDivElement | null>(null);
  const setChartRef = React.useCallback(
    (element: HTMLDivElement | null) => {
      htmlRef.current = element;
      if (typeof attributes.ref === 'function') {
        attributes.ref(element);
      } else if (attributes.ref) {
        attributes.ref.current = element;
      }
    },
    [attributes.ref],
  );
  const [minWidth, setMinWidth] = React.useState(256);

  useEffect(() => {
    const element = htmlRef.current;
    if (!element) return;
    let previousWidth = 0;
    const updateWidth = () => {
      const width =
        element.clientWidth ||
        element.parentElement?.clientWidth ||
        rootContainer?.current?.clientWidth ||
        256;
      if (width === previousWidth) return;
      previousWidth = width;
      setMinWidth(width);
      setColumnLength(chartColumns(width, Math.min(4, config.length)));
    };

    updateWidth();
    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(updateWidth);
      observer.observe(element);
      return () => observer.disconnect();
    }
    window.addEventListener('resize', updateWidth);
    return () => window.removeEventListener('resize', updateWidth);
  }, [config.length, rootContainer]);

  const normalizedSeries = useMemo(
    () =>
      config.map(({ x, y, subgraphBy }) => {
        const values = new Map<string, unknown>();
        const normalize = (value: unknown) => {
          if (typeof value !== 'string') return value;
          if (!values.has(value)) values.set(value, numberString(value));
          return values.get(value);
        };
        const rows = sortChartDataRowsByXField(
          chartData.map((item: Record<string, unknown>) => ({
            ...item,
            [x]: normalize(item[x]),
            [y]: normalize(item[y]),
          })),
          x,
        );
        return {
          rows,
          groups: subgraphBy ? groupByCategory(rows, subgraphBy) : undefined,
        };
      }),
    [config, chartData],
  );
  const chartItems = useMemo(
    () =>
      config
        .map(({ chartType, x, y, ...rest }, index) => {
          const height = Math.min(400, minWidth);
          if (
            typeof window === 'undefined' ||
            typeof document === 'undefined'
          ) {
            return (
              <div
                key={index}
                style={{
                  margin: 'auto',
                  position: 'relative',
                  zIndex: 9,
                }}
              ></div>
            );
          }

          const { rows: normalizedData, groups: groupData } =
            normalizedSeries[index];
          if (groupData) {
            return Object.keys(groupData).map((key, subIndex) => {
              const group = groupData[key];
              if (!Array.isArray(group) || group.length < 1) {
                return null;
              }
              const dom = (
                <ChartRender
                  key={`${index}-${key}`}
                  chartType={chartType}
                  chartData={group}
                  columnLength={columnLength}
                  onColumnLengthChange={setColumnLength}
                  isChartList
                  maxColumns={chartColumns(minWidth, 4)}
                  config={{
                    height,
                    x,
                    y,
                    columns,
                    index: index * 10 + subIndex,
                    rest,
                  }}
                  title={key}
                  dataTime={rest?.dataTime}
                  groupBy={rest?.groupBy}
                  filterBy={rest?.filterBy}
                  colorLegend={rest?.colorLegend}
                  loading={isUnclosed}
                />
              );
              return dom;
            });
          }

          return (
            <ChartRender
              key={index}
              columnLength={columnLength}
              onColumnLengthChange={setColumnLength}
              chartType={chartType}
              chartData={normalizedData}
              title={rest?.title}
              dataTime={rest?.dataTime}
              groupBy={rest?.groupBy}
              loading={isUnclosed}
              filterBy={rest?.filterBy}
              colorLegend={rest?.colorLegend}
              config={{
                height,
                x,
                y,
                columns,
                index: index,
                rest,
              }}
            />
          );
        })
        .map((itemList, index) => {
          if (Array.isArray(itemList)) {
            return itemList?.map((item, subIndex) => {
              if (!item) return null;
              return (
                <div
                  key={`${index}-${subIndex}`}
                  style={{
                    minWidth: 0,
                    width: '100%',
                    userSelect: 'none',
                  }}
                  contentEditable={false}
                >
                  {item}
                </div>
              );
            });
          }
          return (
            <div
              key={index}
              contentEditable={false}
              style={{
                userSelect: 'none',
                minWidth: 0,
                width: '100%',
              }}
              onClick={(e) => {
                e.stopPropagation();
              }}
            >
              {itemList}
            </div>
          );
        }),
    [normalizedSeries, config, columns, columnLength, minWidth, isUnclosed],
  );

  return (
    <div
      data-drag-el
      {...attributes}
      data-be={'chart'}
      style={{
        flex: 1,
        minWidth: 0,
        width: '100%',
        maxWidth: '100%',
        margin: '1em 0',
        overflow: 'hidden',
      }}
      ref={setChartRef}
      onDragStart={(e) => store.dragStart(e, markdownContainerRef.current!)}
    >
      <DragHandle />
      <div
        data-chart-box
        style={{
          display: 'flex',
          flexDirection: 'column',
          borderRadius: '0.5em',
        }}
      >
        <ErrorBoundary
          fallback={
            <table>
              <tbody>{children}</tbody>
            </table>
          }
        >
          <div
            style={{
              position: 'relative',
            }}
          >
            {/* Slate 表格占位：必须在图表下方，避免 z-index 盖住 Canvas（否则部分浏览器只显示容器边框） */}
            <div
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                zIndex: 0,
                width: '100%',
                opacity: 0,
                height: '100%',
                overflow: 'hidden',
                pointerEvents: 'none',
              }}
            >
              {/* Large, completed read-only charts have no editable Slate cells.
                  The error boundary still renders the source table on failure. */}
              {readonly &&
              !isUnclosed &&
              chartData.length >= 100 &&
              chartItems.length > 0
                ? null
                : children}
            </div>
            <div
              data-chart-grid
              style={{
                position: 'relative',
                zIndex: 1,
                ...chartGrid(minWidth, columnLength),
                userSelect: 'none',
              }}
              contentEditable={false}
              onClick={(e) => {
                e.stopPropagation();
              }}
              onKeyDown={(e) => {
                e.stopPropagation();
              }}
            >
              {chartItems}
            </div>
          </div>
        </ErrorBoundary>
      </div>
    </div>
  );
};
