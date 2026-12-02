// Graph → AI requests (research.md R3, data-model.md "AiRequest").
import { nameScores } from '../links/infer.ts';
import { codeRouteTerms, words } from '../links/terms.ts';
import type { Loc, TraceGraph, TraceNode } from '../model/graph.ts';
import { hashInput } from './hash.ts';
import { estimateRequest, type Estimate } from './pricing.ts';
import { renderUser, SYSTEM_PROMPT } from './prompt.ts';

export interface AiElement {
  shortId: string;
  nodeId: string;
  kind: 'story' | 'requirement' | 'criterion';
  /** Local id: "US1", "FR-010", "SC-002" */
  label: string;
  text: string;
  loc: Loc;
}

export interface AiCandidate {
  shortId: string;
  path: string;
  nameScore: number;
  fromTasks: boolean;
  lines: number;
  excerpt: { line: number; text: string }[];
}

export interface AiRequest {
  featureId: string;
  storyId: string | null;
  model: string;
  elements: AiElement[];
  candidates: AiCandidate[];
  nameLinks: { element: string; file: string }[];
  system: string;
  user: string;
  hash: string;
  estimate: Estimate;
}

export interface BuildOptions {
  model: string;
  /** Features in scope; null or absent = all */
  featureIds?: string[] | null;
  perElement?: number;
  maxCandidates?: number;
  groupSize?: number;
}

const WHOLE_FILE = 120;
const HEAD = 15;
const AROUND = 3;
const MAX_EXCERPT = 80;
const MAX_SCENARIOS = 3;
const READ_CONCURRENCY = 16;

const local = (id: string) => id.slice(id.indexOf('/') + 1);
const priorityRank = (n: TraceNode) => Number(String(n.attrs.priority ?? 'P99').slice(1)) || 99;

async function readAll(paths: string[], read: (p: string) => Promise<string>): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  let next = 0;
  const worker = async () => {
    while (next < paths.length) {
      const p = paths[next++]!;
      out.set(p, await read(p));
    }
  };
  await Promise.all(Array.from({ length: Math.min(READ_CONCURRENCY, paths.length) }, worker));
  return out;
}

function excerptOf(text: string, matched: Set<string>): { lines: number; excerpt: { line: number; text: string }[] } {
  const lines = text.split(/\r?\n/);
  if (lines.at(-1) === '') lines.pop();
  if (lines.length <= WHOLE_FILE) return { lines: lines.length, excerpt: lines.map((t, i) => ({ line: i + 1, text: t })) };
  const keep = new Set<number>();
  for (let i = 0; i < HEAD; i++) keep.add(i);
  lines.forEach((l, i) => {
    const terms = [...words(l), ...codeRouteTerms(l)];
    if (!terms.some((t) => matched.has(t))) return;
    for (let j = Math.max(0, i - AROUND); j <= Math.min(lines.length - 1, i + AROUND); j++) keep.add(j);
  });
  const picked = [...keep].sort((a, b) => a - b).slice(0, MAX_EXCERPT);
  return { lines: lines.length, excerpt: picked.map((i) => ({ line: i + 1, text: lines[i]! })) };
}

