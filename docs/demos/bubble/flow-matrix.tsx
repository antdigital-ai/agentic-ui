import type { ToolDensity } from '@ant-design/agentic-ui';
import { Button, Flex, Input, Segmented, Select, Switch, theme } from '@ant-design/agentic-ui/Primitives';
import React, { useEffect, useRef, useState } from 'react';
import { FlowIcon } from '../../../src/ConversationFlow/FlowIcon';
import { useHeightMotion } from '../../../src/ConversationFlow/motion';
import { groups } from './flow-matrix/catalog';
import { Decisions } from './flow-matrix/Decisions';
import { Errors } from './flow-matrix/Errors';
import { Results } from './flow-matrix/Results';
import { Turn } from './flow-matrix/Turn';

const entries = groups.flatMap((group, index) =>
  group.examples.map((example) => ({ ...example, group: index })),
);
const views = [Turn, Decisions, Results, Results, Errors];
const combinations = new Set([
  'tool-group',
  'group-commands',
  'group-reads',
  'group-edits',
  'group-searches',
  'subagent-calls',
]);
const densityOptions: { label: string; value: ToolDensity }[] = [
  { label: '详细', value: 'detailed' },
  { label: '均衡', value: 'balanced' },
  { label: '精简', value: 'compact' },
];

export default function Matrix() {
  const { token } = theme.useToken();
  const [index, setIndex] = useState(() =>
    entries.findIndex((e) => e.id === 'tool-group'),
  );
  const [state, setState] = useState(2);
  const [compare, setCompare] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  const [compact, setCompact] = useState(false);
  useEffect(() => {
    if (!container.current || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(([box]) =>
      setCompact(box.contentRect.width < 640),
    );
    observer.observe(container.current);
    return () => observer.disconnect();
  }, []);
  const [variant, setVariant] = useState(0);
  const [query, setQuery] = useState('');
  const [details, setDetails] = useState(false);
  const [density, setDensity] = useState<ToolDensity>('balanced');
  const [revision, reset] = useState(0);
  const example = entries[index];
  const { group, id, states, variants } = example;
  const previewRef = useHeightMotion<HTMLDivElement>(
    [id, state, variant, revision, details, compare, density].join('/'),
  );
  const View = views[group];
  const choose = (next: number) => {
    setIndex(next);
    setVariant(0);
    const target = entries[next];
    setDensity(target.id === 'tool-group' ? 'balanced' : 'detailed');
    setState(
      target.states?.includes('展开过程') &&
        !['model-fallback', 'model-retry'].includes(target.id)
        ? 2
        : 0,
    );
    setCompare(false);
    setDetails(false);
    setQuery('');
  };
  const items = entries.filter((entry) =>
    query
      ? (entry.name + ' ' + entry.id)
          .toLowerCase()
          .includes(query.trim().toLowerCase())
      : entry.group === group,
  );
  const border = '1px solid ' + token.colorBorderSecondary;
  useEffect(() => {
    const active = container.current?.querySelector<HTMLElement>(
      '[data-example][aria-current=true]',
    );
    const list = active?.parentElement;
    if (active && list) {
      const y =
        active.getBoundingClientRect().top - list.getBoundingClientRect().top;
      if (y < 0 || y + active.offsetHeight > list.clientHeight)
        list.scrollTop += y - list.clientHeight / 2;
    }
  }, [index, compact, query]);
  return (
    <Flex
      ref={container}
      vertical
      gap={16}
      data-matrix="components"
      style={{ minWidth: 0, color: token.colorText, fontSize: token.fontSize }}
    >
      <Flex wrap align="center" gap={8}>
        {groups.map((g, i) => (
          <Button
            key={g.name}
            aria-pressed={i === group}
            type={i === group ? 'primary' : 'default'}
            onClick={() =>
              choose(entries.findIndex((item) => item.group === i))
            }
          >
            {g.name} <span style={{ opacity: 0.75 }}>{g.examples.length}</span>
          </Button>
        ))}
      </Flex>
      <Flex wrap gap={16} align="flex-start">
        {compact ? (
          <Select
            showSearch
            style={{ width: '100%' }}
            aria-label="查找组件"
            value={index}
            onChange={choose}
            filterOption={(value, option) =>
              !!option?.search?.includes(value.toLowerCase())
            }
            options={entries.map((e, value) => ({
              value,
              label: e.name,
              search: (e.name + ' ' + e.id).toLowerCase(),
            }))}
          />
        ) : (
          <Flex vertical gap={8} style={{ flex: '1 1 178px', minWidth: 0 }}>
            <Input
              allowClear
              prefix={<FlowIcon name="search" />}
              aria-label="查找组件"
              placeholder="查找全部组件"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <div
              style={{
                maxHeight: 'min(48vh,420px)',
                overflowY: 'auto',
                scrollbarWidth: 'thin',
                borderBottom: border,
                paddingBlockEnd: 8,
              }}
              data-matrix="list"
            >
              {items.map((entry) => (
                <Button
                  block
                  type={entry === example ? 'link' : 'text'}
                  aria-current={entry === example}
                  data-example={entry.id}
                  key={entry.id}
                  style={{
                    justifyContent: 'flex-start',
                    textAlign: 'start',
                    paddingInline: 8,
                    height: 'auto',
                    minHeight: 32,
                    whiteSpace: 'normal',
                    background:
                      entry === example ? token.colorPrimaryBg : undefined,
                  }}
                  onClick={() => choose(entries.indexOf(entry))}
                >
                  {entry.name}
                </Button>
              ))}
              {!items.length && <small>没有匹配的组件</small>}
            </div>
          </Flex>
        )}
        <Flex
          vertical
          gap={16}
          style={{ flex: '3 1 440px', minWidth: 0, maxWidth: '100%' }}
        >
          <Flex wrap align="center" gap={4}>
            <strong style={{ fontSize: 16, flex: '1 1 110px' }}>
              {example.name}
            </strong>
            <Button
              size="small"
              aria-label="上一个组件"
              icon={<FlowIcon name="left" />}
              disabled={index === 0}
              onClick={() => choose(index - 1)}
            />
            <small style={{ fontVariantNumeric: 'tabular-nums' }}>
              {index + 1} / {entries.length}
            </small>
            <Button
              size="small"
              aria-label="下一个组件"
              icon={<FlowIcon name="right" />}
              disabled={index === entries.length - 1}
              onClick={() => choose(index + 1)}
            />
            <Button
              size="small"
              aria-label="重新体验本例"
              title="重新体验"
              icon={<FlowIcon name="retry" />}
              onClick={() => reset((v) => v + 1)}
            />
          </Flex>
          {variants && (
            <Select
              aria-label="组件变体"
              value={variant}
              onChange={setVariant}
              options={variants.map((label, value) => ({ label, value }))}
              style={{ width: '100%' }}
            />
          )}
          {combinations.has(id) && (
            <Segmented<ToolDensity>
              aria-label="工具展示密度"
              options={densityOptions}
              value={density}
              onChange={setDensity}
            />
          )}
          {states && (
            <Flex align="center" wrap gap={4}>
              {states.map((name, i) => (
                <Button
                  key={name}
                  size="small"
                  type={!compare && i === state ? 'primary' : 'default'}
                  aria-pressed={!compare && i === state}
                  onClick={() => {
                    setState(i);
                    setCompare(false);
                  }}
                >
                  {name}
                </Button>
              ))}
              <Button
                size="small"
                type={compare ? 'primary' : 'default'}
                aria-pressed={compare}
                onClick={() => setCompare(!compare)}
              >
                对照
              </Button>
              {group === 0 && (compare || state === 2 || state === 4) && (
                <label style={{ marginInlineStart: 'auto' }}>
                  <Switch
                    size="small"
                    checked={details}
                    onChange={setDetails}
                  />{' '}
                  看详情
                </label>
              )}
            </Flex>
          )}
          <div
            ref={previewRef}
            style={{
              display: 'grid',
              alignContent: 'start',
              gap: 12,
              gridTemplateColumns:
                'repeat(auto-fit,minmax(min(100%,300px),1fr))',
            }}
          >
            {(compare && states ? states.map((_, i) => i) : [state]).map(
              (current) => (
                <div
                  key={[id, current, variant, revision, details].join('-')}
                  data-matrix-preview={id}
                  style={{
                    border,
                    borderRadius: token.borderRadiusLG,
                    padding: compact ? token.paddingSM : token.padding,
                    minWidth: 0,
                    background: token.colorBgContainer,
                    overflowWrap: 'anywhere',
                  }}
                >
                  {compare && (
                    <strong
                      style={{
                        display: 'block',
                        paddingBottom: 12,
                        color: token.colorTextSecondary,
                      }}
                    >
                      {states?.[current]}
                    </strong>
                  )}
                  <View
                    id={id}
                    state={current}
                    variant={variant}
                    details={details}
                    density={density}
                  />
                </div>
              ),
            )}
          </div>
          <small style={{ color: token.colorTextSecondary }}>
            {
              [
                'Bubble / ToolUseBar',
                'FlowDecisionCard / ToolUseBar',
                'Bubble',
                'Bubble / ToolUseBar',
                'FlowNotice / MarkdownInputField',
              ][group]
            }{' '}
            · {id}
          </small>
        </Flex>
      </Flex>
    </Flex>
  );
}
