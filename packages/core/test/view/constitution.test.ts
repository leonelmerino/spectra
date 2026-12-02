import { describe, expect, it } from 'vitest';
import type { Gap, TraceGraph } from '../../src/model/graph.ts';
import { constitutionView } from '../../src/view/constitution.ts';
import { related } from '../../src/view/selection.ts';
import { indexTrace } from '../../src/view/trace-index.ts';
import { ALL, link, twoFeatures } from './fixture-graph.ts';

function withConstitution(): TraceGraph {
  const g = twoFeatures();
  const p = (slug: string, label: string, line: number) => ({
    id: `principle:${slug}`, kind: 'principle' as const, label, text: label, loc: { path: '.specify/memory/constitution.md', line }, attrs: {},
  });
  g.nodes.push(p('provenance', 'I. Provenance', 3), p('read-only', 'II. Read-Only', 6), p('simplicity', 'III. Simplicity', 9));
  const comply = (f: string, pr: string, status: 'pass' | 'deviation') => ({ ...link('implements', `feature:${f}`, `principle:${pr}`), id: `complies:feature:${f}->principle:${pr}`, kind: 'complies' as const, status });
  g.links.push(comply('001', 'provenance', 'pass'), comply('001', 'read-only', 'deviation'), comply('002', 'provenance', 'pass'));
  const stale: Gap = { kind: 'stale-principle', featureId: '002', loc: { path: 'specs/002-y/plan.md', line: 12 }, message: 'II. CLI-First is not in the constitution' };
  g.gaps.push(stale, { kind: 'feature-without-check', featureId: '002', message: 'x' });
  return g;
}

describe('constitutionView', () => {
  it('weights principles by citing features and features by cited principles, with status edges and gaps', () => {
    const v = constitutionView(indexTrace(withConstitution(), { feature: null, provenance: ALL }));
    expect(v.principles.map((p) => [p.id, p.weight, p.gap])).toEqual([
      ['principle:provenance', 2, false],
      ['principle:read-only', 1, false],
      ['principle:simplicity', 0, true],
    ]);
    expect(v.features.map((f) => [f.id, f.weight])).toEqual([['001', 2], ['002', 1]]);
    expect(v.edges.map((e) => [e.principle, e.feature, e.status])).toEqual([
      ['principle:provenance', '001', 'pass'],
      ['principle:read-only', '001', 'deviation'],
      ['principle:provenance', '002', 'pass'],
    ]);
    expect(v.stale.map((s) => [s.featureId, s.loc.line])).toEqual([['002', 12]]);
  });

  it('follows the feature filter, but keeps every principle on the axis', () => {
    const v = constitutionView(indexTrace(withConstitution(), { feature: '002', provenance: ALL }));
    expect(v.principles.map((p) => [p.id, p.weight])).toEqual([
      ['principle:provenance', 1],
      ['principle:read-only', 0],
      ['principle:simplicity', 0],
    ]);
    expect(v.edges).toHaveLength(1);
  });
});

describe('related with principles and features', () => {
  const ix = indexTrace(withConstitution(), { feature: null, provenance: ALL });

  it('a principle highlights its features, and through them their elements, tasks and code', () => {
    const r = related(ix, { kind: 'principle', id: 'principle:read-only' });
    expect([...r.principles!]).toEqual(['principle:read-only']);
    expect([...r.features]).toEqual(['001']);
    expect(r.elements.has('001/US1')).toBe(true);
    expect(r.tasks.has('001/T001')).toBe(true);
    expect(r.files.has('file:src/api/search.ts')).toBe(true);
  });

  it('a feature highlights the principles it cites', () => {
    const r = related(ix, { kind: 'feature', id: '002' });
    expect([...r.principles!]).toEqual(['principle:provenance']);
    expect(r.elements.has('002/US1')).toBe(true);
  });
});
