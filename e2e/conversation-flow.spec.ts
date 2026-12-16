import { expect, test } from '@playwright/test';

const route = '/~demos/docs-demos-bubble-flow-matrix';

test('文件名与正文共用基线，文件图标在首行居中', async ({ page }) => {
  await page.setViewportSize({ width: 1140, height: 850 });
  await page.goto(route);
  for (const id of ['markdown-available', 'markdown-refreshing']) {
    await page.getByPlaceholder('查找全部组件').fill(id);
    await page.locator(`[data-example="${id}"]`).click();
    const file = page.getByRole('button', { name: 'README.md' });
    await expect(file).toBeVisible();
    const { filename, text, icon, line } = await file.evaluate((el) => {
      const center = (node: Node) => {
        const range = document.createRange();
        range.selectNodeContents(node);
        const box = range.getClientRects()[0];
        return box.y + box.height / 2;
      };
      const glyph = el.querySelector('svg')!.getBoundingClientRect();
      return {
        filename: center(el.lastChild!),
        text: center(el.previousSibling!),
        icon: glyph.y + glyph.height / 2,
        line:
          el.getBoundingClientRect().y +
          parseFloat(getComputedStyle(el).lineHeight) / 2,
      };
    });
    expect(Math.abs(filename - text)).toBeLessThan(0.5);
    expect(icon).toBeCloseTo(line, 1);
    // Text ranges round odd font heights to half pixels at 1x.
    expect(Math.abs(icon - text)).toBeLessThanOrEqual(0.5);
    if (id === 'markdown-refreshing') {
      await expect(file).toBeDisabled();
      await expect(file).toHaveAttribute('aria-busy', 'true');
    }
  }
});

test('反问的选项和自定义输入文字同列，切换输入时保持对齐', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 820 });
  await page.goto(route);
  const search = page.getByRole('combobox', { name: '查找组件' });
  await search.fill('ask-user-question');
  await search.press('Enter');
  const answers = page.locator('[data-matrix-preview] [data-flow=answers]');
  const letters = answers.locator('[data-flow=letter]');
  await expect(letters).toHaveText(['A', 'B', 'C']);
  for (const letter of await letters.all()) {
    await expect(letter).toHaveCSS('width', '24px');
    await expect(letter).toHaveCSS('height', '24px');
  }
  for (const radio of await answers.getByRole('radio').all()) {
    await expect(radio).toHaveCSS('appearance', 'none');
    await expect(radio).toHaveCSS('opacity', '0');
  }
  const lefts = await letters.evaluateAll((nodes) =>
    nodes.map((el) => el.getBoundingClientRect().x),
  );
  expect(new Set(lefts).size).toBe(1);
  const input = answers.getByRole('textbox');
  const textStart = async () =>
    input.evaluate(
      (el) =>
        el.getBoundingClientRect().x +
        parseFloat(getComputedStyle(el).paddingLeft),
    );
  const x = (await answers
    .locator('[data-flow=answer-text]')
    .first()
    .boundingBox())!.x;
  expect(Math.abs((await textStart()) - x)).toBeLessThan(1);
  await letters.first().click();
  await expect(answers.getByRole('radio').first()).toBeChecked();
  await page.keyboard.press('ArrowDown');
  await expect(answers.getByRole('radio').last()).toBeChecked();
  await letters.last().click();
  await expect(input).toBeFocused();
  await expect(answers.locator('input:checked')).toHaveCount(0);
  expect(Math.abs((await textStart()) - x)).toBeLessThan(1);
  await input.fill('测试');
  await input.press('Shift+Enter');
  await expect(input).toHaveValue('测试\n');
});

