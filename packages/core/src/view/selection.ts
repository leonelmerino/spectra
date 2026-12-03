// Linked selection across the dashboard views (data-model.md, "Related").
import type { TraceIndex } from './trace-index.ts';

export type Selection =
  | { kind: 'element'; id: string }
  | { kind: 'task'; id: string }
  | { kind: 'file'; id: string }
  | { kind: 'folder'; id: string }
  | { kind: 'principle'; id: string }
  | { kind: 'feature'; id: string }
  /** A user intent entry (feature 018): what it motivated */
  | { kind: 'intent'; id: string };

export interface Related {
  elements: Set<string>;
  files: Set<string>;
  tasks: Set<string>;
  features: Set<string>;
  /** Principles cited by the related features, or the selected principle (US7) */
  principles?: Set<string>;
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

  const complies = ix.graph.links.filter((l) => l.kind === 'complies');
  const featureIds = new Set(ix.features.map((f) => f.id));
  /** A feature's elements, tasks and the code they reach. */
  const addFeatureContents = (fid: string) => {
    r.features.add(fid);
    for (const e of ix.elements) {
      if (e.featureId !== fid) continue;
      r.elements.add(e.id);
      for (const c of ix.chainsFrom.get(e.id) ?? []) r.files.add(c.file);
    }
    for (const t of ix.tasks) {
      if (t.featureId !== fid) continue;
      r.tasks.add(t.id);
      for (const c of ix.chainsFrom.get(t.id) ?? []) r.files.add(c.file);
    }
  };

  /** An element, the code its chains reach, and its tasks (a story's own, or those naming the same files). */
  const addElement = (id: string) => {
    r.elements.add(id);
    addFeature(id);
    const files = new Set<string>();
    for (const c of ix.chainsFrom.get(id) ?? []) {
      r.files.add(c.file);
      files.add(c.file);
    }
    const node = ix.nodeById.get(id)!;
    if (node.kind === 'story') {
      for (const t of ix.tasksOfStory.get(id) ?? []) if (taskIds.has(t)) r.tasks.add(t);
    } else {
      for (const t of ix.tasks) {
        if (t.featureId === node.featureId && (ix.filesOfTask.get(t.id) ?? []).some((f) => files.has(f))) r.tasks.add(t.id);
      }
    }
  };
  const addTask = (id: string) => {
    r.tasks.add(id);
    addFeature(id);
    const story = ix.storyOfTask.get(id);
    if (story) r.elements.add(story);
    for (const f of ix.filesOfTask.get(id) ?? []) r.files.add(f);
  };

  switch (sel.kind) {
    case 'principle': {
      r.principles = new Set([sel.id]);
      for (const l of complies) {
        const fid = l.from.slice('feature:'.length);
        if (l.to === sel.id && featureIds.has(fid)) addFeatureContents(fid);
      }
      return r;
    }
    case 'feature': {
      if (featureIds.has(sel.id)) addFeatureContents(sel.id);
      break;
    }
    case 'intent': {
      for (const l of ix.graph.links) {
        if (l.kind !== 'motivates' || l.from !== sel.id) continue;
        if (l.to.startsWith('feature:')) {
          const fid = l.to.slice('feature:'.length);
          if (featureIds.has(fid)) addFeatureContents(fid);
        } else if (elementIds.has(l.to)) addElement(l.to);
        else if (taskIds.has(l.to)) addTask(l.to);
      }
      const own = featureOf(sel.id);
      if (own && featureIds.has(own)) r.features.add(own);
      break;
    }
    case 'element': {
      if (elementIds.has(sel.id)) addElement(sel.id);
      break;
    }
    case 'task': {
      if (taskIds.has(sel.id)) addTask(sel.id);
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
  r.principles = new Set(complies.filter((l) => r.features.has(l.from.slice('feature:'.length))).map((l) => l.to));
  return r;
}
