import {
  ToolUseBar,
  mapAIToolParts,
  type AIToolPart,
} from '@ant-design/agentic-ui';
import React, { useState } from 'react';
const request: AIToolPart = {
  type: 'tool-exportReport',
  toolCallId: 'export',
  title: '导出周报',
  state: 'approval-requested',
  approval: { id: 'one-export' },
  input: { filename: 'weekly.csv', rows: 36 },
};
export default function Demo() {
  const [part, setPart] = useState(request);
  const tools = mapAIToolParts([part], {
    inputRender: () => <p>将 36 条记录写入 weekly.csv</p>,
    outputRender: ({ output }) => <strong>{String(output)}</strong>,
    onApproval: ({ approved }) =>
      setPart({
        ...request,
        state: approved ? 'output-available' : 'output-denied',
        output: approved ? '已导出 36 条记录' : undefined,
      }),
  });
  return (
    <div>
      <ToolUseBar
        key={part.state}
        tools={tools}
        defaultExpandedKeys={part.state === 'output-available' ? ['export'] : []}
      />
      {part !== request && (
        <button type="button" onClick={() => setPart(request)}>
          重新演示
        </button>
      )}
    </div>
  );
}
