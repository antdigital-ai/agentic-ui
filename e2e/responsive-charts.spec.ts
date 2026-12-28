import { expect, test } from '@playwright/test';

test.use({ viewport: { width: 375, height: 760 }, reducedMotion: 'reduce' });

test('MarkdownRenderer 开关切换时滑块大小和两端留白保持一致', async ({
  page,
}) => {
  await page.goto('/~demos/docs-demos-markdown-renderer-playground');
  const fade = page.getByRole('switch', { name: 'throttleOptions.fade' });
  await expect(fade).toBeVisible();
  const measure = () =>
    fade.evaluate((el) => {
      const track = el.getBoundingClientRect();
      const thumb = el.querySelector('[aria-hidden]')!.getBoundingClientRect();
      return [
        track.width,
        track.height,
        thumb.width,
        thumb.height,
        thumb.y - track.y,
        thumb.x - track.x,
      ];
    });
  expect(await measure()).toEqual([44, 22, 18, 18, 2, 24]);
  await fade.click();
  await expect(fade).toHaveAttribute('aria-checked', 'false');
  expect(await measure()).toEqual([44, 22, 18, 18, 2, 2]);
  await fade.press('Space');
  await expect(fade).toHaveAttribute('aria-checked', 'true');
});

test('工作区页签不折行，窄屏三栏布局优先显示对话', async ({ page }) => {
  await page.goto('/~demos/docs-demos-workspace-demo');
  const tab = page.getByRole('radio', { name: /实时跟随/ });
  await expect(tab).toBeVisible();
  expect(
    await tab.evaluate((el) => el.scrollHeight <= el.clientHeight + 1),
  ).toBe(true);
  await page.goto('/~demos/docs-demos-agentic-layout');
  const main = page.locator('.ant-agentic-layout-main');
  await expect(main).toBeInViewport({ ratio: 0.85 });
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(
    page.getByRole('separator', { name: 'Resize right sidebar' }),
  ).toBeVisible();
  await expect(main).toBeInViewport({ ratio: 0.85 });
});

test('折线图支持键盘逐点查看、切换指标和下载', async ({ page }) => {
  await page.goto('/~demos/docs-demos-charts-line-toolbar-filter');
  const plot = page.locator('canvas');
  const status = page.locator('canvas + [role=status]');
  await expect(page.getByText('折线图工具栏过滤器')).toBeVisible();
  await plot.press('Home');
  await expect(status).toContainText(/45,?000/);
  await plot.press('ArrowRight');
  await expect(status).toContainText(/52,?000/);
  await plot.press('Escape');
  await expect(status).toBeEmpty();
  await page.getByRole('radio', { name: '成本数据' }).click();
  await plot.press('End');
  await expect(status).toContainText(/35,?000/);
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: '下载' }).press('Enter');
  expect((await download).suggestedFilename()).toMatch(/^line-chart-\d+\.png$/);
});

test('多序列折线图可在同一日期跨序列对比，失焦后关闭提示', async ({ page }) => {
  await page.goto('/~demos/docs-demos-charts-line-dark');
  const plot = page.locator('canvas');
  const value = page.getByRole('status');
  await plot.press('Home');
  await plot.press('ArrowRight');
  await expect(value).toContainText(/本周.*132/);
  await plot.press('ArrowDown');
  await expect(value).toContainText(/上周.*182/);
  await plot.press('ArrowUp');
  await expect(value).toContainText(/本周.*132/);
  await plot.press('Shift+Tab');
  await expect(value).toBeEmpty();
});

test('散点图边缘提示保持可见并可关闭', async ({ page }) => {
  await page.goto('/~demos/docs-demos-charts-scatter-toolbar-filter');
  const plot = page.locator('canvas');
  await plot.press('End');
  const tooltip = page.locator('#custom-scatter-tooltip');
  await expect(tooltip).toContainText('95');
  await expect(tooltip).toBeInViewport({ ratio: 0.99 });
  await plot.press('Escape');
  await expect(tooltip).toHaveCSS('opacity', '0');
});

test('环形图图例支持隐藏、恢复和筛选', async ({ page }) => {
  await page.goto('/~demos/docs-demos-charts-donut-donut-toolbar-filter');
  const legend = page.getByRole('button', { name: /产品A/ });
  await legend.press('Space');
  await expect(legend).toHaveAttribute('aria-pressed', 'false');
  await legend.press('Enter');
  await expect(legend).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('radio', { name: '产品B' }).click();
  await expect(page.getByRole('button', { name: /产品E/ })).toBeVisible();
});

for (const name of [
  'area-statistic',
  'bar-bar-dark',
  'line-dark',
  'histogram-histogram-with-filter',
  'radar-toolbar-filter',
  'boxplot-boxplot-multi-series',
  'funnel-toolbar-filter',
]) {
  test(name + ' 的画布在卡片内且支持键盘查看数值', async ({ page }) => {
    await page.goto('/~demos/docs-demos-charts-' + name);
    const plot = page.locator('canvas').first();
    await expect(plot).toBeVisible();
    await plot.press('Home');
    await expect(
      page.locator('canvas + [role=status]').first(),
    ).not.toBeEmpty();
    expect(
      await plot.evaluate((el) => {
        const card = el.closest('[class*="-theme"]')!.getBoundingClientRect();
        const box = el.getBoundingClientRect();
        return (
          box.width > 0 &&
          box.height > 0 &&
          box.bottom <= card.bottom + 1 &&
          box.right <= card.right + 1 &&
          document.documentElement.scrollWidth <= innerWidth
        );
      }),
    ).toBe(true);
  });
}
