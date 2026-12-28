import { ConfigProvider } from '../../../Primitives';
import classNames from 'clsx';
import React, { CSSProperties, useContext } from 'react';
import { Editor, Path, Transforms } from 'slate';

import { ReactEditor, RenderElementProps, RenderLeafProps } from 'slate-react';
import { I18nContext } from '../../../I18n';
import { debugInfo } from '../../../Utils/debugUtils';
import { MarkdownEditorProps } from '../../types';
import { useEditorStore } from '../store';
import { EditorUtils } from '../utils/editorUtils';
import { restoreJinjaDollarInChildren } from '../utils/restoreJinjaDollarInChildren';
import {
  AgenticUiFileMapBlock,
  ReadonlyAgenticUiFileMapBlock,
} from './AgenticUiBlocks/AgenticUiFileMapBlock';
import {
  AgenticUiTaskBlock,
  ReadonlyAgenticUiTaskBlock,
} from './AgenticUiBlocks/AgenticUiTaskBlock';
import {
  AgenticUiToolUseBarBlock,
  ReadonlyAgenticUiToolUseBarBlock,
} from './AgenticUiBlocks/AgenticUiToolUseBarBlock';
import { Blockquote } from './Blockquote';
import { ReadonlyBlockquote } from './Blockquote/ReadonlyBlockquote';
import { Break } from './Break';
import { ReadonlyBreak } from './Break/ReadonlyBreak';
import { WarpCard } from './Card';
import { ReadonlyCard } from './Card/ReadonlyCard';
import { Code } from './Code';
import { ReadonlyCode } from './Code/ReadonlyCode';
import { CommentLeaf } from './CommentLeaf';
import { ComposerChip, ReadonlyComposerChip } from './ComposerChip';
import { FncLeaf } from './FncLeaf';
import { FootnoteDefinition } from './FootnoteDefinition';
import { ReadonlyFootnoteDefinition } from './FootnoteDefinition/ReadonlyFootnoteDefinition';
import { Head } from './Head';
import { ReadonlyHead } from './Head/ReadonlyHead';
import { Hr } from './Hr';
import { ReadonlyHr } from './Hr/ReadonlyHr';
import { EditorImage } from './Image';
import { ReadonlyEditorImage } from './Image/ReadonlyEditorImage';
import { InlineKatex } from './InlineKatex';
import { ReadonlyInlineKatex } from './InlineKatex/ReadonlyInlineKatex';
import { Katex } from './Katex';
import { ReadonlyKatex } from './Katex/ReadonlyKatex';
import { LinkCard } from './LinkCard';
import { ReadonlyLinkCard } from './LinkCard/ReadonlyLinkCard';
import { List, ListItem } from './List';
import { ReadonlyList } from './List/ReadonlyList';
import { ReadonlyListItem } from './List/ReadonlyListItem';
import { Media } from './Media';
import { ReadonlyMedia } from './Media/ReadonlyMedia';
import { Mermaid } from './Mermaid';
import { ReadonlyMermaid } from './Mermaid/ReadonlyMermaid';
import { Paragraph } from './Paragraph';
import { ReadonlyParagraph } from './Paragraph/ReadonlyParagraph';
import { Schema } from './Schema';
import { ReadonlySchema } from './Schema/ReadonlySchema';
import { tableRenderElement } from './Table';
import { ReadonlyTableComponent } from './Table/ReadonlyTableComponent';
import { TagPopup } from './TagPopup';
import { markTagChipWave } from './TagPopup/chipWaveMotion';

/**
 * 性能优化说明：
 *
 * 本文件中的 MElement 和 MLeaf 组件使用了 React.memo 进行性能优化：
 *
 * 1. **避免不必要的重新渲染**：使用自定义比较函数确保只有在 props 真正变化时才重新渲染
 * 2. **快速引用比较**：首先进行引用比较，这是最快的比较方式
 * 4. **批量属性检查**：对 MLeaf 组件使用数组批量检查关键属性
 *
 * 比较文档节点时仍需同步 Slate children、DOM 属性和只读模式。
 */

