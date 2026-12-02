// Constitution axis (User Story 7, data-model.md "ConstitutionView").
import type { ComplianceStatus, Loc } from '../model/graph.ts';
import type { TraceIndex } from './trace-index.ts';

export interface ConstitutionView {
  principles: { id: string; label: string; weight: number; gap: boolean }[];
  features: { id: string; title: string; weight: number; hasCheck: boolean }[];
  edges: { principle: string; feature: string; status: ComplianceStatus; linkId: string }[];
  stale: { featureId: string; text: string; loc: Loc }[];
}

export function constitutionView(ix: TraceIndex): ConstitutionView {
  const featureIds = new Set(ix.features.map((f) => f.id));
  const complies = ix.graph.links.filter((l) => l.kind === 'complies');
  const cited = new Set(complies.map((l) => l.to));
  const mine = complies.filter((l) => featureIds.has(l.from.slice('feature:'.length)));
  const count = (key: (l: (typeof mine)[number]) => string) => {
    const m = new Map<string, number>();
    for (const l of mine) m.set(key(l), (m.get(key(l)) ?? 0) + 1);
    return m;
  };
  const byPrinciple = count((l) => l.to);
  const byFeature = count((l) => l.from.slice('feature:'.length));
  const withoutCheck = new Set(ix.graph.gaps.filter((g) => g.kind === 'feature-without-check').map((g) => g.featureId));

  return {
    principles: ix.graph.nodes
      .filter((n) => n.kind === 'principle')
      .map((n) => ({ id: n.id, label: n.label, weight: byPrinciple.get(n.id) ?? 0, gap: !cited.has(n.id) })),
    features: ix.features.map((f) => ({ id: f.id, title: f.title, weight: byFeature.get(f.id) ?? 0, hasCheck: !withoutCheck.has(f.id) })),
    edges: mine.map((l) => ({ principle: l.to, feature: l.from.slice('feature:'.length), status: l.status ?? 'other', linkId: l.id })),
    stale: ix.graph.gaps
      .filter((g) => g.kind === 'stale-principle' && featureIds.has(g.featureId!) && g.loc)
      .map((g) => ({ featureId: g.featureId!, text: g.message.replace(/ is not in the constitution.*$/, ''), loc: g.loc! })),
  };
}
