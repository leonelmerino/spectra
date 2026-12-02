// File impact (feature 009): the spec layers that reach one file, and the files around it.
import { isTestPath } from '../code/classify.ts';
import type { Provenance } from '../model/graph.ts';
import { indexTrace, STRENGTH, type TraceIndex } from './trace-index.ts';

export interface ImpactEdge {
  from: string;
  to: string;
  kind: 'complies' | 'contains' | 'implements' | 'reaches';
  /** Declared status for complies, provenance for implements and reaches */
  cls: string;
}

export interface FileImpact {
  file: { id: string; path: string; test: boolean };
  principles: { id: string; label: string }[];
  features: { id: string; title: string }[];
  /** Stories, requirements and criteria whose chains reach the file, strongest chain each */
  items: { id: string; kind: 'story' | 'requirement' | 'criterion'; label: string; text: string; featureId: string; provenance: Provenance; confidence?: number }[];
  /** Tasks that name the file */
  tasks: { id: string; label: string; text: string; featureId: string; done: boolean }[];
  edges: ImpactEdge[];
  uses: string[];
  usedBy: string[];
  /** Files that reach this one through imports, transitively */
  dependents: number;
}

const local = (id: string) => id.slice(id.indexOf('/') + 1);
const KIND_ORDER = { story: 0, requirement: 1, criterion: 2 } as const;

/** The spec side follows the provenance filter; imports always show; the feature filter does not apply (009 FR-002). */
export function fileImpact(ix: TraceIndex, fileId: string): FileImpact {
  const all = ix.filter.feature === null ? ix : indexTrace(ix.graph, { feature: null, provenance: ix.filter.provenance });
  const g = all.graph;
  const linkById = new Map(g.links.map((l) => [l.id, l]));
  const featureOrder = new Map(g.features.map((f, i) => [f.id, i]));

  type Item = FileImpact['items'][number] & { viaTraces: boolean };
  const items = new Map<string, Item>();
  const tasks = new Map<string, FileImpact['tasks'][number] & { provenance: Provenance }>();
  for (const c of all.chainsTo.get(fileId) ?? []) {
    const n = all.nodeById.get(c.from);
    if (!n) continue;
    if (n.kind === 'task') {
      tasks.set(n.id, { id: n.id, label: local(n.id), text: n.text ?? n.label, featureId: n.featureId!, done: Boolean(n.attrs.done), provenance: c.provenance });
      continue;
    }
    if (n.kind !== 'story' && n.kind !== 'requirement' && n.kind !== 'criterion') continue;
    const b = items.get(n.id);
    if (b && (STRENGTH[b.provenance] > STRENGTH[c.provenance] || (b.provenance === c.provenance && (b.confidence ?? 1) >= (c.confidence ?? 1)))) continue;
    items.set(n.id, {
      id: n.id, kind: n.kind, label: local(n.id), text: n.kind === 'story' ? n.label : (n.text ?? n.label), featureId: n.featureId!,
      provenance: c.provenance, ...(c.confidence !== undefined ? { confidence: c.confidence } : {}),
      viaTraces: c.linkIds.some((id) => linkById.get(id)?.kind === 'traces'),
    });
  }

  const itemList = [...items.values()].sort(
    (a, b) => featureOrder.get(a.featureId)! - featureOrder.get(b.featureId)! || KIND_ORDER[a.kind] - KIND_ORDER[b.kind] || 0,
  );
  const taskList = [...tasks.values()].sort((a, b) => featureOrder.get(a.featureId)! - featureOrder.get(b.featureId)!);
  const featureIds = new Set([...itemList, ...taskList].map((x) => x.featureId));
  const features = g.features.filter((f) => featureIds.has(f.id)).map((f) => ({ id: f.id, title: f.title }));

  const edges: ImpactEdge[] = [];
  const complies = g.links.filter((l) => l.kind === 'complies' && featureIds.has(l.from.slice('feature:'.length)));
  const principleIds = new Set(complies.map((l) => l.to));
  for (const l of complies) edges.push({ from: l.to, to: l.from, kind: 'complies', cls: l.status ?? '' });
  for (const i of itemList) {
    edges.push({ from: `feature:${i.featureId}`, to: i.id, kind: 'contains', cls: '' });
    if (i.viaTraces) edges.push({ from: i.id, to: fileId, kind: 'reaches', cls: i.provenance });
  }
  for (const t of taskList) {
    const story = all.storyOfTask.get(t.id);
    if (story && items.has(story)) {
      edges.push({ from: story, to: t.id, kind: 'implements', cls: linkById.get(`implements:${t.id}->${story}`)?.provenance ?? 'explicit' });
    } else {
      edges.push({ from: `feature:${t.featureId}`, to: t.id, kind: 'contains', cls: '' });
    }
    edges.push({ from: t.id, to: fileId, kind: 'reaches', cls: t.provenance });
  }

  const imports = g.links.filter((l) => l.kind === 'imports');
  const uses = [...new Set(imports.filter((l) => l.from === fileId).map((l) => l.to))].sort();
  const usedBy = [...new Set(imports.filter((l) => l.to === fileId).map((l) => l.from))].sort();
  const importers = new Map<string, string[]>();
  for (const l of imports) importers.set(l.to, [...(importers.get(l.to) ?? []), l.from]);
  const seen = new Set([fileId]);
  const queue = [fileId];
  while (queue.length) for (const f of importers.get(queue.shift()!) ?? []) if (!seen.has(f)) { seen.add(f); queue.push(f); }

  return {
    file: { id: fileId, path: fileId.slice('file:'.length), test: isTestPath(fileId.slice('file:'.length)) },
    principles: g.nodes.filter((n) => n.kind === 'principle' && principleIds.has(n.id)).map((n) => ({ id: n.id, label: n.label })),
    features,
    items: itemList.map(({ viaTraces: _v, ...rest }) => rest),
    tasks: taskList.map(({ provenance: _p, ...rest }) => rest),
    edges,
    uses,
    usedBy,
    dependents: seen.size - 1,
  };
}
