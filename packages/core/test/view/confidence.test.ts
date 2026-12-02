import { describe, expect, it } from 'vitest';
import { analyze } from '../../src/analyze.ts';
import { gapSummary } from '../../src/gaps.ts';
import { confidenceView } from '../../src/view/confidence.ts';
import { toMatrix } from '../../src/view/matrix.ts';
import { indexTrace } from '../../src/view/trace-index.ts';
import { FIXTURE_NAMES, fixtureSource } from '../helpers/fs-source.ts';
import { ALL, twoFeatures } from './fixture-graph.ts';

// twoFeatures' inferred traces: 001/US1 → add.ts 0.4, 001/FR-001 → search.ts 0.9, 001/FR-002 → add.ts 0.5.

describe('minimum confidence in the view filter (010 FR-001)', () => {
  it('drops inferred links below it from the trace index, keeping links at the threshold', () => {
    const ix = indexTrace(twoFeatures(), { feature: null, provenance: ALL, minConfidence: 0.5 });
    expect(ix.chainsFrom.get('001/FR-002')!.map((c) => c.file)).toEqual(['file:src/api/add.ts']);
    expect(ix.chainsFrom.get('001/US1')!.map((c) => c.file)).toEqual(['file:src/api/search.ts']);
    const strict = indexTrace(twoFeatures(), { feature: null, provenance: ALL, minConfidence: 0.6 });
    expect(strict.chainsFrom.get('001/FR-002') ?? []).toEqual([]);
  });

  it('applies to the matrix', () => {
    const m = toMatrix(twoFeatures(), '001', { expanded: new Set(['src', 'src/api']), provenance: ALL, minConfidence: 0.6 });
    expect(m.cells.filter((c) => c.rowId === '001/FR-002')).toEqual([]);
    expect(m.cells.filter((c) => c.rowId === '001/FR-001').map((c) => c.columnId)).toEqual(['file:src/api/search.ts']);
  });
});

describe('confidenceView', () => {
  it('bins the inferred links, splits them at the threshold, and lists what would be lost', () => {
    const v = confidenceView(twoFeatures(), { feature: null, provenance: ALL }, 0.6);
    expect(v.total).toBe(3);
    expect(v.bins).toHaveLength(20);
    expect(v.bins[8]).toEqual({ from: 0.4, to: 0.45, kept: 0, dropped: 1 });
    expect(v.bins[10]).toEqual({ from: 0.5, to: 0.55, kept: 0, dropped: 1 });
    expect(v.bins[18]).toEqual({ from: 0.9, to: 0.95, kept: 1, dropped: 0 });
    expect(v).toMatchObject({ threshold: 0.6, kept: 1, dropped: 2 });
    expect(v.losing).toEqual([{ id: '001/FR-002', kind: 'requirement', label: 'FR-002', text: 'FR-002 text' }]);
    expect(v.unreached).toEqual(['file:src/api/add.ts']);
  });

  it('follows the feature filter, and loses nothing at the lowest threshold', () => {
    expect(confidenceView(twoFeatures(), { feature: '002', provenance: ALL }, 0.6).total).toBe(0);
    const v = confidenceView(twoFeatures(), { feature: null, provenance: ALL }, 0);
    expect(v).toMatchObject({ kept: 3, dropped: 0, losing: [], unreached: [] });
  });
});

describe.each(FIXTURE_NAMES)('SC-001 and SC-002 on %s', (name) => {
  it('bins add up, kept + dropped = total, and the items lost are the requirements Gaps adds', async () => {
    const g = await analyze(fixtureSource(name));
    const filter = { feature: null, provenance: ALL };
    const inferred = g.links.filter((l) => l.kind === 'traces' && l.provenance === 'inferred').length;
    for (const t of [0.3, 0.5, 0.6, 0.8, 1]) {
      const v = confidenceView(g, filter, t);
      expect(v.total).toBe(inferred);
      expect(v.bins.reduce((n, b) => n + b.kept + b.dropped, 0)).toBe(inferred);
      expect(v.kept + v.dropped).toBe(inferred);
      const before = new Set(gapSummary(indexTrace(g, filter)).requirements);
      const added = gapSummary(indexTrace(g, { ...filter, minConfidence: t })).requirements.filter((id) => !before.has(id));
      expect(v.losing.filter((i) => i.kind === 'requirement').map((i) => i.id).sort(), `${t}`).toEqual(added.sort());
    }
  });
});
