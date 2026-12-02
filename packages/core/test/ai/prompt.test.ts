import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { estimateRequest, MODELS, priceOf } from '../../src/ai/pricing.ts';
import { AI_OUTPUT_SCHEMA, renderUser, SYSTEM_PROMPT } from '../../src/ai/prompt.ts';
import { REPO_ROOT } from '../helpers/fs-source.ts';

/** Drops documentation-only keywords so the contract and the code can be compared structurally. */
function strip(x: unknown): unknown {
  if (Array.isArray(x)) return x.map(strip);
  if (x && typeof x === 'object') {
    return Object.fromEntries(
      Object.entries(x as Record<string, unknown>).filter(([k]) => !['$schema', 'title', 'description'].includes(k)).map(([k, v]) => [k, strip(v)]),
    );
  }
  return x;
}

describe('prompt', () => {
  it('asks for exactly the contract output schema', () => {
    const contract = JSON.parse(readFileSync(join(REPO_ROOT, 'specs/002-ai-inferred-links/contracts/ai-output.schema.json'), 'utf8'));
    expect(strip(AI_OUTPUT_SCHEMA)).toEqual(strip(contract));
  });

  it('tells the model to use only the given ids, cite a line and explain in one sentence', () => {
    expect(SYSTEM_PROMPT).toMatch(/only the ids/i);
    expect(SYSTEM_PROMPT).toMatch(/line/i);
    expect(SYSTEM_PROMPT).toMatch(/one sentence/i);
  });

  it('renders elements, line-numbered candidates and the name links to review', () => {
    const user = renderUser({
      feature: { id: '002', title: 'JWT Authentication' },
      story: { label: 'US1', title: 'Login' },
      elements: [
        { shortId: 'E1', kind: 'story', label: 'US1', text: 'Login with username and password' },
        { shortId: 'E2', kind: 'requirement', label: 'FR-010', text: 'The API MUST provide POST /auth/login.' },
      ],
      candidates: [{ shortId: 'F1', path: 'internal/server/router.go', fromTasks: false, lines: 60, excerpt: [{ line: 36, text: '\tr.Post("/auth/login", authHandler.Login)' }] }],
      nameLinks: [{ element: 'E2', file: 'F1' }],
    });
    expect(user).toContain('E2 [requirement FR-010] The API MUST provide POST /auth/login.');
    expect(user).toContain('F1 internal/server/router.go');
    expect(user).toContain('36| \tr.Post("/auth/login", authHandler.Login)');
    expect(user).toContain('E2 -> F1');
  });
});

describe('pricing', () => {
  it('offers Claude Opus 5.5 by default, with Sonnet 5.5 and Haiku 5.5', () => {
    expect(MODELS.map((m) => m.id)).toEqual(['claude-opus-5-5', 'claude-sonnet-5-5', 'claude-haiku-5-5']);
    expect(priceOf('claude-opus-5-5')).toEqual({ input: 4, output: 20 });
  });

  it('estimates tokens from the rendered text and the number of elements, and prices them per model', () => {
    const e = estimateRequest('claude-opus-5-5', 'x'.repeat(700), 'y'.repeat(6300), 3);
    expect(e.inputTokens).toBe(2000);
    expect(e.outputTokens).toBe(600 + 3 * 220);
    expect(e.cost).toBeCloseTo((2000 * 4 + 1260 * 20) / 1e6, 8);
    expect(estimateRequest('claude-haiku-5-5', 'x'.repeat(700), 'y'.repeat(6300), 3).cost).toBeLessThan(e.cost);
  });
});
