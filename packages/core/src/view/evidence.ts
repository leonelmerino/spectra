// Evidence for the detail panel (User Story 3).
import { words } from '../links/terms.ts';
import type { Evidence, Provenance, TraceLink } from '../model/graph.ts';
import type { Selection } from './selection.ts';
import { discardedTraces, STRENGTH, type Chain, type TraceIndex } from './trace-index.ts';

export interface SourceRef {
  path: string;
  line: number;
  excerpt: string;
  /** [start, end) character ranges of matched names in the excerpt */
  highlights: [number, number][];
}

export interface EvidenceItem {
  /** Spec element, task or file the link starts from */
  from: string;
  /** Code file the link reaches */
  file?: string;
  provenance: Provenance;
  confidence?: number;
  label: string;
  linkIds: string[];
  /** For inferred links: by name matching or by AI (feature 002) */
  method?: 'names' | 'ai';
  /** For AI links: the model's one-sentence explanation */
  rationale?: string;
  spec?: SourceRef;
  code?: SourceRef;
}

/** A name-matching link the AI did not confirm (feature 002) */
export interface DiscardedItem {
  from: string;
  file: string;
  reason: string;
}

export interface Detail {
  title: string;
  subtitle: string;
  source: SourceRef | null;
  items: EvidenceItem[];
  /** Shown while AI links are on */
  discarded: DiscardedItem[];
}

const escape = (s: string) => s.replace(/[.+?^${}()|[\]\\]/g, '\\$&');

/** Character ranges of the matched names (words in any inflection, or routes) in a text. */
export function highlightRanges(text: string, terms: string[]): [number, number][] {
  const wanted = new Set(terms.filter((t) => !t.startsWith('route:')));
  const ranges: [number, number][] = [];
  for (const t of terms) {
    if (!t.startsWith('route:')) continue;
    const path = t.replace(/^route:(?:[a-z]+:)?/, '');
    const re = new RegExp(escape(path).replace(/\*/g, '[^/\\s?#]+'), 'gi');
    for (const m of text.matchAll(re)) ranges.push([m.index!, m.index! + m[0].length]);
  }
  for (const m of text.matchAll(/[A-Za-z][A-Za-z0-9]*/g)) {
    const whole = words(m[0]);
    if (whole.length === 1 && wanted.has(whole[0]!)) {
      ranges.push([m.index!, m.index! + m[0].length]);
      continue;
    }
    for (const sub of m[0].matchAll(/[A-Z]?[a-z0-9]+|[A-Z]+(?![a-z])/g)) {
      const w = words(sub[0]);
      if (w.length === 1 && wanted.has(w[0]!)) ranges.push([m.index! + sub.index!, m.index! + sub.index! + sub[0].length]);
    }
  }
  ranges.sort((a, b) => a[0] - b[0] || b[1] - a[1]);
  const kept: [number, number][] = [];
  for (const r of ranges) if (!kept.length || r[0] >= kept.at(-1)![1]) kept.push(r);
  return kept;
}

const ref = (e: Evidence, terms: string[] = []): SourceRef => ({ ...e, highlights: highlightRanges(e.excerpt, terms) });
const fileRef = (fileId: string): SourceRef => ({ path: fileId.slice('file:'.length), line: 1, excerpt: '', highlights: [] });
const local = (id: string) => id.slice(id.indexOf('/') + 1);

