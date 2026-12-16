import { useEffect, useRef, useState } from 'react';
import type { MarkdownInputFieldProps } from '../types/MarkdownInputFieldProps';

/** Only the head is in flight. A rejected message stays ahead of later submissions. */
export function useSendQueue(
  onSend: MarkdownInputFieldProps['onSend'],
  queue: boolean,
  paused: boolean,
) {
  const [messages, setMessages] = useState<string[]>([]);
  const [failed, setFailed] = useState(false);
  const sending = useRef(false);
  useEffect(() => {
    if (
      queue ||
      paused ||
      failed ||
      !messages.length ||
      !onSend ||
      sending.current
    )
      return;
    sending.current = true;
    const deliver = async () => {
      try {
        await onSend(messages[0]);
        sending.current = false;
        setMessages((current) => current.slice(1));
      } catch {
        sending.current = false;
        setFailed(true);
      }
    };
    void deliver();
  }, [failed, messages, onSend, paused, queue]);

  const enqueue = async (text: string) => {
    setMessages((current) => [...current, text]);
  };
  return {
    submit: onSend && (queue || messages.length) ? enqueue : onSend,
    messages,
    failed,
    retry: () => setFailed(false),
  };
}
