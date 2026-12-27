import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { ConfigProvider } from '../../../../Primitives';
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { I18nContext } from '../../../../I18n';
import Workspace from '../../../index';
import type { FileNode, FileTreeNode } from '../../../types';

describe('Workspace.FileTree', () => {
  const mockLocale = {
    'workspace.empty': '暂无数据',
    'workspace.file.preview': '预览',
    'workspace.file.download': '下载',
  } as any;

  const TestWrapper: React.FC<{ children: React.ReactNode }> = ({
    children,
  }) => (
    <ConfigProvider>
      <I18nContext.Provider value={{ locale: mockLocale, language: 'zh-CN' }}>
        {children}
      </I18nContext.Provider>
    </ConfigProvider>
  );

  it('renders and loads children on expand (lazy load)', async () => {
    const onLoadChildren = vi
      .fn()
      .mockResolvedValue([{ key: 'c-1', name: 'a.txt', isLeaf: true }]);

    render(
      <TestWrapper>
        <Workspace>
          <Workspace.FileTree
            treeData={[
              {
                key: 'p-1',
                name: 'parent',
                isLeaf: false,
                children: [] as any,
              },
            ]}
            onLoadChildren={onLoadChildren}
          />
        </Workspace>
      </TestWrapper>,
    );

    expect(screen.getByTestId('workspace-file-tree')).toBeInTheDocument();

    const expander = document.querySelector('.ant-tree-switcher');
    expect(expander).toBeTruthy();
    fireEvent.click(expander!);

    await waitFor(() => {
      expect(onLoadChildren).toHaveBeenCalled();
    });

    await waitFor(() => {
      expect(screen.getByText('a.txt')).toBeInTheDocument();
    });
  });

  it('marks directory as leaf when onLoadChildren returns no children', async () => {
    const onLoadChildren = vi.fn().mockResolvedValue([] as any);

    render(
      <TestWrapper>
        <Workspace>
          <Workspace.FileTree
            treeData={[
              {
                key: 'd',
                name: 'empty-dir',
                isLeaf: false,
                children: [] as any,
              },
            ]}
            onLoadChildren={onLoadChildren}
          />
        </Workspace>
      </TestWrapper>,
    );

    fireEvent.click(document.querySelector('.ant-tree-switcher')!);
    await waitFor(() => expect(onLoadChildren).toHaveBeenCalledTimes(1));

    await waitFor(() => {
      expect(
        document.querySelector('.ant-tree-switcher_open'),
      ).not.toBeInTheDocument();
      expect(
        document.querySelector('.ant-tree-switcher_close'),
      ).not.toBeInTheDocument();
    });
    expect(onLoadChildren).toHaveBeenCalledTimes(1);
  });

  it('retries onLoadChildren after rejection when re-expanding', async () => {
    const onLoadChildren = vi
      .fn()
      .mockRejectedValueOnce(new Error('network'))
      .mockResolvedValueOnce([{ key: 'ok', name: 'f.txt', isLeaf: true }]);

    render(
      <TestWrapper>
        <Workspace>
          <Workspace.FileTree
            treeData={[
              { key: 'd', name: 'dir', isLeaf: false, children: [] as any },
            ]}
            onLoadChildren={onLoadChildren}
          />
        </Workspace>
      </TestWrapper>,
    );

    const switcher = () => document.querySelector('.ant-tree-switcher')!;
    fireEvent.click(switcher());
    await waitFor(() => expect(onLoadChildren).toHaveBeenCalledTimes(1));
    // 须等首帧 load 的 Promise reject 完成，否则在 loadingKeys 未清理时再次点击会阻止 loadData，或
    // `.ant-tree-treenode-loading` 尚未出现导致 waitFor 误过前序断言与 rc-tree 的 reject 时序
    const firstChildLoad = onLoadChildren.mock.results[0]
      ?.value as Promise<unknown>;
    await expect(firstChildLoad).rejects.toThrow('network');
    await act(async () => {
      await Promise.resolve();
    });

    fireEvent.click(switcher());
    // Ant Design Tree 在部分环境下可能多次触发 loadData，只要求重试后成功加载
    await waitFor(() => {
      expect(onLoadChildren.mock.calls.length).toBeGreaterThanOrEqual(2);
    });
    await waitFor(() => expect(screen.getByText('f.txt')).toBeInTheDocument());
  });

  it('filterKeyword shows empty hint when no root matches', () => {
    render(
      <TestWrapper>
        <Workspace>
          <Workspace.FileTree
            treeData={[{ key: 'x', name: 'readme.md', isLeaf: true }]}
            onLoadChildren={vi.fn()}
            filterKeyword="gamma"
          />
        </Workspace>
      </TestWrapper>,
    );

    expect(screen.getByTestId('file-tree-filter-empty')).toHaveAttribute(
      'data-state',
      'rootsNoMatch',
    );
  });

  it('renders leaf titles without file metadata and still selects them', () => {
    const onSelect = vi.fn();

    render(
      <TestWrapper>
        <Workspace>
          <Workspace.FileTree
            treeData={[
              { key: 'pending', name: 'pending.txt', isLeaf: true },
              {
                key: 'null-file',
                name: 'null-file.txt',
                isLeaf: true,
                file: null,
              } as any,
            ]}
            onLoadChildren={vi.fn()}
            onSelect={onSelect}
          />
        </Workspace>
      </TestWrapper>,
    );

    expect(screen.getByText('pending.txt')).toBeInTheDocument();
    expect(screen.getByText('null-file.txt')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '预览' })).toBeNull();
    expect(screen.queryByRole('button', { name: '下载' })).toBeNull();

    fireEvent.click(screen.getByText('null-file.txt'));

    expect(onSelect).toHaveBeenCalledWith(
      expect.objectContaining({ key: 'null-file', name: 'null-file.txt' }),
    );
  });

  it('filter empty uses expanded hint when folders were expanded', async () => {
    render(
      <TestWrapper>
        <Workspace>
          <Workspace.FileTree
            treeData={[
              {
                key: 'r',
                name: 'rootdir',
                isLeaf: false,
                children: [{ key: 'a', name: 'foo.txt', isLeaf: true }],
              },
            ]}
            onLoadChildren={vi.fn()}
            filterKeyword="zzz"
          />
        </Workspace>
      </TestWrapper>,
    );

    fireEvent.click(document.querySelector('.ant-tree-switcher')!);

    const empty = await screen.findByTestId('file-tree-filter-empty');
    expect(empty).toHaveAttribute('data-state', 'expandedNoMatch');
  });

  it('filterKeyword only matches loaded children under expanded folders', async () => {
    const onLoadChildren = vi
      .fn()
      .mockResolvedValue([{ key: 'b1', name: 'gamma.txt', isLeaf: true }]);

    render(
      <TestWrapper>
        <Workspace>
          <Workspace.FileTree
            treeData={[
              {
                key: 'b',
                name: 'beta-dir',
                isLeaf: false,
                children: [] as any,
              },
            ]}
            onLoadChildren={onLoadChildren}
            filterKeyword="gamma"
          />
        </Workspace>
      </TestWrapper>,
    );

    expect(
      screen.queryByTestId('file-tree-filter-empty'),
    ).not.toBeInTheDocument();
    expect(screen.getByText('beta-dir')).toBeInTheDocument();

    fireEvent.click(document.querySelector('.ant-tree-switcher')!);
    await waitFor(() => expect(onLoadChildren).toHaveBeenCalled());
    await waitFor(() =>
      expect(screen.getByText('gamma.txt')).toBeInTheDocument(),
    );
  });

  it('invokes onSelect with node', async () => {
    const onSelect = vi.fn();
    const onLoadChildren = vi
      .fn()
      .mockResolvedValue([{ key: 'x', name: 'b.md', isLeaf: true }]);

    render(
      <TestWrapper>
        <Workspace>
          <Workspace.FileTree
            treeData={[
              { key: 'd', name: 'dir', isLeaf: false, children: [] as any },
            ]}
            onLoadChildren={onLoadChildren}
            onSelect={onSelect}
          />
        </Workspace>
      </TestWrapper>,
    );

    fireEvent.click(document.querySelector('.ant-tree-switcher')!);
    await waitFor(() => expect(screen.getByText('b.md')).toBeInTheDocument());

    fireEvent.click(screen.getByText('b.md'));
    await waitFor(() => {
      expect(onSelect).toHaveBeenCalledWith(
        expect.objectContaining({ key: 'x', name: 'b.md' }),
      );
    });
  });

  it('shows preview/download for leaf with file and invokes onDownload', async () => {
    const onDownload = vi.fn();
    const file: FileNode = {
      id: 'tree-f1',
      name: 'demo.md',
      type: 'markdown',
      url: 'https://example.com/demo.md',
      canPreview: true,
    };

    render(
      <TestWrapper>
        <Workspace>
          <Workspace.FileTree
            treeData={[
              {
                key: 'leaf-1',
                name: 'demo.md',
                isLeaf: true,
                file,
              },
            ]}
            onLoadChildren={vi.fn()}
            onDownload={onDownload}
          />
        </Workspace>
      </TestWrapper>,
    );

    expect(screen.getByRole('button', { name: '下载' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '预览' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '下载' }));
    expect(onDownload).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'tree-f1', name: 'demo.md' }),
    );
  });

  it('invokes onPreview when preview icon clicked', async () => {
    const onPreview = vi.fn();
    const file: FileNode = {
      id: 'tree-f2',
      name: 'note.md',
      type: 'markdown',
      url: 'https://example.com/note.md',
      canPreview: true,
    };

    render(
      <TestWrapper>
        <Workspace>
          <Workspace.FileTree
            treeData={[
              {
                key: 'leaf-md',
                name: 'note.md',
                isLeaf: true,
                file,
              },
            ]}
            onLoadChildren={vi.fn()}
            onPreview={onPreview}
          />
        </Workspace>
      </TestWrapper>,
    );

    fireEvent.click(screen.getByRole('button', { name: '预览' }));
    expect(onPreview).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'tree-f2', name: 'note.md' }),
    );
  });

  it('shows preview button when url is on tree node without canPreview', () => {
    const onPreview = vi.fn();

    render(
      <TestWrapper>
        <Workspace>
          <Workspace.FileTree
            treeData={[
              {
                key: 'leaf-md',
                name: 'readme.md',
                isLeaf: true,
                url: 'https://example.com/readme.md',
              } satisfies FileTreeNode & Pick<FileNode, 'url'>,
            ]}
            onLoadChildren={vi.fn()}
            onPreview={onPreview}
          />
        </Workspace>
      </TestWrapper>,
    );

    expect(screen.getByRole('button', { name: '预览' })).toBeInTheDocument();
  });

  it('renders FileItem tree layout for leaf nodes', () => {
    render(
      <TestWrapper>
        <Workspace>
          <Workspace.FileTree
            treeData={[
              {
                key: 'leaf-layout',
                name: 'layout.txt',
                isLeaf: true,
                url: 'https://example.com/layout.txt',
              } satisfies FileTreeNode & Pick<FileNode, 'url'>,
            ]}
            onLoadChildren={vi.fn()}
          />
        </Workspace>
      </TestWrapper>,
    );

    expect(
      document.querySelector('.ant-workspace-file-item--tree'),
    ).toBeInTheDocument();
  });

  it('downloads when url is on tree node without nested file', async () => {
    const appendSpy = vi.spyOn(document.body, 'appendChild');
    const removeSpy = vi.spyOn(document.body, 'removeChild');

    render(
      <TestWrapper>
        <Workspace>
          <Workspace.FileTree
            treeData={[
              {
                key: 'leaf-url',
                name: 'report.pdf',
                isLeaf: true,
                url: 'https://example.com/report.pdf',
              } satisfies FileTreeNode & Pick<FileNode, 'url'>,
            ]}
            onLoadChildren={vi.fn()}
          />
        </Workspace>
      </TestWrapper>,
    );

    fireEvent.click(screen.getByRole('button', { name: '下载' }));
    expect(appendSpy).toHaveBeenCalled();

    appendSpy.mockRestore();
    removeSpy.mockRestore();
  });

  it('leaf without explicit file shares download and row preview behavior with flat list', async () => {
    const onDownload = vi.fn();
    const onPreview = vi.fn();

    render(
      <TestWrapper>
        <Workspace>
          <Workspace.FileTree
            treeData={[
              {
                key: 'leaf-1',
                name: 'orphan.md',
                isLeaf: true,
              },
            ]}
            onLoadChildren={vi.fn()}
            onDownload={onDownload}
            onPreview={onPreview}
          />
        </Workspace>
      </TestWrapper>,
    );

    expect(screen.getByRole('button', { name: '下载' })).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: '预览' }),
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '下载' }));
    expect(onDownload).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'leaf-1', name: 'orphan.md' }),
    );

    fireEvent.click(screen.getByText('orphan.md'));
    await waitFor(() => {
      expect(onPreview).toHaveBeenCalledWith(
        expect.objectContaining({ id: 'leaf-1', name: 'orphan.md' }),
      );
    });
  });

  it('keeps preview-only leaf without flat index as a plain selectable tree node', async () => {
    const onPreview = vi.fn();
    const onSelect = vi.fn();

    render(
      <TestWrapper>
        <Workspace>
          <Workspace.FileTree
            treeData={[
              {
                key: 'leaf-preview-only',
                name: 'orphan-preview.md',
                isLeaf: true,
              },
            ]}
            onLoadChildren={vi.fn()}
            onPreview={onPreview}
            onSelect={onSelect}
          />
        </Workspace>
      </TestWrapper>,
    );

    expect(
      document.querySelector('.ant-workspace-file-item--tree'),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: '预览' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: '下载' }),
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByText('orphan-preview.md'));

    await waitFor(() => {
      expect(onSelect).toHaveBeenCalledWith(
        expect.objectContaining({ key: 'leaf-preview-only' }),
      );
    });
    expect(onPreview).not.toHaveBeenCalled();
  });

  it('invokes onPreview on leaf select when file is set and onFileClick omitted', async () => {
    const onPreview = vi.fn();
    const file: FileNode = {
      id: 'tree-f3',
      name: 'x.ts',
      url: 'https://example.com/x.ts',
      canPreview: true,
    };

    render(
      <TestWrapper>
        <Workspace>
          <Workspace.FileTree
            treeData={[
              {
                key: 'leaf-ts',
                name: 'x.ts',
                isLeaf: true,
                file,
              },
            ]}
            onLoadChildren={vi.fn()}
            onPreview={onPreview}
          />
        </Workspace>
      </TestWrapper>,
    );

    fireEvent.click(screen.getByText('x.ts'));
    await waitFor(() => {
      expect(onPreview).toHaveBeenCalledWith(
        expect.objectContaining({ id: 'tree-f3', name: 'x.ts' }),
      );
    });
  });

  it('treats leaf nodes with file null as plain selectable tree nodes', async () => {
    const onFileClick = vi.fn();
    const onPreview = vi.fn();
    const onSelect = vi.fn();

    render(
      <TestWrapper>
        <Workspace>
          <Workspace.FileTree
            treeData={[
              {
                key: 'leaf-with-null-file',
                name: 'missing-file.md',
                isLeaf: true,
                file: null,
              },
            ]}
            onLoadChildren={vi.fn()}
            onFileClick={onFileClick}
            onPreview={onPreview}
            onSelect={onSelect}
          />
        </Workspace>
      </TestWrapper>,
    );

    expect(
      screen.queryByRole('button', { name: '预览' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: '下载' }),
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByText('missing-file.md'));

    await waitFor(() => {
      expect(onSelect).toHaveBeenCalledWith(
        expect.objectContaining({ key: 'leaf-with-null-file' }),
      );
    });
    expect(onFileClick).not.toHaveBeenCalled();
    expect(onPreview).not.toHaveBeenCalled();
  });

  it('invokes onFileClick instead of onPreview when both are set', async () => {
    const onPreview = vi.fn();
    const onFileClick = vi.fn();
    const file: FileNode = {
      id: 'tree-f4',
      name: 'y.ts',
      url: 'https://example.com/y.ts',
      canPreview: true,
    };

    render(
      <TestWrapper>
        <Workspace>
          <Workspace.FileTree
            treeData={[
              {
                key: 'leaf-y',
                name: 'y.ts',
                isLeaf: true,
                file,
              },
            ]}
            onLoadChildren={vi.fn()}
            onFileClick={onFileClick}
            onPreview={onPreview}
          />
        </Workspace>
      </TestWrapper>,
    );

    fireEvent.click(screen.getByText('y.ts'));
    await waitFor(() => {
      expect(onFileClick).toHaveBeenCalled();
    });
    expect(onPreview).not.toHaveBeenCalled();
  });
});
