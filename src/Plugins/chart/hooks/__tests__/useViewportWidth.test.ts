import { act, renderHook } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { useViewportWidth } from '../useViewportWidth';

it('shares the listener and skips desktop updates until crossing the breakpoint', () => {
  const add = vi.spyOn(window, 'addEventListener');
  const remove = vi.spyOn(window, 'removeEventListener');
  const render = vi.fn(() => useViewportWidth('chart'));
  vi.stubGlobal('innerWidth', 1200);
  const first = renderHook(render);
  const second = renderHook(() => useViewportWidth());
  function resize(width: number) {
    act(() => {
      vi.stubGlobal('innerWidth', width);
      window.dispatchEvent(new Event('resize'));
    });
  }
  try {
    expect(add.mock.calls.filter(([name]) => name === 'resize')).toHaveLength(
      1,
    );
    render.mockClear();
    resize(1024);
    expect(render).not.toHaveBeenCalled();
    expect(second.result.current).toBe(1024);
    resize(375);
    expect(first.result.current).toBe(375);
    first.unmount();
    expect(remove).not.toHaveBeenCalledWith('resize', expect.any(Function));
    second.unmount();
    expect(remove).toHaveBeenCalledWith('resize', expect.any(Function));
  } finally {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  }
});
