import { fireEvent, render, screen, within } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
import FeaturePicker from './FeaturePicker.svelte';
import type { FeatureSummary } from './summary.ts';

const features: FeatureSummary[] = [
  {
    id: '001', dir: 'specs/001-sunny-sunday', title: 'Spec: Relego',
    counts: { stories: 0, requirements: 0, criteria: 0, tasks: 0 }, unmet: ['R2', 'R3', 'R4'],
  },
  {
    id: '004', dir: 'specs/004-rest-api-storage', title: 'REST API & Storage Layer',
    counts: { stories: 5, requirements: 22, criteria: 8, tasks: 39 }, unmet: [],
  },
];

describe('FeaturePicker', () => {
  it('lists features with their counts', () => {
    render(FeaturePicker, { features, selected: null, onselect: vi.fn() });
    const item = screen.getByRole('button', { name: /004 REST API & Storage Layer/ });
    expect(within(item).getByText('5 stories')).toBeInTheDocument();
    expect(within(item).getByText('22 requirements')).toBeInTheDocument();
    expect(within(item).getByText('39 tasks')).toBeInTheDocument();
  });

  it('flags features that miss Repository Requirements', () => {
    render(FeaturePicker, { features, selected: null, onselect: vi.fn() });
    const item = screen.getByRole('button', { name: /001 Spec: Relego/ });
    expect(within(item).getByText('3 requirements not met')).toBeInTheDocument();
  });

  it('selects one feature at a time', async () => {
    const onselect = vi.fn();
    render(FeaturePicker, { features, selected: '004', onselect });
    expect(screen.getByRole('button', { name: /004/ })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: /001/ })).toHaveAttribute('aria-pressed', 'false');
    await fireEvent.click(screen.getByRole('button', { name: /001/ }));
    expect(onselect).toHaveBeenCalledWith('001');
  });
});
