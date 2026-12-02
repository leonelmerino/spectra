import { expect, test } from '@playwright/test';
import { interceptGitHub } from './github.ts';

test.describe('US4: gaps', () => {
  test('paper-repo: unlinked code under explicit links only, and files tasks name but do not exist', async ({ page }) => {
    await interceptGitHub(page, [{ owner: 'emi-dm', repo: 'SpecKit-Example', fixture: 'paper-repo' }]);
    await page.goto('./');
    await page.getByLabel('GitHub repository URL').fill('https://github.com/emi-dm/SpecKit-Example');
    await page.getByRole('button', { name: 'Open' }).click();

    await page.getByRole('checkbox', { name: /^Inferred/ }).uncheck();
    const gaps = page.getByRole('region', { name: 'Gaps' });
    await expect(gaps.getByText('Code no specification reaches (3)')).toBeVisible();
    await expect(gaps.getByRole('button', { name: 'backend/test-performance.js', exact: true })).toBeVisible();
    await expect(gaps.getByRole('button', { name: /backend\/src\/services\/cache\.js$/ })).toBeVisible();

    await gaps.getByRole('button', { name: 'backend/test-performance.js', exact: true }).click();
    await expect(page.getByRole('region', { name: 'Selection' })).toContainText('test-performance.js');
  });
});
