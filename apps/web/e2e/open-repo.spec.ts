import { expect, test } from '@playwright/test';
import { fixtureRoot } from '../../../packages/core/test/helpers/fs-source.ts';
import { interceptGitHub } from './github.ts';

test.describe('US1: open a repository and pick a feature', () => {
  test('opens relego by URL, lists its features in the filter and shows what was not understood in Gaps', async ({ page }) => {
    await interceptGitHub(page, [{ owner: 'krusty93', repo: 'relego', fixture: 'relego' }]);
    await page.goto('./');
    await page.getByLabel('GitHub repository URL').fill('https://github.com/krusty93/relego');
    await page.getByRole('button', { name: 'Open' }).click();

    const filter = page.getByLabel('Feature', { exact: true });
    await expect(filter.locator('option')).toHaveCount(13); // All features + 12
    await expect(page.getByText('krusty93/relego@HEAD')).toBeVisible();

    await filter.selectOption('004');
    const gaps = page.getByRole('region', { name: 'Gaps' });
    await expect(gaps.getByRole('button', { name: 'spec.md:188 duplicate id US1' })).toBeVisible();
    await page.getByRole('tab', { name: 'Scorecards' }).click();
    await expect(page.getByRole('article', { name: /^Feature 001 / }).getByText('R4 ✗')).toBeVisible();
  });

  test('explains a repository that does not exist or is private', async ({ page }) => {
    await interceptGitHub(page, []);
    await page.goto('./');
    await page.getByLabel('GitHub repository URL').fill('https://github.com/someone/private');
    await page.getByRole('button', { name: 'Open' }).click();
    await expect(page.getByRole('alert')).toContainText('does not exist or is private');
  });

  test('opens a local folder with the same result', async ({ page }) => {
    await page.goto('./');
    await page.getByLabel('Local folder').setInputFiles(fixtureRoot('paper-repo'));
    await expect(page.getByLabel('Feature', { exact: true })).toHaveValue('001');
    await page.getByRole('tab', { name: 'Scorecards' }).click();
    const card = page.getByRole('article', { name: /^Feature 001 / });
    await expect(card).toContainText('3 stories');
    await expect(card).toContainText('81 tasks');
    await page.getByRole('tab', { name: 'Dashboard' }).click();
    await expect(page.getByRole('region', { name: 'Gaps' }).getByRole('button', { name: /duplicate id T043$/ })).toBeVisible();
  });
});
