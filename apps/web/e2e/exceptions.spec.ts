import { expect, test } from '@playwright/test';
import { interceptGitHub } from './github.ts';

test.describe('015: constitution exceptions and one place per fact', () => {
  test('paper-repo: the deferred and simplified checks stand out from the pass edges', async ({ page }) => {
    await interceptGitHub(page, [{ owner: 'emi-dm', repo: 'SpecKit-Example', fixture: 'paper-repo' }]);
    await page.goto('./');
    await page.getByLabel('GitHub repository URL').fill('https://github.com/emi-dm/SpecKit-Example');
    await page.getByRole('button', { name: 'Open' }).click();
    await expect(page.locator('svg.connectors path.edge.exception')).toHaveCount(2);
    await expect(page.locator('svg.connectors path.edge.pass')).toHaveCount(3);
    await expect(page.getByRole('region', { name: 'Constitution' })).toContainText('exceptions stand out');
  });

  test('relego: 4 exceptions among 55 checks; no feature list; a line not understood opens at its line', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await interceptGitHub(page, [{ owner: 'krusty93', repo: 'relego', fixture: 'relego' }]);
    await page.goto('./');
    await page.getByLabel('GitHub repository URL').fill('https://github.com/krusty93/relego');
    await page.getByRole('button', { name: 'Open' }).click();
    await expect(page.locator('svg.connectors path.edge.exception')).toHaveCount(4);
    await expect(page.locator('svg.connectors path.edge.pass')).toHaveCount(51);
    await expect(page.getByRole('navigation', { name: 'Features' })).toHaveCount(0);

    await page.getByLabel('Feature', { exact: true }).selectOption('004');
    await page.getByRole('region', { name: 'Gaps' }).getByRole('button', { name: 'spec.md:188 duplicate id US1' }).click();
    const viewer = page.getByRole('dialog', { name: 'Source specs/004-rest-api-storage/spec.md' });
    await expect(viewer.locator('[aria-current="true"] .num')).toHaveText('188');
  });
});
