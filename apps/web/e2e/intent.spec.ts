import { expect, test } from '@playwright/test';
import { interceptGitHub } from './github.ts';

test.describe('018: user intent as its own layer', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await interceptGitHub(page, [{ owner: 'leonelmerino', repo: 'spectra', fixture: 'spectra' }]);
    await page.goto('./');
    await page.getByLabel('GitHub repository URL').fill('https://github.com/leonelmerino/spectra');
    await page.getByRole('button', { name: 'Open' }).click();
    await expect(page.getByRole('region', { name: 'Dashboard' })).toBeVisible();
  });

  test('001\'s intent, what it motivated, and the entry selected on the dashboard', async ({ page }) => {
    await page.getByRole('tab', { name: 'Intent' }).click();
    const nav = page.getByRole('navigation', { name: 'User intent' });
    await expect(nav.getByRole('heading', { name: /^001 Traceability/ })).toContainText('elements from intent');
    const entry = nav.getByRole('button', { name: /^001\/I2 clarify: Open a repository by the URL/ });
    await expect(entry.locator('.text')).toHaveCSS('color', 'rgb(29, 29, 31)');
    await entry.click();
    await expect(page.getByRole('list', { name: 'Specification' })).toContainText('001/FR-001');
    await expect(page.getByRole('list', { name: 'Code' })).toContainText('packages/core/src/sources/github.ts');
    await page.getByRole('button', { name: 'View 001/I2 in the dashboard' }).click();
    await expect(page.getByRole('region', { name: 'Dashboard' })).toContainText('user intent · clarify · motivates 001/US1, 001/FR-001, 001/FR-002, 001/FR-003');
  });

  test('code changes name the intent behind the changed elements, and say the intent moved', async ({ page }) => {
    await page.getByRole('tab', { name: 'Changes' }).click();
    await page.getByLabel('Base commit, branch or tag').fill('5db3543');
    await page.getByRole('button', { name: 'Compare' }).click();
    const code = page.getByRole('region', { name: 'Code changes' });
    await expect(code.getByRole('list', { name: 'User intent behind the changed elements' })).toContainText('016/I1');
    await expect(code.getByRole('status').filter({ hasText: "The user's intent changed in this range" })).toContainText('project');
  });
});
