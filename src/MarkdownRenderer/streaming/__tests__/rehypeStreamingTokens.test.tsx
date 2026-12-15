import { render } from '@testing-library/react';
import React from 'react';
import { describe, expect, it } from 'vitest';
import { MarkdownRenderer } from '../../index';
import { createHastProcessor } from '../../processor';
import {
  createStreamingTokenPlugin,
  STREAM_TOKEN_CLASS,
  type StreamingTokenState,
} from '../rehypeStreamingTokens';

const countTokens = (root: HTMLElement) =>
  root.querySelectorAll(`.${STREAM_TOKEN_CLASS}`).length;

describe('createStreamingTokenPlugin (hast transform)', () => {
  const runProcessor = (md: string, state: StreamingTokenState) => {
    const processor = createHastProcessor(
      undefined,
      undefined,
      undefined,
      undefined,
      state,
    );
    const mdast = processor.parse(md);
    return processor.runSync(mdast) as any;
  };

  const collectSpanTokens = (node: any, acc: string[] = []): string[] => {
    if (!node) return acc;
    if (
      node.type === 'element' &&
      node.tagName === 'span' &&
      Array.isArray(node.properties?.className) &&
      node.properties.className.includes(STREAM_TOKEN_CLASS)
    ) {
      const text = (node.children || [])
        .map((c: any) => (c.type === 'text' ? c.value : ''))
        .join('');
      acc.push(text);
      return acc;
    }
    (node.children || []).forEach((child: any) =>
      collectSpanTokens(child, acc),
    );
    return acc;
  };

  const hasStreamingTokenSpan = (node: any): boolean => {
    if (!node) return false;
    if (
      node.type === 'element' &&
      node.tagName === 'span' &&
      Array.isArray(node.properties?.className) &&
      node.properties.className.includes(STREAM_TOKEN_CLASS)
    ) {
      return true;
    }
    return (node.children || []).some((child: any) =>
      hasStreamingTokenSpan(child),
    );
  };

  const replaceText = (node: any, from: string, to: string): void => {
    if (!node) return;
    if (node.type === 'text') {
      node.value = node.value.replace(from, to);
      return;
    }
    (node.children || []).forEach((child: any) => replaceText(child, from, to));
  };

  it('does nothing when disabled', () => {
    const hast = runProcessor('hello world', { enabled: false });
    expect(collectSpanTokens(hast)).toEqual([]);
  });

  it('wraps each visible word in a token span when enabled', () => {
    const hast = runProcessor('hello world', { enabled: true });
    expect(collectSpanTokens(hast)).toEqual(['hello', 'world']);
  });

  it('limits animation across a giant block without losing whitespace or formatted text', () => {
    const source = 'word  '.repeat(100000);
    const tree = runProcessor('**start** ' + source + '*end*', {
      enabled: true,
    });
    expect(collectSpanTokens(tree)).toHaveLength(256);
    const text = (node: any): string =>
      node.type === 'text' ? node.value : node.children.map(text).join('');
    expect(text(tree)).toBe('start ' + source + 'end');
    expect(tree.children[0].children.at(-1).tagName).toBe('em');
  });

  it('keeps fenced code untouched', () => {
    const hast = runProcessor('```js\nconst a = 1;\n```', { enabled: true });
    expect(collectSpanTokens(hast)).toEqual([]);
  });

  it('keeps inline code untouched', () => {
    const hast = runProcessor('text `inlineCode` end', { enabled: true });
    const tokens = collectSpanTokens(hast);
    expect(tokens).toContain('text');
    expect(tokens).toContain('end');
    expect(tokens).not.toContain('inlineCode');
  });

  it('keeps GFM table cells untouched', () => {
    const hast = runProcessor('| name | value |\n| --- | --- |\n| a | 1 |', {
      enabled: true,
    });
    expect(collectSpanTokens(hast)).toEqual([]);
  });

  it('keeps KaTeX formula output untouched', () => {
    const hast = runProcessor(
      [
        'before formula',
        '',
        '$$',
        'a^2 + b^2 = c^2',
        '$$',
        '',
        'after formula',
      ].join('\n'),
      { enabled: true },
    );
    const tokens = collectSpanTokens(hast);
    expect(tokens).toEqual(['before', 'formula', 'after', 'formula']);
  });

  it('reads the enabled flag live from the shared state object', () => {
    const state: StreamingTokenState = { enabled: false };
    const processor = createHastProcessor(
      undefined,
      undefined,
      undefined,
      undefined,
      state,
    );
    const parse = () => processor.runSync(processor.parse('alpha beta')) as any;

    expect(collectSpanTokens(parse())).toEqual([]);
    state.enabled = true;
    expect(collectSpanTokens(parse())).toEqual(['alpha', 'beta']);
  });

  it('wraps a standalone plugin transform without crashing', () => {
    const plugin = createStreamingTokenPlugin({ enabled: true });
    const transform = (plugin as any)();
    const tree = {
      type: 'root',
      children: [{ type: 'text', value: 'a b' }],
    };
    transform(tree);
    expect(tree.children).toHaveLength(3);
  });

  it('keeps KaTeX math content untouched', () => {
    const plugin = createStreamingTokenPlugin({ enabled: true });
    const transform = (plugin as any)();
    const tree = {
      type: 'root',
      children: [
        {
          type: 'element',
          tagName: 'span',
          properties: { className: ['katex'] },
          children: [{ type: 'text', value: 'E = mc^2' }],
        },
      ],
    };

    transform(tree);

    expect(collectSpanTokens(tree)).toEqual([]);
    expect(tree.children[0].children[0]).toEqual({
      type: 'text',
      value: 'E = mc^2',
    });
  });

  it('keeps KaTeX math content untouched when className is a string', () => {
    const plugin = createStreamingTokenPlugin({ enabled: true });
    const transform = (plugin as any)();
    const tree = {
      type: 'root',
      children: [
        {
          type: 'element',
          tagName: 'span',
          properties: { className: 'katex-display' },
          children: [{ type: 'text', value: 'x + y' }],
        },
      ],
    };

    transform(tree);

    expect(collectSpanTokens(tree)).toEqual([]);
    expect(tree.children[0].children[0]).toEqual({
      type: 'text',
      value: 'x + y',
    });
  });

  it('runs user rehype plugins before wrapping streaming tokens', () => {
    let sawTokenSpanBeforeUserPlugin = false;
    const replaceTargetPlugin = () => (tree: any) => {
      sawTokenSpanBeforeUserPlugin = hasStreamingTokenSpan(tree);
      replaceText(tree, 'target', 'patched');
    };

    const processor = createHastProcessor(
      undefined,
      undefined,
      undefined,
      [replaceTargetPlugin as any],
      { enabled: true },
    );
    const hast = processor.runSync(processor.parse('hello target')) as any;

    expect(sawTokenSpanBeforeUserPlugin).toBe(false);
    expect(collectSpanTokens(hast)).toEqual(['hello', 'patched']);
  });
});

