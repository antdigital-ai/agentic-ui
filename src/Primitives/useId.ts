import React from 'react';
let counter = 0;
function useFallbackId() {
  return React.useState(() => 'agentic-' + ++counter)[0];
}
export default React.useId ?? useFallbackId;
