import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ConfigProvider } from '../../Primitives';
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { I18nContext } from '../../I18n';
import Browser, {
  BrowserList,
  type BrowserItem,
  type BrowserSuggestion,
} from '../Browser';

describe('BrowserList Component', () => {
  const mockLocale = {
    'browser.noResults': '暂无结果',
    'browser.totalResults': '共${count}个结果',
    'browser.searching': '搜索中...',
  } as any;

  const renderWithProvider = (ui: React.ReactElement) => {
    return render(
      <ConfigProvider>
        <I18nContext.Provider value={{ locale: mockLocale, language: 'zh-CN' }}>
          {ui}
        </I18nContext.Provider>
      </ConfigProvider>,
    );
  };

  const mockItems: BrowserItem[] = [
    {
      id: '1',
      title: '结果标题1',
      site: 'example.com',
      url: 'https://example.com',
      canLocate: true,
    },
    {
      id: '2',
      title: '结果标题2',
      site: 'foo.bar',
      url: 'https://foo.bar',
      canLocate: false,
    },
  ];

  const mockItemsWithIcon: BrowserItem[] = [
    {
      id: '1',
      title: '带图标的结果',
      site: 'example.com',
      url: 'https://example.com',
      icon: 'https://example.com/favicon.ico',
    },
  ];

  it('应该正确渲染结果列表和计数标签', () => {
    renderWithProvider(<BrowserList items={mockItems} activeLabel="搜索A" />);

    expect(screen.getByTestId('browser-list')).toBeInTheDocument();
    expect(screen.getByText('结果标题1')).toBeInTheDocument();
    expect(screen.getByText('结果标题2')).toBeInTheDocument();
    // 默认计数文案
    expect(screen.getByText('共2个结果')).toBeInTheDocument();
  });

  it('当 item 带 icon 时应渲染站点头像为 Image', () => {
    renderWithProvider(
      <BrowserList items={mockItemsWithIcon} activeLabel="搜索Icon" />,
    );

    const img = screen.getByRole('img', { name: 'example.com' });
    expect(img).toBeInTheDocument();
    expect((img as HTMLImageElement).src).toBe(
      'https://example.com/favicon.ico',
    );
  });

  it('点击站点信息时应通过 window.open 打开链接', async () => {
    const user = userEvent.setup();
    const openSpy = vi
      .spyOn(window, 'open')
      // jsdom 中不需要真正打开窗口
      .mockImplementation(() => null as any);

    renderWithProvider(
      <BrowserList items={mockItems} activeLabel="搜索站点" />,
    );

    await user.click(screen.getByText('example.com'));

    expect(openSpy).toHaveBeenCalledWith(
      'https://example.com',
      '_blank',
      'noopener,noreferrer',
    );

    openSpy.mockRestore();
  });

  it('仅在 canLocate=true 时展示定位按钮，并触发 onLocate 回调', async () => {
    const user = userEvent.setup();
    const onLocate = vi.fn();

    renderWithProvider(
      <BrowserList
        items={mockItems}
        activeLabel="搜索定位"
        onLocate={onLocate}
      />,
    );

    // 只有第一条可定位
    const locateButtons = screen.getAllByLabelText('定位');
    expect(locateButtons).toHaveLength(1);

    await user.click(locateButtons[0]!);
    expect(onLocate).toHaveBeenCalledTimes(1);
    expect(onLocate).toHaveBeenCalledWith(mockItems[0]);
  });

  it('应该使用自定义计数格式化函数', () => {
    renderWithProvider(
      <BrowserList
        items={mockItems}
        activeLabel="搜索B"
        countFormatter={(count) => `共 ${count} 条`}
      />,
    );

    expect(screen.getByText('共 2 条')).toBeInTheDocument();
  });

  it('应该在 showHeader = false 时不渲染头部', () => {
    const { container } = renderWithProvider(
      <BrowserList items={mockItems} activeLabel="搜索C" showHeader={false} />,
    );

    expect(screen.getByTestId('browser-list')).toBeInTheDocument();
    const headerWrapper = container.querySelector(
      '.ant-browser-header-wrapper',
    );
    expect(headerWrapper).not.toBeInTheDocument();
    // 关闭头部时不应该渲染具体的头部内容
    expect(
      container.querySelector('.ant-browser-header'),
    ).not.toBeInTheDocument();
  });

  it('应该支持自定义头部内容', () => {
    renderWithProvider(
      <BrowserList
        items={mockItems}
        activeLabel="搜索D"
        customHeader={<div data-testid="custom-header">自定义头部</div>}
      />,
    );

    expect(screen.getByTestId('custom-header')).toBeInTheDocument();
  });

  it('应该在加载时显示加载文案', () => {
    renderWithProvider(
      <BrowserList
        items={[]}
        activeLabel="搜索E"
        loading
        loadingText="加载中"
      />,
    );

    expect(screen.getByText('加载中')).toBeInTheDocument();
  });

  it('应该在没有结果时显示空状态文案', () => {
    renderWithProvider(
      <BrowserList items={[]} activeLabel="搜索F" emptyText="没有找到结果" />,
    );

    expect(screen.getByText('没有找到结果')).toBeInTheDocument();
  });

  it('在缺少 items 时也不应该抛异常', () => {
    // @ts-expect-error 测试运行时健壮性
    renderWithProvider(<BrowserList activeLabel="搜索G" />);

    expect(screen.getByTestId('browser-list')).toBeInTheDocument();
  });
});

