import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import React from 'react';
import { Editor, Transforms } from 'slate';
import { ReactEditor } from 'slate-react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { MarkdownEditorInstance } from '../../MarkdownEditor';
import * as env from '../../Utils/env';
import { MarkdownInputField } from '../MarkdownInputField';
import type { MarkdownInputFieldProps } from '../types/MarkdownInputFieldProps';

vi.mock('../BorderBeamAnimation', () => ({ BorderBeamAnimation: () => null }));
afterEach(() => vi.restoreAllMocks());

function deferred() {
  let resolve!: () => void;
  const promise = new Promise<void>((resolver) => {
    resolve = resolver;
  });
  return { promise, resolve };
}

function ControlledField({
  onChange,
  initialValue = '',
  ...props
}: MarkdownInputFieldProps & { initialValue?: string }) {
  const [value, setValue] = React.useState(initialValue);
  return (
    <MarkdownInputField
      {...props}
      value={value}
      onChange={(next) => {
        onChange?.(next);
        setValue(next);
      }}
    />
  );
}

async function waitForDebouncedChanges() {
  await act(async () => {
    await new Promise((resolve) => {
      setTimeout(resolve, 350);
    });
  });
}

describe('MarkdownInputField correctness regressions', () => {
  it('routes empty Enter to continuation once, and typed text to send', async () => {
    const request = deferred();
    const onContinue = vi.fn(() => request.promise);
    const onSend = vi.fn().mockResolvedValue(undefined);
    const props = { onContinue, onSend };
    const { rerender } = render(<MarkdownInputField {...props} />);
    const field = screen.getByTestId('markdown-input-field');
    fireEvent.keyDown(field, { key: 'Enter' });
    fireEvent.keyDown(field, { key: 'Enter' });
    expect(onContinue).toHaveBeenCalledTimes(1);
    expect(onSend).not.toHaveBeenCalled();
    await act(async () => request.resolve());
    rerender(<MarkdownInputField {...props} value="follow up" />);
    fireEvent.click(screen.getByTestId('send-button'));
    await waitFor(() =>
      expect(onSend).toHaveBeenCalledExactlyOnceWith('follow up'),
    );
  });
  it('queues in order across reconnects and retries a failed head before sending the rest', async () => {
    const request = deferred();
    const onSend = vi
      .fn()
      .mockRejectedValueOnce(new Error('offline'))
      .mockReturnValueOnce(request.promise)
      .mockResolvedValue(undefined);
    const props = {
      onSend,
      followups: { items: [{ text: 'first' }, { text: 'second' }] },
    };
    const notice = { description: 'reconnecting', queue: true };
    const { rerender } = render(
      <MarkdownInputField {...props} sendNotice={notice} />,
    );
    for (const name of ['first', 'second']) {
      fireEvent.click(screen.getByRole('button', { name }));
      await waitFor(() => expect(screen.getAllByText(name)).toHaveLength(2));
    }
    expect(onSend).not.toHaveBeenCalled();
    rerender(<MarkdownInputField {...props} />);
    const retry = await screen.findByRole('button', { name: /重\s*试/ });
    expect(onSend).toHaveBeenCalledExactlyOnceWith('first');
    fireEvent.click(retry);
    await waitFor(() => expect(onSend).toHaveBeenCalledTimes(2));
    rerender(<MarkdownInputField {...props} sendNotice={notice} />);
    await act(async () => request.resolve());
    expect(onSend.mock.calls).toEqual([['first'], ['first']]);
    rerender(<MarkdownInputField {...props} />);
    await waitFor(() =>
      expect(onSend.mock.calls).toEqual([['first'], ['first'], ['second']]),
    );
    await waitFor(() => expect(screen.queryByText(/排队中/)).toBeNull());
  });
  it('applies focused controlled resets and draft changes through the real editor', async () => {
    const inputRef = React.createRef<MarkdownEditorInstance>();
    const { rerender } = render(
      <MarkdownInputField value="old draft" inputRef={inputRef} />,
    );
    await waitFor(() =>
      expect(inputRef.current?.store.getMDContent()).toBe('old draft'),
    );
    vi.spyOn(ReactEditor, 'isFocused').mockReturnValue(true);
    rerender(<MarkdownInputField value="new draft" inputRef={inputRef} />);
    expect(inputRef.current?.store.getMDContent()).toBe('new draft');
    expect(inputRef.current?.markdownEditorRef.current.selection).toEqual({
      anchor: { path: [0, 0], offset: 9 },
      focus: { path: [0, 0], offset: 9 },
    });
    rerender(<MarkdownInputField value="" inputRef={inputRef} />);
    expect(inputRef.current?.store.getMDContent()).toBe('');
  });

  it('keeps a valid Slate and DOM selection after replacing a truly focused document', async () => {
    const inputRef = React.createRef<MarkdownEditorInstance>();
    const { rerender } = render(
      <MarkdownInputField value="old draft" inputRef={inputRef} />,
    );
    await waitFor(() =>
      expect(inputRef.current?.store.getMDContent()).toBe('old draft'),
    );
    const editor = inputRef.current!.markdownEditorRef.current;
    await act(async () => {
      Transforms.select(editor, Editor.end(editor, []));
      ReactEditor.focus(editor);
    });
    await waitFor(() => expect(ReactEditor.isFocused(editor)).toBe(true));
    expect(window.getSelection()?.rangeCount).toBe(1);

    rerender(<MarkdownInputField value="next draft" inputRef={inputRef} />);
    await waitFor(() =>
      expect(inputRef.current?.store.getMDContent()).toBe('next draft'),
    );
    expect(editor.selection).toEqual({
      anchor: { path: [0, 0], offset: 10 },
      focus: { path: [0, 0], offset: 10 },
    });
    expect(ReactEditor.toDOMRange(editor, editor.selection!)).toBeTruthy();
    rerender(<MarkdownInputField value="" inputRef={inputRef} />);
    await waitFor(() =>
      expect(inputRef.current?.store.getMDContent()).toBe(''),
    );
    expect(editor.selection).toEqual({
      anchor: { path: [0, 0], offset: 0 },
      focus: { path: [0, 0], offset: 0 },
    });
    expect(ReactEditor.toDOMRange(editor, editor.selection!)).toBeTruthy();
  });

  it('flushes a deferred external draft through the native IME fallback and preserves its callback', async () => {
    vi.spyOn(env, 'isWeChat').mockReturnValue(true);
    const inputRef = React.createRef<MarkdownEditorInstance>();
    const onCompositionActiveChange = vi.fn();
    const { container, rerender } = render(
      <MarkdownInputField
        value="old draft"
        inputRef={inputRef}
        markdownProps={{ onCompositionActiveChange }}
      />,
    );
    await waitFor(() =>
      expect(inputRef.current?.store.getMDContent()).toBe('old draft'),
    );
    const editable = container.querySelector('[data-slate-editor="true"]')!;
    fireEvent.compositionStart(editable);
    expect(inputRef.current?.store.inputComposition).toBe(true);
    rerender(
      <MarkdownInputField
        value="external draft"
        inputRef={inputRef}
        markdownProps={{ onCompositionActiveChange }}
      />,
    );
    expect(inputRef.current?.store.getMDContent()).toBe('old draft');
    // WeChat can finish IME with only a native input, without compositionend.
    fireEvent.input(editable, { isComposing: false });
    await waitFor(() =>
      expect(inputRef.current?.store.getMDContent()).toBe('external draft'),
    );
    expect(onCompositionActiveChange.mock.calls).toEqual([[true], [false]]);
  });

  it('notifies once per real editor change and once when maxLength truncates it', async () => {
    const inputRef = React.createRef<MarkdownEditorInstance>();
    const onChange = vi.fn();
    render(
      <ControlledField inputRef={inputRef} onChange={onChange} maxLength={5} />,
    );
    await waitFor(() =>
      expect(inputRef.current?.markdownEditorRef.current).toBeTruthy(),
    );
    await act(async () => {
      const editor = inputRef.current!.markdownEditorRef.current;
      Transforms.insertText(editor, '1234567', { at: Editor.end(editor, []) });
    });
    await waitFor(() => expect(onChange).toHaveBeenCalledWith('12345'));
    await waitForDebouncedChanges();
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(inputRef.current?.store.getMDContent()).toBe('12345');
  });

  it('notifies once for a followup draft fill and once for successful send clearing', async () => {
    const onChange = vi.fn();
    const onSend = vi.fn().mockResolvedValue(undefined);
    render(
      <ControlledField
        onChange={onChange}
        onSend={onSend}
        followups={{
          items: [
            { text: 'filled draft', fillOnly: true },
            { text: 'submitted followup' },
          ],
        }}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'filled draft' }));
    await waitForDebouncedChanges();
    expect(onChange.mock.calls).toEqual([['filled draft']]);
    onChange.mockClear();
    fireEvent.click(screen.getByRole('button', { name: 'submitted followup' }));
    await waitFor(() =>
      expect(onSend).toHaveBeenCalledExactlyOnceWith('submitted followup'),
    );
    await waitForDebouncedChanges();
    expect(onChange.mock.calls).toEqual([['']]);
  });

  it('notifies once for typing and for QuickActions refinement', async () => {
    const inputRef = React.createRef<MarkdownEditorInstance>();
    const onChange = vi.fn();
    render(
      <ControlledField
        inputRef={inputRef}
        onChange={onChange}
        refinePrompt={{ enable: true, onRefine: async () => 'refined' }}
      />,
    );
    await waitFor(() =>
      expect(inputRef.current?.markdownEditorRef.current).toBeTruthy(),
    );
    await act(async () => {
      const editor = inputRef.current!.markdownEditorRef.current;
      Transforms.insertText(editor, 'typed', { at: Editor.end(editor, []) });
    });
    await waitFor(() =>
      expect(onChange).toHaveBeenCalledExactlyOnceWith('typed'),
    );
    onChange.mockClear();
    fireEvent.click(screen.getByTestId('refine-prompt-button'));
    await waitForDebouncedChanges();
    expect(onChange).toHaveBeenCalledExactlyOnceWith('refined');
  });

  it('keeps the draft after a failed followup and releases the shared send lock', async () => {
    const inputRef = React.createRef<MarkdownEditorInstance>();
    const error = new Error('send failed');
    const onSend = vi
      .fn()
      .mockRejectedValueOnce(error)
      .mockResolvedValue(undefined);
    const consoleError = vi
      .spyOn(console, 'error')
      .mockImplementation(() => {});
    render(
      <ControlledField
        inputRef={inputRef}
        initialValue="draft"
        onSend={onSend}
        followups={{ items: [{ text: 'followup' }] }}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'followup' }));
    await waitFor(() =>
      expect(consoleError).toHaveBeenCalledWith('Send message failed:', error),
    );
    expect(inputRef.current?.store.getMDContent()).toBe('draft');
    fireEvent.click(screen.getByRole('button', { name: 'followup' }));
    await waitFor(() => expect(onSend).toHaveBeenCalledTimes(2));
  });

  it('records successful followups in history and notifies once when recalled', async () => {
    const inputRef = React.createRef<MarkdownEditorInstance>();
    const onChange = vi.fn();
    const onSend = vi.fn().mockResolvedValue(undefined);
    const { container } = render(
      <ControlledField
        inputRef={inputRef}
        initialValue="draft"
        onChange={onChange}
        onSend={onSend}
        inputHistory={{ enable: true }}
        followups={{ items: [{ text: 'followup' }] }}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'followup' }));
    await waitFor(() =>
      expect(inputRef.current?.store.getMDContent()).toBe(''),
    );
    await waitForDebouncedChanges();
    onChange.mockClear();
    fireEvent.keyDown(
      container.querySelector('[data-testid="markdown-input-field"]')!,
      { key: 'ArrowUp' },
    );
    await waitForDebouncedChanges();
    expect(inputRef.current?.store.getMDContent()).toBe('followup');
    expect(onChange).toHaveBeenCalledExactlyOnceWith('followup');
  });

  it.each([
    { disabled: true },
    { typing: true },
    { sendButtonProps: { disabled: true } },
    { sendNotice: { description: '需要重新登录' } },
  ] satisfies MarkdownInputFieldProps[])(
    'blocks both followup actions while unavailable: %o',
    (props) => {
      const onSend = vi.fn();
      const onChange = vi.fn();
      render(
        <MarkdownInputField
          {...props}
          onSend={onSend}
          onChange={onChange}
          followups={{
            items: [
              { text: 'send followup' },
              { text: 'fill followup', fillOnly: true },
            ],
          }}
        />,
      );
      fireEvent.click(screen.getByRole('button', { name: 'send followup' }));
      fireEvent.click(screen.getByRole('button', { name: 'fill followup' }));
      expect(onSend).not.toHaveBeenCalled();
      expect(onChange).not.toHaveBeenCalled();
    },
  );

  it('treats a zero timestamp as an expired send notice', () => {
    render(
      <MarkdownInputField sendNotice={{ description: '已过期', until: 0 }} />,
    );
    expect(screen.queryByText('已过期')).toBeNull();
    expect(screen.getByTestId('send-button')).not.toHaveAttribute(
      'aria-disabled',
    );
  });

  it.each([false, true])(
    'unblocks expired notices before the next tick (initially active: %s)',
    (active) => {
      const now = Date.now();
      const clock = vi.spyOn(Date, 'now').mockReturnValue(now);
      const until = now + 500;
      const { rerender } = render(
        <MarkdownInputField
          sendNotice={{
            description: '暂缓发送',
            until: active ? until : undefined,
          }}
        />,
      );
      expect(screen.getByTestId('send-button')).toHaveAttribute(
        'aria-disabled',
        'true',
      );
      clock.mockReturnValue(until + 1);
      rerender(
        <MarkdownInputField sendNotice={{ description: '暂缓发送', until }} />,
      );
      expect(screen.queryByText('暂缓发送')).toBeNull();
      expect(screen.getByTestId('send-button')).not.toHaveAttribute(
        'aria-disabled',
      );
    },
  );

  it.each(['typing', 'loading'])(
    'allows Stop during %s while the notice blocks new sends',
    async (mode) => {
      const request = deferred();
      const onSend = vi.fn(() => request.promise);
      const onStop = vi.fn();
      const props = {
        onStop,
        onSend,
        allowEmptySubmit: true,
        typing: mode === 'typing',
      };
      const { rerender } = render(<MarkdownInputField {...props} />);
      if (mode === 'loading')
        fireEvent.click(screen.getByTestId('send-button'));
      const sendNotice = { description: '暂停发送' };
      rerender(<MarkdownInputField {...props} sendNotice={sendNotice} />);
      fireEvent.click(screen.getByTestId('send-button'));
      expect(onStop).toHaveBeenCalledTimes(1);
      await act(async () => request.resolve());
      rerender(
        <MarkdownInputField
          {...props}
          typing={false}
          sendNotice={sendNotice}
        />,
      );
      fireEvent.click(screen.getByTestId('send-button'));
      expect(onSend).toHaveBeenCalledTimes(mode === 'loading' ? 1 : 0);
    },
  );

  it('preserves the draft through a send restriction and permits Enter after recovery', async () => {
    const inputRef = React.createRef<MarkdownEditorInstance>();
    const onSend = vi.fn().mockResolvedValue(undefined);
    const props = { inputRef, onSend, initialValue: 'draft' };
    const { container, rerender } = render(
      <ControlledField
        {...props}
        sendNotice={{ description: '需要重新登录' }}
      />,
    );
    const field = container.querySelector(
      '[data-testid="markdown-input-field"]',
    )!;
    await waitFor(() =>
      expect(inputRef.current?.store.getMDContent()).toBe('draft'),
    );
    fireEvent.keyDown(field, { key: 'Enter' });
    expect(onSend).not.toHaveBeenCalled();
    expect(inputRef.current?.store.getMDContent()).toBe('draft');
    rerender(<ControlledField {...props} />);
    fireEvent.keyDown(field, { key: 'Enter' });
    await waitFor(() => expect(onSend).toHaveBeenCalledWith('draft'));
  });

  it('shares the in-flight send lock between followups and Enter, then permits another send', async () => {
    const first = deferred();
    const onSend = vi
      .fn()
      .mockReturnValueOnce(first.promise)
      .mockResolvedValue(undefined);
    const { container } = render(
      <ControlledField
        onSend={onSend}
        initialValue="draft"
        followups={{ items: [{ text: 'followup' }] }}
      />,
    );
    const followup = screen.getByRole('button', { name: 'followup' });
    fireEvent.click(followup);
    fireEvent.click(followup);
    fireEvent.keyDown(
      container.querySelector('[data-testid="markdown-input-field"]')!,
      { key: 'Enter' },
    );
    expect(onSend).toHaveBeenCalledTimes(1);
    await act(async () => {
      first.resolve();
      await first.promise;
    });
    fireEvent.click(followup);
    await waitFor(() => expect(onSend).toHaveBeenCalledTimes(2));
  });
});
