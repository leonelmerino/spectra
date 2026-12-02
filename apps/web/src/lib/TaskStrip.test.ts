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
});
