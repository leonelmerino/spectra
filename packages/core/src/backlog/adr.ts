import type { ComplianceStatus, TraceLink, TraceNode } from '../model/graph.ts';

const ADR_FILE = /(^|\/)adrs?\/(\d{3,5})-[^/]+$/i;
const TITLE = /^#\s+(?:ADR[-\s]*)?(\d{3,5})?\s*[.:—–-]?\s*(.+?)\.?\s*$/i;
const FIELD = (name: string) => new RegExp(`^\\s*\\*\\*${name}\\s*[.:]?\\*\\*\\s*[.:]?\\s*(.*?)\\s*$`, 'i');
const STATUS = FIELD('Status');
const RELATED = FIELD('Related(?: backlog)? items');
const ID = /\b([A-Za-z]+(?:-[A-Za-z]+)*-\d{3})(?!\d)/g;

/** A numbered file under a folder named `adr` (FR-006), with or without an extension; not the index. */
export function isAdrPath(path: string): boolean {
  const m = ADR_FILE.exec(path);
  return Boolean(m) && (!/\.[a-z]+$/i.test(path) || /\.md$/i.test(path));
}

export interface ParsedAdr {
  node: TraceNode;
  /** The item ids of its "Related backlog items" line */
  related: { ids: string[]; line: number; excerpt: string } | null;
}

/** An ADR as a principle: number, title and status (feature 016, FR-006). */
export function parseAdr(path: string, text: string): ParsedAdr | null {
  const fileNumber = ADR_FILE.exec(path)?.[2];
  const lines = text.replace(/\r\n?/g, '\n').split('\n');
  const t = lines.findIndex((l) => /^#\s/.test(l));
  const head = t >= 0 ? TITLE.exec(lines[t]!) : null;
  const numeral = head?.[1] ?? fileNumber;
  if (!numeral) return null;
  const name = head?.[2]?.trim() ?? path.slice(path.lastIndexOf('/') + 1);
  let status = '';
  let related: ParsedAdr['related'] = null;
  lines.forEach((l, i) => {
    const s = STATUS.exec(l);
    if (s && s[1] && !status) status = s[1].replace(/\*\*/g, '').trim();
    const r = RELATED.exec(l);
    if (r && !related) {
      // The value may follow on the next lines (a Markdown line break), up to a blank line.
      let value = r[1]!;
      for (let k = i + 1; !value && k < lines.length && lines[k]!.trim(); k += 1) value = [value, lines[k]!.trim()].filter(Boolean).join(' ');
      related = { ids: [...value.matchAll(ID)].map((m) => m[1]!.toUpperCase()), line: i + 1, excerpt: value ? `${l.trim()} ${r[1] ? '' : value}`.trim() : l.trim() };
    }
  });
  const word = /^(accepted|proposed|superseded|deprecated|rejected)\b/i.exec(status)?.[1];
  return {
    node: {
      id: `adr:${numeral}`, kind: 'principle', label: `ADR ${numeral}. ${name}`,
      loc: { path, line: t >= 0 ? t + 1 : 1 },
      attrs: { numeral, name, status: word ? word[0]!.toUpperCase() + word.slice(1).toLowerCase() : status, adr: true },
    },
    related,
  };
}

/** Accepted → pass, Proposed → deferred, Superseded (or deprecated, rejected) → deviation. */
export function adrStatus(status: string): ComplianceStatus {
  if (/^accepted/i.test(status)) return 'pass';
  if (/^proposed/i.test(status)) return 'deferred';
  if (/^(superseded|deprecated|rejected)/i.test(status)) return 'deviation';
  return 'other';
}

/** One `complies` link from each feature to each ADR naming one of its items (FR-006). Short ids (`B-002`) match by suffix. */
export function adrLinks(adrs: ParsedAdr[], stories: TraceNode[]): TraceLink[] {
  const links: TraceLink[] = [];
  for (const a of adrs) {
    if (!a.related) continue;
    const byFeature = new Map<string, string[]>();
    for (const id of a.related.ids) {
      for (const s of stories) {
        const item = String(s.attrs.itemId ?? '');
        if (item !== id && !item.endsWith(`-${id}`)) continue;
        const list = byFeature.get(s.featureId!) ?? [];
        if (!list.includes(item)) list.push(item);
        byFeature.set(s.featureId!, list);
      }
    }
    for (const [fid, items] of [...byFeature].sort(([x], [y]) => (x < y ? -1 : 1))) {
      links.push({
        id: `complies:feature:${fid}->${a.node.id}`, kind: 'complies', from: `feature:${fid}`, to: a.node.id,
        provenance: 'explicit', status: adrStatus(String(a.node.attrs.status)), matched: items,
        evidence: [{ path: a.node.loc!.path, line: a.related.line, excerpt: a.related.excerpt }],
      });
    }
  }
  return links;
}
