import React, { useEffect, useRef, useState } from 'react';

export interface DemoCardProps {
  /** demo 稳定 ID（对应 /~demos/<demoId> 路由） */
  demoId: string;
  sourcePath?: string;
  /** iframe 高度（dumi 的 iframe=540 语义） */
  height?: number;
  /** demo 容器背景，如 var(--main-bg-color) */
  background?: string;
  title?: string;
  description?: string;
}

const DEFAULT_DEMO_BG = 'var(--main-bg-color, #fff)';

function useNearViewport() {
  const containerRef = useRef<HTMLElement>(null);
  const [isNearViewport, setIsNearViewport] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || isNearViewport) return;

    if (!('IntersectionObserver' in window)) {
      setIsNearViewport(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setIsNearViewport(true);
        observer.disconnect();
      },
      { rootMargin: '300px 0px' },
    );
    observer.observe(container);
    return () => observer.disconnect();
  }, [isNearViewport]);

  return { containerRef, isNearViewport };
}

/**
 * iframe 加载独立 demo 路由页，外层只提供说明与代码操作。
 */
export function DemoCard({
  demoId,
  sourcePath,
  height = 480,
  background = DEFAULT_DEMO_BG,
  title,
  description,
}: DemoCardProps) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [previewHeight, setPreviewHeight] = useState(height);
  const [showSource, setShowSource] = useState(false);
  const { containerRef, isNearViewport } = useNearViewport();

  // Chart legends, filters and statistics can exceed the requested plot height.
  // Leave interactive workspaces and editors at their authored viewport size.
  useEffect(() => {
    const iframe = frame.current;
    if (
      !iframe ||
      !sourcePath?.startsWith('docs/demos/charts/') ||
      typeof ResizeObserver === 'undefined'
    )
      return;
    let observer: ResizeObserver | undefined;
    const observe = () => {
      observer?.disconnect();
      const body = iframe.contentDocument?.body;
      if (!body) return;
      observer = new ResizeObserver(() => {
        const measured = Math.ceil(body.getBoundingClientRect().height);
        if (measured > 0)
          setPreviewHeight(
            Math.min(Math.max(height, measured), Math.max(height, 1000)),
          );
      });
      observer.observe(body);
    };
    iframe.addEventListener('load', observe);
    observe();
    return () => {
      iframe.removeEventListener('load', observe);
      observer?.disconnect();
    };
  }, [isNearViewport, sourcePath, height]);

  return (
    <section ref={containerRef} className="demo-card" data-demo-id={demoId}>
      <div
        className="demo-card__canvas"
        style={{ background, height: previewHeight }}
      >
        {isNearViewport && (
          <iframe
            ref={frame}
            src={`/~demos/${demoId}`}
            title={title ?? demoId}
            data-demo-frame={demoId}
            loading="lazy"
          />
        )}
      </div>
      <div className="demo-card__meta">
        {(title || description) && (
          <div className="demo-card__desc">
            {title && (
              <h5>
                <a href={`/~demos/${demoId}`} target="_blank" rel="noreferrer">
                  {title}
                </a>
              </h5>
            )}
            {description && <p>{description}</p>}
          </div>
        )}
        <a
          className="demo-card__open"
          href={`/~demos/${demoId}`}
          target="_blank"
          rel="noreferrer"
        >
          独立预览 ↗
        </a>
        <button
          type="button"
          className="demo-card__action"
          onClick={() => setShowSource((v) => !v)}
          aria-label={showSource ? 'Collapse Code' : 'Expand Code'}
          aria-expanded={showSource}
        >
          {showSource ? '隐藏代码' : '查看代码'}
        </button>
      </div>
      {showSource && (
        <div className="demo-card__source">
          {sourcePath && (
            <a
              href={`https://github.com/antdigital-ai/agentic-ui/blob/main/${sourcePath}`}
              target="_blank"
              rel="noreferrer"
            >
              {sourcePath}
            </a>
          )}
          <a href={`/~demos/${demoId}`} target="_blank" rel="noreferrer">
            在新窗口打开该示例（源码见 docs/demos）
          </a>
        </div>
      )}
    </section>
  );
}
