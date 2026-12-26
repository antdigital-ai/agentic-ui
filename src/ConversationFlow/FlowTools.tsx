import React, { useEffect, useMemo, useState } from 'react';
import { useRefFunction } from '../Hooks/useRefFunction';
import type { ToolCall, ToolUseBarProps } from '../ToolUseBar';
import { isNestedControl } from '../ToolUseBar/isNestedControl';
import { ActionList, FlowDecisionCard, isApproval } from './Actions';
import { Counts, RetryAction, ToolDetails, ToolProgress } from './Details';
import { FlowIcon, type FlowIconName } from './FlowIcon';
import { FlowFold, useHeightMotion, useMotionDisabled } from './motion';
import { useFlowStyle } from './style';
import type { FlowDecision, FlowStep } from './types';
import {
  groupTitle,
  groupTools,
  previewKinds,
  toolTitle,
  useEnglish,
  visibleTool,
} from './utils';

const toolIcons: Record<FlowStep['kind'], FlowIconName> = {
  goal: 'goal',
  receipt: 'done',
  branch: 'branch',
  loop: 'loop',
  model: 'swap',
  retry: 'retry',
  compact: 'compact',
  skill: 'skill',
  presentation: 'presentation',
  read: 'read',
  command: 'command',
  edit: 'edit',
  app: 'app',
  browser: 'globe',
  fetch: 'globe',
  search: 'search',
  glob: 'search',
  grep: 'search',
  mind: 'search',
  agent: 'assistant',
  member: 'assistant',
  thinking: 'thinking',
  plan: 'plan',
  'view-images': 'image',
  'generate-image': 'image',
  'generate-video': 'video',
  tool: 'tool',
  message: 'comment',
  background: 'group',
  notice: 'info',
};

function leadingIcon(rows: ToolCall[], running: boolean) {
  const first = rows[0];
  if (running && first.flow?.kind !== 'member')
    return <FlowIcon name={rows.length > 1 ? 'group' : 'loading'} />;
  const target = rows.find((row) => row.icon)?.icon;
  if (target) return target;
  let chosen = first;
  const rank = (kind?: string) =>
    kind === 'edit'
      ? 0
      : kind === 'command'
        ? 1
        : kind === 'thinking'
          ? 4
          : ['read', 'search', 'glob', 'grep', 'mind', 'fetch'].includes(
                kind ?? '',
              )
            ? 3
            : 2;
  for (const row of rows)
    if (rank(row.flow?.kind) < rank(chosen.flow?.kind)) chosen = row;
  return <FlowIcon name={toolIcons[chosen.flow?.kind ?? 'tool']} />;
}

function editCounts(rows: ToolCall[]) {
  let added = 0;
  let removed = 0;
  for (const { flow } of rows) {
    if (flow?.kind !== 'edit' || !flow.change) return;
    added += flow.change.added;
    removed += flow.change.removed;
  }
  return { added, removed };
}

function titleFor(tool: ToolCall, en: boolean) {
  return (
    toolTitle(tool, en) ?? (
      <>
        {tool.toolName} {tool.toolTarget}
      </>
    )
  );
}

function usePreviewIndex(count: number, disabled: boolean, loop: boolean) {
  const [index, setIndex] = useState(0);
  const current = loop ? index % count : Math.min(index, count - 1);
  const playing = !disabled && count > 1 && (loop || current < count - 1);
  useEffect(() => {
    if (!playing) return;
    let timer: ReturnType<typeof setInterval> | undefined;
    const schedule = () => {
      clearInterval(timer);
      if (!document.hidden) {
        timer = setInterval(
          () => {
            setIndex((i) =>
              loop ? (i + 1) % count : Math.min(i + 1, count - 1),
            );
          },
          loop ? 2300 : 2000,
        );
      }
    };
    schedule();
    document.addEventListener('visibilitychange', schedule);
    return () => {
      document.removeEventListener('visibilitychange', schedule);
      clearInterval(timer);
    };
  }, [count, playing, loop]);
  return current;
}

