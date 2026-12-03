import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import Ajv2020 from 'ajv/dist/2020.js';
import { describe, expect, it } from 'vitest';
import { analyze } from '../../src/analyze.ts';
import { GitHubSource } from '../../src/sources/github.ts';
import { fakeGitHubFetch } from '../helpers/fake-github.ts';
import { fixtureRoot, FsSource } from '../helpers/fs-source.ts';

const repo = { owner: 'aau', repo: 'patrol', root: fixtureRoot('patrol-backlog') };
const open = async () => analyze(await GitHubSource.open('https://github.com/aau/patrol', fakeGitHubFetch([repo])));

describe('analyze a backlog project (SC-001)', () => {
  it('reads epics, items, acceptance criteria, work issues and ADRs', async () => {
    const g = await open();
    expect(g.source.format).toBe('backlog');
    expect(g.features.map((f) => f.id)).toEqual(['000', '001', '006', '008']);
    const count = (k: string) => g.nodes.filter((n) => n.kind === k).length;
    expect([count('story'), count('requirement'), count('task'), count('principle')]).toEqual([5, 9, 5, 3]);
    expect(g.gaps.some((x) => x.kind === 'missing-artifact')).toBe(false);
  });

  it('produces a graph that satisfies the contract', async () => {
    const schema = JSON.parse(readFileSync(fileURLToPath(new URL('../../../../specs/001-traceability-matrix/contracts/graph.schema.json', import.meta.url)), 'utf8'));
    const validate = new Ajv2020({ allErrors: true, strict: false }).compile(schema);
    expect(validate(await open()), JSON.stringify(validate.errors)).toBe(true);
  });

  it('links work issues to the code they name and items to code by shared names', async () => {
    const g = await open();
    expect(g.links).toContainEqual(expect.objectContaining({ kind: 'touches', from: '006/#40', to: 'file:src/monitoring/gaps.py', provenance: 'explicit' }));
    expect(g.links).toContainEqual(expect.objectContaining({ kind: 'implements', from: '006/#40', to: '006/MET-B-014', provenance: 'explicit' }));
    const inferred = g.links.filter((l) => l.provenance === 'inferred' && l.kind === 'traces');
    expect(inferred.some((l) => l.to === 'file:src/monitoring/gaps.py')).toBe(true);
    // Acceptance criteria refine their item explicitly, never by inference
    expect(g.links.filter((l) => l.kind === 'refines' && l.provenance === 'inferred')).toEqual([]);
  });

  it('relates ADRs to epics with their status as compliance', async () => {
    const g = await open();
    const complies = g.links.filter((l) => l.kind === 'complies').map((l) => [l.from, l.to, l.status]);
    expect(complies).toEqual([
      ['feature:001', 'adr:0001', 'pass'],
      ['feature:008', 'adr:0002', 'deferred'],
      ['feature:006', 'adr:0003', 'deviation'],
    ]);
  });

  it('words the checks for a backlog', async () => {
    const g = await open();
    const r1 = g.checks.find((c) => c.id === 'R1')!;
    expect(r1).toMatchObject({ met: true, detail: '4 epics from 5 backlog items in GitHub issues' });
    expect(g.checks.find((c) => c.id === 'R3' && c.featureId === '000')).toMatchObject({ met: false, detail: '0 acceptance criteria' });
    expect(g.checks.find((c) => c.id === 'R4' && c.featureId === '006')).toMatchObject({ met: true, detail: '2 work issues, 1 closed' });
    expect(g.checks.find((c) => c.id === 'R6')).toMatchObject({ met: true, detail: '3 ADRs, related to 3 of 4 epics' });
  });

  it('reads only the ADRs of a local folder and says where the backlog lives', async () => {
    const g = await analyze(new FsSource(repo.root, 'patrol'));
    expect(g.source.format).toBe('backlog');
    expect(g.features).toEqual([]);
    expect(g.nodes.filter((n) => n.kind === 'principle')).toHaveLength(3);
    expect(g.checks.find((c) => c.id === 'R1')).toMatchObject({ met: false, detail: 'No backlog items: this project keeps its backlog in GitHub issues. Open it from GitHub.' });
  });

  it('leaves Spec Kit projects as they were', async () => {
    const g = await analyze(new FsSource(fixtureRoot('paper-repo'), 'paper-repo'));
    expect(g.source.format).toBe('speckit');
  });
});
