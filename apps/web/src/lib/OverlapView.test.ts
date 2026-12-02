import type { FeatureOverlap } from '@spectra/core';
import { fireEvent, render, screen, within } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
import OverlapView from './OverlapView.svelte';

const view: FeatureOverlap = {
  features: [
    { id: '004', title: 'REST API', files: 30 },
    { id: '005', title: 'Scheduler', files: 30 },
    { id: '006', title: 'Client CLI', files: 17 },
  ],
  cells: [
    { a: '004', b: '005', shared: ['file:src/Server/Program.cs', 'file:src/Server/SettingsEndpoints.cs'] },
    { a: '005', b: '006', shared: ['file:src/Cli/Program.cs'] },
  ],
  hotspots: [
    { file: 'file:src/Server/Program.cs', features: ['004', '005'] },
    { file: 'file:src/Cli/Program.cs', features: ['005', '006'] },
  ],
};

describe('OverlapView', () => {
  it('draws a symmetric matrix in feature order, with own counts on the diagonal', () => {
    render(OverlapView, { view, onselectfile: vi.fn(), onselectfeature: vi.fn() });
    const table = screen.getByRole('table', { name: 'Feature overlap' });
    expect(within(table).getAllByRole('rowheader').map((h) => h.textContent?.trim())).toEqual(['004 REST API', '005 Scheduler', '006 Client CLI']);
    expect(screen.getByRole('button', { name: '004 × 005: 2 shared files' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '005 × 004: 2 shared files' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '004: 30 files' })).toHaveClass('diag');
    expect(screen.queryByRole('button', { name: /^004 × 006/ })).toBeNull();
  });

  it('lists hotspots with their features, most first', () => {
    render(OverlapView, { view, onselectfile: vi.fn(), onselectfeature: vi.fn() });
    const hot = screen.getByRole('region', { name: 'Hotspots' });
    expect(within(hot).getAllByRole('button').map((b) => b.getAttribute('aria-label'))).toEqual([
      'src/Server/Program.cs · 2 features',
      'src/Cli/Program.cs · 2 features',
    ]);
    expect(within(hot).getAllByText('004')).toHaveLength(1);
  });

  it('lists the shared files of a cell, and hands files and features over', async () => {
    const onselectfile = vi.fn();
    const onselectfeature = vi.fn();
    render(OverlapView, { view, onselectfile, onselectfeature });
    await fireEvent.click(screen.getByRole('button', { name: '004 × 005: 2 shared files' }));
    const list = screen.getByRole('region', { name: 'Shared by 004 and 005' });
    await fireEvent.click(within(list).getByRole('button', { name: 'src/Server/SettingsEndpoints.cs' }));
    expect(onselectfile).toHaveBeenCalledWith('file:src/Server/SettingsEndpoints.cs');
    await fireEvent.click(screen.getByRole('button', { name: 'Select feature 006' }));
    expect(onselectfeature).toHaveBeenCalledWith('006');
  });

  it('says when nothing is shared', () => {
    render(OverlapView, { view: { ...view, cells: [], hotspots: [] }, onselectfile: vi.fn(), onselectfeature: vi.fn() });
    expect(screen.getByText('No file is reached by two or more features.')).toBeInTheDocument();
  });
});
