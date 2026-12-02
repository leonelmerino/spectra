import { expect, test } from '@playwright/test';
import { interceptGitHub } from './github.ts';

test.describe('013: task progress', () => {
  test('relego: 004 done, 005 stopped, 012 not started; an unchecked task opens in the dashboard', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await interceptGitHub(page, [{ owner: 'krusty93', repo: 'relego', fixture: 'relego' }]);
    await page.goto('./');
    await page.getByLabel('GitHub repository URL').fill('https://github.com/krusty93/relego');
    await page.getByRole('button', { name: 'Open' }).click();
    await page.getByRole('tab', { name: 'Progress' }).click();

    const panel = page.getByRole('region', { name: 'Progress', exact: true });
    await expect(panel.getByRole('region', { name: 'Feature 004 REST API & Storage Layer' })).toContainText('39 of 39 tasks done');
    await expect(panel.getByRole('region', { name: /^Feature 012 / })).toContainText('not started');
    const f005 = panel.getByRole('region', { name: /^Feature 005 / });
    await expect(f005).toContainText('in progress');
    const stopped = f005.getByRole('button', { name: / · stopped here$/ });
    await expect(stopped).toHaveCount(1);
    await stopped.click();
    const open = f005.getByRole('list').getByRole('button').first();
    await expect(open).not.toHaveAccessibleName(/\(done\)/);
    const label = (await open.getAttribute('aria-label'))!.split(' ')[0]!;
    await open.click();
    await expect(page.getByRole('tab', { name: 'Dashboard' })).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('region', { name: `Task 005/${label}` })).toBeVisible();
  });
});
