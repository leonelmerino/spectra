import type { Check, CheckId, Provenance, TraceGraph } from '@spectra/core';

export const CHECK_NAMES: Record<CheckId, string> = {
  R1: 'Feature folders',
  R2: 'User stories',
  R3: 'Requirements, criteria and scenarios',
  R4: 'Tasks tagged with stories',
  R5: 'Source code',
  R6: 'Constitution and Constitution Checks',
};

export const repoChecks = (g: TraceGraph): Check[] => g.checks.filter((c) => !c.featureId);

export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** Links from the spec to code (touches from tasks, traces from stories and requirements), by provenance, for one feature or all (null). */
export function linkCounts(g: TraceGraph, featureId: string | null): Record<Provenance, number> {
  const mine = new Set(g.nodes.filter((n) => n.featureId !== undefined && (featureId === null || n.featureId === featureId)).map((n) => n.id));
  const counts: Record<Provenance, number> = { explicit: 0, derived: 0, inferred: 0 };
  for (const l of g.links) if ((l.kind === 'touches' || l.kind === 'traces') && mine.has(l.from)) counts[l.provenance] += 1;
  return counts;
}
