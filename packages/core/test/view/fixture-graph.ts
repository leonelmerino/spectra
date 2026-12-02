import { SCHEMA_VERSION, type TraceGraph, type TraceLink, type TraceNode } from '../../src/model/graph.ts';

const loc = (f: string) => ({ path: `specs/${f}-x/spec.md`, line: 1 });
const ev = [{ path: 'specs/001-x/tasks.md', line: 1, excerpt: 'x' }];

export function node(id: string, kind: TraceNode['kind'], attrs: Record<string, unknown> = {}, label = id): TraceNode {
  if (kind === 'file') return { id, kind, label: id.slice(5), attrs };
  const featureId = id.slice(0, 3);
  return { id, kind, featureId, label, text: `${label} text`, loc: loc(featureId), attrs };
}

export function link(
  kind: TraceLink['kind'], from: string, to: string, provenance: TraceLink['provenance'] = 'explicit', confidence?: number,
): TraceLink {
  return {
    id: `${kind}:${from}->${to}`, kind, from, to, provenance, evidence: ev,
    ...(provenance === 'inferred' ? { confidence, matched: ['x'] } : {}),
  };
}

/**
 * Two features over four files.
 * 001: US1 (P1) ← T001 touches search.ts; US1 traces add.ts (0.4); FR-001 refines US1 and traces search.ts;
 *      US2 (P2) has nothing; FR-002 unassigned, traces add.ts (0.5); SC-001 unassigned; T002 (shared) touches main.ts.
 * 002: US1 ← T001 touches README.sh.
 */
export function twoFeatures(): TraceGraph {
  return {
    schemaVersion: SCHEMA_VERSION,
    source: { kind: 'fs', label: 't' },
    features: [
      { id: '001', dir: 'specs/001-x', title: 'First', artifacts: { spec: 'specs/001-x/spec.md', tasks: 'specs/001-x/tasks.md' } },
      { id: '002', dir: 'specs/002-y', title: 'Second', artifacts: { spec: 'specs/002-y/spec.md', tasks: 'specs/002-y/tasks.md' } },
    ],
    nodes: [
      node('001/US2', 'story', { priority: 'P2', number: 2 }, 'Add'),
      node('001/US1', 'story', { priority: 'P1', number: 1 }, 'Search'),
      node('001/FR-001', 'requirement', { nonFunctional: false }, 'FR-001'),
      node('001/FR-002', 'requirement', { nonFunctional: false }, 'FR-002'),
      node('001/SC-001', 'criterion', {}, 'SC-001'),
      node('001/T001', 'task', { storyRef: 'US1', done: true, phase: 'Phase 3: US1' }, 'T001'),
      node('001/T002', 'task', { storyRef: null, done: false, phase: 'Phase 1: Setup' }, 'T002'),
      node('002/US1', 'story', { priority: 'P1', number: 1 }, 'Docs'),
      node('002/T001', 'task', { storyRef: 'US1', done: false, phase: 'Phase 3: US1' }, 'T001'),
      node('file:src/api/search.ts', 'file', { folder: 'src/api', lines: 100 }),
      node('file:src/api/add.ts', 'file', { folder: 'src/api', lines: 50 }),
      node('file:src/main.ts', 'file', { folder: 'src', lines: 10 }),
      node('file:README.sh', 'file', { folder: '', lines: 5 }),
    ],
    links: [
      link('implements', '001/T001', '001/US1'),
      link('touches', '001/T001', 'file:src/api/search.ts'),
      link('touches', '001/T002', 'file:src/main.ts'),
      link('traces', '001/US1', 'file:src/api/add.ts', 'inferred', 0.4),
      link('refines', '001/FR-001', '001/US1', 'inferred', 0.7),
      link('traces', '001/FR-001', 'file:src/api/search.ts', 'inferred', 0.9),
      link('traces', '001/FR-002', 'file:src/api/add.ts', 'inferred', 0.5),
      link('implements', '002/T001', '002/US1'),
      link('touches', '002/T001', 'file:README.sh'),
    ],
    gaps: [], unparsed: [], checks: [], warnings: [],
  };
}

export const ALL = new Set(['explicit', 'derived', 'inferred'] as const);
