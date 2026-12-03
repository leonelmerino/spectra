import { analyze, indexTrace, type TraceGraph } from '@spectra/core';
import { fireEvent, render, screen, within } from '@testing-library/svelte';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { INTENT_REPO, MemSource } from '../../../../packages/core/test/helpers/mem-source.ts';
import IntentView from './IntentView.svelte';

let graph: TraceGraph;
const ix = () => indexTrace(graph, { feature: null, provenance: new Set(['explicit', 'derived'] as const) });
beforeAll(async () => {
  graph = await analyze(new MemSource(INTENT_REPO));
});

describe('IntentView (018 FR-004, FR-005)', () => {
  it('lists the user intent by feature and step, with the share each feature takes from it', () => {
    render(IntentView, { ix: ix(), onselect: vi.fn(), onview: vi.fn() });
    const nav = screen.getByRole('navigation', { name: 'User intent' });
    expect(within(nav).getByRole('heading', { name: /001 Base/ })).toHaveTextContent('3 of 3 elements from intent');
    expect(within(nav).getByRole('heading', { name: /002 Change/ })).toHaveTextContent('0 of 2 elements from intent');
    expect(within(nav).getByRole('button', { name: '001/I2 clarify: Keep beta records too.' })).toBeInTheDocument();
    expect(within(nav).getByRole('button', { name: '002/I0 specify: Show gamma, and stop storing beta.' })).toHaveTextContent('from spec.md');
  });

  it('shows what the selected entry motivated in the specification and the code', async () => {
    const onselect = vi.fn();
    render(IntentView, { ix: ix(), onselect, onview: vi.fn() });
    await fireEvent.click(screen.getByRole('button', { name: '001/I1 specify: Show the alpha total.' }));
    expect(screen.getByRole('list', { name: 'Specification' })).toHaveTextContent('001/US1');
    expect(screen.getByRole('list', { name: 'Specification' })).toHaveTextContent('001/FR-001');
    expect(screen.getByRole('list', { name: 'Code' })).toHaveTextContent('src/alpha.ts');
    await fireEvent.click(screen.getByRole('button', { name: 'View 001/I1 in the dashboard' }));
    expect(onselect).toHaveBeenCalledWith({ kind: 'intent', id: '001/I1' });
  });

  it('lists what the agent elaborated in the entry\'s feature', async () => {
    render(IntentView, { ix: ix(), onselect: vi.fn(), onview: vi.fn() });
    await fireEvent.click(screen.getByRole('button', { name: '002/Q1 clarify: Keep old beta records? → No, drop them.' }));
    expect(screen.getByRole('list', { name: 'Elaborated by the agent in 002' })).toHaveTextContent('002/US1');
  });
});
