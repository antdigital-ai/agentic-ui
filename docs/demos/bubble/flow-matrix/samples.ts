import type {
  AttachmentFile,
  FlowChange,
  FlowMedia,
  FlowStep,
  ToolCall,
} from '@ant-design/agentic-ui';
import trend from './trend.mp4';

export const change: FlowChange = {
  name: 'README.md',
  added: 2,
  removed: 1,
  diff: '@@ -1 +1,2 @@\n- 启动项目\n+ 安装依赖 pnpm install\n+ 启动项目 pnpm start',
};
export const sources = [
  {
    title: '项目指南',
    summary: '安装依赖后运行 pnpm start。',
    url: 'https://ant.design/',
  },
  {
    title: '组件文档',
    summary: '通过 BubbleList 展示对话记录。',
    url: 'https://github.com/ant-design/agentic-ui',
  },
];
export const images: FlowMedia[] = ['#4467c0', '#0f8976', '#cc7042'].map(
  (color, i) => {
    const bars = [64, 112, 96, 148, 172]
      .map((height, j) => {
        const h = height - 12 * ((i + j) % 3);
        return (
          '<rect x="' +
          (54 + j * 78) +
          '" y="' +
          (225 - h) +
          '" width="46" height="' +
          h +
          '" rx="6"/>'
        );
      })
      .join('');
    const svg =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 270" width="480" height="270"><rect width="480" height="270" fill="#edf2fa"/><g fill="' +
      color +
      '">' +
      bars +
      '</g></svg>';
    return {
      type: 'image',
      name: '项目趋势-' + (i + 1) + '.svg',
      url: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg),
    };
  },
);
export const video: FlowMedia = {
  type: 'video',
  name: '项目趋势.mp4',
  url: trend,
  poster: images[0].url,
};

export function attachments(names: string[], photos = 0) {
  if (typeof File === 'undefined') return;
  const files = new Map<string, AttachmentFile>();
  function add(name: string, url: string, type: string) {
    files.set(
      name,
      Object.assign(new File([name], name, { type }), { url, uuid: name }),
    );
  }
  names.forEach((name) =>
    add(
      name,
      'data:text/plain;charset=utf-8,' + encodeURIComponent(name),
      'application/octet-stream',
    ),
  );
  images
    .slice(0, photos)
    .forEach((image) => add(image.name, image.url, 'image/svg+xml'));
  return files;
}

export function tool(
  kind: FlowStep['kind'],
  target: string,
  flow: Partial<FlowStep> = {},
  content?: React.ReactNode,
): ToolCall {
  return {
    id: kind + '-' + target,
    status: 'success',
    toolName: '',
    toolTarget: target,
    flow: { kind, ...flow },
    content,
  };
}
