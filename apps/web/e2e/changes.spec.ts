import { expect, test } from '@playwright/test';
import { interceptGitHub } from './github.ts';

test.describe('017: changes and their impact, in both directions', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await interceptGitHub(page, [{ owner: 'leonelmerino', repo: 'spectra', fixture: 'spectra' }]);
    await page.goto('./');
    await page.getByLabel('GitHub repository URL').fill('https://github.com/leonelmerino/spectra');
    await page.getByRole('button', { name: 'Open' }).click();
    await expect(page.getByRole('region', { name: 'Dashboard' })).toBeVisible();
  });

  test('declared changes, their impact, and amended elements on the Specification axis', async ({ page }) => {
    await page.getByRole('tab', { name: 'Changes' }).click();
    const list = page.getByRole('navigation', { name: 'Changes' });
    await expect(list.getByRole('button', { name: /^002 .* withdrawn$/ })).toBeVisible();
    // Readable on the light background, not the white text of primary buttons (017 T017).
    await expect(list.getByRole('button', { name: /^002 .* withdrawn$/ })).toHaveCSS('color', 'rgb(29, 29, 31)');
    await list.getByRole('button', { name: /^015 .* modifies 3$/ }).click();
    const impact = page.getByRole('region', { name: 'Estimated impact' });
    await expect(impact).toContainText('modifies 001/FR-005');
    await expect(impact.getByRole('list', { name: 'Code' })).toContainText('apps/web/src/App.svelte');

    await page.getByRole('tab', { name: 'Dashboard' }).click();
    await page.getByLabel('Feature', { exact: true }).selectOption('001');
    await expect(page.locator('[data-node-id="001/FR-005"]')).toContainText('modified by 015, 016');
  });

  test('code changes since 016 began come back to the specification as a draft', async ({ page }) => {
    await page.getByRole('tab', { name: 'Changes' }).click();
    await page.getByLabel('Base commit, branch or tag').fill('5db3543');
    await page.getByRole('button', { name: 'Compare' }).click();
    const code = page.getByRole('region', { name: 'Code changes' });
    await expect(code.getByRole('list', { name: 'Reached by the specification', exact: true })).toContainText('016');
    await expect(code.getByLabel('Draft amendments')).toContainText('## Amendments');
    await expect(code.getByRole('list', { name: 'Not reached by the specification' })).toContainText('fixtures/backlog/patrol-backlog/src/monitoring/gaps.py');
  });
});
