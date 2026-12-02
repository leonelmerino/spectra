// Constitution Check tables in plan.md → complies links (research.md R14, FR-025).
import type { ComplianceStatus, Loc, TraceLink, TraceNode } from '../model/graph.ts';

const STOP = new Set(['the', 'and', 'with', 'over', 'for', 'its', 'are', 'not', 'all', 'any', 'per']);
const NUMERAL = /^\s*([IVXLC]+)\.\s*(.*)$/;
const MATCH_MIN = 0.5;

export function normalizeStatus(cell: string): ComplianceStatus {
  const c = cell.toLowerCase();
  if (c.includes('fail')) return 'fail';
  if (c.includes('deviation')) return 'deviation';
  if (c.includes('deferred')) return 'deferred';
  if (c.includes('simplified')) return 'simplified';
  if (c.includes('pass') && c.includes('note')) return 'pass-with-note';
  if (c.includes('pass') || cell.includes('✅')) return 'pass';
  return 'other';
}

const clean = (s: string) => s.replace(/\*\*|__|`/g, '').trim();

/** Significant words of a principle name, without its numeral (R14). */
export function principleWords(text: string): Set<string> {
  let t = clean(text);
  const m = NUMERAL.exec(t);
  if (m) t = m[2]!;
  return new Set((t.toLowerCase().match(/[a-z]+/g) ?? []).filter((w) => w.length >= 3 && !STOP.has(w)));
}

export interface CheckResult {
  links: TraceLink[];
  stale: { text: string; loc: Loc }[];
  /** Rows that are constraints, not principles (e.g. "Tech: SQLite only") */
  other: string[];
}

/** Reads the first table after a "Constitution Check" heading; null when the plan has none. */
export function parseConstitutionCheck(path: string, text: string, featureId: string, principles: TraceNode[]): CheckResult | null {
  const lines = text.split(/\r?\n/);
  const start = lines.findIndex((l) => l.startsWith('#') && /constitution check/i.test(l));
  if (start < 0) return null;
  let i = start + 1;
  while (i < lines.length && !lines[i]!.startsWith('|')) {
    if (lines[i]!.startsWith('#')) return null;
    i += 1;
  }
  const rows: { cells: string[]; line: number; raw: string }[] = [];
  while (i < lines.length && lines[i]!.startsWith('|')) {
    rows.push({ cells: lines[i]!.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim()), line: i + 1, raw: lines[i]!.trim() });
    i += 1;
  }
  if (rows.length < 2) return null;
  const header = rows[0]!.cells;
  const found = header.findIndex((h) => /status/i.test(h));
  const statusCol = found >= 0 ? found : header.length - 1;

  const candidates = principles.map((p) => ({ p, words: principleWords(String(p.attrs.name ?? p.label)), numeral: String(p.attrs.numeral ?? '') }));
  const result: CheckResult = { links: [], stale: [], other: [] };
  const linked = new Set<string>();
  for (const row of rows.slice(2)) {
    const label = clean(row.cells[0] ?? '');
    const words = principleWords(label);
    const numeral = NUMERAL.exec(label)?.[1];
    let best: (typeof candidates)[number] | null = null;
    let score = 0;
    for (const c of candidates) {
      if (!words.size || !c.words.size) continue;
      let shared = 0;
      for (const w of words) if (c.words.has(w)) shared += 1;
      const s = shared / Math.min(words.size, c.words.size);
      if (s > score || (s === score && s > 0 && numeral === c.numeral)) {
        best = c;
        score = s;
      }
    }
    if (best && score >= MATCH_MIN) {
      if (linked.has(best.p.id)) continue;
      linked.add(best.p.id);
      result.links.push({
        id: `complies:feature:${featureId}->${best.p.id}`, kind: 'complies', from: `feature:${featureId}`, to: best.p.id,
        provenance: 'explicit', status: normalizeStatus(row.cells[statusCol] ?? ''), matched: [label],
        evidence: [{ path, line: row.line, excerpt: row.raw }],
      });
    } else if (numeral) {
      result.stale.push({ text: label, loc: { path, line: row.line } });
    } else {
      result.other.push(label);
    }
  }
  return result;
}
