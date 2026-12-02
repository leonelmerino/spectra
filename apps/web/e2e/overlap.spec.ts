import { expect, test } from '@playwright/test';
import { interceptGitHub } from './github.ts';

test.describe('003: feature overlap', () => {
  test('relego with explicit links: 004 × 005 share 11 files, Cli Program.cs is the top hotspot, a shared file opens in the dashboard', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await interceptGitHub(page, [{ owner: 'krusty93', repo: 'relego', fixture: 'relego' }]);
    await page.goto('./');
    await page.getByLabel('GitHub repository URL').fill('https://github.com/krusty93/relego');
    await page.getByRole('button', { name: 'Open' }).click();

    await page.getByRole('checkbox', { name: /^Inferred/ }).uncheck();
    await page.getByRole('tab', { name: 'Overlap' }).click();
    await expect(page.getByRole('button', { name: '004 × 005: 11 shared files' })).toBeVisible();
    await expect(page.getByRole('region', { name: 'Hotspots' }).getByRole('button').first()).toHaveAttribute(
      'aria-label',
      'src/Relego.Cli/Program.cs · 6 features',
    );

    await page.getByRole('button', { name: '004 × 005: 11 shared files' }).click();
    await page
      .getByRole('region', { name: 'Shared by 004 and 005' })
      .getByRole('button', { name: 'src/Relego.Server/Endpoints/SettingsEndpoints.cs', exact: true })
      .click();
    await expect(page.getByRole('tab', { name: 'Dashboard' })).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('region', { name: 'Selection' })).toContainText('SettingsEndpoints.cs');
  });
});
