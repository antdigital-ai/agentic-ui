import { Button, Dropdown, Input, Modal, Select } from '../Primitives';
import React, { useContext, useEffect, useMemo, useState } from 'react';
import { VoiceButton } from '../Bubble/MessagesContent/VoiceButton';
import type { BubbleProps, MessageBubbleData } from '../Bubble/type';
import { useRefFunction } from '../Hooks/useRefFunction';
import { useLocale } from '../I18n';
import { ToolUseBar } from '../ToolUseBar';
import { ActionList, CopyAction, FlowNotice, useAction } from './Actions';
import { Changes, Sources } from './Details';
import { FlowIcon } from './FlowIcon';
import { FlowFold, useHeightMotion, useMotionDisabled } from './motion';
import { useFlowStyle } from './style';
import type { ConversationFlowConfig, FlowDecision } from './types';
import { formatDuration, useClock, useEnglish, visibleTool } from './utils';

export const EditableMessageContext = React.createContext<
  string | null | undefined
>(undefined);

interface FlowMessageProps {
  message: MessageBubbleData;
  bubble: BubbleProps;
  flow: ConversationFlowConfig;
  toolbar?: React.ReactNode;
  children?: React.ReactNode;
}

function ProgressLabel({
  message,
  active,
  flow,
  bottom = false,
  decision,
  loading,
}: {
  message: MessageBubbleData;
  active: boolean;
  flow: ConversationFlowConfig;
  bottom?: boolean;
  decision?: FlowDecision['type'];
  loading: boolean;
}) {
  const en = useEnglish();
  const staticTokens = flow.progress === 'tokens' && !flow.tips?.length;
  const now = useClock(active && !(bottom && (decision || staticTokens)));
  const elapsed = bottom
    ? null
    : formatDuration(
        (active ? now : (message.endTime ?? message.updateAt)) -
          message.createAt,
      );
  if (!active)
    return (
      <>
        {en ? 'Processed' : '已处理'} {elapsed}
      </>
    );
  const status = decision
    ? decision === 'question'
      ? en
        ? 'Waiting for answer'
        : '等待回答'
      : en
        ? 'Waiting for approval'
        : '等待批准'
    : en
      ? 'Processing'
      : '正在处理';
  if (!bottom)
    return (
      <>
        {status} {elapsed}
      </>
    );
  const idle = Math.max(0, now - message.updateAt);
  if (decision) return null;
  if (flow.progress === 'tokens')
    return (
      <div data-flow="row">
        {flow.tokens?.toLocaleString()} Token{' '}
        <small>{flow.tips?.[Math.floor(idle / 4000) % flow.tips.length]}</small>
      </div>
    );
  if (flow.progress === 'avatar' && idle <= 5000) return null;
  if (loading && idle <= 5000) return null;
  return (
    <div data-flow="row" role="status">
      <span data-flow="icon">
        <FlowIcon name="loading" />
      </span>
      {idle > 5000 ? (en ? 'Still working' : '任务仍在处理中…') : status}{' '}
      {formatDuration(idle)}
    </div>
  );
}

