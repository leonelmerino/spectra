import type { Related, SpecItem } from '@spectra/core';
import { fireEvent, render, screen } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
import SpecPanel from './SpecPanel.svelte';

const cov = (explicit: number, inferred: number) => ({ explicit, derived: 0, inferred });
const items: SpecItem[] = [
  {
    id: '004', kind: 'feature', featureId: '004', label: '004', title: 'REST API', coverage: cov(3, 1), gap: false,
    children: [
      {
        id: '004/US1', kind: 'story', featureId: '004', label: 'US1', title: 'Bulk import', coverage: cov(2, 1), gap: false,
        children: [{ id: '004/FR-001', kind: 'requirement', featureId: '004', label: 'FR-001', title: 'Accept a bulk import', coverage: cov(0, 1), gap: false, children: [] }],
      },
      { id: '004/US2', kind: 'story', featureId: '004', label: 'US2', title: 'Settings', coverage: cov(0, 0), gap: true, children: [] },
    ],
  },
];
const rel = (o: Partial<Record<keyof Related, string[]>>): Related => ({
  elements: new Set(o.elements ?? []), files: new Set(o.files ?? []), tasks: new Set(o.tasks ?? []), features: new Set(o.features ?? []),
});

describe('SpecPanel', () => {
  it('shows features and stories with coverage, and requirements on demand', async () => {
    render(SpecPanel, { items, related: null, selected: null, onselect: vi.fn() });
    expect(screen.getByRole('button', { name: '004/US1 Bulk import' })).toHaveTextContent('3 files');
    expect(screen.getByRole('button', { name: '004/US2 Settings' })).toHaveTextContent('no code');
    expect(screen.getByRole('button', { name: '004/US2 Settings' })).toHaveClass('gap');
    expect(screen.queryByRole('button', { name: '004/FR-001 Accept a bulk import' })).toBeNull();
    await fireEvent.click(screen.getByRole('button', { name: 'Show requirements of 004/US1' }));
    expect(screen.getByRole('button', { name: '004/FR-001 Accept a bulk import' })).toBeInTheDocument();
  });

  it('selects an element and reflects what is related', async () => {
    const onselect = vi.fn();
    render(SpecPanel, { items, related: rel({ elements: ['004/US1'], features: ['004'] }), selected: '004/US1', onselect });
    expect(screen.getByRole('button', { name: '004/US1 Bulk import' })).toHaveClass('hl');
    expect(screen.getByRole('button', { name: '004/US1 Bulk import' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: '004/US2 Settings' })).toHaveClass('dim');
    await fireEvent.click(screen.getByRole('button', { name: '004/US2 Settings' }));
    expect(onselect).toHaveBeenCalledWith({ kind: 'element', id: '004/US2' });
  });
});


describe('SpecPanel readability (US5 revision)', () => {
  it('states coverage in words and explains the bar in a legend', () => {
    render(SpecPanel, { items, related: null, selected: null, onselect: vi.fn() });
    expect(screen.getByRole('button', { name: '004/US1 Bulk import' })).toHaveTextContent('3 files: 2 explicit, 1 inferred');
    expect(screen.getByText(/bar length = files reached/)).toBeInTheDocument();
  });

  it('labels the requirement toggle with its count, and shows requirements when asked to expand all', () => {
    const { unmount } = render(SpecPanel, { items, related: null, selected: null, onselect: vi.fn() });
    expect(screen.getByRole('button', { name: 'Show requirements of 004/US1' })).toHaveTextContent('1 requirement');
    unmount();
    render(SpecPanel, { items, related: null, selected: null, expandAll: true, onselect: vi.fn() });
    expect(screen.getByRole('button', { name: '004/FR-001 Accept a bulk import' })).toBeInTheDocument();
  });

  it('follows the open features it is given, and reports toggles (014)', async () => {
    const ontoggle = vi.fn();
    render(SpecPanel, { items, related: null, selected: null, onselect: vi.fn(), open: new Set<string>(), ontoggle });
    const feat = screen.getByRole('button', { name: '004 REST API' });
    expect(feat).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('button', { name: '004/US1 Bulk import' })).toBeNull();
    await fireEvent.click(feat);
    expect(ontoggle).toHaveBeenCalledWith('004');
  });
});
