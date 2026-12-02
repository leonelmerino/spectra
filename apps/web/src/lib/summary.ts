import { classOf, type Check, type CheckId, type Feature, type LinkClass, type Provenance, type TraceGraph, type Unparsed } from '@spectra/core';

export interface FeatureSummary {
  id: string;
  dir: string;
  title: string;
  counts: { stories: number; requirements: number; criteria: number; tasks: number };
  unmet: CheckId[];
}

export const CHECK_NAMES: Record<CheckId, string> = {
  R1: 'Feature folders',
  R2: 'User stories',
  R3: 'Requirements, criteria and scenarios',
  R4: 'Tasks tagged with stories',
  R5: 'Source code',
  R6: 'Constitution and Constitution Checks',
};

/** View data derived from the TraceGraph only (FR-016). */
export function featureSummaries(g: TraceGraph): FeatureSummary[] {
  return g.features.map((f) => {
    const count = (kind: string) => g.nodes.filter((n) => n.featureId === f.id && n.kind === kind).length;
    return {
      id: f.id,
      dir: f.dir,
      title: f.title,
      counts: {
        stories: count('story'),
        requirements: count('requirement'),
        criteria: count('criterion'),
        tasks: count('task'),
      },
      unmet: g.checks.filter((c) => c.featureId === f.id && !c.met).map((c) => c.id),
    };
  });
}

export const repoChecks = (g: TraceGraph): Check[] => g.checks.filter((c) => !c.featureId);
export const featureChecks = (g: TraceGraph, id: string): Check[] => g.checks.filter((c) => c.featureId === id);
export const unparsedFor = (g: TraceGraph, f: Feature): Unparsed[] =>
  g.unparsed.filter((u) => u.path === f.dir || u.path.startsWith(`${f.dir}/`));

export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** Links from the spec to code (touches from tasks, traces from stories and requirements), by provenance, for one feature or all (null). */
/** Links per filter class; AI links count apart from name links (feature 002). */
export function linkCounts(g: TraceGraph, featureId: string | null): Record<LinkClass, number> {
  const mine = new Set(g.nodes.filter((n) => n.featureId !== undefined && (featureId === null || n.featureId === featureId)).map((n) => n.id));
  const counts: Record<LinkClass, number> = { explicit: 0, derived: 0, inferred: 0, ai: 0 };
  for (const l of g.links) if ((l.kind === 'touches' || l.kind === 'traces') && mine.has(l.from)) counts[classOf(l)] += 1;
  return counts;
}
