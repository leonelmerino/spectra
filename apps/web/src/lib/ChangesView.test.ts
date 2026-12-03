import { analyze, indexTrace, type CodeChanges, type TraceGraph } from '@spectra/core';
import { fireEvent, render, screen, within } from '@testing-library/svelte';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { CHANGE_REPO, MemSource } from '../../../../packages/core/test/helpers/mem-source.ts';
import ChangesView from './ChangesView.svelte';

let graph: TraceGraph;
const ix = () => indexTrace(graph, { feature: null, provenance: new Set(['explicit', 'derived'] as const) });
beforeAll(async () => {
  graph = await analyze(new MemSource(CHANGE_REPO));
});

const changes: CodeChanges = {
  base: 'v1',
  head: 'a'.repeat(40),
  commits: 2,
  truncated: false,
  files: [
    { path: 'src/beta.ts', status: 'modified' },
    { path: 'src/gamma.ts', status: 'modified' },
  ],
};

describe('ChangesView', () => {
  it('lists declared changes and shows the first one with its amendments and estimated impact', async () => {
    render(ChangesView, { ix: ix(), selection: null, onview: vi.fn(), onselect: vi.fn() });
    const list = screen.getByRole('navigation', { name: 'Changes' });
    expect(within(list).getAllByRole('button').map((b) => b.textContent?.replace(/\s+/g, ' ').trim())).toEqual([
      '002 Change modifies 1, removes 1',
      '003 Gone withdrawn',
    ]);
    const impact = screen.getByRole('region', { name: 'Estimated impact' });
    expect(impact).toHaveTextContent('modifies 001/FR-001');
    expect(impact).toHaveTextContent('The alpha total excludes cancelled items.');
    expect(within(impact).getByRole('list', { name: 'Code' })).toHaveTextContent('src/gamma.ts');
  });

  it('shows the impact of the dashboard selection, with dependents and tests', async () => {
    render(ChangesView, { ix: ix(), selection: { kind: 'element', id: '001/US1' }, onview: vi.fn(), onselect: vi.fn() });
    await fireEvent.click(screen.getByRole('button', { name: 'Impact of the selection: 001/US1' }));
    const impact = screen.getByRole('region', { name: 'Estimated impact' });
    expect(within(impact).getByRole('list', { name: 'Code' })).toHaveTextContent('src/alpha.ts');
    const deps = within(impact).getByRole('list', { name: 'Dependents' });
    expect(deps).toHaveTextContent('src/alpha.test.ts');
    expect(deps).toHaveTextContent('test');
  });

  it('compares with a base: code back to the specification, a draft to copy, and the estimate checked', async () => {
    const compare = vi.fn(async () => changes);
    render(ChangesView, { ix: ix(), selection: null, compare, onview: vi.fn(), onselect: vi.fn() });
    await fireEvent.input(screen.getByLabelText('Base commit, branch or tag'), { target: { value: 'v1' } });
    await fireEvent.click(screen.getByRole('button', { name: 'Compare' }));
    expect(compare).toHaveBeenCalledWith('v1');
    const code = await screen.findByRole('region', { name: 'Code changes' });
    expect(await within(code).findByText('2 files changed in 2 commits')).toBeInTheDocument();
    expect(within(code).getByRole('list', { name: 'Reached by the specification' })).toHaveTextContent('001/US1');
    expect(within(code).getByLabelText('Draft amendments')).toHaveTextContent('- **MODIFIES 001/US1**: … (code changed: src/beta.ts)');
    expect(within(code).getByRole('region', { name: 'Estimate of 002 against the code' })).toHaveTextContent('precision 1.00 · recall 0.50');
  });

  it('says that code changes need a repository opened from GitHub', () => {
    render(ChangesView, { ix: ix(), selection: null, onview: vi.fn(), onselect: vi.fn() });
    expect(screen.getByRole('region', { name: 'Code changes' })).toHaveTextContent('Comparing code changes needs a repository opened from GitHub.');
  });
});

describe('ChangesView with user intent (018 FR-006)', () => {
  it('lists the intent behind a change, and behind the elements reached by changed code', async () => {
    const { INTENT_REPO } = await import('../../../../packages/core/test/helpers/mem-source.ts');
    const g = await analyze(new MemSource(INTENT_REPO));
    const ixi = indexTrace(g, { feature: null, provenance: new Set(['explicit', 'derived'] as const) });
    const compare = vi.fn(async () => ({ ...changes, files: [...changes.files, { path: 'specs/001-base/intent.md', status: 'modified' }] }));
    render(ChangesView, { ix: ixi, selection: null, compare, onview: vi.fn(), onselect: vi.fn() });
    const impact = screen.getByRole('region', { name: 'Estimated impact' });
    expect(within(impact).getByRole('list', { name: 'User intent' })).toHaveTextContent('001/I1');
    expect(within(impact).getByRole('list', { name: 'User intent' })).toHaveTextContent('Show the alpha total.');
    await fireEvent.input(screen.getByLabelText('Base commit, branch or tag'), { target: { value: 'v1' } });
    await fireEvent.click(screen.getByRole('button', { name: 'Compare' }));
    const code = await screen.findByRole('region', { name: 'Code changes' });
    expect(await within(code).findByRole('list', { name: 'User intent behind the changed elements' })).toHaveTextContent('001/I1');
    expect(within(code).getByText("The user's intent changed in this range: 001.")).toBeInTheDocument();
  });
});
