// Task progress (feature 013): each feature's tasks by phase, and where it stopped.
import type { TraceIndex } from './trace-index.ts';

export interface ProgressTask {
  id: string;
  label: string;
  text: string;
  done: boolean;
  parallel: boolean;
  storyRef: string | null;
}

export interface ProgressPhase {
  name: string;
  total: number;
  done: number;
  parallel: number;
  tasks: ProgressTask[];
}

export interface TaskProgress {
  features: {
    id: string;
    title: string;
    total: number;
    done: number;
    parallel: number;
    state: 'done' | 'in-progress' | 'not-started' | 'no-tasks';
    /** The first phase with an unchecked task */
    stoppedAt: string | null;
    phases: ProgressPhase[];
  }[];
  /** Features by state */
  totals: { done: number; inProgress: number; notStarted: number; noTasks: number };
}

const NO_PHASE = '(no phase)';
const local = (id: string) => id.slice(id.indexOf('/') + 1);

/** Follows the feature filter (013 FR-004). Phases keep the order of tasks.md. */
export function taskProgress(ix: TraceIndex): TaskProgress {
  const totals = { done: 0, inProgress: 0, notStarted: 0, noTasks: 0 };
  const features = ix.features.map((f) => {
    const phases: ProgressPhase[] = [];
    for (const t of ix.tasks.filter((x) => x.featureId === f.id)) {
      const name = (t.attrs.phase as string | null) ?? NO_PHASE;
      let ph = phases.find((p) => p.name === name);
      if (!ph) phases.push((ph = { name, total: 0, done: 0, parallel: 0, tasks: [] }));
      const task: ProgressTask = {
        id: t.id, label: local(t.id), text: t.text ?? t.label, done: Boolean(t.attrs.done), parallel: Boolean(t.attrs.parallel),
        storyRef: (t.attrs.storyRef as string | null) ?? null,
      };
      ph.tasks.push(task);
      ph.total += 1;
      if (task.done) ph.done += 1;
      if (task.parallel) ph.parallel += 1;
    }
    const total = phases.reduce((n, p) => n + p.total, 0);
    const done = phases.reduce((n, p) => n + p.done, 0);
    const state = total === 0 ? 'no-tasks' : done === total ? 'done' : done === 0 ? 'not-started' : 'in-progress';
    totals[state === 'no-tasks' ? 'noTasks' : state === 'in-progress' ? 'inProgress' : state === 'not-started' ? 'notStarted' : 'done'] += 1;
    return {
      id: f.id, title: f.title, total, done, parallel: phases.reduce((n, p) => n + p.parallel, 0), state,
      stoppedAt: phases.find((p) => p.done < p.total)?.name ?? null, phases,
    } as const;
  });
  return { features, totals };
}
