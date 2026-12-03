import { beforeAll, describe, expect, it } from 'vitest';
import { analyze } from '../../src/analyze.ts';
import type { TraceGraph } from '../../src/model/graph.ts';
import { intentBehind, intentView } from '../../src/view/intent.ts';
import { related } from '../../src/view/selection.ts';
import { indexTrace } from '../../src/view/trace-index.ts';
import { INTENT_REPO, MemSource } from '../helpers/mem-source.ts';

let g: TraceGraph;
const ix = (feature: string | null = null) => indexTrace(g, { feature, provenance: new Set(['explicit', 'derived'] as const) });
beforeAll(async () => {
  g = await analyze(new MemSource(INTENT_REPO));
});

describe('intentView (018 FR-004)', () => {
  it('lists the project and each feature with its entries, what they motivated and what the agent elaborated', () => {
    const v = intentView(ix());
    expect(v.map((f) => [f.featureId, f.entries.map((e) => e.id), f.motivated, f.elaborated])).toEqual([
      [null, ['project/I1', 'project/I2'], [], []],
      ['001', ['001/I1', '001/I2', '001/I3', '001/I4'], ['001/US1', '001/FR-001', '001/FR-002'], []],
      ['002', ['002/I0', '002/Q1'], [], ['002/US1', '002/FR-001']],
      ['003', [], [], ['003/US1']],
    ]);
  });

  it('keeps each entry\'s step, date, source, location and targets', () => {
    const [, f1, f2] = intentView(ix());
    expect(f1!.entries[0]).toEqual({ id: '001/I1', label: 'I1', step: 'specify', date: '2026-12-01', text: 'Show the alpha total.', source: 'intent', path: 'specs/001-base/intent.md', line: 5, targets: ['001/US1', '001/FR-001'] });
    expect(f1!.entries[3]!.targets).toEqual(['001/FR-001', 'feature:002']);
    expect(f2!.entries[0]).toMatchObject({ id: '002/I0', source: 'spec', targets: [] });
  });

  it('follows the feature filter, and shows the project only without one', () => {
    expect(intentView(ix('002')).map((f) => f.featureId)).toEqual(['002']);
  });
});

describe('intentBehind', () => {
  it('finds the entries that motivate an element, or the feature it belongs to', () => {
    expect(intentBehind(ix(), ['001/FR-001'])).toEqual(['001/I1', '001/I2', '001/I4']);
    expect(intentBehind(ix(), ['002/US1'])).toEqual(['001/I4']);
    expect(intentBehind(ix(), ['feature:002'])).toEqual(['001/I4']);
    expect(intentBehind(ix(), ['003/US1'])).toEqual([]);
  });
});

describe('selecting an intent entry (018 FR-005)', () => {
  it('highlights the elements it motivated, their tasks and their code', () => {
    const r = related(ix(), { kind: 'intent', id: '001/I1' });
    expect([...r.elements].sort()).toEqual(['001/FR-001', '001/US1']);
    expect([...r.tasks].sort()).toEqual(['001/T001', '001/T002']);
    expect([...r.files].sort()).toEqual(['file:src/alpha.ts', 'file:src/beta.ts']);
    expect([...r.features]).toEqual(['001']);
  });

  it('highlights a whole feature it motivated', () => {
    const r = related(ix(), { kind: 'intent', id: '001/I4' });
    expect(r.features).toEqual(new Set(['001', '002']));
    expect(r.elements.has('002/US1')).toBe(true);
  });
});

describe('detail of an intent entry', () => {
  it('names its step and what it motivates, with its line as source', async () => {
    const { detailFor } = await import('../../src/view/evidence.ts');
    expect(detailFor(ix(), { kind: 'intent', id: '001/I1' })).toEqual({
      title: '001/I1 Show the alpha total.',
      subtitle: 'user intent · specify · motivates 001/US1, 001/FR-001',
      source: { path: 'specs/001-base/intent.md', line: 5, excerpt: 'Show the alpha total.', highlights: [] },
      items: [],
    });
  });
});
