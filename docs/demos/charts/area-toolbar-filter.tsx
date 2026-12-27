import { AreaChart, AreaChartDataItem } from '@ant-design/agentic-ui';
import React from 'react';

const AreaChartToolbarFilterExample: React.FC = () => {
  const monthly = (metric: string, values: number[]): AreaChartDataItem[] =>
    values.map((y, index) => ({
      category: metric + '数据',
      type: metric,
      x: index + 1,
      y,
      xtitle: '月份',
      ytitle: metric + '金额',
    }));

  const data = [
    ...monthly(
      '营收',
      [
        15000, 18000, 22000, 23000, 25000, 28000, 24000, 27000, 30000, 26000,
        29000, 32000,
      ],
    ),
    ...monthly(
      '成本',
      [
        8000, 9500, 11000, 12000, 13500, 15000, 14500, 16000, 17500, 17000,
        18500, 20000,
      ],
    ),
  ];

  return (
    <div style={{ padding: '12px' }}>
      <div style={{ marginBottom: '20px' }}>
        <AreaChart
          title="面积图工具栏过滤器"
          data={data}
          width="100%"
          height={400}
          renderFilterInToolbar
          dataTime="2024年数据"
        />
      </div>
    </div>
  );
};

export default AreaChartToolbarFilterExample;
