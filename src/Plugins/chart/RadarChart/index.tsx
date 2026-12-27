import {
  ChartData,
  Chart as ChartJS,
  ChartOptions,
  Filler,
  Legend,
  LineElement,
  PointElement,
  RadialLinearScale,
  Tooltip,
} from 'chart.js';
import classNames from 'clsx';
import React, { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Radar } from 'react-chartjs-2';
import { ConfigProvider } from '../../../Primitives';
import ChartStatistic from '../ChartStatistic';
import {
  ChartContainer,
  ChartContainerProps,
  ChartFilter,
  ChartToolBar,
  downloadChart,
} from '../components';
import { defaultColorList } from '../const';
import {
  useChartDataFilter,
  useChartTheme,
  useResolvedChartTheme,
} from '../hooks';
import { StatisticConfigType } from '../hooks/useChartStatistic';
import type { ChartClassNames, ChartStyles } from '../types/classNames';
import {
  type RadarChartDataItem,
  extractAndSortXValues,
  findDataPointByXValue,
  hexToRgba,
  normalizeRadarChartData,
  parseChartDataYValue,
  resolveCssVariable,
} from '../utils';
import { chartNavigation } from '../utils/chartNavigation';
import { renderPointTooltip } from '../utils/pointTooltip';
import { useStyle } from './style';

export type { RadarChartDataItem };

let radarChartComponentsRegistered = false;

interface RadarChartProps extends ChartContainerProps {
  /** 扁平化数据数组 */
  data: RadarChartDataItem[];
  /** 图表标题 */
  title?: string;
  /** 图表宽度，默认600px */
  width?: number | string;
  /** 图表高度，默认400px */
  height?: number | string;
  /** 自定义边框颜色 */
  borderColor?: string;
  /** 自定义背景颜色 */
  backgroundColor?: string;
  /** 自定义点背景颜色 */
  pointBackgroundColor?: string;
  /** 自定义CSS类名 */
  className?: string;
  /** 自定义CSS类名（支持对象格式，为每层DOM设置类名） */
  classNames?: ChartClassNames;
  /** 数据时间 */
  dataTime?: string;
  /** 图表主题 */
  theme?: 'dark' | 'light';
  /** 自定义主色（可选），支持 string 或 string[]；数组按序对应各数据序列 */
  color?: string | string[];
  /** 头部工具条额外按钮 */
  toolbarExtra?: React.ReactNode;
  /** 是否将过滤器渲染到工具栏 */
  renderFilterInToolbar?: boolean;
  /** ChartStatistic组件配置：object表示单个配置，array表示多个配置 */
  statistic?: StatisticConfigType;
  /** 图例文字最大宽度（像素），超出则显示省略号，默认80px */
  textMaxWidth?: number;
  /** 是否显示加载状态（当图表未闭合时显示） */
  loading?: boolean;
  /** 自定义样式对象（支持对象格式，为每层DOM设置样式） */
  styles?: ChartStyles;
}

