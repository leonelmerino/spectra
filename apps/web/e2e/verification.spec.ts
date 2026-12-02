import { expect, test } from '@playwright/test';
import { interceptGitHub } from './github.ts';

test.describe('008: requirement verification', () => {
  test('product-api 002: FR-010 is verified, its test opens in the viewer, code-only filter, FR-010 opens in the dashboard', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await interceptGitHub(page, [{ owner: 'mfsimonbrz', repo: 'spec-kit-example', fixture: 'product-api' }]);
    await page.goto('./');
    await page.getByLabel('GitHub repository URL').fill('https://github.com/mfsimonbrz/spec-kit-example');
    await page.getByRole('button', { name: 'Open' }).click();
    await page.getByLabel('Feature', { exact: true }).selectOption('002');
    await page.getByRole('tab', { name: 'Verification' }).click();

    const panel = page.getByRole('region', { name: 'Verification' });
    await expect(panel.getByText('13 test files in the repository')).toBeVisible();
    const table = panel.getByRole('table', { name: 'Verification of 002 JWT Authentication and Write-Route Authorization' });
    const fr010 = table.getByRole('row', { name: /^Select 002\/FR-010 / });
    await expect(fr010.getByText('verified', { exact: true })).toBeVisible();
    await fr010.getByRole('button', { name: 'View test tests/integration/auth_integration_test.go' }).click();
    await expect(page.getByRole('dialog', { name: 'Source tests/integration/auth_integration_test.go' }).locator('.hljs-keyword').first()).toBeVisible();
    await page.keyboard.press('Escape');

    // The summary adds up to the feature's 20 requirements, and filters by state.
    const counts = await panel.getByRole('group', { name: 'Show only' }).getByRole('button').allTextContents();
    expect(counts.reduce((n, t) => n + Number(/\((\d+)\)/.exec(t)![1]), 0)).toBe(20);
    await panel.getByRole('button', { name: /^Code only \(\d+\)$/ }).click();
    await expect(table.getByRole('row', { name: /^Select 002\/FR-020 / })).toBeVisible();
    await expect(table.getByRole('row', { name: /^Select 002\/FR-010 / })).toHaveCount(0);

    await table.getByRole('button', { name: 'Select 002/FR-020' }).click();
    await expect(page.getByRole('tab', { name: 'Dashboard' })).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('region', { name: 'Selection' })).toContainText('002/FR-020');
  });
});
