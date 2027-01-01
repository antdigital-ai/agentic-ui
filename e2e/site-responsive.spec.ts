import { expect, test } from '@playwright/test';

test('首页组件入口直达文档，图表随示例内容调整预览高度', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 940 });
  await page.goto('/');
  const home = page.locator('.agentic-home-fullscreen');
  await expect(home.getByRole('heading', { level: 1 })).toHaveText(
    'Agentic UI',
  );
  for (const path of ['bubble', 'tool-use-bar', 'line-chart']) {
    await expect(
      home.locator('nav a[href="/components/' + path + '/"]'),
    ).toBeVisible();
  }
  await home.locator('nav a[href="/components/line-chart/"]').click();
  const demo = page.locator('[data-demo-id="docs-demos-charts-line"]');
  const frame = demo.locator('iframe');
  await expect(frame.contentFrame().locator('canvas').first()).toBeVisible();
  expect((await demo.boundingBox())!.width).toBeGreaterThan(800);
  await expect
    .poll(() =>
      frame.evaluate((el) => {
        const iframe = el as HTMLIFrameElement;
        return iframe.contentDocument!.body.scrollHeight - iframe.clientHeight;
      }),
    )
    .toBeLessThanOrEqual(1);
  await expect(demo.getByRole('link', { name: /独立预览/ })).toHaveAttribute(
    'href',
    '/~demos/docs-demos-charts-line',
  );
  await demo.getByRole('button', { name: 'Expand Code' }).click();
  await expect(demo.getByText('docs/demos/charts/line.tsx')).toBeVisible();
});

test('320px 下首页入口单列排列，文档前后页导航完整可见', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 780 });
  await page.goto('/');
  const links = page.locator('.agentic-home-fullscreen nav a');
  await expect(links).toHaveCount(3);
  const boxes = await links.evaluateAll((els) =>
    els.map((el) => el.getBoundingClientRect()),
  );
  expect(
    boxes.every(
      (box, i) =>
        box.x >= 0 &&
        box.right <= 320 &&
        (!i || box.top >= boxes[i - 1].bottom),
    ),
  ).toBe(true);
  await page.goto('/components/text-animate/');
  const next = page.locator('.rp-prev-next-page__next');
  await expect(next).toBeVisible();
  expect(
    await next.evaluate((el) => el.getBoundingClientRect().right),
  ).toBeLessThanOrEqual(320);
});

test('从桌面收窄后聊天操作不被历史记录挤出画布', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 780 });
  await page.goto('/~demos/docs-demos-ChatFlowContainer-index');
  const sidebar = page.locator('.chat-flow-demo__sidebar-content');
  await expect(sidebar).toBeVisible();
  await page.setViewportSize({ width: 320, height: 780 });
  await expect(sidebar).toBeHidden();
  const action = page.getByRole('button', { name: /新任务$/ });
  await expect(action).toBeInViewport({ ratio: 0.99 });
  const title = page.locator('.ant-agent-run-bar-left-main-text');
  await expect(title).toBeVisible();
  expect((await title.boundingBox())!.width).toBeGreaterThan(140);
});

test('窄屏文件预览、视频和引用操作均留在容器内', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 780 });
  for (const name of ['fileMapView', 'quote-with-input-demo']) {
    await page.goto('/~demos/docs-demos-' + name);
    const elements = page.locator(
      name === 'fileMapView'
        ? '[data-testid="file-view-video-thumb"]'
        : '[class*="skill-mode-right"]',
    );
    await expect(elements.first()).toBeVisible();
    expect(
      await elements.evaluateAll((els) =>
        els.every((el) => el.getBoundingClientRect().right <= innerWidth),
      ),
    ).toBe(true);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(320);
  }
});

test('减少动态效果时思考链文字可读，加载边框保持静止', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/~demos/docs-demos-ThoughtChainList');
  const panel = page
    .locator('.ant-thought-chain-list-container-loading')
    .first();
  const letter = page.locator('.agentic-flip-text-char').first();
  await expect(letter).toHaveCSS('opacity', '1');
  await expect(letter).toHaveCSS('animation-name', 'none');
  expect(
    await panel.evaluate(
      (el) => getComputedStyle(el, '::before').animationName,
    ),
  ).toBe('none');
});

test('多分组图表在平板宽度按列换行，调整窗口后每张图仍然可读', async ({
  page,
}) => {
  await page.setViewportSize({ width: 768, height: 840 });
  await page.goto('/~demos/docs-demos-max-chart');
  const charts = page.locator('[data-chart-box] .ant-line-chart-container');
  await expect(charts.locator('canvas')).toHaveCount(38, { timeout: 30000 });
  await expect(charts.nth(2)).toBeVisible({ timeout: 30000 });
  await expect
    .poll(() =>
      charts.evaluateAll((nodes) =>
        Math.min(...nodes.map((n) => n.clientWidth)),
      ),
    )
    .toBeGreaterThan(300);
  const first = await charts.first().boundingBox();
  const third = await charts.nth(2).boundingBox();
  expect(third!.y).toBeGreaterThan(first!.y);
  await charts.first().getByRole('button', { name: /2 列/ }).press('Enter');
  const options = page.getByRole('menuitem');
  await expect(options).toHaveCount(2);
  await expect(options.first()).toBeFocused();
  await options.first().press('Enter');
  await expect
    .poll(() => charts.first().evaluate((n) => n.clientWidth))
    .toBeGreaterThan(600);
  await charts.first().getByRole('button', { name: /1 列/ }).click();
  await options.last().click();
  await expect
    .poll(() => charts.first().evaluate((n) => n.clientWidth))
    .toBeLessThan(400);
  await page.setViewportSize({ width: 375, height: 800 });
  await expect
    .poll(() =>
      charts.evaluateAll(
        (nodes) =>
          new Set(nodes.map((n) => n.getBoundingClientRect().left)).size,
      ),
    )
    .toBe(1);
});