describe('Browser Component', () => {
  const mockLocale = {
    'browser.noResults': '暂无结果',
    'browser.totalResults': '共${count}个结果',
    'browser.searching': '搜索中...',
  } as any;

  const renderBrowserWithProvider = (ui: React.ReactElement) => {
    return render(
      <ConfigProvider>
        <I18nContext.Provider value={{ locale: mockLocale, language: 'zh-CN' }}>
          {ui}
        </I18nContext.Provider>
      </ConfigProvider>,
    );
  };

  const createSuggestions = (): BrowserSuggestion[] => [
    {
      id: 's1',
      label: '搜索建议1',
      count: 2,
    },
  ];

  it('点击搜索建议后应展示结果列表', async () => {
    const user = userEvent.setup();
    const suggestions = createSuggestions();

    const request = vi.fn().mockReturnValue({
      items: [
        {
          id: '1',
          title: '结果标题1',
          site: 'example.com',
          url: 'https://example.com',
        },
      ] satisfies BrowserItem[],
      loading: false,
    });

    renderBrowserWithProvider(
      <Browser
        suggestions={suggestions}
        request={request}
        suggestionIcon={null}
      />,
    );

    expect(screen.getByText('搜索建议1')).toBeInTheDocument();

    await user.click(screen.getByText('搜索建议1'));

    expect(request).toHaveBeenCalledTimes(1);
    expect(request).toHaveBeenCalledWith(suggestions[0]);
    expect(screen.getByTestId('browser-list')).toBeInTheDocument();
    expect(screen.getByText('结果标题1')).toBeInTheDocument();
  });

  it('在结果视图中点击返回按钮应回到搜索建议视图', async () => {
    const user = userEvent.setup();
    // 多建议时才显示返回按钮
    const suggestions: BrowserSuggestion[] = [
      { id: 's1', label: '搜索建议1', count: 2 },
      { id: 's2', label: '搜索建议2', count: 1 },
    ];

    const request = vi.fn().mockReturnValue({
      items: [
        {
          id: '1',
          title: '结果标题1',
          site: 'example.com',
          url: 'https://example.com',
        },
      ] satisfies BrowserItem[],
      loading: false,
    });

    renderBrowserWithProvider(
      <Browser
        suggestions={suggestions}
        request={request}
        suggestionIcon={null}
      />,
    );

    await user.click(screen.getByText('搜索建议1'));

    const backButton = screen.getByRole('button');
    await user.click(backButton);

    expect(screen.getByText('搜索建议1')).toBeInTheDocument();
    expect(screen.getByText('搜索建议2')).toBeInTheDocument();
  });

  it('单个搜索建议时应直接展示结果视图且无返回按钮', () => {
    const suggestions = createSuggestions();

    const request = vi.fn().mockReturnValue({
      items: [
        {
          id: '1',
          title: '结果标题1',
          site: 'example.com',
          url: 'https://example.com',
        },
      ] satisfies BrowserItem[],
      loading: false,
    });

    renderBrowserWithProvider(
      <Browser
        suggestions={suggestions}
        request={request}
        suggestionIcon={null}
      />,
    );

    // 直接展示结果视图，无需点击建议
    expect(screen.getByTestId('browser-list')).toBeInTheDocument();
    expect(screen.getByText('结果标题1')).toBeInTheDocument();
    // 单建议无返回按钮
    expect(screen.queryByRole('button')).toBeNull();
    // request 在初始化时已调用
    expect(request).toHaveBeenCalledTimes(1);
    expect(request).toHaveBeenCalledWith(suggestions[0]);
  });

  it('结果列表中点击定位按钮应触发 onLocate', async () => {
    const user = userEvent.setup();
    const suggestions = createSuggestions();
    const onLocate = vi.fn();

    const request = vi.fn().mockReturnValue({
      items: [
        {
          id: '1',
          title: '结果标题1',
          site: 'example.com',
          url: 'https://example.com',
          canLocate: true,
        },
      ] satisfies BrowserItem[],
      loading: false,
    });

    renderBrowserWithProvider(
      <Browser
        suggestions={suggestions}
        request={request}
        suggestionIcon={null}
        onLocate={onLocate}
      />,
    );

    await user.click(screen.getByText('搜索建议1'));
    const locateButtons = screen.getAllByLabelText('定位');
    expect(locateButtons).toHaveLength(1);
    await user.click(locateButtons[0]!);

    expect(onLocate).toHaveBeenCalledTimes(1);
    expect(onLocate).toHaveBeenCalledWith(
      expect.objectContaining({ id: '1', title: '结果标题1' }),
    );
  });
});
