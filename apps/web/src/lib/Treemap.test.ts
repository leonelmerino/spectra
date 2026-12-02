import type { CodeNode, Related } from '@spectra/core';
import { fireEvent, render, screen } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
import Treemap from './Treemap.svelte';

const rel = (o: Partial<Record<keyof Related, string[]>>): Related => ({
  elements: new Set(o.elements ?? []), files: new Set(o.files ?? []), tasks: new Set(o.tasks ?? []), features: new Set(o.features ?? []),
});

const file = (path: string, lines: number, state: CodeNode['state']): CodeNode => ({
  id: `file:${path}`, kind: 'file', path, name: path.slice(path.lastIndexOf('/') + 1), lines, state, children: [],
});
const dir = (path: string, children: CodeNode[]): CodeNode => ({
  id: `dir:${path}`, kind: 'folder', path, name: path.slice(path.lastIndexOf('/') + 1), lines: children.reduce((s, c) => s + c.lines, 0),
  state: children.some((c) => c.state === 'explicit') ? 'explicit' : 'none', children,
});
const root = dir('', [
  dir('src', [dir('src/api', [file('src/api/search.ts', 100, 'explicit'), file('src/api/add.ts', 50, 'inferred')]), file('src/main.ts', 10, 'none')]),
  file('README.sh', 5, 'none'),
]);

describe('Treemap', () => {
  it('draws the focus children and grandchildren, sized by lines and colored by link state', () => {
    render(Treemap, { root, focus: 'src', related: null, selected: null, width: 600, height: 300, onfocus: vi.fn(), onselect: vi.fn() });
    const api = screen.getByRole('button', { name: 'src/api/ — 150 lines, explicit' });
    const search = screen.getByRole('button', { name: 'src/api/search.ts — 100 lines, explicit' });
    const add = screen.getByRole('button', { name: 'src/api/add.ts — 50 lines, inferred' });
    expect(search).toHaveClass('explicit');
    expect(add).toHaveClass('inferred');
    expect(parseFloat(search.style.width) * parseFloat(search.style.height)).toBeGreaterThan(
      parseFloat(add.style.width) * parseFloat(add.style.height),
    );
    expect(api).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /README\.sh/ })).toBeNull();
  });

  it('zooms into a folder, selects a file and climbs back through the breadcrumb', async () => {
    const onfocus = vi.fn();
    const onselect = vi.fn();
    render(Treemap, { root, focus: 'src', related: null, selected: null, width: 600, height: 300, onfocus, onselect });
    await fireEvent.click(screen.getByRole('button', { name: 'src/api/ — 150 lines, explicit' }));
    expect(onfocus).toHaveBeenCalledWith('src/api');
    expect(onselect).toHaveBeenCalledWith({ kind: 'folder', id: 'src/api' });
    await fireEvent.click(screen.getByRole('button', { name: 'src/main.ts — 10 lines, no link' }));
    expect(onselect).toHaveBeenCalledWith({ kind: 'file', id: 'file:src/main.ts' });
    await fireEvent.click(screen.getByRole('button', { name: 'Repository root' }));
    expect(onfocus).toHaveBeenCalledWith('');
  });

  it('dims what is not related to the selection', () => {
    render(Treemap, {
      root, focus: 'src', related: rel({ files: ['file:src/api/search.ts'] }), selected: '004/US1', width: 600, height: 300, onfocus: vi.fn(), onselect: vi.fn(),
    });
    expect(screen.getByRole('button', { name: 'src/api/search.ts — 100 lines, explicit' })).toHaveClass('hl');
    expect(screen.getByRole('button', { name: 'src/main.ts — 10 lines, no link' })).toHaveClass('dim');
    expect(screen.getByRole('button', { name: 'src/api/ — 150 lines, explicit' })).toHaveClass('hl');
  });
});

