import { MarkdownRenderer, useAutoScroll } from '@ant-design/agentic-ui';
import {
  Button,
  ClearOutlined,
  Input,
  PauseCircleOutlined,
  PlayCircleOutlined,
  Radio,
  ReloadOutlined,
  Space,
} from '@ant-design/agentic-ui/Primitives';
import React from 'react';
import { useDemoStream, type SpeedType } from './shared/useDemoStream';

export const RerenderMdDemo = () => {
  const { containerRef } = useAutoScroll();
  const {
    content,
    isFinished,
    isPaused,
    setIsPaused,
    speed,
    setSpeed,
    clearContent,
    restart,
    manualContentMode,
    setManual,
  } = useDemoStream();

  return (
    <div
      id="container"
      ref={containerRef}
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 24,
        backgroundColor: '#fff',
        overflow: 'auto',
        boxSizing: 'border-box',
        maxHeight: 'calc(100vh)',
      }}
    >
      <div
        style={{
          padding: '16px',
          backgroundColor: '#f5f5f5',
          borderRadius: '8px',
          display: 'flex',
          alignItems: 'center',
          gap: '16px',
          position: 'sticky',
          top: 0,
          zIndex: 999,
          boxShadow: '0 2px 8px rgba(0, 0, 0, 0.15)',
        }}
      >
        <Space wrap>
          <span>速度：</span>
          <Radio.Group
            value={speed}
            onChange={(e) => setSpeed(e.target.value as SpeedType)}
            buttonStyle="solid"
          >
            <Radio.Button value="block">逐块</Radio.Button>
            <Radio.Button value="fast">快</Radio.Button>
            <Radio.Button value="medium">中</Radio.Button>
            <Radio.Button value="slow">慢</Radio.Button>
          </Radio.Group>
          <Button
            type="primary"
            icon={isPaused ? <PlayCircleOutlined /> : <PauseCircleOutlined />}
            disabled={isFinished}
            onClick={() => setIsPaused(!isPaused)}
          >
            {isPaused ? '继续' : '暂停'}
          </Button>
          <Button icon={<ClearOutlined />} onClick={clearContent}>
            清空
          </Button>
          <Button type="primary" icon={<ReloadOutlined />} onClick={restart}>
            再来一次
          </Button>
          {manualContentMode && (
            <span style={{ color: '#595959', fontSize: 12 }}>
              已切换为手动编辑；点「再来一次」恢复自动流式演示
            </span>
          )}
        </Space>
      </div>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns:
            'repeat(auto-fit, minmax(min(100%, 320px), 1fr))',
          gap: 24,
        }}
      >
        <Input.TextArea
          value={content}
          onChange={(event) => setManual(event.target.value)}
          aria-label="Markdown 源码，可直接编辑"
          style={{
            width: '100%',
            minWidth: 0,
            whiteSpace: 'pre-wrap',
            height: 'clamp(160px, calc(100vw - 320px), 65vh)',
            backgroundColor: '#f0f0f0',
            padding: 16,
            borderRadius: 8,
            boxShadow: '0 0 10px 0 rgba(0, 0, 0, 0.1)',
            fontFamily: 'monospace',
            fontSize: 14,
            lineHeight: 1.5,
            overflowX: 'auto',
            wordBreak: 'break-all',
            wordWrap: 'break-word',
            border: '1px solid #e0e0e0',
            color: '#333',
            fontWeight: 500,
          }}
        />
        <MarkdownRenderer
          content={content}
          streaming={!manualContentMode && !isFinished}
          style={{ width: '100%' }}
        />
      </div>

      <div style={{ marginTop: '20px', padding: '20px' }}>
        <h4>MarkdownRenderer 模式说明：</h4>
        <ul>
          <li>
            <strong>MarkdownRenderer</strong>: 使用轻量 Markdown 渲染器，不创建
            Slate 实例
          </li>
          <li>
            <strong>content</strong>: markdown 内容字符串（持续增长）
          </li>
          <li>
            <strong>streaming</strong>: 是否处于流式状态
          </li>
          <li>
            <strong>streaming</strong>: 为 true 时启用流式 token
            缓存，避免半截语法误解析
          </li>
          <li>
            文末追加 <strong>agentar-card</strong> 示例：流式结束后应渲染 Schema
            卡片（与编辑器只读态 <code>agentar-card</code> 代码块一致）
          </li>
        </ul>
        <h4>与 Slate 模式对比：</h4>
        <ul>
          <li>
            无需 <code>MarkdownEditorInstance</code>、
            <code>store.updateNodeList</code>、
            <code>parserMarkdownToSlateNode</code>
          </li>
          <li>
            无 Slate Editor 实例、无 Operation 队列、无 History 栈、无 Normalize
          </li>
          <li>
            Markdown → hast → React（两层），而非 Markdown → mdast → Slate →
            React（四层）
          </li>
        </ul>
      </div>
    </div>
  );
};

export default RerenderMdDemo;