function itemOf(c: Chain, links: Map<string, TraceLink>): EvidenceItem {
  const used = c.linkIds.map((id) => links.get(id)!);
  const traces = used.find((l) => l.kind === 'traces');
  const touches = used.find((l) => l.kind === 'touches');
  const path = c.file.slice('file:'.length);
  if (traces?.method === 'ai') {
    return {
      from: c.from, file: c.file, provenance: c.provenance, ...(c.confidence !== undefined ? { confidence: c.confidence } : {}),
      label: 'Inferred by AI', method: 'ai', rationale: traces.rationale ?? '', linkIds: c.linkIds,
      spec: ref(traces.evidence[0]!), ...(traces.evidence[1] ? { code: ref(traces.evidence[1]) } : {}),
    };
  }
  if (traces) {
    const m = traces.matched ?? [];
    return {
      from: c.from, file: c.file, provenance: c.provenance, ...(c.confidence !== undefined ? { confidence: c.confidence } : {}),
      label: `Names in common: ${m.slice(0, 4).map((t) => t.replace(/^route:/, '')).join(', ')}`, linkIds: c.linkIds,
      ...(traces.method ? { method: traces.method } : {}),
      spec: ref(traces.evidence[0]!, m), ...(traces.evidence[1] ? { code: ref(traces.evidence[1], m) } : {}),
    };
  }
  return {
    from: c.from, file: c.file, provenance: c.provenance, label: `${local(touches!.from)} names ${path}`, linkIds: c.linkIds,
    spec: ref(touches!.evidence[0]!), code: fileRef(c.file),
  };
}

/** Discarded traces of the filtered features' elements that match, while AI links are on. */
function discardedOf(ix: TraceIndex, keep: (l: TraceLink) => boolean): DiscardedItem[] {
  const mine = new Set(ix.elements.map((e) => e.id));
  return discardedTraces(ix.graph.links, ix.filter.provenance)
    .filter((l) => l.kind === 'traces' && mine.has(l.from) && keep(l))
    .map((l) => ({ from: l.from, file: l.to, reason: l.discarded!.reason }))
    .sort((a, b) => (a.from + a.file < b.from + b.file ? -1 : 1));
}

const order = (a: EvidenceItem, b: EvidenceItem) =>
  STRENGTH[b.provenance] - STRENGTH[a.provenance] || (b.confidence ?? 1) - (a.confidence ?? 1) || ((a.file ?? '') < (b.file ?? '') ? -1 : 1);

/** What the detail panel shows for a selection, optionally narrowed to the links from a spec element or task (context). */
export function detailFor(ix: TraceIndex, sel: Selection, context?: Selection | null): Detail {
  const links = new Map(ix.graph.links.map((l) => [l.id, l]));
  const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;

  if (sel.kind === 'folder') {
    return { title: `${sel.id || 'repository'}/`, subtitle: 'folder', source: null, items: [], discarded: [] };
  }

  if (sel.kind === 'file') {
    const path = sel.id.slice('file:'.length);
    let chains = ix.chainsTo.get(sel.id) ?? [];
    if (context && (context.kind === 'element' || context.kind === 'task')) chains = chains.filter((c) => c.from === context.id);
    const items = chains.map((c) => itemOf(c, links));
    if (!context) {
      for (const l of ix.graph.links) {
        if (l.kind !== 'imports' || l.from !== sel.id) continue;
        items.push({ from: sel.id, file: l.to, provenance: l.provenance, label: `uses ${l.to.slice(5)} (${(l.matched ?? []).join(', ')})`, linkIds: [l.id], code: ref(l.evidence[0]!, []) });
      }
    }
    const lines = ix.nodeById.get(sel.id)?.attrs.lines;
    return {
      title: path,
      subtitle: `file${lines !== undefined ? ` · ${lines} lines` : ''} · ${plural(items.length, 'link')}`,
      source: { path, line: 1, excerpt: '', highlights: [] },
      items: items.sort(order),
      discarded: discardedOf(ix, (l) => l.to === sel.id && (!context || l.from === context.id)),
    };
  }

  const node = ix.nodeById.get(sel.id);
  if (!node) return { title: sel.id, subtitle: '', source: null, items: [], discarded: [] };
  const title = node.kind === 'story' ? node.label : (node.text ?? node.label);
  const items = (ix.chainsFrom.get(sel.id) ?? []).map((c) => itemOf(c, links)).sort(order);
  return {
    title: `${sel.id} ${title}`,
    subtitle: `${node.kind} · ${plural(items.length, 'link')} to code`,
    source: node.loc ? { ...node.loc, excerpt: node.text ?? node.label, highlights: [] } : null,
    items,
    discarded: discardedOf(ix, (l) => l.from === sel.id),
  };
}
