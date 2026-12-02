import { expect, test } from '@playwright/test';
import { interceptGitHub } from './github.ts';

test.describe('US5 revision: SDD hierarchy', () => {
  test('columns follow constitution → specification → tasks → code, detail below; a filtered feature shows its requirements', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await interceptGitHub(page, [{ owner: 'krusty93', repo: 'relego', fixture: 'relego' }]);
    await page.goto('./');
    await page.getByLabel('GitHub repository URL').fill('https://github.com/krusty93/relego');
    await page.getByRole('button', { name: 'Open' }).click();

    const box = async (name: string) => (await page.getByRole('region', { name, exact: true }).boundingBox())!;
    await expect(page.getByRole('region', { name: 'Code', exact: true })).toBeVisible();
    const spec = await box('Specification');
    const tasks = await box('Tasks');
    const code = await box('Code');
    const detail = await box('Selection');
    expect(spec.x).toBeLessThan(tasks.x);
    expect(tasks.x).toBeLessThan(code.x);
    expect(detail.y).toBeGreaterThan(code.y);

    await page.getByLabel('Feature', { exact: true }).selectOption('004');
    await expect(page.getByRole('region', { name: 'Specification' }).getByRole('button', { name: /^004\/FR-001 / })).toBeVisible();
  });
});
