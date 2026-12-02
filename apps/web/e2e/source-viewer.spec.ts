import { expect, test, type Page } from '@playwright/test';
import { interceptGitHub } from './github.ts';

async function open(page: Page, owner: string, repo: string, fixture: 'relego' | 'product-api') {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await interceptGitHub(page, [{ owner, repo, fixture }]);
  await page.goto('./');
  await page.getByLabel('GitHub repository URL').fill(`https://github.com/${owner}/${repo}`);
  await page.getByRole('button', { name: 'Open' }).click();
}

test.describe('006: source viewer', () => {
  test('product-api: an evidence line opens colored code at its line; Escape closes it', async ({ page }) => {
    await open(page, 'mfsimonbrz', 'spec-kit-example', 'product-api');
    await page.getByLabel('Feature', { exact: true }).selectOption('002');
    await page.getByRole('region', { name: 'Specification' }).getByRole('button', { name: /^002\/FR-010 / }).click();
    await page.getByRole('region', { name: 'Selection' }).getByRole('button', { name: 'Open internal/server/router.go at line 36' }).click();

    const viewer = page.getByRole('dialog', { name: 'Source internal/server/router.go' });
    await expect(viewer.locator('[aria-current="true"]')).toContainText('r.Post("/auth/login", authHandler.Login)');
    await expect(viewer.locator('[aria-current="true"] .num')).toHaveText('36');
    await expect(viewer.locator('.hljs-keyword').first()).toHaveText('package');
    await expect(viewer.locator('.hljs-string').first()).toBeVisible();
    await expect(viewer.getByText('go', { exact: true })).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(viewer).toHaveCount(0);
  });

  test('relego: files open from the treemap, the dependency graph, Gaps, Overlap and Evolution', async ({ page }) => {
    await open(page, 'krusty93', 'relego', 'relego');
    const viewer = (path: string) => page.getByRole('dialog', { name: `Source ${path}` });
    const close = () => page.getByRole('button', { name: 'Close source' }).click();

    // Treemap: double-click a file.
    await page.getByRole('region', { name: 'Code' }).getByRole('button', { name: /^install\.sh — / }).dblclick();
    await expect(viewer('install.sh').locator('li').first()).toBeVisible();
    await expect(viewer('install.sh').getByText('bash', { exact: true })).toBeVisible();
    await close();

    // Dependency graph: double-click a file node.
    await page.getByRole('group', { name: 'Dependency graph' }).getByRole('button', { name: /^install\.ps1/ }).dblclick();
    await expect(viewer('install.ps1').locator('li').first()).toBeVisible();
    await close();

    // Gaps: the view button beside an unreached file.
    await page.getByRole('region', { name: 'Gaps' }).getByRole('button', { name: 'View source of install.sh' }).click();
    await expect(viewer('install.sh')).toBeVisible();
    await close();

    // Overlap: a shared file, without leaving the tab.
    await page.getByRole('checkbox', { name: /^Inferred/ }).uncheck();
    await page.getByRole('tab', { name: 'Overlap' }).click();
    await page.getByRole('button', { name: '004 × 005: 11 shared files' }).click();
    const shared = page.getByRole('region', { name: 'Shared by 004 and 005' });
    const first = (await shared.getByRole('button', { name: /^View source of / }).first().getAttribute('aria-label'))!.slice('View source of '.length);
    await shared.getByRole('button', { name: `View source of ${first}` }).click();
    await expect(viewer(first).locator('.hljs-keyword').first()).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Overlap' })).toHaveAttribute('aria-selected', 'true');
    await close();

    // Evolution: a file feature 004 introduced.
    await page.getByRole('tab', { name: 'Evolution' }).click();
    await page.getByRole('button', { name: /^004 REST API & Storage Layer:/ }).click();
    await page.getByRole('region', { name: 'Feature 004' }).getByRole('button', { name: /^View source of / }).first().click();
    await expect(page.getByRole('dialog', { name: /^Source src\// })).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Evolution' })).toHaveAttribute('aria-selected', 'true');
  });
});
