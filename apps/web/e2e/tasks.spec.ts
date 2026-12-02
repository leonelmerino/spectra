import { expect, test } from '@playwright/test';
import { interceptGitHub } from './github.ts';

test.describe('US5: tasks as rows linked to stories', () => {
  test('selecting a task opens its card, lights up its code and its story edge', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await interceptGitHub(page, [{ owner: 'krusty93', repo: 'relego', fixture: 'relego' }]);
    await page.goto('./');
    await page.getByLabel('GitHub repository URL').fill('https://github.com/krusty93/relego');
    await page.getByRole('button', { name: 'Open' }).click();
    await page.getByLabel('Feature', { exact: true }).selectOption('004');

    const tasks = page.getByRole('region', { name: 'Tasks' });
    await expect(tasks.getByText('US1 Bulk Import Highlights')).toBeVisible();
    await expect(page.locator('path.edge[data-from="004/US1"][data-to="004/T009"]')).toHaveCount(1);

    await tasks.getByRole('button', { name: /^004\/T009 Implement `SyncRepository`/ }).click();
    const card = tasks.getByRole('region', { name: 'Task 004/T009' });
    await expect(card).toContainText('done');
    await expect(card).toContainText('SyncRepository.cs');
    await expect(page.locator('path.edge[data-from="004/US1"][data-to="004/T009"]')).toHaveClass(/hl/);
    await expect(page.getByRole('region', { name: 'Code' }).getByRole('button', { name: /^src\/Relego\.Server\/ — / })).toHaveClass(/hl/);
  });
});
