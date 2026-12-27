import React, { useEffect, useState } from 'react';
import { ConfigProvider, theme } from '../src/Primitives';
import zhCN from '../src/Primitives/zhCN';

const DARK_CLASS = 'dark';

function useDarkMode() {
  const [isDark, setIsDark] = useState(
    () =>
      typeof document !== 'undefined' &&
      document.documentElement.classList.contains(DARK_CLASS),
  );

  useEffect(() => {
    const rootElement = document.documentElement;
    const observer = new MutationObserver(() => {
      setIsDark(rootElement.classList.contains(DARK_CLASS));
    });
    observer.observe(rootElement, {
      attributes: true,
      attributeFilter: ['class'],
    });
    return () => observer.disconnect();
  }, []);

  return isDark;
}

export default function DemoProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const isDark = useDarkMode();

  return (
    <ConfigProvider
      locale={zhCN}
      theme={{
        algorithm: isDark ? theme.darkAlgorithm : theme.defaultAlgorithm,
      }}
    >
      {children}
    </ConfigProvider>
  );
}
