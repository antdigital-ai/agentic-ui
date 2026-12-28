import copy from 'copy-to-clipboard';
import React, { useEffect, useRef, useState } from 'react';
import { useCopied } from '../Hooks/useCopied';
import { Button, Dropdown, Input, Result } from '../Primitives';
import useId from '../Primitives/useId';
import { FlowIcon } from './FlowIcon';
import { useFlowStyle } from './style';
import type { FlowAction, FlowDecision, FlowNoticeProps } from './types';
import { useClock, useEnglish } from './utils';

export function CopyAction({ text }: { text: string }) {
  const en = useEnglish();
  const { copied, setCopied } = useCopied(3000);
  const label = copied ? (en ? 'Copied' : '已复制') : en ? 'Copy' : '复制';
  return (
    <Button
      size="small"
      type="text"
      title={label}
      aria-label={label}
      icon={<FlowIcon name={copied ? 'check' : 'copy'} size={14} />}
      onClick={() => {
        if (copy(text)) setCopied();
      }}
    />
  );
}

export function useAction() {
  const en = useEnglish();
  const lock = useRef(false);
  const [pending, setPending] = useState('');
  const [error, setError] = useState('');
  async function run(key: string, handler: () => void | Promise<void>) {
    if (lock.current) return;
    lock.current = true;
    setPending(key);
    setError('');
    try {
      await handler();
      return true;
    } catch (reason) {
      setError(
        (reason instanceof Error && reason.message) ||
          (en ? 'Action failed. Try again.' : '操作失败，请重试'),
      );
      return false;
    } finally {
      lock.current = false;
      setPending('');
    }
  }
  return {
    run,
    pending,
    error: error ? <span role="alert">{error}</span> : null,
  };
}

export function ActionList({ actions }: { actions?: FlowAction[] }) {
  const { run, pending, error } = useAction();
  const en = useEnglish();
  const [receipt, setReceipt] = useState<React.ReactNode>();
  if (!actions?.length) return null;
  const primary = actions.find((action) => action.primary);
  const ordered = primary
    ? [...actions.filter((item) => item !== primary), primary]
    : actions;
  const overflow = ordered.length > 3 ? ordered.slice(0, -2) : [];
  const invoke = async (action: FlowAction) => {
    if (await run(action.key, action.onClick)) setReceipt(action.receipt);
  };
  return (
    <div data-flow="actions">
      {error}
      {receipt ?? (
        <>
          {!!overflow.length && (
            <Dropdown
              disabled={!!pending}
              trigger={['click']}
              menu={{
                items: overflow.map((action) => ({
                  key: action.key,
                  label: action.label,
                  icon: action.icon,
                  onClick: () => invoke(action),
                })),
              }}
            >
              <Button size="small">{en ? 'More' : '更多'}</Button>
            </Dropdown>
          )}
          {ordered.slice(overflow.length).map((action) => (
            <Button
              key={action.key}
              icon={action.icon}
              size="small"
              type={primary === action ? 'primary' : 'default'}
              loading={pending === action.key}
              disabled={!!pending}
              onClick={() => invoke(action)}
            >
              {action.label}
            </Button>
          ))}
        </>
      )}
    </div>
  );
}

export function FlowNotice({
  title,
  description,
  severity = 'error',
  variant = 'card',
  actions,
  history,
  until,
  duration = 3000,
}: FlowNoticeProps) {
  const prefixCls = useFlowStyle();
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    setHidden(false);
    if (variant !== 'toast') return;
    const timer = setTimeout(() => setHidden(true), duration);
    return () => clearTimeout(timer);
  }, [description, variant, duration]);
  const now = useClock(!hidden && until != null && until > Date.now());
  if (hidden || (until != null && now >= until)) return null;
  const seconds = until == null ? 0 : Math.ceil((until - now) / 1000);
  const buttons = history ? null : <ActionList actions={actions} />;
  if (variant === 'section')
    return (
      <div className={prefixCls}>
        <Result
          status={severity}
          icon={<FlowIcon name={severity} size={48} />}
          title={title}
          subTitle={description}
          extra={buttons}
        />
      </div>
    );
  return (
    <div
      className={prefixCls}
      data-notice={variant}
      data-severity={severity}
      role={severity === 'error' ? 'alert' : 'status'}
    >
      {variant === 'card' && <FlowIcon name={severity} />}
      <div>
        {title && <strong>{title}</strong>}
        <div>
          {seconds > 0 && (
            <time>
              {String(Math.floor(seconds / 60)).padStart(2, '0')}:
              {String(seconds % 60).padStart(2, '0')}{' '}
            </time>
          )}
          {description}
          {variant === 'toast' && typeof description === 'string' && (
            <CopyAction text={description} />
          )}
        </div>
      </div>
      {buttons}
    </div>
  );
}

