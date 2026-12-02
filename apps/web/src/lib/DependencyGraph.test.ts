import type { DependencyView, Related } from '@spectra/core';
import { fireEvent, render, screen } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
import DependencyGraph from './DependencyGraph.svelte';

const view: DependencyView = {
  focus: 'a',
  levels: 3,
  nodes: [
    { id: 'dir:a/api', kind: 'folder', path: 'a/api', name: 'api', level: 2, order: 0, lines: 20, cycle: false },
    { id: 'dir:a/data', kind: 'folder', path: 'a/data', name: 'data', level: 1, order: 0, lines: 10, cycle: false },
    { id: 'file:a/util.ts', kind: 'file', path: 'a/util.ts', name: 'util.ts', level: 1, order: 1, lines: 5, cycle: true },
    { id: 'out:b', kind: 'outside', path: 'b', name: 'b', level: 0, order: 0, lines: 3, cycle: true },
  ],
  edges: [
    { from: 'dir:a/api', to: 'dir:a/data', count: 2, cycle: false, linkIds: ['1', '2'] },
    { from: 'file:a/util.ts', to: 'out:b', count: 1, cycle: true, linkIds: ['3'] },
    { from: 'out:b', to: 'file:a/util.ts', count: 1, cycle: true, linkIds: ['4'] },
  ],
};
const none = null as Related | null;

describe('DependencyGraph', () => {
  it('draws nodes by level, top to bottom, and edges with their counts', () => {
    const { container } = render(DependencyGraph, { view, related: none, selected: null, width: 600, onopen: vi.fn(), onselect: vi.fn() });
    const api = screen.getByRole('button', { name: 'a/api/ · level 2 · 20 lines' });
    const data = screen.getByRole('button', { name: 'a/data/ · level 1 · 10 lines' });
    const out = screen.getByRole('button', { name: 'outside b/ · level 0' });
    expect(Number(api.dataset.y)).toBeLessThan(Number(data.dataset.y));
    expect(Number(data.dataset.y)).toBeLessThan(Number(out.dataset.y));
    const paths = container.querySelectorAll('path.edge');
    expect(paths).toHaveLength(3);
    expect(container.querySelector('path.edge[data-from="dir:a/api"][data-to="dir:a/data"]')).toHaveAttribute('stroke-width', '2');
    expect(container.querySelectorAll('path.edge.cycle')).toHaveLength(2);
  });

  it('selects on click, opens folders on double click, and highlights edges on hover', async () => {
    const onselect = vi.fn();
    const onopen = vi.fn();
    const { container } = render(DependencyGraph, { view, related: none, selected: null, width: 600, onopen, onselect });
    const api = screen.getByRole('button', { name: 'a/api/ · level 2 · 20 lines' });
    await fireEvent.click(api);
    expect(onselect).toHaveBeenCalledWith({ kind: 'folder', id: 'a/api' });
    await fireEvent.dblClick(api);
    expect(onopen).toHaveBeenCalledWith('a/api');
    await fireEvent.click(screen.getByRole('button', { name: 'a/util.ts · level 1 · 5 lines' }));
    expect(onselect).toHaveBeenCalledWith({ kind: 'file', id: 'file:a/util.ts' });
    await fireEvent.dblClick(screen.getByRole('button', { name: 'outside b/ · level 0' }));
    expect(onopen).toHaveBeenCalledWith('b');
    await fireEvent.mouseEnter(api);
    expect(container.querySelectorAll('path.edge.hot')).toHaveLength(1);
  });

  it('highlights nodes related to the selection', () => {
    const related: Related = { elements: new Set(), tasks: new Set(), features: new Set(), files: new Set(['file:a/data/repo.ts']) };
    render(DependencyGraph, { view, related, selected: null, width: 600, onopen: vi.fn(), onselect: vi.fn() });
    expect(screen.getByRole('button', { name: 'a/data/ · level 1 · 10 lines' })).toHaveClass('hl');
    expect(screen.getByRole('button', { name: 'a/api/ · level 2 · 20 lines' })).toHaveClass('dim');
  });
});
