import { useContext, useEffect, useState } from 'react';
import { I18nContext } from '../I18n';
import type { ToolCall } from '../ToolUseBar';
import type { FlowStep, ToolDensity } from './types';

export function useEnglish() {
  return useContext(I18nContext).language === 'en-US';
}

// The header, footer and notices can all use the same wall-clock tick.
const clocks = new Set<(now: number) => void>();
let timer: ReturnType<typeof setInterval> | undefined;

function tick() {
  const now = Date.now();
  clocks.forEach((update) => update(now));
}

function syncClock() {
  clearInterval(timer);
  if (!clocks.size || document.hidden) return;
  tick();
  timer = setInterval(tick, 1000);
}

export function useClock(active: boolean) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!active) return;
    clocks.add(setNow);
    if (clocks.size === 1) {
      document.addEventListener('visibilitychange', syncClock);
      syncClock();
    } else setNow(Date.now());
    return () => {
      clocks.delete(setNow);
      if (!clocks.size) {
        document.removeEventListener('visibilitychange', syncClock);
        clearInterval(timer);
        timer = undefined;
      }
    };
  }, [active]);
  // An expired deadline can arrive while the interval is stopped.
  return active ? now : Date.now();
}

export function formatDuration(ms: number) {
  const seconds = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(seconds / 3600);
  const m = Math.floor(seconds / 60) % 60;
  return [h && h + 'h', m && m + 'm', (seconds % 60) + 's']
    .filter(Boolean)
    .join(' ');
}

export const previewKinds = new Set([
  'view-images',
  'generate-image',
  'generate-video',
  'mind',
]);
export function visibleTool(tool: ToolCall, history?: boolean) {
  const kind = tool.flow?.kind;
  if (
    history &&
    (tool.flow?.transient || kind === 'retry' || kind === 'notice')
  )
    return false;
  if (kind === 'retry') return tool.status === 'loading';
  if (kind === 'receipt') return tool.status === 'success';
  if (kind === 'loop')
    return tool.status !== 'loading' && tool.status !== 'idle';
  return true;
}
const independent = new Set([
  'message',
  'thinking',
  'plan',
  'receipt',
  'loop',
  'notice',
  'retry',
  'background',
  'model',
  'branch',
  'compact',
  'member',
  'presentation',
  'view-images',
  'generate-image',
  'generate-video',
]);

function familyOf(kind?: FlowStep['kind']) {
  return kind === 'glob' || kind === 'grep' ? 'find' : kind;
}

function groupKey(tool: ToolCall, density: ToolDensity) {
  const { kind, purpose, groupKey, scope, decision, actions } = tool.flow ?? {};
  if (
    !kind ||
    independent.has(kind) ||
    decision ||
    tool.flow?.transient ||
    actions?.length ||
    tool.type === 'summary'
  )
    return;
  if (density !== 'detailed' && (groupKey || purpose))
    return 'intent:' + (groupKey || purpose);
  const family = familyOf(kind);
  // Most rows have no custom boundary or site. Use the family directly
  // instead of allocating and serializing a tuple for every streamed call.
  if (groupKey == null && kind !== 'browser' && kind !== 'app') return family;
  return JSON.stringify(
    [
      family,
      groupKey,
      kind === 'browser' || kind === 'app'
        ? (scope ?? tool.toolTarget)
        : undefined,
    ].map((value) => (typeof value === 'string' ? value : null)),
  );
}

/** Compute boundaries before filtering ephemeral rows, so replay never merges across an interruption. */
export function groupTools(tools: ToolCall[], density: ToolDensity) {
  const groups: ToolCall[][] = [];
  let previous: string | undefined;
  for (const tool of tools) {
    const key = groupKey(tool, density);
    if (key && key === previous) groups[groups.length - 1].push(tool);
    else groups.push([tool]);
    previous = key;
  }
  return groups;
}

const actions: Partial<Record<FlowStep['kind'], [string, string]>> = {
  command: ['执行', 'Run'],
  read: ['读取', 'Read'],
  edit: ['编辑', 'Edit'],
  fetch: ['读取网页', 'Read page'],
  browser: ['打开', 'Open'],
  search: ['搜索', 'Search'],
  mind: ['检索', 'Search'],
  skill: ['加载技能', 'Load skill'],
  agent: ['调用', 'Call'],
  goal: ['读取目标', 'Read goal'],
  'view-images': ['查看图片', 'View images'],
  'generate-image': ['生成图片', 'Generate images'],
  'generate-video': ['生成视频', 'Generate video'],
};

export function toolTitle(tool: ToolCall, en: boolean) {
  const { kind, scope, command, sources } = tool.flow ?? {};
  if (!kind || tool.toolName || typeof tool.toolTarget !== 'string') return;
  const target = tool.toolTarget || command || '';
  let title = actions[kind]?.[Number(en)];
  if (kind === 'glob') {
    const ext = target.match(/^\*\.(\w+)$/)?.[1];
    const fileType = ext === 'md' ? 'Markdown' : ext?.toUpperCase();
    title = fileType
      ? en
        ? 'Find ' + fileType + ' files'
        : '查找 ' + fileType + ' 文件'
      : target.endsWith('*')
        ? en
          ? 'Find files starting with ' + target.slice(0, -1)
          : '查找以 ' + target.slice(0, -1) + ' 开头的文件'
        : (en ? 'Find ' : '查找 ') + target;
  } else if (kind === 'grep') {
    const location = scope?.replace(/[\\/]$/, '') || (en ? 'files' : '文件');
    title = target.startsWith('^')
      ? en
        ? 'Find lines starting with ' + target.slice(1) + ' in ' + location
        : '在 ' + location + ' 中查找以 ' + target.slice(1) + ' 开头的行'
      : en
        ? 'Search ' + location + ' for “' + target + '”'
        : '在 ' + location + ' 中搜索“' + target + '”';
  } else if (kind === 'search' && sources && tool.status === 'success') {
    return en
      ? 'Found ' + sources.length + ' pages'
      : '已找到 ' + sources.length + ' 个相关网页';
  } else if (title) title = (title + ' ' + target).trim();
  if (!title) return;
  switch (tool.status) {
    case 'loading':
      return (en ? 'Running · ' : '正在') + title;
    case 'success':
      return (en ? 'Done · ' : '已') + title;
    case 'error':
      return title + (en ? ' failed' : ' 失败');
    default:
      return title;
  }
}

export function groupTitle(
  rows: ToolCall[],
  density: ToolDensity,
  en: boolean,
) {
  const first = rows[0].flow!;
  if (density !== 'detailed' && first.purpose) return first.purpose;
  const count = rows.length;
  if (
    density !== 'detailed' &&
    first.groupKey &&
    rows.some((row) => familyOf(row.flow?.kind) !== familyOf(first.kind))
  )
    return en ? count + ' tool calls' : '调用工具 ' + count + ' 次';
  const label =
    first.kind === 'glob' || first.kind === 'grep'
      ? ['查找相关文件', 'Find files']
      : first.kind === 'read'
        ? ['读取文件', 'Read files']
        : first.kind === 'edit'
          ? ['编辑文件', 'Edit files']
          : first.kind === 'app'
            ? ['操作', 'Control']
            : (actions[first.kind] ?? ['调用工具', 'Use tools']);
  return (
    label[Number(en)] +
    (first.scope ? ' ' + first.scope : '') +
    ' ' +
    count +
    (en ? ' calls' : ' 次')
  );
}
