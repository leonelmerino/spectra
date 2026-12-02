import type { Feature, Unparsed } from '../model/graph.ts';
import type { FileEntry } from '../sources/source.ts';

const FEATURE_DIR = /^specs\/((\d+)-[^/]+)\//;

/** Spec Kit features: folders `specs/NNN-name/` (Repository Requirement R1). Titles are filled in later. */
export function discoverFeatures(files: FileEntry[]): { features: Feature[]; unparsed: Unparsed[] } {
  const paths = new Set(files.map((f) => f.path));
  const dirs = new Map<string, string>();
  for (const f of files) {
    const m = FEATURE_DIR.exec(f.path);
    if (m) dirs.set(`specs/${m[1]}`, m[2]!);
  }
  const features: Feature[] = [];
  const unparsed: Unparsed[] = [];
  const ids = new Set<string>();
  for (const [dir, id] of [...dirs].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))) {
    if (ids.has(id)) {
      unparsed.push({ path: dir, line: 1, text: dir, reason: `duplicate feature number ${id}` });
      continue;
    }
    ids.add(id);
    const spec = `${dir}/spec.md`;
    const tasks = `${dir}/tasks.md`;
    features.push({
      id,
      dir,
      title: dir.slice('specs/'.length),
      artifacts: { spec: paths.has(spec) ? spec : null, tasks: paths.has(tasks) ? tasks : null },
    });
  }
  return { features, unparsed };
}
