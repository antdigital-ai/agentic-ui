const raf = Object.assign(
  (callback: FrameRequestCallback) =>
    typeof requestAnimationFrame === 'function'
      ? requestAnimationFrame(callback)
      : window.setTimeout(() => callback(Date.now()), 16),
  {
    cancel: (id: number) =>
      typeof cancelAnimationFrame === 'function'
        ? cancelAnimationFrame(id)
        : clearTimeout(id),
  },
);
export default raf;
