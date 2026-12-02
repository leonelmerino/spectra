import type { VocabularyView as View } from '@spectra/core';
import { fireEvent, render, screen, within } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
import VocabularyView from './VocabularyView.svelte';

const view: View = {
  specOnly: [{ term: 'citation', display: 'citation', items: ['001/FR-002', '001/FR-007'], files: [] }],
  shared: [
    { term: 'route:post:/auth/login', display: 'POST /auth/login', items: ['002/FR-010'], files: ['file:internal/server/router.go', 'file:tests/a_test.go'] },
    { term: 'category', display: 'category', items: ['001/FR-001'], files: ['file:internal/models/category.go'] },
  ],
  codeOnly: [{ term: 'logger', display: 'logger', items: [], files: ['file:cmd/main.go'] }],
};

const props = () => ({ view, onselect: vi.fn(), onview: vi.fn() });

describe('VocabularyView', () => {
  it('shows the three lists with counts', () => {
    render(VocabularyView, props());
    const spec = within(screen.getByRole('region', { name: 'Only in the specification' }));
    expect(spec.getByRole('heading')).toHaveTextContent('Only in the specification (1)');
    expect(spec.getByRole('button', { name: 'citation · 2 spec items' })).toBeInTheDocument();
    const both = within(screen.getByRole('region', { name: 'In both' }));
    expect(both.getAllByRole('button').map((b) => b.getAttribute('aria-label'))).toEqual([
      'POST /auth/login · 1 spec item, 2 files',
      'category · 1 spec item, 1 file',
    ]);
    expect(within(screen.getByRole('region', { name: 'Only in code' })).getByRole('button', { name: 'logger · 1 file' })).toBeInTheDocument();
  });

  it('filters the lists by a search', async () => {
    render(VocabularyView, props());
    await fireEvent.input(screen.getByRole('searchbox', { name: 'Search terms' }), { target: { value: 'login' } });
    expect(within(screen.getByRole('region', { name: 'In both' })).getAllByRole('button')).toHaveLength(1);
    expect(within(screen.getByRole('region', { name: 'Only in the specification' })).queryAllByRole('button')).toHaveLength(0);
  });

  it('opens a term, its spec items in the dashboard and its files in the viewer', async () => {
    const p = props();
    render(VocabularyView, p);
    await fireEvent.click(screen.getByRole('button', { name: 'POST /auth/login · 1 spec item, 2 files' }));
    const panel = within(screen.getByRole('region', { name: 'Term POST /auth/login' }));
    await fireEvent.click(panel.getByRole('button', { name: '002/FR-010' }));
    await fireEvent.click(panel.getByRole('button', { name: 'internal/server/router.go' }));
    expect(p.onselect).toHaveBeenCalledWith('002/FR-010');
    expect(p.onview).toHaveBeenCalledWith('internal/server/router.go');
  });
});
