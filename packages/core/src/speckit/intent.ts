import type { Loc, Unparsed } from '../model/graph.ts';

/** The SDD steps an intent entry belongs to (feature 018). */
export type IntentStep = 'constitution' | 'specify' | 'clarify' | 'plan' | 'tasks' | 'implement' | 'review' | 'amend' | 'other';

export interface IntentEntry {
  /** `NNN/I1` for a feature, `project/I1` for the project */
  id: string;
  step: IntentStep;
  date?: string;
  text: string;
  /** Qualified node ids (`001/FR-005`), feature numbers (`002`) or principle numerals (`P-II`) */
  targets: string[];
  loc: Loc;
  excerpt: string;
}

const STEPS: IntentStep[] = ['constitution', 'specify', 'clarify', 'plan', 'tasks', 'implement', 'review', 'amend'];
const HEADING = /^#{2,3}\s+(.+?)\s*$/;
const ENTRY = /^\s*[-*]\s+\*\*(I\d+)\*\*\s*(?:\((\d{4}-\d{2}-\d{2})[^)]*\))?\s*:?\s*(.*?)\s*$/;
const ARROW = /\s*(?:→|->)\s*/;
const LOCAL = /^(US\d+|(?:FR|NFR|SC)-\d+(?:-\d+)?[A-Za-z]?|T\d+[A-Za-z]?)$/i;
const RANGE = /^((?:FR|NFR|SC|T)-?)(\d+)\s*(?:–|—|\.\.|-)\s*\1(\d+)$/i;

function expandTarget(raw: string, featureId: string | null): string[] {
  const t = raw.trim();
  if (!t) return [];
  if (/^P-[IVXLC]+$/i.test(t)) return [t.toUpperCase()];
  if (/^\d+$/.test(t)) return [t];
  if (/^\d+\/\S+$/.test(t)) {
    const [f, local] = t.split('/');
    return [`${f}/${local!.toUpperCase()}`];
  }
  const r = RANGE.exec(t);
  if (r) {
    const prefix = r[1]!.toUpperCase();
    const [from, to] = [Number(r[2]), Number(r[3])];
    const width = r[2]!.length;
    const ids: string[] = [];
    for (let n = from; n <= to && ids.length < 200; n++) ids.push(`${prefix}${String(n).padStart(width, '0')}`);
    return featureId ? ids.map((id) => `${featureId}/${id}`) : ids;
  }
  if (LOCAL.test(t)) return [featureId ? `${featureId}/${t.toUpperCase()}` : t.toUpperCase()];
  return [featureId ? `${featureId}/${t}` : t];
}

/** An intent.md (feature 018, FR-001): the user's contributions by SDD step, with the elements each motivated. */
export function parseIntent(path: string, text: string, featureId: string | null): { entries: IntentEntry[]; unparsed: Unparsed[] } {
  const entries: IntentEntry[] = [];
  const unparsed: Unparsed[] = [];
  const seen = new Set<string>();
  let step: IntentStep = 'other';
  text.split(/\r?\n/).forEach((raw, i) => {
    const h = HEADING.exec(raw);
    if (h) {
      const name = h[1]!.toLowerCase();
      step = STEPS.find((s) => name.startsWith(s)) ?? 'other';
      return;
    }
    const m = ENTRY.exec(raw);
    if (!m) return;
    const local = m[1]!;
    const loc = { path, line: i + 1 };
    if (seen.has(local)) {
      unparsed.push({ ...loc, text: raw.trim(), reason: `duplicate id ${local}` });
      return;
    }
    seen.add(local);
    const [body, list] = m[3]!.split(ARROW, 2) as [string, string | undefined];
    entries.push({
      id: `${featureId ?? 'project'}/${local}`,
      step,
      ...(m[2] ? { date: m[2] } : {}),
      text: body.trim(),
      targets: list ? list.split(',').flatMap((t) => expandTarget(t, featureId)) : [],
      loc,
      excerpt: raw.trim(),
    });
  });
  return { entries, unparsed };
}

const INPUT = /^\*\*Input\*\*\s*:\s*(?:User (?:description|request)\s*:\s*)?"?(.+?)"?\s*$/;
const QA = /^\s*[-*]\s+Q:\s*(.+?)\s*→\s*A:\s*(.+?)\s*$/;

/** Intent Spec Kit records in a spec.md (FR-003): the `**Input**` line and the answers under Clarifications. */
export function parseSpecIntent(path: string, text: string, featureId: string): IntentEntry[] {
  const out: IntentEntry[] = [];
  let inClar = false;
  let q = 0;
  text.split(/\r?\n/).forEach((raw, i) => {
    const loc = { path, line: i + 1 };
    const inp = INPUT.exec(raw);
    if (inp) {
      // The first Input line only; a template left in the file repeats it with "$ARGUMENTS".
      if (out.some((e) => e.id.endsWith('/I0')) || inp[1]!.includes('$ARGUMENTS')) return;
      out.push({ id: `${featureId}/I0`, step: 'specify', text: inp[1]!, targets: [], loc, excerpt: raw.trim() });
      return;
    }
    if (/^##\s/.test(raw)) inClar = /^##\s+Clarifications/i.test(raw);
    if (!inClar) return;
    const m = QA.exec(raw);
    if (m) out.push({ id: `${featureId}/Q${++q}`, step: 'clarify', text: `${m[1]} → ${m[2]}`, targets: [], loc, excerpt: raw.trim() });
  });
  return out;
}
