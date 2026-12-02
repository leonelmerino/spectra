import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { analyze } from '../../src/analyze.ts';
import { FIXTURE_NAMES, fixtureSource, REPO_ROOT } from '../helpers/fs-source.ts';

const expected = JSON.parse(readFileSync(join(REPO_ROOT, 'packages/core/test/expected/constitution.json'), 'utf8'));

describe.each(FIXTURE_NAMES)('SC-009: compliance in %s matches the inventory', (name) => {
  it('principles, links with status, stale references and features without a check', async () => {
    const g = await analyze(fixtureSource(name));
    const exp = expected[name];
    expect(g.nodes.filter((n) => n.kind === 'principle').map((n) => n.id.slice('principle:'.length))).toEqual(exp.principles);
    for (const [fid, f] of Object.entries<{ check: boolean; links: string[][]; stale: string[] }>(exp.features)) {
      const links = g.links.filter((l) => l.kind === 'complies' && l.from === `feature:${fid}`).map((l) => [l.to.slice('principle:'.length), l.status]);
      expect(links, `feature ${fid}`).toEqual(f.links);
      const stale = g.gaps.filter((x) => x.kind === 'stale-principle' && x.featureId === fid).map((x) => x.message.split(' is not')[0]);
      expect(stale, `feature ${fid}`).toEqual(f.stale);
      expect(g.gaps.some((x) => x.kind === 'feature-without-check' && x.featureId === fid), `feature ${fid}`).toBe(!f.check);
    }
  });
});
