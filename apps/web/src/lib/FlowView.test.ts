import type { SpecFlow } from '@spectra/core';
import { fireEvent, render, screen, within } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
import FlowView from './FlowView.svelte';

const flow: SpecFlow = {
  nodes: [
    { id: 'principle:a', column: 0, kind: 'principle', label: 'I. Client/Server', title: 'I. Client/Server', ref: 'principle:a' },
    { id: 'principle:b', column: 0, kind: 'principle', label: 'II. Simplicity', title: 'II. Simplicity', ref: 'principle:b' },
    { id: 'feature:001', column: 1, kind: 'feature', label: '001 First', title: '001 First', ref: '001' },
    { id: 'feature:002', column: 1, kind: 'feature', label: '002 Second', title: '002 Second', ref: '002' },
    { id: 'group:001/US1', column: 2, kind: 'group', label: 'US1 Search', title: '001 US1 Search', ref: '001/US1' },
    { id: 'group:002/other', column: 2, kind: 'group', label: 'Other items', title: '002: items without a story', ref: null },
    { id: 'folder:src/api', column: 3, kind: 'folder', label: 'src/api', title: 'src/api/', ref: 'src/api' },
    { id: 'folder:src/web', column: 3, kind: 'folder', label: 'src/web', title: 'src/web/', ref: 'src/web' },
  ],
  links: [
    { source: 'principle:a', target: 'feature:001', value: 4 },
    { source: 'principle:b', target: 'feature:002', value: 2 },
    { source: 'feature:001', target: 'group:001/US1', value: 4 },
    { source: 'feature:002', target: 'group:002/other', value: 2 },
    { source: 'group:001/US1', target: 'folder:src/api', value: 3 },
    { source: 'group:001/US1', target: 'folder:src/web', value: 1 },
    { source: 'group:002/other', target: 'folder:src/web', value: 2 },
  ],
};

const props = () => ({ flow, depth: 2, ondepth: vi.fn(), onopen: vi.fn() });

describe('FlowView', () => {
  it('draws the four columns as nodes with their file counts, and the bands between them', () => {
    const { container } = render(FlowView, props());
    const chart = screen.getByRole('group', { name: 'Specification flow' });
    expect(within(chart).getByRole('button', { name: 'I. Client/Server · 4 files' })).toBeInTheDocument();
    expect(within(chart).getByRole('button', { name: 'US1 Search · 4 files' })).toBeInTheDocument();
    expect(within(chart).getByRole('button', { name: 'src/web · 3 files' })).toBeInTheDocument();
    expect(container.querySelectorAll('path.band')).toHaveLength(7);
    expect(container.querySelector('path.band title')).toHaveTextContent('I. Client/Server → 001 First: 4 files');
  });

  it('highlights the bands through a node, upstream and downstream, and lists its flows', async () => {
    const p = props();
    const { container } = render(FlowView, p);
    await fireEvent.click(screen.getByRole('button', { name: 'I. Client/Server · 4 files' }));
    const lit = [...container.querySelectorAll('path.band.lit')].map((e) => e.getAttribute('data-link'));
    expect(lit.sort()).toEqual(['feature:001>group:001/US1', 'group:001/US1>folder:src/api', 'group:001/US1>folder:src/web', 'principle:a>feature:001']);
    expect(container.querySelectorAll('path.band.faded')).toHaveLength(3);
    const panel = screen.getByRole('region', { name: 'Flow of I. Client/Server' });
    expect(within(panel).getByText('001 First')).toBeInTheDocument();
    await fireEvent.click(within(panel).getByRole('button', { name: 'Open in dashboard' }));
    expect(p.onopen).toHaveBeenCalledWith(flow.nodes[0]);
  });

  it('changes the folder depth', async () => {
    const p = props();
    render(FlowView, p);
    await fireEvent.change(screen.getByLabelText('Folder depth'), { target: { value: '1' } });
    expect(p.ondepth).toHaveBeenCalledWith(1);
  });

  it('says when nothing flows into code', () => {
    render(FlowView, { ...props(), flow: { nodes: [], links: [] } });
    expect(screen.getByText(/Nothing flows into code/)).toBeInTheDocument();
  });
});