export const dragStart = (e: React.DragEvent) => {
  e.preventDefault();
  e.stopPropagation();
};

/**
 * 比较两个字符串数组是否相等
 * @param prev - 前一个数组
 * @param next - 下一个数组
 * @returns 是否相等
 */
const areDepsEqual = (prev?: string[], next?: string[]): boolean => {
  if (prev === next) return true;
  if (!prev || !next) return prev === next;
  if (prev.length !== next.length) return false;
  return prev.every((val, index) => val === next[index]);
};

/**
 * 比较函数，用于优化 MElement 组件的渲染性能
 * 比较 hash 和 deps 来判断是否需要重新渲染
 */
const areElementPropsEqual = (
  prevProps: RenderElementProps & { readonly?: boolean; deps?: string[] },
  nextProps: RenderElementProps & { readonly?: boolean; deps?: string[] },
) => {
  if (prevProps.readonly !== nextProps.readonly) return false;
  if (prevProps.children !== nextProps.children) return false;
  if (prevProps.attributes !== nextProps.attributes) return false;

  // 比较 deps，如果 deps 发生变化，需要重新渲染
  if (!areDepsEqual(prevProps.deps, nextProps.deps)) {
    return false;
  }

  // 比较 hash
  const prevHash = (prevProps.element as any)?.hash;
  const nextHash = (nextProps.element as any)?.hash;

  // 如果都有 hash，只比较 hash
  if (prevHash && nextHash && nextProps.readonly && prevProps.readonly) {
    return prevHash === nextHash;
  }

  // 没有 hash 时，回退到引用比较
  return prevProps.element === nextProps.element;
};

