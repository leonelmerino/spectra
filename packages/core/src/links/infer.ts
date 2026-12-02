// Inferred links by name matching (research.md R4).
import type { TraceLink, TraceNode } from '../model/graph.ts';
import { codeRouteTerms, fileTerms, specTerms, words } from './terms.ts';

/** Minimum confidence for an inferred link. */
export const THETA = 0.35;
/** A file must score at least this fraction of the element's best file. */
export const RELATIVE = 0.7;
/** Minimum cosine similarity for assigning a requirement to a story, and the lead it needs over the runner-up. */
export const ASSIGN_MIN = 0.2;
export const MARGIN = 0.1;
const MAX_LINKS_PER_ELEMENT = 12;
const MAX_MATCHED = 6;

export interface CodeText {
  path: string;
  content: string;
}

const idfOf = (n: number, df: number) => Math.log(1 + n / df);

function elementText(node: TraceNode, nodes: TraceNode[]): string {
  if (node.kind !== 'story') return node.text ?? node.label;
  const scenarios = nodes.filter((n) => n.kind === 'scenario' && n.id.startsWith(`${node.id}/`)).map((n) => n.text ?? '');
  return [node.text ?? node.label, ...scenarios].join('. ');
}

function codeEvidenceLine(file: CodeText, matched: string[]): { line: number; excerpt: string } {
  const lines = file.content.split(/\r?\n/);
  for (const term of matched) {
    const i = lines.findIndex((l) => (term.startsWith('route:') ? codeRouteTerms(l) : words(l)).includes(term));
    if (i >= 0) return { line: i + 1, excerpt: lines[i]!.trim() };
  }
  return { line: 1, excerpt: file.path };
}

/** `traces` (requirement/criterion/story → file) and `refines` (requirement/criterion → story) links. */
export interface InferOptions {
  theta?: number;
  relative?: number;
}

export interface NameScore {
  path: string;
  score: number;
  /** score / the element's maximum achievable score (research.md R4) */
  confidence: number;
  /** shared terms, most contributing first */
  matched: string[];
}

interface Scoring {
  files: { file: CodeText; terms: Map<string, number> }[];
  df: Map<string, number>;
  maxWeight: Map<string, number>;
  n: number;
  elements: TraceNode[];
  termsOf: Map<string, Map<string, number>>;
}

function prepare(nodes: TraceNode[], code: CodeText[]): Scoring {
  const files = code.map((f) => ({ file: f, terms: fileTerms(f.path, f.content) }));
  const df = new Map<string, number>();
  const maxWeight = new Map<string, number>();
  for (const { terms } of files) {
    for (const [t, w] of terms) {
      df.set(t, (df.get(t) ?? 0) + 1);
      maxWeight.set(t, Math.max(w, maxWeight.get(t) ?? 0));
    }
  }
  const elements = nodes.filter((x) => (x.kind === 'requirement' || x.kind === 'criterion' || x.kind === 'story') && x.loc);
  const termsOf = new Map(elements.map((e) => [e.id, specTerms(elementText(e, nodes))]));
  return { files, df, maxWeight, n: files.length, elements, termsOf };
}

function scoreElement(sc: Scoring, e: TraceNode): (NameScore & { file: CodeText })[] {
  const et = sc.termsOf.get(e.id)!;
  let max = 0;
  for (const [t, w] of et) if (sc.df.get(t)) max += w * sc.maxWeight.get(t)! * idfOf(sc.n, sc.df.get(t)!);
  if (max === 0) return [];
  return sc.files
    .map(({ file, terms }) => {
      const contrib: [string, number][] = [];
      for (const [t, w] of et) {
        const wf = terms.get(t);
        if (wf) contrib.push([t, w * wf * idfOf(sc.n, sc.df.get(t)!)]);
      }
      const score = contrib.reduce((s, [, c]) => s + c, 0);
      contrib.sort((a, b) => b[1] - a[1]);
      return { file, path: file.path, score, confidence: Math.min(1, score / max), matched: contrib.slice(0, MAX_MATCHED).map(([t]) => t) };
    })
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score);
}