function Destinations({
  flow,
  text,
}: {
  flow: ConversationFlowConfig;
  text: string;
}) {
  const { knowledge, worktree } = flow;
  const en = useEnglish();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [target, setTarget] = useState<string>();
  const [receipt, setReceipt] = useState('');
  const { pending, error, run } = useAction();
  const label = en ? 'Save to knowledge base' : '保存至知识库';
  return (
    <>
      {knowledge && text && (
        <>
          <Button
            size="small"
            type="text"
            title={label}
            aria-label={label}
            icon={<FlowIcon name="book" size={14} />}
            onClick={() => {
              setName(
                text
                  .split('\n')[0]
                  .replace(/^#+\s*/, '')
                  .slice(0, 80),
              );
              setOpen(true);
            }}
          />
          <Modal
            title={label}
            open={open}
            onCancel={() => setOpen(false)}
            confirmLoading={pending === 'save'}
            okButtonProps={{ disabled: !name.trim() || !target }}
            onOk={async () => {
              if (
                target &&
                (await run('save', () => knowledge.onSave(target, name.trim())))
              ) {
                setOpen(false);
                setReceipt(en ? 'Saved' : '已保存');
              }
            }}
          >
            <label>
              {en ? 'Name' : '资料名称'}
              <Input value={name} onChange={(e) => setName(e.target.value)} />
            </label>
            <Select
              style={{ width: '100%', marginBlock: 12 }}
              placeholder={en ? 'Knowledge base' : '目标知识库'}
              value={target}
              onChange={setTarget}
              options={knowledge.destinations.map((item) => ({
                label: item.name,
                value: item.id,
              }))}
            />
            {error}
          </Modal>
        </>
      )}
      {worktree && (
        <Dropdown
          trigger={['click']}
          menu={{
            items: [
              ...worktree.destinations.map((item) => ({
                key: item.id,
                label: item.name,
                disabled: item.id === worktree.current,
                onClick: async () => {
                  if (await run('switch', () => worktree.onSwitch(item.id)))
                    setReceipt((en ? 'Switched to ' : '已切换到 ') + item.name);
                },
              })),
              ...(worktree.onCreate
                ? [
                    {
                      key: '__create',
                      label: en ? 'New worktree' : '新工作树',
                      onClick: async () => {
                        if (await run('create', worktree.onCreate!))
                          setReceipt(en ? 'Worktree created' : '已创建工作树');
                      },
                    },
                  ]
                : []),
            ],
          }}
        >
          <Button
            type="text"
            size="small"
            aria-label={en ? 'Switch worktree' : '切换工作树'}
            loading={!!pending}
            icon={<FlowIcon name="branch" size={14} />}
          />
        </Dropdown>
      )}
      {!open && error}
      {receipt && <small role="status">{receipt}</small>}
    </>
  );
}

function MessageActions({
  bubble,
  flow,
  message,
  onEdit,
}: FlowMessageProps & { onEdit?: () => void }) {
  const en = useEnglish();
  const locale = useLocale();
  const [feedback, setFeedback] = useState(message.feedback);
  useEffect(() => setFeedback(message.feedback), [message.feedback]);
  const { run, pending, error } = useAction();
  const text =
    message.originContent ??
    (typeof message.content === 'string' ? message.content : '');
  const speechText =
    typeof message.content === 'string' || typeof message.content === 'number'
      ? String(message.content)
      : '';
  const user = message.role === 'user';
  const time = user ? message.createAt : message.endTime;
  const canCopy =
    typeof bubble.shouldShowCopy === 'function'
      ? bubble.shouldShowCopy(bubble)
      : bubble.shouldShowCopy !== false;
  const feedbackButtons = (['thumbsUp', 'thumbsDown'] as const).map((value) => {
    const like = value === 'thumbsUp';
    const selected = feedback === value;
    const handler = like
      ? bubble.onLike
      : (bubble.onDislike ?? bubble.onDisLike);
    const label = like ? (en ? 'Like' : '赞') : en ? 'Dislike' : '踩';
    return (
      <Button
        type={selected ? 'primary' : 'text'}
        key={value}
        aria-pressed={selected}
        aria-label={label}
        title={label}
        icon={<FlowIcon name={like ? 'like' : 'dislike'} size={14} />}
        size="small"
        disabled={!!pending}
        onClick={async () => {
          const next = selected ? 'none' : value;
          const callback = selected
            ? (bubble.onLikeCancel ?? bubble.onCancelLike)
            : handler;
          if (
            await run(value, () => callback?.({ ...message, feedback: next }))
          ) {
            setFeedback(next);
            bubble.bubbleRef?.current?.setMessageItem?.(message.id, {
              feedback: next,
            });
          }
        }}
      />
    );
  });
  const stamp =
    time != null && Number.isFinite(new Date(time).getTime()) ? (
      <time data-hover dateTime={new Date(time).toISOString()}>
        {new Date(time).toLocaleTimeString(en ? 'en-US' : 'zh-CN', {
          hour: '2-digit',
          minute: '2-digit',
        })}
      </time>
    ) : null;
  return (
    <div data-flow="toolbar">
      {user && stamp}
      {text && canCopy && <CopyAction text={text} />}
      {bubble.shouldShowVoice &&
        speechText &&
        !message.extra?.answerStatus &&
        speechText !==
          (locale?.['chat.message.aborted'] || '回答已停止生成') && (
          <VoiceButton text={speechText} useSpeech={bubble.useSpeech} />
        )}
      {onEdit && (
        <Button
          type="text"
          size="small"
          aria-label={en ? 'Edit' : '编辑'}
          icon={<FlowIcon name="edit" size={14} />}
          onClick={onEdit}
        />
      )}
      {!user && (
        <>
          {feedbackButtons}
          <Destinations flow={flow} text={text} />
          {stamp}
        </>
      )}
      {error}
      <ActionList actions={flow.actions} />
    </div>
  );
}

export function FlowMessage({
  message,
  bubble,
  flow,
  toolbar,
  children,
}: FlowMessageProps) {
  const en = useEnglish();
  const prefixCls = useFlowStyle();
  const user = message.role === 'user';
  const history =
    flow.history ??
    (message.extra?.isHistory === true || message.isLast === false);
  const active =
    !user &&
    !history &&
    message.isFinished === false &&
    !message.isAborted &&
    !flow.notice;
  const initial = flow.defaultOpen ?? active;
  const [disclosure, setDisclosure] = useState({
    active,
    initial,
    open: initial,
  });
  if (disclosure.active !== active || disclosure.initial !== initial) {
    setDisclosure({ active, initial, open: initial });
  }
  const [resolved, setResolved] = useState(new Set<string>());
  const onDecisionChange = useRefFunction<
    NonNullable<ConversationFlowConfig['onDecisionChange']>
  >((id, result) => {
    setResolved((previous) => new Set(previous).add(id));
    flow.onDecisionChange?.(id, result);
  });
  const expanded = flow.open ?? disclosure.open;
  const editableId = useContext(EditableMessageContext);
  const [draft, setDraft] = useState<string>();
  const { run, pending, error } = useAction();
  const editable =
    user &&
    flow.onEdit &&
    (editableId === undefined ? !history : editableId === message.id);
  const extraRender = bubble.bubbleRenderConfig?.extraRender;
  const defaultActions =
    toolbar === undefined ? (
      <MessageActions
        bubble={bubble}
        flow={flow}
        message={message}
        onEdit={
          editable ? () => setDraft(String(message.content ?? '')) : undefined
        }
      />
    ) : (
      toolbar
    );
  // A streamed token changes the message, but rarely the tool list.
  const { tools } = flow;
  const { loopReceipts, processTools, hasProcess, loading } = useMemo(() => {
    const receipts = tools?.filter(
      (tool) => tool.flow?.kind === 'loop' && visibleTool(tool, history),
    );
    const process = receipts?.length
      ? tools?.filter((tool) => tool.flow?.kind !== 'loop')
      : tools;
    return {
      loopReceipts: receipts,
      processTools: process,
      hasProcess: process?.some((tool) => visibleTool(tool, history)),
      loading: !!tools?.some((tool) => tool.status === 'loading'),
    };
  }, [tools, history]);
  const decision = useMemo(
    () =>
      tools?.find(
        (tool) =>
          tool.flow?.decision &&
          !tool.flow.decision.result &&
          !resolved.has(tool.id),
      )?.flow?.decision?.type,
    [tools, resolved],
  );
  const disabled = useMotionDisabled(
    user || (history && !hasProcess) || flow.disableAnimation,
  );
  const turnRef = useHeightMotion<HTMLDivElement>(
    String(active),
    !history && !disabled,
  );
  const notice =
    flow.notice ??
    (message.isAborted && (!message.content || (bubble.onReply && !history))
      ? {
          description: message.content ? null : en ? 'Stopped' : '已停止',
          variant: 'inline' as const,
          severity: 'info' as const,
          actions: bubble.onReply
            ? [
                {
                  key: 'continue',
                  label: en ? 'Continue' : '继续',
                  onClick: () => bubble.onReply?.(en ? 'Continue' : '继续'),
                },
              ]
            : undefined,
        }
      : undefined);
  return (
    <div
      ref={turnRef}
      className={prefixCls}
      data-flow="turn"
      data-history={history || undefined}
      data-user={user}
      data-motion={!flow.disableAnimation}
    >
      {flow.background && (
        <small>{en ? 'Update on a previous task' : '之前的任务有新进展'}</small>
      )}
      {!user && hasProcess && (
        <div data-flow="process-group">
          <button
            data-flow="process"
            type="button"
            aria-expanded={expanded}
            onClick={() => {
              setDisclosure({ active, initial, open: !expanded });
              flow.onOpenChange?.(!expanded);
            }}
          >
            <span data-flow="icon">
              <FlowIcon name="right" />
            </span>
            <ProgressLabel
              message={message}
              active={active}
              flow={flow}
              decision={decision}
              loading={loading}
            />
          </button>
          <FlowFold
            open={expanded}
            active={active}
            disabled={disabled}
            keepMounted
          >
            <div data-flow="process-body">
              <ToolUseBar
                tools={processTools}
                activeKeys={flow.activeKeys}
                defaultActiveKeys={flow.defaultActiveKeys}
                expandedKeys={flow.expandedKeys}
                defaultExpandedKeys={flow.defaultExpandedKeys}
                onActiveKeysChange={flow.onActiveKeysChange}
                onExpandedKeysChange={flow.onExpandedKeysChange}
                onToolClick={flow.onToolClick}
                onDecisionChange={onDecisionChange}
                disableAnimation={flow.disableAnimation}
                light={flow.light}
                history={history}
                density={flow.density ?? 'balanced'}
              />
            </div>
          </FlowFold>
        </div>
      )}
      {loopReceipts?.map((tool) => (
        <div key={tool.id} data-flow="loop-receipt">
          {tool.icon ?? <FlowIcon name="loop" />}
          <span>
            {tool.toolName} {tool.toolTarget}
          </span>
        </div>
      ))}
      {editable && draft !== undefined ? (
        <div data-flow="stack">
          <Input.TextArea
            autoSize
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
          />
          <div data-flow="actions">
            {error}
            <Button onClick={() => setDraft(undefined)}>
              {en ? 'Cancel' : '取消'}
            </Button>
            <Button
              type="primary"
              disabled={!draft.trim()}
              loading={!!pending}
              onClick={async () => {
                if (await run('edit', () => flow.onEdit?.(message, draft)))
                  setDraft(undefined);
              }}
            >
              {en ? 'Send' : '发送'}
            </Button>
          </div>
        </div>
      ) : (
        children
      )}
      {flow.sources?.length ? (
        <details data-flow="sources">
          <summary data-flow="summary">
            <FlowIcon name="right" />
            {en ? 'Sources' : '引用来源'}{' '}
            <span data-flow="badge">{flow.sources.length}</span>
          </summary>
          <Sources sources={flow.sources} cards />
        </details>
      ) : null}
      {flow.changes?.length ? <Changes changes={flow.changes} /> : null}
      {active && (
        <ProgressLabel
          bottom
          active
          flow={flow}
          message={message}
          decision={decision}
          loading={loading}
        />
      )}
      {notice && <FlowNotice {...notice} history={history} />}
      {!active &&
        !message.isAborted &&
        extraRender !== false &&
        (!editable || draft === undefined) &&
        (extraRender ? extraRender(bubble, defaultActions) : defaultActions)}
    </div>
  );
}
