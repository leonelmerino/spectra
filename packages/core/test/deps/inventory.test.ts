import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { analyze } from '../../src/analyze.ts';
import { fixtureSource, REPO_ROOT } from '../helpers/fs-source.ts';

const expected = JSON.parse(readFileSync(join(REPO_ROOT, 'packages/core/test/expected/deps.json'), 'utf8'));
const key = (from: string, to: string) => `${from} -> ${to}`;

async function imports(name: 'paper-repo' | 'product-api' | 'relego') {
  const g = await analyze(fixtureSource(name));
  return g.links.filter((l) => l.kind === 'imports').map((l) => ({ from: l.from.slice(5), to: l.to.slice(5) }));
}

describe('SC-007: dependency links against the hand-reviewed inventory', () => {
  it('paper-repo JS imports: 100% precision and recall', async () => {
    const got = (await imports('paper-repo')).map((l) => key(l.from, l.to)).sort();
    expect(got).toEqual(expected['paper-repo'].map(([a, b]: string[]) => key(a!, b!)).sort());
  });

  it('product-api Go imports: 100% precision and recall', async () => {
    const got = (await imports('product-api')).map((l) => key(l.from, l.to)).sort();
    expect(got).toEqual(expected['product-api'].map(([a, b]: string[]) => key(a!, b!)).sort());
  });

  it('relego C# sample of 20 files: at least 90% precision', async () => {
    const sample = new Set<string>(expected['relego-cs-sample'].files);
    const truth = new Set<string>(expected['relego-cs-sample'].edges.map(([a, b]: string[]) => key(a!, b!)));
    const got = new Set((await imports('relego')).filter((l) => sample.has(l.from)).map((l) => key(l.from, l.to)));
    const hits = [...got].filter((k) => truth.has(k)).length;
    const precision = got.size ? hits / got.size : 0;
    const recall = truth.size ? hits / truth.size : 0;
    console.info(`SC-007 relego C#: ${sample.size} files, ${truth.size} true edges, ${got.size} found, precision ${precision.toFixed(2)}, recall ${recall.toFixed(2)}`);
    expect(sample.size).toBe(20);
    expect(precision).toBeGreaterThanOrEqual(0.9);
  });
});
