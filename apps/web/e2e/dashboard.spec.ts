import { expect, test, type Page } from '@playwright/test';
import { interceptGitHub } from './github.ts';

async function openRelego(page: Page) {
  await interceptGitHub(page, [{ owner: 'krusty93', repo: 'relego', fixture: 'relego' }]);
  await page.goto('./');
  await page.getByLabel('GitHub repository URL').fill('https://github.com/krusty93/relego');
  await page.getByRole('button', { name: 'Open' }).click();
}

const spec = (page: Page) => page.getByRole('region', { name: 'Specification' });
const code = (page: Page) => page.getByRole('region', { name: 'Code' });
const tasks = (page: Page) => page.getByRole('region', { name: 'Tasks' });

test.describe('US5: traceability dashboard', () => {
  test('selecting a story highlights its code and tasks; selecting a file highlights its story', async ({ page }) => {
    await openRelego(page);
    await expect(spec(page).getByRole('button', { name: /^004 REST API/ })).toBeVisible();
    await expect(code(page).getByRole('button', { name: /^src\/ — \d+ lines, explicit$/ })).toBeVisible();

    // With all features, features start collapsed (014): open 004 first.
    await spec(page).getByRole('button', { name: '004 REST API & Storage Layer', exact: true }).click();
    await spec(page).getByRole('button', { name: /^004\/US1 / }).click();
    await expect(tasks(page).getByRole('button', { name: /^004\/T00\d .*/ }).first()).toBeVisible();
    await expect(tasks(page).locator('button.hl').first()).toBeVisible();

    await code(page).getByRole('button', { name: /^src\/ — / }).click({ position: { x: 8, y: 6 } });
    await expect(code(page).getByRole('button', { name: /^src\/Relego\.Server\/ — / })).toHaveClass(/hl/);
    await expect(code(page).getByRole('button', { name: /^src\/landing\/ — / })).toHaveClass(/dim/);

    // A folder's children cover its box except the title strip, so click the title.
    await code(page).getByRole('button', { name: /^src\/Relego\.Server\/ — / }).click({ position: { x: 8, y: 6 } });
    await code(page).getByRole('button', { name: /^src\/Relego\.Server\/Data\/ — / }).click({ position: { x: 8, y: 6 } });
    await code(page).getByRole('button', { name: /^src\/Relego\.Server\/Data\/SyncRepository\.cs — / }).click();
    await expect(spec(page).getByRole('button', { name: /^004\/US1 / })).toHaveClass(/hl/);
    await expect(page.getByRole('region', { name: 'Selection' })).toContainText('SyncRepository.cs');

    await code(page).getByRole('navigation', { name: 'Code path' }).getByRole('button', { name: 'Repository root' }).click();
    await expect(code(page).getByRole('button', { name: /^src\/ — / })).toBeVisible();
  });

  test('the feature filter restricts every view, and the matrix is a secondary tab', async ({ page }) => {
    await openRelego(page);
    await page.getByLabel('Feature', { exact: true }).selectOption('004');
    await expect(spec(page).getByRole('button', { name: /^0\d\d / })).toHaveCount(1);
    await expect(tasks(page).getByRole('button', { name: /^009\// })).toHaveCount(0);

    await page.getByRole('tab', { name: 'Matrix' }).click();
    await expect(page.getByRole('table', { name: 'Traceability matrix' })).toBeVisible();
    await page.getByRole('tab', { name: 'Dashboard' }).click();
    await expect(code(page)).toBeVisible();
  });
});
