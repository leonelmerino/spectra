// Specification evolution (feature 004): how features laid down and reworked the code, from their tasks.
import type { TraceGraph } from '../model/graph.ts';

export interface SpecEvolution {
  features: {
    id: string;
    title: string;
    tasks: { done: number; total: number };
    /** Files first named by this feature's tasks, with the later features that name them too */
    introduced: { file: string; laterBy: string[] }[];
    /** Files an earlier feature introduced, with that feature */
    modified: { file: string; from: string }[];
    /** Paths this feature's tasks name that are not in the repository today */
    absent: { path: string; taskId: string }[];
  }[];
  /** From the introducing feature to each later feature that names its files */
  arcs: { from: string; to: string; files: string[] }[];
}

const byPath = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

/** Uses explicit links only: the files tasks name (Clarifications). */
export function specEvolution(graph: TraceGraph): SpecEvolution {
  const ids = graph.features.map((f) => f.id);
  const tasksOf = new Map(ids.map((id) => [id, graph.nodes.filter((n) => n.kind === 'task' && n.featureId === id)]));
  const named = new Map<string, Set<string>>();
  for (const id of ids) {
    const taskIds = new Set(tasksOf.get(id)!.map((t) => t.id));
    named.set(id, new Set(graph.links.filter((l) => l.kind === 'touches' && l.provenance === 'explicit' && taskIds.has(l.from)).map((l) => l.to)));
  }

  const origin = new Map<string, string>();
  const arcs = new Map<string, string[]>();
  const features: SpecEvolution['features'] = graph.features.map((f, i) => {
    const files = [...named.get(f.id)!].sort(byPath);
    const introduced: SpecEvolution['features'][number]['introduced'] = [];
    const modified: SpecEvolution['features'][number]['modified'] = [];
    for (const file of files) {
      const from = origin.get(file);
      if (from) {
        modified.push({ file, from });
        arcs.set(`${from}>${f.id}`, [...(arcs.get(`${from}>${f.id}`) ?? []), file]);
      } else {
        origin.set(file, f.id);
        introduced.push({ file, laterBy: ids.slice(i + 1).filter((later) => named.get(later)!.has(file)) });
      }
    }
    const tasks = tasksOf.get(f.id)!;
    return {
      id: f.id,
      title: f.title,
      tasks: { done: tasks.filter((t) => t.attrs.done).length, total: tasks.length },
      introduced,
      modified,
      absent: graph.gaps.filter((g) => g.kind === 'missing-file' && g.featureId === f.id).map((g) => ({ path: g.path!, taskId: g.nodeId! })),
    };
  });

  const order = new Map(ids.map((id, i) => [id, i]));
  return {
    features,
    arcs: [...arcs]
      .map(([k, files]) => ({ from: k.split('>')[0]!, to: k.split('>')[1]!, files }))
      .sort((a, b) => order.get(a.from)! - order.get(b.from)! || order.get(a.to)! - order.get(b.to)!),
  };
}