test('快捷键和决策按钮文字垂直居中，窄屏隐藏快捷键', async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 760 });
  await page.goto('/~demos/docs-demos-bubble-flow-states');
  const keys = page.locator('button[data-flow=decision-action] > kbd');
  await expect(keys).toHaveCount(2);
  await expect(keys.first()).toHaveText('Esc');
  await expect(keys.last().locator('[data-flow-glyph=enter]')).toBeVisible();
  for (const key of await keys.all()) {
    const metrics = await key.evaluate((hint) => {
      const label = hint.previousElementSibling!;
      const center = (el: Element) => {
        const box = el.getBoundingClientRect();
        return box.y + box.height / 2;
      };
      return {
        offset: Math.abs(center(hint) - center(label)),
        family: getComputedStyle(hint).fontFamily,
        labelFamily: getComputedStyle(label).fontFamily,
      };
    });
    expect(metrics.offset).toBeLessThanOrEqual(0.5);
    expect(metrics.family).toBe(metrics.labelFamily);
  }
  await page.setViewportSize({ width: 390, height: 760 });
  await expect(keys.first()).toBeHidden();
  await expect(keys.last()).toBeHidden();
});

test('窄屏下正文折叠行与来源对齐，脚注可用键盘往返', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 840 });
  await page.goto('/~demos/docs-demos-bubble-flow-states');
  await page.getByRole('tab', { name: '产物与来源' }).click();
  const turn = page
    .locator('[data-flow=turn]')
    .filter({ hasText: '查看检查项' });
  const rows = turn.locator('summary[data-flow=summary]');
  await expect(rows).toHaveCount(2);
  const positions = [];
  for (const row of await rows.all()) {
    await expect(row).toHaveCSS('height', '40px');
    const icon = row.locator('[data-flow-glyph=right]');
    positions.push((await icon.boundingBox())!.x);
    await row.focus();
    await row.press('Enter');
    await expect(row.locator('..')).toHaveAttribute('open', '');
  }
  expect(positions[0]).toEqual(positions[1]);
  const sources = turn.locator('[data-flow=cards]');
  await expect(sources).toBeVisible();
  await expect(sources).toContainText('开发指南');
  const reference = turn.locator('[role=doc-noteref]');
  await reference.press('Enter');
  await expect(turn.locator('[data-flow=note]')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(turn.locator('[role=doc-backlink]')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(reference).toBeFocused();
  expect(
    await turn.evaluate((el) => el.scrollWidth - el.clientWidth),
  ).toBeLessThanOrEqual(1);
});

test('工具组在连续点击时从当前高度反向，减少动态效果时立即切换', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto(route);
  const group = page
    .locator(
      '[data-matrix-preview=tool-group] [data-flow=step] > [data-flow=row]',
    )
    .first();
  await expect(group).toHaveAttribute('aria-expanded', 'false');
  const heights = await group.evaluate(async (row) => {
    const container = row.parentElement!;
    const height = () => container.getBoundingClientRect().height;
    const frame = () =>
      new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
    const base = height();
    row.click();
    await frame();
    const body = container.querySelector<HTMLElement>('[data-flow=fold]')!;
    const opening = body.getAnimations()[0];
    opening.pause();
    opening.currentTime = 115;
    const mid = height();
    const full = base + body.scrollHeight;
    row.click();
    await frame();
    const reverse = height();
    await Promise.all(body.getAnimations().map((a) => a.finished));
    await frame();
    return { base, mid, full, reverse, end: height() };
  });
  expect(heights.mid).toBeGreaterThan(heights.base);
  expect(heights.mid).toBeLessThan(heights.full);
  expect(Math.abs(heights.reverse - heights.mid)).toBeLessThan(8);
  expect(heights.end).toBe(heights.base);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await group.click();
  await expect(group).toHaveAttribute('aria-expanded', 'true');
  expect(
    await group.evaluate(
      (row) =>
        row.parentElement!.querySelector('[data-flow=fold]')!.getAnimations()
          .length,
    ),
  ).toBe(0);
});

