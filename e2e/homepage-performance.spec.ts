import { expect, test } from '@playwright/test';

test('首页首屏保持轻量，滚动后仍可编辑和切换演示', async ({ page }) => {
  await page.goto('/');
  const home = page.locator('.agentic-home-fullscreen');
  await expect(home.getByRole('button', { name: /开始使用/ })).toBeVisible();

  // 屏外编辑器和图表不应在首屏初始化；活动轮播允许使用一个 Canvas。
  await expect(home.locator('[contenteditable="true"]')).toHaveCount(0);
  expect(await home.locator('canvas').count()).toBeLessThanOrEqual(1);

  // 真浏览器中确认像素缓存实际绘制了粒子，空白画布也可能有正常的尺寸。
  const carousel = home.locator('canvas').first();
  await carousel.scrollIntoViewIfNeeded();
  await expect
    .poll(() =>
      carousel.evaluate((canvas: HTMLCanvasElement) => {
        const { width, height } = canvas;
        if (!width || !height) return false;
        const context = canvas.getContext('2d');
        return context
          ?.getImageData(0, 0, width, height)
          .data.some((value, i) => i % 4 === 3 && value > 0);
      }),
    )
    .toBe(true);

  const support = home.locator('[data-home-section="support"]');
  await support.scrollIntoViewIfNeeded();
  const input = support.getByRole('textbox');
  await expect(input).toBeVisible();
  await input.pressSequentially('首页性能测试');
  await expect(input).toContainText('首页性能测试');

  const enhance = home.locator('[data-home-section="enhance"]');
  await enhance.scrollIntoViewIfNeeded();
  await enhance.getByText('Markdown 渲染规范', { exact: true }).click();
  await expect(
    enhance.getByRole('heading', { name: 'Markdown 富文本示例', exact: true }),
  ).toBeVisible();
});
