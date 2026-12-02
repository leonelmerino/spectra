// Confidence explorer (feature 010): how confident the inferred links are, and what a stricter threshold costs.
import { indexTrace, meetsConfidence, type ViewFilter } from './trace-index.ts';
import type { TraceGraph } from '../model/graph.ts';

export interface ConfidenceView {
  /** Inferred traces links of the filtered features */
  total: number;
  /** 20 bins of 0.05 over [0, 1] */
  bins: { from: number; to: number; kept: number; dropped: number }[];
  threshold: number;
  kept: number;
  dropped: number;
  /** Stories, requirements and criteria with code without the threshold, and none with it */
  losing: { id: string; kind: 'story' | 'requirement' | 'criterion'; label: string; text: string }[];
  /** Code files some feature reaches without the threshold, and none with it */
  unreached: string[];
}

const BINS = 20;
const local = (id: string) => id.slice(id.indexOf('/') + 1);

export function confidenceView(graph: TraceGraph, filter: Omit<ViewFilter, 'minConfidence'>, threshold: number): ConfidenceView {
  const base = indexTrace(graph, filter);
  const strict = indexTrace(graph, { ...filter, minConfidence: threshold });
  const mine = new Set(base.elements.map((e) => e.id));
  const links = graph.links.filter((l) => l.kind === 'traces' && l.provenance === 'inferred' && mine.has(l.from));

  const bins = Array.from({ length: BINS }, (_, i) => ({ from: Math.round(i * 5) / 100, to: Math.round((i + 1) * 5) / 100, kept: 0, dropped: 0 }));
  let kept = 0;
  for (const l of links) {
    const bin = bins[Math.min(BINS - 1, Math.floor(Math.round((l.confidence ?? 1) * 1000) / 50))]!;
    if (meetsConfidence(l, threshold)) {
      bin.kept += 1;
      kept += 1;
    } else {
      bin.dropped += 1;
    }
  }

  const has = (ix: typeof base, id: string) => (ix.chainsFrom.get(id) ?? []).length > 0;
  const losing = base.elements
    .filter((e) => has(base, e.id) && !has(strict, e.id))
    .map((e) => ({ id: e.id, kind: e.kind as ConfidenceView['losing'][number]['kind'], label: local(e.id), text: e.kind === 'story' ? e.label : (e.text ?? e.label) }));

  const allBase = filter.feature === null ? base : indexTrace(graph, { ...filter, feature: null });
  const allStrict = filter.feature === null ? strict : indexTrace(graph, { ...filter, feature: null, minConfidence: threshold });
  const reached = (ix: typeof base, id: string) => (ix.chainsTo.get(id) ?? []).length > 0;
  const unreached = allBase.files.filter((f) => reached(allBase, f.id) && !reached(allStrict, f.id)).map((f) => f.id).sort();

  return { total: links.length, bins, threshold, kept, dropped: links.length - kept, losing, unreached };
}
