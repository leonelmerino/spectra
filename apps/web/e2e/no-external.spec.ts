import { expect, test } from '@playwright/test';
import { interceptGitHub } from './github.ts';

const REPO_HOSTS = new Set(['api.github.com', 'raw.githubusercontent.com']);

test.describe('Constitution 1.1.0: the analysis runs in the browser', () => {
  test('opening relego and visiting every view sends requests to the app and GitHub only', async ({ page }) => {
    const hosts = new Set<string>();
    page.on('request', (r) => hosts.add(new URL(r.url()).host));
    await interceptGitHub(page, [{ owner: 'krusty93', repo: 'relego', fixture: 'relego' }]);
    await page.goto('./');
    const app = new URL(page.url()).host;
    await page.getByLabel('GitHub repository URL').fill('https://github.com/krusty93/relego');
    await page.getByRole('button', { name: 'Open' }).click();
    for (const tab of ['Matrix', 'Overlap', 'Evolution', 'Dashboard']) await page.getByRole('tab', { name: tab }).click();
    await page.getByRole('region', { name: 'Specification' }).getByRole('button', { name: '004 REST API & Storage Layer', exact: true }).click();
    await page.getByRole('region', { name: 'Specification' }).getByRole('button', { name: /^004\/US1 / }).click();
    await expect(page.getByRole('region', { name: 'Selection' })).toContainText('004/US1');

    expect(hosts.has('api.github.com')).toBe(true);
    expect([...hosts].filter((h) => h !== app && !REPO_HOSTS.has(h))).toEqual([]);
    expect(await page.getByText(/AI links|Anthropic|Claude/).count()).toBe(0);
  });
});
