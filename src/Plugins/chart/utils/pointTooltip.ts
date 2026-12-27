interface PointTooltip {
  title: string;
  label: string;
  value: string;
  color: string;
  dark: boolean;
  compact: boolean;
  x: number;
  y: number;
}

/** Keep the value visible at the last data point and render labels as text. */
export function renderPointTooltip(host: HTMLElement, point: PointTooltip) {
  const { title, label, value, color, dark, compact, x, y } = point;
  const panel = document.createElement('div');
  panel.style.cssText = `
    box-sizing:border-box;min-width:min(120px, 90vw);max-width:min(320px, 90vw);
    border:1px solid ${dark ? 'rgba(255, 255, 255, 0.2)' : 'rgba(0, 16, 32, 0.08)'};
    background:${dark ? 'rgba(0, 0, 0, 0.8)' : 'rgba(255, 255, 255, 0.95)'};
    padding:${compact ? '8px 12px' : '12px 16px'};border-radius:${compact ? 6 : 8}px;
    font:12px/1.5 system-ui,sans-serif;color:${dark ? '#d1d5db' : '#52637a'};
    box-shadow:0 4px 12px rgba(0,0,0,.15);overflow-wrap:anywhere;`;
  panel.textContent = title;
  const row = document.createElement('div');
  row.style.cssText = 'display:flex;align-items:center;gap:8px;margin-top:6px';
  const swatch = document.createElement('span');
  swatch.style.cssText = 'width:10px;height:10px;flex:none;border-radius:3px';
  swatch.style.backgroundColor = color;
  const metric = document.createElement('strong');
  metric.style.cssText =
    'font-size:13px;margin-inline-start:auto;font-variant-numeric:tabular-nums';
  metric.style.color = dark ? '#f9fafb' : '#202938';
  metric.textContent = value;
  row.append(swatch, label, metric);
  panel.append(row);
  host.textContent = '';
  host.append(panel);
  host.style.width = 'max-content';
  const { offsetWidth: w, offsetHeight: h } = host;
  const left = x + w + 12 > window.innerWidth ? x - w - 12 : x + (w ? 12 : 0);
  const top = y + h + 12 > window.innerHeight ? y - h - 12 : y + (h ? 12 : 0);
  host.style.left =
    window.pageXOffset +
    Math.max(4, Math.min(left, window.innerWidth - w - 4)) +
    'px';
  host.style.top =
    window.pageYOffset +
    Math.max(4, Math.min(top, window.innerHeight - h - 4)) +
    'px';
  host.style.zIndex = '1000';
  host.style.opacity = '1';
}
