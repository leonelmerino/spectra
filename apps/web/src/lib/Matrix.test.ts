import type { LinkClass, MatrixView } from '@spectra/core';
import { fireEvent, render, screen, within } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
import Matrix from './Matrix.svelte';
import ProvenanceFilter from './ProvenanceFilter.svelte';

const view: MatrixView = {
  featureId: '001',
  rows: [
    { id: '001/US1', nodeId: '001/US1', kind: 'story', label: 'US1', title: 'Search papers', depth: 0, gap: false },
    { id: '001/FR-001', nodeId: '001/FR-001', kind: 'requirement', label: 'FR-001', title: 'Search by title', depth: 1, parentId: '001/US1', gap: false },
    { id: 'group:shared', nodeId: null, kind: 'group', label: 'Shared tasks', title: 'Tasks without a story tag', depth: 0, gap: false },
  ],
  columns: [
    { id: 'dir:src/api', path: 'src/api', kind: 'folder', depth: 1, collapsed: true, gap: false, childCount: 4 },
    { id: 'file:src/main.ts', path: 'src/main.ts', kind: 'file', depth: 1, collapsed: false, gap: false, childCount: 1 },
  ],
  cells: [
    { rowId: '001/US1', columnId: 'dir:src/api', provenance: 'explicit', linkIds: ['a', 'b'] },
    { rowId: '001/FR-001', columnId: 'dir:src/api', provenance: 'inferred', confidence: 0.62, linkIds: ['c'] },
    { rowId: 'group:shared', columnId: 'file:src/main.ts', provenance: 'explicit', linkIds: ['d'] },
  ],
};

describe('Matrix', () => {
  it('renders spec rows against code columns', () => {
    render(Matrix, { view, expanded: ['src'], onexpand: vi.fn(), oncollapse: vi.fn() });
    const table = screen.getByRole('table', { name: 'Traceability matrix' });
    expect(within(table).getAllByRole('rowheader').map((h) => h.textContent?.replace(/\s+/g, ' ').trim())).toEqual([
      'US1 Search papers',
      'FR-001 Search by title',
      'Shared tasks',
    ]);
    expect(within(table).getAllByRole('columnheader').slice(1).map((h) => h.getAttribute('title'))).toEqual([
      'src/api/ (4 files)',
      'src/main.ts',
    ]);
  });

  it('marks each cell with its provenance and confidence', () => {
    render(Matrix, { view, expanded: [], onexpand: vi.fn(), oncollapse: vi.fn() });
    expect(screen.getByLabelText('US1 × src/api/: explicit')).toHaveClass('explicit');
    expect(screen.getByLabelText('FR-001 × src/api/: inferred, confidence 0.62')).toHaveClass('inferred');
    expect(screen.getByLabelText('Shared tasks × src/main.ts: explicit')).toBeInTheDocument();
  });

  it('expands a folder column and collapses an expanded folder', async () => {
    const onexpand = vi.fn();
    const oncollapse = vi.fn();
    render(Matrix, { view, expanded: ['src'], onexpand, oncollapse });
    await fireEvent.click(screen.getByRole('button', { name: 'Expand src/api/' }));
    expect(onexpand).toHaveBeenCalledWith('src/api');
    await fireEvent.click(screen.getByRole('button', { name: 'Collapse src/' }));
    expect(oncollapse).toHaveBeenCalledWith('src');
  });
});

describe('ProvenanceFilter', () => {
  it('toggles a provenance', async () => {
    const onchange = vi.fn();
    render(ProvenanceFilter, { selected: new Set<LinkClass>(['explicit', 'inferred']), counts: { explicit: 3, derived: 0, inferred: 5, ai: 0 }, onchange });
    expect(screen.getByLabelText('Explicit (3)')).toBeChecked();
    expect(screen.getByLabelText('Derived (0)')).toBeDisabled();
    expect(screen.queryByLabelText(/Inferred by AI/)).toBeNull();
    await fireEvent.click(screen.getByLabelText('Inferred by names (5)'));
    expect(onchange).toHaveBeenCalledWith(new Set(['explicit']));
  });

  it('separates links inferred by AI once there are some', async () => {
    const onchange = vi.fn();
    render(ProvenanceFilter, { selected: new Set<LinkClass>(['explicit', 'inferred', 'ai']), counts: { explicit: 3, derived: 0, inferred: 5, ai: 4 }, onchange });
    await fireEvent.click(screen.getByLabelText('Inferred by AI (4)'));
    expect(onchange).toHaveBeenCalledWith(new Set(['explicit', 'inferred']));
  });
});
