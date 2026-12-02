import { isCodeFile } from '../code/classify.ts';
import type { Loc, TraceLink, TraceNode } from '../model/graph.ts';
import type { FileEntry } from '../sources/source.ts';

export type Resolution =
  | { kind: 'file'; path: string }
  | { kind: 'folder' }
  | { kind: 'ambiguous' }
  | { kind: 'missing' };

export interface MissingPath {
  taskId: string;
  path: string;
  loc: Loc;
}

/** Resolves a path named in a task (data-model.md, "Resolving a path named in a task"). */
export function resolveTaskPath(named: string, files: ReadonlySet<string>): Resolution {
  const p = named.startsWith('./') ? named.slice(2) : named;
  if (files.has(p)) return { kind: 'file', path: p };
  const dir = `${p.replace(/\/+$/, '')}/`;
  if (p.endsWith('/') || [...files].some((f) => f.startsWith(dir))) return { kind: 'folder' };
  const hits = [...files].filter((f) => f.endsWith(`/${p}`));
  if (hits.length === 1) return { kind: 'file', path: hits[0]! };
  return hits.length > 1 ? { kind: 'ambiguous' } : { kind: 'missing' };
}

/** `implements` (task → story) and `touches` (task → code file) links stated in tasks.md. */
export function explicitLinks(nodes: TraceNode[], files: FileEntry[]): { links: TraceLink[]; missing: MissingPath[] } {
  const paths = new Set(files.map((f) => f.path));
  const sizes = new Map(files.map((f) => [f.path, f.size]));
  const ids = new Set(nodes.map((n) => n.id));
  const links: TraceLink[] = [];
  const missing: MissingPath[] = [];

  for (const task of nodes) {
    if (task.kind !== 'task' || !task.loc) continue;
    const evidence = [{ ...task.loc, excerpt: task.text ?? task.label }];
    const storyRef = task.attrs.storyRef as string | null;
    const storyId = storyRef ? `${task.featureId}/${storyRef}` : null;
    if (storyId && ids.has(storyId)) {
      links.push({ id: `implements:${task.id}->${storyId}`, kind: 'implements', from: task.id, to: storyId, provenance: 'explicit', evidence });
    }
    const linked = new Set<string>();
    for (const named of (task.attrs.paths as string[] | undefined) ?? []) {
      const r = resolveTaskPath(named, paths);
      if (r.kind === 'missing') missing.push({ taskId: task.id, path: named, loc: task.loc });
      if (r.kind !== 'file' || linked.has(r.path) || !isCodeFile(r.path, sizes.get(r.path) ?? 0)) continue;
      linked.add(r.path);
      const to = `file:${r.path}`;
      links.push({ id: `touches:${task.id}->${to}`, kind: 'touches', from: task.id, to, provenance: 'explicit', evidence });
    }
  }
  return { links, missing };
}
