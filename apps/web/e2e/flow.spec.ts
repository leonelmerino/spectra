import { expect, test } from '@playwright/test';
import { interceptGitHub } from './github.ts';

test.describe('011: specification flow', () => {
  test('relego: a principle lights its flow, and a folder opens zoomed in the dashboard', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await interceptGitHub(page, [{ owner: 'krusty93', repo: 'relego', fixture: 'relego' }]);
    await page.goto('./');
    await page.getByLabel('GitHub repository URL').fill('https://github.com/krusty93/relego');
    await page.getByRole('button', { name: 'Open' }).click();
    await page.getByRole('tab', { name: 'Flow' }).click();

    const chart = page.getByRole('group', { name: 'Specification flow' });
    await chart.getByRole('button', { name: /^I\. Client\/Server Separation · \d+ files$/ }).click();
    expect(await chart.locator('path.band.lit').count()).toBeGreaterThan(0);
    expect(await chart.locator('path.band.faded').count()).toBeGreaterThan(0);
    await expect(page.getByRole('region', { name: 'Flow of I. Client/Server Separation' })).toContainText('To');

    await page.getByLabel('Folder depth').selectOption('2');
    await chart.getByRole('button', { name: /^src\/Relego\.Server · \d+ files$/ }).click();
    await page.getByRole('region', { name: 'Flow of src/Relego.Server' }).getByRole('button', { name: 'Open in dashboard' }).click();
    await expect(page.getByRole('tab', { name: 'Dashboard' })).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('navigation', { name: 'Code path' }).locator('[aria-current="location"]')).toHaveText('Relego.Server');
  });
});
