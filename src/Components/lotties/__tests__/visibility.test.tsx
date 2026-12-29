import { render, waitFor } from '@testing-library/react';
import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { createLottieComponent } from '../createLottieComponent';
const player = vi.hoisted(() => ({ pause: vi.fn(), play: vi.fn() }));
vi.mock('lottie-react', () => ({
  default: ({ lottieRef }: { lottieRef: React.Ref<unknown> }) => {
    const animationContainerRef = React.useRef<HTMLDivElement>(null);
    React.useImperativeHandle(
      lottieRef,
      () => ({ ...player, animationContainerRef }),
      [],
    );
    return <div ref={animationContainerRef} />;
  },
}));
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.clearAllMocks();
});
it('respects reduced motion when intersection tracking is unavailable', async () => {
  vi.stubGlobal('IntersectionObserver', undefined);
  const motion = Object.assign(new EventTarget(), { matches: true });
  vi.stubGlobal('matchMedia', () => motion);
  const Spinner = createLottieComponent({ loadJson: async () => ({}) });
  const { unmount } = render(<Spinner />);
  await waitFor(() => expect(player.pause).toHaveBeenCalledOnce());
  motion.matches = false;
  motion.dispatchEvent(new Event('change'));
  expect(player.play).toHaveBeenCalledOnce();
  unmount();
  motion.matches = true;
  motion.dispatchEvent(new Event('change'));
  expect(player.pause).toHaveBeenCalledOnce();
});
it('pauses offscreen loops, resumes only visible animations and disconnects', async () => {
  const observe = vi.fn(),
    disconnect = vi.fn();
  let notify: (entries: { isIntersecting: boolean }[]) => void = () => {};
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(fn: typeof notify) {
        notify = fn;
      }
      observe = observe;
      disconnect = disconnect;
    },
  );
  const Spinner = createLottieComponent({ loadJson: async () => ({}) });
  const { unmount } = render(<Spinner />);
  await waitFor(() => expect(observe).toHaveBeenCalled());
  notify([]);
  expect(player.pause).not.toHaveBeenCalled();
  notify([{ isIntersecting: false }]);
  notify([{ isIntersecting: false }]);
  expect(player.pause).toHaveBeenCalledOnce();
  vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
  notify([{ isIntersecting: true }]);
  expect(player.play).not.toHaveBeenCalled();
  vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
  document.dispatchEvent(new Event('visibilitychange'));
  expect(player.play).toHaveBeenCalledOnce();
  unmount();
  expect(disconnect).toHaveBeenCalledOnce();
});
