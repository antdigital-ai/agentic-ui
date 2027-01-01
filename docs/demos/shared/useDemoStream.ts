import { useEffect, useRef, useState } from 'react';
import { newEnergyFundContent } from './newEnergyFundContent';
import { RERENDER_CARD_APPENDIX } from './rerenderCardAppendix';

export type SpeedType = 'block' | 'fast' | 'medium' | 'slow';

const source = `${newEnergyFundContent}\n\n${RERENDER_CARD_APPENDIX.trim()}`;

// Store offsets in the original text. Switching modes never reconstructs or
// drops whitespace, and blank lines in fenced code stay inside their block.
const blockEnds: number[] = [];
let fence = '';
let offset = 0;
for (const line of source.split('\n')) {
  const marker = line.trimStart().match(/^(\x60{3,}|~{3,})/)?.[0];
  if (!fence && marker) fence = marker;
  else if (marker?.startsWith(fence) && line.trim() === marker) fence = '';
  offset += line.length + 1;
  if (!fence && !line.trim() && offset < source.length) blockEnds.push(offset);
}

// The fast demo used nested 1ms timers, clamped to 4ms in browsers. Batch
// elapsed characters into a single React update per display frame.
const delay = { fast: 4, medium: 16, slow: 160, block: 50 };

export function useDemoStream() {
  const [speed, setSpeed] = useState<SpeedType>('fast');
  const [isPaused, setIsPaused] = useState(false);
  const [run, setRun] = useState(0);
  const [content, setContent] = useState(
    process.env.NODE_ENV === 'test' ? source : '',
  );
  const [manual, setManual] = useState<string>();
  const cursor = useRef(0);
  const isFinished = manual !== undefined || content === source;
  const playing = !isPaused && !isFinished;

  useEffect(() => {
    if (!playing) return;
    let previous = performance.now();
    let frame: number;
    const tick = (time: number) => {
      const elapsed = Math.min(200, time - previous);
      const steps = Math.floor(elapsed / delay[speed]);
      if (steps > 0) {
        previous = time - (elapsed % delay[speed]);
        const start = cursor.current;
        let end =
          speed === 'block'
            ? (blockEnds.find((point) => point > start) ?? source.length)
            : Math.min(start + steps, source.length);
        if (end < source.length && /[\uDC00-\uDFFF]/.test(source[end])) end++;
        cursor.current = end;
        setContent(source.slice(0, end));
        if (end === source.length) return;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, speed, run]);

  const reset = (paused: boolean) => {
    cursor.current = 0;
    setContent('');
    setManual(undefined);
    setIsPaused(paused);
    setRun((n) => n + 1);
  };

  return {
    content: manual ?? content,
    isFinished,
    isPaused,
    setIsPaused,
    speed,
    setSpeed,
    manualContentMode: manual !== undefined,
    setManual,
    restart: () => reset(false),
    clearContent: () => reset(true),
  };
}
