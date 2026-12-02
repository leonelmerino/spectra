// Linked selection across the dashboard views (data-model.md, "Related").
import type { TraceIndex } from './trace-index.ts';

export type Selection =
  | { kind: 'element'; id: string }
  | { kind: 'task'; id: string }
  | { kind: 'file'; id: string }
  | { kind: 'folder'; id: string };

export interface Related {
  elements: Set<string>;
  files: Set<string>;
  tasks: Set<string>;
  features: Set<string>;
}

export function related(ix: TraceIndex, sel: Selection): Related {
  const r: Related = { elements: new Set(), files: new Set(), tasks: new Set(), features: new Set() };
  const taskIds = new Set(ix.tasks.map((t) => t.id));
  const elementIds = new Set(ix.elements.map((e) => e.id));
  const featureOf = (id: string) => ix.nodeById.get(id)?.featureId;
  const addFeature = (id: string) => {
    const f = featureOf(id);
    if (f) r.features.add(f);
  };

  const fromFile = (file: string) => {
    r.files.add(file);
    for (const c of ix.chainsTo.get(file) ?? []) {
      if (elementIds.has(c.from)) r.elements.add(c.from);
      if (taskIds.has(c.from)) r.tasks.add(c.from);
      addFeature(c.from);
    }
  };

  switch (sel.kind) {
    case 'element': {
      if (!elementIds.has(sel.id)) break;
      r.elements.add(sel.id);
      addFeature(sel.id);
      for (const c of ix.chainsFrom.get(sel.id) ?? []) r.files.add(c.file);
      const node = ix.nodeById.get(sel.id)!;
      if (node.kind === 'story') {
        for (const t of ix.tasksOfStory.get(sel.id) ?? []) if (taskIds.has(t)) r.tasks.add(t);
      } else {
        for (const t of ix.tasks) {
          if (t.featureId === node.featureId && (ix.filesOfTask.get(t.id) ?? []).some((f) => r.files.has(f))) r.tasks.add(t.id);
        }
      }
      break;
    }
    case 'task': {
      if (!taskIds.has(sel.id)) break;
      r.tasks.add(sel.id);
      addFeature(sel.id);
      const story = ix.storyOfTask.get(sel.id);
      if (story) r.elements.add(story);
      for (const f of ix.filesOfTask.get(sel.id) ?? []) r.files.add(f);
      break;
    }
    case 'file':
      fromFile(sel.id);
      break;
    case 'folder': {
      const prefix = sel.id === '' ? '' : `${sel.id}/`;
      for (const f of ix.files) if (f.id.slice('file:'.length).startsWith(prefix)) fromFile(f.id);
      break;
    }
  }
  return r;
}
