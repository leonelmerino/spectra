import type { FeatureScorecard } from '@spectra/core';
import { fireEvent, render, screen, within } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
import ScorecardsView from './ScorecardsView.svelte';

const card = (over: Partial<FeatureScorecard>): FeatureScorecard => ({
  id: '001', title: 'First',
  counts: { stories: 2, requirements: 4, criteria: 1, tasks: 10 },
  requirements: { explicit: 1, derived: 0, inferred: 2, none: 1 },
  stories: { total: 2, withCode: 1 },
  tasks: { total: 10, done: 7 },
  files: { explicit: 3, derived: 0, inferred: 1 },
  checks: [{ id: 'R2', met: true, detail: '2 stories' }, { id: 'R4', met: false, detail: 'no task is tagged' }],
  constitutionCheck: false,
  issues: { absentPaths: 29, stalePrinciples: 1, unparsed: 0, missingArtifacts: 0 },
  coverage: 0.75,
  issueCount: 32,
  ...over,
});

const cards = [
  card({}),
  card({
    id: '002', title: 'Second', counts: { stories: 1, requirements: 0, criteria: 0, tasks: 0 }, requirements: { explicit: 0, derived: 0, inferred: 0, none: 0 },
    stories: { total: 1, withCode: 1 }, tasks: { total: 0, done: 0 }, checks: [], constitutionCheck: true,
    issues: { absentPaths: 0, stalePrinciples: 0, unparsed: 0, missingArtifacts: 0 }, coverage: null, issueCount: 0,
  }),
  card({ id: '003', title: 'Third', coverage: 0.25, requirements: { explicit: 0, derived: 0, inferred: 1, none: 3 }, issueCount: 1, issues: { absentPaths: 1, stalePrinciples: 0, unparsed: 0, missingArtifacts: 0 }, constitutionCheck: null }),
];

const order = () => screen.getAllByRole('article').map((a) => a.getAttribute('aria-label'));

describe('ScorecardsView', () => {
  it('shows one card per feature with counts, bars on one scale, checks and issues', () => {
    render(ScorecardsView, { cards, onopen: vi.fn() });
    expect(order()).toEqual(['Feature 001 First', 'Feature 002 Second', 'Feature 003 Third']);
    const first = within(screen.getByRole('article', { name: 'Feature 001 First' }));
    expect(first.getByText('2 stories · 4 requirements · 1 criterion · 10 tasks')).toBeInTheDocument();
    expect(first.getByRole('meter', { name: 'Requirements with code' })).toHaveAttribute('aria-valuetext', '3 of 4 (75%): 1 explicit, 2 inferred');
    expect(first.getByRole('meter', { name: 'Stories with code' })).toHaveAttribute('aria-valuenow', '50');
    expect(first.getByRole('meter', { name: 'Tasks done' })).toHaveAttribute('aria-valuetext', '7 of 10 (70%)');
    expect(first.getByRole('meter', { name: 'Files reached explicitly' })).toHaveAttribute('aria-valuetext', '3 of 4 (75%)');
    expect(first.getByText('R2 ✓')).toHaveAttribute('title', '2 stories');
    expect(first.getByText('R4 ✗')).toHaveAttribute('title', 'no task is tagged');
    expect(first.getByText('Constitution Check ✗')).toBeInTheDocument();
    expect(first.getByRole('button', { name: '29 absent paths' })).toBeInTheDocument();
    expect(first.getByRole('button', { name: '1 stale principle reference' })).toBeInTheDocument();
    expect(first.getByText('32 issues')).toBeInTheDocument();
  });

  it('says "none" when a bar has nothing to measure, and leaves out the Constitution Check without a constitution', () => {
    render(ScorecardsView, { cards, onopen: vi.fn() });
    const second = within(screen.getByRole('article', { name: 'Feature 002 Second' }));
    expect(second.getByRole('meter', { name: 'Requirements with code' })).toHaveAttribute('aria-valuetext', 'no requirements');
    expect(second.getByRole('meter', { name: 'Tasks done' })).toHaveAttribute('aria-valuetext', 'no tasks');
    expect(second.getByText('No issues')).toBeInTheDocument();
    const third = within(screen.getByRole('article', { name: 'Feature 003 Third' }));
    expect(third.queryByText(/Constitution Check/)).toBeNull();
  });

  it('orders by least covered first and by most issues first', async () => {
    render(ScorecardsView, { cards, onopen: vi.fn() });
    await fireEvent.change(screen.getByLabelText('Order'), { target: { value: 'coverage' } });
    expect(order()).toEqual(['Feature 003 Third', 'Feature 001 First', 'Feature 002 Second']);
    await fireEvent.change(screen.getByLabelText('Order'), { target: { value: 'issues' } });
    expect(order()).toEqual(['Feature 001 First', 'Feature 003 Third', 'Feature 002 Second']);
  });

  it('opens a feature from its title or from an issue', async () => {
    const onopen = vi.fn();
    render(ScorecardsView, { cards, onopen });
    await fireEvent.click(screen.getByRole('button', { name: 'Open 003 Third in the dashboard' }));
    await fireEvent.click(screen.getByRole('button', { name: '29 absent paths' }));
    expect(onopen.mock.calls).toEqual([['003'], ['001']]);
  });
});
