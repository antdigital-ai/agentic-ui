const gap = 8;
const minChartWidth = 256;

export function chartColumns(width: number, requested: number) {
  const capacity = Math.floor((width + gap) / (minChartWidth + gap));
  return Math.max(1, Math.min(requested, capacity));
}

export function chartGrid(width: number, requested: number) {
  return {
    display: 'grid',
    gridTemplateColumns:
      'repeat(' + chartColumns(width, requested) + ', minmax(0, 1fr))',
    gap,
  };
}
