import { expect, test } from '@playwright/test';
import { interceptGitHub } from './github.ts';

test.describe('016: backlog projects from GitHub issues', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await interceptGitHub(page, [{ owner: 'aau', repo: 'patrol', fixture: 'patrol-backlog' }]);
    await page.goto('./');
    await page.getByLabel('GitHub repository URL').fill('https://github.com/aau/patrol');
    await page.getByRole('button', { name: 'Open' }).click();
  });

  test('epics, items and checks worded for a backlog', async ({ page }) => {
    await expect(page.getByText('Backlog items in GitHub issues: met · 4 epics from 5 backlog items in GitHub issues')).toBeVisible();
    await expect(page.getByText('Architecture decision records: met · 3 ADRs, related to 3 of 4 epics')).toBeVisible();
    const epic = page.getByLabel('Epic', { exact: true });
    await expect(epic.locator('option')).toContainText(['006 Coverage analytics and forecasting']);
  });

  test('ADRs form the decisions axis; unratified and superseded ones stand out', async ({ page }) => {
    const axis = page.getByRole('region', { name: 'Decisions (ADRs)' });
    await expect(axis.getByRole('button', { name: /^ADR 0001\. Evidence rule · cited by 1 epic$/ })).toBeVisible();
    await expect(page.locator('svg.connectors path.edge.exception')).toHaveCount(2);
    await expect(page.locator('svg.connectors path.edge.pass')).toHaveCount(1);
  });

  test('an item opens its issue in the source viewer, at its user story', async ({ page }) => {
    await page.getByLabel('Epic', { exact: true }).selectOption('001');
    await page.getByRole('region', { name: 'Specification' }).getByRole('button', { name: /^001\/MET-B-002 / }).click();
    await page.getByRole('region', { name: 'Selection' }).getByRole('button', { name: /^Open issues\/2\.md at line \d+$/ }).first().click();
    const viewer = page.getByRole('dialog', { name: 'Source issues/2.md' });
    await expect(viewer.locator('[aria-current="true"]')).toContainText('As a backend developer, I want a positioning interface contract');
  });
});
