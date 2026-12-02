// Feature overlap (feature 003): which features reach the same code files.
import { indexTrace, type TraceIndex } from './trace-index.ts';

export interface FeatureOverlap {
  /** Every feature, in feature order, with the number of code files it reaches */
  features: { id: string; title: string; files: number }[];
  /** Pairs (a before b) that share at least one file, with the shared file ids sorted */
  cells: { a: string; b: string; shared: string[] }[];
  /** Files reached by two or more features: most features first, then by path */
  hotspots: { file: string; features: string[] }[];
}

/** Follows the provenance filter; always spans every feature (the feature filter does not apply). */
export function featureOverlap(ix: TraceIndex): FeatureOverlap {
  const all = ix.filter.feature === null ? ix : indexTrace(ix.graph, { feature: null, provenance: ix.filter.provenance });
  const filesOf = new Map<string, Set<string>>(all.features.map((f) => [f.id, new Set()]));
  for (const n of [...all.elements, ...all.tasks]) {
    const set = filesOf.get(n.featureId!);
    if (!set) continue;
    for (const c of all.chainsFrom.get(n.id) ?? []) set.add(c.file);
  }

  const ids = all.features.map((f) => f.id);
  const cells: FeatureOverlap['cells'] = [];
  ids.forEach((a, i) => {
    for (const b of ids.slice(i + 1)) {
      const other = filesOf.get(b)!;
      const shared = [...filesOf.get(a)!].filter((f) => other.has(f)).sort();
      if (shared.length) cells.push({ a, b, shared });
    }
  });

  const owners = new Map<string, string[]>();
  for (const id of ids) for (const f of filesOf.get(id)!) owners.set(f, [...(owners.get(f) ?? []), id]);
  const hotspots = [...owners]
    .filter(([, fs]) => fs.length >= 2)
    .sort(([a, x], [b, y]) => y.length - x.length || (a < b ? -1 : a > b ? 1 : 0))
    .map(([file, features]) => ({ file, features }));

  return { features: all.features.map((f) => ({ id: f.id, title: f.title, files: filesOf.get(f.id)!.size })), cells, hotspots };
}
