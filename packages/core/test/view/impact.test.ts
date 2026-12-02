import { describe, expect, it } from 'vitest';
import { analyze } from '../../src/analyze.ts';
import { fileImpact } from '../../src/view/impact.ts';
import { featureOverlap } from '../../src/view/overlap.ts';
import { indexTrace } from '../../src/view/trace-index.ts';
import { FIXTURE_NAMES, fixtureSource } from '../helpers/fs-source.ts';
import { ALL, link, node, twoFeatures } from './fixture-graph.ts';

/** twoFeatures plus a principle 001 cites, and imports: add.ts → search.ts, main.ts → add.ts. */
function graph() {
  const g = twoFeatures();
  g.nodes.push(node('principle:simplicity', 'principle', {}, 'I. Simplicity'));
  g.links.push(
    { ...link('complies', 'feature:001', 'principle:simplicity'), status: 'pass' },
    link('imports', 'file:src/api/add.ts', 'file:src/api/search.ts', 'derived'),
    link('imports', 'file:src/main.ts', 'file:src/api/add.ts', 'derived'),
  );
  return g;
}

describe('fileImpact', () => {
  it('collects the spec layers that reach a file, the edges between them, and its imports', () => {
    const v = fileImpact(indexTrace(graph(), { feature: '002', provenance: ALL }), 'file:src/api/search.ts');
    expect(v.file).toEqual({ id: 'file:src/api/search.ts', path: 'src/api/search.ts', test: false });
    expect(v.principles).toEqual([{ id: 'principle:simplicity', label: 'I. Simplicity' }]);
    expect(v.features).toEqual([{ id: '001', title: 'First' }]);
    expect(v.items.map((i) => [i.id, i.kind, i.provenance, i.confidence])).toEqual([
      ['001/US1', 'story', 'explicit', undefined],
      ['001/FR-001', 'requirement', 'inferred', 0.9],
    ]);
    expect(v.tasks).toEqual([{ id: '001/T001', label: 'T001', text: 'T001 text', featureId: '001', done: true }]);
    expect(v.edges).toEqual(
      expect.arrayContaining([
        { from: 'principle:simplicity', to: 'feature:001', kind: 'complies', cls: 'pass' },
        { from: 'feature:001', to: '001/US1', kind: 'contains', cls: '' },
        { from: 'feature:001', to: '001/FR-001', kind: 'contains', cls: '' },
        { from: '001/US1', to: '001/T001', kind: 'implements', cls: 'explicit' },
        { from: '001/T001', to: 'file:src/api/search.ts', kind: 'reaches', cls: 'explicit' },
        { from: '001/FR-001', to: 'file:src/api/search.ts', kind: 'reaches', cls: 'inferred' },
      ]),
    );
    expect(v.edges).toHaveLength(6);
    expect(v.uses).toEqual([]);
    expect(v.usedBy).toEqual(['file:src/api/add.ts']);
    expect(v.dependents).toBe(2);
  });

  it('follows the provenance filter on the spec side and always shows imports', () => {
    const v = fileImpact(indexTrace(graph(), { feature: null, provenance: new Set(['explicit'] as const) }), 'file:src/api/search.ts');
    expect(v.items.map((i) => i.id)).toEqual(['001/US1']);
    expect(v.edges.some((e) => e.from === '001/FR-001' || e.to === '001/FR-001')).toBe(false);
    expect(v.usedBy).toEqual(['file:src/api/add.ts']);
  });

  it('links a task without a story straight to its feature, and shows what a file uses', () => {
    const v = fileImpact(indexTrace(graph(), { feature: null, provenance: ALL }), 'file:src/main.ts');
    expect(v.items).toEqual([]);
    expect(v.tasks.map((t) => t.id)).toEqual(['001/T002']);
    expect(v.edges).toEqual(expect.arrayContaining([{ from: 'feature:001', to: '001/T002', kind: 'contains', cls: '' }]));
    expect(v.uses).toEqual(['file:src/api/add.ts']);
    expect(v.dependents).toBe(0);
  });
});

describe.each(FIXTURE_NAMES)('SC-001: impact of every file of %s agrees with Overlap (explicit links)', (name) => {
  it('features per file', async () => {
    const ix = indexTrace(await analyze(fixtureSource(name)), { feature: null, provenance: new Set(['explicit'] as const) });
    const ov = featureOverlap(ix);
    const count = new Map<string, number>();
    const hot = new Map(ov.hotspots.map((h) => [h.file, h.features]));
    for (const f of ix.files) {
      const features = fileImpact(ix, f.id).features.map((x) => x.id);
      for (const id of features) count.set(id, (count.get(id) ?? 0) + 1);
      if (features.length >= 2) expect(features, f.id).toEqual(hot.get(f.id));
      else expect(hot.has(f.id), f.id).toBe(false);
    }
    for (const f of ov.features) expect(count.get(f.id) ?? 0, f.id).toBe(f.files);
  });
});
