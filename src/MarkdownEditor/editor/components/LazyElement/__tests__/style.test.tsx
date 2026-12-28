import { renderHook } from '@testing-library/react';
import { ConfigProvider } from '../../../../../Primitives';
import React from 'react';
import { describe, expect, it } from 'vitest';
import { useStyle } from '../style';

describe('LazyElement style', () => {
  it('useStyle 应返回 hashId', () => {
    const { result } = renderHook(() => useStyle('ant-agentic-lazy-element'), {
      wrapper: ({ children }) => <ConfigProvider>{children}</ConfigProvider>,
    });

    expect(result.current).toBeDefined();
    expect(result.current).toHaveProperty('hashId');
  });
});
