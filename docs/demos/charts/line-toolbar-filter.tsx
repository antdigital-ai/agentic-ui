import { LineChart, LineChartDataItem } from '@ant-design/agentic-ui';
import React from 'react';

const LineChartToolbarFilterExample: React.FC = () => {
  const data: LineChartDataItem[] = [
    {
      category: '营收数据',
      type: '营收数据',
      x: 1,
      y: 45000,
      xtitle: '季度',
      ytitle: '营收金额',
    },
    {
      category: '营收数据',
      type: '营收数据',
      x: 2,
      y: 52000,
      xtitle: '季度',
      ytitle: '营收金额',
    },
    {
      category: '营收数据',
      type: '营收数据',
      x: 3,
      y: 61000,
      xtitle: '季度',
      ytitle: '营收金额',
    },
    {
      category: '营收数据',
      type: '营收数据',
      x: 4,
      y: 67000,
      xtitle: '季度',
      ytitle: '营收金额',
    },
    {
      category: '成本数据',
      type: '成本数据',
      x: 1,
      y: 25000,
      xtitle: '季度',
      ytitle: '成本金额',
    },
    {
      category: '成本数据',
      type: '成本数据',
      x: 2,
      y: 28000,
      xtitle: '季度',
      ytitle: '成本金额',
    },
    {
      category: '成本数据',
      type: '成本数据',
      x: 3,
      y: 32000,
      xtitle: '季度',
      ytitle: '成本金额',
    },
    {
      category: '成本数据',
      type: '成本数据',
      x: 4,
      y: 35000,
      xtitle: '季度',
      ytitle: '成本金额',
    },
  ];

  return (
    <div style={{ padding: '12px' }}>
      <div style={{ marginBottom: '20px' }}>
        <LineChart
          title="折线图工具栏过滤器"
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

export default LineChartToolbarFilterExample;
