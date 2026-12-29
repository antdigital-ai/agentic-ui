import { fireEvent, render, screen } from '@testing-library/react';
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Tooltip } from '../overlay';
import ObserveSize from '../ResizeObserver';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('layout updates', () => {
  it('deduplicates window resize events but detects fractional and offset changes', () => {
    vi.stubGlobal('ResizeObserver', undefined);
    const initial = vi.fn();
    const latest = vi.fn();
    const view = (onResize: typeof initial) => (
      <ObserveSize onResize={onResize}>
        <div data-testid="box" />
      </ObserveSize>
    );
    const { rerender, unmount } = render(view(initial));
    const box = screen.getByTestId('box');
    expect(initial).toHaveBeenCalledOnce();
    rerender(view(latest));
    fireEvent.resize(window);
    expect(latest).not.toHaveBeenCalled();
    vi.spyOn(box, 'getBoundingClientRect').mockReturnValue(
      new DOMRect(0, 0, 100.5, 42),
    );
    fireEvent.resize(window);
    fireEvent.resize(window);
    expect(latest).toHaveBeenCalledOnce();
    expect(latest).toHaveBeenCalledWith(
      expect.objectContaining({ width: 100.5, height: 42 }),
      box,
    );
    const height = vi.spyOn(box, 'offsetHeight', 'get').mockReturnValue(41);
    fireEvent.resize(window);
    expect(latest).toHaveBeenCalledTimes(2);
    expect(latest).toHaveBeenLastCalledWith(
      expect.objectContaining({ offsetHeight: 41 }),
      box,
    );
    unmount();
    height.mockReturnValue(42);
    fireEvent.resize(window);
    expect(latest).toHaveBeenCalledTimes(2);
  });

  it('positions a popup once per frame at the latest anchor and cancels on close', () => {
    const request = vi.fn((_callback: FrameRequestCallback) => 7);
    const cancel = vi.fn();
    vi.stubGlobal('requestAnimationFrame', request);
    vi.stubGlobal('cancelAnimationFrame', cancel);
    const { unmount } = render(
      <Tooltip title="Details" open placement="bottomLeft">
        <button>Info</button>
      </Tooltip>,
    );
    const button = screen.getByRole('button');
    const panel = screen.getByRole('tooltip');
    const measure = vi.spyOn(button, 'getBoundingClientRect');
    fireEvent.scroll(document);
    fireEvent.resize(window);
    fireEvent.scroll(window);
    expect(request).toHaveBeenCalledOnce();
    expect(measure).not.toHaveBeenCalled();
    measure.mockReturnValue(new DOMRect(128, 40, 72, 32));
    request.mock.calls[0][0](16);
    expect(measure).toHaveBeenCalledOnce();
    expect(panel.style.left).toBe('128px');
    expect(panel.style.top).toBe('78px');
    fireEvent.resize(window);
    expect(request).toHaveBeenCalledTimes(2);
    unmount();
    expect(cancel).toHaveBeenCalledWith(7);
    fireEvent.scroll(window);
    expect(request).toHaveBeenCalledTimes(2);
  });
});