test('组件矩阵支持五组示例、状态对照和原位展开', async ({ page }) => {
  await page.setViewportSize({ width: 1140, height: 850 });
  await page.goto(route);
  const matrix = page.locator('[data-matrix="components"]');
  const ids = new Set<string>();
  for (const group of ['整轮状态', '用户介入', '结果', '产物交付', '报错']) {
    await matrix
      .getByRole('button', { name: new RegExp('^' + group + '\\s*\\d+') })
      .click();
    const entries = matrix.locator('[data-example]');
    await expect(entries.first()).toBeVisible();
    for (const id of await entries.evaluateAll((nodes) =>
      nodes.map((node) => node.getAttribute('data-example')),
    )) {
      expect(id).toBeTruthy();
      if (id) ids.add(id);
    }
  }
  expect(ids.size).toBe(112);
  await matrix.getByPlaceholder('查找全部组件').fill('tool-group');
  await matrix.locator('[data-example=tool-group]').click();
  await matrix.getByRole('button', { name: /对\s*照/ }).click();
  const samples = matrix.locator('[data-matrix-preview=tool-group]');
  await expect(samples).toHaveCount(5);
  await matrix.getByRole('switch').click();
  await expect(samples.nth(2).getByText('$ git diff --stat')).toBeVisible();
  await expect(samples.nth(4).getByText('$ git diff --stat')).toBeVisible();
  await matrix.locator('[data-example=generate-video]').click();
  const video = matrix.locator('video');
  await expect(video).toHaveAttribute('controls', '');
  const src = await video.getAttribute('src');
  expect(src).toBeTruthy();
  const response = await page.request.get(new URL(src!, page.url()).href);
  expect(response.ok()).toBeTruthy();
  expect(response.headers()['content-type']).toContain('video/mp4');
});

test('窄屏中头像、进度和工具行保持尺寸，附件避开用户操作栏', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 840 });
  await page.goto(route);
  const matrix = page.locator('[data-matrix="components"]');
  const preview = matrix.locator('[data-matrix-preview]');
  await expect(
    matrix.getByRole('combobox', { name: '查找组件' }),
  ).toBeAttached();
  const avatar = preview.getByTestId('bubble-avatar');
  await expect(avatar).toHaveCSS('width', '20px');
  await expect(avatar).toHaveCSS('height', '20px');
  await expect(avatar.locator('[data-flow-glyph=assistant] svg')).toHaveCSS(
    'width',
    '14px',
  );
  const icons = preview.locator('[data-flow="icon"]');
  await expect(icons).toHaveCount(2);
  const start = (await avatar.boundingBox())!.x;
  for (const icon of await icons.all()) {
    await expect(icon.locator('svg').first()).toHaveCSS('width', '16px');
    await expect(icon.locator('svg').first()).toHaveCSS('height', '16px');
    const box = (await icon.boundingBox())!;
    expect(box.width).toBeCloseTo(16, 3);
    expect(box.height).toBeCloseTo(16, 3);
    expect(Math.abs(box.x - start)).toBeLessThan(1);
  }
  await matrix.getByRole('button', { name: /整轮状态/ }).click();
  const variant = matrix.getByRole('combobox', { name: '组件变体' });
  await variant.focus();
  await variant.press('ArrowDown');
  await variant.press('ArrowDown');
  await variant.press('Enter');
  const file = preview.getByTestId('file-view-file-list');
  await expect(file).toBeVisible();
  await preview.locator('[data-user=true]').hover();
  const toolbar = preview.locator('[data-flow="toolbar"]');
  await expect(toolbar).toHaveCSS('opacity', '1');
  const copy = toolbar.locator('button').first();
  await expect(copy).toHaveCSS('width', '24px');
  await expect(copy).toHaveCSS('height', '24px');
  await expect(copy.locator('svg')).toHaveCSS('width', '14px');
  await expect(copy.locator('svg')).toHaveCSS('height', '14px');
  const box = (await toolbar.boundingBox())!;
  expect((await file.boundingBox())!.y).toBeGreaterThanOrEqual(
    box.y + box.height,
  );
  expect(
    await matrix.evaluate((el) => el.scrollWidth - el.clientWidth),
  ).toBeLessThanOrEqual(1);
});
