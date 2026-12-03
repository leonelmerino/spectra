import type { Feature, TraceLink, TraceNode, Unparsed } from '../model/graph.ts';
import { extractPaths } from '../speckit/tasks-parser.ts';

/** The fields of a GitHub issue that Spectra reads (feature 016). */
export interface Issue {
  number: number;
  title: string;
  state: 'open' | 'closed' | string;
  body: string | null;
  labels: ({ name: string } | string)[];
  pull_request?: unknown;
  sub_issues_summary?: { total: number };
}

/** Issues of a repository, with the sub-issues read for items, by parent number. */
export interface IssueData {
  issues: Issue[];
  subIssues: Record<string, number[]>;
  /** Whether issues were left unread (FR-008) */
  truncated: boolean;
}

export interface ParsedBacklog {
  features: Feature[];
  nodes: TraceNode[];
  links: TraceLink[];
  unparsed: Unparsed[];
  /** Virtual files `issues/<n>.md`, the evidence of every node */
  files: Map<string, string>;
}

const ITEM_ID = /^\s*([A-Za-z]+(?:-[A-Za-z]+)*-\d{3})(?!\d)([-_:.\s]*)(.*)$/s;
const USER_STORY = /^#{1,6}\s*User stor(?:y|ies)\s*:?\s*$/i;
const ACCEPTANCE = /^#{1,6}\s*Acceptance criteria\b/i;
const HEADING = /^#{1,6}\s/;
const CHECKBOX = /^\s*[-*]\s+\[( |x|X)\]\s+(.*\S)\s*$/;
const EPIC_LINE = /\bEpic\s+([A-Za-z0-9-]*?EP\s*(\d+))\s*[:—–-]\s*([^\n·|]+?)\s*$/im;
const PRIORITY: Record<string, string> = { must: 'P1', should: 'P2', could: 'P3', wont: 'P4', "won't": 'P4' };

/** Leading item id of an issue title, upper-cased; `attached` when the rest follows without a space (`MET-B-014-task-001`). */
export function splitItemId(title: string): { id: string; rest: string; attached: boolean } | null {
  const m = ITEM_ID.exec(title);
  if (!m) return null;
  const sep = m[2]!;
  const rest = m[3]!.trim();
  if (!sep && rest) return null;
  return { id: m[1]!.toUpperCase(), rest, attached: sep.length > 0 && !/\s/.test(sep) && rest.length > 0 };
}

export const issuePath = (n: number) => `issues/${n}.md`;

/** An issue as a Markdown file: its title as a heading, a blank line, its body. Body line i is file line i + 3. */
export function issueText(issue: Issue): string {
  return `# ${issue.title}\n\n${(issue.body ?? '').replace(/\r\n?/g, '\n')}`;
}

const labelNames = (i: Issue) => i.labels.map((l) => (typeof l === 'string' ? l : l.name));
const bodyLines = (i: Issue) => (i.body ?? '').replace(/\r\n?/g, '\n').split('\n');
const hasUserStory = (i: Issue) => bodyLines(i).some((l) => USER_STORY.test(l));
const isPull = (i: Issue) => i.pull_request !== undefined;

/** Backlog items: issues titled with an id, not attached to more text, with a user story; the oldest per id (FR-002). */
function findItems(issues: Issue[]): Map<string, Issue> {
  const items = new Map<string, Issue>();
  for (const i of [...issues].filter((x) => !isPull(x)).sort((a, b) => a.number - b.number)) {
    const s = splitItemId(i.title);
    if (s && !s.attached && !items.has(s.id) && hasUserStory(i)) items.set(s.id, i);
  }
  return items;
}

/** Item numbers whose sub-issues are not all found by title, so they must be read through the API (FR-008). */
export function itemsNeedingSubIssues(issues: Issue[]): number[] {
  const items = findItems(issues);
  const itemNumbers = new Set([...items.values()].map((i) => i.number));
  const named = new Map<string, number>();
  for (const i of issues) {
    if (isPull(i) || itemNumbers.has(i.number)) continue;
    const s = splitItemId(i.title);
    if (s && items.has(s.id)) named.set(s.id, (named.get(s.id) ?? 0) + 1);
  }
  return [...items]
    .filter(([id, i]) => (i.sub_issues_summary?.total ?? 0) > (named.get(id) ?? 0))
    .map(([, i]) => i.number)
    .sort((a, b) => a - b);
}

function epicOf(i: Issue): { key: string; number: number; title: string | null } | null {
  const line = EPIC_LINE.exec(i.body ?? '');
  const label = labelNames(i)
    .map((l) => /^epic:\s*(.+)$/i.exec(l)?.[1]?.trim())
    .find(Boolean);
  const key = label ?? line?.[1];
  const num = key ? /(\d+)\s*$/.exec(key)?.[1] : undefined;
  if (!key || num === undefined) return null;
  const sameEpic = line && line[2] === num;
  return { key, number: Number(num), title: sameEpic ? line[3]!.trim() : null };
}

/** The first paragraph after a heading matching `re`, with its file line. */
function paragraphAfter(lines: string[], re: RegExp): { text: string; line: number } | null {
  const h = lines.findIndex((l) => re.test(l));
  if (h < 0) return null;
  let start = h + 1;
  while (start < lines.length && !lines[start]!.trim()) start += 1;
  if (start >= lines.length || HEADING.test(lines[start]!)) return null;
  const parts: string[] = [];
  for (let k = start; k < lines.length && lines[k]!.trim() && !HEADING.test(lines[k]!); k += 1) parts.push(lines[k]!.trim());
  return { text: parts.join(' '), line: start + 3 };
}

