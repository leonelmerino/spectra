// Requirement verification (feature 008): which spec items reach tests, and which only code.
import { isTestPath } from '../code/classify.ts';
import type { Provenance, TraceNode } from '../model/graph.ts';
import { indexTrace, STRENGTH, type TraceIndex } from './trace-index.ts';

export type VerificationState = 'verified' | 'code-only' | 'tests-only' | 'none';

/** The strongest chain from a spec item to one file */
export interface Reach {
  file: string;
  provenance: Provenance;
  confidence?: number;
}

export interface VerificationRow {
  id: string;
  kind: 'story' | 'requirement' | 'criterion';
  label: string;
  text: string;
  state: VerificationState;
  code: Reach[];
  tests: Reach[];
}

export interface VerificationView {
  features: { id: string; title: string; groups: { story: VerificationRow | null; items: VerificationRow[] }[] }[];
  /** States of the requirements and criteria shown */
  totals: { verified: number; codeOnly: number; testsOnly: number; none: number };
  /** Test files no chain of any feature reaches, with the filtered provenances */
  orphanTests: string[];
  testFiles: number;
}

const local = (id: string) => id.slice(id.indexOf('/') + 1);
const isTest = (fileId: string) => isTestPath(fileId.slice('file:'.length));
const priorityRank = (n: TraceNode) => Number(String(n.attrs.priority ?? 'P99').slice(1)) || 99;
const byPath = (a: Reach, b: Reach) => (a.file < b.file ? -1 : a.file > b.file ? 1 : 0);

function rowOf(ix: TraceIndex, n: TraceNode): VerificationRow {
  const best = new Map<string, Reach>();
  for (const c of ix.chainsFrom.get(n.id) ?? []) {
    const b = best.get(c.file);
    const stronger = !b || STRENGTH[c.provenance] > STRENGTH[b.provenance] || (c.provenance === b.provenance && (c.confidence ?? 1) > (b.confidence ?? 1));
    if (stronger) best.set(c.file, { file: c.file, provenance: c.provenance, ...(c.confidence !== undefined ? { confidence: c.confidence } : {}) });
  }
  const all = [...best.values()].sort(byPath);
  const code = all.filter((r) => !isTest(r.file));
  const tests = all.filter((r) => isTest(r.file));
  const state: VerificationState = code.length && tests.length ? 'verified' : code.length ? 'code-only' : tests.length ? 'tests-only' : 'none';
  return {
    id: n.id,
    kind: n.kind as VerificationRow['kind'],
    label: local(n.id),
    text: n.kind === 'story' ? n.label : (n.text ?? n.label),
    state,
    code,
    tests,
  };
}

/** Follows the feature and provenance filters (008 FR-006). */
export function verificationView(ix: TraceIndex): VerificationView {
  const totals = { verified: 0, codeOnly: 0, testsOnly: 0, none: 0 };
  const KEY = { verified: 'verified', 'code-only': 'codeOnly', 'tests-only': 'testsOnly', none: 'none' } as const;

  const features = ix.features.map((f) => {
    const elements = ix.elements.filter((e) => e.featureId === f.id);
    const stories = elements.filter((e) => e.kind === 'story').sort((a, b) => priorityRank(a) - priorityRank(b) || Number(a.attrs.number ?? 0) - Number(b.attrs.number ?? 0));
    const items = elements.filter((e) => e.kind !== 'story');
    for (const e of items) totals[KEY[rowOf(ix, e).state]] += 1;
    const groups: VerificationView['features'][number]['groups'] = stories.map((s) => ({
      story: rowOf(ix, s),
      items: items.filter((e) => ix.assignedTo.get(e.id) === s.id).map((e) => rowOf(ix, e)),
    }));
    const unassigned = items.filter((e) => !ix.assignedTo.get(e.id));
    if (unassigned.length) groups.push({ story: null, items: unassigned.map((e) => rowOf(ix, e)) });
    return { id: f.id, title: f.title, groups };
  });

  const all = ix.filter.feature === null ? ix : indexTrace(ix.graph, { feature: null, provenance: ix.filter.provenance });
  const testFiles = ix.files.filter((f) => isTest(f.id));
  return {
    features,
    totals,
    orphanTests: testFiles.filter((f) => !(all.chainsTo.get(f.id) ?? []).length).map((f) => f.id).sort(),
    testFiles: testFiles.length,
  };
}
