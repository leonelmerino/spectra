import type { Page } from '@playwright/test';

export interface Verdict {
  links: { element: string; file: string; confidence: number; line: number; reason: string }[];
  discarded: { element: string; file: string; reason: string }[];
}

/** By default: E1 → F1. */
const synthetic = (): Verdict => ({ links: [{ element: 'E1', file: 'F1', confidence: 0.8, line: 1, reason: 'Synthetic test verdict.' }], discarded: [] });

/** Answers api.anthropic.com like the Messages API, with a verdict computed from each request's user message. */
export async function interceptAnthropic(page: Page, calls: string[], verdict: (user: string) => Verdict = synthetic) {
  await page.route('https://api.anthropic.com/**', async (route) => {
    const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'POST, OPTIONS' };
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    const body = route.request().postDataJSON() as { model: string; messages: { content: string }[] };
    const user = body.messages[0]!.content;
    calls.push(user);
    return route.fulfill({
      status: 200,
      headers: { ...cors, 'content-type': 'application/json' },
      body: JSON.stringify({
        id: `msg_${calls.length}`, type: 'message', role: 'assistant', model: body.model, stop_reason: 'end_turn', stop_sequence: null,
        content: [{ type: 'text', text: JSON.stringify(verdict(user)) }],
        usage: { input_tokens: 4000, output_tokens: 500 },
      }),
    });
  });
}
