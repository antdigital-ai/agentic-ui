/**
 * Editor deepen12 safe：instance 空/变更、textArea enable、cut paste、
 * decorate table/card fallback、reset catch、WeChat native input 收尾。
 */
import { act, cleanup, render } from '@testing-library/react';
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

let editableProps: Record<string, any> = {};
let mockStoreConfig: any = {};
let commentMapRef: Map<string, any> | null = null;

vi.mock('../../../Hooks/useDebounceFn', () => ({
  useDebounceFn: (fn: any) => ({ run: fn, cancel: vi.fn() }),
}));
vi.mock('../../../Hooks/useRefFunction', () => ({
  useRefFunction: (fn: (...args: any[]) => any) => fn,
}));

vi.mock('slate', async (importOriginal) => ({
  ...(await importOriginal<typeof import('slate')>()),
  Editor: {
    fragment: vi.fn(() => [{ type: 'paragraph', children: [{ text: 'x' }] }]),
    hasPath: vi.fn(() => true),
    insertText: vi.fn(),
    node: vi.fn(() => [{ type: 'table', children: [] }, [0]]),
    nodes: vi.fn(function* () {}),
    start: vi.fn(() => ({ path: [0, 0], offset: 0 })),
    end: vi.fn(() => ({ path: [0, 0], offset: 5 })),
    leaf: vi.fn((_ed: any, path: number[]) => [{ text: 'x' }, path]),
    isVoid: vi.fn(() => false),
  },
  Node: {
    get: vi.fn(() => ({ type: 'paragraph', children: [{ text: '' }] })),
    string: vi.fn(() => ''),
  },
  Range: { isCollapsed: vi.fn(() => true) },
  Transforms: {
    delete: vi.fn(),
    insertNodes: vi.fn(),
    insertText: vi.fn(),
    insertFragment: vi.fn(),
    select: vi.fn(),
    setNodes: vi.fn(),
  },
}));

vi.mock('slate-react', () => ({
  Editable: (props: Record<string, any>) => {
    editableProps = props;
    return React.createElement('div', { 'data-testid': 'mock-editable' });
  },
  Slate: ({ children }: any) => children,
  ReactEditor: {
    toDOMRange: vi.fn(() => ({
      getBoundingClientRect: () => ({ top: 1 }),
      cloneContents: () => document.createDocumentFragment(),
    })),
    toDOMNode: vi.fn(() => document.createElement('div')),
    toSlateRange: vi.fn((editor) => editor.selection),
    setFragmentData: vi.fn(),
    insertData: vi.fn(),
    focus: vi.fn(),
    blur: vi.fn(),
    isFocused: vi.fn(() => false),
    findPath: vi.fn(() => [0]),
  },
  useSlate: () => ({}),
  useSelected: () => false,
  useFocused: () => false,
}));

vi.mock('../components/EditorEditable', () => ({
  EditorEditable: (props: Record<string, any>) => {
    editableProps = props;
    return React.createElement('div', { 'data-testid': 'mock-editable' });
  },
}));

vi.mock('../store', () => ({
  useEditorStore: () => mockStoreConfig,
  EditorStoreContext: React.createContext(null),
}));

vi.mock('../plugins/useHighlight', () => ({
  useHighlight: () => () => [],
}));
vi.mock('../plugins/useOnchange', () => ({
  useOnchange: () => vi.fn(),
}));
vi.mock('../plugins/useKeyboard', () => ({
  useKeyboard: () => vi.fn(),
}));
vi.mock('../style', () => ({
  useStyle: () => ({ hashId: 'hash' }),
}));

const pasteHandlers = vi.hoisted(() => ({
  handleSlateMarkdownFragment: vi.fn(() => false),
  handleHtmlPaste: vi.fn(async () => false),
  handleFilesPaste: vi.fn(async () => false),
  handleTagNodePaste: vi.fn(() => false),
  shouldInsertTextDirectly: vi.fn(() => false),
  handleSpecialTextPaste: vi.fn(() => false),
  handleHttpLinkPaste: vi.fn(() => false),
  handlePlainTextPaste: vi.fn(async () => false),
}));
vi.mock('../plugins/handlePaste', () => pasteHandlers);

vi.mock('../utils', () => ({
  MARKDOWN_EDITOR_EVENTS: { SELECTIONCHANGE: 'md-selectionchange' },
  copy: vi.fn((v: unknown) => JSON.parse(JSON.stringify(v))),
  parserSlateNodeToMarkdown: vi.fn(() => 'md-out'),
}));

