import { expect, test } from '@playwright/test';
import { interceptGitHub } from './github.ts';

test.describe('US7: constitution axis', () => {
  test('relego: principles with weights, status edges to features, selection and stale references', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await interceptGitHub(page, [{ owner: 'krusty93', repo: 'relego', fixture: 'relego' }]);
    await page.goto('./');
    await page.getByLabel('GitHub repository URL').fill('https://github.com/krusty93/relego');
    await page.getByRole('button', { name: 'Open' }).click();

    const axis = page.getByRole('region', { name: 'Constitution' });
    const principle = axis.getByRole('button', { name: 'I. Client/Server Separation · cited by 11 features' });
    await expect(principle).toBeVisible();
    await expect(page.locator('path.edge[data-from="principle:client-server-separation"][data-to="004"]')).toHaveClass(/pass/);

    await principle.click();
    const spec = page.getByRole('region', { name: 'Specification' });
    await expect(spec.getByRole('button', { name: /^004 REST API/ })).toHaveClass(/hl/);
    await expect(spec.getByRole('button', { name: /^001 Spec: Relego/ })).toHaveClass(/dim/);

    await expect(axis.getByText(/^Stale references \(\d+\)$/)).toBeVisible();
    await expect(axis.getByRole('button', { name: '004 · II. CLI-First, No GUI' })).toBeVisible();
  });
});
