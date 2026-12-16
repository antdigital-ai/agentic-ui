import { modelCases } from './modelCases';

export interface Example {
  id: string;
  name: string;
  variants?: string[];
  states?: string[];
}
export interface Group {
  name: string;
  examples: Example[];
}

const process = ['进行中', '已完成', '展开过程', '失败／异常', '回看'];
const approval = ['等待授权', '已完成', '用户已拒绝'];
const connection = ['等待连接', '已连接', '连接失败'];
const item = (
  id: string,
  name: string,
  variants?: string[],
  states?: string[],
): Example => ({ id, name, variants, states });
const step = (id: string, name: string, variants?: string[]) =>
  item(id, name, variants, process);
export const groups: Group[] = [
  {
    name: '整轮状态',
    examples: [
      item('user-message', '用户消息气泡', [
        '短文本',
        '文件附件',
        '图片附件',
        '长文本',
      ]),
      item('identity', '助理身份', ['文字头像', '图片头像', '表情头像']),
      step('turn-summary', '整轮进度汇总', ['处理中', '等待批准', '等待回答']),
      item(
        'turn-running-footer',
        '整轮进度页脚',
        ['图标', 'Token', '头像', '长时间无响应'],
        ['进行中', '已完成'],
      ),
      step('plan-card', '计划卡片', ['新建计划', '更新进度']),
      step('goal-create', '创建目标回执'),
      step('goal-receipt', '目标状态回执', [
        '标记完成',
        '标记受阻',
        '调整预算',
      ]),
      step('loop-receipt', '循环任务结束回执', ['已完成', '已停止', '已失败']),
      step('narrative', '中间正文'),
      step('tool-group', '工具聚合'),
      step('group-commands', '连续终端命令'),
      step('group-reads', '多文件读取'),
      step('group-edits', '多文件编辑'),
      step('group-searches', '文件检索组'),
      step('subagent-calls', '子 Agent 聚合'),
      step('tool-call', '终端命令', ['有执行目的', '无执行目的']),
      step('tool-glob', '按文件名查找', [
        '完整文件名',
        '文件后缀',
        '文件名前缀',
      ]),
      step('file-search', '在文件中搜索关键词', ['文件', '文件夹']),
      step('read-file', '读取文件'),
      step('file-edit', '编辑文件'),
      step('read-image', '查看图片'),
      step('generate-image', '生成图片'),
      step('generate-video', '生成视频'),
      step('tool-mind-citations', 'Mind 知识库检索', ['单库检索', '跨库检索']),
      step('web-search', '网页搜索'),
      step('tool-fetch', '网页读取'),
      step('tool-navigation', '浏览器导航', ['Chrome 专用', '通用浏览器']),
      step('tool-computer', '电脑控制'),
      step('goal-details', '读取目标详情'),
      step('generic-tool-call', '通用工具调用'),
      step('tool-skill', '加载技能'),
      step('tool-subagent', '子 Agent 调用'),
      step('subagent-team', '本轮子 Agent 成员'),
      step('thought', '思考'),
      step('model-fallback', '自动切换候选模型'),
      step('compressing', '上下文压缩', [
        '自动 · 仅提示',
        '自动 · 带摘要',
        '手动 · 已压缩',
        '手动 · 无需压缩',
      ]),
      step('model-retry', '网络与模型恢复', [
        '网络重连',
        '等待首次响应',
        '等待重试',
        '模型重连',
        '重连（无次数）',
        '重新生成',
        '重新获取',
        '重新请求',
        '恢复回答',
      ]),
      item('session-model-change', '会话模型变更'),
      item('session-fork', '会话分支'),
    ],
  },
  {
    name: '用户介入',
    examples: [
      item('plan-v2-review', '计划审阅', undefined, [
        '待审阅',
        '已确认',
        '已放弃',
      ]),
      item('code-terminal-approval', '命令审批', undefined, [
        '等待审批',
        ...approval.slice(1),
      ]),
      item('video-approval', '视频生成审批', undefined, [
        '等待确认',
        '已确认',
        '用户已拒绝',
      ]),
      item('work-site-approval', '网站访问授权', undefined, approval),
      item('work-app-approval', '应用操作授权', undefined, approval),
      item('work-expert-service', '专家服务连接', undefined, connection),
      item('system-feature-card', '系统功能卡片', undefined, connection),
      item(
        'market-recommendation',
        '市场推荐',
        ['专家', '技能', '连接器'],
        ['待选择', '已添加', '已跳过'],
      ),
      item('ask-user-question', '用户反问', undefined, [
        '等待回答',
        '已回答',
        '已跳过',
        '已取消',
        '无回答',
      ]),
    ],
  },
  {
    name: '结果',
    examples: [
      item('background-return', '后台任务主动回复'),
      item('final-reply', '最终回复'),
      item('markdown-text', '正文段落'),
      item('markdown-bold', '局部加粗'),
      item('markdown-plain', '普通行内代码'),
      item('markdown-available', '可打开的文件引用'),
      item('markdown-missing', '文件不可用'),
      item('markdown-refreshing', '文件重新检查中'),
      item('markdown-url', '网页链接'),
      item('markdown-unordered', '无序列表'),
      item('markdown-ordered', '有序列表'),
      item('markdown-task-list', '任务列表'),
      item('markdown-details', '可折叠正文'),
      item('markdown-footnotes', '脚注'),
      item('markdown-highlight', '高亮'),
      item('markdown-sup-sub', '上下标'),
      item('markdown-kbd', '键盘按键'),
      item('markdown-quote', '引用'),
      item('markdown-block', '代码块'),
      item('markdown-table', '表格'),
      item('markdown-mermaid', 'Mermaid 图表'),
      item('markdown-math-inline', '行内公式'),
      item('markdown-math-block', '块级公式'),
      item('reply-mind-citations', 'Mind 引用来源'),
      item('loop-summary', '循环最终总结'),
      item('code-card', '文件变更摘要'),
      item('reply-actions', '回复操作栏'),
      item('reply-actions-knowledge', '保存到知识库'),
      item('reply-actions-code', '引用与工作树'),
    ],
  },
  {
    name: '产物交付',
    examples: [
      item('artifact', '单个文件', ['PDF', 'PPTX', 'DOCX', 'Excel', 'HTML']),
      item('artifact-multiple', '多个文件', ['默认并列', '超过 6 个文件']),
      item('artifact-mixed', '文件与配图', ['单文件＋配图', '多文件＋配图']),
      item('artifact-images', '图片交付'),
      item('ppt-progress', 'PPT 生成进度', undefined, [
        '生成中',
        '待继续',
        '编辑中',
        '已交付',
        '已停止',
        '生成失败',
      ]),
    ],
  },
  {
    name: '报错',
    examples: [
      item('quota-turn-personal', '回答中用尽额度 · 个人'),
      item('quota-turn-team', '回答中用尽额度 · 团队'),
      item('send-blocked', '发送前用尽额度 · 个人'),
      item('send-blocked-team', '发送前用尽额度 · 团队'),
      item('turn-blocked-card', '境外模型额度不足'),
      item('quota-home', '首页额度提醒', ['个人用户', '团队成员']),
      item('stopped-partial', '已输出部分结果时停止'),
      item('network-queue', '重连中发送'),
      item('failed', '重连耗尽'),
      item('failed-history', '重连耗尽 · 历史'),
      item(
        'result-model-errors',
        '模型运行异常',
        modelCases['result-model-errors'].map((m) => m.name),
      ),
      item(
        'model-config',
        '配置、权限与参数',
        modelCases['model-config'].map((m) => m.name),
      ),
      item('tool-step-error', '单步异常 · 本轮继续'),
      item(
        'tool-turn-errors',
        '工具与后台异常',
        modelCases['tool-turn-errors'].map((m) => m.name),
      ),
      item('model-history', '模型异常 · 历史'),
      item('exit-interrupted', '重开后无法继续'),
      item('cooldown', '发送冷却倒计时'),
      item('send-notices', '冷却时间未知'),
      item('input-limit', '发送前内容超限'),
      item('command-refused', '拒绝终端授权'),
      item('image-unsupported', '模型不支持图片'),
      item('attachment-limit', '选择的附件超限'),
      item('attachment-sent', '发送后附件超限'),
      item('content-policy', '内容安全拦截'),
      item('message-errors', '消息未发送'),
      item('directory-reference', '目录无法引用'),
      item('unknown-error', '未知异常'),
      item('send-blocked-login', '对话授权失效'),
      item('turn-incomplete', '回合未完成', [
        '回复长度上限',
        '请求次数上限',
        '自动修正后未完成',
      ]),
      item('result-service-recovery', '服务连接', [
        '传输中断',
        '本地引擎不可用',
      ]),
    ],
  },
];

export interface ExampleProps {
  id: string;
  state: number;
  variant: number;
}
