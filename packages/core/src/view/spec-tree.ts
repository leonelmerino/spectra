// Specification tree with coverage (FR-020).
import type { Provenance, TraceNode } from '../model/graph.ts';
import { coverageOf, type Chain, type TraceIndex } from './trace-index.ts';

export interface SpecItem {
  id: string;
  kind: 'feature' | 'story' | 'requirement' | 'criterion' | 'group';
  featureId: string;
  /** Short id: "004", "US1", "FR-003", "Unassigned" */
  label: string;
  title: string;
  /** Distinct files reached, by strongest provenance */
  coverage: Record<Provenance, number>;
  /** A story or requirement that reaches no code */
  gap: boolean;
  children: SpecItem[];
}

const priorityRank = (n: TraceNode) => Number(String(n.attrs.priority ?? 'P99').slice(1)) || 99;
const local = (id: string) => id.slice(id.indexOf('/') + 1);

export function specTree(ix: TraceIndex): SpecItem[] {
  const chains = (id: string): Chain[] => ix.chainsFrom.get(id) ?? [];
  const item = (n: TraceNode, children: SpecItem[] = []): SpecItem => {
    const coverage = coverageOf(chains(n.id));
    const kind = n.kind as SpecItem['kind'];
    return {
      id: n.id, kind, featureId: n.featureId!, label: local(n.id), title: n.kind === 'story' ? n.label : (n.text ?? ''),
      coverage, gap: (kind === 'story' || kind === 'requirement') && coverage.explicit + coverage.derived + coverage.inferred === 0,
      children,
    };
  };

  return ix.features.map((f) => {
    const mine = ix.elements.filter((e) => e.featureId === f.id);
    const items = [...mine.filter((e) => e.kind === 'requirement'), ...mine.filter((e) => e.kind === 'criterion')];
    const stories = mine
      .filter((e) => e.kind === 'story')
      .sort((a, b) => priorityRank(a) - priorityRank(b) || Number(a.attrs.number) - Number(b.attrs.number))
      .map((s) => item(s, items.filter((r) => ix.assignedTo.get(r.id) === s.id).map((r) => item(r))));
    const unassigned = items.filter((r) => !ix.assignedTo.get(r.id));
    const children = [...stories];
    if (unassigned.length) {
      children.push({
        id: `unassigned:${f.id}`, kind: 'group', featureId: f.id, label: 'Unassigned', title: 'Not assigned to a story',
        coverage: coverageOf(unassigned.flatMap((r) => chains(r.id))), gap: false, children: unassigned.map((r) => item(r)),
      });
    }
    const all = [...mine, ...ix.tasks.filter((t) => t.featureId === f.id)].flatMap((n) => chains(n.id));
    return { id: f.id, kind: 'feature', featureId: f.id, label: f.id, title: f.title, coverage: coverageOf(all), gap: false, children };
  });
}
