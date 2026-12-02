import { describe, expect, it } from 'vitest';
import { analyze } from '../../src/analyze.ts';
import { SCHEMA_VERSION, type TraceGraph, type TraceLink, type TraceNode } from '../../src/model/graph.ts';
import { toMatrix } from '../../src/view/matrix.ts';
import { fixtureSource } from '../helpers/fs-source.ts';

const loc = { path: 'specs/001-x/spec.md', line: 1 };
const n = (id: string, kind: TraceNode['kind'], attrs: Record<string, unknown> = {}, label = id): TraceNode =>
  kind === 'file' ? { id, kind, label, attrs } : { id, kind, featureId: '001', label, loc, attrs };
const ev = [{ path: 'specs/001-x/tasks.md', line: 1, excerpt: 'x' }];
const link = (kind: TraceLink['kind'], from: string, to: string, provenance: TraceLink['provenance'] = 'explicit', confidence?: number): TraceLink => ({
  id: `${kind}:${from}->${to}`, kind, from, to, provenance, evidence: ev,
  ...(provenance === 'inferred' ? { confidence, matched: ['x'] } : {}),
});

function graph(): TraceGraph {
  return {
    schemaVersion: SCHEMA_VERSION,
    source: { kind: 'fs', label: 't' },
    features: [{ id: '001', dir: 'specs/001-x', title: 'X', artifacts: { spec: 'specs/001-x/spec.md', tasks: 'specs/001-x/tasks.md' } }],
    nodes: [
      n('001/US2', 'story', { priority: 'P2', number: 2 }, 'Add'),
      n('001/US1', 'story', { priority: 'P1', number: 1 }, 'Search'),
      n('001/US3', 'story', { priority: 'P1', number: 3 }, 'Browse'),
      n('001/FR-001', 'requirement', { nonFunctional: false }),
      n('001/FR-002', 'requirement', { nonFunctional: false }),
      n('001/SC-001', 'criterion'),
      n('001/T001', 'task', { storyRef: 'US1' }),
      n('001/T002', 'task', { storyRef: null }),
      n('file:src/api/search.ts', 'file', { folder: 'src/api' }),
      n('file:src/api/add.ts', 'file', { folder: 'src/api' }),
      n('file:src/main.ts', 'file', { folder: 'src' }),
      n('file:README.sh', 'file', { folder: '' }),
    ],
    links: [
      link('implements', '001/T001', '001/US1'),
      link('touches', '001/T001', 'file:src/api/search.ts'),
      link('touches', '001/T002', 'file:src/main.ts'),
      link('traces', '001/US1', 'file:src/api/search.ts', 'inferred', 0.6),
      link('traces', '001/US1', 'file:src/api/add.ts', 'inferred', 0.4),
      link('refines', '001/FR-001', '001/US1', 'inferred', 0.7),
      link('traces', '001/FR-001', 'file:src/api/search.ts', 'inferred', 0.9),
      link('traces', '001/FR-002', 'file:src/api/add.ts', 'inferred', 0.5),
    ],
    gaps: [], unparsed: [], checks: [], warnings: [],
  };
}

const ALL = new Set(['explicit', 'derived', 'inferred'] as const);

describe('toMatrix', () => {
  it('orders stories by priority then number, nests assigned requirements, then the unassigned and shared groups', () => {
    const v = toMatrix(graph(), '001', { expanded: new Set(), provenance: ALL });
    expect(v.rows.map((r) => [r.id, r.kind, r.depth])).toEqual([
      ['001/US1', 'story', 0],
      ['001/FR-001', 'requirement', 1],
      ['001/US3', 'story', 0],
      ['001/US2', 'story', 0],
      ['group:unassigned', 'group', 0],
      ['001/FR-002', 'requirement', 1],
      ['001/SC-001', 'criterion', 1],
      ['group:shared', 'group', 0],
    ]);
  });

  it('starts with top-level folders collapsed and expands on request', () => {
    const collapsed = toMatrix(graph(), '001', { expanded: new Set(), provenance: ALL });
    expect(collapsed.columns.map((c) => [c.id, c.kind, c.childCount])).toEqual([
      ['dir:src', 'folder', 3],
      ['file:README.sh', 'file', 1],
    ]);
    const open = toMatrix(graph(), '001', { expanded: new Set(['src']), provenance: ALL });
    expect(open.columns.map((c) => [c.id, c.depth])).toEqual([
      ['dir:src/api', 1],
      ['file:src/main.ts', 1],
      ['file:README.sh', 0],
    ]);
  });

  it('gives a story × file cell the strongest chain, where a chain is as strong as its weakest link', () => {
    const v = toMatrix(graph(), '001', { expanded: new Set(['src', 'src/api']), provenance: ALL });
    const cell = (r: string, c: string) => v.cells.find((x) => x.rowId === r && x.columnId === c);
    expect(cell('001/US1', 'file:src/api/search.ts')).toMatchObject({ provenance: 'explicit' });
    expect(cell('001/US1', 'file:src/api/search.ts')!.linkIds).toHaveLength(3);
    expect(cell('001/US1', 'file:src/api/add.ts')).toMatchObject({ provenance: 'inferred', confidence: 0.4 });
    expect(cell('001/FR-001', 'file:src/api/search.ts')).toMatchObject({ provenance: 'inferred', confidence: 0.9 });
    expect(cell('group:shared', 'file:src/main.ts')).toMatchObject({ provenance: 'explicit' });
    expect(cell('001/US2', 'file:src/main.ts')).toBeUndefined();
  });

  it('aggregates the files of a collapsed folder', () => {
    const v = toMatrix(graph(), '001', { expanded: new Set(), provenance: ALL });
    const c = v.cells.find((x) => x.rowId === '001/US1' && x.columnId === 'dir:src')!;
    expect(c.provenance).toBe('explicit');
    expect(c.confidence).toBe(0.6);
  });

  it('filters chains by provenance before aggregating', () => {
    const v = toMatrix(graph(), '001', { expanded: new Set(), provenance: new Set(['inferred']) });
    expect(v.cells.find((x) => x.rowId === '001/US1' && x.columnId === 'dir:src')).toMatchObject({ provenance: 'inferred' });
    expect(v.cells.find((x) => x.rowId === 'group:shared')).toBeUndefined();
  });
});

describe('toMatrix on paper-repo', () => {
  it('shows the explicit US1 × storage.js link once backend/src/services is expanded', async () => {
    const g = await analyze(fixtureSource('paper-repo'));
    const v = toMatrix(g, '001', { expanded: new Set(['backend', 'backend/src', 'backend/src/services']), provenance: ALL });
    expect(v.cells.find((c) => c.rowId === '001/US1' && c.columnId === 'file:backend/src/services/storage.js')).toMatchObject({
      provenance: 'explicit',
    });
  });
});
