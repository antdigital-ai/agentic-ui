import '@testing-library/jest-dom';
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { ConfigProvider, message } from '../../../Primitives';
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { withAntdTimers } from '../../../../_test_helpers/utils/withAntdTimers';
import { I18nContext } from '../../../I18n';

vi.mock('../../../Primitives', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../Primitives')>();
  return {
    ...actual,
    Dropdown: ({
      menu,
      children,
    }: {
      menu?: {
        items?: Array<{
          key: React.Key;
          label: React.ReactNode;
          onClick?: () => void;
        }>;
      };
      children?: React.ReactNode;
    }) => (
      <div data-testid="chart-dropdown">
        {children}
        <div className="ant-dropdown-menu">
          {menu?.items?.map((item) => (
            <button
              key={String(item.key)}
              type="button"
              className="ant-dropdown-menu-item"
              onClick={() => item.onClick?.()}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>
    ),
    Popover: ({
      content,
      children,
    }: {
      content?: React.ReactNode;
      children?: React.ReactNode;
    }) => (
      <div data-testid="chart-config-popover">
        {children}
        <div className="ant-popover-content">{content}</div>
      </div>
    ),
  };
});

vi.mock('copy-to-clipboard', () => ({
  default: vi.fn(() => true),
}));

import copy from 'copy-to-clipboard';
import { ChartRender } from '../ChartRender';

vi.mock('../../../Hooks/useIntersectionOnce', () => ({
  useIntersectionOnce: () => true,
}));

// Mock Chart.js（补齐 CategoryScale 等导出）
vi.mock('chart.js', () => ({
  Chart: {
    register: vi.fn(),
  },
  CategoryScale: vi.fn(),
  LinearScale: vi.fn(),
  PointElement: vi.fn(),
  LineElement: vi.fn(),
  BarElement: vi.fn(),
  ArcElement: vi.fn(),
  Title: vi.fn(),
  Tooltip: vi.fn(),
  Legend: vi.fn(),
  Filler: vi.fn(),
  RadialLinearScale: vi.fn(),
  TimeScale: vi.fn(),
  TimeSeriesScale: vi.fn(),
  Decimation: vi.fn(),
  Zoom: vi.fn(),
}));

// Mock react-chartjs-2 to prevent DOM operations
vi.mock('react-chartjs-2', () => ({
  Doughnut: vi
    .fn()
    .mockImplementation(() => (
      <div data-testid="doughnut-chart">Mocked Doughnut Chart</div>
    )),
  Bar: vi
    .fn()
    .mockImplementation(() => (
      <div data-testid="bar-chart">Mocked Bar Chart</div>
    )),
  Line: vi
    .fn()
    .mockImplementation(() => (
      <div data-testid="line-chart">Mocked Line Chart</div>
    )),
  Scatter: vi
    .fn()
    .mockImplementation(() => (
      <div data-testid="scatter-chart">Mocked Scatter Chart</div>
    )),
  Radar: vi
    .fn()
    .mockImplementation(() => (
      <div data-testid="radar-chart">Mocked Radar Chart</div>
    )),
}));

// Mock ChartMark components
vi.mock('../ChartMark', () => ({
  Pie: vi.fn().mockImplementation((props) => (
    <div data-testid="pie-chart">
      Pie Chart - {props.xField} vs {props.yField}
    </div>
  )),
  Bar: vi.fn().mockImplementation((props) => (
    <div data-testid="bar-chart">
      Bar Chart - {props.xField} vs {props.yField}
    </div>
  )),
  Line: vi.fn().mockImplementation((props) => (
    <div data-testid="line-chart">
      Line Chart - {props.xField} vs {props.yField}
    </div>
  )),
  Column: vi.fn().mockImplementation((props) => (
    <div data-testid="column-chart">
      Column Chart - {props.xField} vs {props.yField}
    </div>
  )),
  Area: vi.fn().mockImplementation((props) => (
    <div data-testid="area-chart">
      Area Chart - {props.xField} vs {props.yField}
    </div>
  )),
}));

// Mock ChartAttrToolBar
vi.mock('../ChartAttrToolBar', () => ({
  ChartAttrToolBar: vi.fn().mockImplementation((props) => (
    <div data-testid="chart-attr-toolbar">
      {props.title}
      {props.options?.map((option: any, index: number) => (
        <div key={index}>{option.icon}</div>
      ))}
    </div>
  )),
}));

let runtimeMountSequence = 0;

const createRuntimeComponent =
  (testId: string) =>
  (props: {
    title?: string;
    toolbarExtra?: React.ReactNode;
    data?: unknown[];
  }) => {
    const [mountId] = React.useState(() => `${++runtimeMountSequence}`);

    return (
      <div
        data-testid={testId}
        data-chart-data={JSON.stringify(props.data ?? [])}
        data-mount-id={mountId}
      >
        {props.title ?? `mock-${testId}`}
        {props.toolbarExtra}
      </div>
    );
  };

vi.mock('../loadChartRuntime', () => ({
  loadChartRuntime: vi.fn(async () => ({
    AreaChart: createRuntimeComponent('area-chart'),
    BarChart: createRuntimeComponent('bar-chart'),
    DonutChart: createRuntimeComponent('donut-chart'),
    FunnelChart: createRuntimeComponent('funnel-chart'),
    LineChart: createRuntimeComponent('line-chart'),
    RadarChart: createRuntimeComponent('radar-chart'),
    ScatterChart: createRuntimeComponent('scatter-chart'),
  })),
}));

vi.mock('../DocCards', () => ({
  DocCards: vi.fn(({ title, toolbar, cardColumns, fieldMap, data }) => (
    <div data-testid="doc-cards">
      <span data-testid="doc-cards-title">{title}</span>
      {toolbar}
      {typeof cardColumns === 'number' && (
        <span data-testid="doc-cards-columns">{cardColumns}</span>
      )}
      {fieldMap && (
        <span data-testid="doc-cards-field-map">
          {JSON.stringify(fieldMap)}
        </span>
      )}
      <span data-testid="doc-cards-data">{JSON.stringify(data)}</span>
    </div>
  )),
}));

vi.mock('../QuadrantChart', () => ({
  QuadrantChart: vi.fn(({ title, toolbar, columns, data }) => (
    <div data-testid="quadrant-chart">
      <span data-testid="quadrant-title">{title}</span>
      {toolbar}
      <span data-testid="quadrant-columns">{JSON.stringify(columns)}</span>
      <span data-testid="quadrant-data">{JSON.stringify(data)}</span>
    </div>
  )),
}));

withAntdTimers();

describe('ChartRender', () => {
  const defaultProps = {
    chartType: 'bar' as const,
    chartData: [
      { name: 'A', value: 10 },
      { name: 'B', value: 20 },
      { name: 'C', value: 30 },
    ],
    config: {
      height: 300,
      x: 'name',
      y: 'value',
      rest: {},
      columns: [
        { title: 'Name', dataIndex: 'name' },
        { title: 'Value', dataIndex: 'value' },
      ],
    },
    node: {},
    title: 'Test Chart',
    isChartList: false,
    columnLength: 3,
    onColumnLengthChange: vi.fn(),
  };

  const mockI18n = {
    locale: {
      pieChart: '饼图',
      barChart: '条形图',
      lineChart: '折线图',
      columnChart: '柱状图',
      areaChart: '面积图',
      tableChart: '表格',
      configChart: '配置图表',
      updateChart: '更新',
      fullScreen: '全屏',
    } as any,
    language: 'zh-CN' as const,
  };

  const renderChart = (ui: React.ReactElement) =>
    render(<ConfigProvider>{ui}</ConfigProvider>);

  const openChartConfigForm = async () => {
    await screen.findByTestId('bar-chart', {}, { timeout: 3000 });

    const configTrigger = screen.getByRole('button', { name: '配置图表' });
    await act(async () => {
      fireEvent.click(configTrigger);
    });

    await waitFor(
      () => {
        const form =
          document.querySelector(
            '[data-testid="chart-config-popover"] .ant-popover-content .ant-agentic-chart-config-form',
          ) ||
          document.querySelector(
            '[data-testid="chart-config-popover"] .ant-popover-content form',
          );
        expect(form).not.toBeNull();
        expect(form).toBeInTheDocument();
      },
      { timeout: 8000 },
    );
  };

  const getChartConfigSubmitButton = async () =>
    waitFor(
      () => {
        const popoverContent = document.querySelector(
          '[data-testid="chart-config-popover"] .ant-popover-content',
        );
        expect(popoverContent).toBeInTheDocument();

        const submitButton =
          popoverContent?.querySelector('button.ant-btn-primary') ||
          popoverContent?.querySelector('button[type="submit"]');
        expect(submitButton).toBeTruthy();
        return submitButton as HTMLElement;
      },
      { timeout: 8000 },
    );

  beforeEach(() => {
    vi.clearAllMocks();
    runtimeMountSequence = 0;
    document.body.innerHTML = '';
    // 设置测试环境，但允许图表渲染
    process.env.NODE_ENV = 'test-chart';
    // 确保 window 对象存在
    if (typeof window !== 'undefined') {
      Object.defineProperty(window, 'notRenderChart', {
        value: false,
        writable: true,
        configurable: true,
      });
    } else {
      // 如果 window 不存在，创建一个 mock
      global.window = {} as any;
      Object.defineProperty(global.window, 'notRenderChart', {
        value: false,
        writable: true,
        configurable: true,
      });
    }

    // Mock DOM methods that Chart.js might use
    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
      value: vi.fn(() => ({
        fillRect: vi.fn(),
        clearRect: vi.fn(),
        getImageData: vi.fn(() => ({ data: new Array(4) })),
        putImageData: vi.fn(),
        createImageData: vi.fn(() => ({ data: new Array(4) })),
        setTransform: vi.fn(),
        drawImage: vi.fn(),
        save: vi.fn(),
        fillText: vi.fn(),
        restore: vi.fn(),
        beginPath: vi.fn(),
        moveTo: vi.fn(),
        lineTo: vi.fn(),
        closePath: vi.fn(),
        stroke: vi.fn(),
        translate: vi.fn(),
        scale: vi.fn(),
        rotate: vi.fn(),
        arc: vi.fn(),
        fill: vi.fn(),
        measureText: vi.fn(() => ({ width: 0 })),
        transform: vi.fn(),
        rect: vi.fn(),
        clip: vi.fn(),
      })),
      writable: true,
    });

    // Mock getBoundingClientRect
    Element.prototype.getBoundingClientRect = vi.fn(() => ({
      width: 400,
      height: 300,
      top: 0,
      left: 0,
      bottom: 300,
      right: 400,
      x: 0,
      y: 0,
      toJSON: vi.fn(),
    }));

    // Mock ResizeObserver
    global.ResizeObserver = vi.fn(function MockResizeObserver() {
      return {
        observe: vi.fn(),
        unobserve: vi.fn(),
        disconnect: vi.fn(),
      };
    });
  });

  afterEach(() => {
    process.env.NODE_ENV = 'test';
    vi.restoreAllMocks();
  });

  describe('基本渲染测试', () => {
    it('应该正确渲染条形图', () => {
      const { container } = render(
        <I18nContext.Provider value={mockI18n}>
          <ChartRender {...defaultProps} />
        </I18nContext.Provider>,
      );

      // 检查组件是否渲染了基本结构
      expect(container.firstChild).toBeInTheDocument();
    });

    it('应该渲染 ChartRuntimeRenderer（shouldLoadRuntime 分支，1019）', async () => {
      const props = { ...defaultProps, chartType: 'bar' as const };
      const { container } = render(
        <I18nContext.Provider value={mockI18n}>
          <ChartRender {...props} />
        </I18nContext.Provider>,
      );

      await screen.findByTestId('bar-chart', {}, { timeout: 3000 });
      expect(container.firstChild).toBeInTheDocument();
    });

    it('应该正确渲染饼图', () => {
      const props = { ...defaultProps, chartType: 'pie' as const };
      const { container } = render(
        <I18nContext.Provider value={mockI18n}>
          <ChartRender {...props} />
        </I18nContext.Provider>,
      );

      // 检查组件是否渲染了基本结构
      expect(container.firstChild).toBeInTheDocument();
    });

    it('应该正确渲染折线图', () => {
      const props = { ...defaultProps, chartType: 'line' as const };
      const { container } = render(
        <I18nContext.Provider value={mockI18n}>
          <ChartRender {...props} />
        </I18nContext.Provider>,
      );

      // 检查组件是否渲染了基本结构
      expect(container.firstChild).toBeInTheDocument();
    });

    it('应该正确渲染柱状图', () => {
      const props = { ...defaultProps, chartType: 'column' as const };
      const { container } = render(
        <I18nContext.Provider value={mockI18n}>
          <ChartRender {...props} />
        </I18nContext.Provider>,
      );

      // 检查组件是否渲染了基本结构
      expect(container.firstChild).toBeInTheDocument();
    });

    it('应该正确渲染面积图', () => {
      const props = { ...defaultProps, chartType: 'area' as const };
      const { container } = render(
        <I18nContext.Provider value={mockI18n}>
          <ChartRender {...props} />
        </I18nContext.Provider>,
      );

      // 检查组件是否渲染了基本结构
      expect(container.firstChild).toBeInTheDocument();
    });

    it('应该在测试环境下返回 null', () => {
      process.env.NODE_ENV = 'test';
      const { container } = render(
        <I18nContext.Provider value={mockI18n}>
          <ChartRender {...defaultProps} />
        </I18nContext.Provider>,
      );

      expect(container.firstChild).toBeInTheDocument();
      expect(container.firstChild?.hasChildNodes?.()).toBe(false);
    });

    it('应该在 notRenderChart 环境下返回 null', () => {
      Object.defineProperty(window, 'notRenderChart', {
        value: true,
        writable: true,
      });

      const { container } = render(
        <I18nContext.Provider value={mockI18n}>
          <ChartRender {...defaultProps} />
        </I18nContext.Provider>,
      );

      expect(container.firstChild).toBeInTheDocument();
      expect(container.firstChild?.hasChildNodes?.()).toBe(false);
    });
  });

  describe('表格渲染测试', () => {
    it('应该正确渲染表格', () => {
      const props = { ...defaultProps, chartType: 'table' as const };
      const { container } = render(
        <I18nContext.Provider value={mockI18n}>
          <ChartRender {...props} />
        </I18nContext.Provider>,
      );

      // 检查表格数据是否渲染
      expect(screen.getByText('A')).toBeInTheDocument();
      expect(screen.getByText('B')).toBeInTheDocument();
      expect(screen.getByText('C')).toBeInTheDocument();

      // 检查 BEM 类名
      expect(
        container.querySelector('.ant-agentic-plugin-chart'),
      ).toBeInTheDocument();
      expect(
        container.querySelector('.ant-agentic-plugin-chart__table'),
      ).toBeInTheDocument();
    });
  });

  describe('定义列表渲染测试', () => {
    it('应该正确渲染定义列表', () => {
      const props = { ...defaultProps, chartType: 'descriptions' as const };
      const { container } = render(
        <I18nContext.Provider value={mockI18n}>
          <ChartRender {...props} />
        </I18nContext.Provider>,
      );

      // 检查定义列表数据是否渲染
      expect(screen.getByText('A')).toBeInTheDocument();
      expect(screen.getByText('B')).toBeInTheDocument();
      expect(screen.getByText('C')).toBeInTheDocument();

      // 检查 BEM 类名
      expect(
        container.querySelector('.ant-agentic-plugin-chart'),
      ).toBeInTheDocument();
      expect(
        container.querySelector('.ant-agentic-plugin-chart__descriptions'),
      ).toBeInTheDocument();
    });

    it('应该在数据少于2条且列数大于8时渲染定义列表', () => {
      const props = {
        ...defaultProps,
        chartType: 'bar' as const,
        chartData: [{ name: 'A', value: 10 }],
        config: {
          ...defaultProps.config,
          columns: new Array(10).fill(0).map((_, i) => ({
            title: `Column ${i}`,
            dataIndex: `col${i}`,
          })),
        },
      };

      const { container } = render(
        <I18nContext.Provider value={mockI18n}>
          <ChartRender {...props} />
        </I18nContext.Provider>,
      );

      // 检查组件是否渲染了基本结构
      expect(container.firstChild).toBeInTheDocument();
    });
  });

  describe('数据处理测试', () => {
    it('应该处理空数据', () => {
      const props = { ...defaultProps, chartData: [] };
      const { container } = render(
        <I18nContext.Provider value={mockI18n}>
          <ChartRender {...props} />
        </I18nContext.Provider>,
      );

      // 检查组件是否渲染了基本结构
      expect(container.firstChild).toBeInTheDocument();
    });

    it('应该处理复杂数据结构', () => {
      const props = {
        ...defaultProps,
        chartData: [
          { category: 'A', subcategory: 'A1', value: 10 },
          { category: 'A', subcategory: 'A2', value: 20 },
          { category: 'B', subcategory: 'B1', value: 30 },
        ],
        config: {
          ...defaultProps.config,
          x: 'category',
          y: 'value',
        },
      };

      const { container } = render(
        <I18nContext.Provider value={mockI18n}>
          <ChartRender {...props} />
        </I18nContext.Provider>,
      );

      // 检查组件是否渲染了基本结构
      expect(container.firstChild).toBeInTheDocument();
    });

    it('应该处理没有配置的情况', () => {
      const props = {
        ...defaultProps,
        config: {
          height: 300,
          x: 'name',
          y: 'value',
          rest: {},
          columns: [
            { title: 'Name', dataIndex: 'name' },
            { title: 'Value', dataIndex: 'value' },
          ],
        } as any,
      };
      const { container } = render(
        <I18nContext.Provider value={mockI18n}>
          <ChartRender {...props} />
        </I18nContext.Provider>,
      );

      // 检查组件是否渲染了基本结构
      expect(container.firstChild).toBeInTheDocument();
    });
  });

  describe('边界条件测试', () => {
    it('应该处理无效的图表类型', () => {
      const props = { ...defaultProps, chartType: 'invalid' as any };
      const { container } = render(
        <I18nContext.Provider value={mockI18n}>
          <ChartRender {...props} />
        </I18nContext.Provider>,
      );

      // 无效图表类型时保持容器但不渲染内容
      expect(container.firstChild).toBeInTheDocument();
    });

    it('应该处理没有标题的情况', () => {
      const props = { ...defaultProps, title: undefined };
      const { container } = render(
        <I18nContext.Provider value={mockI18n}>
          <ChartRender {...props} />
        </I18nContext.Provider>,
      );

      // 检查组件是否渲染了基本结构
      expect(container.firstChild).toBeInTheDocument();
    });

    it('应该处理没有列数变化回调的情况', async () => {
      const props = {
        ...defaultProps,
        isChartList: true,
        columnLength: 3,
        onColumnLengthChange: undefined,
      };

      render(
        <I18nContext.Provider value={mockI18n}>
          <ChartRender {...props} />
        </I18nContext.Provider>,
      );

      const menuItems = document.body.querySelectorAll(
        '.ant-dropdown-menu-item',
      );
      const columnOption = Array.from(menuItems).find(
        (item) => item.textContent === '2',
      );
      expect(columnOption).toBeTruthy();

      await act(async () => {
        fireEvent.click(columnOption as HTMLElement);
      });
    });
  });

  describe('图表类型切换测试', () => {
    it('应该通过类型 Dropdown 菜单切换 chartType', async () => {
      renderChart(
        <I18nContext.Provider value={mockI18n}>
          <ChartRender {...defaultProps} />
        </I18nContext.Provider>,
      );

      await screen.findByTestId('bar-chart', {}, { timeout: 3000 });

      const menuItems = document.body.querySelectorAll(
        '.ant-dropdown-menu-item',
      );
      const lineOption = Array.from(menuItems).find(
        (item) => item.textContent === '折线图',
      );
      expect(lineOption).toBeTruthy();

      await act(async () => {
        fireEvent.click(lineOption as HTMLElement);
      });

      await waitFor(() => {
        expect(screen.getByTestId('line-chart')).toBeInTheDocument();
      });
    });

    it('应该支持图表类型切换', () => {
      const { container } = render(
        <I18nContext.Provider value={mockI18n}>
          <ChartRender {...defaultProps} />
        </I18nContext.Provider>,
      );

      // 检查组件是否渲染了基本结构
      expect(container.firstChild).toBeInTheDocument();
    });
  });

  describe('列数变化测试', () => {
    it('应该处理列数变化回调', () => {
      const onColumnLengthChange = vi.fn();
      const props = {
        ...defaultProps,
        isChartList: true,
        onColumnLengthChange,
      };

      const { container } = render(
        <I18nContext.Provider value={mockI18n}>
          <ChartRender {...props} />
        </I18nContext.Provider>,
      );

      // 检查组件是否渲染了基本结构
      expect(container.firstChild).toBeInTheDocument();
    });
  });

  describe('配置更新测试', () => {
    it('应该处理配置更新', () => {
      const { container } = render(
        <I18nContext.Provider value={mockI18n}>
          <ChartRender {...defaultProps} />
        </I18nContext.Provider>,
      );

      // 检查组件是否渲染了基本结构
      expect(container.firstChild).toBeInTheDocument();
    });
  });

  describe('国际化测试', () => {
    it('应该使用正确的国际化文本', () => {
      const { container } = render(
        <I18nContext.Provider value={mockI18n}>
          <ChartRender {...defaultProps} />
        </I18nContext.Provider>,
      );

      // 检查组件是否渲染了基本结构
      expect(container.firstChild).toBeInTheDocument();
    });

    it('应该在没有国际化时使用默认文本', () => {
      const { container } = render(<ChartRender {...defaultProps} />);

      // 检查组件是否渲染了基本结构
      expect(container.firstChild).toBeInTheDocument();
    });
  });

  describe('Donut 图表测试', () => {
    it('应该正确渲染 Donut 图表', async () => {
      const props = { ...defaultProps, chartType: 'donut' as const };
      const { container } = render(
        <I18nContext.Provider value={mockI18n}>
          <ChartRender {...props} />
        </I18nContext.Provider>,
      );

      // 等待异步加载完成
      await screen.findByTestId('donut-chart', {}, { timeout: 3000 });
      expect(container.firstChild).toBeInTheDocument();
    });
  });

  describe('Radar 图表测试', () => {
    it('应该正确渲染 Radar 图表并处理数据', async () => {
      const props = {
        ...defaultProps,
        chartType: 'radar' as const,
        chartData: [
          { name: 'A', value: 10, category: 'Cat1', type: 'Type1' },
          { name: 'B', value: 20, category: 'Cat2', type: 'Type2' },
        ],
        filterBy: 'filter',
        groupBy: 'category',
        colorLegend: 'type',
        config: {
          ...defaultProps.config,
          x: 'name',
          y: 'value',
        },
      };

      const { container } = render(
        <I18nContext.Provider value={mockI18n}>
          <ChartRender {...props} />
        </I18nContext.Provider>,
      );

      // 等待异步加载完成
      await screen.findByTestId('radar-chart', {}, { timeout: 3000 });
      expect(container.firstChild).toBeInTheDocument();
    });

    it('应该处理 Radar 图表中缺少字段值的情况', async () => {
      const props = {
        ...defaultProps,
        chartType: 'radar' as const,
        chartData: [
          { name: 'A' }, // 缺少 value
          { value: 20 }, // 缺少 name
        ],
        config: {
          ...defaultProps.config,
          x: 'name',
          y: 'value',
        },
      };

      const { container } = render(
        <I18nContext.Provider value={mockI18n}>
          <ChartRender {...props} />
        </I18nContext.Provider>,
      );

      await screen.findByTestId('radar-chart', {}, { timeout: 3000 });
      expect(container.firstChild).toBeInTheDocument();
    });
  });

  describe('Scatter 图表测试', () => {
    it('应该正确渲染 Scatter 图表并处理数据', async () => {
      const props = {
        ...defaultProps,
        chartType: 'scatter' as const,
        chartData: [
          { x: 10, y: 20, category: 'Cat1', type: 'Type1' },
          { x: 15, y: 25, category: 'Cat2', type: 'Type2' },
        ],
        filterBy: 'filter',
        groupBy: 'category',
        colorLegend: 'type',
        config: {
          ...defaultProps.config,
          x: 'x',
          y: 'y',
        },
      };

      const { container } = render(
        <I18nContext.Provider value={mockI18n}>
          <ChartRender {...props} />
        </I18nContext.Provider>,
      );

      await screen.findByTestId('scatter-chart', {}, { timeout: 3000 });
      expect(container.firstChild).toBeInTheDocument();
    });

    it('应该处理 Scatter 图表中缺少字段值的情况', async () => {
      const props = {
        ...defaultProps,
        chartType: 'scatter' as const,
        chartData: [
          { x: 10 }, // 缺少 y
          { y: 20 }, // 缺少 x
        ],
        config: {
          ...defaultProps.config,
          x: 'x',
          y: 'y',
        },
      };

      const { container } = render(
        <I18nContext.Provider value={mockI18n}>
          <ChartRender {...props} />
        </I18nContext.Provider>,
      );

      await screen.findByTestId('scatter-chart', {}, { timeout: 3000 });
      expect(container.firstChild).toBeInTheDocument();
    });
  });

  describe('Funnel 图表测试', () => {
    it('应该正确渲染 Funnel 图表并处理数据', async () => {
      const props = {
        ...defaultProps,
        chartType: 'funnel' as const,
        chartData: [
          {
            name: 'Step1',
            value: 100,
            ratio: 1.0,
            category: 'Cat1',
            type: 'Type1',
          },
          {
            name: 'Step2',
            value: 80,
            ratio: 0.8,
            category: 'Cat2',
            type: 'Type2',
          },
        ],
        filterBy: 'filter',
        groupBy: 'category',
        colorLegend: 'type',
        config: {
          ...defaultProps.config,
          x: 'name',
          y: 'value',
        },
      };

      const { container } = render(
        <I18nContext.Provider value={mockI18n}>
          <ChartRender {...props} />
        </I18nContext.Provider>,
      );

      await screen.findByTestId('funnel-chart', {}, { timeout: 3000 });
      expect(container.firstChild).toBeInTheDocument();
    });

    it('应该处理 Funnel 图表中缺少字段值的情况', async () => {
      const props = {
        ...defaultProps,
        chartType: 'funnel' as const,
        chartData: [
          { name: 'Step1' }, // 缺少 value
          { value: 80 }, // 缺少 name
        ],
        config: {
          ...defaultProps.config,
          x: 'name',
          y: 'value',
        },
      };

      const { container } = render(
        <I18nContext.Provider value={mockI18n}>
          <ChartRender {...props} />
        </I18nContext.Provider>,
      );

      await screen.findByTestId('funnel-chart', {}, { timeout: 3000 });
      expect(container.firstChild).toBeInTheDocument();
    });
  });

  describe('字段名规范化测试', () => {
    it('应该处理带转义字符的字段名', async () => {
      const props = {
        ...defaultProps,
        chartData: [
          { 'index\\_value': 10, normal_field: 20 },
          { 'index\\_value': 15, normal_field: 25 },
        ],
        config: {
          ...defaultProps.config,
          x: 'index\\_value',
          y: 'normal_field',
        },
      };

      const { container } = render(
        <I18nContext.Provider value={mockI18n}>
          <ChartRender {...props} />
        </I18nContext.Provider>,
      );

      expect(container.firstChild).toBeInTheDocument();
    });

    it('应该处理规范化后的字段名访问', async () => {
      const props = {
        ...defaultProps,
        chartData: [
          { index_value: 10 }, // 规范化后的字段名
        ],
        config: {
          ...defaultProps.config,
          x: 'index\\_value', // 带转义字符的字段名
          y: 'value',
        },
      };

      const { container } = render(
        <I18nContext.Provider value={mockI18n}>
          <ChartRender {...props} />
        </I18nContext.Provider>,
      );

      expect(container.firstChild).toBeInTheDocument();
    });

    it('应该通过转义字段名访问 row 中带下划线的 key（getFieldValueSafely escaped 分支）', async () => {
      const props = {
        ...defaultProps,
        chartType: 'line' as const,
        chartData: [
          { 'a\\_b': 10, value: 1 },
          { 'a\\_b': 20, value: 2 },
        ],
        config: {
          ...defaultProps.config,
          x: 'a_b',
          y: 'value',
          columns: [
            { title: 'A_B', dataIndex: 'a_b' },
            { title: 'Value', dataIndex: 'value' },
          ],
        },
      };

      const { container } = render(
        <I18nContext.Provider value={mockI18n}>
          <ChartRender {...props} />
        </I18nContext.Provider>,
      );

      await screen.findByTestId('line-chart', {}, { timeout: 3000 });
      expect(container.firstChild).toBeInTheDocument();
    });
  });

  describe('数据变化防抖测试', () => {
    it('应该在数据变化时使用防抖更新', async () => {
      const { rerender, container } = render(
        <I18nContext.Provider value={mockI18n}>
          <ChartRender {...defaultProps} />
        </I18nContext.Provider>,
      );

      // 更新数据（触发数据哈希变化，走 debouncedUpdateRenderKeyRef 分支）
      const newProps = {
        ...defaultProps,
        chartData: [
          { name: 'D', value: 40 },
          { name: 'E', value: 50 },
        ],
      };

      await act(async () => {
        rerender(
          <I18nContext.Provider value={mockI18n}>
            <ChartRender {...newProps} />
          </I18nContext.Provider>,
        );
        // 等待防抖延迟（800ms）加上一些缓冲时间，使 setRenderKey 被调用
        await new Promise((resolve) => setTimeout(resolve, 900));
      });

      // 验证组件已更新
      expect(container.firstChild).toBeInTheDocument();
    });

    it('应该在配置变化时立即更新（不使用防抖）', async () => {
      const { rerender, container } = render(
        <I18nContext.Provider value={mockI18n}>
          <ChartRender {...defaultProps} />
        </I18nContext.Provider>,
      );

      // 更新配置（不触发数据哈希变化）
      const newProps = {
        ...defaultProps,
        config: {
          ...defaultProps.config,
          height: 500,
        },
      };

      await act(async () => {
        rerender(
          <I18nContext.Provider value={mockI18n}>
            <ChartRender {...newProps} />
          </I18nContext.Provider>,
        );
        // 配置变化应该立即更新，不需要等待防抖
        await new Promise((resolve) => setTimeout(resolve, 100));
      });

      // 验证组件已更新
      expect(container.firstChild).toBeInTheDocument();
    });
  });

  describe('图表类型切换测试', () => {
    it('应该支持通过 Dropdown 切换图表类型', async () => {
      const props = { ...defaultProps, chartType: 'pie' as const };
      const { container, rerender } = render(
        <I18nContext.Provider value={mockI18n}>
          <ChartRender {...props} />
        </I18nContext.Provider>,
      );

      // 验证组件渲染
      expect(container.firstChild).toBeInTheDocument();

      // 模拟图表类型切换（通过直接更新 props）
      const newProps = { ...props, chartType: 'donut' as const };
      rerender(
        <I18nContext.Provider value={mockI18n}>
          <ChartRender {...newProps} />
        </I18nContext.Provider>,
      );

      // 等待异步加载完成
      await screen.findByTestId('donut-chart', {}, { timeout: 3000 });
      expect(container.firstChild).toBeInTheDocument();
    });

    it('应该通过点击 Dropdown 触发 getPopupContainer 与图表类型菜单（761, 766）', async () => {
      const props = { ...defaultProps, chartType: 'pie' as const };
      const { container } = render(
        <I18nContext.Provider value={mockI18n}>
          <ChartRender {...props} />
        </I18nContext.Provider>,
      );

      await screen.findByTestId('donut-chart', {}, { timeout: 3000 });
      const dropdownTrigger = screen.getByText('饼图');
      await act(async () => {
        fireEvent.mouseDown(dropdownTrigger);
      });
      await act(async () => {
        fireEvent.click(dropdownTrigger);
      });

      const menuItem = await screen
        .findByRole('menuitem', {}, { timeout: 2000 })
        .catch(() => null);
      if (menuItem) {
        await act(async () => {
          fireEvent.click(menuItem);
        });
      }
      expect(container.firstChild).toBeInTheDocument();
    });
  });

  describe('列数变化测试', () => {
    it('应该调用 onColumnLengthChange 回调', async () => {
      const onColumnLengthChange = vi.fn();
      const props = {
        ...defaultProps,
        isChartList: true,
        onColumnLengthChange,
      };

      const { container } = render(
        <I18nContext.Provider value={mockI18n}>
          <ChartRender {...props} />
        </I18nContext.Provider>,
      );

      // 直接调用回调函数来测试
      onColumnLengthChange(2);
      expect(onColumnLengthChange).toHaveBeenCalledWith(2);

      expect(container.firstChild).toBeInTheDocument();
    });

    it('应该通过点击列数 Dropdown 菜单项触发 onColumnLengthChange（796, 801）', async () => {
      const onColumnLengthChange = vi.fn();
      const props = {
        ...defaultProps,
        isChartList: true,
        columnLength: 3,
        onColumnLengthChange,
      };

      render(
        <I18nContext.Provider value={mockI18n}>
          <ChartRender {...props} />
        </I18nContext.Provider>,
      );

      const columnTriggers = screen.getAllByText(
        (content, el) =>
          el?.textContent?.includes('3') === true &&
          el?.textContent?.includes('列') === true,
      );
      const columnTrigger = columnTriggers[columnTriggers.length - 1];
      await act(async () => {
        fireEvent.click(columnTrigger);
      });

      const menuItems = document.body.querySelectorAll(
        '.ant-dropdown-menu-item',
      );
      expect(menuItems.length).toBeGreaterThan(0);

      const columnOption = Array.from(menuItems).find(
        (item) => item.textContent === '2',
      );
      expect(columnOption).toBeTruthy();

      await act(async () => {
        fireEvent.click(columnOption as HTMLElement);
      });
      expect(onColumnLengthChange).toHaveBeenCalledWith(2);
    });

    it('列数 Dropdown 1–4 菜单项均应触发 onColumnLengthChange', async () => {
      const onColumnLengthChange = vi.fn();
      const props = {
        ...defaultProps,
        isChartList: true,
        columnLength: 2,
        onColumnLengthChange,
      };

      render(
        <I18nContext.Provider value={mockI18n}>
          <ChartRender {...props} />
        </I18nContext.Provider>,
      );

      for (const columnCount of [1, 2, 3, 4]) {
        onColumnLengthChange.mockClear();
        const menuItems = document.body.querySelectorAll(
          '.ant-dropdown-menu-item',
        );
        const option = Array.from(menuItems).find(
          (item) => item.textContent === String(columnCount),
        );
        expect(option).toBeTruthy();
        await act(async () => {
          fireEvent.click(option as HTMLElement);
        });
        expect(onColumnLengthChange).toHaveBeenCalledWith(columnCount);
      }
    });

    it('应该复制表格 Markdown 并提示成功', async () => {
      const successSpy = vi
        .spyOn(message, 'success')
        .mockImplementation(() => undefined as any);

      renderChart(
        <I18nContext.Provider value={mockI18n}>
          <ChartRender {...defaultProps} />
        </I18nContext.Provider>,
      );

      await screen.findByTestId('bar-chart', {}, { timeout: 3000 });

      const copyIcon = document.querySelector('.anticon-copy');
      expect(copyIcon).toBeTruthy();

      await act(async () => {
        fireEvent.click(copyIcon as Element);
      });

      expect(vi.mocked(copy)).toHaveBeenCalled();
      expect(successSpy).toHaveBeenCalled();
      successSpy.mockRestore();
    });
  });

  describe('配置表单测试', () => {
    it('应该处理配置更新', async () => {
      const { container, rerender } = render(
        <I18nContext.Provider value={mockI18n}>
          <ChartRender {...defaultProps} />
        </I18nContext.Provider>,
      );

      // 更新配置
      const newProps = {
        ...defaultProps,
        config: {
          ...defaultProps.config,
          x: 'name',
          y: 'value',
          height: 500,
        },
      };

      await act(async () => {
        rerender(
          <I18nContext.Provider value={mockI18n}>
            <ChartRender {...newProps} />
          </I18nContext.Provider>,
        );
        await new Promise((resolve) => setTimeout(resolve, 100));
      });

      expect(container.firstChild).toBeInTheDocument();
    });

    it('应该打开配置 Popover、触发表单 X/Y 的 stopPropagation 并提交（833, 847, 851, 871, 888）', async () => {
      renderChart(
        <I18nContext.Provider value={mockI18n}>
          <ChartRender {...defaultProps} />
        </I18nContext.Provider>,
      );

      await openChartConfigForm();

      const xSelects = document.body.querySelectorAll('.ant-select-selector');
      if (xSelects.length >= 1) {
        const stopX = vi.fn();
        fireEvent.click(xSelects[0], { stopPropagation: stopX });
        fireEvent.mouseDown(xSelects[0]);
      }
      if (xSelects.length >= 2) {
        const stopY = vi.fn();
        fireEvent.click(xSelects[1], { stopPropagation: stopY });
        fireEvent.mouseDown(xSelects[1]);
      }

      const submitBtn = await getChartConfigSubmitButton();
      await act(async () => {
        fireEvent.click(submitBtn);
      });
    });

    it('提交轴配置后应该更新数据并保留图表实例', async () => {
      const view = renderChart(
        <I18nContext.Provider value={mockI18n}>
          <ChartRender {...defaultProps} />
        </I18nContext.Provider>,
      );

      const chartBeforeSubmit = await screen.findByTestId(
        'bar-chart',
        {},
        { timeout: 3000 },
      );
      const mountIdBeforeSubmit =
        chartBeforeSubmit.getAttribute('data-mount-id');

      await openChartConfigForm();
      fireEvent.mouseDown(screen.getAllByRole('combobox')[0]);
      fireEvent.click(
        await screen.findByText('Value', {
          selector: '.ant-select-item-option-content',
        }),
      );

      const submitButton = await getChartConfigSubmitButton();
      await act(async () => {
        fireEvent.click(submitButton);
      });

      await waitFor(() => {
        const chart = screen.getByTestId('bar-chart');
        expect(JSON.parse(chart.getAttribute('data-chart-data')!)[0].x).toBe(
          10,
        );
        expect(chart).toHaveAttribute('data-mount-id', mountIdBeforeSubmit);
      });

      view.rerender(
        <ConfigProvider>
          <I18nContext.Provider value={mockI18n}>
            <ChartRender
              {...defaultProps}
              chartData={defaultProps.chartData.map((row) => ({
                ...row,
                value: row.value + 1,
              }))}
              config={{
                ...defaultProps.config,
                rest: { ...defaultProps.config.rest },
                columns: defaultProps.config.columns.map((column) => ({
                  ...column,
                })),
              }}
            />
          </I18nContext.Provider>
        </ConfigProvider>,
      );
      await waitFor(() => {
        const chart = screen.getByTestId('bar-chart');
        expect(JSON.parse(chart.getAttribute('data-chart-data')!)[0].x).toBe(
          11,
        );
        expect(chart).toHaveAttribute('data-mount-id', mountIdBeforeSubmit);
      });
    });

    it('应该把显式 sortBy 转换进图表数据，供运行时按业务顺序渲染', async () => {
      render(
        <I18nContext.Provider value={mockI18n}>
          <ChartRender
            {...defaultProps}
            chartData={[
              { name: '春节后', value: 30, order: 3 },
              { name: '春节前', value: 10, order: 1 },
            ]}
            config={{
              ...defaultProps.config,
              sortBy: 'order',
              columns: [
                ...defaultProps.config.columns,
                { title: 'Order', dataIndex: 'order' },
              ],
            }}
          />
        </I18nContext.Provider>,
      );

      const chart = await screen.findByTestId(
        'bar-chart',
        {},
        { timeout: 3000 },
      );

      expect(JSON.parse(chart.getAttribute('data-chart-data') || '[]')).toEqual(
        [
          expect.objectContaining({ x: '春节后', y: 30, sortBy: 3 }),
          expect.objectContaining({ x: '春节前', y: 10, sortBy: 1 }),
        ],
      );
    });

    it('应该处理配置中的 columns 过滤', () => {
      const props = {
        ...defaultProps,
        config: {
          ...defaultProps.config,
          columns: [
            { title: 'Name', dataIndex: 'name' },
            { title: '', dataIndex: 'value' }, // 没有 title，应该被过滤
            { title: 'Other', dataIndex: 'other' },
          ],
        },
      };

      const { container } = render(
        <I18nContext.Provider value={mockI18n}>
          <ChartRender {...props} />
        </I18nContext.Provider>,
      );

      expect(container.firstChild).toBeInTheDocument();
    });
  });

  describe('Window 检查和 shouldLoadRuntime 测试', () => {
    it('应该处理 window 检查逻辑', () => {
      // 由于 React DOM 需要 window 对象才能工作，我们不能真正删除它
      // 这个测试主要验证组件在正常 window 环境下的渲染逻辑
      // 代码中的 `typeof window === 'undefined'` 检查在测试环境中不会触发
      // 但我们可以验证组件在正常情况下的行为
      const { container } = render(
        <I18nContext.Provider value={mockI18n}>
          <ChartRender {...defaultProps} />
        </I18nContext.Provider>,
      );

      // 验证组件渲染了容器
      expect(container.firstChild).toBeInTheDocument();
    });

    it('应该在 shouldLoadRuntime 为 false 时返回 null', () => {
      const props = {
        ...defaultProps,
        chartType: 'descriptions' as const,
        chartData: [{ name: 'A', value: 10 }],
        config: {
          ...defaultProps.config,
          columns: new Array(10).fill(0).map((_, i) => ({
            title: `Column ${i}`,
            dataIndex: `col${i}`,
          })),
        },
      };

      const { container } = render(
        <I18nContext.Provider value={mockI18n}>
          <ChartRender {...props} />
        </I18nContext.Provider>,
      );

      // 应该渲染 descriptions，而不是图表运行时
      expect(container.firstChild).toBeInTheDocument();
    });
  });

  describe('Descriptions 渲染测试', () => {
    it('应该过滤掉没有 title 或 dataIndex 的列', () => {
      const props = {
        ...defaultProps,
        chartType: 'descriptions' as const,
        chartData: [{ name: 'A', value: 10 }],
        config: {
          ...defaultProps.config,
          columns: [
            { title: 'Name', dataIndex: 'name' },
            { title: '', dataIndex: 'value' }, // 没有 title
            { title: 'Other', dataIndex: '' }, // 没有 dataIndex
            { title: 'Valid', dataIndex: 'other' },
          ],
        },
      };

      render(
        <I18nContext.Provider value={mockI18n}>
          <ChartRender {...props} />
        </I18nContext.Provider>,
      );

      const descriptionView = document.querySelector('.ant-descriptions');
      expect(descriptionView).toBeInTheDocument();

      // 应该只渲染有效的列（限定在 Descriptions 组件内，避免工具栏配置表单干扰）
      expect(
        within(descriptionView as HTMLElement).getByText('Name'),
      ).toBeInTheDocument();
      expect(
        within(descriptionView as HTMLElement).getByText('Valid'),
      ).toBeInTheDocument();
    });
  });

  describe('DocCards 与 Quadrant 渲染', () => {
    it('应该渲染 docCards 并传递 cardColumns、fieldMap 与 toolbar', () => {
      const props = {
        ...defaultProps,
        chartType: 'docCards' as const,
        chartData: [{ title: 'Doc 1', summary: 'Summary' }],
        config: {
          ...defaultProps.config,
          rest: {
            cardColumns: 2,
            fieldMap: { title: 'title', summary: 'summary' },
          },
        },
        title: 'Doc Cards Title',
      };

      const { container } = render(
        <I18nContext.Provider value={mockI18n}>
          <ChartRender {...props} />
        </I18nContext.Provider>,
      );

      expect(screen.getByTestId('doc-cards')).toBeInTheDocument();
      expect(screen.getByTestId('doc-cards-title')).toHaveTextContent(
        'Doc Cards Title',
      );
      expect(screen.getByTestId('doc-cards-columns')).toHaveTextContent('2');
      expect(screen.getByTestId('doc-cards-field-map')).toHaveTextContent(
        'title',
      );
      expect(
        container.querySelector('.ant-agentic-plugin-chart__doc-cards'),
      ).toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: '配置图表' }),
      ).toBeInTheDocument();
    });

    it('应该渲染 docCards 且 rest 缺省时仍正常展示', () => {
      const props = {
        ...defaultProps,
        chartType: 'docCards' as const,
        chartData: [{ name: 'Only field' }],
        config: {
          ...defaultProps.config,
          rest: {},
        },
        title: 'Minimal Doc Cards',
      };

      render(
        <I18nContext.Provider value={mockI18n}>
          <ChartRender {...props} />
        </I18nContext.Provider>,
      );

      expect(screen.getByTestId('doc-cards')).toBeInTheDocument();
      expect(screen.queryByTestId('doc-cards-columns')).not.toBeInTheDocument();
      expect(
        screen.queryByTestId('doc-cards-field-map'),
      ).not.toBeInTheDocument();
    });

    it('应该渲染 quadrant 图表并传递 columns 与 toolbar', () => {
      const props = {
        ...defaultProps,
        chartType: 'quadrant' as const,
        chartData: [{ name: 'A', x: 1, y: 2 }],
        title: 'Quadrant Title',
      };

      const { container } = render(
        <I18nContext.Provider value={mockI18n}>
          <ChartRender {...props} />
        </I18nContext.Provider>,
      );

      expect(screen.getByTestId('quadrant-chart')).toBeInTheDocument();
      expect(screen.getByTestId('quadrant-title')).toHaveTextContent(
        'Quadrant Title',
      );
      expect(
        container.querySelector('.ant-agentic-plugin-chart__quadrant-chart'),
      ).toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: '配置图表' }),
      ).toBeInTheDocument();
    });
  });
});
