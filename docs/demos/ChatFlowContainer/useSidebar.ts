import { useEffect, useState } from 'react';

export function useSidebar() {
  const [collapsed, setCollapsed] = useState(false);
  useEffect(() => {
    const compact = window.matchMedia('(max-width: 640px)');
    const sync = () => setCollapsed(compact.matches);
    sync();
    compact.addEventListener('change', sync);
    return () => compact.removeEventListener('change', sync);
  }, []);
  return [collapsed, setCollapsed] as const;
}
