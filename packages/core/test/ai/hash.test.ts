import { describe, expect, it } from 'vitest';
import { hashInput } from '../../src/ai/hash.ts';

describe('hashInput', () => {
  it('is a stable SHA-256 hex of model, system and user text', async () => {
    const a = await hashInput('claude-opus-5-5', 'sys', 'user');
    expect(a).toMatch(/^[0-9a-f]{64}$/);
    expect(await hashInput('claude-opus-5-5', 'sys', 'user')).toBe(a);
  });

  it('changes with the model or any byte of the input', async () => {
    const a = await hashInput('claude-opus-5-5', 'sys', 'user');
    expect(await hashInput('claude-sonnet-5-5', 'sys', 'user')).not.toBe(a);
    expect(await hashInput('claude-opus-5-5', 'sys', 'user ')).not.toBe(a);
    expect(await hashInput('claude-opus-5-5', 'sysuser', '')).not.toBe(a);
  });
});
