import type { VerificationRow, VerificationView as View } from '@spectra/core';
import { fireEvent, render, screen, within } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
import VerificationView from './VerificationView.svelte';

const row = (label: string, state: VerificationRow['state'], over: Partial<VerificationRow> = {}): VerificationRow => ({
  id: `002/${label}`, kind: label.startsWith('US') ? 'story' : label.startsWith('SC') ? 'criterion' : 'requirement', label, text: `${label} text`, state,
  code: state === 'verified' || state === 'code-only' ? [{ file: 'file:internal/server/router.go', provenance: 'inferred', confidence: 0.8 }] : [],
  tests: state === 'verified' || state === 'tests-only' ? [{ file: 'file:tests/integration/auth_integration_test.go', provenance: 'inferred', confidence: 0.9 }] : [],
  ...over,
});

const view: View = {
  features: [{
    id: '002', title: 'JWT',
    groups: [
      { story: row('US1', 'verified'), items: [row('FR-010', 'verified'), row('FR-014', 'code-only')] },
      { story: null, items: [row('FR-020', 'code-only'), row('SC-001', 'none'), row('FR-099', 'tests-only')] },
    ],
  }],
  totals: { verified: 1, codeOnly: 2, testsOnly: 1, none: 1 },
  orphanTests: ['file:tests/unit/http_contract_test.go'],
  testFiles: 13,
};

describe('VerificationView', () => {
  it('summarizes the states and lists each item with its state, code and tests', () => {
    render(VerificationView, { view, onview: vi.fn(), onselect: vi.fn() });
    expect(screen.getByRole('button', { name: 'Verified (1)' })).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByRole('button', { name: 'Code only (2)' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Tests only (1)' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Nothing (1)' })).toBeInTheDocument();
    const table = screen.getByRole('table', { name: 'Verification of 002 JWT' });
    const fr010 = within(table).getByRole('row', { name: /FR-010/ });
    expect(within(fr010).getByText('verified')).toBeInTheDocument();
    expect(within(fr010).getByText('1 file')).toHaveAttribute('title', 'internal/server/router.go');
    expect(within(fr010).getByRole('button', { name: 'View test tests/integration/auth_integration_test.go' })).toHaveAttribute(
      'title', 'tests/integration/auth_integration_test.go · inferred 0.90',
    );
    expect(within(table).getByText('Unassigned')).toBeInTheDocument();
    expect(screen.getByText('13 test files in the repository')).toBeInTheDocument();
  });

  it('filters by state, and shows all again when the state is pressed twice', async () => {
    render(VerificationView, { view, onview: vi.fn(), onselect: vi.fn() });
    const codeOnly = screen.getByRole('button', { name: 'Code only (2)' });
    await fireEvent.click(codeOnly);
    expect(codeOnly).toHaveAttribute('aria-pressed', 'true');
    const items = () => screen.getAllByRole('button', { name: /^Select 002\// }).map((b) => b.textContent);
    expect(items()).toEqual(['US1', 'FR-014', 'FR-020']);
    await fireEvent.click(codeOnly);
    expect(items()).toHaveLength(6);
  });

  it('opens tests in the viewer, items in the dashboard, and lists the tests no specification reaches', async () => {
    const onview = vi.fn();
    const onselect = vi.fn();
    render(VerificationView, { view, onview, onselect });
    await fireEvent.click(screen.getAllByRole('button', { name: 'View test tests/integration/auth_integration_test.go' })[0]!);
    await fireEvent.click(screen.getByRole('button', { name: 'Select 002/FR-010' }));
    const orphans = screen.getByRole('region', { name: 'Tests no specification reaches' });
    await fireEvent.click(within(orphans).getByRole('button', { name: 'View source of tests/unit/http_contract_test.go' }));
    expect(onview.mock.calls).toEqual([['tests/integration/auth_integration_test.go'], ['tests/unit/http_contract_test.go']]);
    expect(onselect).toHaveBeenCalledWith('002/FR-010');
  });

  it('says when the repository has no tests', () => {
    render(VerificationView, { view: { ...view, testFiles: 0, orphanTests: [] }, onview: vi.fn(), onselect: vi.fn() });
    expect(screen.getByText(/No test files found/)).toBeInTheDocument();
  });
});