const RadarChart: React.FC<RadarChartProps> = ({
  data,
  title,
  width = 600,
  height = 400,
  className,
  classNames: classNamesProp,
  toolbarExtra,
  renderFilterInToolbar = false,
  dataTime,
  theme,
  color,
  statistic: statisticConfig,
  textMaxWidth = 80,
  loading = false,
  ...props
}) => {
  useMemo(() => {
    if (radarChartComponentsRegistered) {
      return undefined;
    }

    if (typeof window === 'undefined') {
      return undefined;
    }

    ChartJS.register(
      RadialLinearScale,
      PointElement,
      LineElement,
      Filler,
      Tooltip,
      Legend,
    );
    radarChartComponentsRegistered = true;
    return undefined;
  }, []);

  const { getPrefixCls } = useContext(ConfigProvider.ConfigContext);
  const prefixCls = getPrefixCls('radar-chart');
  const { hashId } = useStyle(prefixCls);

  const { resolvedTheme, autoDetectTheme } = useResolvedChartTheme(theme);
  const { axisTextColor, gridColor, isLight } = useChartTheme(resolvedTheme);

  // 处理 ChartStatistic 组件配置
  const statistics = useMemo(() => {
    if (!statisticConfig) return null;
    return Array.isArray(statisticConfig) ? statisticConfig : [statisticConfig];
  }, [statisticConfig]);

  // 响应式尺寸计算
  const [windowWidth, setWindowWidth] = useState(
    typeof window !== 'undefined' ? window.innerWidth : 768,
  );
  const isMobile = windowWidth <= 768;
  const responsiveWidth = isMobile ? '100%' : width;
  // 雷达图保持正方形比例，移动端使用屏幕宽度的85%，最大400px
  const responsiveHeight = isMobile
    ? Math.min(windowWidth * 0.85, 400)
    : height;

  // 监听窗口大小变化
  useEffect(() => {
    const handleResize = () => {
      setWindowWidth(window.innerWidth);
    };

    if (typeof window !== 'undefined') {
      window.addEventListener('resize', handleResize);
      return () => window.removeEventListener('resize', handleResize);
    }
  }, []);

  // 清理自定义tooltip
  useEffect(() => {
    return () => {
      const tooltipEl = document.getElementById('custom-radar-tooltip');
      if (tooltipEl) {
        document.body.removeChild(tooltipEl);
      }
    };
  }, []);
  const chartRef = useRef<ChartJS<'radar'>>(null);

  const safeData = useMemo(() => normalizeRadarChartData(data), [data]);

  const {
    filteredData,
    filterOptions,
    filterLabels,
    selectedFilter,
    setSelectedFilter,
    selectedFilterLabel,
    setSelectedFilterLabel,
    filteredDataByFilterLabel,
  } = useChartDataFilter(safeData);

  const xValues = useMemo(
    () => extractAndSortXValues(filteredData),
    [filteredData],
  );

  const datasetTypes = useMemo(
    () => [
      ...new Set(
        filteredData
          .map((item) => item.type)
          .filter((type): type is string => Boolean(type)),
      ),
    ],
    [filteredData],
  );

  const classNamesObj = classNamesProp;

  // 如果没有有效数据，返回空状态
  if (
    safeData.length === 0 ||
    xValues.length === 0 ||
    datasetTypes.length === 0
  ) {
    return (
      <ChartContainer
        baseClassName={classNames(`${prefixCls}-container`)}
        theme={resolvedTheme}
        autoDetectTheme={autoDetectTheme}
        className={classNames(classNamesObj?.root, hashId, className)}
        isMobile={isMobile}
        variant={props.variant}
        style={{
          width: responsiveWidth,
          ...props.style,
          ...props.styles?.root,
        }}
      >
        <ChartToolBar
          title={title || '雷达图'}
          theme={resolvedTheme}
          onDownload={() => {}}
          extra={toolbarExtra}
          dataTime={dataTime}
          loading={loading}
        />
        <div
          className={classNames(`${prefixCls}-empty-wrapper`, hashId)}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            height: responsiveHeight,
            color: '#999',
            fontSize: '14px',
          }}
        >
          暂无有效数据
        </div>
      </ChartContainer>
    );
  }

  // 构建数据集（与 LineChart / AreaChart 相同：x 为轴维度，y 为分值，type 为序列）
  const datasets = datasetTypes.map((type, index) => {
    const scores = xValues.map((x) => {
      const item = findDataPointByXValue(filteredData, x, type);
      return parseChartDataYValue(item?.y);
    });

    // 根据 color prop 选择颜色
    const providedColor = color;
    const baseColor = Array.isArray(providedColor)
      ? providedColor[index % providedColor.length]
      : providedColor;

    // 确保颜色数组安全访问
    const safeIndex = Math.max(0, index % defaultColorList.length);
    const safeDefaultColor = defaultColorList[safeIndex];

    const finalColor = baseColor || safeDefaultColor;

    // 解析 CSS 变量为实际颜色值（Canvas 需要实际颜色值）
    const resolvedColor = resolveCssVariable(finalColor);

    return {
      label: type || '默认',
      data: scores,
      borderColor: resolvedColor,
      backgroundColor: hexToRgba(resolvedColor, 0.125),
      borderWidth: isMobile ? 1.5 : 2,
      pointBackgroundColor: resolvedColor,
      // 与折线图一致：浅色 1px 白边；暗色去掉白边，避免图例色块出现亮框
      pointBorderColor: isLight ? '#fff' : resolvedColor,
      pointBorderWidth: isLight ? 1 : 0,
      pointRadius: isMobile ? 3 : 4,
      pointHoverRadius: isMobile ? 5 : 6,
      fill: true,
    };
  });

  // 空数据已在上方 early-return；此处 xValues / datasets 必非空
  const processedData: ChartData<'radar'> = {
    labels: xValues.map((x) => x.toString()),
    datasets,
  };

  // 图表配置选项
  const options: ChartOptions<'radar'> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: true,
        position: isMobile ? 'bottom' : 'right',
        labels: {
          color: axisTextColor,
          font: {
            size: isMobile ? 11 : 12,
            weight: 'normal',
          },
          padding: isMobile ? 10 : 20,
          usePointStyle: true,
          pointStyle: 'rectRounded',
          generateLabels: (chart) => {
            const original =
              ChartJS.defaults.plugins.legend.labels.generateLabels(chart);

            // 创建一个临时 canvas 来测量文字宽度
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            if (!ctx) return original;

            // 设置字体样式与图例相同
            const fontSize = isMobile ? 10 : 12;
            ctx.font = `${fontSize}px 'PingFang SC', sans-serif`;

            return original.map((label) => {
              const originalText = label.text;
              const textWidth = ctx.measureText(originalText).width;

              if (textWidth <= textMaxWidth) {
                return label;
              }

              // 文字超过最大宽度，需要截断
              const ellipsis = '...';
              const ellipsisWidth = ctx.measureText(ellipsis).width;
              const maxTextWidth = textMaxWidth - ellipsisWidth;

              let truncatedText = originalText;
              let truncatedWidth = textWidth;

              // 逐个字符减少直到宽度符合要求
              while (
                truncatedWidth > maxTextWidth &&
                truncatedText.length > 0
              ) {
                truncatedText = truncatedText.slice(0, -1);
                truncatedWidth = ctx.measureText(truncatedText).width;
              }

              return {
                ...label,
                text: truncatedText + ellipsis,
              };
            });
          },
        },
      },
      tooltip: {
        enabled: false, // 禁用默认 tooltip
        external: (context) => {
          const { chart, tooltip } = context;

          // 如果没有 tooltip 数据，隐藏
          if (tooltip.opacity === 0) {
            const tooltipEl = document.getElementById('custom-radar-tooltip');
            if (tooltipEl) {
              tooltipEl.style.opacity = '0';
            }
            return;
          }

          // 无有效 dataPoints 时不创建 tooltip DOM
          if (!tooltip.dataPoints || tooltip.dataPoints.length === 0) {
            return;
          }

          // 获取或创建自定义 tooltip 元素
          let tooltipEl = document.getElementById('custom-radar-tooltip');
          if (!tooltipEl) {
            tooltipEl = document.createElement('div');
            tooltipEl.id = 'custom-radar-tooltip';
            tooltipEl.style.position = 'absolute';
            tooltipEl.style.pointerEvents = 'none';
            tooltipEl.style.transition = 'opacity 0.1s ease';
            document.body.appendChild(tooltipEl);
          }

          const dataPoint = tooltip.dataPoints[0];
          if (!dataPoint) {
            return;
          }

          const dimensionTitle = dataPoint.label?.toString() || ''; // 维度标题，如"技术"
          const label = dataPoint.dataset?.label?.toString() || '数据指标'; // 数据集标签

          let value = '';
          try {
            const rawValue = dataPoint.parsed?.r;
            if (typeof rawValue === 'number' && Number.isFinite(rawValue)) {
              value = rawValue.toFixed(1);
            } else {
              value = String(rawValue || 0);
            }
          } catch (error) {
            value = '0';
          }

          // 获取数据集颜色作为图标颜色
          const iconColor =
            dataPoint.dataset?.borderColor?.toString() || '#388BFF';

          const position = chart.canvas.getBoundingClientRect();
          renderPointTooltip(tooltipEl, {
            title: dimensionTitle,
            label,
            value: value,
            color: iconColor,
            dark: !isLight,
            compact: isMobile,
            x: position.left + tooltip.caretX,
            y: position.top + tooltip.caretY,
          });
        },
      },
    },
    scales: {
      r: {
        beginAtZero: true,
        max: 100, // Assuming max score is 100 for now
        min: 0,
        ticks: {
          stepSize: isMobile ? 25 : 20, // 移动端减少刻度线以避免拥挤
          color: axisTextColor,
          font: {
            size: isMobile ? 8 : 10,
          },
          backdropColor: 'transparent',
          callback: function (value: any) {
            // 在每个坐标轴旁边显示刻度值
            return value;
          },
        },
        grid: {
          color: gridColor,
          lineWidth: 1,
        },
        angleLines: {
          color: gridColor,
          lineWidth: 1,
        },
        pointLabels: {
          color: axisTextColor,
          font: {
            size: isMobile ? 11 : 12,
            weight: 500,
          },
          padding: isMobile ? 10 : 15,
        },
      },
    },
    elements: {
      point: {
        hoverRadius: isMobile ? 4 : 6,
      },
    },
    animation: {
      duration: isMobile ? 200 : 400,
    },
  };

  const handleDownload = () => {
    try {
      if (chartRef.current) {
        downloadChart(chartRef.current, 'radar-chart');
      }
    } catch (error) {
      console.warn('图表下载失败:', error);
    }
  };

  return (
    <ChartContainer
      baseClassName={classNames(`${prefixCls}-container`)}
      theme={resolvedTheme}
      autoDetectTheme={autoDetectTheme}
      className={classNames(classNamesObj?.root, hashId, className)}
      isMobile={isMobile}
      variant={props.variant}
      style={{
        width: responsiveWidth,
        ...props.style,
        ...props.styles?.root,
      }}
    >
      <ChartToolBar
        title={title || '雷达图'}
        theme={resolvedTheme}
        onDownload={handleDownload}
        extra={toolbarExtra}
        dataTime={dataTime}
        loading={loading}
        filter={
          renderFilterInToolbar && filterOptions.length > 0 ? (
            <ChartFilter
              filterOptions={filterOptions}
              selectedFilter={selectedFilter}
              onFilterChange={setSelectedFilter}
              {...(filterLabels && {
                customOptions: filteredDataByFilterLabel,
                selectedCustomSelection: selectedFilterLabel,
                onSelectionChange: setSelectedFilterLabel,
              })}
              theme={resolvedTheme}
              variant="compact"
            />
          ) : undefined
        }
      />

      {!renderFilterInToolbar && filterOptions.length > 0 && (
        <ChartFilter
          filterOptions={filterOptions}
          selectedFilter={selectedFilter}
          onFilterChange={setSelectedFilter}
          {...(filterLabels && {
            customOptions: filteredDataByFilterLabel,
            selectedCustomSelection: selectedFilterLabel,
            onSelectionChange: setSelectedFilterLabel,
          })}
          theme={resolvedTheme}
        />
      )}

      {/* 统计数据组件 */}
      {statistics && (
        <div className={classNames(`${prefixCls}-statistic-container`, hashId)}>
          {statistics.map((config, index) => (
            <ChartStatistic key={index} {...config} theme={resolvedTheme} />
          ))}
        </div>
      )}

      <div
        className={classNames(`${prefixCls}-chart-wrapper`, hashId)}
        style={{ height: responsiveHeight }}
      >
        <Radar
          ref={chartRef}
          tabIndex={0}
          aria-label={title}
          aria-keyshortcuts="ArrowLeft ArrowRight ArrowUp ArrowDown Home End Escape"
          plugins={[chartNavigation]}
          data={processedData}
          options={options}
        />
      </div>
    </ChartContainer>
  );
};

export default RadarChart;