function criteria(lines: string[]): { text: string; done: boolean; line: number }[] {
  const h = lines.findIndex((l) => ACCEPTANCE.test(l));
  if (h < 0) return [];
  const out: { text: string; done: boolean; line: number }[] = [];
  for (let k = h + 1; k < lines.length && !HEADING.test(lines[k]!); k += 1) {
    const m = CHECKBOX.exec(lines[k]!);
    if (m) out.push({ text: m[2]!, done: m[1] !== ' ', line: k + 3 });
  }
  return out;
}

const pad = (n: number) => String(n).padStart(3, '0');

/** Epics, backlog items, acceptance criteria and work issues from GitHub issues (feature 016, FR-002–FR-005). */
export function parseBacklog(issues: Issue[], subIssues: Record<string, number[]> = {}): ParsedBacklog {
  const items = findItems(issues);
  const itemNumbers = new Set([...items.values()].map((i) => i.number));
  const files = new Map<string, string>();
  const nodes: TraceNode[] = [];
  const links: TraceLink[] = [];
  const unparsed: Unparsed[] = [];
  const features = new Map<string, Feature>();
  const featureOf = new Map<string, string>();

  for (const [id, issue] of [...items].sort(([, a], [, b]) => a.number - b.number)) {
    const epic = epicOf(issue);
    const fid = epic ? pad(epic.number) : '000';
    const f = features.get(fid) ?? { id: fid, dir: epic ? `epics/${epic.key}` : 'epics/none', title: epic ? `Epic ${epic.key}` : 'No epic', artifacts: { spec: null, tasks: null } };
    if (epic?.title && f.title === `Epic ${epic.key}`) f.title = epic.title;
    features.set(fid, f);
    featureOf.set(id, fid);
  }

  // Work issues per item: sub-issues first, then titles starting with the item's id.
  const parentOf = new Map<number, string>();
  for (const [id, issue] of items) for (const n of subIssues[String(issue.number)] ?? []) if (!itemNumbers.has(n)) parentOf.set(n, id);
  const work = new Map<string, Issue[]>();
  const orphans: Issue[] = [];
  for (const i of issues) {
    if (isPull(i) || itemNumbers.has(i.number)) continue;
    const s = splitItemId(i.title);
    const parent = parentOf.get(i.number) ?? (s && items.has(s.id) && s.rest ? s.id : null);
    if (parent) {
      work.set(parent, [...(work.get(parent) ?? []), i]);
    } else if (s) {
      orphans.push(i);
    }
  }

  const task = (fid: string, w: Issue, storyRef: string | null): TraceNode => {
    const wpath = issuePath(w.number);
    files.set(wpath, issueText(w));
    const s = splitItemId(w.title);
    return {
      id: `${fid}/#${w.number}`, kind: 'task', featureId: fid, label: `#${w.number}`,
      text: s?.rest || w.title.trim(),
      loc: { path: wpath, line: 1 },
      attrs: { done: w.state === 'closed', parallel: false, storyRef, paths: extractPaths(`${w.title}\n${w.body ?? ''}`), phase: null, issue: w.number },
    };
  };

  for (const [id, issue] of [...items].sort(([, a], [, b]) => a.number - b.number)) {
    const fid = featureOf.get(id)!;
    const path = issuePath(issue.number);
    files.set(path, issueText(issue));
    const lines = bodyLines(issue);
    const story = paragraphAfter(lines, USER_STORY);
    const prio = labelNames(issue)
      .map((l) => /^prio(?:rity)?:\s*(.+)$/i.exec(l)?.[1]?.trim().toLowerCase())
      .find(Boolean);
    const storyId = `${fid}/${id}`;
    nodes.push({
      id: storyId, kind: 'story', featureId: fid,
      label: splitItemId(issue.title)!.rest || id,
      text: story?.text ?? issue.title,
      loc: { path, line: story?.line ?? 1 },
      attrs: { priority: prio ? (PRIORITY[prio] ?? null) : null, number: issue.number, itemId: id, issue: issue.number, done: issue.state === 'closed' },
    });
    criteria(lines).forEach((c, k) => {
      const local = `${id}-AC${k + 1}`;
      const reqId = `${fid}/${local}`;
      nodes.push({
        id: reqId, kind: 'requirement', featureId: fid, label: `${id} AC${k + 1}`, text: c.text,
        loc: { path, line: c.line },
        attrs: { nonFunctional: false, done: c.done, issue: issue.number, itemId: id },
      });
      links.push({
        id: `refines:${reqId}->${storyId}`, kind: 'refines', from: reqId, to: storyId, provenance: 'explicit',
        evidence: [{ path, line: c.line, excerpt: c.text }],
      });
    });
    for (const w of (work.get(id) ?? []).sort((a, b) => a.number - b.number)) nodes.push(task(fid, w, id));
  }

  // Development work outside the backlog (FR-005a): ids that are no item's, as tasks of feature 000 with no story.
  if (orphans.length && !features.has('000')) features.set('000', { id: '000', dir: 'epics/none', title: 'No epic', artifacts: { spec: null, tasks: null } });
  for (const w of orphans.sort((a, b) => a.number - b.number)) nodes.push(task('000', w, null));

  return { features: [...features.values()].sort((a, b) => (a.id < b.id ? -1 : 1)), nodes, links, unparsed, files };
}
