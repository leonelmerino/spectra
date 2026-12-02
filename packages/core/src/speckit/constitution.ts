// Constitution principles (research.md R14, FR-024).
import type { TraceNode, Unparsed } from '../model/graph.ts';

export const CONSTITUTION_PATH = '.specify/memory/constitution.md';

const PRINCIPLE = /^###\s+([IVXLC]+)\.\s+(.+?)\s*$/;

export const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

export function parseConstitution(path: string, text: string): { nodes: TraceNode[]; unparsed: Unparsed[] } {
  const nodes: TraceNode[] = [];
  const unparsed: Unparsed[] = [];
  let inside = false;
  let current: { node: TraceNode; body: string[] } | null = null;
  const close = () => {
    if (current) current.node.text = current.body.join(' ').trim();
    current = null;
  };

  text.split(/\r?\n/).forEach((raw, i) => {
    const line = i + 1;
    if (raw.startsWith('## ')) {
      close();
      inside = /principles/i.test(raw);
      return;
    }
    if (!inside) return;
    if (raw.startsWith('### ')) {
      close();
      const m = PRINCIPLE.exec(raw);
      if (!m) {
        unparsed.push({ path, line, text: raw.trim(), reason: 'principle heading without a roman numeral' });
        return;
      }
      const name = m[2]!.replace(/\s*\(NON-NEGOTIABLE\)\s*$/i, '').trim();
      const node: TraceNode = {
        id: `principle:${slugify(name)}`, kind: 'principle', label: `${m[1]}. ${name}`, loc: { path, line },
        attrs: { numeral: m[1], name },
      };
      nodes.push(node);
      current = { node, body: [] };
      return;
    }
    const body = raw.trim();
    if (current && body && !body.startsWith('<!--')) (current as { body: string[] }).body.push(body);
  });
  close();
  return { nodes, unparsed };
}
