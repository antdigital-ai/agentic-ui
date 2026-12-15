import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { ToolUseBar } from '..';

const tool = {
  id: 't1',
  toolName: 'demo',
  toolTarget: 'x',
  status: 'success' as const,
  content: <div>payload</div>,
};

describe('ToolUseBar row accessibility (#732)', () => {
  it('supports tab, Enter and Space with a single focus stop per disclosure', async () => {
    const user = userEvent.setup();
    const onToolClick = vi.fn();
    render(
      <ToolUseBar
        tools={[
          tool,
          {
            ...tool,
            id: 't2',
            toolName: 'retry',
            status: 'error',
            errorMessage: 'failed',
            content: null,
          },
        ]}
        onToolClick={onToolClick}
        disableAnimation
      />,
    );
    const row = screen.getByRole('button', { name: /demo/ });
    expect(row).toHaveAttribute('aria-expanded', 'false');
    await user.tab();
    expect(row).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(row).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('payload')).toBeInTheDocument();
    await user.keyboard(' ');
    expect(row).toHaveFocus();
    expect(row).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText('payload')).toBeNull();
    expect(onToolClick.mock.calls).toEqual([['t1'], ['t1']]);
    await user.tab();
    expect(screen.getByRole('button', { name: /retry/ })).toHaveFocus();
    await user.keyboard(' ');
    expect(screen.getByText('failed')).toBeInTheDocument();
  });

  it('reports one controlled change per activation and follows the supplied keys', () => {
    const onExpandedKeysChange = vi.fn();
    const props = { tools: [tool], onExpandedKeysChange };
    const { rerender } = render(<ToolUseBar {...props} expandedKeys={[]} />);
    const row = screen.getByRole('button');
    expect(fireEvent.keyDown(row, { key: ' ' })).toBe(false);
    expect(fireEvent.keyDown(row, { key: ' ', repeat: true })).toBe(false);
    expect(fireEvent.keyDown(row, { key: 'Escape' })).toBe(true);
    expect(onExpandedKeysChange.mock.calls).toEqual([[['t1'], []]]);
    expect(row).toHaveAttribute('aria-expanded', 'false');
    rerender(<ToolUseBar {...props} expandedKeys={['t1']} />);
    expect(row).toHaveAttribute('aria-expanded', 'true');
    fireEvent.keyDown(row, { key: 'Enter' });
    expect(onExpandedKeysChange.mock.calls).toEqual([
      [['t1'], []],
      [[], ['t1']],
    ]);
  });

  it('leaves nested controls and their descendants independent', async () => {
    const user = userEvent.setup();
    const action = vi.fn();
    const toolTarget = (
      <button type="button" onClick={action}>
        <span>nested</span>
      </button>
    );
    render(<ToolUseBar tools={[{ ...tool, toolTarget }]} />);
    const row = screen.getByTestId('tool-user-item-tool-bar');
    const nested = screen.getByText('nested');
    expect(row.querySelector('[title]')).toBeNull();
    await user.click(nested);
    await user.keyboard('{Enter} ');
    expect(action).toHaveBeenCalledTimes(3);
    expect(row).toHaveAttribute('aria-expanded', 'false');
  });

  it('keeps passive rows out of tab order and exposes activation without expansion', async () => {
    const user = userEvent.setup();
    const tools = [{ ...tool, content: undefined }];
    const { rerender } = render(<ToolUseBar tools={tools} />);
    const row = screen.getByTestId('tool-user-item-tool-bar');
    expect(row).not.toHaveAttribute('role');
    expect(row).not.toHaveAttribute('tabindex');
    const onActiveKeysChange = vi.fn();
    rerender(
      <ToolUseBar tools={tools} onActiveKeysChange={onActiveKeysChange} />,
    );
    await user.tab();
    expect(row).toHaveFocus();
    expect(row).not.toHaveAttribute('aria-expanded');
    await user.keyboard('{Enter}');
    expect(onActiveKeysChange.mock.calls.map(([keys]) => keys)).toEqual([
      ['t1'],
    ]);
    expect(row).toHaveAttribute('aria-pressed', 'true');
  });

  it.each([true, false])(
    'uses item test IDs without overriding the bar ID (disableAnimation=%s)',
    (disableAnimation) => {
      render(
        <ToolUseBar
          testId="bar"
          disableAnimation={disableAnimation}
          tools={[
            { ...tool, testId: 'item' },
            { ...tool, id: 'number', toolTarget: 0 },
            {
              ...tool,
              id: 'summary',
              type: 'summary',
              content: 'summary content',
              testId: 'summary',
            },
          ]}
        />,
      );
      const bar = within(screen.getByTestId('bar'));
      expect(within(bar.getByTestId('item')).getByTitle('x')).toHaveTextContent(
        'x',
      );
      expect(
        within(bar.getByTestId('ToolUserItem')).getByTitle('0'),
      ).toHaveTextContent('0');
      expect(bar.getByTestId('summary')).toHaveTextContent('summary content');
    },
  );
});