/** Name-matching scores of every file that shares names with each story, requirement and criterion (feature 002 candidates). */
export function nameScores(nodes: TraceNode[], code: CodeText[]): Map<string, NameScore[]> {
  const sc = prepare(nodes, code);
  return new Map(sc.elements.map((e) => [e.id, scoreElement(sc, e).map(({ file: _f, ...rest }) => rest)]));
}

export function inferLinks(nodes: TraceNode[], code: CodeText[], opts: InferOptions = {}): { links: TraceLink[] } {
  const theta = opts.theta ?? THETA;
  const relative = opts.relative ?? RELATIVE;
  const links: TraceLink[] = [];
  const sc = prepare(nodes, code);
  const { elements, termsOf } = sc;

  for (const e of elements) {
    const scored = scoreElement(sc, e);
    const best = scored[0]?.score ?? 0;
    for (const s of scored.slice(0, MAX_LINKS_PER_ELEMENT)) {
      if (s.confidence < theta || s.score < relative * best) continue;
      const to = `file:${s.path}`;
      links.push({
        id: `traces:${e.id}->${to}`,
        kind: 'traces',
        from: e.id,
        to,
        provenance: 'inferred',
        method: 'names',
        confidence: Math.round(s.confidence * 100) / 100,
        matched: s.matched,
        evidence: [
          { ...e.loc!, excerpt: e.text ?? e.label },
          { path: s.path, ...codeEvidenceLine(s.file, s.matched) },
        ],
      });
    }
  }

  // refines: cosine similarity of tf-idf vectors between a requirement or criterion and each story of its feature.
  const byFeature = new Map<string, TraceNode[]>();
  for (const s of elements) if (s.kind === 'story') byFeature.set(s.featureId!, [...(byFeature.get(s.featureId!) ?? []), s]);
  for (const e of elements) {
    if (e.kind === 'story') continue;
    const stories = byFeature.get(e.featureId!) ?? [];
    if (!stories.length) continue;
    const sdf = new Map<string, number>();
    for (const s of stories) for (const t of termsOf.get(s.id)!.keys()) sdf.set(t, (sdf.get(t) ?? 0) + 1);
    const vec = (terms: Map<string, number>) =>
      new Map([...terms].filter(([t]) => sdf.has(t)).map(([t, w]) => [t, w * idfOf(stories.length, sdf.get(t)!)]));
    const norm = (v: Map<string, number>) => Math.sqrt([...v.values()].reduce((s, x) => s + x * x, 0));
    const ev = vec(termsOf.get(e.id)!);
    const en = norm(ev);
    if (en === 0) continue;
    const sims = stories
      .map((s) => {
        const sv = vec(termsOf.get(s.id)!);
        let dot = 0;
        const shared: [string, number][] = [];
        for (const [t, x] of ev) {
          const y = sv.get(t);
          if (y) {
            dot += x * y;
            shared.push([t, x * y]);
          }
        }
        return { story: s, sim: dot / (en * norm(sv) || 1), shared };
      })
      .sort((a, b) => b.sim - a.sim);
    const [first, second] = sims;
    if (!first || first.sim < ASSIGN_MIN || (second && first.sim - second.sim < MARGIN)) continue;
    links.push({
      id: `refines:${e.id}->${first.story.id}`,
      kind: 'refines',
      from: e.id,
      to: first.story.id,
      provenance: 'inferred',
      confidence: Math.round(first.sim * 100) / 100,
      matched: first.shared.sort((a, b) => b[1] - a[1]).slice(0, MAX_MATCHED).map(([t]) => t),
      evidence: [
        { ...e.loc!, excerpt: e.text ?? e.label },
        { ...first.story.loc!, excerpt: first.story.label },
      ],
    });
  }
  return { links };
}
