import { useEffect, useState } from 'react';

const subscribers = new Set<(width: number) => void>();

function onResize() {
  const width = window.innerWidth;
  subscribers.forEach((notify) => notify(width));
}

// Keep one listener even for dashboards with many independent charts.
// A fixed desktop chart only needs to know when it crosses the breakpoint.
export function useViewportWidth(
  mode: 'exact' | 'chart' | 'breakpoint' = 'exact',
) {
  // Mobile chart heights cap at 400px (80% of 500px). Compare layout
  // buckets but retain the real width that produced the current layout.
  const bucket = (width: number) => {
    if (mode === 'exact') return width;
    if (width > 768) return 769;
    return mode === 'breakpoint' ? 768 : Math.min(500, width);
  };
  const [size, setSize] = useState(() =>
    typeof window === 'undefined' ? 768 : window.innerWidth,
  );
  useEffect(() => {
    if (typeof window === 'undefined') return;
    let previous = bucket(size);
    function notify(width: number) {
      const next = bucket(width);
      if (next !== previous) {
        previous = next;
        setSize(width);
      }
    }
    if (!subscribers.size) window.addEventListener('resize', onResize);
    subscribers.add(notify);
    notify(window.innerWidth);
    return () => {
      subscribers.delete(notify);
      if (!subscribers.size) window.removeEventListener('resize', onResize);
    };
  }, [mode]);
  return size;
}
