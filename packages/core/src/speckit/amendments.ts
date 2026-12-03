import type { Loc, Unparsed } from '../model/graph.ts';

export type ChangeOp = 'modifies' | 'removes' | 'withdraws';

export interface Amendment {
  op: ChangeOp;
  /** A node id (`001/FR-005`) or a feature number (`002`) */
  target: string;
  reason: string;
  loc: Loc;
  text: string;
}

const SECTION = /^(#{1,3})\s+Amendments\s*$/i;
const HEADING = /^(#{1,6})\s/;
const ITEM = /^\s*[-*]\s+\S/;
const LINE = /^\s*[-*]\s+\**\s*(MODIFIES|REMOVES|WITHDRAWS)\s+(\d+(?:\/[A-Za-z0-9#.-]+)?)\s*\**\s*(?:[:.—–-]\s*)?\**\s*(.*?)\s*$/i;

/** The `## Amendments` section of a spec.md (feature 017, FR-001): what this feature changes in earlier ones. */
export function parseAmendments(path: string, text: string): { amendments: Amendment[]; unparsed: Unparsed[] } {
  const amendments: Amendment[] = [];
  const unparsed: Unparsed[] = [];
  let level = 0;
  text.split(/\r?\n/).forEach((raw, i) => {
    const s = SECTION.exec(raw);
    if (s) {
      level = s[1]!.length;
      return;
    }
    const h = HEADING.exec(raw);
    if (h && h[1]!.length <= level) level = 0;
    if (!level || !ITEM.test(raw)) return;
    const m = LINE.exec(raw);
    if (!m) {
      unparsed.push({ path, line: i + 1, text: raw.trim(), reason: 'amendment without MODIFIES, REMOVES or WITHDRAWS and a target' });
      return;
    }
    const [feature, local] = m[2]!.split('/');
    amendments.push({
      op: m[1]!.toLowerCase() as ChangeOp,
      target: local ? `${feature}/${local.toUpperCase()}` : feature!,
      reason: m[3]!.replace(/\*\*/g, '').trim(),
      loc: { path, line: i + 1 },
      text: raw.trim(),
    });
  });
  return { amendments, unparsed };
}
