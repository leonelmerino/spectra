// Shared index for the dashboard views (data-model.md, "Dashboard views").
import type { Feature, Provenance, TraceGraph, TraceLink, TraceNode } from '../model/graph.ts';

/** What the provenance filter toggles: 'inferred' is inference by names, 'ai' inference by AI (feature 002). */
export type LinkClass = Provenance | 'ai';

export interface ViewFilter {
  /** Feature id, or null for all features */
  feature: string | null;
  provenance: ReadonlySet<LinkClass>;
}

/** A path from a spec element or task to a code file, as strong as its weakest link. */
export interface Chain {
  from: string;
  file: string;
  provenance: Provenance;
  confidence?: number;
  linkIds: string[];
}

export interface TraceIndex {
  graph: TraceGraph;
  filter: ViewFilter;
  features: Feature[];
  /** Stories, requirements and criteria of the filtered features */
  elements: TraceNode[];
  tasks: TraceNode[];
  files: TraceNode[];
  nodeById: Map<string, TraceNode>;
  chainsFrom: Map<string, Chain[]>;
  chainsTo: Map<string, Chain[]>;
  storyOfTask: Map<string, string>;
  tasksOfStory: Map<string, string[]>;
  /** Files each task names (touches), whatever the provenance filter */
  filesOfTask: Map<string, string[]>;
  assignedTo: Map<string, string | null>;
}

export const classOf = (l: TraceLink): LinkClass => (l.method === 'ai' ? 'ai' : l.provenance);

/**
 * The traces links of one element the filter shows. With AI on, discarded name links are hidden and a name link
 * gives way to the AI link to the same file; with AI off, name links show as before the AI run.
 */
export function visibleTraces(links: readonly TraceLink[], filter: ReadonlySet<LinkClass>): TraceLink[] {
  const aiOn = filter.has('ai');
  const aiTo = new Set(aiOn ? links.filter((l) => l.method === 'ai').map((l) => l.to) : []);
  return links.filter((l) => {
    if (!filter.has(classOf(l))) return false;
    if (aiOn && l.method !== 'ai' && (l.discarded || aiTo.has(l.to))) return false;
    return true;
  });
}

/** Discarded name links of one element, shown only while AI links are on. */
export function discardedTraces(links: readonly TraceLink[], filter: ReadonlySet<LinkClass>): TraceLink[] {
  return filter.has('ai') ? links.filter((l) => l.discarded) : [];
}

export const STRENGTH: Record<Provenance, number> = { explicit: 3, derived: 2, inferred: 1 };
export const weakest = (a: Provenance, b: Provenance): Provenance => (STRENGTH[a] <= STRENGTH[b] ? a : b);

const push = <K, V>(m: Map<K, V[]>, k: K, v: V) => {
  const list = m.get(k);
  if (list) list.push(v);
  else m.set(k, [v]);
};

export function indexTrace(graph: TraceGraph, filter: ViewFilter): TraceIndex {
  const inFeature = (n: TraceNode) => n.featureId !== undefined && (filter.feature === null || n.featureId === filter.feature);
  const features = graph.features.filter((f) => filter.feature === null || f.id === filter.feature);
  const elements = graph.nodes.filter((n) => (n.kind === 'story' || n.kind === 'requirement' || n.kind === 'criterion') && inFeature(n));
  const tasks = graph.nodes.filter((n) => n.kind === 'task' && inFeature(n));
  const files = graph.nodes.filter((n) => n.kind === 'file');
  const nodeById = new Map(graph.nodes.map((n) => [n.id, n]));

  const linksFrom = new Map<string, TraceLink[]>();
  for (const l of graph.links) push(linksFrom, l.from, l);
  const out = (id: string, kind: TraceLink['kind']) => (linksFrom.get(id) ?? []).filter((l) => l.kind === kind);

  const chainsFrom = new Map<string, Chain[]>();
  const chainsTo = new Map<string, Chain[]>();
  const add = (c: Chain, cls: LinkClass = c.provenance) => {
    if (!filter.provenance.has(cls)) return;
    push(chainsFrom, c.from, c);
    push(chainsTo, c.file, c);
  };

  const storyOfTask = new Map<string, string>();
  const tasksOfStory = new Map<string, string[]>();
  const filesOfTask = new Map<string, string[]>();
  for (const t of tasks) {
    const touches = out(t.id, 'touches');
    filesOfTask.set(t.id, touches.map((l) => l.to));
    for (const tl of touches) add({ from: t.id, file: tl.to, provenance: tl.provenance, linkIds: [tl.id] });
    for (const impl of out(t.id, 'implements')) {
      storyOfTask.set(t.id, impl.to);
      push(tasksOfStory, impl.to, t.id);
      for (const tl of touches) add({ from: impl.to, file: tl.to, provenance: weakest(impl.provenance, tl.provenance), linkIds: [impl.id, tl.id] });
    }
  }

  const storyIds = new Set(elements.filter((e) => e.kind === 'story').map((e) => e.id));
  const assignedTo = new Map<string, string | null>();
  for (const e of elements) {
    for (const l of visibleTraces(out(e.id, 'traces'), filter.provenance)) {
      add({ from: e.id, file: l.to, provenance: l.provenance, ...(l.confidence !== undefined ? { confidence: l.confidence } : {}), linkIds: [l.id] }, classOf(l));
    }
    if (e.kind !== 'story') assignedTo.set(e.id, out(e.id, 'refines').find((l) => storyIds.has(l.to))?.to ?? null);
  }

  return { graph, filter, features, elements, tasks, files, nodeById, chainsFrom, chainsTo, storyOfTask, tasksOfStory, filesOfTask, assignedTo };
}

/** Distinct files reached by chains, counted by the strongest provenance per file. */
export function coverageOf(chains: Iterable<Chain>): Record<Provenance, number> {
  const best = new Map<string, Provenance>();
  for (const c of chains) {
    const b = best.get(c.file);
    if (!b || STRENGTH[c.provenance] > STRENGTH[b]) best.set(c.file, c.provenance);
  }
  const cov: Record<Provenance, number> = { explicit: 0, derived: 0, inferred: 0 };
  for (const p of best.values()) cov[p] += 1;
  return cov;
}