const MElementComponent = (
  props: RenderElementProps & {
    readonly?: boolean;
    deps?: string[];
  },
) => {
  debugInfo('MElementComponent - 渲染元素', {
    elementType: props.element.type,
    readonly: props.readonly,
    hasChildren: !!props.children,
  });

  // 只读时 omit deps，减少 props 变更面，利于 Readonly* 的 memo
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- 仅用于从 spread 中排除
  const { deps, ...readonlyElementProps } = props;

  // 表格元素特殊处理（tableRenderElement 内部已处理 readonly）
  const tableDom = tableRenderElement(props, { readonly: props.readonly });
  if (tableDom) {
    return tableDom;
  }

  // 统一处理预览/编辑模式切换
  switch (props.element.type) {
    case 'composer-chip':
      return props.readonly ? (
        <ReadonlyComposerChip {...readonlyElementProps} />
      ) : (
        <ComposerChip {...props} />
      );
    case 'link-card':
      return props.readonly ? (
        <ReadonlyLinkCard {...readonlyElementProps} />
      ) : (
        <LinkCard {...props} />
      );
    case 'blockquote':
      return props.readonly ? (
        <ReadonlyBlockquote {...readonlyElementProps} />
      ) : (
        <Blockquote {...props} />
      );
    case 'head':
      return props.readonly ? (
        <ReadonlyHead {...readonlyElementProps} />
      ) : (
        <Head {...props} />
      );
    case 'hr':
      return props.readonly ? (
        <ReadonlyHr {...readonlyElementProps} />
      ) : (
        <Hr {...props} />
      );
    case 'break':
      return props.readonly ? (
        <ReadonlyBreak {...readonlyElementProps} />
      ) : (
        <Break {...props} />
      );
    case 'katex':
      return props.readonly ? (
        <ReadonlyKatex {...readonlyElementProps} />
      ) : (
        <Katex {...props} />
      );
    case 'inline-katex':
      return props.readonly ? (
        <ReadonlyInlineKatex {...readonlyElementProps} />
      ) : (
        <InlineKatex {...props} />
      );
    case 'mermaid':
      return props.readonly ? (
        <ReadonlyMermaid {...readonlyElementProps} />
      ) : (
        <Mermaid {...props} />
      );
    case 'code':
      return props.readonly ? (
        <ReadonlyCode {...readonlyElementProps} />
      ) : (
        <Code {...props} />
      );
    case 'list-item':
      return props.readonly ? (
        <ReadonlyListItem {...readonlyElementProps} />
      ) : (
        <ListItem {...props} />
      );
    case 'bulleted-list':
    case 'numbered-list':
    case 'list': // 向后兼容
      return props.readonly ? (
        <ReadonlyList {...readonlyElementProps} />
      ) : (
        <List {...props} />
      );
    case 'schema':
    case 'apassify':
    case 'apaasify':
      return props.readonly ? (
        <ReadonlySchema {...readonlyElementProps} />
      ) : (
        <Schema {...props} />
      );
    case 'agentic-ui-task':
      return props.readonly ? (
        <ReadonlyAgenticUiTaskBlock {...readonlyElementProps} />
      ) : (
        <AgenticUiTaskBlock {...props} />
      );
    case 'agentic-ui-toolusebar':
    case 'agentic-ui-usertoolbar':
      return props.readonly ? (
        <ReadonlyAgenticUiToolUseBarBlock {...readonlyElementProps} />
      ) : (
        <AgenticUiToolUseBarBlock {...props} />
      );
    case 'agentic-ui-filemap':
      return props.readonly ? (
        <ReadonlyAgenticUiFileMapBlock {...readonlyElementProps} />
      ) : (
        <AgenticUiFileMapBlock {...props} />
      );
    case 'image':
      return props.readonly ? (
        <ReadonlyEditorImage {...readonlyElementProps} />
      ) : (
        <EditorImage {...props} />
      );
    case 'media':
      return props.readonly ? (
        <ReadonlyMedia {...readonlyElementProps} />
      ) : (
        <Media {...props} />
      );
    case 'footnoteDefinition':
      return props.readonly ? (
        <ReadonlyFootnoteDefinition {...readonlyElementProps} />
      ) : (
        <FootnoteDefinition {...props} />
      );
    case 'card':
      return props.readonly ? (
        <ReadonlyCard {...readonlyElementProps} />
      ) : (
        <WarpCard {...props} />
      );
    case 'card-before':
      return (
        <span
          style={{
            minWidth: 4,
            height: '100%',
            position: 'relative',
            lineHeight: 1,
            zIndex: 99,
            fontSize: '2em',
            overflow: 'hidden',
            display: props.readonly ? 'none' : 'inline-block',
          }}
          data-be={'card-before'}
          {...props.attributes}
        >
          {props.children}
        </span>
      );
    case 'card-after':
      return (
        <span
          style={{
            minWidth: 4,
            height: '100%',
            position: 'relative',
            lineHeight: 1,
            zIndex: 99,
            fontSize: '2em',
            overflow: 'hidden',
            display: props.readonly ? 'none' : 'inline-block',
          }}
          data-be={'card-after'}
          {...props.attributes}
        >
          {props.children}
        </span>
      );

    default:
      return props.readonly ? (
        <ReadonlyParagraph {...readonlyElementProps} />
      ) : (
        <Paragraph {...props} />
      );
  }
};

// 使用 React.memo 优化 MElement 组件的性能
export const MElement = React.memo(MElementComponent, areElementPropsEqual);

/**
 * 比较函数，用于优化 MLeaf 组件的渲染性能。
 * 只读模式下可忽略 tagInputProps。
 */
const areLeafPropsEqual = (
  prev: RenderLeafProps & {
    readonly?: boolean;
    comment?: MarkdownEditorProps['comment'];
    fncProps?: MarkdownEditorProps['fncProps'];
    tagInputProps?: MarkdownEditorProps['tagInputProps'];
    linkConfig?: MarkdownEditorProps['linkConfig'];
  },
  next: RenderLeafProps & {
    readonly?: boolean;
    comment?: MarkdownEditorProps['comment'];
    fncProps?: MarkdownEditorProps['fncProps'];
    tagInputProps?: MarkdownEditorProps['tagInputProps'];
    linkConfig?: MarkdownEditorProps['linkConfig'];
  },
): boolean => {
  if (prev.leaf !== next.leaf) return false;
  if (prev.children !== next.children) return false;
  if (prev.attributes !== next.attributes) return false;
  if (prev.readonly !== next.readonly) return false;
  if (!next.readonly && prev.tagInputProps !== next.tagInputProps) return false;
  if (prev.fncProps !== next.fncProps) return false;
  if (prev.comment !== next.comment) return false;
  if (prev.linkConfig !== next.linkConfig) return false;
  return true;
};

