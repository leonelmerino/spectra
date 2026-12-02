// AI results → graph (research.md R7, data-model.md "Applying").
import type { TraceGraph, TraceLink } from '../model/graph.ts';
import type { AiRequest } from './requests.ts';
import type { AiResult } from './result.ts';

export interface ApplyStats {
  aiLinks: number;
  discarded: number;
  /** Links to elements or files outside the request */
  invalid: number;
}

const NOT_CONFIRMED = 'Not confirmed by AI';
const clamp = (x: number) => Math.min(1, Math.max(0, Number.isFinite(x) ? x : 0));

/** Returns a new graph: AI links added, unconfirmed name links of analyzed elements discarded. The input is not changed. */
export function applyAiResults(graph: TraceGraph, requests: AiRequest[], results: ReadonlyMap<string, AiResult>): { graph: TraceGraph; stats: ApplyStats } {
  const stats: ApplyStats = { aiLinks: 0, discarded: 0, invalid: 0 };
  const added = new Map<string, TraceLink>();
  /** element node id → (file id → discard reason, or null when confirmed) */
  const verdicts = new Map<string, Map<string, string | null>>();

  for (const req of requests) {
    const res = results.get(req.hash);
    if (!res || res.status !== 'ok' || !res.output) continue;
    const elements = new Map(req.elements.map((e) => [e.shortId, e]));
    const candidates = new Map(req.candidates.map((c) => [c.shortId, c]));
    for (const e of req.elements) if (!verdicts.has(e.nodeId)) verdicts.set(e.nodeId, new Map());

    for (const d of res.output.discarded) {
      const e = elements.get(d.element);
      const c = candidates.get(d.file);
      if (!e || !c) continue;
      const v = verdicts.get(e.nodeId)!;
      if (v.get(`file:${c.path}`) !== null) v.set(`file:${c.path}`, d.reason);
    }

    for (const l of res.output.links) {
      const e = elements.get(l.element);
      const c = candidates.get(l.file);
      if (!e || !c) {
        stats.invalid += 1;
        continue;
      }
      const to = `file:${c.path}`;
      verdicts.get(e.nodeId)!.set(to, null);
      const id = `ai:${e.nodeId}->${to}`;
      if (added.has(id)) continue;
      const found = Number.isInteger(l.line) && l.line >= 1 && l.line <= c.lines;
      const line = found ? l.line : 1;
      added.set(id, {
        id, kind: 'traces', from: e.nodeId, to, provenance: 'inferred', method: 'ai',
        confidence: clamp(l.confidence),
        rationale: found ? l.reason : `${l.reason} (line not found)`,
        evidence: [
          { path: e.loc.path, line: e.loc.line, excerpt: e.text },
          { path: c.path, line, excerpt: found ? (c.excerpt.find((x) => x.line === line)?.text ?? '') : '' },
        ],
      });
    }
  }

  const links: TraceLink[] = graph.links.map((l) => {
    const v = verdicts.get(l.from);
    if (!v || l.kind !== 'traces' || l.provenance !== 'inferred' || l.method === 'ai') return l;
    const reason = v.has(l.to) ? v.get(l.to)! : NOT_CONFIRMED;
    if (reason === null) return l;
    stats.discarded += 1;
    return { ...l, discarded: { by: 'ai', reason } };
  });
  stats.aiLinks = added.size;
  return { graph: { ...graph, links: [...links, ...added.values()] }, stats };
}
