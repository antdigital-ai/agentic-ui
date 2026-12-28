import { AreaChart, AreaChartDataItem } from '@ant-design/agentic-ui';
import React from 'react';

const AreaChartStatisticExample: React.FC = () => {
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
          title="面积图统计指标"
          data={data}
          width="100%"
          height={400}
          dataTime="2024年数据"
          statistic={[
            { title: '总营收', value: 299000, suffix: '元' },
            { title: '总成本', value: 172500, suffix: '元' },
            { title: '净利润', value: 126500, suffix: '元' },
          ]}
        />
      </div>
    </div>
  );
};

export default AreaChartStatisticExample;
