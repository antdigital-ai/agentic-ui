import { expect, test, type Page } from '@playwright/test';

const route = '/~demos/docs-demos-bubble-flow-matrix';

async function openExample(page: Page, id: string) {
  await page.setViewportSize({ width: 1140, height: 850 });
  await page.goto(route);
  await page.getByPlaceholder('查找全部组件').fill(id);
  await page.locator(`[data-example="${id}"]`).click();
  const preview = page.locator(`[data-matrix-preview="${id}"]`);
  await expect(preview).toBeVisible();
  return preview;
}

test('重连期间允许排队，恢复原回合后依次发送', async ({ page }) => {
  const box = await openExample(page, 'network-queue');
  const editor = box.locator('[contenteditable=true]').first();
  for (const msg of ['alpha', 'beta']) {
    await editor.fill(msg);
    await editor.press('Enter');
    await expect(box.getByText(msg, { exact: true })).toBeVisible();
  }
  await expect(box.getByText(/排队中/)).toHaveCount(2);
  await box.getByText('模拟网络恢复').click();
  await expect(box.getByText(/继续当前回合/)).toBeVisible();
  await expect(box.getByText(/已发送 ·/)).toHaveCount(2);
  await expect(box).toContainText(/已发送 · 1alpha已发送 · 2beta/);
});

test('未知冷却按发送才提示，保留草稿并支持再次尝试', async ({ page }) => {
  const box = await openExample(page, 'send-notices');
  const editor = box.locator('[contenteditable=true]').first();
  await editor.fill('draft');
  const toast = box.locator('[data-notice=toast]');
  await expect(toast).toHaveCount(0);
  await expect(box.getByTestId('send-button')).toBeEnabled();
  await editor.press('Enter');
  await expect(toast).toBeVisible();
  await expect(toast).toBeHidden({ timeout: 6500 });
  await box.getByTestId('send-button').click();
  await expect(toast).toBeVisible();
  await expect(editor).toHaveText('draft');
  await expect(box.getByText(/已发送/)).toHaveCount(0);
});

test('超限保留原文，回到上限自动恢复', async ({ page }) => {
  const box = await openExample(page, 'input-limit');
  const editor = box.locator('[contenteditable=true]').first();
  const text = '长'.repeat(1000);
  await editor.fill(text + '字');
  await expect(box.getByText('1001 / 1000')).toBeVisible();
  await expect(box.getByTestId('send-button')).toBeDisabled();
  await editor.press('Enter');
  await expect(editor).toHaveText(text + '字');
  await editor.fill(text);
  await expect(box.getByTestId('send-button')).toBeEnabled();
  await expect(box.locator('[data-notice]')).toHaveCount(0);
  await editor.press('Enter');
  await expect(box.getByText(/已发送/)).toBeVisible();
});

test('停止后主按钮随输入切换，续答完成后原文可从过程回看', async ({ page }) => {
  const box = await openExample(page, 'stopped-partial');
  const editor = box.locator('[contenteditable=true]').first();
  const resume = box.getByRole('button', { name: /继\s*续/ });
  await expect(box.getByText('已停止')).toHaveCount(0);
  await expect(resume).toBeVisible();
  await editor.fill('new');
  await expect(box.getByLabel('发送消息')).toBeVisible();
  await editor.fill('');
  await resume.click();
  await expect(box.locator('[data-flow=turn]')).toHaveCount(2);
  await expect(box.getByText(/第三件事/)).toBeVisible();
  const fold = box.locator('[data-flow=process]');
  await expect(fold).toHaveAttribute('aria-expanded', 'false');
  await fold.click();
  await expect(box.locator('[data-flow=process-body]')).toContainText(
    '第二件事是',
  );
  await expect(box.getByLabel('发送消息')).toBeVisible();
});

