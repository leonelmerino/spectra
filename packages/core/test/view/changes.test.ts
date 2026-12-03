import { beforeAll, describe, expect, it } from 'vitest';
import { analyze } from '../../src/analyze.ts';
import type { TraceGraph } from '../../src/model/graph.ts';
import { amendmentsOf, changeImpact, declaredChanges, impactOfChange } from '../../src/view/changes.ts';
import { indexTrace } from '../../src/view/trace-index.ts';
import { CHANGE_REPO, MemSource } from '../helpers/mem-source.ts';

let g: TraceGraph;
const all = () => indexTrace(g, { feature: null, provenance: new Set(['explicit', 'derived'] as const) });
beforeAll(async () => {
  g = await analyze(new MemSource(CHANGE_REPO));
});

describe('declaredChanges', () => {
  it('lists features with amendments and withdrawn features', () => {
    expect(declaredChanges(g).map((c) => [c.featureId, c.withdrawn, c.amendments.map((a) => `${a.op} ${a.target}`)])).toEqual([
      ['002', false, ['modifies 001/FR-001', 'removes 001/FR-002']],
      ['003', true, []],
    ]);
  });

  it('indexes amended elements by target', () => {
    expect(amendmentsOf(g).get('001/FR-001')).toEqual([{ featureId: '002', op: 'modifies' }]);
  });
});

describe('changeImpact (017 FR-004)', () => {
  it('reaches tasks, code, dependents, tests and elements that may regress', () => {
    const imp = changeImpact(all(), ['001/US1']);
    expect(imp.start.map((s) => [s.id, s.role])).toEqual([['001/US1', 'selected']]);
    expect(imp.tasks.map((t) => t.id)).toEqual(['001/T001', '001/T002']);
    expect(imp.files.map((f) => [f.path, f.provenance])).toEqual([
      ['src/alpha.ts', 'explicit'],
      ['src/beta.ts', 'explicit'],
    ]);
    expect(imp.dependents.map((d) => [d.path, d.depth, d.test])).toEqual([
      ['src/alpha.test.ts', 1, true],
      ['src/gamma.ts', 1, false],
    ]);
    expect(imp.tests).toEqual(['file:src/alpha.test.ts']);
  });

  it('lists other elements reaching the same files as possible regressions', () => {
    const imp = changeImpact(all(), ['002/US1']);
    expect(imp.files.map((f) => f.path)).toEqual(['src/gamma.ts']);
    expect(imp.regress).toEqual([]);
    const both = changeImpact(all(), ['001/T002']);
    expect(both.files.map((f) => f.path)).toEqual(['src/beta.ts']);
    expect(both.regress.map((r) => r.id)).toEqual(['001/US1']);
  });

  it('expands a feature to its elements and tasks', () => {
    const imp = changeImpact(all(), ['feature:002']);
    expect(imp.start.map((s) => s.id)).toEqual(['002/US1', '002/FR-001']);
    expect(imp.tasks.map((t) => t.id)).toEqual(['002/T001']);
  });

  it('starts a declared change from its amended targets and its own elements', () => {
    const c = declaredChanges(g)[0]!;
    const imp = impactOfChange(all(), c);
    expect(imp.start.map((s) => [s.id, s.role, s.op ?? null])).toEqual([
      ['001/FR-001', 'amended', 'modifies'],
      ['001/FR-002', 'amended', 'removes'],
      ['002/US1', 'own', null],
      ['002/FR-001', 'own', null],
    ]);
    expect(imp.files.map((f) => f.path)).toEqual(['src/gamma.ts']);
  });

  it('starts a withdrawal from the withdrawn feature', () => {
    const imp = impactOfChange(all(), declaredChanges(g)[1]!);
    expect(imp.start.map((s) => [s.id, s.role])).toEqual([['003/US1', 'amended']]);
  });
});