describe('MarkdownRenderer streaming fade integration', () => {
  const throttleOff = { enabled: false } as const;

  it('emits token spans while streaming', () => {
    const { container } = render(
      <MarkdownRenderer
        content="hello world from gpt"
        streaming
        throttleOptions={throttleOff}
      />,
    );
    expect(countTokens(container as HTMLElement)).toBeGreaterThan(0);
  });

  it('marks the content container with the streaming class', () => {
    const { container } = render(
      <MarkdownRenderer
        content="streaming text"
        streaming
        throttleOptions={throttleOff}
      />,
    );
    expect(
      container.querySelector('[class*="content-streaming"]'),
    ).not.toBeNull();
  });

  it('does not emit token spans when not streaming', () => {
    const { container } = render(<MarkdownRenderer content="hello world" />);
    expect(countTokens(container as HTMLElement)).toBe(0);
  });

  it('does not emit token spans when throttleOptions.fade is false', () => {
    const { container } = render(
      <MarkdownRenderer
        content="hello world"
        streaming
        throttleOptions={{ enabled: false, fade: false }}
      />,
    );
    expect(countTokens(container as HTMLElement)).toBe(0);
    expect(container.querySelector('[class*="content-streaming"]')).toBeNull();
  });

  it('preserves rendered text content with token spans', () => {
    const { container } = render(
      <MarkdownRenderer
        content="The quick brown fox"
        streaming
        throttleOptions={throttleOff}
      />,
    );
    expect(container.textContent).toContain('The quick brown fox');
  });

  it('reuses existing token DOM when streaming appends words', () => {
    const { container, rerender } = render(
      <MarkdownRenderer
        content="Hello"
        streaming
        throttleOptions={throttleOff}
      />,
    );
    const firstToken = container.querySelector(`.${STREAM_TOKEN_CLASS}`);

    expect(firstToken).not.toBeNull();
    expect(firstToken?.textContent).toBe('Hello');

    rerender(
      <MarkdownRenderer
        content="Hello world"
        streaming
        throttleOptions={throttleOff}
      />,
    );

    const tokens = container.querySelectorAll(`.${STREAM_TOKEN_CLASS}`);
    expect(tokens).toHaveLength(2);
    expect(tokens[0]).toBe(firstToken);
    expect(tokens[0]?.textContent).toBe('Hello');
    expect(tokens[1]?.textContent).toBe('world');
    expect(container.textContent).toContain('Hello world');
  });
});
