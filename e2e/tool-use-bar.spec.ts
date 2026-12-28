import { PLAYWRIGHT_FIXTURE_DEMOS } from '../_test_helpers/constants/playwrightDemoRoutes';
import { expect, test } from '../_test_helpers/fixtures/page-fixture';

test.describe('ToolUseBar 组件', () => {
  test('应该正确渲染工具项', async ({ toolUseBarPage }) => {
    await toolUseBarPage.goto();
    await toolUseBarPage.expectHasTools();
    const toolCount = await toolUseBarPage.getToolItems().count();
    expect(toolCount).toBeGreaterThan(0);
  });

  test('键盘可聚焦、展开和收起工具行', async ({ page, toolUseBarPage }) => {
    await toolUseBarPage.goto();
    const first = toolUseBarPage.getFirstToolItem();
    const row = first.getByRole('button', { name: /web_search/ });
    await row.focus();
    await page.keyboard.press('Tab');
    await expect(
      toolUseBarPage
        .getToolItem(1)
        .getByRole('button', { name: /code_analysis/ }),
    ).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(row).toBeFocused();
    await expect(row).toHaveAttribute('aria-expanded', 'false');
    await page.keyboard.press('Enter');
    await expect(row).toHaveAttribute('aria-expanded', 'true');
    const body = first.getByText('解析用户搜索意图和关键词');
    await expect(body).toBeVisible();
    await page.keyboard.press('Space');
    await expect(row).toHaveAttribute('aria-expanded', 'false');
    await expect(body).toBeHidden();
    await expect(row).toBeFocused();
  });

  test('应该正确显示工具状态', async ({ toolUseBarPage }) => {
    await toolUseBarPage.goto();
    const toolItems = toolUseBarPage.getToolItems();
    const toolCount = await toolItems.count();
    expect(toolCount).toBeGreaterThan(0);

    // 验证至少存在一种状态（success, loading, error, idle）
    let hasStatus = false;
    for (let i = 0; i < toolCount; i++) {
      const toolItem = toolUseBarPage.getToolItem(i);
      const className = await toolItem.getAttribute('class');
      if (
        className?.includes('success') ||
        className?.includes('loading') ||
        className?.includes('error') ||
        className?.includes('idle')
      ) {
        hasStatus = true;
        break;
      }
    }
    expect(hasStatus).toBe(true);
  });

  test('应该能够激活和取消激活工具项', async ({ toolUseBarPage }) => {
    await toolUseBarPage.goto(PLAYWRIGHT_FIXTURE_DEMOS.toolUseBarActiveKeys);
    const firstTool = toolUseBarPage.getFirstToolItem();
    await firstTool.click();
    await expect(firstTool).toHaveClass(/active/);
    await firstTool.click();
    const className = await firstTool.getAttribute('class');
    expect(className).not.toContain('active');
  });

  test('应该能够点击工具项', async ({ toolUseBarPage }) => {
    await toolUseBarPage.goto();
    const firstTool = toolUseBarPage.getFirstToolItem();
    await firstTool.click();
    const toolText = await toolUseBarPage.getToolItemText(0);
    expect(toolText).toBeTruthy();
    expect(toolText.length).toBeGreaterThan(0);
  });

  test('应该能够展开工具项查看错误信息', async ({ toolUseBarPage }) => {
    await toolUseBarPage.goto();
    const toolItems = toolUseBarPage.getToolItems();
    const toolCount = await toolItems.count();

    // 查找错误状态的工具项
    for (let i = 0; i < toolCount; i++) {
      const toolItem = toolUseBarPage.getToolItem(i);
      const className = await toolItem.getAttribute('class');
      if (className?.includes('error')) {
        await toolUseBarPage.expandToolItem(i);
        const toolText = await toolUseBarPage.getToolItemText(i);
        expect(toolText).toBeTruthy();
        expect(toolText.length).toBeGreaterThan(0);
        break;
      }
    }
  });
});

test('单次审批只影响当前调用，拒绝时不展示执行结果', async ({ page }) => {
  await page.goto('/~demos/docs-demos-tool-approval');
  await expect(page.getByText(/weekly\.csv/)).toBeVisible();
  await page.getByRole('button', { name: '允许本次' }).click();
  await expect(page.getByText('已导出 36 条记录')).toBeVisible();
  await page.getByRole('button', { name: '重新演示' }).click();
  await page.getByRole('button', { name: '拒绝' }).click();
  await expect(page.getByText('未获授权')).toBeVisible();
  await expect(page.getByText('已导出 36 条记录')).toHaveCount(0);
});
