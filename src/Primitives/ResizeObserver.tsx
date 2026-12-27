import React from 'react';
interface Size {
  width: number;
  height: number;
  offsetWidth: number;
  offsetHeight: number;
}
export default function ObserveSize({
  children,
  onResize,
  disabled,
}: {
  children: React.ReactElement<{ ref?: React.Ref<HTMLElement> }>;
  onResize?: (size: Size, element: HTMLElement) => void;
  disabled?: boolean;
}) {
  const element = React.useRef<HTMLElement | null>(null);
  const callback = React.useRef(onResize);
  callback.current = onResize;
  const ref =
    Number.parseInt(React.version, 10) >= 19
      ? children.props.ref
      : (children as { ref?: React.Ref<HTMLElement> }).ref;
  const assign = React.useCallback(
    (node: HTMLElement | null) => {
      element.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref)
        (ref as React.MutableRefObject<HTMLElement | null>).current = node;
    },
    [ref],
  );
  React.useEffect(() => {
    const node = element.current;
    if (!node || disabled) return;
    function notify() {
      if (!node) return;
      const { width, height } = node.getBoundingClientRect();
      callback.current?.(
        {
          width,
          height,
          offsetWidth: node.offsetWidth,
          offsetHeight: node.offsetHeight,
        },
        node,
      );
    }
    notify();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', notify);
      return () => window.removeEventListener('resize', notify);
    }
    const observer = new ResizeObserver(notify);
    observer.observe(node);
    return () => observer.disconnect();
  }, [disabled, children.type, ref]);
  return React.cloneElement(children, { ref: assign });
}