test('过程折叠可从中途反向，切换减少动态效果时立即归位', async ({ page }) => {
  const box = await openExample(page, 'group-reads');
  await page.getByRole('button', { name: '进行中' }).click();
  const toggle = box.locator('[data-flow=process]');
  const fold = box.locator('[data-flow=process-group] > [data-flow=fold]');
  const title = box.locator('[data-running=true] > [data-flow=title]').first();
  await expect(title).toHaveCSS('animation-name', 'agenticFlowBreathe');
  await expect(fold).toBeVisible();
  const sample = await toggle.evaluate(async (button: HTMLElement) => {
    const body = button.nextElementSibling as HTMLElement;
    const height = () => body.getBoundingClientRect().height;
    const full = height();
    button.click();
    await Promise.resolve();
    const closing = body.getAnimations()[0];
    closing.pause();
    closing.currentTime = 100;
    const middle = height();
    button.click();
    await Promise.resolve();
    const opening = body.getAnimations()[0];
    opening.pause();
    return {
      full,
      middle,
      resumed: height(),
      duration: Number(opening.effect!.getTiming().duration),
    };
  });
  expect(sample.middle).toBeGreaterThan(0);
  expect(sample.middle).toBeLessThan(sample.full);
  expect(sample.resumed).toBeCloseTo(sample.middle, 0);
  expect(sample.duration).toBeLessThan(250);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(title).toHaveCSS('animation-name', 'none');
  await expect
    .poll(() => fold.evaluate((el) => el.getAnimations().length))
    .toBe(0);
  await expect(fold).toHaveCSS('height', sample.full + 'px');
  await toggle.click();
  await expect(fold).toBeHidden();
  await toggle.click();
  await expect(fold).toBeVisible();
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(title).toHaveCSS('animation-name', 'agenticFlowBreathe');
  await page
    .getByRole('button', { name: /回\s*看/ })
    .first()
    .click();
  await expect(box.locator('[data-flow=step]').first()).toHaveCSS(
    'animation-name',
    'none',
  );
});

test('循环结束回执在收起、展开和回看时始终可见', async ({ page }) => {
  const box = await openExample(page, 'loop-receipt');
  for (const name of [/已完成/, /回\s*看/]) {
    await page.getByRole('button', { name }).first().click();
    const receipt = box.locator('[data-flow=loop-receipt]');
    await expect(receipt).toHaveText(/共 3 轮/);
    await expect(receipt).toBeVisible();
    await box.locator('[data-flow=process]').click();
    await expect(receipt).toBeVisible();
  }
});

test('Markdown 三种列表首行统一缩进 21px，嵌套每层递增 21px', async ({
  page,
}) => {
  for (const id of [
    'markdown-task-list',
    'markdown-ordered',
    'markdown-unordered',
  ]) {
    const box = await openExample(page, id);
    await expect(box.locator('li').first()).toBeVisible();
    const offsets = await box.locator('[data-flow=turn]').evaluate((root) => {
      const left = root.getBoundingClientRect().x;
      return Array.from(root.querySelectorAll('li'), (li) => {
        const node = Array.from(li.childNodes).find(
          (child) => child.nodeType === 3 && child.textContent?.trim(),
        )!;
        const range = document.createRange();
        range.selectNodeContents(node);
        return Math.round(range.getBoundingClientRect().left - left);
      });
    });
    expect(offsets[0]).toBe(21);
    if (id === 'markdown-unordered') expect(offsets[2]).toBe(42);
    if (id === 'markdown-task-list') {
      const marker = await box
        .locator('[data-check-item]')
        .first()
        .boundingBox();
      expect(marker!.width).toBe(13);
      expect(marker!.x).toBeCloseTo(
        (await box.locator('[data-flow=turn]').boundingBox())!.x,
        0,
      );
    }
  }
});

test('视频失败先重新审批，确认后显示点阵，再进入浮层自动播放', async ({
  page,
}) => {
  const box = await openExample(page, 'generate-video');
  await page.getByText('失败／异常', { exact: true }).click();
  await box.getByTestId('tool-user-item-tool-bar').click();
  const retry = box.getByRole('button', { name: /重\s*试/ });
  await retry.click();
  await expect(box.getByText(/预计消耗/)).toBeVisible();
  await box.getByText('拒绝', { exact: false }).click();
  await expect(retry).toBeVisible();
  await retry.click();
  await box.getByText('确认生成').click();
  const progress = box.getByRole('progressbar');
  await expect(progress).toBeVisible();
  await expect(progress.locator('span')).toHaveCount(9);
  const dot = progress.locator('span').first();
  await expect(dot).toHaveCSS('animation-name', /agenticFlowPulse/);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(dot).toHaveCSS('animation-name', 'none');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await box.getByRole('button', { name: /播放 项目趋势/ }).click();
  const video = page.getByRole('dialog').locator('video');
  await expect
    .poll(() => video.evaluate((v) => v.currentTime))
    .toBeGreaterThan(0);
  await page.keyboard.press('Escape');
  await expect(video).toHaveCount(0);
  await expect(box.locator('a[download]')).toHaveCount(0);
});

