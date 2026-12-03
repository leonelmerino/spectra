import { adrLinks, isAdrPath, parseAdr, type ParsedAdr } from './backlog/adr.ts';
import { parseBacklog, type ParsedBacklog } from './backlog/issues.ts';
import { isCodeFile } from './code/classify.ts';
import { dependencyLinks } from './deps/index.ts';
import { computeGaps } from './gaps.ts';
import { explicitLinks } from './links/explicit.ts';
import { inferLinks } from './links/infer.ts';
import { packVocabulary, vocabularyOf } from './links/vocabulary.ts';
import { SCHEMA_VERSION, type Gap, type TraceGraph, type TraceLink, type TraceNode, type SpecFormat, type Unparsed, type Warning } from './model/graph.ts';
import { isIgnoredPath, SourceError, type FileEntry, type RepoSource } from './sources/source.ts';
import { parseConstitutionCheck } from './speckit/constitution-check.ts';
import { CONSTITUTION_PATH, parseConstitution } from './speckit/constitution.ts';
import { discoverFeatures } from './speckit/discover.ts';
import { evaluateBacklogChecks, evaluateChecks } from './speckit/requirements.ts';
import { parseAmendments, type Amendment } from './speckit/amendments.ts';
import { parseIntent, parseSpecIntent, type IntentEntry } from './speckit/intent.ts';
import { parseSpec } from './speckit/spec-parser.ts';
import { parseTasks } from './speckit/tasks-parser.ts';

export const MAX_FILES = 1000;
const PROJECT_INTENT_PATH = '.specify/memory/intent.md';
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

