// Code tree for the treemap (FR-019).
import type { Provenance } from '../model/graph.ts';
import { STRENGTH, type TraceIndex } from './trace-index.ts';

export type LinkState = Provenance | 'none';

export interface CodeNode {
  /** `dir:<path>` (the root is `dir:`) or `file:<path>` */
  id: string;
  kind: 'folder' | 'file';
  path: string;
  name: string;
  lines: number;
  state: LinkState;
  children: CodeNode[];
}

const rank = (s: LinkState) => (s === 'none' ? 0 : STRENGTH[s]);
const byName = (a: CodeNode, b: CodeNode) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0);

export function codeTree(ix: TraceIndex): CodeNode {
  const root: CodeNode = { id: 'dir:', kind: 'folder', path: '', name: '', lines: 0, state: 'none', children: [] };
  const dirs = new Map<string, CodeNode>([['', root]]);
  const dirFor = (path: string): CodeNode => {
    const found = dirs.get(path);
    if (found) return found;
    const slash = path.lastIndexOf('/');
    const parent = dirFor(slash < 0 ? '' : path.slice(0, slash));
    const node: CodeNode = { id: `dir:${path}`, kind: 'folder', path, name: path.slice(slash + 1), lines: 0, state: 'none', children: [] };
    parent.children.push(node);
    dirs.set(path, node);
    return node;
  };

  for (const f of ix.files) {
    const path = f.id.slice('file:'.length);
    const slash = path.lastIndexOf('/');
    let state: LinkState = 'none';
    for (const c of ix.chainsTo.get(f.id) ?? []) if (rank(c.provenance) > rank(state)) state = c.provenance;
    dirFor(slash < 0 ? '' : path.slice(0, slash)).children.push({
      id: f.id, kind: 'file', path, name: path.slice(slash + 1), lines: Number(f.attrs.lines ?? 0), state, children: [],
    });
  }

  const finish = (n: CodeNode) => {
    if (n.kind === 'file') return;
    n.children.forEach(finish);
    n.children.sort((a, b) => (a.kind === b.kind ? byName(a, b) : a.kind === 'folder' ? -1 : 1));
    n.lines = n.children.reduce((s, c) => s + c.lines, 0);
    n.state = n.children.reduce<LinkState>((s, c) => (rank(c.state) > rank(s) ? c.state : s), 'none');
  };
  finish(root);
  return root;
}

export function findCodeNode(root: CodeNode, path: string): CodeNode | null {
  if (path === '' || path === root.path) return root;
  for (const c of root.children) {
    if (c.path === path) return c;
    if (c.kind === 'folder' && path.startsWith(`${c.path}/`)) return findCodeNode(c, path);
  }
  return null;
}
