import { describe, expect, it } from 'vitest';
import { analyze } from '../../src/analyze.ts';
import { verificationView } from '../../src/view/verification.ts';
import { indexTrace } from '../../src/view/trace-index.ts';
import { benchmarkA } from '../helpers/benchmark.ts';
import { fixtureSource } from '../helpers/fs-source.ts';
import { ALL, link, node, twoFeatures } from './fixture-graph.ts';

/** twoFeatures plus two test files and FR-003: FR-002 reaches a test, FR-003 only a test, main.test.ts nothing. */
function withTests() {
  const g = twoFeatures();
  g.nodes.push(
    node('file:src/api/search.test.ts', 'file', { folder: 'src/api', lines: 20 }),
    node('file:src/main.test.ts', 'file', { folder: 'src', lines: 5 }),
    node('001/FR-003', 'requirement', { nonFunctional: false }, 'FR-003'),
  );
  g.links.push(
    link('traces', '001/FR-002', 'file:src/api/search.test.ts', 'inferred', 0.6),
    link('traces', '001/FR-003', 'file:src/api/search.test.ts', 'inferred', 0.5),
  );
  return g;
}

describe('verificationView', () => {
  it('gives each story, requirement and criterion a state from the code and tests it reaches, grouped by story', () => {
    const v = verificationView(indexTrace(withTests(), { feature: null, provenance: ALL }));
    expect(v.features.map((f) => f.id)).toEqual(['001', '002']);
    const [us1, us2, unassigned] = v.features[0]!.groups;
    expect(us1!.story).toMatchObject({ id: '001/US1', kind: 'story', label: 'US1', text: 'Search', state: 'code-only' });
    expect(us1!.items.map((r) => [r.label, r.state])).toEqual([['FR-001', 'code-only']]);
    expect(us1!.items[0]!.code).toEqual([{ file: 'file:src/api/search.ts', provenance: 'inferred', confidence: 0.9 }]);
    expect(us2!.story!.label).toBe('US2');
    expect(us2!.items).toEqual([]);
    expect(unassigned!.story).toBeNull();
    expect(unassigned!.items.map((r) => [r.label, r.state])).toEqual([['FR-002', 'verified'], ['SC-001', 'none'], ['FR-003', 'tests-only']]);
    const fr2 = unassigned!.items[0]!;
    expect(fr2.tests).toEqual([{ file: 'file:src/api/search.test.ts', provenance: 'inferred', confidence: 0.6 }]);
    expect(fr2.code.map((r) => r.file)).toEqual(['file:src/api/add.ts']);
    expect(v.totals).toEqual({ verified: 1, codeOnly: 1, testsOnly: 1, none: 1 });
    expect(v.testFiles).toBe(2);
    expect(v.orphanTests).toEqual(['file:src/main.test.ts']);
  });

  it('follows the feature and provenance filters', () => {
    const v = verificationView(indexTrace(withTests(), { feature: '001', provenance: new Set(['explicit'] as const) }));
    expect(v.features.map((f) => f.id)).toEqual(['001']);
    expect(v.totals).toEqual({ verified: 0, codeOnly: 0, testsOnly: 0, none: 4 });
    expect(v.features[0]!.groups[0]!.story!.state).toBe('code-only'); // US1 reaches search.ts through T001
    expect(v.orphanTests).toEqual(['file:src/api/search.test.ts', 'file:src/main.test.ts']);
  });
});

describe('SC-002 on product-api', () => {
  it('shows exactly the requirement → test pairs of benchmark A', async () => {
    const g = await analyze(fixtureSource('product-api'));
    const v = verificationView(indexTrace(g, { feature: null, provenance: ALL }));
    const shown = new Set<string>();
    for (const f of v.features) for (const gr of f.groups) for (const r of gr.items) {
      if (r.label.startsWith('FR-')) for (const t of r.tests) shown.add(`${r.label} ${t.file.slice(5)}`);
    }
    const m = benchmarkA(g);
    expect(shown.size).toBe(m.predicted);
    const fr010 = v.features.find((f) => f.id === '002')!.groups.flatMap((gr) => gr.items).find((r) => r.label === 'FR-010')!;
    expect(fr010.state).toBe('verified');
    expect(fr010.tests.map((t) => t.file)).toContain('file:tests/integration/auth_integration_test.go');
    const f2 = v.features.find((f) => f.id === '002')!;
    const states = f2.groups.flatMap((gr) => gr.items).filter((r) => r.kind === 'requirement');
    expect(states).toHaveLength(20);
    expect(states.find((r) => r.label === 'FR-020')!.state).toBe('code-only');
  });
});
