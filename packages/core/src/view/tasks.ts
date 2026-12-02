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
  /** Paths the task names that are not in the repository */
  missing: string[];
}

export interface TaskStoryGroup {
  storyId: string | null;
  /** "US1", or "Shared" for tasks without a story */
  label: string;
  title: string;
  tasks: TaskItem[];
}

export interface TaskFeature {
  featureId: string;
  title: string;
  groups: TaskStoryGroup[];
}

export interface TaskGroup {
  featureId: string;
  phase: string;
  tasks: TaskItem[];
}

function items(ix: TraceIndex): TaskItem[] {
  const missing = new Map<string, string[]>();
  for (const g of ix.graph.gaps) if (g.kind === 'missing-file' && g.nodeId) missing.set(g.nodeId, [...(missing.get(g.nodeId) ?? []), g.path!]);
  return ix.tasks.map((t) => ({
    id: t.id, featureId: t.featureId!, label: t.label, title: t.text ?? '', phase: String(t.attrs.phase ?? ''), done: Boolean(t.attrs.done),
    storyId: ix.storyOfTask.get(t.id) ?? null, files: ix.filesOfTask.get(t.id) ?? [], missing: missing.get(t.id) ?? [],
  }));
}

/** The filtered tasks grouped by feature, then by story in order of first appearance; untagged tasks go under "Shared". */
export function taskTree(ix: TraceIndex): TaskFeature[] {
  const all = items(ix);
  return ix.features.map((f) => {
    const groups = new Map<string, TaskStoryGroup>();
    for (const t of all.filter((x) => x.featureId === f.id)) {
      const key = t.storyId ?? 'shared';
      let g = groups.get(key);
      if (!g) {
        const story = t.storyId ? ix.nodeById.get(t.storyId) : null;
        g = story
          ? { storyId: story.id, label: story.id.slice(story.id.indexOf('/') + 1), title: story.label, tasks: [] }
          : { storyId: null, label: 'Shared', title: 'Tasks without a story tag', tasks: [] };
        groups.set(key, g);
      }
      g.tasks.push(t);
    }
    return { featureId: f.id, title: f.title, groups: [...groups.values()] };
  });
}

/** The filtered tasks in file order, grouped by consecutive feature and phase. */
export function taskStrip(ix: TraceIndex): TaskGroup[] {
  const groups: TaskGroup[] = [];
  for (const item of items(ix)) {
    const phase = item.phase;
    const last = groups.at(-1);
    if (last && last.featureId === item.featureId && last.phase === phase) last.tasks.push(item);
    else groups.push({ featureId: item.featureId, phase, tasks: [item] });
  }
  return groups;
}