export function isApproval(type: FlowDecision['type']) {
  return ['command', 'video', 'website', 'app', 'tool'].includes(type);
}

export interface FlowDecisionCardProps {
  decision: FlowDecision;
  history?: boolean;
  onResult?: (result: NonNullable<FlowDecision['result']>) => void;
}

function optionLetter(index: number): string {
  const letter = String.fromCharCode(65 + (index % 26));
  return index < 26
    ? letter
    : optionLetter(Math.floor(index / 26) - 1) + letter;
}

export function FlowDecisionCard({
  decision,
  history,
  onResult,
}: FlowDecisionCardProps) {
  const { type, title, description, options, actions, onDecision } = decision;
  const prefixCls = useFlowStyle();
  const en = useEnglish();
  const [choice, setChoice] = useState<number>();
  const questionId = useId();
  const [text, setText] = useState('');
  const [local, setLocal] = useState<FlowDecision['result']>();
  const result = decision.result ?? local;
  const { run, pending, error } = useAction();
  const question = type === 'question';
  const customLabel = en
    ? 'Custom answer, Shift+Enter for a new line'
    : '输入自定义答案，Shift+Enter 换行';
  const plan = type === 'plan';
  const approval = isApproval(type);
  const answer = choice === undefined ? text.trim() : options?.[choice];
  const buttons: [string, string][] = question
    ? [
        ['skip', en ? 'Skip' : '跳过'],
        ['answer', en ? 'Send' : '发送'],
      ]
    : type === 'plan'
      ? [
          ['discard', en ? 'Discard' : '放弃'],
          ['execute', en ? 'Run plan' : '执行计划'],
        ]
      : type === 'tool'
        ? [
            ['reject', en ? 'Reject' : '拒绝'],
            ['allow', en ? 'Allow once' : '允许本次'],
          ]
        : type === 'video'
          ? [
              ['reject', en ? 'Reject' : '拒绝'],
              ['allow', en ? 'Generate' : '确认生成'],
            ]
          : approval
            ? [
                ['reject', en ? 'Reject' : '拒绝'],
                ['always', en ? 'Always allow' : '始终允许'],
                ['allow', en ? 'Allow once' : '允许本次'],
              ]
            : type === 'recommendation'
              ? [
                  ['skip', en ? 'Skip' : '跳过'],
                  ['add', en ? 'Add' : '添加'],
                ]
              : [
                  ['cancel', en ? 'Cancel' : '取消'],
                  ['connect', en ? 'Connect' : '连接'],
                ];
  async function submit(key: string) {
    if (!onDecision || pending || (key === 'answer' && !answer)) return;
    const value = key === 'answer' ? answer : undefined;
    if (await run(key, () => onDecision(key, value))) {
      const next = { action: key, answer: value };
      setLocal(next);
      onResult?.(next);
    }
  }
  if ((result || history) && approval) return null;
  const receipts: Record<string, string> = en
    ? {
        skip: 'Skipped',
        cancel: 'Cancelled',
        connect: 'Connected',
        execute: 'Confirmed',
        discard: 'Discarded',
        add: 'Added',
      }
    : {
        skip: '已跳过',
        cancel: '已取消',
        connect: '已连接',
        execute: '已确认',
        discard: '已放弃',
        add: '已添加',
      };
  const record =
    result?.receipt ??
    result?.answer ??
    (result && receipts[result.action]) ??
    (en ? 'No answer' : '无回答');
  if (question && (result || history))
    return (
      <details className={prefixCls} data-flow="card">
        <summary data-flow="summary">
          <FlowIcon name="right" />
          {en ? 'Clarification' : '问题澄清'} · {record}
        </summary>
        {title}
        <div>{record}</div>
      </details>
    );
  const side =
    type === 'recommendation' || type === 'connection' || type === 'system';
  return (
    <div
      className={prefixCls}
      data-flow="card"
      data-side={side}
      tabIndex={(approval || plan) && !history && !result ? 0 : undefined}
      onKeyDown={(event) => {
        if (
          history ||
          actions ||
          result ||
          event.nativeEvent.isComposing ||
          event.repeat ||
          event.defaultPrevented ||
          event.shiftKey ||
          event.metaKey ||
          event.ctrlKey ||
          event.altKey
        )
          return;
        if (event.key === 'Escape' && (question || approval || plan)) {
          event.preventDefault();
          void submit(question ? 'skip' : plan ? 'discard' : 'reject');
        }
        if (
          event.key === 'Enter' &&
          !(event.target as Element).closest(
            'button,a,[contenteditable=true]',
          ) &&
          (question || event.target === event.currentTarget) &&
          (approval || question || plan)
        ) {
          event.preventDefault();
          void submit(question ? 'answer' : plan ? 'execute' : 'allow');
        }
      }}
    >
      <div data-flow="object">
        {decision.icon && <span data-flow="icon">{decision.icon}</span>}
        <div>
          {type === 'plan' && <small>{en ? 'Review plan' : '审阅计划'}</small>}
          <strong id={question ? questionId : undefined}>{title}</strong>
          {description && <div>{description}</div>}
          {decision.extra}
        </div>
      </div>
      {question && (
        <div data-flow={options?.length ? 'answers' : undefined}>
          {!!options?.length && (
            <div role="radiogroup" aria-labelledby={questionId}>
              {options.map((option, index) => (
                <label key={index} data-selected={choice === index}>
                  <input
                    type="radio"
                    name={questionId}
                    value={index}
                    checked={choice === index}
                    onChange={() => setChoice(index)}
                  />
                  <span data-flow="letter" aria-hidden="true">
                    {optionLetter(index)}
                  </span>
                  <span data-flow="answer-text">{option}</span>
                  {index === decision.recommendedIndex && (
                    <small>{en ? 'Recommended' : '推荐'}</small>
                  )}
                </label>
              ))}
            </div>
          )}
          <label
            data-flow="custom-answer"
            data-selected={choice === undefined && !!text}
          >
            {!!options?.length && (
              <span data-flow="letter" aria-hidden="true">
                {optionLetter(options.length)}
              </span>
            )}
            <Input.TextArea
              aria-label={customLabel}
              size={options?.length ? 'small' : undefined}
              value={text}
              autoSize={{ minRows: 1, maxRows: 5 }}
              onFocus={() => setChoice(undefined)}
              onChange={(e) => {
                setChoice(undefined);
                setText(e.target.value);
              }}
              placeholder={customLabel}
            />
          </label>
        </div>
      )}
      {result || history ? (
        <div data-flow="actions">{record}</div>
      ) : actions ? (
        <ActionList actions={actions} />
      ) : (
        <div data-flow="actions">
          {error}
          {buttons.map(([key, label], i) => (
            <Button
              key={key}
              data-flow="decision-action"
              size="small"
              loading={pending === key}
              disabled={
                !onDecision || !!pending || (key === 'answer' && !answer)
              }
              type={
                i === buttons.length - 1 && type !== 'recommendation'
                  ? 'primary'
                  : 'default'
              }
              onClick={() => submit(key)}
            >
              <span>{label}</span>
              {(approval || question || plan) && key !== 'always' && (
                <kbd aria-hidden="true" data-key={i === 0 ? 'Escape' : 'Enter'}>
                  {i === 0 ? 'Esc' : <FlowIcon name="enter" size={14} />}
                </kbd>
              )}
            </Button>
          ))}
        </div>
      )}
    </div>
  );
}
