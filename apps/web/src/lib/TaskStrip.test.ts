import type { Related, TaskFeature } from '@spectra/core';
import { fireEvent, render, screen, within } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
import TaskStrip from './TaskStrip.svelte';

const rel = (tasks: string[]): Related => ({ elements: new Set(), files: new Set(), tasks: new Set(tasks), features: new Set() });

const tree: TaskFeature[] = [
  {
    featureId: '004',
    title: 'REST API',
    groups: [
      {
        storyId: '004/US1', label: 'US1', title: 'Bulk import',
        tasks: [
          { id: '004/T005', featureId: '004', label: 'T005', title: 'Add sync endpoint', phase: 'Phase 3: User Story 1', done: true, storyId: '004/US1', files: ['file:src/Sync.cs'], missing: ['src/Gone.cs'] },
          { id: '004/T006', featureId: '004', label: 'T006', title: 'Add repository', phase: 'Phase 3: User Story 1', done: false, storyId: '004/US1', files: [], missing: [] },
        ],
      },
      { storyId: null, label: 'Shared', title: 'Tasks without a story tag', tasks: [] },
    ],
  },
];

describe('TaskStrip (task list)', () => {
  it('shows tasks as readable rows grouped by story, with a done mark', () => {
    render(TaskStrip, { tree, related: null, selected: null, onselect: vi.fn() });
    expect(screen.getByText('US1 Bulk import')).toBeInTheDocument();
    const t5 = screen.getByRole('button', { name: '004/T005 Add sync endpoint (done)' });
    expect(t5).toHaveAttribute('data-node-id', '004/T005');
    expect(t5).toHaveTextContent('T005');
    expect(t5).toHaveTextContent('Add sync endpoint');
    expect(t5).toHaveClass('done');
    expect(screen.getByRole('button', { name: '004/T006 Add repository (open)' })).not.toHaveClass('done');
  });

  it('highlights related tasks and dims the others', () => {
    render(TaskStrip, { tree, related: rel(['004/T005']), selected: null, onselect: vi.fn() });
    expect(screen.getByRole('button', { name: /^004\/T005/ })).toHaveClass('hl');
    expect(screen.getByRole('button', { name: /^004\/T006/ })).toHaveClass('dim');
  });

  it('opens a card under the selected task with status, phase, story and named files', async () => {
    const onselect = vi.fn();
    render(TaskStrip, { tree, related: null, selected: '004/T005', onselect });
    const card = screen.getByRole('region', { name: 'Task 004/T005' });
    expect(card).toHaveTextContent('done');
    expect(card).toHaveTextContent('Phase 3: User Story 1');
    expect(card).toHaveTextContent('US1 Bulk import');
    expect(within(card).getByText('src/Sync.cs')).toBeInTheDocument();
    expect(within(card).getByText(/src\/Gone\.cs/)).toHaveTextContent('missing');
    await fireEvent.click(screen.getByRole('button', { name: /^004\/T006/ }));
    expect(onselect).toHaveBeenCalledWith({ kind: 'task', id: '004/T006' });
  });

  it('collapses a feature to one row with its counts, and reports the toggle (014)', async () => {
    const ontogglefeature = vi.fn();
    const empty: TaskFeature = { featureId: '005', title: 'Empty', groups: [] };
    render(TaskStrip, { tree: [...tree, empty], related: rel(['004/T005']), selected: null, onselect: vi.fn(), open: { features: new Set<string>(), groups: new Set<string>() }, ontogglefeature, ontogglegroup: vi.fn() });
    const row = screen.getByRole('button', { name: '004 REST API · 2 tasks · 1 done' });
    expect(row).toHaveAttribute('aria-expanded', 'false');
    expect(row).toHaveAttribute('data-node-id', 'tasks:004');
    expect(row).toHaveClass('hl');
    expect(screen.queryByRole('button', { name: /^004\/T005/ })).toBeNull();
    expect(screen.getByRole('button', { name: '005 Empty · no tasks' })).toBeInTheDocument();
    await fireEvent.click(row);
    expect(ontogglefeature).toHaveBeenCalledWith('004');
  });

  it('shows an open feature as story groups that open into tasks (014)', async () => {
    const ontogglegroup = vi.fn();
    const ontogglefeature = vi.fn();
    render(TaskStrip, { tree, related: null, selected: null, onselect: vi.fn(), open: { features: new Set(['004']), groups: new Set<string>() }, ontogglefeature, ontogglegroup });
    const head = screen.getByRole('button', { name: '004 REST API · 2 tasks · 1 done' });
    expect(head).toHaveAttribute('aria-expanded', 'true');
    const group = screen.getByRole('button', { name: 'US1 Bulk import · 2 tasks · 1 done' });
    expect(group).toHaveAttribute('aria-expanded', 'false');
    expect(group).toHaveAttribute('data-node-id', 'group:004/US1');
    expect(screen.queryByRole('button', { name: /^004\/T005/ })).toBeNull();
    await fireEvent.click(group);
    expect(ontogglegroup).toHaveBeenCalledWith('004/004/US1');
    await fireEvent.click(head);
    expect(ontogglefeature).toHaveBeenCalledWith('004');
  });
});