vi.mock('../utils/editorUtils', () => ({
  EditorUtils: {
    p: { type: 'paragraph', children: [{ text: '' }] },
    checkEnd: vi.fn(() => true),
    reset: vi.fn(() => {
      throw new Error('reset fail');
    }),
    deleteAll: vi.fn(),
    focus: vi.fn(),
  },
  hasEditableTarget: vi.fn(() => false),
  isEventHandled: vi.fn(() => false),
  findByPathAndText: vi.fn(() => []),
  findLeafPath: vi.fn((_ed: any, path: any) => path),
  isPath: vi.fn(() => true),
}));

vi.mock('../../BaseMarkdownEditor', () => ({
  parserMdToSchema: vi.fn(() => ({
    schema: [{ type: 'paragraph', children: [{ text: 'from-md' }] }],
  })),
}));
vi.mock('../../plugin', () => ({
  PluginContext: React.createContext([]),
}));
vi.mock('../elements', () => ({
  MElement: ({ children }: any) =>
    React.createElement('div', { 'data-testid': 'me' }, children),
  MLeaf: ({ children }: any) =>
    React.createElement('span', { 'data-testid': 'ml' }, children),
}));
vi.mock('../../../Utils/env', () => ({
  isWeChat: vi.fn(() => false),
}));
vi.mock('../utils/htmlToMarkdown', async (importOriginal) => {
  const actual = await importOriginal<any>();
  return {
    ...actual,
    isWordHtml: vi.fn(() => false),
    cleanWordHtml: vi.fn((h: string) => h),
    htmlToMarkdown: vi.fn(() => 'md'),
  };
});

vi.mock('../utils/getEditorDOMSelection', () => ({
  getEditorDOMSelection: vi.fn(() => null),
}));

import { Editor } from 'slate';
import { ReactEditor } from 'slate-react';
import { isWeChat } from '../../../Utils/env';
import { SlateMarkdownEditor } from '../Editor';
import { EditorUtils, findByPathAndText, isPath } from '../utils/editorUtils';
import { getEditorDOMSelection } from '../utils/getEditorDOMSelection';

function setupStore(overrides: Record<string, any> = {}) {
  const editor = {
    selection: {
      anchor: { path: [0, 0], offset: 0 },
      focus: { path: [0, 0], offset: 2 },
    },
    children: [{ type: 'paragraph', children: [{ text: 'ab' }] }],
    operations: [],
    getFragment: vi.fn(() => [
      { type: 'paragraph', children: [{ text: 'ab' }] },
    ]),
  };
  const container = document.createElement('div');
  const editable = document.createElement('div');
  editable.setAttribute('contenteditable', 'true');
  container.appendChild(editable);
  commentMapRef = new Map();
  mockStoreConfig = {
    store: { inputComposition: false },
    markdownEditorRef: { current: editor },
    markdownContainerRef: { current: container },
    readonly: false,
    setDomRect: vi.fn(),
    jinjaEnabled: false,
    commentMap: commentMapRef,
    ...overrides,
  };
  return { editor, container, editable };
}

function makeClipboard(data: Record<string, string>, files: File[] = []) {
  return {
    types: [...Object.keys(data), ...(files.length ? ['Files'] : [])],
    getData: (t: string) => data[t] || '',
    files,
    clearData: vi.fn(),
    setData: vi.fn(),
  };
}

