import { Bubble, MarkdownInputField } from '@ant-design/agentic-ui';
import { Button, Flex } from '@ant-design/agentic-ui/Primitives';
import React, { useEffect, useState } from 'react';
import { tool } from './samples';

// In an application these transitions come from the transport and the running turn.
export function QueuedMessages() {
  const [phase, setPhase] = useState<'offline' | 'resuming' | 'ready'>(
    'offline',
  );
  const [messages, setMessages] = useState<string[]>([]);
  useEffect(() => {
    if (phase !== 'resuming') return;
    const timer = setTimeout(() => setPhase('ready'), 900);
    return () => clearTimeout(timer);
  }, [phase]);
  return (
    <Flex vertical gap={12}>
      {messages.map((message, index) => (
        <div key={index}>
          <small>已发送 · {index + 1}</small>
          <div>{message}</div>
        </div>
      ))}
      <MarkdownInputField
        placeholder="输入消息"
        onSend={async (message) => {
          await new Promise((resolve) => setTimeout(resolve, 250));
          setMessages((prev) => [...prev, message]);
        }}
        sendNotice={
          phase === 'ready'
            ? undefined
            : {
                queue: true,
                severity: 'info',
                description:
                  phase === 'offline'
                    ? '正在重连，发送的消息会暂时排队。'
                    : '网络已恢复，正在继续当前回合。',
              }
        }
      />
      {phase === 'offline' && (
        <Button size="small" onClick={() => setPhase('resuming')}>
          模拟网络恢复
        </Button>
      )}
    </Flex>
  );
}

const partial = '第一件事是开通账号，确认邮箱和办公工具都可以使用。第二件事是';
const complete = partial + '参加项目介绍会。第三件事是完成开发环境配置。';

export function StoppedReply() {
  const [phase, setPhase] = useState<'stopped' | 'continuing' | 'finished'>(
    'stopped',
  );
  const [sent, setSent] = useState<string[]>([]);
  const [start] = useState(Date.now);
  useEffect(() => {
    if (phase !== 'continuing') return;
    const timer = setTimeout(() => setPhase('finished'), 1200);
    return () => clearTimeout(timer);
  }, [phase]);
  return (
    <Flex vertical gap={12}>
      {phase !== 'finished' && (
        <Bubble
          key="partial"
          originData={{
            id: 'partial',
            role: 'assistant',
            createAt: start - 5000,
            updateAt: start,
            isAborted: true,
            isFinished: true,
            content: partial,
            extra: { flow: {} },
          }}
        />
      )}
      {phase !== 'stopped' && (
        <Bubble
          key="continued"
          originData={{
            id: 'continued',
            role: 'assistant',
            createAt: start,
            updateAt: start + 1200,
            isFinished: phase === 'finished',
            content:
              phase === 'finished' ? complete : '第二件事是参加项目介绍会。',
            extra: {
              flow: {
                tools:
                  phase === 'finished'
                    ? [tool('message', '原回答', {}, partial)]
                    : [],
              },
            },
          }}
        />
      )}
      {sent.map((text, index) => (
        <div key={index}>已发送 {text}</div>
      ))}
      <MarkdownInputField
        placeholder="输入新消息或继续回答"
        typing={phase === 'continuing'}
        onStop={() => setPhase('stopped')}
        onContinue={
          phase === 'stopped' && !sent.length
            ? () => setPhase('continuing')
            : undefined
        }
        onSend={async (value) => setSent((prev) => [...prev, value])}
      />
    </Flex>
  );
}
