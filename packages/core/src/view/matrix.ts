// TraceGraph → MatrixView (data-model.md, "MatrixView").
import type { Provenance, TraceGraph, TraceLink, TraceNode } from '../model/graph.ts';
import { meetsConfidence } from './trace-index.ts';

export interface MatrixOptions {
  /** Folder paths whose contents are shown as separate columns. */
  expanded: ReadonlySet<string>;
  /** Provenances whose chains are kept. */
  provenance: ReadonlySet<Provenance>;
  /** Inferred links below this confidence are ignored (feature 010) */
  minConfidence?: number;
}

export interface MatrixRow {
  id: string;
  nodeId: string | null;
  kind: 'story' | 'requirement' | 'criterion' | 'group';
  /** Short id, e.g. "US1", "FR-003", or the group name */
  label: string;
  /** Story title or requirement text */
  title: string;
  depth: number;
  parentId?: string;
  gap: boolean;
}

export interface MatrixColumn {
  id: string;
  path: string;
  kind: 'folder' | 'file';
  depth: number;
  collapsed: boolean;
  gap: boolean;
  /** Code files at or below this column */
  childCount: number;
}

export interface MatrixCell {
  rowId: string;
  columnId: string;
  provenance: Provenance;
  confidence?: number;
  linkIds: string[];
}

export interface MatrixView {
  featureId: string;
  rows: MatrixRow[];
  columns: MatrixColumn[];
  cells: MatrixCell[];
}

interface Chain {
  file: string;
  provenance: Provenance;
  confidence?: number;
  linkIds: string[];
}

const STRENGTH: Record<Provenance, number> = { explicit: 3, derived: 2, inferred: 1 };
const weakest = (a: Provenance, b: Provenance) => (STRENGTH[a] <= STRENGTH[b] ? a : b);
const local = (id: string) => id.slice(id.indexOf('/') + 1);
const priorityRank = (n: TraceNode) => Number(String(n.attrs.priority ?? 'P99').slice(1)) || 99;

export const SHARED_ROW = 'group:shared';
export const UNASSIGNED_ROW = 'group:unassigned';

