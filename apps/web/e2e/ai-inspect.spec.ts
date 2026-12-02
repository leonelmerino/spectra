import { expect, test } from '@playwright/test';
import { interceptAnthropic, type Verdict } from './anthropic.ts';
import { interceptGitHub } from './github.ts';

/** Claude confirms FR-010 → router.go and discards every other name link of the request. */
function verdict(user: string): Verdict {
  const element = user.match(/^(E\d+) \[requirement FR-010\]/m)?.[1];
  const router = user.match(/^(F\d+) internal\/server\/router\.go /m)?.[1];
  const named = [...user.matchAll(/^(E\d+) -> (F\d+)$/gm)].map((m) => ({ element: m[1]!, file: m[2]! }));
  const confirmed = element && router ? [{ element, file: router }] : [];
  return {
    links: confirmed.map((l) => ({ ...l, confidence: 0.93, line: 1, reason: 'The router registers POST /auth/login.' })),
    discarded: named.filter((n) => !confirmed.some((c) => c.element === n.element && c.file === n.file)).map((n) => ({ ...n, reason: 'Synthetic discard.' })),
  };
}

test.describe('002 US2: see and inspect AI links', () => {
  test('product-api 002: FR-010 shows its AI link with the explanation and cited line; discarded links are listed and filtered', async ({ page }) => {
    const calls: string[] = [];
    await interceptGitHub(page, [{ owner: 'mfsimonbrz', repo: 'spec-kit-example', fixture: 'product-api' }]);
    await interceptAnthropic(page, calls, verdict);
    await page.goto('./');
    await page.getByLabel('GitHub repository URL').fill('https://github.com/mfsimonbrz/spec-kit-example');
    await page.getByRole('button', { name: 'Open' }).click();
    await page.getByLabel('Feature', { exact: true }).selectOption('002');

    await page.getByText('AI links (Claude)').click();
    const panel = page.getByRole('region', { name: 'AI links' });
    await panel.getByLabel('Anthropic API key').fill('sk-test');
    await panel.getByRole('button', { name: 'Run analysis' }).click();
    await expect(panel.getByText(/^Done: /)).toBeVisible();
    await expect(page.getByRole('checkbox', { name: /^Inferred by AI \(\d+\)$/ })).toBeChecked();

    // The AI link of FR-010, with its explanation, opens at the cited line.
    await page.getByRole('region', { name: 'Specification' }).getByRole('button', { name: /^002\/FR-010 / }).click();
    const detail = page.getByRole('region', { name: 'Selection' });
    await expect(detail.getByText(/^AI 0\.93$/)).toBeVisible();
    await expect(detail.getByText('The router registers POST /auth/login.')).toBeVisible();
    await detail.getByRole('button', { name: 'Open internal/server/router.go at line 1' }).click();
    await expect(page.getByRole('region', { name: 'Source internal/server/router.go' })).toBeVisible();

    // The story lists the name links Claude discarded, with the reason.
    await page.getByRole('region', { name: 'Specification' }).getByRole('button', { name: /^002\/US1 / }).click();
    const discarded = detail.getByRole('list', { name: /^Discarded by AI \(\d+\)$/ });
    await expect(discarded).toContainText('Synthetic discard.');

    // With AI off, the discarded links count again and the list is gone.
    await page.getByRole('checkbox', { name: /^Inferred by AI \(\d+\)$/ }).uncheck();
    await expect(detail.getByRole('list', { name: /^Discarded by AI/ })).toHaveCount(0);
    await page.getByRole('region', { name: 'Specification' }).getByRole('button', { name: /^002\/FR-010 / }).click();
    await expect(detail.getByText(/^inferred 0\.84$/)).toBeVisible();
    await expect(detail.getByText(/^AI 0\.93$/)).toHaveCount(0);
  });
});
