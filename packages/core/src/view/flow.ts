// Specification flow (feature 011): principles → features → story groups → code folders, in distinct files.
import type { TraceNode } from '../model/graph.ts';
import type { TraceIndex } from './trace-index.ts';

export interface FlowNode {
  id: string;
  column: 0 | 1 | 2 | 3;
  kind: 'principle' | 'feature' | 'group' | 'folder';
  label: string;
  title: string;
  /** Principle id, feature id, story id (null for "Other items"), or folder path */
  ref: string | null;
}

export interface SpecFlow {
  nodes: FlowNode[];
  /** value: distinct code files */
  links: { source: string; target: string; value: number }[];
}

const local = (id: string) => id.slice(id.indexOf('/') + 1);
const priorityRank = (n: TraceNode) => Number(String(n.attrs.priority ?? 'P99').slice(1)) || 99;

/** Follows the feature filter, the provenance filter and the minimum confidence (011 FR-002). */
export function specFlow(ix: TraceIndex, depth: number): SpecFlow {
  const g = ix.graph;
  const filesOf = (ids: string[]) => {
    const out = new Set<string>();
    for (const id of ids) for (const c of ix.chainsFrom.get(id) ?? []) out.add(c.file);
    return out;
  };
  const folderOf = (fileId: string) => fileId.slice('file:'.length).split('/').slice(0, -1).slice(0, depth).join('/');

  const nodes: FlowNode[] = [];
  const links: SpecFlow['links'] = [];
  const featureNodes: FlowNode[] = [];
  const groupNodes: FlowNode[] = [];
  const folderFiles = new Map<string, Map<string, number>>(); // group id → folder → files
  const featureFiles = new Map<string, number>();

  for (const f of ix.features) {
    const fid = `feature:${f.id}`;
    featureNodes.push({ id: fid, column: 1, kind: 'feature', label: `${f.id} ${f.title}`, title: `${f.id} ${f.title}`, ref: f.id });
    const elements = ix.elements.filter((e) => e.featureId === f.id);
    const tasks = ix.tasks.filter((t) => t.featureId === f.id);
    featureFiles.set(f.id, filesOf([...elements, ...tasks].map((n) => n.id)).size);

    const stories = elements.filter((e) => e.kind === 'story').sort((a, b) => priorityRank(a) - priorityRank(b) || Number(a.attrs.number ?? 0) - Number(b.attrs.number ?? 0));
    const items = elements.filter((e) => e.kind !== 'story');
    const groups: { id: string; node: TraceNode | null; members: string[] }[] = stories.map((s) => ({
      id: `group:${s.id}`,
      node: s,
      members: [s.id, ...items.filter((e) => ix.assignedTo.get(e.id) === s.id).map((e) => e.id)],
    }));
    groups.push({
      id: `group:${f.id}/other`,
      node: null,
      members: [...items.filter((e) => !ix.assignedTo.get(e.id)).map((e) => e.id), ...tasks.filter((t) => !ix.storyOfTask.has(t.id)).map((t) => t.id)],
    });
    for (const gr of groups) {
      const files = filesOf(gr.members);
      if (!files.size) continue;
      const label = gr.node ? `${local(gr.node.id)} ${gr.node.label}` : 'Other items';
      groupNodes.push({ id: gr.id, column: 2, kind: 'group', label, title: gr.node ? `${f.id} ${label}` : `${f.id}: items without a story`, ref: gr.node?.id ?? null });
      links.push({ source: fid, target: gr.id, value: files.size });
      const byFolder = new Map<string, number>();
      for (const file of files) byFolder.set(folderOf(file), (byFolder.get(folderOf(file)) ?? 0) + 1);
      folderFiles.set(gr.id, byFolder);
    }
  }

  const featureIds = new Set(ix.features.map((f) => f.id));
  const complies = g.links.filter((l) => l.kind === 'complies' && featureIds.has(l.from.slice('feature:'.length)));
  const cited = new Set(complies.map((l) => l.to));
  for (const p of g.nodes.filter((n) => n.kind === 'principle' && cited.has(n.id))) {
    nodes.push({ id: p.id, column: 0, kind: 'principle', label: p.label, title: p.label, ref: p.id });
  }
  for (const l of complies) {
    const v = featureFiles.get(l.from.slice('feature:'.length)) ?? 0;
    if (v) links.push({ source: l.to, target: l.from, value: v });
  }
  nodes.push(...featureNodes, ...groupNodes);

  const folders = [...new Set([...folderFiles.values()].flatMap((m) => [...m.keys()]))].sort();
  for (const path of folders) nodes.push({ id: `folder:${path}`, column: 3, kind: 'folder', label: path || '(root)', title: path ? `${path}/` : 'repository root', ref: path });
  for (const [gid, byFolder] of folderFiles) for (const [path, v] of byFolder) links.push({ source: gid, target: `folder:${path}`, value: v });

  return { nodes, links };
}
