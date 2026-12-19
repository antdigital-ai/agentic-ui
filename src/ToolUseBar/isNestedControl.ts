import type { MouseEvent } from 'react';

export function isNestedControl(event: MouseEvent<HTMLElement>) {
  // A span or icon inside a custom control belongs to that control, not the row.
  const control = (event.target as Element).closest(
    'a, button, input, textarea, select, label, [role="button"], [role="link"], [contenteditable="true"]',
  );
  return !!control && control !== event.currentTarget;
}
