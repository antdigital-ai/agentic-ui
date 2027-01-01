import { Keyframes } from '../../Primitives/css';

// Moving the dash leaves the SVG geometry fixed while the ring spins.
const spin = new Keyframes('stopIconRotate', {
  '0%': { strokeDashoffset: 0 },
  '100%': { strokeDashoffset: -100 },
});
export const stopIconRingStyle = {
  animationName: spin,
  animationDuration: '1s',
  animationTimingFunction: 'linear',
  animationIterationCount: 'infinite',
  '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
};
