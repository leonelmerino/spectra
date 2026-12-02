import type { Page } from '@playwright/test';
import { fakeGitHubFetch, type FakeRepo } from '../../../packages/core/test/helpers/fake-github.ts';
import { fixtureRoot, type FixtureName } from '../../../packages/core/test/helpers/fs-source.ts';

/** Serves GitHub API and raw requests from fixture folders, so E2E tests never touch the network. */
export async function interceptGitHub(page: Page, fixtures: { owner: string; repo: string; fixture: FixtureName }[]) {
  const repos: FakeRepo[] = fixtures.map((f) => ({ owner: f.owner, repo: f.repo, root: fixtureRoot(f.fixture) }));
  const fake = fakeGitHubFetch(repos);
  const handler = async (route: import('@playwright/test').Route) => {
    const res = await fake(route.request().url());
    await route.fulfill({
      status: res.status,
      headers: { ...Object.fromEntries(res.headers), 'access-control-allow-origin': '*' },
      body: Buffer.from(await res.arrayBuffer()),
    });
  };
  await page.route('https://api.github.com/**', handler);
  await page.route('https://raw.githubusercontent.com/**', handler);
}
