import { expect, test } from '@playwright/test';
import { interceptGitHub } from './github.ts';

test.describe('US3: inspect at the source', () => {
  test('SC-004: from a story to the code line behind its link in two selections', async ({ page }) => {
    await interceptGitHub(page, [{ owner: 'emi-dm', repo: 'SpecKit-Example', fixture: 'paper-repo' }]);
    await page.goto('./');
    await page.getByLabel('GitHub repository URL').fill('https://github.com/emi-dm/SpecKit-Example');
    await page.getByRole('button', { name: 'Open' }).click();

    // 1. Select the story.
    await page.getByRole('region', { name: 'Specification' }).getByRole('button', { name: /^001\/US1 / }).click();
    const detail = page.getByRole('region', { name: 'Selection' });
    await expect(detail).toContainText('T018');
    await expect(detail).toContainText('storage.js');

    // 2. Open the code behind one of its links.
    await detail.getByRole('button', { name: /^Open backend\/src\/services\/storage\.js at line \d+$/ }).first().click();
    const source = page.getByRole('dialog', { name: 'Source backend/src/services/storage.js' });
    await expect(source).toBeVisible();
    await expect(source.locator('[aria-current="true"] .num')).toHaveText(/^\d+$/);
  });
});
