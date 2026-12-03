// Changes and their impact, in both directions (feature 017).
import { isTestPath } from '../code/classify.ts';
import type { ChangeOp, Provenance, TraceGraph, TraceNode } from '../model/graph.ts';
import { indexTrace, STRENGTH, type TraceIndex } from './trace-index.ts';

export interface DeclaredChange {
  featureId: string;
  title: string;
  status: string | null;
  withdrawn: boolean;
  amendments: { op: ChangeOp; target: string; reason: string; line: number; path: string }[];
}

const isWithdrawn = (status: string | undefined) => /^withdrawn\b/i.test(status ?? '');
const target = (to: string) => (to.startsWith('feature:') ? to.slice('feature:'.length) : to);

/** Features that amend earlier elements, and withdrawn features (FR-005), in feature order. */
export function declaredChanges(g: TraceGraph): DeclaredChange[] {
  const amends = g.links.filter((l) => l.kind === 'amends');
  return g.features
    .map((f) => ({
      featureId: f.id,
      title: f.title,
      status: f.status ?? null,
      withdrawn: isWithdrawn(f.status),
      amendments: amends
        .filter((l) => l.from === `feature:${f.id}`)
        .map((l) => ({ op: l.change!, target: target(l.to), reason: l.reason ?? '', line: l.evidence[0]!.line, path: l.evidence[0]!.path })),
    }))
    .filter((c) => c.withdrawn || c.amendments.length > 0);
}

/** Amended targets (node ids, or `feature:NNN`) and the features that amend them (FR-006). */
export function amendmentsOf(g: TraceGraph): Map<string, { featureId: string; op: ChangeOp }[]> {
  const out = new Map<string, { featureId: string; op: ChangeOp }[]>();
  for (const l of g.links) {
    if (l.kind !== 'amends') continue;
    out.set(l.to, [...(out.get(l.to) ?? []), { featureId: l.from.slice('feature:'.length), op: l.change! }]);
  }
  return out;
}

export type StartRole = 'amended' | 'own' | 'selected';

export interface ImpactFile {
  id: string;
  path: string;
  test: boolean;
  provenance: Provenance;
  confidence?: number;
  /** Starting items whose chains reach the file */
  via: string[];
}

export interface ChangeImpact {
  start: { id: string; kind: TraceNode['kind']; label: string; text: string; featureId: string; role: StartRole; op?: ChangeOp }[];
  tasks: { id: string; label: string; text: string; featureId: string; done: boolean }[];
  /** Code files reached directly, strongest chain each */
  files: ImpactFile[];
  /** Files that import the reached files, transitively */
  dependents: { id: string; path: string; test: boolean; depth: number }[];
  /** Test files among files and dependents */
  tests: string[];
  /** Other stories, requirements and criteria whose chains reach the same files: they may regress */
  regress: { id: string; kind: TraceNode['kind']; label: string; text: string; featureId: string; provenance: Provenance; files: string[] }[];
}

const SPEC_KINDS = new Set(['story', 'requirement', 'criterion']);
const local = (id: string) => id.slice(id.indexOf('/') + 1);
const byPath = (a: { path: string }, b: { path: string }) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0);

/** The index over all features, whatever the feature filter; provenance and confidence filters still apply (FR-011). */
function allFeatures(ix: TraceIndex): TraceIndex {
  return ix.filter.feature === null ? ix : indexTrace(ix.graph, { ...ix.filter, feature: null });
}

/**
 * Estimated impact of a set of starting items (FR-004): stories, requirements, criteria, tasks, or `feature:NNN`
 * (its elements and tasks). Roles say why each item is in the starting set.
 */
