import { expect, test, type Page } from '@playwright/test';
import { interceptGitHub } from './github.ts';

async function open(page: Page, owner: string, repo: string, fixture: 'relego' | 'product-api') {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await interceptGitHub(page, [{ owner, repo, fixture }]);
  await page.goto('./');
  await page.getByLabel('GitHub repository URL').fill(`https://github.com/${owner}/${repo}`);
  await page.getByRole('button', { name: 'Open' }).click();
}

test.describe('009: file impact', () => {
  test('product-api: router.go from the Selection panel, recenter on a file that uses it, open FR-010 in the dashboard', async ({ page }) => {
    await open(page, 'mfsimonbrz', 'spec-kit-example', 'product-api');
    await page.getByLabel('Feature', { exact: true }).selectOption('002');
    await page.getByRole('region', { name: 'Specification' }).getByRole('button', { name: /^002\/FR-010 / }).click();
    await page.getByRole('region', { name: 'Selection' }).getByRole('button', { name: 'internal/server/router.go', exact: true }).click();
    await page.getByRole('button', { name: 'Show impact' }).click();

    const impact = page.getByRole('region', { name: 'Impact' });
    await expect(page.getByRole('tab', { name: 'Impact' })).toHaveAttribute('aria-selected', 'true');
    await expect(impact.getByRole('button', { name: 'Open internal/server/router.go in the source viewer' })).toBeVisible();
    await expect(impact.getByRole('region', { name: 'Specification' }).getByRole('button', { name: /^FR-010 / })).toBeVisible();
    await expect(impact.locator('svg.connectors path').first()).toBeAttached();

    const usedBy = impact.getByRole('region', { name: 'Used by' }).getByRole('button').first();
    const next = (await usedBy.getAttribute('aria-label'))!;
    await usedBy.click();
    await expect(impact.getByRole('button', { name: `Open ${next} in the source viewer` })).toBeVisible();

    await page.getByRole('combobox', { name: 'File' }).fill('internal/server/router.go');
    await impact.getByRole('region', { name: 'Specification' }).getByRole('button', { name: /^FR-010 / }).click();
    await expect(page.getByRole('tab', { name: 'Dashboard' })).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('region', { name: 'Selection' })).toContainText('002/FR-010');
  });

  test('relego: Cli Program.cs with explicit links reaches 6 features', async ({ page }) => {
    await open(page, 'krusty93', 'relego', 'relego');
    await page.getByRole('checkbox', { name: /^Inferred/ }).uncheck();
    await page.getByRole('tab', { name: 'Impact' }).click();
    await page.getByRole('combobox', { name: 'File' }).fill('src/Relego.Cli/Program.cs');
    await expect(page.getByRole('region', { name: 'Impact' }).getByRole('region', { name: 'Features' }).getByRole('button')).toHaveCount(6);
  });
});
