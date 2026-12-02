import { expect, test } from '@playwright/test';
import { interceptGitHub } from './github.ts';

test.describe('007: feature scorecards', () => {
  test('relego: one card per feature, ordered by issues, and 007 opens in the dashboard', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await interceptGitHub(page, [{ owner: 'krusty93', repo: 'relego', fixture: 'relego' }]);
    await page.goto('./');
    await page.getByLabel('GitHub repository URL').fill('https://github.com/krusty93/relego');
    await page.getByRole('button', { name: 'Open' }).click();
    await page.getByRole('tab', { name: 'Scorecards' }).click();

    const cards = page.getByRole('region', { name: 'Scorecards' }).getByRole('article');
    await expect(cards).toHaveCount(12);
    const c004 = page.getByRole('article', { name: 'Feature 004 REST API & Storage Layer' });
    await expect(c004).toContainText('5 stories · 22 requirements · 8 criteria · 39 tasks');
    await expect(c004.getByRole('meter', { name: 'Tasks done' })).toHaveAttribute('aria-valuetext', '39 of 39 (100%)');
    await expect(c004.getByRole('button', { name: '1 absent path' })).toBeVisible();
    await expect(page.getByRole('article', { name: /^Feature 001 / }).getByText('Constitution Check ✗')).toBeVisible();

    // SC-002: one action finds the feature with the most issues.
    await page.getByLabel('Order').selectOption('issues');
    await expect(cards.first()).toHaveAttribute('aria-label', 'Feature 007 007 Evolve CLI to TUI');
    await expect(cards.first().getByRole('button', { name: '29 absent paths' })).toBeVisible();

    // US2: an issue opens the dashboard filtered to the feature, with its gaps.
    await cards.first().getByRole('button', { name: '29 absent paths' }).click();
    await expect(page.getByRole('tab', { name: 'Dashboard' })).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByLabel('Feature', { exact: true })).toHaveValue('007');
    await expect(page.getByRole('region', { name: 'Gaps' })).toContainText('Files named by tasks that do not exist (29)');
  });
});
