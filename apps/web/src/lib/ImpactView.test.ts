import type { FileImpact } from '@spectra/core';
import { fireEvent, render, screen, within } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
import ImpactView from './ImpactView.svelte';

const impact: FileImpact = {
  file: { id: 'file:internal/server/router.go', path: 'internal/server/router.go', test: false },
  principles: [{ id: 'principle:simplicity', label: 'I. Simplicity' }],
  features: [{ id: '002', title: 'JWT' }],
  items: [
    { id: '002/US1', kind: 'story', label: 'US1', text: 'Login', featureId: '002', provenance: 'explicit' },
    { id: '002/FR-010', kind: 'requirement', label: 'FR-010', text: 'POST /auth/login', featureId: '002', provenance: 'inferred', confidence: 0.8 },
  ],
  tasks: [{ id: '002/T104', label: 'T104', text: 'Wire routes', featureId: '002', done: true }],
  edges: [
    { from: 'principle:simplicity', to: 'feature:002', kind: 'complies', cls: 'pass' },
    { from: 'feature:002', to: '002/US1', kind: 'contains', cls: '' },
    { from: '002/US1', to: '002/T104', kind: 'implements', cls: 'explicit' },
    { from: '002/T104', to: 'file:internal/server/router.go', kind: 'reaches', cls: 'explicit' },
    { from: '002/FR-010', to: 'file:internal/server/router.go', kind: 'reaches', cls: 'inferred' },
  ],
  uses: ['file:internal/handlers/auth_handler.go'],
  usedBy: ['file:cmd/api/main.go', 'file:tests/integration/test_server_test.go'],
  dependents: 3,
};
const files = ['file:internal/server/router.go', 'file:cmd/api/main.go', 'file:internal/handlers/auth_handler.go'];

describe('ImpactView', () => {
  it('lays out the spec layers, the file and its imports', () => {
    render(ImpactView, { impact, files, onpick: vi.fn(), onselect: vi.fn(), onview: vi.fn() });
    const col = (name: string) => within(screen.getByRole('region', { name }));
    expect(col('Principles').getByRole('button', { name: 'I. Simplicity' })).toBeInTheDocument();
    expect(col('Features').getByRole('button', { name: '002 JWT' })).toBeInTheDocument();
    expect(col('Specification').getByRole('button', { name: /^FR-010 POST \/auth\/login · inferred 0\.80$/ })).toBeInTheDocument();
    expect(col('Tasks').getByRole('button', { name: 'T104 Wire routes (done)' })).toBeInTheDocument();
    expect(col('Uses').getByRole('button', { name: 'internal/handlers/auth_handler.go' })).toBeInTheDocument();
    expect(col('Used by').getAllByRole('button')).toHaveLength(2);
    expect(screen.getByText('3 files depend on it')).toBeInTheDocument();
    expect(screen.getByText('1 feature · 2 spec items · 1 task')).toBeInTheDocument();
  });

  it('recenters on a used or using file, selects spec items and tasks, and opens the file in the viewer', async () => {
    const onpick = vi.fn();
    const onselect = vi.fn();
    const onview = vi.fn();
    render(ImpactView, { impact, files, onpick, onselect, onview });
    await fireEvent.click(screen.getByRole('button', { name: 'cmd/api/main.go' }));
    await fireEvent.click(screen.getByRole('button', { name: /^FR-010 / }));
    await fireEvent.click(screen.getByRole('button', { name: 'T104 Wire routes (done)' }));
    await fireEvent.click(screen.getByRole('button', { name: '002 JWT' }));
    await fireEvent.click(screen.getByRole('button', { name: 'Open internal/server/router.go in the source viewer' }));
    expect(onpick).toHaveBeenCalledWith('file:cmd/api/main.go');
    expect(onselect.mock.calls).toEqual([[{ kind: 'element', id: '002/FR-010' }], [{ kind: 'task', id: '002/T104' }], [{ kind: 'feature', id: '002' }]]);
    expect(onview).toHaveBeenCalledWith('internal/server/router.go');
  });

  it('picks a file by path', async () => {
    const onpick = vi.fn();
    render(ImpactView, { impact: null, files, onpick, onselect: vi.fn(), onview: vi.fn() });
    expect(screen.getByText(/Choose a file/)).toBeInTheDocument();
    const input = screen.getByLabelText('File');
    await fireEvent.input(input, { target: { value: 'cmd/api/main.go' } });
    await fireEvent.change(input, { target: { value: 'cmd/api/main.go' } });
    expect(onpick).toHaveBeenCalledWith('file:cmd/api/main.go');
  });

  it('says when no specification reaches the file', () => {
    render(ImpactView, { impact: { ...impact, principles: [], features: [], items: [], tasks: [], edges: [] }, files, onpick: vi.fn(), onselect: vi.fn(), onview: vi.fn() });
    expect(screen.getByText('No specification reaches this file with the links shown.')).toBeInTheDocument();
  });
});
