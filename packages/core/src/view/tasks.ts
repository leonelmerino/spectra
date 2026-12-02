// Task strip (US5).
import type { TraceIndex } from './trace-index.ts';

export interface TaskItem {
  id: string;
  featureId: string;
  label: string;
  title: string;
  phase: string;
  done: boolean;
  storyId: string | null;
  files: string[];
}

export interface TaskGroup {
  featureId: string;
  phase: string;
  tasks: TaskItem[];
}

/** The filtered tasks in file order, grouped by consecutive feature and phase. */
export function taskStrip(ix: TraceIndex): TaskGroup[] {
  const groups: TaskGroup[] = [];
  for (const t of ix.tasks) {
    const phase = String(t.attrs.phase ?? '');
    const item: TaskItem = {
      id: t.id, featureId: t.featureId!, label: t.label, title: t.text ?? '', phase, done: Boolean(t.attrs.done),
      storyId: ix.storyOfTask.get(t.id) ?? null, files: ix.filesOfTask.get(t.id) ?? [],
    };
    const last = groups.at(-1);
    if (last && last.featureId === item.featureId && last.phase === phase) last.tasks.push(item);
    else groups.push({ featureId: item.featureId, phase, tasks: [item] });
  }
  return groups;
}