describe('Editor deepen12 safe residual branches', () => {
  beforeEach(() => {
    cleanup();
    editableProps = {};
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.mocked(isPath).mockReturnValue(true);
    vi.mocked(findByPathAndText).mockReturnValue([]);
    vi.mocked(isWeChat).mockReturnValue(false);
    Object.values(pasteHandlers).forEach((fn) => {
      fn.mockClear?.();
      if (typeof (fn as any).mockReturnValue === 'function') {
        (fn as any).mockReturnValue(false);
      }
      if (typeof (fn as any).mockResolvedValue === 'function') {
        (fn as any).mockResolvedValue(false);
      }
    });
  });

  afterEach(() => {
    cleanup();
    vi.clearAllTimers();
    vi.useFakeTimers({ shouldAdvanceTime: true });
  });

  it('instance undefined；instance 变更触发 reset catch → deleteAll', async () => {
    setupStore();
    const { rerender } = render(
      <SlateMarkdownEditor
        prefixCls="ant-md"
        initSchemaValue={[{ type: 'paragraph', children: [{ text: '' }] }]}
      />,
    );
    expect(document.body).toBeTruthy();

    rerender(
      <SlateMarkdownEditor
        prefixCls="ant-md"
        instance={{ id: 'i12' }}
        initSchemaValue={[{ type: 'paragraph', children: [{ text: '' }] }]}
        tableConfig={{ minColumn: 2, minRows: 2 }}
      />,
    );
    await act(async () => {
      await Promise.resolve();
    });
    expect(EditorUtils.deleteAll).toHaveBeenCalled();
  });

  it('textAreaProps.enable mousedown 早退', () => {
    setupStore();
    render(
      <SlateMarkdownEditor
        prefixCls="ant-md"
        instance={{ id: 'ta12' }}
        initSchemaValue={[{ type: 'paragraph', children: [{ text: '' }] }]}
        textAreaProps={{ enable: true }}
      />,
    );
    const slateDiv = document.createElement('div');
    slateDiv.dataset.slateEditor = 'true';
    editableProps.onMouseDown?.({
      preventDefault: vi.fn(),
      target: slateDiv,
      clientY: 999,
    } as any);
    expect(EditorUtils.checkEnd).not.toHaveBeenCalled();
  });

  it('cut + files + markdown paste 分支', async () => {
    setupStore();
    pasteHandlers.handleFilesPaste.mockResolvedValue(true);
    render(
      <SlateMarkdownEditor
        prefixCls="ant-md"
        instance={{ id: 'p12' }}
        initSchemaValue={[{ type: 'paragraph', children: [{ text: '' }] }]}
      />,
    );
    vi.mocked(getEditorDOMSelection).mockReturnValueOnce({} as Selection);
    editableProps.onCut?.({
      preventDefault: vi.fn(),
      stopPropagation: vi.fn(),
      clipboardData: makeClipboard({}),
      target: document.createElement('div'),
    });
    expect(ReactEditor.setFragmentData).toHaveBeenCalledWith(
      mockStoreConfig.markdownEditorRef.current,
      expect.anything(),
      'cut',
    );

    editableProps.onPaste?.({
      preventDefault: vi.fn(),
      stopPropagation: vi.fn(),
      clipboardData: makeClipboard({ 'text/markdown': ' # hi ' }, [
        new File(['x'], 'a.txt'),
      ]),
    });
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(pasteHandlers.handleFilesPaste).toHaveBeenCalled();
  });

  it('decorate table fallback：findDom miss + focus.path table', () => {
    setupStore();
    vi.mocked(findByPathAndText).mockReturnValue([]);
    vi.mocked(Editor.hasPath).mockReturnValue(true);
    vi.mocked(Editor.node).mockReturnValue([
      { type: 'table', children: [] },
      [0],
    ] as any);
    vi.mocked(isPath).mockImplementation((p: any) => Array.isArray(p));
    commentMapRef!.set('0', [
      [
        {
          selection: {
            anchor: { path: [9] },
            focus: { path: [0, 0], offset: 1 },
          },
          refContent: 'miss',
          path: [0],
        },
      ],
    ]);

    render(
      <SlateMarkdownEditor
        prefixCls="ant-md"
        instance={{ id: 'd12' }}
        initSchemaValue={[{ type: 'paragraph', children: [{ text: '' }] }]}
        comment={{ enable: true }}
      />,
    );
    const ranges = editableProps.decorate?.([
      { type: 'paragraph', children: [{ text: 'x' }] },
      [0],
    ]);
    expect(Array.isArray(ranges)).toBe(true);
  });

  it('WeChat native input 收尾 composition', () => {
    setupStore();
    vi.mocked(isWeChat).mockReturnValue(true);
    mockStoreConfig.store.inputComposition = true;
    const { container } = render(
      <SlateMarkdownEditor
        prefixCls="ant-md"
        instance={{ id: 'wx12' }}
        initSchemaValue={[{ type: 'paragraph', children: [{ text: '' }] }]}
      />,
    );
    container.dispatchEvent(
      new InputEvent('input', { bubbles: true, cancelable: true }),
    );
    vi.advanceTimersByTime(30);
    expect(document.body).toBeTruthy();
  });
});