/** Builds one request per story (with its assigned requirements and criteria) and groups of unassigned elements. */
export async function buildAiRequests(graph: TraceGraph, read: (path: string) => Promise<string>, opts: BuildOptions): Promise<AiRequest[]> {
  const perElement = opts.perElement ?? 8;
  const maxCandidates = opts.maxCandidates ?? 24;
  const groupSize = opts.groupSize ?? 8;
  const scope = opts.featureIds ? new Set(opts.featureIds) : null;
  const features = graph.features.filter((f) => !scope || scope.has(f.id));
  if (!features.length) return [];

  const codePaths = graph.nodes.filter((n) => n.kind === 'file').map((n) => n.id.slice('file:'.length));
  const contents = await readAll(codePaths, read);
  const scores = nameScores(graph.nodes, codePaths.map((p) => ({ path: p, content: contents.get(p) ?? '' })));
  const out = (id: string, kind: string) => graph.links.filter((l) => l.from === id && l.kind === kind);
  const storyText = (s: TraceNode) => {
    const scen = graph.nodes.filter((n) => n.kind === 'scenario' && n.id.startsWith(`${s.id}/`)).slice(0, MAX_SCENARIOS);
    return [s.label, ...scen.map((x) => x.text ?? '')].join(' ');
  };

  const requests: AiRequest[] = [];
  for (const f of features) {
    const mine = graph.nodes.filter((n) => n.featureId === f.id);
    const stories = mine.filter((n) => n.kind === 'story').sort((a, b) => priorityRank(a) - priorityRank(b) || Number(a.attrs.number) - Number(b.attrs.number));
    const items = [...mine.filter((n) => n.kind === 'requirement'), ...mine.filter((n) => n.kind === 'criterion')];
    const storyIds = new Set(stories.map((s) => s.id));
    const assigned = new Map(items.map((n) => [n.id, out(n.id, 'refines').find((l) => storyIds.has(l.to))?.to ?? null]));
    const taskFiles = (storyId: string) =>
      mine
        .filter((t) => t.kind === 'task' && out(t.id, 'implements').some((l) => l.to === storyId))
        .flatMap((t) => out(t.id, 'touches').map((l) => l.to.slice('file:'.length)));

    const groups: { story: TraceNode | null; nodes: TraceNode[] }[] = stories.map((s) => ({ story: s, nodes: [s, ...items.filter((i) => assigned.get(i.id) === s.id)] }));
    const unassigned = items.filter((i) => !assigned.get(i.id));
    for (let i = 0; i < unassigned.length; i += groupSize) groups.push({ story: null, nodes: unassigned.slice(i, i + groupSize) });

    for (const g of groups) {
      const pool = new Map<string, { score: number; fromTasks: boolean; matched: Set<string> }>();
      const add = (path: string, score: number, fromTasks: boolean, matched: string[]) => {
        const p = pool.get(path) ?? { score: 0, fromTasks: false, matched: new Set<string>() };
        p.score = Math.max(p.score, score);
        p.fromTasks ||= fromTasks;
        for (const m of matched) p.matched.add(m);
        pool.set(path, p);
      };
      for (const n of g.nodes) for (const s of (scores.get(n.id) ?? []).slice(0, perElement)) add(s.path, s.score, false, s.matched);
      if (g.story) for (const p of taskFiles(g.story.id)) if (contents.has(p)) add(p, 0, true, []);
      if (!pool.size) continue;

      const chosen = [...pool]
        .sort(([, a], [, b]) => Number(b.fromTasks) - Number(a.fromTasks) || b.score - a.score)
        .slice(0, maxCandidates)
        .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
      const candidates: AiCandidate[] = chosen.map(([path, p], i) => ({
        shortId: `F${i + 1}`, path, nameScore: p.score, fromTasks: p.fromTasks, ...excerptOf(contents.get(path) ?? '', p.matched),
      }));
      const elements: AiElement[] = g.nodes.map((n, i) => ({
        shortId: `E${i + 1}`, nodeId: n.id, kind: n.kind as AiElement['kind'], label: local(n.id),
        text: n.kind === 'story' ? storyText(n) : (n.text ?? n.label), loc: n.loc!,
      }));
      const fileShort = new Map(candidates.map((c) => [`file:${c.path}`, c.shortId]));
      const nameLinks = elements.flatMap((e) =>
        out(e.nodeId, 'traces')
          .filter((l) => l.method !== 'ai' && !l.discarded && fileShort.has(l.to))
          .map((l) => ({ element: e.shortId, file: fileShort.get(l.to)! })),
      );
      const user = renderUser({
        feature: { id: f.id, title: f.title },
        story: g.story ? { label: local(g.story.id), title: g.story.label } : null,
        elements, candidates, nameLinks,
      });
      requests.push({
        featureId: f.id, storyId: g.story?.id ?? null, model: opts.model, elements, candidates, nameLinks,
        system: SYSTEM_PROMPT, user, hash: await hashInput(opts.model, SYSTEM_PROMPT, user),
        estimate: estimateRequest(opts.model, SYSTEM_PROMPT, user, elements.length),
      });
    }
  }
  return requests;
}
