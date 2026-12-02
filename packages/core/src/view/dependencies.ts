// Dependency view of a folder, laid out by levels (research.md R12).
import type { TraceGraph } from '../model/graph.ts';

export interface DepNode {
  /** `dir:<path>`, `file:<path>`, `out:<path>` or `other` */
  id: string;
  kind: 'folder' | 'file' | 'outside' | 'other';
  path: string;
  name: string;
  /** 0 = uses nothing in the view; higher = builds on lower levels */
  level: number;
  /** Position within its level, from 0 */
  order: number;
  lines: number;
  cycle: boolean;
  /** For the "other" node: how many nodes it groups */
  members?: number;
}

export interface DepEdge {
  from: string;
  to: string;
  count: number;
  cycle: boolean;
  linkIds: string[];
}

export interface DependencyView {
  focus: string;
  nodes: DepNode[];
  edges: DepEdge[];
  levels: number;
}

const byName = (a: DepNode, b: DepNode) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0);
const SWEEPS = 4;

export function dependencyView(graph: TraceGraph, focus: string, opts: { maxNodes?: number } = {}): DependencyView {
  const maxNodes = opts.maxNodes ?? 60;
  const prefix = focus ? `${focus}/` : '';
  const focusParts = focus ? focus.split('/') : [];
  const lines = new Map(graph.nodes.filter((n) => n.kind === 'file').map((n) => [n.id.slice(5), Number(n.attrs.lines ?? 0)]));

  const nodes = new Map<string, DepNode>();
  const nodeFor = (path: string): DepNode => {
    let id: string;
    let kind: DepNode['kind'];
    let nodePath: string;
    if (path.startsWith(prefix)) {
      const rest = path.slice(prefix.length);
      const slash = rest.indexOf('/');
      kind = slash < 0 ? 'file' : 'folder';
      nodePath = slash < 0 ? path : prefix + rest.slice(0, slash);
      id = `${kind === 'file' ? 'file' : 'dir'}:${nodePath}`;
    } else {
      const parts = path.split('/');
      let common = 0;
      while (common < focusParts.length && parts[common] === focusParts[common]) common += 1;
      nodePath = parts.slice(0, common + 1).join('/');
      kind = 'outside';
      id = `out:${nodePath}`;
    }
    let n = nodes.get(id);
    if (!n) {
      n = { id, kind, path: nodePath, name: nodePath.slice(nodePath.lastIndexOf('/') + 1), level: 0, order: 0, lines: 0, cycle: false };
      nodes.set(id, n);
    }
    return n;
  };

  for (const [path, l] of lines) if (path.startsWith(prefix)) nodeFor(path).lines += l;

  const edgeMap = new Map<string, DepEdge>();
  for (const link of graph.links) {
    if (link.kind !== 'imports') continue;
    const from = link.from.slice(5);
    const to = link.to.slice(5);
    if (!from.startsWith(prefix) && !to.startsWith(prefix)) continue;
    const a = nodeFor(from);
    const b = nodeFor(to);
    if (a === b) continue;
    const key = `${a.id}\n${b.id}`;
    const e = edgeMap.get(key) ?? { from: a.id, to: b.id, count: 0, cycle: false, linkIds: [] };
    e.count += 1;
    e.linkIds.push(link.id);
    edgeMap.set(key, e);
  }
  for (const n of nodes.values()) {
    if (n.kind === 'outside') n.lines = [...lines].filter(([p]) => p === n.path || p.startsWith(`${n.path}/`)).reduce((s, [, l]) => s + l, 0);
  }

  let nodeList = [...nodes.values()];
  let edges = [...edgeMap.values()];

  // Cap: keep the most connected nodes, group the rest.
  if (nodeList.length > maxNodes) {
    const degree = new Map<string, number>();
    for (const e of edges) {
      degree.set(e.from, (degree.get(e.from) ?? 0) + e.count);
      degree.set(e.to, (degree.get(e.to) ?? 0) + e.count);
    }
    const ranked = [...nodeList].sort((a, b) => (degree.get(b.id) ?? 0) - (degree.get(a.id) ?? 0) || byName(a, b));
    const keep = new Set(ranked.slice(0, maxNodes - 1).map((n) => n.id));
    const grouped = ranked.slice(maxNodes - 1);
    const other: DepNode = {
      id: 'other', kind: 'other', path: '', name: `other (${grouped.length})`, level: 0, order: 0,
      lines: grouped.reduce((s, n) => s + n.lines, 0), cycle: false, members: grouped.length,
    };
    nodeList = [...ranked.slice(0, maxNodes - 1), other];
    const merged = new Map<string, DepEdge>();
    for (const e of edges) {
      const from = keep.has(e.from) ? e.from : 'other';
      const to = keep.has(e.to) ? e.to : 'other';
      if (from === to) continue;
      const m = merged.get(`${from}\n${to}`) ?? { from, to, count: 0, cycle: false, linkIds: [] };
      m.count += e.count;
      m.linkIds.push(...e.linkIds);
      merged.set(`${from}\n${to}`, m);
    }
    edges = [...merged.values()];
  }

  // Strongly connected components (Tarjan).
  const out = new Map<string, string[]>(nodeList.map((n) => [n.id, []]));
  for (const e of edges) out.get(e.from)!.push(e.to);
  const comp = new Map<string, number>();
  const index = new Map<string, number>();
  const low = new Map<string, number>();
  const stack: string[] = [];
  const onStack = new Set<string>();
  let counter = 0;
  let comps = 0;
  const strong = (v: string) => {
    index.set(v, counter);
    low.set(v, counter);
    counter += 1;
    stack.push(v);
    onStack.add(v);
    for (const w of out.get(v)!) {
      if (!index.has(w)) {
        strong(w);
        low.set(v, Math.min(low.get(v)!, low.get(w)!));
      } else if (onStack.has(w)) {
        low.set(v, Math.min(low.get(v)!, index.get(w)!));
      }
    }
    if (low.get(v) === index.get(v)) {
      let w: string;
      do {
        w = stack.pop()!;
        onStack.delete(w);
        comp.set(w, comps);
      } while (w !== v);
      comps += 1;
    }
  };
  for (const n of [...nodeList].sort(byName)) if (!index.has(n.id)) strong(n.id);

  const size = new Map<number, number>();
  for (const c of comp.values()) size.set(c, (size.get(c) ?? 0) + 1);
  for (const n of nodeList) n.cycle = size.get(comp.get(n.id)!)! > 1;
  for (const e of edges) e.cycle = comp.get(e.from) === comp.get(e.to);

  // Levels by longest path over the condensed graph.
  const compOut = new Map<number, Set<number>>();
  for (const e of edges) {
    const a = comp.get(e.from)!;
    const b = comp.get(e.to)!;
    if (a !== b) compOut.set(a, (compOut.get(a) ?? new Set()).add(b));
  }
  const compLevel = new Map<number, number>();
  const levelOf = (c: number): number => {
    const known = compLevel.get(c);
    if (known !== undefined) return known;
    let l = 0;
    for (const d of compOut.get(c) ?? []) l = Math.max(l, levelOf(d) + 1);
    compLevel.set(c, l);
    return l;
  };
  for (const n of nodeList) n.level = levelOf(comp.get(n.id)!);
  const levels = nodeList.length ? Math.max(...nodeList.map((n) => n.level)) + 1 : 0;

  // Order within levels: barycenter sweeps to reduce crossings.
  const byLevel: DepNode[][] = Array.from({ length: levels }, () => []);
  for (const n of [...nodeList].sort(byName)) byLevel[n.level]!.push(n);
  const neighbors = new Map<string, string[]>(nodeList.map((n) => [n.id, []]));
  for (const e of edges) {
    neighbors.get(e.from)!.push(e.to);
    neighbors.get(e.to)!.push(e.from);
  }
  const byId = new Map(nodeList.map((n) => [n.id, n]));
  const setOrder = (row: DepNode[]) => row.forEach((n, i) => (n.order = i));
  byLevel.forEach(setOrder);
  for (let s = 0; s < SWEEPS; s++) {
    const down = s % 2 === 0;
    const sequence = down ? [...byLevel.keys()].reverse() : [...byLevel.keys()];
    for (const l of sequence) {
      const ref = down ? l + 1 : l - 1;
      const row = byLevel[l]!;
      const score = new Map(
        row.map((n) => {
          const adj = neighbors.get(n.id)!.map((id) => byId.get(id)!).filter((m) => m.level === ref);
          return [n.id, adj.length ? adj.reduce((sum, m) => sum + m.order, 0) / adj.length : n.order];
        }),
      );
      row.sort((a, b) => score.get(a.id)! - score.get(b.id)! || a.order - b.order);
      setOrder(row);
    }
  }

  return { focus, nodes: nodeList, edges, levels };
}
