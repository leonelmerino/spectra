import { expect, test } from '@playwright/test';
import { interceptGitHub } from './github.ts';

test.describe('012: specification vocabulary', () => {
  test('product-api: POST /auth/login is shared; the router opens in the viewer and FR-010 in the dashboard', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await interceptGitHub(page, [{ owner: 'mfsimonbrz', repo: 'spec-kit-example', fixture: 'product-api' }]);
    await page.goto('./');
    await page.getByLabel('GitHub repository URL').fill('https://github.com/mfsimonbrz/spec-kit-example');
    await page.getByRole('button', { name: 'Open' }).click();
    await page.getByRole('tab', { name: 'Vocabulary' }).click();

    const panel = page.getByRole('region', { name: 'Vocabulary' });
    for (const name of ['Only in the specification', 'In both', 'Only in code']) {
      await expect(panel.getByRole('region', { name, exact: true }).getByRole('heading')).toHaveText(new RegExp(`^${name} \\(\\d+\\)$`));
    }
    await panel.getByRole('searchbox', { name: 'Search terms' }).fill('/auth/login');
    await panel.getByRole('region', { name: 'In both' }).getByRole('button', { name: /^POST \/auth\/login · / }).click();
    const term = panel.getByRole('region', { name: 'Term POST /auth/login' });
    await term.getByRole('button', { name: 'internal/server/router.go' }).click();
    await expect(page.getByRole('dialog', { name: 'Source internal/server/router.go' })).toBeVisible();
    await page.keyboard.press('Escape');
    await term.getByRole('button', { name: '002/FR-010' }).click();
    await expect(page.getByRole('tab', { name: 'Dashboard' })).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('region', { name: 'Selection' })).toContainText('002/FR-010');
  });
});
