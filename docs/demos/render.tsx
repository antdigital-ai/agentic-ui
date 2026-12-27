import { MarkdownEditor } from '@ant-design/agentic-ui';
import { Card } from '@ant-design/agentic-ui/Primitives';
import React from 'react';
import { newEnergyFundContent } from './shared/newEnergyFundContent';

// Only decorate the outer block. Table cells and list items can contain paragraphs.
const InCard = React.createContext(false);
function BlockCard({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  const nested = React.useContext(InCard);
  if (nested) return <>{children}</>;
  return (
    <InCard.Provider value={true}>
      <Card
        title={title}
        extra={
          <a href="/components/api/" target="_blank" rel="noreferrer">
            查看 API
          </a>
        }
        style={{ marginBottom: 24 }}
        size="small"
      >
        {children}
      </Card>
    </InCard.Provider>
  );
}

export default () => {
  return (
    <div>
      <MarkdownEditor
        width={'100%'}
        height={'100vh'}
        initValue={newEnergyFundContent}
        eleItemRender={(props, defaultDom) => {
          if (
            props.element.type !== 'table-cell' &&
            props.element.type !== 'table-row' &&
            props.element.type !== 'head' &&
            props.element.type !== 'card-before' &&
            props.element.type !== 'card-after'
          ) {
            return (
              <BlockCard title={props.element.type}>{defaultDom}</BlockCard>
            );
          }
          return defaultDom as React.ReactElement;
        }}
      />

      <div style={{ marginTop: '20px', padding: '20px' }}>
        <h4>Props 说明：</h4>
        <ul>
          <li>
            <strong>width</strong>: 编辑器宽度
          </li>
          <li>
            <strong>height</strong>: 编辑器高度
          </li>
          <li>
            <strong>initValue</strong>: 编辑器的初始内容值
          </li>
          <li>
            <strong>eleItemRender</strong>:
            自定义元素渲染函数，用于自定义不同类型元素的渲染方式
          </li>
          <li>
            <strong>props.element.type</strong>:
            元素类型，用于判断是否需要特殊渲染
          </li>
        </ul>
      </div>
    </div>
  );
};
