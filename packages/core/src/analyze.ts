import { isCodeFile } from './code/classify.ts';
import { dependencyLinks } from './deps/index.ts';
import { computeGaps } from './gaps.ts';
import { explicitLinks } from './links/explicit.ts';
import { inferLinks } from './links/infer.ts';
import { packVocabulary, vocabularyOf } from './links/vocabulary.ts';
import { SCHEMA_VERSION, type Gap, type TraceGraph, type TraceLink, type TraceNode, type Unparsed, type Warning } from './model/graph.ts';
import { isIgnoredPath, type FileEntry, type RepoSource } from './sources/source.ts';
import { parseConstitutionCheck } from './speckit/constitution-check.ts';
import { CONSTITUTION_PATH, parseConstitution } from './speckit/constitution.ts';
import { discoverFeatures } from './speckit/discover.ts';
import { evaluateChecks } from './speckit/requirements.ts';
import { parseSpec } from './speckit/spec-parser.ts';
import { parseTasks } from './speckit/tasks-parser.ts';

export const MAX_FILES = 1000;
const READ_CONCURRENCY = 16;

const byPath = (a: FileEntry, b: FileEntry) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0);

async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const out = new Array<R>(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const i = next++;
      out[i] = await fn(items[i]!);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return out;
}

/** Lines of a text file; a trailing newline does not start a new line. */
export function countLines(text: string): number {
  if (text === '') return 0;
  return text.split(/\r?\n/).length - (text.endsWith('\n') ? 1 : 0);
}

/** Reads a repository and builds its TraceGraph (data-model.md). */
export async function analyze(source: RepoSource): Promise<TraceGraph> {
  const files = (await source.list()).filter((f) => !isIgnoredPath(f.path)).sort(byPath);
  const warnings: Warning[] = [];
  if (files.length > MAX_FILES) {
    warnings.push({
      code: 'too-large',
      message: `The repository has ${files.length} files; Spectra supports up to ${MAX_FILES}. Results may be slow.`,
    });
  }

  const { features, unparsed: discoverUnparsed } = discoverFeatures(files);
  const unparsed: Unparsed[] = [...discoverUnparsed];
  const nodes: TraceNode[] = [];

  const texts = await mapLimit(features, READ_CONCURRENCY, async (f) => ({
    spec: f.artifacts.spec ? await source.read(f.artifacts.spec) : null,
    tasks: f.artifacts.tasks ? await source.read(f.artifacts.tasks) : null,
  }));

  features.forEach((f, i) => {
    const { spec, tasks } = texts[i]!;
    if (spec !== null) {
      const parsed = parseSpec(f.artifacts.spec!, spec, f.id);
      if (parsed.title) f.title = parsed.title;
      nodes.push(...parsed.nodes);
      unparsed.push(...parsed.unparsed);
    }
    if (tasks !== null) {
      const parsed = parseTasks(f.artifacts.tasks!, tasks, f.id);
      nodes.push(...parsed.nodes);
      unparsed.push(...parsed.unparsed);
    }
  });

  // Constitution and each plan's Constitution Check (US7).
  const paths = new Set(files.map((f) => f.path));
  const principles = paths.has(CONSTITUTION_PATH) ? parseConstitution(CONSTITUTION_PATH, await source.read(CONSTITUTION_PATH)) : { nodes: [], unparsed: [] };
  nodes.push(...principles.nodes);
  unparsed.push(...principles.unparsed);
  const complies: TraceLink[] = [];
  const constitutionGaps: Gap[] = [];
  const plans = await mapLimit(features, READ_CONCURRENCY, async (f) => (paths.has(`${f.dir}/plan.md`) ? source.read(`${f.dir}/plan.md`) : null));
  let checked = 0;
  features.forEach((f, i) => {
    const plan = plans[i];
    const result = plan === null ? null : parseConstitutionCheck(`${f.dir}/plan.md`, plan!, f.id, principles.nodes);
    if (!result) {
      constitutionGaps.push({ kind: 'feature-without-check', featureId: f.id, message: plan === null ? `${f.dir} has no plan.md` : `${f.dir}/plan.md has no Constitution Check` });
      return;
    }
    checked += 1;
    complies.push(...result.links);
    for (const st of result.stale) {
      constitutionGaps.push({ kind: 'stale-principle', featureId: f.id, loc: st.loc, message: `${st.text} is not in the constitution (it may have been amended)` });
    }
  });
  const cited = new Set(complies.map((l) => l.to));
  for (const p of principles.nodes) {
    if (!cited.has(p.id)) constitutionGaps.push({ kind: 'unused-principle', nodeId: p.id, ...(p.loc ? { loc: p.loc } : {}), message: `${p.label} is cited by no feature` });
  }

  const codeFiles = files.filter((f) => isCodeFile(f.path, f.size));
  for (const f of codeFiles) {
    const slash = f.path.lastIndexOf('/');
    nodes.push({
      id: `file:${f.path}`,
      kind: 'file',
      label: f.path,
      attrs: { size: f.size, folder: slash < 0 ? '' : f.path.slice(0, slash) },
    });
  }

  const explicit = explicitLinks(nodes, files);
  const contents = await mapLimit(codeFiles, READ_CONCURRENCY, async (f) => ({ path: f.path, content: await source.read(f.path) }));
  const inferred = inferLinks(nodes, contents);
  const goMods = await mapLimit(files.filter((f) => f.path === 'go.mod' || f.path.endsWith('/go.mod')), READ_CONCURRENCY, async (f) => ({
    path: f.path,
    content: await source.read(f.path),
  }));
  const dependencies = dependencyLinks(contents, goMods);
  const lines = new Map(contents.map((c) => [`file:${c.path}`, countLines(c.content)]));
  for (const n of nodes) if (n.kind === 'file') n.attrs.lines = lines.get(n.id) ?? 0;

  return {
    schemaVersion: SCHEMA_VERSION,
    source: {
      kind: source.kind,
      label: source.label,
      ...(source.commit ? { commit: source.commit } : {}),
      fileCount: files.length,
    },
    features,
    nodes,
    links: [...explicit.links, ...inferred.links, ...dependencies, ...complies],
    gaps: [...computeGaps(features, nodes, [...explicit.links, ...inferred.links], explicit.missing, files), ...constitutionGaps],
    unparsed,
    checks: evaluateChecks(features, nodes, codeFiles.length, { principles: principles.nodes.length, checks: checked }),
    warnings,
    vocabulary: packVocabulary(vocabularyOf(nodes, contents)),
  };
}
