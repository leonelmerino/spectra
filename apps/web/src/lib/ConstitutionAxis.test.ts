import type { ConstitutionView, Related } from '@spectra/core';
import { fireEvent, render, screen } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
import ConstitutionAxis from './ConstitutionAxis.svelte';

const view: ConstitutionView = {
  principles: [
    { id: 'principle:client-server-separation', label: 'I. Client/Server Separation', weight: 11, gap: false },
    { id: 'principle:local-processing-only', label: 'III. Local Processing Only', weight: 1, gap: false },
    { id: 'principle:unused', label: 'IV. Unused', weight: 0, gap: true },
  ],
  features: [{ id: '004', title: 'REST API', weight: 5, hasCheck: true }],
  edges: [{ principle: 'principle:client-server-separation', feature: '004', status: 'pass', linkId: 'l1' }],
  stale: [{ featureId: '004', text: 'II. CLI-First, No GUI', loc: { path: 'specs/004-x/plan.md', line: 30 } }],
};

describe('ConstitutionAxis', () => {
  it('lists the principles with how many features cite them, and marks the unused ones', () => {
    render(ConstitutionAxis, { view, related: null, selected: null, onselect: vi.fn() });
    const p = screen.getByRole('button', { name: 'I. Client/Server Separation · cited by 11 features' });
    expect(p).toHaveAttribute('data-node-id', 'principle:client-server-separation');
    expect(screen.getByRole('button', { name: 'IV. Unused · cited by 0 features' })).toHaveClass('gap');
    expect(screen.getByRole('button', { name: 'III. Local Processing Only · cited by 1 feature' })).toBeInTheDocument();
  });

  it('selects a principle, and a feature through its stale reference', async () => {
    const onselect = vi.fn();
    render(ConstitutionAxis, { view, related: null, selected: null, onselect });
    await fireEvent.click(screen.getByRole('button', { name: /^I\. Client\/Server Separation/ }));
    expect(onselect).toHaveBeenCalledWith({ kind: 'principle', id: 'principle:client-server-separation' });
    expect(screen.getByText('Stale references (1)')).toBeInTheDocument();
    await fireEvent.click(screen.getByRole('button', { name: '004 · II. CLI-First, No GUI' }));
    expect(onselect).toHaveBeenCalledWith({ kind: 'feature', id: '004' });
  });

  it('highlights the principles related to the selection', () => {
    const related: Related = { elements: new Set(), files: new Set(), tasks: new Set(), features: new Set(['004']), principles: new Set(['principle:client-server-separation']) };
    render(ConstitutionAxis, { view, related, selected: null, onselect: vi.fn() });
    expect(screen.getByRole('button', { name: /^I\. Client/ })).toHaveClass('hl');
    expect(screen.getByRole('button', { name: /^III\. Local/ })).toHaveClass('dim');
  });
});
