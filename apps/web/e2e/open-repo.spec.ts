import { expect, test } from '@playwright/test';
import { fixtureRoot } from '../../../packages/core/test/helpers/fs-source.ts';
import { interceptGitHub } from './github.ts';

test.describe('US1: open a repository and pick a feature', () => {
  test('opens relego by URL, lists its features and shows what was not understood', async ({ page }) => {
    await interceptGitHub(page, [{ owner: 'krusty93', repo: 'relego', fixture: 'relego' }]);
    await page.goto('./');
    await page.getByLabel('GitHub repository URL').fill('https://github.com/krusty93/relego');
    await page.getByRole('button', { name: 'Open' }).click();

    const features = page.getByRole('navigation', { name: 'Features' }).getByRole('button');
    await expect(features).toHaveCount(12);
    await expect(page.getByText('krusty93/relego@HEAD')).toBeVisible();

    await features.filter({ hasText: 'REST API & Storage Layer' }).click();
    const detail = page.getByRole('region', { name: 'Feature 004' });
    await expect(detail.getByText('5 stories', { exact: true })).toBeVisible();
    await expect(detail.getByText('22 requirements', { exact: true })).toBeVisible();
    await expect(detail.getByRole('listitem').filter({ hasText: 'duplicate id US1' })).toContainText('spec.md:188');

    await features.filter({ hasText: '001' }).click();
    await expect(page.getByRole('region', { name: 'Feature 001' }).getByText(/R4.*not met/)).toBeVisible();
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
    const features = page.getByRole('navigation', { name: 'Features' }).getByRole('button');
    await expect(features).toHaveCount(1);
    await features.first().click();
    const detail = page.getByRole('region', { name: 'Feature 001' });
    await expect(detail.getByText('3 stories', { exact: true })).toBeVisible();
    await expect(detail.getByText('81 tasks', { exact: true })).toBeVisible();
    await expect(detail.getByRole('listitem').filter({ hasText: 'duplicate id T043' })).toBeVisible();
  });
});
