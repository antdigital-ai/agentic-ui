import { expect, test } from '@playwright/test';
import { newEnergyFundContent } from '../docs/demos/shared/newEnergyFundContent';
import { RERENDER_CARD_APPENDIX } from '../docs/demos/shared/rerenderCardAppendix';

const source = `${newEnergyFundContent}\n\n${RERENDER_CARD_APPENDIX.trim()}`;

test('流式 Markdown 切换逐块与逐字时保持原文位置，编辑与重播相互独立', async ({
  page,
}) => {
  await page.goto('/~demos/docs-demos-rerender');
  const input = page.getByRole('textbox', { name: /Markdown/ });
  const length = async () => (await input.inputValue()).length;
  const button = (name: string) => page.getByRole('button', { name });
  await expect.poll(length).toBeGreaterThan(300);
  await button('暂停').click();
  const prefix = await input.inputValue();
  await page.getByText('逐块', { exact: true }).click();
  await expect(input).toHaveValue(prefix);
  await button('继续').click();
  await expect.poll(length).toBeGreaterThan(prefix.length);
  await page.getByText('慢', { exact: true }).click();
  const afterBlock = await input.inputValue();
  expect(afterBlock.startsWith(prefix)).toBe(true);
  await expect.poll(length).toBeGreaterThan(afterBlock.length);
  expect(source.startsWith(await input.inputValue())).toBe(true);
  await page.getByText('逐块', { exact: true }).click();
  await expect(input).toHaveValue(source, { timeout: 30000 });
  await input.fill('手动编辑');
  await expect(input).toHaveValue('手动编辑');
  await button('清空').click();
  await expect(input).toHaveValue('');
  await button('再来一次').click();
  await expect.poll(length).toBeGreaterThan(0);
  expect(source.startsWith(await input.inputValue())).toBe(true);
});

test('气泡示例暂停时可调速，清空后可重新播放', async ({ page }) => {
  await page.goto('/~demos/docs-demos-bubble-rerender-bubble-demo');
  const button = (name: string) => page.getByRole('button', { name });
  const title = page.getByText('新能源基金现状及投资', { exact: true }).first();
  await expect(title).toBeVisible();
  await button('暂停').click();
  const toggle = page.getByRole('switch', { name: '流式限流' });
  const count = page.getByRole('spinbutton', { name: '每帧字符' });
  await count.fill('6');
  await toggle.press('Space');
  await expect(count).not.toBeVisible();
  await toggle.press('Space');
  await expect(count).toHaveValue('6');
  await page.getByText('逐块', { exact: true }).click();
  await button('继续').click();
  await expect(button('暂停')).toBeVisible();
  await button('清空').click();
  await expect(title).not.toBeVisible();
  await button('再来一次').click();
  await expect(title).toBeVisible();
});
