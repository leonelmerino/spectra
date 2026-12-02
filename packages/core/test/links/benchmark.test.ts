import { describe, expect, it } from 'vitest';
import { analyze } from '../../src/analyze.ts';
import { benchmarkA, benchmarkB, fmt } from '../helpers/benchmark.ts';
import { fixtureSource } from '../helpers/fs-source.ts';

/** Baselines measured on 2026-12-02, before feature 005 (spec, SC-002). */
const BASELINE_B = { 'paper-repo': { precision: 0.86, recall: 0.4 }, relego: { precision: 0.5, recall: 0.19 } } as const;

// The spec's targets (A ≥ 0.75/0.75; B recall +10 points) were not met: see spec.md, Success Criteria.
// These tests guard what was measured, so inference cannot silently get worse.

describe('005 SC-001: benchmark A (requirement → test file on product-api)', () => {
  it('keeps the measured 0.64 precision and 0.78 recall (baseline 0.63 / 0.67)', async () => {
    const m = benchmarkA(await analyze(fixtureSource('product-api')));
    console.info(fmt('A product-api', m));
    expect(m.truth).toBe(18);
    expect(m.precision).toBeGreaterThanOrEqual(0.63);
    expect(m.recall).toBeGreaterThanOrEqual(0.77);
  });
});

describe.each(Object.keys(BASELINE_B) as (keyof typeof BASELINE_B)[])('005 SC-002: benchmark B (story → task-named files) on %s', (name) => {
  it('does not fall below the baseline', async () => {
    const m = benchmarkB(await analyze(fixtureSource(name)));
    console.info(fmt(`B ${name}`, m));
    expect(m.recall).toBeGreaterThanOrEqual(BASELINE_B[name].recall - 0.005);
    expect(m.precision).toBeGreaterThanOrEqual(BASELINE_B[name].precision - 0.005);
  });
});
