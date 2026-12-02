import { APIConnectionError, APIError, APIUserAbortError, AuthenticationError, RateLimitError } from '@anthropic-ai/sdk';
import type { AiRequest } from '@spectra/core';
import { describe, expect, it, vi } from 'vitest';
import { runAiRequest, type AiClient } from './client.ts';

const req = {
  featureId: '002', storyId: '002/US1', model: 'claude-opus-5-5', system: 'SYSTEM', user: 'USER', hash: 'h1',
  elements: [{ shortId: 'E1', nodeId: '002/US1', kind: 'story', label: 'US1', text: 'Login', loc: { path: 's', line: 1 } }],
  candidates: [], nameLinks: [], estimate: { inputTokens: 10, outputTokens: 10, cost: 0.001 },
} as AiRequest;

const output = { links: [{ element: 'E1', file: 'F1', confidence: 0.9, line: 36, reason: 'Registers the login route.' }], discarded: [] };
const stub = (impl: (params: unknown, opts?: { signal?: AbortSignal }) => Promise<unknown>) => {
  const parse = vi.fn(impl);
  return { client: { beta: { messages: { parse } } } as unknown as AiClient, parse };
};
const ok = { stop_reason: 'end_turn', parsed_output: output, usage: { input_tokens: 1000, output_tokens: 200 } };

describe('runAiRequest', () => {
  it('sends the rendered prompt with structured output, explicit effort and server-side fallbacks', async () => {
    const { client, parse } = stub(async () => ok);
    const r = await runAiRequest(client, req);
    const [params] = parse.mock.calls[0]!;
    expect(params).toMatchObject({
      model: 'claude-opus-5-5', max_tokens: 16000, system: 'SYSTEM', messages: [{ role: 'user', content: 'USER' }],
      output_config: { effort: 'medium', format: expect.objectContaining({ type: 'json_schema' }) },
      betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default',
    });
    expect(r).toMatchObject({ hash: 'h1', model: 'claude-opus-5-5', status: 'ok', output, usage: { inputTokens: 1000, outputTokens: 200 } });
    expect(r.cost).toBeCloseTo((1000 * 4 + 200 * 20) / 1e6, 8);
  });

  it('reports refusals, truncation and unparseable output without throwing', async () => {
    expect((await runAiRequest(stub(async () => ({ ...ok, stop_reason: 'refusal' })).client, req)).status).toBe('refused');
    expect((await runAiRequest(stub(async () => ({ ...ok, stop_reason: 'max_tokens' })).client, req)).status).toBe('truncated');
    expect((await runAiRequest(stub(async () => ({ ...ok, parsed_output: null })).client, req))).toMatchObject({ status: 'error', error: { kind: 'invalid-output' } });
  });

  it.each([
    [new AuthenticationError(401, {}, 'invalid x-api-key', new Headers()), 'auth'],
    [new RateLimitError(429, {}, 'rate limited', new Headers()), 'rate-limit'],
    [new APIConnectionError({ message: 'offline' }), 'network'],
    [new APIError(500, {}, 'boom', new Headers()), 'api'],
  ])('maps %s to an error of kind %s', async (err, kind) => {
    const r = await runAiRequest(stub(async () => { throw err; }).client, req);
    expect(r).toMatchObject({ status: 'error', error: { kind } });
  });

  it('reports a cancelled request', async () => {
    const r = await runAiRequest(stub(async () => { throw new APIUserAbortError(); }).client, req);
    expect(r.status).toBe('cancelled');
  });
});
