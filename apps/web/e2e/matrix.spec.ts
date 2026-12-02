import { expect, test } from '@playwright/test';
import { interceptGitHub } from './github.ts';

const matrix = (page: import('@playwright/test').Page) => page.getByRole('table', { name: 'Traceability matrix' });

test.describe('US2: specification × code matrix', () => {
  test('relego 004: explicit links from tasks, folders that expand, provenance filter', async ({ page }) => {
    await interceptGitHub(page, [{ owner: 'krusty93', repo: 'relego', fixture: 'relego' }]);
    await page.goto('./');
    await page.getByLabel('GitHub repository URL').fill('https://github.com/krusty93/relego');
    await page.getByRole('button', { name: 'Open' }).click();
    await page.getByRole('navigation', { name: 'Features' }).getByRole('button').filter({ hasText: 'REST API & Storage Layer' }).click();
    await page.getByRole('tab', { name: 'Matrix' }).click();

    const m = matrix(page);
    await expect(m.getByRole('rowheader').first()).toContainText('US1');
    await expect(m.getByLabel(/^US1 × src\/: explicit/)).toBeVisible();

    await m.getByRole('button', { name: 'Expand src/', exact: true }).click();
    await expect(m.getByRole('button', { name: 'Expand src/Relego.Server/' })).toBeVisible();
    await m.getByRole('button', { name: 'Expand src/Relego.Server/' }).click();
    await expect(m.getByLabel(/^US1 × src\/Relego\.Server\/Data\/: explicit/)).toBeVisible();
    await page.getByRole('button', { name: 'Collapse src/', exact: true }).click();
    await expect(m.getByRole('button', { name: 'Expand src/', exact: true })).toBeVisible();

    await page.getByRole('checkbox', { name: /^Explicit/ }).uncheck();
    await expect(m.locator('td .explicit')).toHaveCount(0);
    await expect(m.locator('td .inferred').first()).toBeVisible();
  });

  test('product-api: requirements get inferred links by name', async ({ page }) => {
    await interceptGitHub(page, [{ owner: 'mfsimonbrz', repo: 'spec-kit-example', fixture: 'product-api' }]);
    await page.goto('./');
    await page.getByLabel('GitHub repository URL').fill('https://github.com/mfsimonbrz/spec-kit-example');
    await page.getByRole('button', { name: 'Open' }).click();
    await page.getByRole('navigation', { name: 'Features' }).getByRole('button').filter({ hasText: 'JWT' }).click();
    await page.getByRole('tab', { name: 'Matrix' }).click();

    const m = matrix(page);
    await m.getByRole('button', { name: 'Expand internal/' }).click();
    await m.getByRole('button', { name: 'Expand internal/server/' }).click();
    await expect(m.getByLabel(/^FR-010 × internal\/server\/router\.go: inferred, confidence 0\.\d+/)).toBeVisible();
  });
});
