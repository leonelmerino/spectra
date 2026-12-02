import { expect, test } from '@playwright/test';
import { interceptGitHub } from './github.ts';

test.describe('004: specification evolution', () => {
  test('relego: 004 introduces 29 files, arc 004 → 005 carries 10, and an absent path of 002 opens its task', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await interceptGitHub(page, [{ owner: 'krusty93', repo: 'relego', fixture: 'relego' }]);
    await page.goto('./');
    await page.getByLabel('GitHub repository URL').fill('https://github.com/krusty93/relego');
    await page.getByRole('button', { name: 'Open' }).click();
    await page.getByRole('tab', { name: 'Evolution' }).click();

    await expect(page.getByRole('button', { name: /^004 REST API & Storage Layer: 29 introduced, 1 modified, 1 absent now$/ })).toBeVisible();
    // Arcs from the same feature overlap; the keyboard reaches each one.
    await page.getByRole('button', { name: '004 → 005: 10 files' }).focus();
    await page.keyboard.press('Enter');
    // One view button per file (006).
    await expect(page.getByRole('region', { name: '004 → 005' }).getByRole('button', { name: /^View source of / })).toHaveCount(10);

    await page.getByRole('button', { name: /^002 Core Infrastructure:/ }).click();
    await page.getByRole('region', { name: 'Feature 002' }).getByRole('button', { name: 'src/Relego.Core/Models/Highlight.cs — T011' }).click();
    await expect(page.getByRole('tab', { name: 'Dashboard' })).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('region', { name: 'Task 002/T011' })).toBeVisible();
  });
});
