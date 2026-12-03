// Feature scorecards (feature 007): one card per feature, the same metrics on the same scale.
import type { CheckId, Provenance } from '../model/graph.ts';
import { coverageOf, indexTrace, STRENGTH, type TraceIndex } from './trace-index.ts';

export interface FeatureScorecard {
  id: string;
  title: string;
  counts: { stories: number; requirements: number; criteria: number; tasks: number };
  /** Requirements by the strongest provenance that reaches code */
  requirements: Record<Provenance | 'none', number>;
  stories: { total: number; withCode: number };
  tasks: { total: number; done: number };
  /** Distinct files the feature reaches, by strongest provenance */
  files: Record<Provenance, number>;
  checks: { id: CheckId; met: boolean; detail: string }[];
  /** Whether the plan has a Constitution Check; null when the repository has no constitution */
  constitutionCheck: boolean | null;
  issues: { absentPaths: number; stalePrinciples: number; unparsed: number; missingArtifacts: number };
  /** Requirements with code / requirements; null when the feature has none */
  coverage: number | null;
  /** Issues plus unmet checks plus a missing Constitution Check */
  issueCount: number;
}

export type ScorecardOrder = 'build' | 'coverage' | 'issues';

const FEATURE_CHECKS = new Set<CheckId>(['R2', 'R3', 'R4']);

/** Follows the provenance filter; always spans every feature (the feature filter does not apply). */
export function featureScorecards(ix: TraceIndex): FeatureScorecard[] {
  const all = ix.filter.feature === null ? ix : indexTrace(ix.graph, { feature: null, provenance: ix.filter.provenance });
  const g = all.graph;
  // Backlog projects relate ADRs to epics; there is no Constitution Check to miss (feature 016).
  const hasConstitution = g.source.format !== 'backlog' && g.nodes.some((n) => n.kind === 'principle');
  const strongest = (id: string): Provenance | 'none' => {
    let best: Provenance | 'none' = 'none';
    for (const c of all.chainsFrom.get(id) ?? []) if (best === 'none' || STRENGTH[c.provenance] > STRENGTH[best]) best = c.provenance;
    return best;
  };

  return all.features.map((f) => {
    const elements = all.elements.filter((e) => e.featureId === f.id);
    const of = (kind: string) => elements.filter((e) => e.kind === kind);
    const stories = of('story');
    const reqs = of('requirement');
    const tasks = all.tasks.filter((t) => t.featureId === f.id);
    const requirements: FeatureScorecard['requirements'] = { explicit: 0, derived: 0, inferred: 0, none: 0 };
    for (const r of reqs) requirements[strongest(r.id)] += 1;
    const gaps = (kind: string) => g.gaps.filter((x) => x.kind === kind && x.featureId === f.id).length;
    const checks = g.checks
      .filter((c) => c.featureId === f.id && FEATURE_CHECKS.has(c.id))
      .map((c) => ({ id: c.id, met: c.met, detail: c.detail }))
      .sort((a, b) => (a.id < b.id ? -1 : 1));
    const constitutionCheck = hasConstitution ? gaps('feature-without-check') === 0 : null;
    const issues = {
      absentPaths: gaps('missing-file'),
      stalePrinciples: gaps('stale-principle'),
      unparsed: g.unparsed.filter((u) => u.path === f.dir || u.path.startsWith(`${f.dir}/`)).length,
      missingArtifacts: gaps('missing-artifact'),
    };
    const issueCount =
      issues.absentPaths + issues.stalePrinciples + issues.unparsed + issues.missingArtifacts +
      checks.filter((c) => !c.met).length + (constitutionCheck === false ? 1 : 0);
    return {
      id: f.id,
      title: f.title,
      counts: { stories: stories.length, requirements: reqs.length, criteria: of('criterion').length, tasks: tasks.length },
      requirements,
      stories: { total: stories.length, withCode: stories.filter((s) => (all.chainsFrom.get(s.id) ?? []).length > 0).length },
      tasks: { total: tasks.length, done: tasks.filter((t) => t.attrs.done).length },
      files: coverageOf([...elements, ...tasks].flatMap((n) => all.chainsFrom.get(n.id) ?? [])),
      checks,
      constitutionCheck,
      issues,
      coverage: reqs.length ? (reqs.length - requirements.none) / reqs.length : null,
      issueCount,
    };
  });
}

/** Build order, least covered first (features with no requirements last), or most issues first. Ties keep build order. */
export function orderScorecards<T extends Pick<FeatureScorecard, 'coverage' | 'issueCount'>>(cards: T[], order: ScorecardOrder): T[] {
  const indexed = cards.map((c, i) => ({ c, i }));
  const cmp =
    order === 'coverage'
      ? (a: { c: T; i: number }, b: { c: T; i: number }) => (a.c.coverage ?? 2) - (b.c.coverage ?? 2) || a.i - b.i
      : order === 'issues'
        ? (a: { c: T; i: number }, b: { c: T; i: number }) => b.c.issueCount - a.c.issueCount || a.i - b.i
        : (a: { c: T; i: number }, b: { c: T; i: number }) => a.i - b.i;
  return indexed.sort(cmp).map((x) => x.c);
}
