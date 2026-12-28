import clsx from 'clsx';
import React, {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { ErrorBoundary } from 'react-error-boundary';
import { Loading } from '../../Components/Loading';
import { useRefFunction } from '../../Hooks/useRefFunction';
import { ChartRender } from '../../Plugins/chart/ChartRender';
import { parseChineseCurrencyToNumber } from '../../Plugins/chart/utils';
import { chartColumns, chartGrid } from '../../Plugins/chart/utils/chartGrid';
import { Button, ConfigProvider } from '../../Primitives';
import { debugInfo } from '../../Utils/debugUtils';
import { extractBlockTextContent } from '../extractBlockTextContent';
import type { RendererBlockProps } from '../types';

interface ChartData {
  config?: any;
  chartType?: string;
  x?: string;
  y?: string;
  dataSource?: Record<string, any>[];
  columns?: { title: string; dataIndex: string }[];
  [key: string]: any;
}

/**
 * 解析图表 JSON 配置。
 * 支持两种格式：
 * 1. 完整格式：{ config: [...], dataSource: [...], columns: [...] }
 * 2. 简单格式：{ chartType, x, y, data: [...] }
 * 3. algTypes 格式：{ type: "histogram", value: { data: [...], dataMetaMap: {...} } }
 */
const parseChartData = (code: string): ChartData | null => {
  try {
    const parsed = JSON.parse(code.trim());
    if (!parsed || typeof parsed !== 'object') return null;

    if (Array.isArray(parsed)) {
      return { config: parsed };
    }

    // Handle { type: "histogram", value: { data: [...], dataMetaMap: {...} } } format
    if (
      typeof parsed.type === 'string' &&
      parsed.value &&
      Array.isArray(parsed.value.data)
    ) {
      return {
        chartType: parsed.type,
        data: parsed.value.data,
        dataMetaMap: parsed.value.dataMetaMap,
      };
    }

    return parsed;
  } catch {
    return null;
  }
};

const coerceChartAxisCell = (raw: unknown) => {
  if (typeof raw === 'number' && Number.isFinite(raw)) return raw;
  const n = Number(raw);
  if (Number.isFinite(n)) return n;
  if (typeof raw === 'string') {
    const cn = parseChineseCurrencyToNumber(raw);
    if (cn !== null) return cn;
  }
  return raw;
};

const prepareCharts = (chartData: ChartData) => {
  const configs: ChartData[] = Array.isArray(chartData.config)
    ? chartData.config
    : chartData.config
      ? [chartData.config]
      : [chartData];
  const dataSource: Record<string, unknown>[] =
    chartData.dataSource || chartData.data || [];
  const columns = chartData.columns || [];
  return configs.map(({ chartType, x, y, ...rest }) => ({
    chartType,
    x,
    y,
    rest,
    columns,
    chartDataItems: !chartType
      ? []
      : dataSource.map(({ chartType: _chartType, ...rowData }) => {
          const row: Record<string, unknown> = {
            ...rowData,
            column_list: Object.keys(rowData),
          };
          if (x && row[x] !== undefined) row[x] = coerceChartAxisCell(row[x]);
          if (y && row[y] !== undefined) row[y] = coerceChartAxisCell(row[y]);
          return row;
        }),
  }));
};

/** 图表渲染失败时用相同 props 重试一次（销毁再重建） */
const ChartWithRetry: React.FC<{
  index: number;
  columnLength: number;
  setColumnLength: (n: number) => void;
  chartType: string;
  chartDataItems: Record<string, any>[];
  rest: Record<string, any>;
  height: number;
  x?: string;
  y?: string;
  columns: { title: string; dataIndex: string }[];
}> = memo((props) => {
  const {
    index,
    columnLength,
    setColumnLength,
    chartType,
    chartDataItems,
    rest,
    height,
    x,
    y,
    columns,
  } = props;
  const [retryKey, setRetryKey] = useState(0);
  const config = useMemo(
    () => ({ height, x, y, columns, index, rest }),
    [height, x, y, columns, index, rest],
  );

  const handleChartError = useRefFunction(
    (error: Error, info: React.ErrorInfo) => {
      debugInfo('[MarkdownRenderer ChartBlockRenderer] 渲染失败', {
        chartType,
        title: rest?.title,
        x,
        y,
        dataSourceLength: chartDataItems.length,
        columnsLength: columns.length,
        error: error.message,
        stack: error.stack,
        componentStack: info.componentStack,
      });
      setRetryKey((k) => (k === 0 ? 1 : k));
    },
  );

  const handleRetry = useRefFunction(() => {
    setRetryKey((k) => k + 1);
  });

  const chartFallback = (
    <div
      style={{
        padding: 12,
        color: '#999',
        fontSize: 12,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-start',
        gap: 8,
      }}
    >
      <span>Chart: {rest?.title || chartType}</span>
      <Button type="link" size="small" onClick={handleRetry}>
        重新渲染
      </Button>
    </div>
  );

  return (
    <div
      style={{
        minWidth: 0,
        width: '100%',
        userSelect: 'none',
      }}
    >
      <ErrorBoundary
        key={retryKey}
        fallback={chartFallback}
        onError={handleChartError}
      >
        <ChartRender
          chartType={chartType as 'pie'}
          chartData={chartDataItems}
          columnLength={columnLength}
          onColumnLengthChange={setColumnLength}
          title={rest?.title}
          dataTime={rest?.dataTime}
          groupBy={rest?.groupBy}
          filterBy={rest?.filterBy}
          colorLegend={rest?.colorLegend}
          config={config}
        />
      </ErrorBoundary>
    </div>
  );
});

/**
 * 图表渲染器——复用 MarkdownEditor 的 ChartRender 组件。
 *
 * 在 MarkdownEditor 中，图表由 HTML 注释（配置）+ 表格（数据）组合而成，
 * Slate 解析器将其合并为 chart 节点（otherProps.config / dataSource / columns）。
 *
 * 在 MarkdownRenderer 中，chart 代码块的内容是序列化后的 JSON，
 * 包含 config、dataSource、columns 等字段。
 */
export const ChartBlockRenderer: React.FC<RendererBlockProps> = (props) => {
  const { children, className } = props;
  const { getPrefixCls } = React.useContext(ConfigProvider.ConfigContext);
  const prefixCls = getPrefixCls('agentic-md-editor');
  const containerRef = useRef<HTMLDivElement>(null);
  const [layout, setLayout] = useState({ width: 400, columnLength: 2 });
  const [mounted, setMounted] = useState(false);
  const setColumnLength = useCallback((columnLength: number) => {
    setLayout((current) =>
      current.columnLength === columnLength
        ? current
        : { ...current, columnLength },
    );
  }, []);

  const code = useMemo(() => extractBlockTextContent(children), [children]);
  const chartData = useMemo(() => parseChartData(code), [code]);
  const charts = useMemo(
    () => (mounted && chartData ? prepareCharts(chartData) : []),
    [chartData, mounted],
  );

  useEffect(() => {
    // 延迟一帧渲染图表，确保容器已挂载到 DOM 且有正确的宽度
    // 解决 recharts ResponsiveContainer 在零宽容器中崩溃的问题
    let cancelled = false;
    const raf = requestAnimationFrame(() => {
      if (cancelled) {
        return;
      }
      setMounted(true);
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
    };
  }, []);

  useEffect(() => {
    if (!mounted || charts.length === 0) return;
    if (typeof window === 'undefined') {
      return;
    }
    const updateWidth = () => {
      const width = containerRef.current?.clientWidth || 400;
      const columnLength = chartColumns(width, charts.length);
      setLayout((current) =>
        current.width === width ? current : { width, columnLength },
      );
    };
    updateWidth();
    if (typeof ResizeObserver !== 'undefined' && containerRef.current) {
      const observer = new ResizeObserver(updateWidth);
      observer.observe(containerRef.current);
      return () => observer.disconnect();
    }
    window.addEventListener('resize', updateWidth);
    return () => window.removeEventListener('resize', updateWidth);
  }, [charts.length, mounted]);

  if (!chartData) {
    return (
      <div
        className={clsx(
          `${prefixCls}-chart-block`,
          `${prefixCls}-chart-block--error`,
          className,
        )}
      >
        <pre style={{ margin: 0, padding: 12, fontSize: 12 }}>{code}</pre>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      data-be="chart"
      className={clsx(className)}
      style={{
        flex: 1,
        minWidth: 0,
        width: '100%',
        maxWidth: '100%',
        margin: '1em 0',
        overflow: 'hidden',
      }}
    >
      {!mounted ? (
        <div style={{ padding: 12 }}>
          <Loading />
        </div>
      ) : (
        <div
          style={{
            ...chartGrid(layout.width, layout.columnLength),
            userSelect: 'none',
          }}
        >
          {charts.map(
            ({ chartType, x, y, rest, columns, chartDataItems }, index) => {
              if (!chartType) {
                return (
                  <div key={index} style={{ padding: 12, color: '#999' }}>
                    <Loading />
                  </div>
                );
              }

              const height = Math.min(400, layout.width);

              return (
                <ChartWithRetry
                  key={index}
                  index={index}
                  columnLength={layout.columnLength}
                  setColumnLength={setColumnLength}
                  chartType={chartType}
                  chartDataItems={chartDataItems}
                  rest={rest}
                  height={height}
                  x={x}
                  y={y}
                  columns={columns}
                />
              );
            },
          )}
        </div>
      )}
    </div>
  );
};

ChartBlockRenderer.displayName = 'ChartBlockRenderer';