export function changeImpact(ixIn: TraceIndex, startIds: string[], roles: Map<string, { role: StartRole; op?: ChangeOp }> = new Map()): ChangeImpact {
  const ix = allFeatures(ixIn);
  const g = ix.graph;
  const startNodes: { node: TraceNode; role: StartRole; op?: ChangeOp }[] = [];
  const startTasks: TraceNode[] = [];
  const seen = new Set<string>();
  const addNode = (n: TraceNode, role: StartRole, op?: ChangeOp) => {
    if (seen.has(n.id)) return;
    seen.add(n.id);
    if (n.kind === 'task') startTasks.push(n);
    else if (SPEC_KINDS.has(n.kind)) startNodes.push({ node: n, role, ...(op ? { op } : {}) });
  };
  for (const id of startIds) {
    const r = roles.get(id) ?? { role: 'selected' as StartRole };
    if (id.startsWith('feature:')) {
      const fid = id.slice('feature:'.length);
      for (const n of g.nodes) if (n.featureId === fid && (SPEC_KINDS.has(n.kind) || n.kind === 'task')) addNode(n, r.role, r.op);
    } else {
      const n = ix.nodeById.get(id);
      if (n) addNode(n, r.role, r.op);
    }
  }

  // Tasks: those started from, and those of starting stories.
  const taskIds = new Set(startTasks.map((t) => t.id));
  for (const s of startNodes) if (s.node.kind === 'story') for (const t of ix.tasksOfStory.get(s.node.id) ?? []) taskIds.add(t);
  const order = new Map(g.nodes.map((n, i) => [n.id, i]));
  const tasks = [...taskIds]
    .map((id) => ix.nodeById.get(id)!)
    .filter(Boolean)
    .sort((a, b) => order.get(a.id)! - order.get(b.id)!)
    .map((t) => ({ id: t.id, label: local(t.id), text: t.text ?? t.label, featureId: t.featureId!, done: Boolean(t.attrs.done) }));

  // Code files reached, strongest chain each.
  const files = new Map<string, ImpactFile>();
  for (const from of [...startNodes.map((s) => s.node.id), ...taskIds]) {
    for (const c of ix.chainsFrom.get(from) ?? []) {
      const path = c.file.slice('file:'.length);
      const f = files.get(c.file);
      if (!f) {
        files.set(c.file, { id: c.file, path, test: isTestPath(path), provenance: c.provenance, ...(c.confidence !== undefined ? { confidence: c.confidence } : {}), via: [from] });
        continue;
      }
      if (!f.via.includes(from)) f.via.push(from);
      if (STRENGTH[c.provenance] > STRENGTH[f.provenance] || (c.provenance === f.provenance && (c.confidence ?? 1) > (f.confidence ?? 1))) {
        f.provenance = c.provenance;
        if (c.confidence !== undefined) f.confidence = c.confidence;
        else delete f.confidence;
      }
    }
  }

  // Dependents: files importing reached files, breadth-first.
  const importers = new Map<string, string[]>();
  for (const l of g.links) if (l.kind === 'imports') importers.set(l.to, [...(importers.get(l.to) ?? []), l.from]);
  const depth = new Map<string, number>([...files.keys()].map((id) => [id, 0]));
  const queue = [...files.keys()];
  while (queue.length) {
    const id = queue.shift()!;
    for (const imp of importers.get(id) ?? []) {
      if (depth.has(imp)) continue;
      depth.set(imp, depth.get(id)! + 1);
      queue.push(imp);
    }
  }
  const dependents = [...depth]
    .filter(([id, d]) => d > 0 && !files.has(id))
    .map(([id, d]) => ({ id, path: id.slice('file:'.length), test: isTestPath(id.slice('file:'.length)), depth: d }))
    .sort((a, b) => a.depth - b.depth || byPath(a, b));

  const fileList = [...files.values()].sort(byPath);
  const tests = [...fileList.filter((f) => f.test), ...dependents.filter((d) => d.test)].map((f) => f.id);

  // Elements outside the starting set that reach the same files.
  const regress = new Map<string, ChangeImpact['regress'][number]>();
  for (const f of fileList) {
    for (const c of ix.chainsTo.get(f.id) ?? []) {
      const n = ix.nodeById.get(c.from);
      if (!n || !SPEC_KINDS.has(n.kind) || seen.has(n.id)) continue;
      const r = regress.get(n.id);
      if (!r) {
        regress.set(n.id, { id: n.id, kind: n.kind, label: local(n.id), text: n.kind === 'story' ? n.label : (n.text ?? n.label), featureId: n.featureId!, provenance: c.provenance, files: [f.path] });
        continue;
      }
      if (!r.files.includes(f.path)) r.files.push(f.path);
      if (STRENGTH[c.provenance] > STRENGTH[r.provenance]) r.provenance = c.provenance;
    }
  }

  return {
    start: startNodes.map(({ node: n, role, op }) => ({
      id: n.id, kind: n.kind, label: local(n.id), text: n.kind === 'story' ? n.label : (n.text ?? n.label), featureId: n.featureId!, role, ...(op ? { op } : {}),
    })),
    tasks,
    files: fileList,
    dependents,
    tests,
    regress: [...regress.values()].sort((a, b) => order.get(a.id)! - order.get(b.id)!),
  };
}

/** A declared change starts from what it amends and from its own elements; a withdrawal from the withdrawn feature (FR-005). */
export function impactOfChange(ix: TraceIndex, c: DeclaredChange): ChangeImpact {
  const roles = new Map<string, { role: StartRole; op?: ChangeOp }>();
  const ids: string[] = [];
  for (const a of c.amendments) {
    const id = a.target.includes('/') ? a.target : `feature:${a.target}`;
    roles.set(id, { role: 'amended', op: a.op });
    ids.push(id);
  }
  const own = `feature:${c.featureId}`;
  roles.set(own, c.withdrawn ? { role: 'amended', op: 'withdraws' } : { role: 'own' });
  ids.push(own);
  const imp = changeImpact(ix, ids, roles);
  if (c.withdrawn) imp.start = imp.start.map(({ op: _op, ...s }) => s);
  return imp;
}

