import { expect, test, type Page } from '@playwright/test';
import { interceptGitHub } from './github.ts';

async function openRelego(page: Page) {
  await interceptGitHub(page, [{ owner: 'krusty93', repo: 'relego', fixture: 'relego' }]);
  await page.goto('./');
  await page.getByLabel('GitHub repository URL').fill('https://github.com/krusty93/relego');
  await page.getByRole('button', { name: 'Open' }).click();
}

const code = (page: Page) => page.getByRole('region', { name: 'Code' });
const deps = (page: Page) => page.getByRole('region', { name: 'Dependencies' });
const title = { position: { x: 8, y: 6 } };

test.describe('US6: dependency graph', () => {
  test('follows the treemap focus, lays out by levels and opens folders on double click', async ({ page }) => {
    await openRelego(page);
    // The root holds only src/, so zoom starts inside it.
    await expect(code(page).getByRole('navigation', { name: 'Code path' })).toContainText('src');
    await code(page).getByRole('button', { name: /^src\/Relego\.Server\/ — / }).click(title);

    const endpoints = deps(page).getByRole('button', { name: /^src\/Relego\.Server\/Endpoints\/ · level \d+/ });
    const data = deps(page).getByRole('button', { name: /^src\/Relego\.Server\/Data\/ · level \d+/ });
    await expect(endpoints).toBeVisible();
    expect(Number(await endpoints.getAttribute('data-level'))).toBeGreaterThan(Number(await data.getAttribute('data-level')));
    await expect(deps(page).locator('path.edge[data-from="dir:src/Relego.Server/Endpoints"][data-to="dir:src/Relego.Server/Data"]')).toHaveCount(1);

    await endpoints.hover();
    await expect(deps(page).locator('path.edge.hot').first()).toBeAttached();

    await endpoints.dblclick();
    await expect(code(page).getByRole('navigation', { name: 'Code path' })).toContainText('Endpoints');
    await expect(deps(page).getByRole('button', { name: /^src\/Relego\.Server\/Endpoints\/SyncEndpoints\.cs · / })).toBeVisible();
    await expect(deps(page).getByRole('button', { name: /^outside src\/Relego\.Server\/Data\// })).toBeVisible();

    await deps(page).getByRole('button', { name: /^src\/Relego\.Server\/Endpoints\/SyncEndpoints\.cs · / }).click();
    await expect(page.getByRole('region', { name: 'Selection' })).toContainText('SyncEndpoints.cs');
  });

  test('SC-008: reaches a file six levels deep in four interactions', async ({ page }) => {
    await openRelego(page);
    await code(page).getByRole('button', { name: /^src\/Relego\.Cli\/ — / }).click(title);
    await code(page).getByRole('button', { name: /^src\/Relego\.Cli\/Commands\/ — / }).click(title);
    await code(page).getByRole('button', { name: /^src\/Relego\.Cli\/Commands\/Config\/ — / }).click(title);
    await code(page).getByRole('button', { name: /^src\/Relego\.Cli\/Commands\/Config\/Email\/ConfigEmailKindleCommand\.cs — / }).click();
    await expect(page.getByRole('region', { name: 'Selection' })).toContainText('ConfigEmailKindleCommand.cs');
  });
});
