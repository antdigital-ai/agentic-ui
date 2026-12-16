import React from 'react';

// Keep the same drawing area, stroke and optical margins at both UI sizes.
const paths = {
  assistant:
    'M12 2v4M6 6h12a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V9a3 3 0 0 1 3-3ZM8 11v3m8-3v3',
  group: 'M9 3h6v6H9zM3 15h6v6H3zM15 15h6v6h-6zM12 9v3m-6 3v-3h12v3',
  goal: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0Z',
  branch:
    'M6 9v6m0 0c0-5 12-1 12-6M9 6a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM9 18a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM21 6a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
  loop: 'M3 10V8a2 2 0 0 1 2-2h15m-3-3 3 3-3 3m4 5v2a2 2 0 0 1-2 2H4m3-3-3 3 3 3',
  swap: 'M3 7h17l-4-4M21 17H4l4 4',
  retry: 'M20 4v6h-6m6 0a8.5 8.5 0 1 0 0 5',
  compact: 'M3 9h6V3m6 0v6h6M3 15h6v6m6 0v-6h6',
  skill:
    'M11 9a6 6 0 0 1 8-6l-4 4 2 2 4-4a6 6 0 0 1-7 8l-7 7a2.5 2.5 0 0 1-4-4z',
  presentation: 'M2 4h20M4 4v12h16V4M12 16v5m-4 0h8M8 12l3-3 2 2 3-3',
  read: 'M5 3h10l4 4v14H5zM9 11h6m-6 5h6',
  file: 'M5 3h9l5 5v13H5zM14 3v5h5',
  command:
    'M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2ZM6 9l3 3-3 3m6 0h5',
  edit: 'M4 15 16 3a2 2 0 0 1 3 0l2 2a2 2 0 0 1 0 3L9 20l-6 1zM14 5l5 5',
  app: 'M3 4h18v13H3zM12 17v4m-4 0h8',
  globe:
    'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM3 12h18M12 3c-5 5-5 13 0 18 5-5 5-13 0-18Z',
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6',
  thinking: 'M9 17c0-3-4-3-4-8a7 7 0 0 1 14 0c0 5-4 5-4 8zM10 21h4',
  plan: 'M3 5h1m5 0h12M3 12h1m5 0h12M3 19h1m5 0h12',
  image:
    'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM3 18l5-5 3 3 5-6 5 6M9 8h.5',
  video:
    'M5 5h9a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM16 10l6-4v12l-6-4',
  play: 'M7 4l12 8-12 8z',
  tool: 'M8 3v5m8-5v5M5 8h14v3a7 7 0 0 1-14 0zM12 18v3',
  loading: 'M12 3a9 9 0 1 1-9 9',
  left: 'm15 5-7 7 7 7',
  right: 'm9 5 7 7-7 7',
  back: 'M4 14h11a5 5 0 0 0 0-10h-3M9 9l-5 5 5 5',
  enter: 'M20 5v10H4m5-5-5 5 5 5',
  book: 'M3 4q5-1 9 2 4-3 9-2v15q-5-1-9 2-4-3-9-2zM12 6v15',
  like: 'M7 10H3v11h4zm0 0 5-8q4 0 2 7h5q3 0 2 4l-2 6q-.5 2-3 2H7',
  copy: 'M11 9h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-8a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2ZM5 15a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2',
  check: 'm4 12 5 5L20 6',
  done: 'm8 12 3 3 5-6',
  error: 'm9 9 6 6m0-6-6 6',
  warning: 'M12 7v6m0 3v.2',
  info: 'M12 8v.2m0 3V17',
  pending: 'M8 12h8',
  shop: 'M4 11v10h16V11M5 3h14l3 7q-3 5-7 0-3 5-6 0-4 5-7 0zM10 21v-5h4v5',
  comment:
    'M6 4h12a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H9l-6 3V7a3 3 0 0 1 3-3ZM8 9h8m-8 4h5',
};

export type FlowIconName = keyof typeof paths | 'dislike';

export function FlowIcon({
  name,
  size = 16,
}: {
  name: FlowIconName;
  size?: number;
}) {
  const dislike = name === 'dislike';
  return (
    <span
      aria-hidden="true"
      data-flow-glyph={name}
      style={{
        display: 'inline-flex',
        flexShrink: 0,
        verticalAlign: 'middle',
        lineHeight: 0,
      }}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
        focusable="false"
      >
        {['done', 'error', 'pending', 'warning', 'info'].includes(name) && (
          <circle cx="12" cy="12" r="9.5" />
        )}
        <path
          d={paths[dislike ? 'like' : name]}
          transform={dislike ? 'rotate(180 12 12)' : undefined}
        />
      </svg>
    </span>
  );
}
