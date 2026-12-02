import type { SpecEvolution } from '@spectra/core';
import { fireEvent, render, screen, within } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
import EvolutionView from './EvolutionView.svelte';

const view: SpecEvolution = {
  features: [
    {
      id: '002', title: 'Core', tasks: { done: 29, total: 29 },
      introduced: [{ file: 'file:src/Program.cs', laterBy: ['004'] }],
      modified: [],
      absent: [{ path: 'src/Core/Models/Highlight.cs', taskId: '002/T011' }],
    },
    {
      id: '004', title: 'REST API', tasks: { done: 39, total: 39 },
      introduced: [{ file: 'file:src/Sync.cs', laterBy: [] }],
      modified: [{ file: 'file:src/Program.cs', from: '002' }],
      absent: [],
    },
  ],
  arcs: [{ from: '002', to: '004', files: ['file:src/Program.cs'] }],
};

describe('EvolutionView', () => {
  it('draws one column per feature with its counts, and arcs between features', () => {
    render(EvolutionView, { view, onselectfile: vi.fn(), onselecttask: vi.fn() });
    expect(screen.getByText(/explicit links only/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '002 Core: 1 introduced, 0 modified, 1 absent now' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '004 REST API: 1 introduced, 1 modified, 0 absent now' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '002 → 004: 1 file' })).toBeInTheDocument();
  });

  it('lists what a feature introduced, modified and names but is absent, and opens the task behind an absent path', async () => {
    const onselecttask = vi.fn();
    const onselectfile = vi.fn();
    render(EvolutionView, { view, onselectfile, onselecttask });
    await fireEvent.click(screen.getByRole('button', { name: /^002 Core:/ }));
    const panel = screen.getByRole('region', { name: 'Feature 002' });
    expect(within(panel).getByText('Introduced (1)')).toBeInTheDocument();
    expect(within(panel).getByText('Absent now (1)')).toBeInTheDocument();
    await fireEvent.click(within(panel).getByRole('button', { name: 'src/Core/Models/Highlight.cs — T011' }));
    expect(onselecttask).toHaveBeenCalledWith('002/T011');
    await fireEvent.click(within(panel).getByRole('button', { name: 'src/Program.cs' }));
    expect(onselectfile).toHaveBeenCalledWith('file:src/Program.cs');
  });

  it('lists the files an arc carries', async () => {
    render(EvolutionView, { view, onselectfile: vi.fn(), onselecttask: vi.fn() });
    await fireEvent.click(screen.getByRole('button', { name: '002 → 004: 1 file' }));
    const panel = screen.getByRole('region', { name: '002 → 004' });
    expect(within(panel).getByRole('button', { name: 'src/Program.cs' })).toBeInTheDocument();
  });
});
