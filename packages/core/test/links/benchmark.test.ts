import { describe, expect, it } from 'vitest';
import { analyze } from '../../src/analyze.ts';
import { benchmarkA, benchmarkB, fmt } from '../helpers/benchmark.ts';
import { fixtureSource } from '../helpers/fs-source.ts';

/** Baselines measured on 2026-12-02, before feature 005 (spec, SC-002). */
const BASELINE_B = { 'paper-repo': { precision: 0.86, recall: 0.4 }, relego: { precision: 0.5, recall: 0.19 } } as const;

describe('005 SC-001: benchmark A (requirement → test file on product-api)', () => {
  it('reaches at least 0.75 precision and 0.75 recall', async () => {
    const m = benchmarkA(await analyze(fixtureSource('product-api')));
    console.info(fmt('A product-api', m));
    expect(m.truth).toBe(18);
    expect(m.precision).toBeGreaterThanOrEqual(0.75);
    expect(m.recall).toBeGreaterThanOrEqual(0.75);
  });
});

describe.each(Object.keys(BASELINE_B) as (keyof typeof BASELINE_B)[])('005 SC-002: benchmark B (story → task-named files) on %s', (name) => {
  it('raises recall by 10 points and keeps precision within 5', async () => {
    const m = benchmarkB(await analyze(fixtureSource(name)));
    console.info(fmt(`B ${name}`, m));
    expect(m.recall).toBeGreaterThanOrEqual(BASELINE_B[name].recall + 0.1);
    expect(m.precision).toBeGreaterThanOrEqual(BASELINE_B[name].precision - 0.05);
  });
});
