import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { mapAIToolParts, ToolUseBar, type AIToolPart } from '..';

const request: AIToolPart = {
  type: 'dynamic-tool',
  toolName: 'archive',
  toolCallId: 'call-7',
  state: 'approval-requested',
  input: { file: 'notes.md' },
  approval: { id: 'approval-4' },
};
describe('AI tool parts', () => {
  it.each([
    ['允许本次', true],
    ['拒绝', false],
  ] as const)('submits %s for just one approval', async (label, approved) => {
    const onApproval = vi.fn();
    render(<ToolUseBar tools={mapAIToolParts([request], { onApproval })} />);
    expect(screen.getByText(/notes.md/)).toBeInTheDocument();
    expect(screen.queryByText('始终允许')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: label }));
    await waitFor(() =>
      expect(onApproval).toHaveBeenCalledWith({ id: 'approval-4', approved }),
    );
    expect(onApproval).toHaveBeenCalledTimes(1);
  });
  it('cannot approve without a handler or in history', () => {
    const tools = mapAIToolParts([request]);
    const { rerender } = render(<ToolUseBar tools={tools} />);
    expect(screen.getByRole('button', { name: '允许本次' })).toBeDisabled();
    rerender(<ToolUseBar tools={tools} history />);
    expect(screen.queryByRole('button', { name: '允许本次' })).toBeNull();
  });
  it('supports redaction and custom output for static tools', () => {
    const tools = mapAIToolParts(
      [
        {
          ...request,
          type: 'tool-archive',
          toolName: undefined,
          state: 'output-available',
          output: 42,
        },
      ],
      {
        inputRender: () => null,
        outputRender: (part) => (
          <strong>{String(part.output)} documents</strong>
        ),
        titleRender: () => 'Archive',
        statusRender: () => 'Saved',
      },
    );
    render(
      <ToolUseBar
        tools={tools}
        defaultExpandedKeys={['call-7']}
        disableAnimation
      />,
    );
    expect(screen.getByText('42 documents')).toBeInTheDocument();
    expect(screen.queryByText(/notes.md/)).toBeNull();
    expect(screen.getByTestId('tool-user-item-tool-bar')).toHaveTextContent(
      'Archive Saved',
    );
  });
  it('preserves ids, retry callbacks and terminal state', () => {
    const onRetry = vi.fn();
    const states: AIToolPart['state'][] = [
      'input-streaming',
      'input-available',
      'approval-responded',
      'output-error',
      'output-denied',
      'output-available',
    ];
    const parts = states.map((state) => ({
      ...request,
      state,
      toolCallId: state,
    }));
    const tools = mapAIToolParts(parts, { onRetry });
    expect(tools.map((t) => t.status)).toEqual([
      'loading',
      'loading',
      'loading',
      'error',
      'idle',
      'success',
    ]);
    expect(tools.map((t) => t.id)).toEqual(states);
    tools[3].flow?.onRetry?.();
    expect(onRetry).toHaveBeenCalledWith(parts[3]);
  });
});
