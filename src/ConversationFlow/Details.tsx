import { Image, Progress } from 'antd';
import React from 'react';
import type { ToolCall } from '../ToolUseBar';
import { shouldRenderUrlAsPlainText } from '../Utils/htmlUrlSafety';
import { CopyAction } from './Actions';
import { FlowIcon } from './FlowIcon';
import type { FlowChange, FlowSource } from './types';
import { useEnglish } from './utils';

export function Sources({
  sources,
  cards,
}: {
  sources: FlowSource[];
  cards?: boolean;
}) {
  const en = useEnglish();
  if (!sources.length)
    return <span>{en ? 'No matches' : '未找到匹配内容'}</span>;
  return (
    <div data-flow={cards ? 'cards' : 'stack'}>
      {sources.map(({ title, summary, icon, url, onClick }, index) => {
        const label = icon ? (
          <span data-flow="source">
            <span data-flow="icon">{icon}</span>
            <span>{title}</span>
          </span>
        ) : (
          title
        );
        return (
          <div key={index}>
            {onClick ? (
              <button data-flow="file" type="button" onClick={onClick}>
                {label}
              </button>
            ) : url && /^https?:\/\//i.test(url) ? (
              <a href={url} target="_blank" rel="noopener noreferrer">
                {label}
              </a>
            ) : (
              label
            )}
            {summary && <div>{summary}</div>}
          </div>
        );
      })}
    </div>
  );
}

export function Counts({
  added,
  removed,
}: Pick<FlowChange, 'added' | 'removed'>) {
  return (
    <span data-flow="counts">
      <ins>+{added}</ins> <del>-{removed}</del>
    </span>
  );
}

function Diff({ diff }: { diff: string }) {
  return (
    <div data-flow="output">
      <CopyAction text={diff} />
      <pre>
        {diff.split('\n').map((line, i) => (
          <span key={i} data-line={line[0]}>
            {line}
            {'\n'}
          </span>
        ))}
      </pre>
    </div>
  );
}

export function Changes({ changes }: { changes: FlowChange[] }) {
  const en = useEnglish();
  const totals = changes.reduce(
    (sum, file) => ({
      added: sum.added + file.added,
      removed: sum.removed + file.removed,
    }),
    { added: 0, removed: 0 },
  );
  return (
    <details data-flow="card">
      <summary data-flow="summary">
        <FlowIcon name="right" />
        {changes.length}
        {en ? ' files changed' : ' 个文件已更改'} <Counts {...totals} />
      </summary>
      {changes.map((file) => {
        const label = (
          <>
            {file.name} <Counts {...file} />
          </>
        );
        return file.diff ? (
          <details key={file.name}>
            <summary data-flow="summary">
              <FlowIcon name="right" />
              {label}
            </summary>
            <Diff diff={file.diff} />
          </details>
        ) : (
          <div key={file.name}>
            {file.onClick ? (
              <button type="button" onClick={file.onClick}>
                {label}
              </button>
            ) : (
              label
            )}
          </div>
        );
      })}
    </details>
  );
}

export function ToolDetails({ tool }: { tool: ToolCall }) {
  const en = useEnglish();
  const { command, output, change, sources, media, tasks, kind } =
    tool.flow ?? {};
  const state = {
    loading: en ? 'Running' : '运行中',
    success: en ? 'Completed' : '已完成',
    error: en ? 'Failed' : '运行失败',
    idle: '',
  }[tool.status ?? 'idle'];
  return (
    <>
      {(command || output !== undefined) && (
        <div data-flow="output">
          <div data-flow="row">
            <small>{command ? 'Shell' : ''}</small>
            <small>{state}</small>
            <CopyAction text={output || command || ''} />
          </div>
          {command && <pre>$ {command}</pre>}
          {output && <pre>{output}</pre>}
        </div>
      )}
      {change?.diff && <Diff diff={change.diff} />}
      {sources && <Sources sources={sources} cards={kind === 'mind'} />}
      {media?.length ? (
        <div data-flow="media">
          <Image.PreviewGroup>
            {media.map((item) =>
              shouldRenderUrlAsPlainText(
                item.url.replace(/[\t\r\n]/g, ''),
              ) ? null : item.type === 'image' ? (
                <Image
                  key={item.url}
                  src={item.url}
                  alt={item.name}
                  width={108}
                  height={108}
                />
              ) : (
                <div data-flow="video" key={item.url}>
                  <video
                    controls
                    preload="metadata"
                    poster={item.poster}
                    src={item.url}
                    aria-label={item.name}
                  />
                </div>
              ),
            )}
          </Image.PreviewGroup>
        </div>
      ) : null}
      {tasks?.map(({ title, status }, i) => (
        <div key={i} data-flow="row">
          <span data-flow="icon">
            <FlowIcon name={status === 'running' ? 'loading' : status} />
          </span>
          {title}
        </div>
      ))}
      {tool.content}
      {tool.errorMessage && <div role="alert">{tool.errorMessage}</div>}
    </>
  );
}

export function ToolProgress({ tool }: { tool: ToolCall }) {
  const progress = tool.flow?.progress;
  return progress === undefined ? null : (
    <Progress
      size="small"
      percent={progress}
      status={tool.status === 'error' ? 'exception' : undefined}
    />
  );
}
