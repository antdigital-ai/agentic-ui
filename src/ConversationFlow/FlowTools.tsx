import React, { useState } from 'react';
import type { ToolCall, ToolUseBarProps } from '../ToolUseBar';
import { isNestedControl } from '../ToolUseBar/isNestedControl';
import { ActionList, FlowDecisionCard, isApproval } from './Actions';
import { Counts, RetryAction, ToolDetails, ToolProgress } from './Details';
import { FlowIcon, type FlowIconName } from './FlowIcon';
import { FlowFold, useHeightMotion } from './motion';
import { useFlowStyle } from './style';
import type { FlowDecision, FlowStep } from './types';
import {
  groupTitle,
  groupTools,
  previewKinds,
  toolTitle,
  useClock,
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

function titleFor(tool: ToolCall, en: boolean) {
  return (
    toolTitle(tool, en) ?? (
      <>
        {tool.toolName} {tool.toolTarget}
      </>
    )
  );
}

function Latest({ rows, disabled }: { rows: ToolCall[]; disabled?: boolean }) {
  const en = useEnglish();
  const [index, setIndex] = useState(0);
  React.useEffect(() => {
    if (
      disabled ||
      rows.length < 2 ||
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    )
      return;
    const timer = setInterval(
      () => setIndex((i) => (i + 1) % rows.length),
      2300,
    );
    return () => clearInterval(timer);
  }, [disabled, rows.length]);
  const current = rows.length - 1 - (index % rows.length);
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
}: {
  sources: NonNullable<FlowStep['sources']>;
}) {
  const [start] = useState(Date.now);
  const now = useClock(true);
  const item =
    sources[Math.min(sources.length - 1, Math.floor((now - start) / 2000))];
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
  const en = useEnglish();
  const [overrides, setOverrides] = useState(new Map<string, boolean>());
  const [results, setResults] = useState(
    new Map<string, NonNullable<FlowDecision['result']>>(),
  );
  const [active, setActive] = useState(props.defaultActiveKeys ?? []);
  const activeKeys = props.activeKeys ?? active;
  const groups = groupTools(tools, density);
  const listRef = useHeightMotion<HTMLDivElement>(
    [density, tools.length, results.size, tools[tools.length - 1]?.status].join(
      '/',
    ),
    !history && !disableAnimation,
  );
  const openKeys = new Set(expandedKeys ?? defaultExpandedKeys);
  const groupId = (tool: ToolCall) => 'group:' + tool.id;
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
  function toggle(id: string, open: boolean) {
    const keys = new Set(openKeys);
    if (open) keys.add(id);
    else keys.delete(id);
    if (!expandedKeys) setOverrides((prev) => new Map(prev).set(id, open));
    onExpandedKeysChange?.([...keys], !open && openKeys.has(id) ? [id] : []);
  }

  function renderRows(rows: ToolCall[]): React.ReactNode {
    const first = rows[0];
    const grouped = rows.length > 1;
    const step = first.flow;
    const { kind, decision, sources, change, tasks } = step ?? {};
    const id = grouped ? groupId(first) : first.id;
    const result = decision?.result ?? results.get(id);
    const waiting =
      decision && isApproval(decision.type) && !result && !history;
    const rejected = result?.action === 'reject';
    const running =
      !history &&
      !waiting &&
      !rejected &&
      rows.some((row) => row.status === 'loading');
    const failed = !rejected && rows.some((row) => row.status === 'error');
    const latest = rows[rows.length - 1];
    if (!visibleTool(first, history)) return null;
    if (kind === 'message' || first.type === 'summary')
      return <div key={id}>{first.content ?? first.toolTarget}</div>;
    const card = decision && !(history && isApproval(decision.type)) && (
      <FlowDecisionCard
        decision={{ ...decision, result }}
        history={history}
        onResult={(value) => {
          setResults((prev) => new Map(prev).set(id, value));
          props.onDecisionChange?.(id, value);
          if (isApproval(decision.type)) toggle(id, false);
        }}
      />
    );
    if (decision && !isApproval(decision.type))
      return <React.Fragment key={id}>{card}</React.Fragment>;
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
    const open = hasDetails && openKeys.has(id);
    const interactive =
      hasDetails || !!props.onToolClick || !!props.onActiveKeysChange;
    const activate = () => {
      if (!grouped) props.onToolClick?.(id);
      if (hasDetails) toggle(id, !open);
      else if (props.onActiveKeysChange) {
        const keys = activeKeys.includes(id)
          ? activeKeys.filter((key) => key !== id)
          : [...activeKeys, id];
        setActive(keys);
        props.onActiveKeysChange(keys);
      }
    };
    const title = grouped
      ? groupTitle(rows, density, en)
      : titleFor(displayTool, en);
    if (step?.kind === 'plan' && tasks) {
      const completed = tasks.filter((task) => task.status === 'done').length;
      return (
        <div
          key={id}
          data-flow="plan"
          data-testid={first.testId ?? 'ToolUserItem'}
        >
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
          <FlowFold open={open}>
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
        key={id}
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
          aria-pressed={
            !hasDetails && props.onActiveKeysChange
              ? activeKeys.includes(id)
              : undefined
          }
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
          {!grouped && change && <Counts {...change} />}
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
          <FlowFold open={!open && running}>
            <Latest
              key={latest.id}
              rows={rows.slice(-3)}
              disabled={disableAnimation}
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
              <FetchTicker sources={sources} />
            ) : null}
          </>
        )}
        {hasDetails && (
          <FlowFold open={open}>
            {() => (
              <div data-flow="detail">
                {rejected && (
                  <small>
                    {en ? 'Approval declined' : '审批结果 · 用户已拒绝'}
                  </small>
                )}
                {grouped ? (
                  rows.map((row) => renderRows([row]))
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
  }
  return (
    <div
      ref={listRef}
      className={prefixCls}
      data-flow="stack"
      data-motion={!disableAnimation}
    >
      {groups.map(renderRows)}
    </div>
  );
}