test('计划卡允许折叠、失败重试并原位更新计数', async ({ page }) => {
  const box = await openExample(page, 'plan-card');
  await page.getByText('失败／异常', { exact: true }).click();
  const plan = box.locator('[data-flow=plan]');
  await expect(plan).toContainText('1/3');
  await plan.getByText('当前计划').click();
  await expect(plan.locator('[data-flow=tasks]')).toBeHidden();
  await plan.getByRole('button', { name: /重\s*试/ }).click();
  await expect(plan).toContainText('3/3');
  await expect(plan.getByRole('button', { name: /重\s*试/ })).toHaveCount(0);
});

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

test('六类工具组合可切换三档密度，展开后保留子项顺序', async ({ page }) => {
  await page.setViewportSize({ width: 1140, height: 850 });
  await page.goto(route);
  const combinations = {
    'tool-group': ['read', 'command', 'edit'],
    'group-commands': ['command', 'command'],
    'group-reads': ['read', 'read'],
    'group-edits': ['edit', 'edit'],
    'group-searches': ['glob', 'grep'],
    'subagent-calls': ['agent', 'agent'],
  };
  for (const [id, kinds] of Object.entries(combinations)) {
    await page.locator(`[data-example="${id}"]`).click();
    await page.getByRole('button', { name: '进行中' }).click();
    const box = page.locator(`[data-matrix-preview="${id}"]`);
    const top = box.locator(
      '[data-motion][data-flow=stack] > [data-flow=step]',
    );
    const latest = box.locator('[data-flow=latest]');
    await page.getByText('详细', { exact: true }).click();
    await expect(top).toHaveCount(id === 'tool-group' ? 3 : 1);
    await expect(latest).toHaveCount(0);
    await page.getByText('均衡', { exact: true }).click();
    await expect(top).toHaveCount(1);
    await expect(latest).toBeVisible();
    await expect(latest.locator('[aria-hidden=false]')).toHaveCount(1);
    await page.getByText('精简', { exact: true }).click();
    await expect(latest).toHaveCount(0);
    const header = top.locator(':scope > [data-flow=row]');
    if (id === 'group-edits') {
      await expect(header.locator('ins')).toHaveText('+4');
      await expect(header.locator('del')).toHaveText('-2');
    }
    await header.press('Enter');
    const children = top.locator('[data-flow=detail] > [data-flow=step]');
    await expect(children).toHaveCount(kinds.length);
    expect(
      await children.evaluateAll((rows) =>
        rows.map((row) => row.getAttribute('data-kind')),
      ),
    ).toEqual(kinds);
    await header.press('Space');
    await expect(children).toHaveCount(0);
  }
});

test('单工具示例显示各自的类型和执行状态', async ({ page }) => {
  await page.setViewportSize({ width: 1140, height: 850 });
  await page.goto(route);
  const examples = {
    'tool-call': 'command',
    'tool-glob': 'glob',
    'file-search': 'grep',
    'read-file': 'read',
    'file-edit': 'edit',
    'read-image': 'view-images',
    'generate-image': 'generate-image',
    'generate-video': 'generate-video',
    'tool-mind-citations': 'mind',
    'web-search': 'search',
    'tool-fetch': 'fetch',
    'tool-navigation': 'browser',
    'tool-computer': 'app',
    'goal-details': 'goal',
    'generic-tool-call': 'tool',
    'tool-skill': 'skill',
    'tool-subagent': 'agent',
  };
  for (const [id, kind] of Object.entries(examples)) {
    await page.locator(`[data-example="${id}"]`).click();
    const row = page.locator(
      `[data-matrix-preview="${id}"] [data-kind="${kind}"] > [data-flow=row]`,
    );
    await expect(row).toHaveAttribute('data-running', 'false');
    await page.getByRole('button', { name: '进行中' }).click();
    await expect(row).toHaveAttribute('data-running', 'true');
    await page.getByRole('button', { name: '失败／异常' }).click();
    await expect(row).toHaveAttribute('data-failed', 'true');
  }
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
  await matrix.getByRole('button', { name: /播放 项目趋势/ }).click();
  const video = page.getByRole('dialog').locator('video');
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