function Latest({ rows, disabled }: { rows: ToolCall[]; disabled: boolean }) {
  const en = useEnglish();
  const current =
    rows.length - 1 - usePreviewIndex(rows.length, disabled, true);
  return (
    <div data-flow="latest">
      {rows.map((item, i) => (
        <div key={item.id} data-flow="row" aria-hidden={current !== i}>
          <span data-flow="icon">
            {leadingIcon([item], item.status === 'loading')}
          </span>
          <span data-flow="title">{titleFor(item, en)}</span>
        </div>
      ))}
    </div>
  );
}

function FetchTicker({
  sources,
  disabled,
}: {
  sources: NonNullable<FlowStep['sources']>;
  disabled: boolean;
}) {
  const item = sources[usePreviewIndex(sources.length, disabled, false)];
  return <small>{item?.summary ?? item?.title}</small>;
}

export function FlowTools(props: ToolUseBarProps) {
  const {
    tools = [],
    density = 'balanced',
    history,
    expandedKeys,
    defaultExpandedKeys,
    onExpandedKeysChange,
    disableAnimation,
  } = props;
  const prefixCls = useFlowStyle();
  const [overrides, setOverrides] = useState(new Map<string, boolean>());
  const [results, setResults] = useState(
    new Map<string, NonNullable<FlowDecision['result']>>(),
  );
  const [active, setActive] = useState(props.defaultActiveKeys ?? []);
  const activeKeys = props.activeKeys ?? active;
  const activeSet = props.onActiveKeysChange ? new Set(activeKeys) : undefined;
  const groups = useMemo(() => groupTools(tools, density), [tools, density]);
  const disabled = useMotionDisabled(disableAnimation);
  const listRef = useHeightMotion<HTMLDivElement>(
    [density, tools.length, results.size, tools[tools.length - 1]?.status].join(
      '/',
    ),
    !history && !disabled,
  );
  const openKeys = new Set(expandedKeys ?? defaultExpandedKeys);
  if (!expandedKeys) {
    if (!defaultExpandedKeys && !history) {
      for (const { flow, id, status } of tools) {
        if (!flow) continue;
        if (
          (status === 'success' && previewKinds.has(flow.kind)) ||
          (flow.kind === 'plan' && status !== 'success') ||
          (density === 'detailed' &&
            (flow.kind === 'command' || flow.kind === 'edit'))
        )
          openKeys.add(id);
      }
    }
    overrides.forEach((open, id) =>
      open ? openKeys.add(id) : openKeys.delete(id),
    );
  }
  const toggle = useRefFunction((id: string, open: boolean) => {
    const keys = new Set(openKeys);
    if (open) keys.add(id);
    else keys.delete(id);
    if (!expandedKeys) setOverrides((prev) => new Map(prev).set(id, open));
    onExpandedKeysChange?.([...keys], !open && openKeys.has(id) ? [id] : []);
  });
  const changeActive = useRefFunction((id: string) => {
    const keys = activeKeys.includes(id)
      ? activeKeys.filter((key) => key !== id)
      : [...activeKeys, id];
    setActive(keys);
    props.onActiveKeysChange?.(keys);
  });
  const resolve = useRefFunction<
    NonNullable<ToolUseBarProps['onDecisionChange']>
  >((id, value) => {
    setResults((prev) => new Map(prev).set(id, value));
    props.onDecisionChange?.(id, value);
  });

  // Pass each child only its own state. A streamed update can replace the
  // group array while keeping all previously completed tools intact.
  function renderRow(first: ToolCall, group?: ToolCall[]): React.ReactElement {
    const id = group ? 'group:' + first.id : first.id;
    return (
      <FlowRow
        key={id}
        id={id}
        first={first}
        group={group}
        renderChild={group ? renderRow : undefined}
        density={density}
        history={history}
        disabled={disabled}
        disableAnimation={disableAnimation}
        expanded={openKeys.has(id)}
        active={activeSet?.has(id)}
        savedResult={results.get(id)}
        onToolClick={props.onToolClick}
        onToggle={toggle}
        onActiveChange={changeActive}
        onResult={resolve}
      />
    );
  }
  return (
    <div
      ref={listRef}
      className={prefixCls}
      data-flow="stack"
      data-history={history || undefined}
      data-motion={!disableAnimation}
    >
      {groups.map((rows) =>
        renderRow(rows[0], rows.length > 1 ? rows : undefined),
      )}
    </div>
  );
}

