import type { GapSummary as Summary } from '@spectra/core';
import { fireEvent, render, screen } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
import GapSummary from './GapSummary.svelte';

const summary: Summary = {
  requirements: ['001/FR-002', '001/FR-003'],
  files: ['file:backend/test-performance.js'],
  missingFiles: [{ kind: 'missing-file', featureId: '001', nodeId: '001/T055', path: 'backend/src/services/cache.js', message: 'T055 names a missing file' }],
  missingArtifacts: [{ kind: 'missing-artifact', featureId: '001', message: 'No tasks.md' }],
};
const titles: Record<string, string> = { '001/FR-002': 'Store papers', '001/FR-003': 'Browse papers' };

describe('GapSummary', () => {
  it('counts and lists each kind of gap', () => {
    render(GapSummary, { summary, titleOf: (id: string) => titles[id] ?? id, onselect: vi.fn() });
    expect(screen.getByText('Requirements with no code (2)')).toBeInTheDocument();
    expect(screen.getByText('Code no specification reaches (1)')).toBeInTheDocument();
    expect(screen.getByText('Files named by tasks that do not exist (1)')).toBeInTheDocument();
    expect(screen.getByText('Features missing artifacts (1)')).toBeInTheDocument();
  });

  it('selects the element, file or task behind a gap', async () => {
    const onselect = vi.fn();
    render(GapSummary, { summary, titleOf: (id: string) => titles[id] ?? id, onselect });
    await fireEvent.click(screen.getByRole('button', { name: '001/FR-002 Store papers' }));
    expect(onselect).toHaveBeenCalledWith({ kind: 'element', id: '001/FR-002' });
    await fireEvent.click(screen.getByRole('button', { name: 'backend/test-performance.js' }));
    expect(onselect).toHaveBeenCalledWith({ kind: 'file', id: 'file:backend/test-performance.js' });
    await fireEvent.click(screen.getByRole('button', { name: '001/T055 backend/src/services/cache.js' }));
    expect(onselect).toHaveBeenCalledWith({ kind: 'task', id: '001/T055' });
  });
});
