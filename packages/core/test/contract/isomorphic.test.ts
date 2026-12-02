import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const SRC = fileURLToPath(new URL('../../src/', import.meta.url));

function sources(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? sources(join(dir, e.name)) : e.name.endsWith('.ts') ? [join(dir, e.name)] : [],
  );
}

describe('core is isomorphic (Constitution III)', () => {
  it('does not import UI, DOM or Node-only modules', () => {
    const offenders = sources(SRC).filter((f) =>
      /from\s+['"](svelte|node:[^'"]+|fs|path)['"]|\b(document|window)\./.test(readFileSync(f, 'utf8')),
    );
    expect(offenders).toEqual([]);
  });

  it('loads its public entry in plain Node', async () => {
    const core = await import('../../src/index.ts');
    expect(typeof core).toBe('object');
  });
});