export function toMatrix(graph: TraceGraph, featureId: string, opts: MatrixOptions): MatrixView {
  const nodes = graph.nodes.filter((n) => n.featureId === featureId);
  const linksFrom = new Map<string, TraceLink[]>();
  for (const l of graph.links) linksFrom.set(l.from, [...(linksFrom.get(l.from) ?? []), l]);
  const out = (id: string, kind: TraceLink['kind']) => (linksFrom.get(id) ?? []).filter((l) => l.kind === kind);

  // Rows
  const stories = nodes
    .filter((n) => n.kind === 'story')
    .sort((a, b) => priorityRank(a) - priorityRank(b) || Number(a.attrs.number) - Number(b.attrs.number));
  const storyIds = new Set(stories.map((s) => s.id));
  const specItems = [...nodes.filter((n) => n.kind === 'requirement'), ...nodes.filter((n) => n.kind === 'criterion')];
  const assignedTo = new Map(specItems.map((n) => [n.id, out(n.id, 'refines').find((l) => storyIds.has(l.to))?.to ?? null]));
  const itemRow = (n: TraceNode, parentId: string): MatrixRow => ({
    id: n.id, nodeId: n.id, kind: n.kind as 'requirement' | 'criterion', label: local(n.id), title: n.text ?? '', depth: 1, parentId, gap: false,
  });

  const rows: MatrixRow[] = [];
  for (const s of stories) {
    rows.push({ id: s.id, nodeId: s.id, kind: 'story', label: local(s.id), title: s.label, depth: 0, gap: false });
    for (const n of specItems) if (assignedTo.get(n.id) === s.id) rows.push(itemRow(n, s.id));
  }
  const unassigned = specItems.filter((n) => !assignedTo.get(n.id));
  if (unassigned.length) {
    rows.push({ id: UNASSIGNED_ROW, nodeId: null, kind: 'group', label: 'Unassigned', title: 'Requirements and criteria not assigned to a story', depth: 0, gap: false });
    for (const n of unassigned) rows.push(itemRow(n, UNASSIGNED_ROW));
  }
  const tasks = nodes.filter((n) => n.kind === 'task');
  const sharedTasks = tasks.filter((t) => !t.attrs.storyRef);
  if (sharedTasks.length) {
    rows.push({ id: SHARED_ROW, nodeId: null, kind: 'group', label: 'Shared tasks', title: 'Tasks without a story tag (setup, foundation, polish)', depth: 0, gap: false });
  }

  // Chains per row
  const touches = (task: string) => out(task, 'touches');
  const chainsOf = new Map<string, Chain[]>();
  const add = (rowId: string, c: Chain) => {
    if (opts.provenance.has(c.provenance)) chainsOf.set(rowId, [...(chainsOf.get(rowId) ?? []), c]);
  };
  const traces = (rowId: string, nodeId: string) => {
    for (const l of out(nodeId, 'traces')) if (meetsConfidence(l, opts.minConfidence)) add(rowId, { file: l.to, provenance: l.provenance, confidence: l.confidence, linkIds: [l.id] });
  };
  for (const t of tasks) {
    for (const impl of out(t.id, 'implements')) {
      for (const tl of touches(t.id)) {
        add(impl.to, { file: tl.to, provenance: weakest(impl.provenance, tl.provenance), linkIds: [impl.id, tl.id] });
      }
    }
  }
  for (const t of sharedTasks) for (const tl of touches(t.id)) add(SHARED_ROW, { file: tl.to, provenance: tl.provenance, linkIds: [tl.id] });
  for (const r of rows) if (r.nodeId) traces(r.id, r.nodeId);

  // Columns
  const files = graph.nodes
    .filter((n) => n.kind === 'file')
    .map((n) => n.id.slice('file:'.length))
    .sort();
  const columns: MatrixColumn[] = [];
  const filesUnder = new Map<string, string[]>();
  const emit = (dir: string, depth: number) => {
    const prefix = dir ? `${dir}/` : '';
    const inDir = files.filter((f) => f.startsWith(prefix));
    const subdirs = [...new Set(inDir.map((f) => f.slice(prefix.length)).filter((r) => r.includes('/')).map((r) => r.slice(0, r.indexOf('/'))))].sort();
    for (const name of subdirs) {
      const path = prefix + name;
      const under = inDir.filter((f) => f.startsWith(`${path}/`));
      if (opts.expanded.has(path)) {
        emit(path, depth + 1);
      } else {
        const id = `dir:${path}`;
        filesUnder.set(id, under.map((f) => `file:${f}`));
        columns.push({ id, path, kind: 'folder', depth, collapsed: true, gap: false, childCount: under.length });
      }
    }
    for (const f of inDir.filter((x) => !x.slice(prefix.length).includes('/'))) {
      const id = `file:${f}`;
      filesUnder.set(id, [id]);
      columns.push({ id, path: f, kind: 'file', depth, collapsed: false, gap: false, childCount: 1 });
    }
  };
  emit('', 0);
  const columnOf = new Map<string, string>();
  for (const [col, fs] of filesUnder) for (const f of fs) columnOf.set(f, col);

  // Cells: strongest chain per (row, column); confidence is the best inferred chain.
  const cells: MatrixCell[] = [];
  for (const r of rows) {
    const byColumn = new Map<string, MatrixCell>();
    for (const c of chainsOf.get(r.id) ?? []) {
      const col = columnOf.get(c.file);
      if (!col) continue;
      const cell = byColumn.get(col) ?? { rowId: r.id, columnId: col, provenance: c.provenance, linkIds: [] };
      if (STRENGTH[c.provenance] > STRENGTH[cell.provenance]) cell.provenance = c.provenance;
      if (c.provenance === 'inferred' && c.confidence !== undefined) cell.confidence = Math.max(cell.confidence ?? 0, c.confidence);
      for (const id of c.linkIds) if (!cell.linkIds.includes(id)) cell.linkIds.push(id);
      byColumn.set(col, cell);
    }
    cells.push(...byColumn.values());
  }

  return { featureId, rows, columns, cells };
}
