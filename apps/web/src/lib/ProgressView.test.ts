import type { TaskProgress } from '@spectra/core';
import { fireEvent, render, screen, within } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
import ProgressView from './ProgressView.svelte';

const task = (label: string, done: boolean, parallel = false) => ({ id: `005/${label}`, label, text: `${label} text`, done, parallel, storyRef: 'US1' });
const progress: TaskProgress = {
  features: [
    {
      id: '004', title: 'REST API', total: 3, done: 3, parallel: 1, state: 'done', stoppedAt: null,
      phases: [{ name: 'Phase 1: Setup', total: 3, done: 3, parallel: 1, tasks: [task('T001', true, true), task('T002', true), task('T003', true)] }],
    },
    {
      id: '005', title: 'Scheduler', total: 4, done: 2, parallel: 0, state: 'in-progress', stoppedAt: 'Phase 3: US1',
      phases: [
        { name: 'Phase 1: Setup', total: 2, done: 2, parallel: 0, tasks: [task('T001', true), task('T002', true)] },
        { name: 'Phase 3: US1', total: 2, done: 0, parallel: 0, tasks: [task('T010', true), task('T011', false)].map((t, i) => ({ ...t, done: i === 0 ? false : false })) },
      ],
    },
    { id: '001', title: 'Empty', total: 0, done: 0, parallel: 0, state: 'no-tasks', stoppedAt: null, phases: [] },
  ],
  totals: { done: 1, inProgress: 1, notStarted: 0, noTasks: 1 },
};

describe('ProgressView', () => {
  it('summarizes the states and draws a phase strip per feature, marking where it stopped', () => {
    render(ProgressView, { progress, onselect: vi.fn() });
    expect(screen.getByText('1 done · 1 in progress · 0 not started · 1 without tasks')).toBeInTheDocument();
    const f5 = within(screen.getByRole('region', { name: 'Feature 005 Scheduler' }));
    expect(f5.getByText('2 of 4 tasks done')).toBeInTheDocument();
    expect(f5.getByRole('button', { name: 'Phase 1: Setup · 2 of 2 done' })).toBeInTheDocument();
    const stopped = f5.getByRole('button', { name: 'Phase 3: US1 · 0 of 2 done · stopped here' });
    expect(stopped).toHaveClass('stopped');
    const f4 = within(screen.getByRole('region', { name: 'Feature 004 REST API' }));
    expect(f4.getByText('done')).toBeInTheDocument();
    expect(f4.getByText('1 [P]')).toBeInTheDocument();
    expect(within(screen.getByRole('region', { name: 'Feature 001 Empty' })).getByText('no tasks')).toBeInTheDocument();
  });

  it('lists a phase tasks, unchecked first, and opens a task in the dashboard', async () => {
    const onselect = vi.fn();
    render(ProgressView, { progress, onselect });
    await fireEvent.click(screen.getByRole('button', { name: 'Phase 1: Setup · 3 of 3 done' }));
    const list = within(screen.getByRole('list', { name: 'Tasks of 004 Phase 1: Setup' }));
    expect(list.getAllByRole('button').map((b) => b.getAttribute('aria-label'))).toEqual(['T001 T001 text (done) [P]', 'T002 T002 text (done)', 'T003 T003 text (done)']);
    await fireEvent.click(screen.getByRole('button', { name: 'Phase 3: US1 · 0 of 2 done · stopped here' }));
    const open = within(screen.getByRole('list', { name: 'Tasks of 005 Phase 3: US1' }));
    await fireEvent.click(open.getByRole('button', { name: 'T011 T011 text' }));
    expect(onselect).toHaveBeenCalledWith('005/T011');
  });
});
