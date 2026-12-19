interface ModelCase {
  name: string;
  detail: string;
  description: string;
  actions: string[];
}
export const modelCases: Record<string, ModelCase[]> = {
  'result-model-errors': [
    {
      name: '4.1 · 模型短暂波动',
      detail: '正在重新连接模型 2/5',
      description: '暂无法连接当前模型，本轮未完成。',
      actions: ['debug', 'retry', 'feedback'],
    },
    {
      name: '4.2 · 模型输出异常',
      detail: '正在重新生成回答 2/5',
      description: '模型输出异常，本轮未完成。',
      actions: ['debug', 'feedback'],
    },
    {
      name: '4.3 · 无法连接模型服务',
      detail: '正在重新连接模型 2/5',
      description: '暂无法连接当前模型，本轮未完成。',
      actions: ['debug', 'feedback'],
    },
    {
      name: '4.4 · 流式输出停滞',
      detail: '正在重新获取回答 2/5',
      description: '模型长时间未返回新内容，本轮未完成。',
      actions: ['debug', 'feedback'],
    },
    {
      name: '4.5 · 首个响应超时',
      detail: '正在重新请求模型 2/5',
      description: '等待模型响应超时，本轮未完成。',
      actions: ['debug', 'feedback'],
    },
    {
      name: '4.6 · 模型结果未返回',
      detail: '正在重新请求模型 2/5',
      description: '未收到模型结果，本轮未完成。',
      actions: ['debug', 'feedback'],
    },
    {
      name: '4.7 · 返回空响应',
      detail: '正在重新生成回答 2/5',
      description: '模型未返回可用内容，本轮未完成。',
      actions: ['debug', 'feedback'],
    },
    {
      name: '4.8 · 仅返回推理',
      detail: '正在重新生成回答 2/5',
      description: '模型未生成可见回答，本轮未完成。',
      actions: ['debug', 'feedback'],
    },
    {
      name: '4.9 · 模型服务异常',
      detail: '正在重新请求模型 2/5',
      description: '模型服务暂无法处理请求，本轮未完成。',
      actions: ['debug', 'feedback'],
    },
    {
      name: '4.10 · 模型输出截断',
      detail: '正在恢复回答 2/5',
      description: '模型输出中断，本轮未完成。',
      actions: ['debug', 'feedback'],
    },
    {
      name: '4.11 · 模型服务过载',
      detail: '正在重新请求模型 2/5',
      description: '模型服务繁忙，本轮未完成。',
      actions: ['debug', 'feedback'],
    },
    {
      name: '4.12 · 部分输出后断流',
      detail: '正在恢复回答 2/5',
      description: '模型连接中断，本轮未完成。',
      actions: ['debug', 'feedback'],
    },
  ],
  'model-config': [
    {
      name: '4.13 · 请求参数被拒绝',
      detail: '可修正参数时，自动重跑',
      description: '当前模型未能处理请求。请在输入框中切换模型后再试。',
      actions: [],
    },
    {
      name: '4.14 · 模型服务认证异常',
      detail: '可刷新凭据时，自动恢复',
      description: '当前模型暂不可用，本轮未完成。请在输入框中切换模型后再试。',
      actions: [],
    },
    {
      name: '4.15 · 当前模型无访问权限',
      detail: '等待获得权限或更换模型',
      description: '当前模型不可访问，本轮未完成。请在输入框中切换模型后再试。',
      actions: [],
    },
    {
      name: '4.16 · 已启用服务均未提供该模型',
      detail: '刷新目录后仍无可用模型',
      description: '已启用的服务均未提供该模型。请在输入框中切换模型后再试。',
      actions: [],
    },
    {
      name: '4.17 · 旧版自动选模配置',
      detail: '旧配置无法解析为可用模型',
      description: '当前设置无法自动选择模型。请在输入框中切换模型后再试。',
      actions: [],
    },
    {
      name: '4.18 · 自动选择可用模型未开启',
      detail: '自动选模明确关闭',
      description: '自动选择可用模型未开启。请在输入框中切换模型后再试。',
      actions: [],
    },
    {
      name: '4.19 · 目标模型不存在或目录失效',
      detail: '刷新目录后，目标仍不可用',
      description: '当前模型已不可用。请在输入框中切换模型后再试。',
      actions: [],
    },
    {
      name: '4.20 · 输出与思考预算冲突',
      detail: '可调整冲突参数时，自动重跑',
      description:
        '当前模型无法按这组参数生成回答。请在输入框中切换模型后再试。',
      actions: [],
    },
    {
      name: '4.21 · 模型服务接口不可用',
      detail: '已确认地址或接口路径错误',
      description:
        '暂时无法连接当前模型，本轮未完成。请在输入框中切换模型后再试。',
      actions: [],
    },
  ],
  'tool-turn-errors': [
    {
      name: '4.22 · 终端运行异常',
      detail: '核实命令是否执行，再决定是否重跑',
      description: '系统执行异常，本轮未完成。',
      actions: ['debug', 'retry', 'feedback'],
    },
    {
      name: '4.23 · 工具调用异常',
      detail: '确认可安全重复调用时，自动恢复',
      description: '系统执行异常，本轮未完成。',
      actions: ['debug', 'retry', 'feedback'],
    },
    {
      name: '4.24 · 检索异常',
      detail: '确认可重新检索时，自动恢复',
      description: '系统执行异常，本轮未完成。',
      actions: ['debug', 'retry', 'feedback'],
    },
    {
      name: '4.25 · 文件读取异常',
      detail: '文件仍可访问时，可重新读取',
      description: '系统执行异常，本轮未完成。',
      actions: ['debug', 'retry', 'feedback'],
    },
    {
      name: '4.26 · 请求本轮不可用的工具',
      detail: '有可用替代工具时，重新规划',
      description: '系统执行异常，本轮未完成。',
      actions: ['debug', 'feedback'],
    },
    {
      name: '4.27 · 后台过程异常',
      detail: '先确认进程状态，再决定是否重跑',
      description: '系统执行异常，本轮未完成。',
      actions: ['debug', 'retry', 'feedback'],
    },
  ],
};
