import { describe, expect, it } from 'vitest';
import { analyze } from '../src/analyze.ts';
import type { RepoSource } from '../src/sources/source.ts';
import { codeTree } from '../src/view/code-tree.ts';
import { constitutionView } from '../src/view/constitution.ts';
import { dependencyView } from '../src/view/dependencies.ts';
import { detailFor } from '../src/view/evidence.ts';
import { related } from '../src/view/selection.ts';
import { specTree } from '../src/view/spec-tree.ts';
import { taskTree } from '../src/view/tasks.ts';
import { indexTrace } from '../src/view/trace-index.ts';
import { fixtureSource } from './helpers/fs-source.ts';

const ALL = new Set(['explicit', 'derived', 'inferred'] as const);

/** A synthetic repository of 1,000 files: 20 features, 980 code files with imports and names. */
function syntheticRepo(): RepoSource {
  const files = new Map<string, string>();
  const entities = ['order', 'invoice', 'customer', 'product', 'payment', 'shipment', 'report', 'account', 'session', 'catalog'];
  for (let f = 0; f < 20; f++) {
    const e = entities[f % entities.length]!;
    files.set(`specs/${String(f + 1).padStart(3, '0')}-${e}/spec.md`, [
      `# Feature Specification: ${e} management ${f}`,
      `### User Story 1 - Create ${e} (Priority: P1)`,
      `1. **Given** no ${e}, **When** POST /${e}s, **Then** it is created.`,
      `### User Story 2 - List ${e}s (Priority: P2)`,
      `1. **Given** ${e}s, **When** GET /${e}s, **Then** they are listed.`,
      '## Requirements',
      `- **FR-001**: System MUST create ${e} records via POST /${e}s.`,
      `- **FR-002**: System MUST list ${e}s with pagination.`,
      '## Success Criteria',
      `- **SC-001**: A ${e} is created in under one second.`,
    ].join('\n'));
  }
  let n = 0;
  while (files.size < 1000) {
    const e = entities[n % entities.length]!;
    const dir = `src/mod${n % 40}/${e}`;
    const path = `${dir}/${e}${n}.ts`;
    files.set(path, [
      `import { helper } from '../../mod${(n + 1) % 40}/${entities[(n + 1) % entities.length]}/${entities[(n + 1) % entities.length]}${n + 1}';`,
      `export function create${e[0]!.toUpperCase()}${e.slice(1)}${n}() { return helper('/${e}s'); }`,
      ...Array.from({ length: 40 }, (_, i) => `const line${i} = ${i}; // ${e} ${i}`),
    ].join('\n'));
    n += 1;
  }
  const list = [...files.keys()].map((path) => ({ path, size: files.get(path)!.length }));
  return { kind: 'fs', label: 'synthetic', list: async () => list, read: async (p) => files.get(p)! };
}

describe('performance (SC-001, SC-006)', () => {
  it('analyzes 1,000 files in at most 2 s', async () => {
    const t0 = performance.now();
    const g = await analyze(syntheticRepo());
    const ms = performance.now() - t0;
    console.info(`analysis of ${g.source.fileCount} files: ${ms.toFixed(0)} ms, ${g.links.length} links`);
    expect(g.source.fileCount).toBe(1000);
    expect(ms).toBeLessThanOrEqual(2000);
  });

  it('updates every dashboard view after a selection on relego in at most 200 ms', async () => {
    const g = await analyze(fixtureSource('relego'));
    const ix = indexTrace(g, { feature: null, provenance: ALL });
    const times: number[] = [];
    for (const sel of [
      { kind: 'element', id: '004/US1' },
      { kind: 'file', id: 'file:src/Relego.Server/Data/SyncRepository.cs' },
      { kind: 'folder', id: 'src/Relego.Server' },
      { kind: 'principle', id: 'principle:client-server-separation' },
      { kind: 'task', id: '004/T009' },
    ] as const) {
      const t0 = performance.now();
      related(ix, sel);
      detailFor(ix, sel);
      times.push(performance.now() - t0);
    }
    const t0 = performance.now();
    const filtered = indexTrace(g, { feature: '004', provenance: ALL });
    codeTree(filtered);
    specTree(filtered);
    taskTree(filtered);
    constitutionView(filtered);
    dependencyView(g, 'src/Relego.Server');
    times.push(performance.now() - t0);
    console.info(`relego view updates (ms): ${times.map((t) => t.toFixed(1)).join(', ')}`);
    expect(Math.max(...times)).toBeLessThanOrEqual(200);
  });
});
