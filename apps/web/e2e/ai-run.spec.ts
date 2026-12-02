import { expect, test, type Page } from '@playwright/test';
import { interceptGitHub } from './github.ts';

/** Answers api.anthropic.com like the Messages API, with a synthetic verdict per request: E1 → F1. */
async function interceptAnthropic(page: Page, calls: string[]) {
  await page.route('https://api.anthropic.com/**', async (route) => {
    const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'POST, OPTIONS' };
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    const body = route.request().postDataJSON() as { model: string; messages: { content: string }[] };
    calls.push(body.messages[0]!.content);
    const verdict = { links: [{ element: 'E1', file: 'F1', confidence: 0.8, line: 1, reason: 'Synthetic test verdict.' }], discarded: [] };
    return route.fulfill({
      status: 200,
      headers: { ...cors, 'content-type': 'application/json' },
      body: JSON.stringify({
        id: `msg_${calls.length}`, type: 'message', role: 'assistant', model: body.model, stop_reason: 'end_turn', stop_sequence: null,
        content: [{ type: 'text', text: JSON.stringify(verdict) }],
        usage: { input_tokens: 4000, output_tokens: 500 },
      }),
    });
  });
}

test.describe('002 US1: run the AI analysis', () => {
  test('product-api 002: estimate first, then run with progress and a summary', async ({ page }) => {
    const calls: string[] = [];
    await interceptGitHub(page, [{ owner: 'mfsimonbrz', repo: 'spec-kit-example', fixture: 'product-api' }]);
    await interceptAnthropic(page, calls);
    await page.goto('./');
    await page.getByLabel('GitHub repository URL').fill('https://github.com/mfsimonbrz/spec-kit-example');
    await page.getByRole('button', { name: 'Open' }).click();
    await page.getByLabel('Feature', { exact: true }).selectOption('002');

    await page.getByText('AI links (Claude)').click();
    const panel = page.getByRole('region', { name: 'AI links' });
    const estimate = panel.getByText(/^\d+ requests? · ~[\d,]+ input tokens/);
    await expect(estimate).toBeVisible();
    expect(calls).toHaveLength(0);
    const count = Number((await estimate.textContent())!.split(' ')[0]);

    await panel.getByLabel('Anthropic API key').fill('sk-test');
    await panel.getByRole('button', { name: 'Run analysis' }).click();
    await expect(panel.getByText(new RegExp(`^Done: ${count} of ${count} requests`))).toBeVisible();
    expect(calls).toHaveLength(count);
    expect(calls.every((c) => c.includes('E1 ['))).toBe(true);
    await expect(panel.getByText(/\d+ links proposed/)).toBeVisible();
  });
});
