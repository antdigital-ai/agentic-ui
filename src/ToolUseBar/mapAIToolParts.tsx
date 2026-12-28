import React from 'react';
import { useLocale } from '../I18n';
import type { ToolCall } from './BarItem';

/** Structural subset of AI SDK static and dynamic tool parts. */
export interface AIToolPart {
  type: `tool-${string}` | 'dynamic-tool';
  toolCallId: string;
  toolName?: string;
  title?: string;
  state:
    | 'input-streaming'
    | 'input-available'
    | 'approval-requested'
    | 'approval-responded'
    | 'output-available'
    | 'output-error'
    | 'output-denied';
  input?: unknown;
  output?: unknown;
  errorText?: string;
  approval?: { id: string; approved?: boolean; reason?: string };
}
export interface AIToolOptions {
  titleRender?: (part: AIToolPart) => React.ReactNode;
  inputRender?: (part: AIToolPart) => React.ReactNode;
  outputRender?: (part: AIToolPart) => React.ReactNode;
  statusRender?: (part: AIToolPart) => React.ReactNode;
  onApproval?: (response: {
    id: string;
    approved: boolean;
  }) => void | Promise<unknown>;
  onRetry?: (part: AIToolPart) => void | Promise<void>;
}
function printable(value: unknown) {
  if (typeof value === 'string') return value;
  try {
    return JSON.stringify(
      value,
      (_, v) => (typeof v === 'bigint' ? String(v) : v),
      2,
    );
  } catch {
    return '[…]';
  }
}
function Payload({
  part,
  field,
  render,
}: {
  part: AIToolPart;
  field: 'input' | 'output';
  render?: AIToolOptions['inputRender'];
}) {
  const locale = useLocale();
  if (render) return <>{render(part)}</>;
  if (part[field] === undefined) return null;
  return (
    <section data-tool-field={field}>
      <strong>
        {locale[field === 'input' ? 'tool.input' : 'tool.output']}
      </strong>
      <pre
        style={{
          whiteSpace: 'pre-wrap',
          overflowWrap: 'anywhere',
          maxHeight: 260,
          overflow: 'auto',
        }}
      >
        {printable(part[field])}
      </pre>
    </section>
  );
}
function Status({
  label,
}: {
  label: 'pending' | 'running' | 'approval' | 'denied' | 'failed' | 'completed';
}) {
  const locale = useLocale();
  return <small role="status">{locale[`tool.${label}`]}</small>;
}
/** Each decision targets one approval id. Never grants future calls permission. */
export function mapAIToolParts(
  parts: readonly AIToolPart[],
  options: AIToolOptions = {},
): ToolCall[] {
  return parts.map((part) => {
    const { state, approval, toolCallId } = part;
    const waiting = state === 'approval-requested';
    const denied =
      state === 'output-denied' ||
      (state === 'approval-responded' && approval?.approved === false);
    const done = state === 'output-available';
    const failed = state === 'output-error';
    const label = waiting
      ? 'approval'
      : denied
        ? 'denied'
        : done
          ? 'completed'
          : failed
            ? 'failed'
            : state === 'input-streaming'
              ? 'pending'
              : 'running';
    const title = options.titleRender
      ? options.titleRender(part)
      : (part.title ?? part.toolName ?? part.type.slice(5));
    const input = (
      <Payload part={part} field="input" render={options.inputRender} />
    );
    const respond = options.onApproval;
    const approvalId = approval?.id;
    return {
      id: toolCallId,
      toolName: title,
      toolTarget: options.statusRender ? (
        options.statusRender(part)
      ) : (
        <Status label={label} />
      ),
      status:
        waiting || denied
          ? 'idle'
          : failed
            ? 'error'
            : done
              ? 'success'
              : 'loading',
      errorMessage: failed ? part.errorText : undefined,
      content: waiting ? undefined : (
        <>
          {input}
          {done && (
            <Payload part={part} field="output" render={options.outputRender} />
          )}
          {denied && approval?.reason}
        </>
      ),
      flow: {
        kind: 'tool',
        groupKey: toolCallId,
        onRetry:
          failed && options.onRetry ? () => options.onRetry?.(part) : undefined,
        decision: waiting
          ? {
              type: 'tool',
              title,
              description: input,
              onDecision:
                respond && approvalId
                  ? async (action) => {
                      await respond({
                        id: approvalId,
                        approved: action === 'allow',
                      });
                    }
                  : undefined,
            }
          : undefined,
      },
    };
  });
}
