// Collapsible specification and task axes (feature 014): what is open, the edges it draws, and revealing a selection.
import type { ConstitutionView, Related, Selection, TaskFeature } from '@spectra/core';

export interface AxisEdge {
  from: string;
  to: string;
  cls: string;
}

/** Open features and open story groups (keys from groupKey) */
export interface OpenState {
  features: ReadonlySet<string>;
  groups: ReadonlySet<string>;
}

export const groupKey = (featureId: string, storyId: string | null): string => `${featureId}/${storyId ?? 'shared'}`;
/** data-node-id of a collapsed feature's row in the Tasks column */
export const featureTasksNode = (featureId: string): string => `tasks:${featureId}`;
/** data-node-id of a story group's row in the Tasks column */
export const groupNode = (featureId: string, storyId: string | null): string => `group:${storyId ?? `${featureId}/shared`}`;

/** Edges for what is shown: principle → feature, then feature → collapsed tasks, story → collapsed group, or story → task (014 FR-003). */
export function axisEdges(cview: ConstitutionView, tasks: TaskFeature[], open: OpenState, rel: Related | null): AxisEdge[] {
  const mark = (on: boolean) => (rel ? (on ? ' hl' : ' dim') : '');
  const out: AxisEdge[] = cview.edges.map((e) => ({
    from: e.principle,
    to: e.feature,
    // A plain pass says "checked, not violated"; every other status is an exception worth seeing (015 FR-001).
    cls: e.status + (e.status === 'pass' ? '' : ' exception') + mark(Boolean(rel?.principles?.has(e.principle) && rel.features.has(e.feature))),
  }));
  for (const f of tasks) {
    const count = f.groups.reduce((n, g) => n + g.tasks.length, 0);
    if (!open.features.has(f.featureId)) {
      if (count) out.push({ from: f.featureId, to: featureTasksNode(f.featureId), cls: 'story' + mark(Boolean(rel?.features.has(f.featureId))) });
      continue;
    }
    for (const g of f.groups) {
      if (!g.storyId || !g.tasks.length) continue;
      const storyRelated = Boolean(rel?.elements.has(g.storyId));
      if (open.groups.has(groupKey(f.featureId, g.storyId))) {
        for (const t of g.tasks) out.push({ from: g.storyId, to: t.id, cls: 'story' + mark(storyRelated && Boolean(rel?.tasks.has(t.id))) });
      } else {
        out.push({ from: g.storyId, to: groupNode(f.featureId, g.storyId), cls: 'story' + mark(storyRelated && g.tasks.some((t) => rel?.tasks.has(t.id))) });
      }
    }
  }
  return out;
}

/** With all features shown, everything starts collapsed; one filtered feature starts fully open (014 FR-004). */
export function defaultOpen(tasks: TaskFeature[], filtered: boolean): OpenState {
  return filtered ? allOpen(tasks) : { features: new Set(), groups: new Set() };
}

export function allOpen(tasks: TaskFeature[]): OpenState {
  return {
    features: new Set(tasks.map((f) => f.featureId)),
    groups: new Set(tasks.flatMap((f) => f.groups.map((g) => groupKey(f.featureId, g.storyId)))),
  };
}

/** Opens what a selection needs to be visible; returns the same object when nothing changes (014 FR-005). */
export function revealSelection(sel: Selection | null, tasks: TaskFeature[], open: OpenState): OpenState {
  if (!sel) return open;
  if (sel.kind === 'task') {
    for (const f of tasks) {
      for (const g of f.groups) {
        if (!g.tasks.some((t) => t.id === sel.id)) continue;
        const key = groupKey(f.featureId, g.storyId);
        if (open.features.has(f.featureId) && open.groups.has(key)) return open;
        return { features: new Set([...open.features, f.featureId]), groups: new Set([...open.groups, key]) };
      }
    }
    return open;
  }
  if (sel.kind === 'element') {
    const featureId = sel.id.slice(0, sel.id.indexOf('/'));
    if (!featureId) return open;
    // A story also opens its group of tasks, so its tasks show.
    const isStoryGroup = tasks.some((f) => f.featureId === featureId && f.groups.some((g) => g.storyId === sel.id && g.tasks.length));
    const key = groupKey(featureId, sel.id);
    const needFeature = !open.features.has(featureId);
    const needGroup = isStoryGroup && !open.groups.has(key);
    if (!needFeature && !needGroup) return open;
    return {
      features: needFeature ? new Set([...open.features, featureId]) : open.features,
      groups: needGroup ? new Set([...open.groups, key]) : open.groups,
    };
  }
  return open;
}