interface FlowRowProps {
  id: string;
  first: ToolCall;
  group?: ToolCall[];
  renderChild?: (tool: ToolCall) => React.ReactNode;
  density: NonNullable<ToolUseBarProps['density']>;
  history?: boolean;
  disabled: boolean;
  disableAnimation?: boolean;
  expanded: boolean;
  active?: boolean;
  savedResult?: FlowDecision['result'];
  onToolClick?: ToolUseBarProps['onToolClick'];
  onToggle: (id: string, open: boolean) => void;
  onActiveChange: (id: string) => void;
  onResult: NonNullable<ToolUseBarProps['onDecisionChange']>;
}

const FlowRow = React.memo(function FlowRow({
  id,
  first,
  group,
  renderChild,
  density,
  history,
  disabled,
  disableAnimation,
  expanded,
  active,
  savedResult,
  onToolClick,
  onToggle,
  onActiveChange,
  onResult,
}: FlowRowProps) {
  const en = useEnglish();
  const rows = group ?? [first];
  const grouped = !!group;
  const step = first.flow;
  const { kind, decision, sources, change, tasks } = step ?? {};
  const result = decision?.result ?? savedResult;
  const waiting = decision && isApproval(decision.type) && !result && !history;
  const rejected = result?.action === 'reject';
  const running =
    !history &&
    !waiting &&
    !rejected &&
    rows.some((row) => row.status === 'loading');
  const failed = !rejected && rows.some((row) => row.status === 'error');
  const counts = grouped ? editCounts(rows) : change;
  const latest = rows[rows.length - 1];
  if (!visibleTool(first, history)) return null;
  if (kind === 'message' || first.type === 'summary')
    return <div>{first.content ?? first.toolTarget}</div>;
  const card = decision && !(history && isApproval(decision.type)) && (
    <FlowDecisionCard
      decision={{ ...decision, result }}
      history={history}
      onResult={(value) => {
        onResult(id, value);
        if (isApproval(decision.type)) onToggle(id, false);
      }}
    />
  );
  if (decision && !isApproval(decision.type)) return <>{card}</>;
  const displayTool: ToolCall =
    rejected || (waiting && first.status === 'loading')
      ? { ...first, status: 'idle' }
      : first;
  const hasDetails = !!(
    rejected ||
    grouped ||
    first.content ||
    first.errorMessage ||
    (failed && step?.onRetry && !history) ||
    step?.command ||
    step?.output !== undefined ||
    change?.diff ||
    sources ||
    step?.media?.length ||
    tasks?.length
  );
  const open = hasDetails && expanded;
  const interactive = hasDetails || !!onToolClick || active !== undefined;
  const activate = () => {
    if (!grouped) onToolClick?.(id);
    if (hasDetails) onToggle(id, !open);
    else if (active !== undefined) onActiveChange(id);
  };
  const title = grouped
    ? groupTitle(rows, density, en)
    : titleFor(displayTool, en);
  if (step?.kind === 'plan' && tasks) {
    const completed = tasks.filter((task) => task.status === 'done').length;
    return (
      <div data-flow="plan" data-testid={first.testId ?? 'ToolUserItem'}>
        <div data-flow="row">
          <button
            type="button"
            data-testid="tool-user-item-tool-bar"
            aria-expanded={open}
            onClick={activate}
          >
            <FlowIcon name="plan" />
            <span data-flow="title">{title}</span>
            <span>
              {completed}/{tasks.length}
            </span>
            <FlowIcon name="right" />
          </button>
          {failed && !history && step.onRetry && <RetryAction tool={first} />}
        </div>
        <FlowFold open={open} disabled={disabled}>
          <div data-flow="tasks">
            <ToolDetails tool={first} history={history} />
          </div>
        </FlowFold>
        {!history && <ActionList actions={step.actions} />}
      </div>
    );
  }
  return (
    <div
      data-testid={grouped ? undefined : (first.testId ?? 'ToolUserItem')}
      data-flow="step"
      data-kind={kind}
    >
      <div
        data-flow="row"
        data-running={running}
        data-failed={failed}
        data-testid="tool-user-item-tool-bar"
        role={interactive ? 'button' : undefined}
        tabIndex={interactive ? 0 : undefined}
        aria-expanded={hasDetails ? open : undefined}
        aria-pressed={hasDetails ? undefined : active}
        onClick={(event) => {
          if (!interactive || isNestedControl(event)) return;
          activate();
        }}
        onKeyDown={(event) => {
          if (
            !interactive ||
            event.target !== event.currentTarget ||
            event.defaultPrevented ||
            event.nativeEvent.isComposing ||
            !['Enter', ' '].includes(event.key)
          )
            return;
          event.preventDefault();
          if (!event.repeat) activate();
        }}
      >
        <span data-flow="icon" aria-hidden="true">
          <span>{leadingIcon(rows, running)}</span>
          {hasDetails && <FlowIcon name="right" />}
        </span>
        <span
          data-flow="title"
          title={
            typeof title === 'string'
              ? title
              : typeof first.toolTarget === 'string'
                ? first.toolTarget
                : undefined
          }
        >
          {title}
        </span>
        {rejected && (
          <small data-flow="declined">
            {en ? '(declined)' : '（用户已拒绝）'}
          </small>
        )}
        {counts && <Counts added={counts.added} removed={counts.removed} />}
        {!grouped && sources && (
          <span data-flow="sites">
            {sources.slice(0, 4).map(
              (item, i) =>
                item.icon && (
                  <span key={i} data-flow="icon">
                    {item.icon}
                  </span>
                ),
            )}
          </span>
        )}
        {!grouped && tasks && (
          <small>
            {tasks.filter((task) => task.status === 'done').length}/
            {tasks.length}
          </small>
        )}
        {!grouped && first.time}
        {failed && (grouped || !toolTitle(first, en)) && (
          <small>{en ? 'Failed' : '失败'}</small>
        )}
      </div>
      {grouped && density === 'balanced' && (
        <FlowFold open={!open && running} disabled={disabled}>
          <Latest
            key={latest.id}
            rows={rows.slice(-3)}
            disabled={disabled || open || !running}
          />
        </FlowFold>
      )}
      {!open && density === 'detailed' && (
        <>
          {grouped && (kind === 'command' || kind === 'app') && (
            <small>{latest.flow?.command ?? titleFor(latest, en)}</small>
          )}
          {kind === 'thinking' && typeof first.content === 'string' && (
            <small>{first.content.trim().split(/\n+/).pop()}</small>
          )}
          {kind === 'fetch' &&
          running &&
          sources?.length &&
          !disableAnimation ? (
            <FetchTicker sources={sources} disabled={disabled} />
          ) : null}
        </>
      )}
      {hasDetails && (
        <FlowFold open={open} disabled={disabled}>
          {() => (
            <div data-flow="detail">
              {rejected && (
                <small>
                  {en ? 'Approval declined' : '审批结果 · 用户已拒绝'}
                </small>
              )}
              {renderChild ? (
                rows.map((row) => renderChild(row))
              ) : (
                <ToolDetails tool={displayTool} history={history} />
              )}
            </div>
          )}
        </FlowFold>
      )}
      {!grouped && (
        <>
          {!waiting && !rejected && !history && <ToolProgress tool={first} />}
          {card && !result && <div data-flow="detail">{card}</div>}
          <ActionList actions={history ? undefined : step?.actions} />
        </>
      )}
    </div>
  );
});
