// User intent as its own layer (feature 018): what the user asked for, apart from what was generated.
import type { TraceNode } from '../model/graph.ts';
import type { TraceIndex } from './trace-index.ts';

export interface IntentEntryView {
  id: string;
  /** "I1", "I0" (the Input line) or "Q1" (a clarification answer) */
  label: string;
  step: string;
  date?: string;
  text: string;
  /** From an intent.md, or recorded by Spec Kit in spec.md */
  source: 'intent' | 'spec';
  path: string;
  line: number;
  /** Node ids, `feature:NNN` or principle ids */
  targets: string[];
}

export interface IntentFeatureView {
  /** null for the project */
  featureId: string | null;
  title: string;
  entries: IntentEntryView[];
  /** Stories, requirements and criteria some entry motivates */
  motivated: string[];
  /** Stories, requirements and criteria no entry motivates: elaborated by the agent */
  elaborated: string[];
}

const ELEMENT_KINDS = new Set(['story', 'requirement', 'criterion']);

function entryOf(n: TraceNode, targets: string[]): IntentEntryView {
  return {
    id: n.id, label: n.id.slice(n.id.indexOf('/') + 1), step: String(n.attrs.step ?? 'other'),
    ...(n.attrs.date ? { date: String(n.attrs.date) } : {}),
    text: n.text ?? '', source: n.attrs.source === 'spec' ? 'spec' : 'intent', path: n.loc?.path ?? '', line: n.loc?.line ?? 0, targets,
  };
}

/** Targets of each intent node, in link order. */
export function intentTargets(ix: TraceIndex): Map<string, string[]> {
  const m = new Map<string, string[]>();
  for (const l of ix.graph.links) if (l.kind === 'motivates') m.set(l.from, [...(m.get(l.from) ?? []), l.to]);
  return m;
}

export function intentView(ix: TraceIndex): IntentFeatureView[] {
  const targets = intentTargets(ix);
  const intents = ix.graph.nodes.filter((n) => n.kind === 'intent');
  const motivatedIds = new Set([...targets.values()].flat());
  const out: IntentFeatureView[] = [];
  const project = intents.filter((n) => n.featureId === undefined);
  if (ix.filter.feature === null && project.length) {
    out.push({ featureId: null, title: 'Project', entries: project.map((n) => entryOf(n, targets.get(n.id) ?? [])), motivated: [], elaborated: [] });
  }
  for (const f of ix.features) {
    const elements = ix.graph.nodes.filter((n) => n.featureId === f.id && ELEMENT_KINDS.has(n.kind));
    out.push({
      featureId: f.id,
      title: f.title,
      entries: intents.filter((n) => n.featureId === f.id).map((n) => entryOf(n, targets.get(n.id) ?? [])),
      motivated: elements.filter((e) => motivatedIds.has(e.id)).map((e) => e.id),
      elaborated: elements.filter((e) => !motivatedIds.has(e.id)).map((e) => e.id),
    });
  }
  return out;
}

/** Intent entries that motivate any of the ids, or the feature an id belongs to (`feature:NNN` ids count as features). */
export function intentBehind(ix: TraceIndex, ids: Iterable<string>): string[] {
  const want = new Set<string>();
  for (const id of ids) {
    want.add(id);
    const fid = id.startsWith('feature:') ? null : ix.graph.nodes.find((n) => n.id === id)?.featureId;
    if (fid) want.add(`feature:${fid}`);
  }
  const order = new Map(ix.graph.nodes.map((n, i) => [n.id, i]));
  const found = new Set<string>();
  for (const l of ix.graph.links) if (l.kind === 'motivates' && want.has(l.to)) found.add(l.from);
  return [...found].sort((a, b) => order.get(a)! - order.get(b)!);
}
