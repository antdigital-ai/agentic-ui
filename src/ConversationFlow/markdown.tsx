import { Tooltip } from '../Primitives';
import React, { useMemo } from 'react';
import type { MarkdownEditorProps } from '../MarkdownEditor/types';
import { FlowIcon } from './FlowIcon';
import type { ConversationFlowConfig } from './types';
import { useEnglish } from './utils';

interface Node {
  type: string;
  value?: string;
  tagName?: string;
  properties?: Record<string, unknown>;
  children?: Node[];
}

function textOf(node: Node): string {
  return node.value ?? node.children?.map(textOf).join('') ?? '';
}

// Run after sanitization. Create text nodes only, never interpolate content into HTML.
function flowSyntax() {
  return (tree: Node) => {
    const notes = new Map<string, string>();
    const references: Node[] = [];
    let noteNumber = 0;
    function walk(node: Node) {
      if (
        !node.children ||
        ['pre', 'kbd', 'math', 'svg'].includes(node.tagName ?? '')
      )
        return;
      if (node.tagName === 'summary' || node.tagName === 'details') {
        node.properties = { ...node.properties, 'data-flow': node.tagName };
      }
      if (
        node.tagName === 'section' &&
        node.properties?.dataFootnotes != null
      ) {
        node.properties['data-flow'] = 'footnotes';
      }
      if (node.tagName === 'code') {
        node.properties = { ...node.properties, 'data-flow-code': true };
        return;
      }
      if (
        node.tagName === 'li' &&
        String(node.properties?.id).startsWith('user-content-fn-')
      ) {
        notes.set(
          '#' + node.properties?.id,
          textOf(node).replace(/↩.*$/, '').trim(),
        );
        node.properties = { ...node.properties, 'data-number': ++noteNumber };
      }
      if (
        node.tagName === 'sup' &&
        node.children[0]?.tagName === 'a' &&
        String(node.children[0].properties?.href).startsWith(
          '#user-content-fn-',
        )
      ) {
        references.push(node.children[0]);
        node.tagName = 'span';
        return;
      }
      node.children = node.children.flatMap((child): Node[] => {
        if (child.type !== 'text' || !child.value) {
          walk(child);
          return [child];
        }
        const parts: Node[] = [];
        let start = 0;
        const pattern = /==([^=\n]+)==|\^([^\s^]+)\^|~([^\s~]+)~/g;
        for (const match of child.value.matchAll(pattern)) {
          const index = match.index!;
          if (index > start)
            parts.push({
              type: 'text',
              value: child.value.slice(start, index),
            });
          parts.push({
            type: 'element',
            tagName: match[1] ? 'mark' : match[2] ? 'sup' : 'sub',
            properties: {},
            children: [
              { type: 'text', value: match[1] ?? match[2] ?? match[3] },
            ],
          });
          start = index + match[0].length;
        }
        if (start === 0) return [child];
        if (start < child.value.length)
          parts.push({ type: 'text', value: child.value.slice(start) });
        return parts;
      });
    }
    walk(tree);
    for (const ref of references) {
      ref.properties = {
        ...ref.properties,
        'data-note': notes.get(String(ref.properties?.href)),
      };
    }
  };
}

function jump(event: React.MouseEvent, id: string) {
  const root = event.currentTarget.closest('[data-flow="turn"]');
  const target = Array.from(
    root?.querySelectorAll<HTMLElement>('[id]') ?? [],
  ).find((item) => item.id === id);
  if (target) {
    event.preventDefault();
    target.scrollIntoView?.({ block: 'nearest' });
    target.focus({ preventScroll: true });
  }
}

export function useFlowMarkdown(
  config?: MarkdownEditorProps,
  flow?: ConversationFlowConfig,
) {
  const files = flow?.files;
  const en = useEnglish();
  const enabled = !!flow;
  return useMemo<MarkdownEditorProps | undefined>(
    () =>
      !enabled
        ? config
        : {
            ...config,
            markdownToHtmlOptions: [
              ...(config?.markdownToHtmlOptions ?? []),
              flowSyntax,
            ],
            eleRender(props, dom) {
              const custom = config?.eleRender?.(props, dom);
              if (custom !== undefined) return custom;
              const { tagName, children, href, id } = props;
              if (tagName === 'code' && files && typeof children === 'string') {
                const file = files[children];
                if (
                  Object.prototype.hasOwnProperty.call(files, children) &&
                  file &&
                  file.status !== 'missing'
                )
                  return (
                    <button
                      data-flow="inline-file"
                      type="button"
                      aria-busy={file.status === 'checking' || undefined}
                      disabled={file.status === 'checking' || !file.onOpen}
                      onClick={file.onOpen}
                    >
                      <FlowIcon name="file" size={14} />
                      <span>{children}</span>
                    </button>
                  );
              }
              if (tagName === 'summary' && React.isValidElement(dom))
                return React.cloneElement(
                  dom,
                  undefined,
                  <FlowIcon name="right" />,
                  children,
                );
              if (tagName === 'sup') return <sup>{children}</sup>;
              if (
                tagName === 'a' &&
                typeof href === 'string' &&
                href.startsWith('#user-content-fn')
              ) {
                const back = href.startsWith('#user-content-fnref-');
                const link = (
                  <a
                    id={id}
                    href={href}
                    data-flow={back ? 'backlink' : 'badge'}
                    role={back ? 'doc-backlink' : 'doc-noteref'}
                    aria-label={
                      back
                        ? en
                          ? 'Back to reference'
                          : '返回引用处'
                        : undefined
                    }
                    onClick={(event) => jump(event, href.slice(1))}
                  >
                    {back ? <FlowIcon name="back" size={14} /> : children}
                  </a>
                );
                return props['data-note'] ? (
                  <Tooltip title={props['data-note']}>
                    <sup data-flow="reference">{link}</sup>
                  </Tooltip>
                ) : (
                  link
                );
              }
              if (
                tagName === 'li' &&
                typeof id === 'string' &&
                id.startsWith('user-content-fn-')
              ) {
                return (
                  <li
                    id={id}
                    tabIndex={-1}
                    data-flow="note"
                    data-number={props['data-number']}
                    onClick={(event) => {
                      if (!(event.target as Element).closest('a'))
                        jump(event, id.replace('fn-', 'fnref-'));
                    }}
                  >
                    {children}
                  </li>
                );
              }
              return dom;
            },
          },
    [enabled, files, config, en],
  );
}
