import { expect, test } from '@playwright/test';
import { interceptAnthropic } from './anthropic.ts';
import { interceptGitHub } from './github.ts';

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
