// Benchmarks for inferred links (feature 005, Clarifications).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { TraceGraph } from '../../src/model/graph.ts';
import { fixtureRoot } from './fs-source.ts';

export interface Measure {
  truth: number;
  predicted: number;
  hits: number;
  precision: number;
  recall: number;
}

function measure(truth: Set<string>, predicted: Set<string>): Measure {
  const hits = [...predicted].filter((p) => truth.has(p)).length;
  return {
    truth: truth.size, predicted: predicted.size, hits,
    precision: predicted.size ? hits / predicted.size : 0,
    recall: truth.size ? hits / truth.size : 0,
  };
}

const isTest = (p: string) => p.startsWith('tests/') || p.endsWith('_test.go');

/** A: requirement → test file on product-api, against tests/feature_traceability.md (feature 001, SC-003). */
export function benchmarkA(g: TraceGraph): Measure {
  const reqIds = new Set(g.nodes.filter((n) => n.kind === 'requirement').map((n) => n.id.split('/')[1]!));
  const truth = new Set<string>();
  const doc = readFileSync(join(fixtureRoot('product-api'), 'tests/feature_traceability.md'), 'utf8');
  for (const line of doc.split('\n')) {
    const m = /^- (FR-\d+)\b.*?covered by (.*)$/.exec(line);
    if (!m || !reqIds.has(m[1]!)) continue;
    for (const p of m[2]!.match(/[\w./-]+\/[\w.-]+\.\w+/g) ?? []) if (isTest(p)) truth.add(`${m[1]} ${p}`);
  }
  const predicted = new Set(
    g.links
      .filter((l) => l.kind === 'traces' && l.from.includes('/FR-') && isTest(l.to.slice(5)))
      .map((l) => `${l.from.split('/')[1]} ${l.to.slice(5)}`),
  );
  return measure(truth, predicted);
}

/** B: story → file, against the files the story's tasks name (explicit). Inference never reads tasks. */
export function benchmarkB(g: TraceGraph): Measure {
  const touches = g.links.filter((l) => l.kind === 'touches' && l.provenance === 'explicit');
  const truth = new Set<string>();
  for (const impl of g.links.filter((l) => l.kind === 'implements' && l.provenance === 'explicit')) {
    for (const t of touches) if (t.from === impl.from) truth.add(`${impl.to} ${t.to}`);
  }
  const stories = new Set([...truth].map((x) => x.split(' ')[0]!));
  const predicted = new Set(
    g.links.filter((l) => l.kind === 'traces' && l.provenance === 'inferred' && stories.has(l.from)).map((l) => `${l.from} ${l.to}`),
  );
  return measure(truth, predicted);
}

export const fmt = (name: string, m: Measure) =>
  `${name}: truth ${m.truth}, predicted ${m.predicted}, hits ${m.hits}, precision ${m.precision.toFixed(2)}, recall ${m.recall.toFixed(2)}`;
