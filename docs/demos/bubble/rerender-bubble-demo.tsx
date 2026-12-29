import {
  BubbleList,
  MessageBubbleData,
  type ContentThrottleOptions,
} from '@ant-design/agentic-ui';
import {
  Button,
  ClearOutlined,
  InputNumber,
  PauseCircleOutlined,
  PlayCircleOutlined,
  Radio,
  ReloadOutlined,
  Space,
  Switch,
} from '@ant-design/agentic-ui/Primitives';
import React, { useMemo, useState } from 'react';
import { useDemoStream, type SpeedType } from '../shared/useDemoStream';

const DEFAULT_CHARS_PER_FRAME = 3;
const DEFAULT_THROTTLE_SPEED = 1;
const CHARS_PER_FRAME_MIN = 1;
const CHARS_PER_FRAME_MAX = 50;
const THROTTLE_SPEED_MIN = 0.25;
const THROTTLE_SPEED_MAX = 4;

const STREAM_PLACEHOLDER = '\u200b';
const fieldStyle: React.CSSProperties = {
  display: 'inline-flex',
  gap: 8,
  alignItems: 'center',
  whiteSpace: 'nowrap',
};

const createInitialMessage = (): MessageBubbleData => ({
  id: 'rerender-bubble-stream',
  role: 'assistant',
  content: STREAM_PLACEHOLDER,
  createAt: Date.now(),
  updateAt: Date.now(),
  isFinished: false,
  meta: {
    avatar:
      'https://mdn.alipayobjects.com/huamei_re70wt/afts/img/A*ed7ZTbwtgIQAAAAAQOAAAAgAemuEAQ/original',
    title: 'MarkdownRenderer · Bubble',
    description: '流式演示',
  },
});

/** 与 docs/demos/rerender.tsx 同源流式逻辑，在 Bubble + renderMode: markdown 内展示。 */
const RerenderBubbleDemo = () => {
  const {
    content,
    isFinished,
    speed,
    setSpeed,
    isPaused,
    setIsPaused,
    clearContent,
    restart,
  } = useDemoStream();
  const [message] = useState(createInitialMessage);
  const [intro] = useState<MessageBubbleData>(() => ({
    id: 'rerender-bubble-intro',
    role: 'assistant',
    content:
      '下面模拟 **流式追加**（与动态 render 演示同源 Markdown）：含标题、图片、链接、思考/回答标签、表格、内置 chart、Mermaid、代码块、提示块、任务列表、脚注、`agentic-ui-task` / `agentic-ui-toolusebar` 与文末 `agentar-card`。',
    createAt: Date.now(),
    updateAt: Date.now(),
    isFinished: true,
    meta: {
      avatar:
        'https://mdn.alipayobjects.com/huamei_re70wt/afts/img/A*ed7ZTbwtgIQAAAAAQOAAAAgAemuEAQ/original',
      title: 'MarkdownRenderer · Bubble',
      description: 'MarkdownRenderer · 流式',
    },
  }));
  const bubbleList = useMemo(
    () => [
      intro,
      {
        ...message,
        content: content || STREAM_PLACEHOLDER,
        isFinished,
        updateAt: Date.now(),
      },
    ],
    [intro, message, content, isFinished],
  );
  const [throttleEnabled, setThrottleEnabled] = useState(true);
  const [charsPerFrame, setCharsPerFrame] = useState(DEFAULT_CHARS_PER_FRAME);
  const [throttleSpeed, setThrottleSpeed] = useState(DEFAULT_THROTTLE_SPEED);
  const throttleOptions = useMemo<ContentThrottleOptions>(() => {
    if (!throttleEnabled) {
      return { enabled: false };
    }
    return {
      enabled: true,
      charsPerFrame,
      speed: throttleSpeed,
    };
  }, [throttleEnabled, charsPerFrame, throttleSpeed]);

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 16,
        padding: 16,
        background: '#f5f5f5',
        boxSizing: 'border-box',
        minHeight: 480,
      }}
    >
      <div
        style={{
          padding: 12,
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
          background: '#fff',
          borderRadius: 8,
          boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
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
        </Space>
        <Space wrap align="center" size={16}>
          <Space>
            <span>流式限流</span>
            <Switch
              aria-label="流式限流"
              checked={throttleEnabled}
              onChange={setThrottleEnabled}
              checkedChildren="开"
              unCheckedChildren="关"
            />
          </Space>
          {throttleEnabled && (
            <>
              <label style={fieldStyle}>
                每帧字符
                <InputNumber
                  style={{ width: 76 }}
                  min={CHARS_PER_FRAME_MIN}
                  max={CHARS_PER_FRAME_MAX}
                  value={charsPerFrame}
                  onChange={(v) =>
                    setCharsPerFrame(
                      typeof v === 'number' ? v : DEFAULT_CHARS_PER_FRAME,
                    )
                  }
                />
              </label>
              <label style={fieldStyle}>
                速度倍率
                <InputNumber
                  style={{ width: 76 }}
                  min={THROTTLE_SPEED_MIN}
                  max={THROTTLE_SPEED_MAX}
                  step={0.25}
                  value={throttleSpeed}
                  onChange={(v) =>
                    setThrottleSpeed(
                      typeof v === 'number' ? v : DEFAULT_THROTTLE_SPEED,
                    )
                  }
                />
              </label>
            </>
          )}
        </Space>
      </div>

      <div style={{ background: '#fff', borderRadius: 8, padding: 16 }}>
        <BubbleList
          bubbleList={bubbleList}
          markdownRenderConfig={{
            renderMode: 'markdown',
            throttleOptions,
          }}
          shouldShowCopy={false}
        />
      </div>

      <div style={{ fontSize: 13, color: '#666', lineHeight: 1.6 }}>
        <p style={{ margin: '0 0 8px' }}>
          与「动态 render」演示共用 <code>newEnergyFundContent</code> +{' '}
          <code>RERENDER_CARD_APPENDIX</code>
          ，流式过程中可观察多种 Markdown / Agentic 块在 <code>
            Bubble
          </code> +{' '}
          <code>markdownRenderConfig.renderMode: &apos;markdown&apos;</code>{' '}
          下的渲染与限流表现（无 Slate 实例）。
        </p>
        <p style={{ margin: '0 0 8px' }}>
          流式进行中需保证 <code>originData.content</code>{' '}
          非空（此处用零宽占位），否则气泡会显示「思考中」加载态。
        </p>
        <p style={{ margin: '0 0 8px' }}>
          通过 <code>markdownRenderConfig.throttleOptions</code>{' '}
          配置流式限流：关闭（<code>enabled: false</code>
          ）时内容随 <code>originData.content</code> 即时渲染；开启后由{' '}
          <code>charsPerFrame</code>、<code>speed</code> 控制每帧推进节奏（消息{' '}
          <code>isFinished: false</code> 时自动视为流式）。
        </p>
        <p style={{ margin: 0 }}>
          与 Slate 打字机动画不同；GPT 风格逐词淡入由{' '}
          <code>throttleOptions.fade</code> 控制（未传时默认开启）。
        </p>
      </div>
    </div>
  );
};

export default RerenderBubbleDemo;
