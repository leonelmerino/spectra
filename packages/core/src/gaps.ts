// Gaps (User Story 4, data-model.md "Gap").
import type { MissingPath } from './links/explicit.ts';
import type { Feature, Gap, TraceLink, TraceNode, Unparsed } from './model/graph.ts';
import type { FileEntry } from './sources/source.ts';
import { indexTrace, type TraceIndex } from './view/trace-index.ts';

const local = (id: string) => id.slice(id.indexOf('/') + 1);

/** data-model.md, resolution rule 4: only paths that look like repository paths can be missing. */
export function looksLikeRepoPath(named: string, files: FileEntry[]): boolean {
  const p = named.startsWith('./') ? named.slice(2) : named;
  if (p.split('/').some((seg) => seg.startsWith('.'))) return false;
  if (/\.[A-Za-z0-9]{1,10}$/.test(p)) return true;
  const top = new Set(files.filter((f) => f.path.includes('/')).map((f) => f.path.slice(0, f.path.indexOf('/'))));
  return top.has(p.split('/')[0]!);
}

/** Provenance-independent gaps stored in the graph. */
export function computeGaps(features: Feature[], nodes: TraceNode[], links: TraceLink[], missing: MissingPath[], files: FileEntry[]): Gap[] {
  const gaps: Gap[] = [];
  for (const m of missing) {
    if (!looksLikeRepoPath(m.path, files)) continue;
    gaps.push({
      kind: 'missing-file', featureId: m.taskId.slice(0, m.taskId.indexOf('/')), nodeId: m.taskId, path: m.path, loc: m.loc,
      message: `${local(m.taskId)} names ${m.path}, which is not in the repository`,
    });
  }
  for (const f of features) {
    const absent = [f.artifacts.spec ? null : 'spec.md', f.artifacts.tasks ? null : 'tasks.md'].filter(Boolean);
    if (absent.length) gaps.push({ kind: 'missing-artifact', featureId: f.id, message: `${f.dir} has no ${absent.join(' or ')}` });
  }
  const traced = new Set(links.filter((l) => l.kind === 'traces').map((l) => l.from));
  const reached = new Set(links.filter((l) => l.kind === 'touches' || l.kind === 'traces').map((l) => l.to));
  for (const n of nodes) {
    if (n.kind === 'requirement' && !traced.has(n.id)) {
      gaps.push({ kind: 'unlinked-requirement', featureId: n.featureId!, nodeId: n.id, ...(n.loc ? { loc: n.loc } : {}), message: `${local(n.id)} reaches no code` });
    }
    if (n.kind === 'file' && !reached.has(n.id)) {
      gaps.push({ kind: 'unlinked-file', path: n.id.slice('file:'.length), message: `No part of the specification reaches ${n.id.slice(5)}` });
    }
  }
  return gaps;
}

export interface GapSummary {
  /** Requirements of the filtered features that reach no code with the filtered provenances */
  requirements: string[];
  /** Code files no chain of any feature reaches (with the filtered provenances): gaps are repository-wide */
  files: string[];
  missingFiles: Gap[];
  missingArtifacts: Gap[];
  /** Lines Spectra did not understand in the filtered features; all of them with all features (015) */
  unparsed: Unparsed[];
}

export function gapSummary(ix: TraceIndex): GapSummary {
  const features = new Set(ix.features.map((f) => f.id));
  const dirs = ix.features.map((f) => f.dir);
  const all = ix.filter.feature === null ? ix : indexTrace(ix.graph, { feature: null, provenance: ix.filter.provenance });
  return {
    requirements: ix.elements.filter((e) => e.kind === 'requirement' && !(ix.chainsFrom.get(e.id) ?? []).length).map((e) => e.id),
    files: all.files.filter((f) => !(all.chainsTo.get(f.id) ?? []).length).map((f) => f.id),
    missingFiles: ix.graph.gaps.filter((g) => g.kind === 'missing-file' && features.has(g.featureId!)),
    missingArtifacts: ix.graph.gaps.filter((g) => g.kind === 'missing-artifact' && features.has(g.featureId!)),
    unparsed: ix.filter.feature === null ? ix.graph.unparsed : ix.graph.unparsed.filter((u) => dirs.some((d) => u.path === d || u.path.startsWith(`${d}/`))),
  };
}
