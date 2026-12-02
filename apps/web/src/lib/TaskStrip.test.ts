import type { Related, TaskGroup } from '@spectra/core';
import { fireEvent, render, screen } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
import TaskStrip from './TaskStrip.svelte';

const rel = (o: Partial<Record<keyof Related, string[]>>): Related => ({
  elements: new Set(o.elements ?? []), files: new Set(o.files ?? []), tasks: new Set(o.tasks ?? []), features: new Set(o.features ?? []),
});

describe('TaskStrip', () => {
  const groups: TaskGroup[] = [
    {
      featureId: '004', phase: 'Phase 3: User Story 1',
      tasks: [
        { id: '004/T005', featureId: '004', label: 'T005', title: 'Add sync endpoint', phase: 'Phase 3: User Story 1', done: true, storyId: '004/US1', files: [] },
        { id: '004/T006', featureId: '004', label: 'T006', title: 'Add repository', phase: 'Phase 3: User Story 1', done: false, storyId: '004/US1', files: [] },
      ],
    },
  ];

  it('shows tasks by phase with done state, and selects one', async () => {
    const onselect = vi.fn();
    render(TaskStrip, { groups, related: rel({ tasks: ['004/T005'] }), selected: null, onselect });
    expect(screen.getByText('004 · Phase 3: User Story 1')).toBeInTheDocument();
    const t5 = screen.getByRole('button', { name: '004/T005 Add sync endpoint (done)' });
    expect(t5).toHaveClass('done');
    expect(t5).toHaveClass('hl');
    expect(screen.getByRole('button', { name: '004/T006 Add repository (open)' })).toHaveClass('dim');
    await fireEvent.click(t5);
    expect(onselect).toHaveBeenCalledWith({ kind: 'task', id: '004/T005' });
  });
});
