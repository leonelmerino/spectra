import type { Detail } from '@spectra/core';
import { fireEvent, render, screen } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
import DetailPanel from './DetailPanel.svelte';

const detail: Detail = {
  title: '001/FR-001 Create categories',
  subtitle: 'requirement · 2 links',
  source: { path: 'specs/001-x/spec.md', line: 12, excerpt: 'System MUST create Categories', highlights: [] },
  items: [
    {
      from: '001/US1', file: 'file:src/a.ts', provenance: 'explicit', label: 'T001 names src/a.ts', linkIds: ['l1'],
      spec: { path: 'specs/001-x/tasks.md', line: 7, excerpt: 'T001 [US1] Create src/a.ts', highlights: [] },
    },
    {
      from: '001/FR-001', file: 'file:src/b.ts', provenance: 'inferred', confidence: 0.62, label: 'Names in common', linkIds: ['l2'],
      spec: { path: 'specs/001-x/spec.md', line: 12, excerpt: 'System MUST create Categories', highlights: [[19, 29]] },
      code: { path: 'src/b.ts', line: 2, excerpt: 'export function createCategory() {}', highlights: [[22, 30]] },
    },
  ],
};

describe('DetailPanel', () => {
  it('lists the evidence of every link with provenance, confidence and highlighted names', () => {
    render(DetailPanel, { detail, onselect: vi.fn(), onview: vi.fn() });
    expect(screen.getByRole('heading', { name: '001/FR-001 Create categories' })).toBeInTheDocument();
    expect(screen.getByText('explicit')).toBeInTheDocument();
    expect(screen.getByText('inferred 0.62')).toBeInTheDocument();
    expect(screen.getAllByText('Categories', { selector: 'mark' })).toHaveLength(1);
    expect(screen.getByText('Category', { selector: 'mark' })).toBeInTheDocument();
  });

  it('opens an evidence line in the source viewer, at its line (006)', async () => {
    const onview = vi.fn();
    render(DetailPanel, { detail, onselect: vi.fn(), onview });
    await fireEvent.click(screen.getByRole('button', { name: 'Open src/b.ts at line 2' }));
    expect(onview).toHaveBeenCalledWith('src/b.ts', 2);
  });

  it('says what to do when nothing is selected', () => {
    render(DetailPanel, { detail: null, onselect: vi.fn(), onview: vi.fn() });
    expect(screen.getByText(/Select a story, requirement, task or file/)).toBeInTheDocument();
  });
});
