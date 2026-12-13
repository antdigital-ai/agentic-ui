import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach, vi } from 'vitest';

/**
 * Form.Item validation and rc-motion frames can outlive the last render.
 * Keep time moving for user-event and waitFor, then release pending work
 * before Vitest removes the happy-dom window. The rAF stub uses setTimeout.
 */
export function withAntdTimers() {
  beforeEach(() => {
    vi.useFakeTimers({
      toFake: ['setTimeout', 'clearTimeout'],
      shouldAdvanceTime: true,
      advanceTimeDelta: 5,
    });
  });

  afterEach(() => {
    try {
      cleanup();
    } finally {
      vi.clearAllTimers();
      vi.useRealTimers();
    }
  });
}
