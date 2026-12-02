import type { ConfidenceView as View } from '@spectra/core';
import { fireEvent, render, screen, within } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
import ConfidenceView from './ConfidenceView.svelte';

const bins = Array.from({ length: 20 }, (_, i) => ({ from: i / 20, to: (i + 1) / 20, kept: 0, dropped: 0 }));
bins[8] = { from: 0.4, to: 0.45, kept: 0, dropped: 3 };
bins[18] = { from: 0.9, to: 0.95, kept: 5, dropped: 0 };
const view: View = {
  total: 8, bins, threshold: 0.6, kept: 5, dropped: 3,
  losing: [{ id: '002/FR-020', kind: 'requirement', label: 'FR-020', text: 'Log failures' }],
  unreached: ['file:internal/http/middleware/logging.go'],
};

describe('ConfidenceView', () => {
  it('draws the histogram from θ, with kept and dropped links per bin', () => {
    render(ConfidenceView, { view, min: 0.3, onthreshold: vi.fn(), onselect: vi.fn(), onselectfile: vi.fn() });
    const chart = screen.getByRole('group', { name: 'Confidence of inferred links' });
    const bars = within(chart).getAllByRole('img');
    expect(bars).toHaveLength(14); // 0.30 … 1.00
    expect(within(chart).getByRole('img', { name: '0.40–0.45: 0 kept, 3 dropped' })).toBeInTheDocument();
    expect(within(chart).getByRole('img', { name: '0.90–0.95: 5 kept, 0 dropped' })).toBeInTheDocument();
    expect(screen.getByText('5 of 8 inferred links kept (63%) · 3 dropped')).toBeInTheDocument();
  });

  it('moves the threshold, resets it, and lists what would be lost', async () => {
    const onthreshold = vi.fn();
    const onselect = vi.fn();
    const onselectfile = vi.fn();
    render(ConfidenceView, { view, min: 0.3, onthreshold, onselect, onselectfile });
    const slider = screen.getByRole('slider', { name: 'Minimum confidence' });
    expect(slider).toHaveValue('0.6');
    await fireEvent.input(slider, { target: { value: '0.75' } });
    await fireEvent.click(screen.getByRole('button', { name: 'Reset to 0.30' }));
    expect(onthreshold.mock.calls).toEqual([[0.75], [0.3]]);
    const losing = screen.getByRole('region', { name: 'Would lose all their code' });
    await fireEvent.click(within(losing).getByRole('button', { name: /^002\/FR-020 Log failures$/ }));
    expect(onselect).toHaveBeenCalledWith('002/FR-020');
    const files = screen.getByRole('region', { name: 'No specification would reach' });
    await fireEvent.click(within(files).getByRole('button', { name: 'internal/http/middleware/logging.go' }));
    expect(onselectfile).toHaveBeenCalledWith('file:internal/http/middleware/logging.go');
  });

  it('says when there are no inferred links, and disables the threshold', () => {
    render(ConfidenceView, { view: { ...view, total: 0, kept: 0, dropped: 0, losing: [], unreached: [], bins: bins.map((b) => ({ ...b, kept: 0, dropped: 0 })) }, min: 0.3, onthreshold: vi.fn(), onselect: vi.fn(), onselectfile: vi.fn() });
    expect(screen.getByText(/No inferred links/)).toBeInTheDocument();
    expect(screen.getByRole('slider', { name: 'Minimum confidence' })).toBeDisabled();
  });
});