const MLeafComponent = (
  props: RenderLeafProps & {
    readonly?: boolean;
    comment: MarkdownEditorProps['comment'];
    fncProps: MarkdownEditorProps['fncProps'];
    tagInputProps: MarkdownEditorProps['tagInputProps'];
    linkConfig: MarkdownEditorProps['linkConfig'];
  },
) => {
  const { markdownEditorRef, markdownContainerRef } = useEditorStore();
  const context = useContext(ConfigProvider.ConfigContext);
  const { locale } = useContext(I18nContext);
  const mdEditorBaseClass = context?.getPrefixCls('agentic-md-editor-content');
  const leaf = props.leaf;
  debugInfo('MLeafComponent - 渲染叶节点', {
    hasCode: !!leaf.code,
    hasTag: !!leaf.tag,
    hasBold: !!leaf.bold,
    hasItalic: !!leaf.italic,
    hasStrikethrough: !!leaf.strikethrough,
    hasUrl: !!leaf.url,
    hasFnc: !!leaf.fnc,
    hasComment: !!leaf.comment,
    text: leaf.text?.substring(0, 50),
  });

  const style: CSSProperties = {};
  let prefixClassName = '';
  let children = <>{props.children}</>;

  if (leaf.code || leaf.tag) {
    const { text, tag, placeholder, autoOpen, triggerText } = (props?.leaf ||
      {}) as any;
    const { enable, tagTextRender } = props.tagInputProps || {};
    // 只读模式下不渲染 TagPopup 及 Transforms，仅展示 code 样式，提升性能
    if (enable && tag && !props.readonly) {
      children = (
        <>
          <TagPopup
            {...props}
            autoOpen={autoOpen}
            {...props.tagInputProps}
            text={text}
            onSelect={(v, path, tagNode) => {
              if (!v) return;
              if (!path?.length) return;
              if (!markdownEditorRef.current) return;

              // chip 最终文本需在 transform 闭包外也可用，先计算
              const chipNewText =
                tagTextRender?.(
                  {
                    ...props,
                    ...props.tagInputProps,
                    text: v,
                  },
                  `${triggerText ?? '$'}${v}`,
                ) || `${triggerText ?? '$'}${v}`;

              Editor.withoutNormalizing(markdownEditorRef.current, () => {
                // 使用 Point 而不是 Path 来避免 Slate 的 Range 转换问题
                // 先删除节点的全部文本，再在起始位置插入新文本
                const startPoint = Editor.start(
                  markdownEditorRef.current,
                  path,
                );
                const endPoint = Editor.end(markdownEditorRef.current, path);

                // 删除节点的全部文本
                Transforms.delete(markdownEditorRef.current, {
                  at: { anchor: startPoint, focus: endPoint },
                });

                // 在节点起始位置插入新文本
                Transforms.insertText(markdownEditorRef.current, chipNewText, {
                  at: startPoint,
                });

                Transforms.setNodes(
                  markdownEditorRef.current,
                  {
                    tag: true,
                    code: true,
                    placeholder,
                    ...tagNode,
                  },
                  { at: path },
                );
                // tag 处于父节点首位时无 previous，直接插到当前 path，
                // 由 Slate 把已有的 tag 顺势后移，效果等同于"插到 tag 之前"。
                const lastIdx = path[path.length - 1];
                const beforePath = lastIdx > 0 ? Path.previous(path) : path;
                Transforms.insertNodes(
                  markdownEditorRef.current,
                  [{ text: '\uFEFF' }],
                  {
                    at: beforePath,
                  },
                );
              });

              // 登记插入波浪动画（对齐 dtcoder-ide composerChipShimmer）：
              // key 为 chip 最终文本 —— 插入零宽空格后 TagPopup 的 DOM ref
              // 可能解析到旧位置，文本才是稳定的身份标识
              markTagChipWave(markdownEditorRef.current, chipNewText);

              const focusElement = markdownContainerRef.current?.querySelector(
                'div[data-slate-node="value"]',
              ) as HTMLDivElement;

              if (focusElement) {
                focusElement?.focus();
              }

              setTimeout(() => {
                if (!markdownEditorRef.current) return;
                if (!path?.length) return;
                try {
                  // The ﻿ insert above shifted the chip one position forward.
                  // Use chipNewPath (not the original path) to find what comes after.
                  const chipNewPath = [
                    ...path.slice(0, -1),
                    path[path.length - 1] + 1,
                  ];
                  const nextPath = Path.next(chipNewPath);
                  if (!Editor.hasPath(markdownEditorRef.current, nextPath)) {
                    Transforms.insertNodes(
                      markdownEditorRef.current,
                      [{ text: ' ' }],
                      {
                        select: true,
                      },
                    );
                  } else {
                    Transforms.select(markdownEditorRef.current, {
                      anchor: Editor.start(markdownEditorRef.current, nextPath),
                      focus: Editor.start(markdownEditorRef.current, nextPath),
                    });
                  }
                } catch {
                  // path may have become stale after the timeout; ignore
                }
              }, 0);
            }}
            placeholder={
              placeholder || locale?.['input.placeholder'] || '请输入'
            }
          >
            {children}
          </TagPopup>
        </>
      );
    } else {
      prefixClassName = classNames(mdEditorBaseClass + '-inline-code');
      children = <code className={prefixClassName}>{children}</code>;
    }
  }

  if (leaf.highColor) {
    style.color = leaf.highColor;
  }
  if (leaf.color) {
    style.color = leaf.color;
  }
  if (leaf.bold) {
    style.fontWeight = 'bold';
  }
  if (leaf.strikethrough) {
    children = <s>{children}</s>;
  }
  if (leaf.italic) {
    style.fontStyle = 'italic';
  }
  if (leaf.mark && (leaf.text?.length ?? 0) > 0) {
    const markStyle: React.CSSProperties = {};
    if (leaf.markColor) markStyle.color = leaf.markColor;
    if (leaf.markBg) markStyle.backgroundColor = leaf.markBg;
    children = (
      <mark
        data-testid="markdown-mark"
        style={Object.keys(markStyle).length ? markStyle : undefined}
      >
        {leaf.markLabel && (
          <span
            data-testid="markdown-mark-label"
            // 装饰性前缀不属于 Slate 文本模型，避免编辑器把它当作 leaf 文本一部分。
            contentEditable={false}
            style={{
              marginInlineEnd: 4,
              fontSize: '0.85em',
              opacity: 0.75,
              userSelect: 'none',
            }}
          >
            {leaf.markLabel}
          </span>
        )}
        {children}
      </mark>
    );
  }
  if (leaf.html) {
    prefixClassName = classNames(mdEditorBaseClass + '-m-html');
  }
  if (leaf.jinjaVariable) {
    prefixClassName = classNames(
      prefixClassName,
      `${mdEditorBaseClass}-jinja-variable`,
    );
  }
  if (leaf.jinjaTag) {
    prefixClassName = classNames(
      prefixClassName,
      `${mdEditorBaseClass}-jinja-tag`,
    );
  }
  if (leaf.jinjaComment) {
    prefixClassName = classNames(
      prefixClassName,
      `${mdEditorBaseClass}-jinja-comment`,
    );
  }
  if (leaf.jinjaKeyword) {
    prefixClassName = classNames(
      prefixClassName,
      `${mdEditorBaseClass}-jinja-keyword`,
    );
  }
  if (leaf.jinjaString) {
    prefixClassName = classNames(
      prefixClassName,
      `${mdEditorBaseClass}-jinja-string`,
    );
  }
  if (leaf.jinjaNumber) {
    prefixClassName = classNames(
      prefixClassName,
      `${mdEditorBaseClass}-jinja-number`,
    );
  }
  if (leaf.jinjaFilter) {
    prefixClassName = classNames(
      prefixClassName,
      `${mdEditorBaseClass}-jinja-filter`,
    );
  }
  if (leaf.jinjaVariableName) {
    prefixClassName = classNames(
      prefixClassName,
      `${mdEditorBaseClass}-jinja-variable-name`,
    );
  }
  if (leaf.jinjaPlaceholder) {
    prefixClassName = classNames(
      prefixClassName,
      `${mdEditorBaseClass}-jinja-placeholder`,
    );
  }
  if (leaf.jinjaDelimiter) {
    prefixClassName = classNames(
      prefixClassName,
      `${mdEditorBaseClass}-jinja-delimiter`,
    );
  }
  if (leaf.current) {
    style.background = '#f59e0b';
  }

  const selectFormat = () => {
    try {
      if (EditorUtils.isDirtLeaf(props.leaf)) {
        const path = ReactEditor.findPath(
          markdownEditorRef.current,
          props.text,
        );
        if (path) {
          Transforms.select(markdownEditorRef.current, {
            anchor: Editor.start(markdownEditorRef.current, path),
            focus: Editor.end(markdownEditorRef.current, path),
          });
        }
      }
    } catch (e) {}
  };

  // 如果检测到 fnc、identifier 或 fnd，使用 FncLeaf 渲染脚注
  const hasFnc = leaf.fnc || leaf.identifier || leaf.fnd;
  const hasComment = !!leaf.comment;

  if (hasFnc) {
    const fncDom = (
      <FncLeaf
        {...props}
        fncProps={props.fncProps}
        linkConfig={props.linkConfig}
        style={style}
        prefixClassName={prefixClassName}
      />
    );

    // 如果有评论，使用 CommentLeaf 包裹 fnc DOM
    if (hasComment) {
      return (
        <CommentLeaf leaf={props.leaf} comment={props.comment}>
          {fncDom}
        </CommentLeaf>
      );
    }
    return fncDom;
  }

  const dom = (
    <span
      {...props.attributes}
      data-be="text"
      {...(leaf.bold ? { 'data-testid': 'markdown-bold' } : {})}
      draggable={false}
      onDragStart={dragStart}
      onClick={(e) => {
        if (e.detail === 2 && !props.readonly) {
          selectFormat();
        }
        if (props.linkConfig?.onClick) {
          const res = props.linkConfig.onClick(leaf.url);
          if (res === false) {
            return;
          }
        }
        if (leaf.url) {
          if (props.linkConfig?.openInNewTab === false) {
            window.location.href = leaf.url;
          } else {
            window.open(leaf.url, '_blank');
          }
        }
      }}
      data-comment={leaf.comment ? 'comment' : undefined}
      data-url={leaf.url ? 'url' : undefined}
      style={style}
      className={prefixClassName?.trim() || undefined}
    >
      {restoreJinjaDollarInChildren(children)}
    </span>
  );

  // 如果有评论，使用 CommentLeaf 包裹普通 DOM
  if (hasComment) {
    return (
      <CommentLeaf leaf={props.leaf} comment={props.comment}>
        {dom}
      </CommentLeaf>
    );
  }
  return dom;
};

// 使用 React.memo 优化 MLeaf 组件的性能
export const MLeaf = React.memo(MLeafComponent, areLeafPropsEqual);

export {
  Blockquote,
  Break,
  Code,
  Head,
  Hr,
  InlineKatex,
  Katex,
  List,
  ListItem,
  Media,
  Mermaid,
  Paragraph,
  // 预览组件导出
  ReadonlyBlockquote,
  ReadonlyBreak,
  ReadonlyCard,
  ReadonlyCode,
  ReadonlyEditorImage,
  ReadonlyFootnoteDefinition,
  ReadonlyHead,
  ReadonlyHr,
  ReadonlyInlineKatex,
  ReadonlyKatex,
  ReadonlyLinkCard,
  ReadonlyList,
  ReadonlyListItem,
  ReadonlyMedia,
  ReadonlyMermaid,
  ReadonlyParagraph,
  ReadonlySchema,
  ReadonlyTableComponent,
  Schema,
};