/** Issues of a source that has them; a host answering with anything but a rate limit means no issues (feature 016). */
async function readIssues(source: RepoSource) {
  if (!source.issues) return null;
  try {
    return await source.issues();
  } catch (e) {
    if (e instanceof SourceError && e.reason === 'rate-limited') throw e;
    return null;
  }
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

  // Backlog projects (feature 016): no Spec Kit features, and backlog issues or ADRs.
  let format: SpecFormat = 'speckit';
  let backlog: ParsedBacklog | null = null;
  let adrs: ParsedAdr[] = [];
  if (!features.length) {
    const adrFiles = files.filter((f) => isAdrPath(f.path));
    const data = await readIssues(source);
    const parsed = data ? parseBacklog(data.issues, data.subIssues) : null;
    if ((parsed && parsed.nodes.length) || adrFiles.length) {
      format = 'backlog';
      backlog = parsed ?? { features: [], nodes: [], links: [], unparsed: [], files: new Map() };
      adrs = (await mapLimit(adrFiles, READ_CONCURRENCY, async (f) => parseAdr(f.path, await source.read(f.path)))).filter((a): a is ParsedAdr => a !== null)
        .sort((a, b) => Number(a.node.attrs.numeral) - Number(b.node.attrs.numeral));
      features.push(...backlog.features);
      nodes.push(...backlog.nodes, ...adrs.map((a) => a.node));
      unparsed.push(...backlog.unparsed);
      if (data?.truncated) warnings.push({ code: 'issues-truncated', message: 'The repository has more issues than Spectra reads; some backlog items or work issues may be missing.' });
    }
  }

  const amendments: (Amendment & { featureId: string })[] = [];
  const paths = new Set(files.map((f) => f.path));
  const intentPath = (dir: string) => `${dir}/intent.md`;
  const texts = await mapLimit(features, READ_CONCURRENCY, async (f) => ({
    spec: f.artifacts.spec ? await source.read(f.artifacts.spec) : null,
    tasks: f.artifacts.tasks ? await source.read(f.artifacts.tasks) : null,
    intent: !backlog && paths.has(intentPath(f.dir)) ? await source.read(intentPath(f.dir)) : null,
  }));

  // User intent (feature 018): the project's, then each feature's intent.md, or what its spec.md records.
  const intents: IntentEntry[] = [];
  if (!backlog && paths.has(PROJECT_INTENT_PATH)) {
    const p = parseIntent(PROJECT_INTENT_PATH, await source.read(PROJECT_INTENT_PATH), null);
    intents.push(...p.entries);
    unparsed.push(...p.unparsed);
  }
  features.forEach((f, i) => {
    const { spec, intent } = texts[i]!;
    if (intent !== null) {
      const p = parseIntent(intentPath(f.dir), intent, f.id);
      intents.push(...p.entries);
      unparsed.push(...p.unparsed);
    } else if (spec !== null && !backlog) {
      intents.push(...parseSpecIntent(f.artifacts.spec!, spec, f.id).map((e) => ({ ...e, fromSpec: true })));
    }
  });

  features.forEach((f, i) => {
    const { spec, tasks } = texts[i]!;
    if (spec !== null) {
      const parsed = parseSpec(f.artifacts.spec!, spec, f.id);
      if (parsed.title) f.title = parsed.title;
      if (parsed.status) f.status = parsed.status;
      const am = parseAmendments(f.artifacts.spec!, spec);
      amendments.push(...am.amendments.map((a) => ({ ...a, featureId: f.id })));
      unparsed.push(...am.unparsed);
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
  const principles = backlog ? { nodes: [], unparsed: [] } : paths.has(CONSTITUTION_PATH) ? parseConstitution(CONSTITUTION_PATH, await source.read(CONSTITUTION_PATH)) : { nodes: [], unparsed: [] };
  nodes.push(...principles.nodes);
  unparsed.push(...principles.unparsed);
  const complies: TraceLink[] = [];
  const constitutionGaps: Gap[] = [];
  const plans = await mapLimit(features, READ_CONCURRENCY, async (f) => (paths.has(`${f.dir}/plan.md`) ? source.read(`${f.dir}/plan.md`) : null));
  let checked = 0;
  if (backlog) complies.push(...adrLinks(adrs, nodes.filter((n) => n.kind === 'story')));
  features.forEach((f, i) => {
    if (backlog) return;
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
  for (const p of [...principles.nodes, ...adrs.map((a) => a.node)]) {
    if (!cited.has(p.id)) constitutionGaps.push({ kind: 'unused-principle', nodeId: p.id, ...(p.loc ? { loc: p.loc } : {}), message: `${p.label} is cited by no feature` });
  }

  // Amendments (feature 017): explicit links from a feature to what it changes in the specification.
  const nodeIds = new Set(nodes.map((n) => n.id));
  const featureIdSet = new Set(features.map((f) => f.id));
  const amends: TraceLink[] = [];
  for (const a of amendments) {
    const to = a.target.includes('/') ? a.target : `feature:${a.target}`;
    if (a.target.includes('/') ? !nodeIds.has(a.target) : !featureIdSet.has(a.target)) {
      unparsed.push({ ...a.loc, text: a.text, reason: `amendment target ${a.target} is not in the specification` });
      continue;
    }
    amends.push({
      id: `amends:feature:${a.featureId}->${to}`, kind: 'amends', from: `feature:${a.featureId}`, to, provenance: 'explicit',
      change: a.op, ...(a.reason ? { reason: a.reason } : {}), evidence: [{ ...a.loc, excerpt: a.text }],
    });
  }

  // Intent nodes and their motivates links (feature 018).
  const motivates: TraceLink[] = [];
  const byLower = new Map([...nodeIds].map((id) => [id.toLowerCase(), id]));
  const principleByNumeral = new Map(principles.nodes.map((p) => [`P-${p.label.split('.')[0]!.toUpperCase()}`, p.id]));
  const intentNodes: TraceNode[] = intents.map((e) => ({
    id: e.id, kind: 'intent', ...(e.id.startsWith('project/') ? {} : { featureId: e.id.split('/')[0]! }), label: e.id, text: e.text, loc: e.loc,
    attrs: { step: e.step, ...(e.date ? { date: e.date } : {}), ...((e as { fromSpec?: boolean }).fromSpec ? { source: 'spec' } : {}) },
  }));
  for (const e of intents) {
    for (const t of e.targets) {
      const to = /^\d+$/.test(t) ? (featureIdSet.has(t) ? `feature:${t}` : undefined) : t.startsWith('P-') ? principleByNumeral.get(t) : byLower.get(t.toLowerCase());
      if (!to) {
        unparsed.push({ ...e.loc, text: e.excerpt, reason: `intent target ${t} is not in the specification` });
        continue;
      }
      motivates.push({ id: `motivates:${e.id}->${to}`, kind: 'motivates', from: e.id, to, provenance: 'explicit', evidence: [{ ...e.loc, excerpt: e.excerpt }] });
    }
  }
  nodes.push(...intentNodes);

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
  if (backlog) {
    // Acceptance criteria refine their item explicitly; drop inferred guesses for them.
    const refined = new Set(backlog.links.filter((l) => l.kind === 'refines').map((l) => l.from));
    inferred.links = inferred.links.filter((l) => !(l.kind === 'refines' && refined.has(l.from)));
  }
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
      format,
    },
    features,
    nodes,
    links: [...explicit.links, ...(backlog?.links ?? []), ...inferred.links, ...dependencies, ...complies, ...amends, ...motivates],
    gaps: [
      // Epics have no spec.md or tasks.md to miss.
      ...computeGaps(features, nodes, [...explicit.links, ...inferred.links], explicit.missing, files).filter((x) => !backlog || x.kind !== 'missing-artifact'),
      ...constitutionGaps,
    ],
    unparsed,
    checks: backlog
      ? evaluateBacklogChecks(features, nodes, codeFiles.length, complies, Boolean(source.issues))
      : evaluateChecks(features, nodes, codeFiles.length, { principles: principles.nodes.length, checks: checked }),
    warnings,
    vocabulary: packVocabulary(vocabularyOf(nodes, contents)),
  };
}
