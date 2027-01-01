import React from 'react';
export function useMergedState<T>(
  initial: T | (() => T),
  options: {
    value?: T;
    defaultValue?: T;
    onChange?: (next: T, prev: T) => void;
    postState?: (next: T) => T;
  } = {},
) {
  const [inner, update] = React.useState<T>(() =>
    options.defaultValue !== undefined
      ? options.defaultValue
      : typeof initial === 'function'
        ? (initial as () => T)()
        : initial,
  );
  const current = options.value === undefined ? inner : options.value;
  const value = options.postState ? options.postState(current) : current;
  const latest = React.useRef({ value, options });
  latest.current = { value, options };
  const set = React.useCallback((action: React.SetStateAction<T>) => {
    const { value: prev, options: config } = latest.current;
    const next =
      typeof action === 'function' ? (action as (old: T) => T)(prev) : action;
    if (Object.is(prev, next)) return;
    if (config.value === undefined) {
      latest.current.value = next;
      update(() => next);
    }
    config.onChange?.(next, prev);
  }, []);
  return [value, set] as const;
}
