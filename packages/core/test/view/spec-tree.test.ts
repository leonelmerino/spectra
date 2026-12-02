import { describe, expect, it } from 'vitest';
import { specTree, type SpecItem } from '../../src/view/spec-tree.ts';
import { indexTrace } from '../../src/view/trace-index.ts';
import { ALL, twoFeatures } from './fixture-graph.ts';

const shape = (i: SpecItem): unknown => ({ id: i.id, ...(i.children.length ? { children: i.children.map(shape) } : {}) });

describe('specTree', () => {
  it('lists features, stories by priority with their requirements, and an unassigned group', () => {
    const tree = specTree(indexTrace(twoFeatures(), { feature: null, provenance: ALL }));
    expect(tree.map(shape)).toEqual([
      {
        id: '001',
        children: [
          { id: '001/US1', children: [{ id: '001/FR-001' }] },
          { id: '001/US2' },
          { id: 'unassigned:001', children: [{ id: '001/FR-002' }, { id: '001/SC-001' }] },
        ],
      },
      { id: '002', children: [{ id: '002/US1' }] },
    ]);
  });

  it('gives coverage as distinct files reached, by strongest provenance, and marks gaps', () => {
    const [f1] = specTree(indexTrace(twoFeatures(), { feature: null, provenance: ALL }));
    const us1 = f1!.children[0]!;
    expect(us1).toMatchObject({ kind: 'story', label: 'US1', title: 'Search', coverage: { explicit: 1, derived: 0, inferred: 1 }, gap: false });
    expect(us1.children[0]).toMatchObject({ kind: 'requirement', coverage: { explicit: 0, derived: 0, inferred: 1 }, gap: false });
    expect(f1!.children[1]).toMatchObject({ id: '001/US2', gap: true });
    expect(f1!.coverage).toEqual({ explicit: 2, derived: 0, inferred: 1 });
  });

  it('restricts to the filtered feature and provenance', () => {
    const tree = specTree(indexTrace(twoFeatures(), { feature: '001', provenance: new Set(['explicit']) }));
    expect(tree.map((f) => f.id)).toEqual(['001']);
    expect(tree[0]!.children[0]!.coverage).toEqual({ explicit: 1, derived: 0, inferred: 0 });
    expect(tree[0]!.children[2]!.children[0]).toMatchObject({ id: '001/FR-002', gap: true });
  });
});
