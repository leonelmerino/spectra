import { expect, test } from '@playwright/test';
import { interceptGitHub } from './github.ts';

const noCode = async (page: import('@playwright/test').Page) =>
  Number(/\((\d+)\)/.exec((await page.getByRole('region', { name: 'Gaps' }).getByRole('heading', { name: /^Requirements with no code/ }).textContent())!)![1]);

test.describe('010: confidence explorer', () => {
  test('relego: a 0.60 minimum drops links, shows what is lost, applies to the dashboard, and resets', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await interceptGitHub(page, [{ owner: 'krusty93', repo: 'relego', fixture: 'relego' }]);
    await page.goto('./');
    await page.getByLabel('GitHub repository URL').fill('https://github.com/krusty93/relego');
    await page.getByRole('button', { name: 'Open' }).click();
    const before = await noCode(page);

    await page.getByRole('tab', { name: 'Confidence' }).click();
    const panel = page.getByRole('region', { name: 'Confidence' });
    await expect(panel.getByText(/^\d+ of \d+ inferred links kept \(100%\) · 0 dropped$/)).toBeVisible();
    await panel.getByRole('slider', { name: 'Minimum confidence' }).evaluate((el: HTMLInputElement) => {
      el.value = '0.6';
      el.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await expect(page.getByText('Inferred ≥ 0.60')).toBeVisible();
    await expect(panel.getByText(/· [1-9]\d* dropped$/)).toBeVisible();
    const losing = panel.getByRole('region', { name: 'Would lose all their code' });
    const lost = Number(/\((\d+)\)/.exec((await losing.getByRole('heading').textContent())!)![1]);
    expect(lost).toBeGreaterThan(0);

    await page.getByRole('tab', { name: 'Dashboard' }).click();
    await expect.poll(() => noCode(page)).toBeGreaterThan(before);

    await page.getByRole('button', { name: 'Reset minimum confidence' }).click();
    await expect(page.getByText('Inferred ≥ 0.60')).toHaveCount(0);
    await expect.poll(() => noCode(page)).toBe(before);
  });
});
