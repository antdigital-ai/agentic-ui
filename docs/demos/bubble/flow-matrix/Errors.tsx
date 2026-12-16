import {
  Bubble,
  FlowNotice,
  MarkdownInputField,
  ToolUseBar,
  type FlowNoticeProps,
} from '@ant-design/agentic-ui';
import { Flex } from 'antd';
import React, { useState } from 'react';
import type { ExampleProps } from './catalog';
import { modelCases } from './modelCases';
import { tool } from './samples';

const descriptions: Record<string, string> = {
  'turn-blocked-card': '境外模型额度不足，请切换模型后再试。',
  'network-queue': '网络正在重连，消息已加入发送队列。',
  failed: '网络连接中断，本轮未完成。',
  'failed-history': '网络连接中断，本轮未完成。',
  'model-history': '模型服务未响应，本轮未完成。',
  'exit-interrupted': '应用已退出，之前的任务无法继续。',
  cooldown: '后可再次发送。',
  'send-notices': '请求过于频繁，请稍后再试。',
  'input-limit': '单条消息最多 1000 字，请删减或拆分后发送。',
  'image-unsupported': '当前模型不支持图片，请切换模型或移除图片。',
  'attachment-limit': '单个文件不能超过 20 MB，请选择较小的文件。',
  'attachment-sent': '附件过大，本轮未完成。请压缩文件后重新发送。',
  'content-policy': '本轮因内容安全策略中止，请调整内容后再试。',
  'message-errors': '消息未发送，请检查网络后重试。',
  'directory-reference': '无法引用该目录，请确认文件夹仍然存在。',
  'unknown-error': '出现意外情况，本轮未完成。',
  'send-blocked-login': '对话授权已失效，请重新登录以继续。',
};
const actionNames: Record<string, string> = {
  debug: '查看详情',
  feedback: '反馈',
  retry: '重试',
};
export function Errors({ id, variant }: ExampleProps) {
  const [until] = useState(() => Date.now() + 24000);
  const [receipt, setReceipt] = useState('');
  const [cleared, setCleared] = useState(false);
  const [debug, setDebug] = useState(false);
  const model = modelCases[id]?.[variant];
  const quota =
    id.startsWith('quota-') ||
    ['send-blocked', 'send-blocked-team'].includes(id);
  const team = id.endsWith('-team') || (id === 'quota-home' && variant === 1);
  const history = id.endsWith('-history');
  const stopped = id === 'stopped-partial';
  const input =
    quota ||
    [
      'send-blocked-login',
      'network-queue',
      'cooldown',
      'send-notices',
      'input-limit',
      'image-unsupported',
      'attachment-limit',
    ].includes(id);
  const toast = ['message-errors', 'directory-reference'].includes(id);
  const action = (label: string) => ({
    key: label,
    label,
    onClick: () => {
      if (label === '查看详情') {
        setDebug((v) => !v);
        return;
      }
      if (label === '重试' || label === '继续' || input) setCleared(true);
      setReceipt('示例已响应「' + label + '」');
    },
  });
  if (id === 'tool-step-error' || id === 'command-refused') {
    const refused = id === 'command-refused';
    return (
      <ToolUseBar
        defaultExpandedKeys={['command-检查启动脚本']}
        tools={[
          {
            ...tool('command', '检查启动脚本', {
              command: 'pnpm run check',
              decision: refused
                ? {
                    type: 'command',
                    title: '允许执行？',
                    result: { action: 'reject' },
                  }
                : undefined,
            }),
            status: 'error',
            errorMessage: refused ? undefined : '未找到检查脚本。',
          },
          tool(
            'message',
            refused ? '已跳过此命令。' : '我会继续检查现有的配置文件。',
          ),
        ]}
      />
    );
  }
  const notice: FlowNoticeProps = {
    variant: history
      ? 'inline'
      : toast
        ? 'toast'
        : id === 'input-limit' || id === 'attachment-limit'
          ? 'field'
          : 'card',
    duration: 6000,
    severity:
      history || id === 'network-queue'
        ? 'info'
        : quota || id === 'cooldown'
          ? 'warning'
          : 'error',
    description: model?.description ?? descriptions[id],
    actions: (model
      ? model.actions.map((k) => actionNames[k])
      : [
            'failed',
            'unknown-error',
            'exit-interrupted',
            'message-errors',
          ].includes(id)
        ? ['重试', '反馈']
        : []
    ).map(action),
    history,
  };
  if (id === 'cooldown') {
    notice.title = '请求过于频繁，暂时无法发送';
    notice.until = until;
  }
  if (id === 'turn-incomplete') {
    notice.description = [
      '已达到回复长度上限，本轮未完成。',
      '已达到请求次数上限，本轮未完成。',
      '自动修正后仍未完成任务。',
    ][variant];
    notice.actions = [action('继续')];
  }
  if (id === 'result-service-recovery') {
    notice.description = variant
      ? '本地引擎不可用，请重新启动。'
      : '服务连接中断，任务状态未知。请查看会话的后续进展。';
    notice.actions = [action(variant ? '重新启动' : '查看任务状态')];
  }
  if (id === 'send-blocked-login') {
    notice.title = '暂时无法发送';
    notice.actions = [action('重新登录')];
  }
  if (quota) {
    notice.title = id === 'quota-home' ? '剩余额度不足 10%' : '本周额度已用尽';
    notice.description =
      id === 'quota-home'
        ? '仍可正常发送。'
        : team
          ? '请联系团队管理员增加额度。'
          : '额度将在周一 00:00 刷新。';
    notice.actions = (team ? ['联系管理员'] : ['增加额度', '升级套餐']).map(
      action,
    );
  }
  const partial = stopped
    ? '第一件事是开通账号，确认邮箱和办公工具都可以使用。第二件事是'
    : id.startsWith('quota-turn')
      ? '本周进展已整理出两项。\n\n- 用户认证模块已完成联调。\n- 项目结构已初始化。'
      : '';
  return (
    <Flex vertical gap={12}>
      {(partial || (!input && !toast)) && (
        <Bubble
          originData={{
            id,
            role: 'assistant',
            content:
              partial +
              (stopped && cleared
                ? '参加项目介绍会。第三件事是完成开发环境配置。'
                : ''),
            isFinished: true,
            isAborted: stopped && !cleared,
            createAt: 0,
            updateAt: 18000,
            extra: {
              flow: {
                history,
                notice: stopped || input || cleared ? undefined : notice,
              },
            },
          }}
          onReply={() => {
            setCleared(true);
            setReceipt('已继续回答');
          }}
        />
      )}
      {input && (
        <MarkdownInputField
          placeholder="输入消息"
          sendNotice={
            cleared ? undefined : { ...notice, block: id !== 'quota-home' }
          }
          onSend={async (value) => setReceipt('已发送 ' + value)}
        />
      )}
      {toast && <FlowNotice {...notice} />}
      {model && debug && <small>{model.detail}</small>}
      {receipt && <small role="status">{receipt}</small>}
    </Flex>
  );
}
