// Changes and their impact, in both directions (feature 017).
import { isCodeFile, isTestPath } from '../code/classify.ts';
import type { ChangeOp, Provenance, TraceGraph, TraceNode } from '../model/graph.ts';
import type { CodeChanges } from '../sources/source.ts';
import { intentBehind } from './intent.ts';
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
  /** The user intent behind the starting set, and a changing feature's own intent (feature 018) */
  intents: IntentRef[];
}

/** A user intent entry, as changes name it (feature 018). */
export interface IntentRef {
  id: string;
  featureId: string | null;
  step: string;
  text: string;
}

const intentRef = (n: TraceNode): IntentRef => ({ id: n.id, featureId: n.featureId ?? null, step: String(n.attrs.step ?? 'other'), text: n.text ?? '' });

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
    intents: intentsOfStart(ix, startIds, [...startNodes.map((s) => s.node.id), ...startTasks.map((t) => t.id)]),
  };
}

/** Intent behind the starting items, plus all intent of a feature in the starting set. */
function intentsOfStart(ix: TraceIndex, startIds: string[], expanded: string[]): IntentRef[] {
  const ids = new Set(intentBehind(ix, [...startIds, ...expanded]));
  const own = new Set(startIds.filter((id) => id.startsWith('feature:')).map((id) => id.slice('feature:'.length)));
  for (const n of ix.graph.nodes) if (n.kind === 'intent' && n.featureId && own.has(n.featureId)) ids.add(n.id);
  return ix.graph.nodes.filter((n) => ids.has(n.id)).map(intentRef);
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


// ---- Code changes back to the specification (US2) ----

export interface CodeChangeDelta {
  range: { base: string; head: string; commits: number; truncated: boolean };
  /** Per feature: elements and tasks whose chains reach changed code, and whether the feature's spec changed too */
  features: {
    featureId: string;
    title: string;
    specChanged: boolean;
    elements: { id: string; kind: TraceNode['kind']; label: string; text: string; provenance: Provenance; confidence?: number; files: string[]; viaShared: boolean; intents: string[] }[];
    tasks: { id: string; label: string; text: string; files: string[] }[];
  }[];
  /** Changed code files that nothing in the specification reaches */
  unspecified: { path: string; status: string }[];
  /** Removed files (and old names of renamed ones) that tasks still name */
  removed: { path: string; status: string; tasks: string[] }[];
  /** Features whose spec files changed in the range, even if no changed code reaches them */
  specFeatures: string[];
  /** Changed code files that many features reach (FR-009) */
  shared: { path: string; features: number }[];
  /** Changed files that are neither code nor specification */
  otherFiles: number;
  /** Features (or "project") whose intent.md changed in the range (feature 018) */
  intentChanged: string[];
  /** The intent entries named by `intents` of the elements */
  intents: IntentRef[];
}

/** A file reached by this many features or more is shared: changing it says little about any one of them. */
export const SHARED_MIN = 4;

const SPEC_DIR = /^specs\/(\d+)-[^/]+\//;

/** Walks the traceability graph backwards from the files changed between two commits (FR-008). */
export function codeChangeDelta(ixIn: TraceIndex, changes: CodeChanges, opts: { sharedMin?: number } = {}): CodeChangeDelta {
  const sharedMin = opts.sharedMin ?? SHARED_MIN;
  const shared: CodeChangeDelta['shared'] = [];
  const ix = allFeatures(ixIn);
  const g = ix.graph;
  const order = new Map(g.nodes.map((n, i) => [n.id, i]));
  const specFeatures = new Set<string>();
  const unspecified: CodeChangeDelta['unspecified'] = [];
  const gone: { path: string; status: string }[] = [];
  let otherFiles = 0;
  type El = CodeChangeDelta['features'][number]['elements'][number];
  type Tk = CodeChangeDelta['features'][number]['tasks'][number];
  const elements = new Map<string, El>();
  const tasks = new Map<string, Tk>();

  const intentChanged = new Set<string>();
  for (const f of changes.files) {
    const spec = SPEC_DIR.exec(f.path);
    if (f.path === '.specify/memory/intent.md' || (spec && f.path.endsWith('/intent.md'))) {
      intentChanged.add(spec ? spec[1]! : 'project');
      continue;
    }
    if (spec) {
      specFeatures.add(spec[1]!);
      continue;
    }
    if (f.previous && f.status === 'renamed') gone.push({ path: f.previous, status: 'renamed' });
    if (f.status === 'removed') {
      gone.push({ path: f.path, status: 'removed' });
      continue;
    }
    if (!isCodeFile(f.path, 0)) {
      otherFiles += 1;
      continue;
    }
    const chains = ix.chainsTo.get(`file:${f.path}`) ?? [];
    if (!chains.length) {
      unspecified.push({ path: f.path, status: f.status });
      continue;
    }
    const reaching = new Set(chains.map((c) => ix.nodeById.get(c.from)?.featureId).filter(Boolean)).size;
    if (reaching >= sharedMin) shared.push({ path: f.path, features: reaching });
    for (const c of chains) {
      const n = ix.nodeById.get(c.from);
      if (!n) continue;
      if (n.kind === 'task') {
        const t = tasks.get(n.id) ?? { id: n.id, label: local(n.id), text: n.text ?? n.label, files: [] };
        if (!t.files.includes(f.path)) t.files.push(f.path);
        tasks.set(n.id, t);
        continue;
      }
      if (!SPEC_KINDS.has(n.kind)) continue;
      const e = elements.get(n.id);
      if (!e) {
        elements.set(n.id, { id: n.id, kind: n.kind, label: local(n.id), text: n.kind === 'story' ? n.label : (n.text ?? n.label), provenance: c.provenance, ...(c.confidence !== undefined ? { confidence: c.confidence } : {}), files: [f.path], viaShared: false, intents: [] });
        continue;
      }
      if (!e.files.includes(f.path)) e.files.push(f.path);
      if (STRENGTH[c.provenance] > STRENGTH[e.provenance]) {
        e.provenance = c.provenance;
        delete e.confidence;
      }
    }
  }

  // Removed files still named by tasks: through the missing-file gaps and the tasks' named paths.
  const removed = gone.map((r) => {
    const named = new Set(g.gaps.filter((x) => x.kind === 'missing-file' && x.path === r.path && x.nodeId).map((x) => x.nodeId!));
    for (const n of g.nodes) if (n.kind === 'task' && ((n.attrs.paths as string[] | undefined) ?? []).includes(r.path)) named.add(n.id);
    return { ...r, tasks: [...named].sort((a, b) => (order.get(a) ?? 0) - (order.get(b) ?? 0)) };
  }).filter((r) => r.tasks.length > 0);

  const sharedPaths = new Set(shared.map((x) => x.path));
  for (const e of elements.values()) {
    e.viaShared = e.files.every((p) => sharedPaths.has(p));
    e.intents = intentBehind(ix, [e.id]);
  }
  const intentIds = new Set([...elements.values()].flatMap((e) => e.intents));
  const featureOf = (id: string) => ix.nodeById.get(id)?.featureId ?? '';
  const featureIds = new Set([...elements.keys(), ...tasks.keys()].map(featureOf));
  const byOrder = (a: { id: string }, b: { id: string }) => order.get(a.id)! - order.get(b.id)!;
  return {
    range: { base: changes.base, head: changes.head, commits: changes.commits, truncated: changes.truncated },
    features: g.features
      .filter((f) => featureIds.has(f.id))
      .map((f) => ({
        featureId: f.id,
        title: f.title,
        specChanged: specFeatures.has(f.id),
        elements: [...elements.values()].filter((e) => featureOf(e.id) === f.id).sort(byOrder),
        tasks: [...tasks.values()].filter((t) => featureOf(t.id) === f.id).sort(byOrder),
      })),
    unspecified: unspecified.sort(byPath),
    removed,
    specFeatures: [...specFeatures].sort(),
    shared: shared.sort(byPath),
    otherFiles,
    intentChanged: [...intentChanged].sort((a, b) => (a === 'project' ? -1 : b === 'project' ? 1 : a < b ? -1 : 1)),
    intents: g.nodes.filter((n) => intentIds.has(n.id)).map(intentRef),
  };
}

/** A draft Amendments section from code changes (FR-009), for the developer to review and paste; Spectra never writes it. */
export function draftAmendments(d: CodeChangeDelta): string {
  const { base, head, commits } = d.range;
  const lines = [
    '## Amendments',
    '',
    `<!-- Draft by Spectra from the code changes ${base}...${head.slice(0, 7)} (${commits} commit${commits === 1 ? '' : 's'}). Each line names an element whose code changed; describe the change, or delete the line. -->`,
    '',
  ];
  // Features whose spec changed in the range are the change itself, not amended by it.
  const viaShared: string[] = [];
  for (const f of d.features) {
    if (f.specChanged) continue;
    for (const e of [...f.elements].sort((a, b) => STRENGTH[b.provenance] - STRENGTH[a.provenance])) {
      if (e.viaShared) {
        viaShared.push(e.id);
        continue;
      }
      const how = e.provenance === 'inferred' ? `inferred${e.confidence !== undefined ? ` ${e.confidence.toFixed(2)}` : ''}, ` : '';
      lines.push(`- **MODIFIES ${e.id}**: … (${how}code changed: ${e.files.join(', ')})`);
    }
  }
  for (const r of d.removed) for (const t of r.tasks) lines.push(`- **REMOVES ${t}**: … (${r.path} was ${r.status})`);
  lines.push('');
  // The user's intent behind the elements drafted above (feature 018).
  const drafted = new Set(d.features.filter((f) => !f.specChanged).flatMap((f) => f.elements.filter((e) => !e.viaShared).flatMap((e) => e.intents)));
  const behind = d.intents.filter((i) => drafted.has(i.id));
  if (behind.length) lines.push(`<!-- Intent behind these elements; check it still holds: ${behind.map((i) => `${i.id} "${i.text}"`).join('; ')} -->`);
  if (d.intentChanged.length) lines.push(`<!-- The user's intent changed in this range: ${d.intentChanged.join(', ')}. -->`);
  if (viaShared.length) {
    lines.push(`<!-- Shared files changed, reached by many features; check whether these need amending: ${viaShared.join(', ')} (${d.shared.map((x) => `${x.path}, ${x.features} features`).join('; ')}). -->`);
  }
  if (d.unspecified.length) {
    lines.push(`<!-- Changed code no specification reaches: ${d.unspecified.map((u) => `${u.path} (${u.status})`).join(', ')}. Specify it in this feature, or name it in a task. -->`);
  }
  if (d.specFeatures.length) lines.push(`<!-- Already specified in this range: ${d.specFeatures.join(', ')}. -->`);
  return `${lines.join('\n')}\n`;
}

/** The estimate of a declared change against the code that actually changed (FR-010). */
export function compareEstimate(impact: ChangeImpact, changes: CodeChanges): {
  anticipatedChanged: string[];
  anticipatedUnchanged: string[];
  unanticipated: string[];
  precision: number;
  recall: number;
} {
  const anticipated = new Set(impact.files.map((f) => f.path));
  const changed = new Set(changes.files.filter((f) => f.status !== 'removed' && isCodeFile(f.path, 0) && !SPEC_DIR.test(f.path)).map((f) => f.path));
  const sort = (xs: Iterable<string>) => [...xs].sort();
  const hit = sort([...anticipated].filter((p) => changed.has(p)));
  return {
    anticipatedChanged: hit,
    anticipatedUnchanged: sort([...anticipated].filter((p) => !changed.has(p))),
    unanticipated: sort([...changed].filter((p) => !anticipated.has(p))),
    precision: anticipated.size ? hit.length / anticipated.size : 0,
    recall: changed.size ? hit.length / changed.size : 0,
  };
}
