import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { issuePath, issueText, itemsNeedingSubIssues, parseBacklog, splitItemId, type Issue } from '../../src/backlog/issues.ts';
import { fixtureRoot } from '../helpers/fs-source.ts';

const data = JSON.parse(readFileSync(join(fixtureRoot('patrol-backlog'), '.issues.json'), 'utf8')) as {
  issues: Issue[];
  subIssues: Record<string, number[]>;
};
const backlog = parseBacklog(data.issues, data.subIssues);
const node = (id: string) => backlog.nodes.find((n) => n.id === id);

describe('splitItemId', () => {
  it('reads ids in any case and with different separators', () => {
    expect(splitItemId('MET-B-027  Control-room at-risk notification')).toEqual({ id: 'MET-B-027', rest: 'Control-room at-risk notification', attached: false });
    expect(splitItemId('met-b-019-task-006 Transparency view')).toEqual({ id: 'MET-B-019', rest: 'task-006 Transparency view', attached: true });
    expect(splitItemId('MET-B-021 AC1: Hash-chain events')?.id).toBe('MET-B-021');
    expect(splitItemId('MET-B-DEV-001 Static analysis tool')?.id).toBe('MET-B-DEV-001');
    expect(splitItemId('Enforce HTTPS for all traffic')).toBeNull();
  });
});

describe('parseBacklog on the patrol-backlog fixture', () => {
  it('makes epics into features numbered by the epic, and items without an epic into feature 000', () => {
    expect(backlog.features.map((f) => [f.id, f.title])).toEqual([
      ['000', 'No epic'],
      ['001', 'Foundations and positioning'],
      ['006', 'Coverage analytics and forecasting'],
      ['008', 'Immutable records'],
    ]);
  });

  it('makes backlog items into stories with their id, user story and priority', () => {
    const s = node('006/MET-B-014')!;
    expect(s.kind).toBe('story');
    expect(s.label).toBe('Coverage gap detection during the shift');
    expect(s.text).toMatch(/^As a Control Room Operator, I want to see coverage gaps/);
    expect(s.attrs).toMatchObject({ priority: 'P2', itemId: 'MET-B-014', issue: 14, done: false });
    expect(s.loc!.path).toBe('issues/14.md');
    const lines = backlog.files.get('issues/14.md')!.split('\n');
    expect(lines[s.loc!.line - 1]).toBe(s.text);
  });

  it('makes acceptance criteria into requirements, done when checked, refining their item explicitly', () => {
    const acs = backlog.nodes.filter((n) => n.kind === 'requirement' && n.featureId === '006');
    expect(acs.map((n) => [n.label, n.attrs.done])).toEqual([
      ['MET-B-014 AC1', true],
      ['MET-B-014 AC2', false],
      ['MET-B-014 AC3', false],
    ]);
    expect(backlog.links).toContainEqual(expect.objectContaining({ kind: 'refines', from: '006/MET-B-014-AC1', to: '006/MET-B-014', provenance: 'explicit' }));
  });

  it('makes work issues into tasks of their item, by title or as sub-issues, done when closed', () => {
    const tasks = backlog.nodes.filter((n) => n.kind === 'task').map((n) => [n.id, n.attrs.storyRef, n.attrs.done]);
    expect(tasks).toEqual([
      ['001/#44', 'MET-B-001', true],
      ['001/#43', 'MET-B-002', true],
      ['006/#40', 'MET-B-014', true],
      ['006/#41', 'MET-B-014', false],
      ['008/#42', 'MET-B-020', true],
      ['000/#46', null, true],
    ]);
    expect(node('006/#40')!.attrs.paths).toEqual(['src/monitoring/gaps.py']);
  });

  it('skips pull requests and issues with no id, and makes issues whose id is no item\'s into work of feature 000 (FR-005a)', () => {
    expect(backlog.nodes.some((n) => n.attrs.issue === 50 || n.attrs.issue === 45)).toBe(false);
    expect(node('000/#46')).toMatchObject({ kind: 'task', label: '#46', text: 'Static analysis tool', attrs: { storyRef: null, done: true } });
    expect(backlog.unparsed).toEqual([]);
  });

  it('serves each issue as a Markdown file starting with its title', () => {
    expect(issuePath(14)).toBe('issues/14.md');
    expect(issueText(data.issues.find((i) => i.number === 40)!)).toBe('# MET-B-014-task-001 at risk counter backend\n\nCount stations at risk in `src/monitoring/gaps.py`.\n\n- [x] at_risk_count returns the number of gaps\n');
  });
});

describe('itemsNeedingSubIssues', () => {
  it('lists the items whose sub-issues are not all found by title', () => {
    expect(itemsNeedingSubIssues(data.issues)).toEqual([20]);
  });
});
