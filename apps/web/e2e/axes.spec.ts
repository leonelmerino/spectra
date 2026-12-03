import { expect, test } from '@playwright/test';
import { interceptGitHub } from './github.ts';

test.describe('014: collapsible specification and task axes', () => {
  test('relego: collapsed by default with one edge per feature; 004 and its US1 open on demand; a task from Progress is revealed', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await interceptGitHub(page, [{ owner: 'krusty93', repo: 'relego', fixture: 'relego' }]);
    await page.goto('./');
    await page.getByLabel('GitHub repository URL').fill('https://github.com/krusty93/relego');
    await page.getByRole('button', { name: 'Open' }).click();

    const tasks = page.getByRole('region', { name: 'Tasks', exact: true });
    const storyEdges = page.locator('svg.connectors path.edge.story');
    // SC-001: at most one edge per feature between Specification and Tasks (12 features, one without tasks).
    await expect(tasks.locator('button[aria-expanded="false"][data-node-id^="tasks:"]')).toHaveCount(12);
    await expect(tasks.getByRole('button', { name: /^001 .* · no tasks$/ })).toBeVisible();
    await expect(storyEdges).toHaveCount(11);
    await expect(tasks.getByRole('button', { name: '004 REST API & Storage Layer · 39 tasks · 39 done' })).toBeVisible();

    // Opening 004 in the Specification column opens it in Tasks too, as story groups.
    await page.getByRole('region', { name: 'Specification' }).getByRole('button', { name: '004 REST API & Storage Layer', exact: true }).click();
    const us1 = tasks.getByRole('button', { name: /^US1 Bulk Import Highlights · \d+ tasks · \d+ done$/ });
    await expect(us1).toHaveAttribute('aria-expanded', 'false');
    await expect(page.locator('svg.connectors path[data-from="004/US1"][data-to="group:004/US1"]')).toHaveCount(1);
    await us1.click();
    await expect(tasks.getByRole('button', { name: /^004\/T007 / })).toBeVisible();
    await expect(page.locator('svg.connectors path[data-from="004/US1"]')).toHaveCount(6);

    await page.getByRole('button', { name: 'Collapse all' }).click();
    await expect(storyEdges).toHaveCount(11);

    // SC-002: a task opened from Progress is visible and selected on the axes.
    await page.getByRole('tab', { name: 'Progress' }).click();
    const f005 = page.getByRole('region', { name: /^Feature 005 / });
    await f005.getByRole('button', { name: / · stopped here$/ }).click();
    const open = f005.getByRole('list').getByRole('button').first();
    const label = (await open.getAttribute('aria-label'))!.split(' ')[0]!;
    await open.click();
    await expect(page.getByRole('region', { name: `Task 005/${label}` })).toBeVisible();
    await expect(tasks.getByRole('button', { name: new RegExp(`^005/${label} `) })).toBeVisible();
  });
});
