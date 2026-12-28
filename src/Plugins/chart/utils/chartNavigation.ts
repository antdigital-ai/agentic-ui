import type { Chart, Plugin } from 'chart.js';

const cleanup = new WeakMap<HTMLCanvasElement, () => void>();

function attach(chart: Chart) {
  const { canvas } = chart;
  const status = document.createElement('span');
  status.setAttribute('role', 'status');
  status.style.cssText =
    'position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)';
  canvas.insertAdjacentElement('afterend', status);
  const clear = () => {
    chart.setActiveElements([]);
    chart.tooltip?.setActiveElements([], { x: 0, y: 0 });
    status.textContent = '';
    chart.update('none');
  };
  function navigate(event: KeyboardEvent) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey)
      return;
    const { key } = event;
    if (key === 'Escape') {
      clear();
      return;
    }
    if (
      ![
        'ArrowLeft',
        'ArrowRight',
        'ArrowUp',
        'ArrowDown',
        'Home',
        'End',
      ].includes(key)
    )
      return;
    const current = chart.getActiveElements()[0];
    const series = chart
      .getSortedVisibleDatasetMetas()
      .filter((meta) => meta.data.length);
    if (!series.length) return;
    event.preventDefault();
    const previous = series.findIndex(
      (meta) => meta.index === current?.datasetIndex,
    );
    const vertical = key === 'ArrowUp' || key === 'ArrowDown';
    const delta = key === 'ArrowLeft' || key === 'ArrowUp' ? -1 : 1;
    const meta =
      series[
        previous < 0
          ? 0
          : vertical
            ? (previous + delta + series.length) % series.length
            : previous
      ];
    const length = meta.data.length;
    const step = key === 'End' ? -1 : key === 'Home' ? 1 : delta;
    let index =
      key === 'Home'
        ? 0
        : key === 'End'
          ? length - 1
          : previous < 0
            ? step < 0
              ? length - 1
              : 0
            : vertical
              ? Math.min(current.index, length - 1)
              : (current.index + step + length) % length;
    for (let i = 0; i < length; i++, index = (index + step + length) % length) {
      const point = meta.data[index];
      if (
        !point.hasValue() ||
        !chart.getDataVisibility(index) ||
        chart.data.datasets[meta.index].data[index] == null
      )
        continue;
      const active = [{ datasetIndex: meta.index, index }];
      chart.setActiveElements(active);
      chart.tooltip?.setActiveElements(active, point.tooltipPosition(true));
      chart.update('none');
      const item = chart.tooltip?.dataPoints?.[0];
      status.textContent = [
        chart.data.datasets[meta.index].label,
        item?.label ?? chart.data.labels?.[index],
        item?.formattedValue ?? chart.data.datasets[meta.index].data[index],
      ]
        .filter(Boolean)
        .join(' · ');
      return;
    }
  }
  canvas.addEventListener('keydown', navigate);
  canvas.addEventListener('blur', clear);
  cleanup.set(canvas, () => {
    canvas.removeEventListener('keydown', navigate);
    canvas.removeEventListener('blur', clear);
    status.remove();
  });
}

// Local plugin only. Charts provided by the host keep their own event handling.
export const chartNavigation: Plugin = {
  id: 'agenticChartNavigation',
  afterInit: attach,
  beforeDestroy({ canvas }) {
    cleanup.get(canvas)?.();
    cleanup.delete(canvas);
  },
  afterDatasetsDraw(chart) {
    const { chartArea, ctx } = chart;
    const active = chart.tooltip?.getActiveElements()[0];
    if (!active || chart.getDatasetMeta(active.datasetIndex).type !== 'line')
      return;
    const x = active.element.x;
    if (!Number.isFinite(x) || x < chartArea.left || x > chartArea.right)
      return;
    ctx.save();
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(112,137,173,0.65)';
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(x, chartArea.top);
    ctx.lineTo(x, chartArea.bottom);
    ctx.stroke();
    ctx.restore();
  },
};
