<script lang="ts">
  import {
    codeTree,
    constitutionView,
    dependencyView,
    detailFor,
    featureOverlap,
    featureScorecards,
    taskProgress,
    vocabularyView,
    specFlow,
    type FlowNode,
    confidenceView,
    THETA,
    fileImpact,
    amendmentsOf,
    verificationView,
    gapSummary,
    findCodeNode,
    specEvolution,
    indexTrace,
    related,
    specTree,
    taskTree,
    toMatrix,
    type Provenance,
    type Selection,
    type TraceGraph,
    type CodeChanges,
  } from '@spectra/core';
  import Connectors, { type Edge } from './Connectors.svelte';
  import ConstitutionAxis from './ConstitutionAxis.svelte';
  import DependencyGraph from './DependencyGraph.svelte';
  import DetailPanel from './DetailPanel.svelte';
  import SourceDrawer from './SourceDrawer.svelte';
  import GapSummary from './GapSummary.svelte';
  import Matrix from './Matrix.svelte';
  import EvolutionView from './EvolutionView.svelte';
  import ScorecardsView from './ScorecardsView.svelte';
  import VerificationView from './VerificationView.svelte';
  import ImpactView from './ImpactView.svelte';
  import ConfidenceView from './ConfidenceView.svelte';
  import FlowView from './FlowView.svelte';
  import VocabularyView from './VocabularyView.svelte';
  import ProgressView from './ProgressView.svelte';
  import OverlapView from './OverlapView.svelte';
  import ProvenanceFilter from './ProvenanceFilter.svelte';
  import SpecPanel from './SpecPanel.svelte';
  import ChangesView from './ChangesView.svelte';
  import IntentView from './IntentView.svelte';
  import TaskStrip from './TaskStrip.svelte';
  import Treemap from './Treemap.svelte';
  import { linkCounts, plural } from './summary.ts';
  import { allOpen, axisEdges, defaultOpen, revealSelection, type OpenState } from './axes.ts';
  import { untrack } from 'svelte';

  interface Props {
    graph: TraceGraph;
    /** Feature filter, shared with the feature list (null = all features) */
    feature: string | null;
    onfeature: (id: string | null) => void;
    /** Reads a repository file, for the source view */
    readFile: (path: string) => Promise<string>;
    /** GitHub's compare, for code changes (feature 017); absent for local folders */
    compare?: (base: string) => Promise<CodeChanges>;
  }
  let { graph, feature, onfeature, readFile, compare }: Props = $props();

  let provenance = $state<Set<Provenance>>(new Set(['explicit', 'derived', 'inferred']));
  /** The file shown in the source viewer (feature 006) */
  let viewing = $state<{ path: string; line: number } | null>(null);
  const view = (path: string, line = 1) => (viewing = { path, line });
  /** Follows single-folder levels down (a folder with one subfolder and no files), so no click is spent on them. */
  function descend(path: string): string {
    let node = findCodeNode(codeTree(indexTrace(graph, { feature: null, provenance: new Set() })), path);
    while (node && node.kind === 'folder' && node.children.length === 1 && node.children[0]!.kind === 'folder') node = node.children[0]!;
    return node?.path ?? path;
  }
  let focus = $state(descend(''));
  const setFocus = (path: string) => (focus = descend(path));
  let selection = $state<Selection | null>(null);
  /** The spec element or task selected before a file, so the detail shows the link between them */
  let context = $state<Selection | null>(null);
  let tab = $state<'dashboard' | 'scorecards' | 'verification' | 'impact' | 'confidence' | 'flow' | 'vocabulary' | 'progress' | 'matrix' | 'overlap' | 'evolution' | 'changes' | 'intent'>('dashboard');
  let flowDepth = $state(2);
  /** Opens a flow node in the dashboard (feature 011) */
  function openFlowNode(n: FlowNode) {
    tab = 'dashboard';
    if (n.kind === 'feature') openFeature(n.ref);
    else if (n.kind === 'principle') select({ kind: 'principle', id: n.ref! });
    else if (n.kind === 'group') {
      if (n.ref) select({ kind: 'element', id: n.ref });
      else openFeature(n.id.slice('group:'.length, n.id.indexOf('/')));
    } else {
      setFocus(n.ref ?? '');
      selectFromCode({ kind: 'folder', id: n.ref ?? '' });
    }
  }
  /** Minimum confidence for inferred links, applied to every view (feature 010); THETA = no extra minimum */
  let threshold = $state(THETA);
  const minConfidence = $derived(Math.round(threshold * 100) > Math.round(THETA * 100) ? threshold : undefined);
  /** The file the Impact tab is centered on (feature 009) */
  let impactFile = $state<string | null>(null);
  const showImpact = (fileId: string) => ((impactFile = fileId), (tab = 'impact'));
  let expanded = $state<string[]>([]);

  const ix = $derived(indexTrace(graph, { feature, provenance, minConfidence }));
  const tree = $derived(codeTree(ix));
  const spec = $derived(specTree(ix));
  const tasks = $derived(taskTree(ix));
  const cview = $derived(constitutionView(ix));
  /** A backlog of GitHub issues with ADRs (feature 016): epics and decisions instead of features and principles */
  const backlog = $derived(graph.source.format === 'backlog');
  const rel = $derived(selection ? related(ix, selection) : null);
  /** What the specification axes highlight: the spec element or task behind a selected file, else the selection. */
  const relSpec = $derived(context ? related(ix, context) : rel);
  let traceEl = $state<HTMLElement>();

  /** Open features and story groups on the Specification and Tasks axes (feature 014). */
  let openAxes = $state<OpenState>({ features: new Set<string>(), groups: new Set<string>() });
  // Defaults follow the feature filter: one feature fully open, all features collapsed.
  $effect(() => {
    const filtered = feature !== null;
    openAxes = defaultOpen(untrack(() => tasks), filtered);
  });
  // A selection inside something collapsed opens it, so it is always visible.
  $effect(() => {
    const sels = [selection, context];
    untrack(() => {
      let next = openAxes;
      for (const s of sels) next = revealSelection(s, tasks, next);
      if (next !== openAxes) openAxes = next;
    });
  });
  const flip = (set: ReadonlySet<string>, id: string) => {
    const next = new Set(set);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    return next;
  };
  const toggleFeatureAxis = (id: string) => (openAxes = { features: flip(openAxes.features, id), groups: openAxes.groups });
  const toggleGroupAxis = (key: string) => (openAxes = { features: openAxes.features, groups: flip(openAxes.groups, key) });

  /** Parallel-coordinates edges: principle → feature, then whatever the open state shows between Specification and Tasks (014). */
  const edges = $derived<Edge[]>(axisEdges(cview, tasks, openAxes, relSpec));
  const deps = $derived(dependencyView(graph, focus));
  const counts = $derived(linkCounts(graph, feature));
  const matrixFeature = $derived(feature ?? graph.features[0]?.id ?? null);
  const matrix = $derived(matrixFeature ? toMatrix(graph, matrixFeature, { expanded: new Set(expanded), provenance, minConfidence }) : null);

  const selectedId = $derived(selection?.id ?? null);
  /** Elements amended by later features (feature 017) */
  const amended = $derived(amendmentsOf(graph));
  const detail = $derived(selection ? detailFor(ix, selection, context) : null);
  const gaps = $derived(gapSummary(ix));
  const titleOf = (id: string) => graph.nodes.find((n) => n.id === id)?.text ?? '';

  /** Selecting a spec element or task starts a new context; a file selected after it is read against it. */
  function select(s: Selection) {
    if (s.kind === 'file' && selection && (selection.kind === 'element' || selection.kind === 'task')) context = selection;
    else if (s.kind !== 'file') context = null;
    selection = s;
  }

  /** Zooming into a folder keeps a selected story, requirement or task, so its files stay highlighted while navigating. */
  function selectFromCode(s: Selection) {
    if (s.kind === 'folder' && selection && (selection.kind === 'element' || selection.kind === 'task')) return;
    select(s);
  }

  function setFeature(e: Event) {
    const v = (e.currentTarget as HTMLSelectElement).value;
    openFeature(v === '' ? null : v);
  }

  function openFeature(id: string | null) {
    selection = null;
    context = null;
    expanded = [];
    onfeature(id);
  }
</script>

<section class="dashboard" aria-label="Dashboard">
  <div class="toolbar">
    <span class="feature">
      <label for="feature-filter">{backlog ? 'Epic' : 'Feature'}</label>
      <select id="feature-filter" value={feature ?? ''} onchange={setFeature}>
        <option value="">{backlog ? 'All epics' : 'All features'}</option>
        {#each graph.features as f (f.id)}
          <option value={f.id}>{f.id} {f.title}</option>
        {/each}
      </select>
    </span>
    <ProvenanceFilter selected={provenance} {counts} onchange={(next) => (provenance = next)} />
    {#if minConfidence !== undefined}
      <span class="min-conf">
        Inferred ≥ {minConfidence.toFixed(2)}
        <button type="button" aria-label="Reset minimum confidence" title="Reset minimum confidence" onclick={() => (threshold = THETA)}>×</button>
      </span>
    {/if}
    <div class="tabs" role="tablist" aria-label="Views">
      <button type="button" role="tab" aria-selected={tab === 'dashboard'} onclick={() => (tab = 'dashboard')}>Dashboard</button>
      <button type="button" role="tab" aria-selected={tab === 'intent'} onclick={() => (tab = 'intent')}>Intent</button>
      <button type="button" role="tab" aria-selected={tab === 'scorecards'} onclick={() => (tab = 'scorecards')}>Scorecards</button>
      <button type="button" role="tab" aria-selected={tab === 'verification'} onclick={() => (tab = 'verification')}>Verification</button>
      <button type="button" role="tab" aria-selected={tab === 'impact'} onclick={() => (tab = 'impact')}>Impact</button>
      <button type="button" role="tab" aria-selected={tab === 'confidence'} onclick={() => (tab = 'confidence')}>Confidence</button>
      <button type="button" role="tab" aria-selected={tab === 'flow'} onclick={() => (tab = 'flow')}>Flow</button>
      <button type="button" role="tab" aria-selected={tab === 'vocabulary'} onclick={() => (tab = 'vocabulary')}>Vocabulary</button>
      <button type="button" role="tab" aria-selected={tab === 'progress'} onclick={() => (tab = 'progress')}>Progress</button>
      <button type="button" role="tab" aria-selected={tab === 'matrix'} onclick={() => (tab = 'matrix')}>Matrix</button>
      <button type="button" role="tab" aria-selected={tab === 'overlap'} onclick={() => (tab = 'overlap')}>Overlap</button>
      <button type="button" role="tab" aria-selected={tab === 'evolution'} onclick={() => (tab = 'evolution')}>Evolution</button>
      <button type="button" role="tab" aria-selected={tab === 'changes'} onclick={() => (tab = 'changes')}>Changes</button>
    </div>
  </div>

  {#if tab === 'dashboard'}
    <div class="grid">
      <div class="trace" bind:this={traceEl}>
        <Connectors container={traceEl} {edges} />
        <section class="axis constitution" aria-label={backlog ? 'Decisions (ADRs)' : 'Constitution'}>
          <h3>{backlog ? 'Decisions (ADRs)' : 'Constitution'}</h3>
          <ConstitutionAxis view={cview} related={relSpec} selected={selectedId} onselect={select} {backlog} />
        </section>
        <section class="axis spec" aria-label="Specification">
          <h3>Specification</h3>
          <SpecPanel
            items={spec}
            related={relSpec}
            selected={context?.id ?? selectedId}
            expandAll={feature !== null}
            onselect={select}
            open={openAxes.features}
            ontoggle={toggleFeatureAxis}
            {amended}
          />
        </section>
        <section class="axis tasks" aria-label="Tasks">
          <h3>
            Tasks
            <span class="axis-tools">
              <button type="button" class="link-btn" onclick={() => (openAxes = allOpen(tasks))}>Expand all</button>
              <button type="button" class="link-btn" onclick={() => (openAxes = { features: new Set<string>(), groups: new Set<string>() })}>Collapse all</button>
            </span>
          </h3>
          <TaskStrip
            tree={tasks}
            related={rel}
            selected={selectedId}
            onselect={select}
            open={openAxes}
            ontogglefeature={toggleFeatureAxis}
            ontogglegroup={toggleGroupAxis}
          />
        </section>
      </div>

      <section class="panel code" aria-label="Code">
        <h3>Code <span class="hint">area = lines of code · color = link</span></h3>
        <Treemap
          root={tree}
          {focus}
          related={rel}
          selected={selectedId}
          onfocus={setFocus}
          onselect={selectFromCode}
          onview={view}
        />
        <p class="legend" aria-hidden="true">
          <span class="sw explicit"></span> explicit <span class="sw inferred"></span> inferred only
          <span class="sw none"></span> no link
        </p>
      </section>

      <section class="panel deps" aria-label="Dependencies">
        <h3>Dependencies <span class="hint">inside {focus || 'the repository'} · top uses bottom · double-click to open</span></h3>
        <DependencyGraph
          view={deps}
          related={rel}
          selected={selectedId}
          onopen={(p) => {
            setFocus(p);
            selectFromCode({ kind: 'folder', id: p });
          }}
          onselect={selectFromCode}
          onview={view}
        />
      </section>

      <section class="panel detail" aria-label="Selection">
        <h3>
          Selection
          {#if selection}
            <button type="button" class="secondary clear" onclick={() => ((selection = null), (context = null))}>Clear</button>
          {/if}
          {#if selection?.kind === 'file'}
            {@const fileId = selection.id}
            <button type="button" class="secondary clear" onclick={() => showImpact(fileId)}>Show impact</button>
          {/if}
        </h3>
        {#if rel && selection}
          <p class="muted">
            {plural(rel.elements.size, 'spec element')} · {plural(rel.files.size, 'file')} · {plural(rel.tasks.size, 'task')} related
          </p>
        {/if}
        <DetailPanel {detail} onselect={select} onview={view} />
      </section>

      <section class="panel gaps" aria-label="Gaps">
        <h3>Gaps</h3>
        <GapSummary summary={gaps} {titleOf} onselect={select} onview={view} />
      </section>
    </div>
  {:else if tab === 'scorecards'}
    <section class="panel" aria-label="Scorecards">
      <ScorecardsView
        cards={featureScorecards(ix)}
        onopen={(id) => {
          tab = 'dashboard';
          openFeature(id);
        }}
      />
    </section>
  {:else if tab === 'verification'}
    <section class="panel" aria-label="Verification">
      <VerificationView
        view={verificationView(ix)}
        onview={view}
        onselect={(id) => {
          tab = 'dashboard';
          select({ kind: 'element', id });
        }}
      />
    </section>
  {:else if tab === 'impact'}
    <section class="panel" aria-label="Impact">
      <ImpactView
        impact={impactFile ? fileImpact(ix, impactFile) : null}
        files={ix.files.map((f) => f.id)}
        onpick={(id) => (impactFile = id)}
        onselect={(sel) => {
          tab = 'dashboard';
          select(sel);
        }}
        onview={view}
      />
    </section>
  {:else if tab === 'confidence'}
    <section class="panel" aria-label="Confidence">
      <ConfidenceView
        view={confidenceView(graph, { feature, provenance }, threshold)}
        min={THETA}
        onthreshold={(t) => (threshold = t)}
        onselect={(id) => {
          tab = 'dashboard';
          select({ kind: 'element', id });
        }}
        onselectfile={(id) => {
          tab = 'dashboard';
          select({ kind: 'file', id });
        }}
      />
    </section>
  {:else if tab === 'flow'}
    <section class="panel" aria-label="Flow">
      <FlowView flow={specFlow(ix, flowDepth)} depth={flowDepth} ondepth={(d) => (flowDepth = d)} onopen={openFlowNode} />
    </section>
  {:else if tab === 'vocabulary'}
    <section class="panel" aria-label="Vocabulary">
      <VocabularyView
        view={vocabularyView(ix)}
        onview={view}
        onselect={(id) => {
          tab = 'dashboard';
          select({ kind: 'element', id });
        }}
      />
    </section>
  {:else if tab === 'progress'}
    <section class="panel" aria-label="Progress">
      <ProgressView
        progress={taskProgress(ix)}
        onselect={(id) => {
          tab = 'dashboard';
          select({ kind: 'task', id });
        }}
      />
    </section>
  {:else if tab === 'evolution'}
    <section class="panel" aria-label="Evolution">
      <EvolutionView
        view={specEvolution(graph)}
        onselectfile={(id) => {
          tab = 'dashboard';
          select({ kind: 'file', id });
        }}
        onselecttask={(id) => {
          tab = 'dashboard';
          select({ kind: 'task', id });
        }}
        onview={view}
      />
    </section>
  {:else if tab === 'intent'}
    <section class="panel" aria-label="Intent">
      <IntentView
        {ix}
        onview={view}
        onselect={(sel) => {
          tab = 'dashboard';
          select(sel);
        }}
      />
    </section>
  {:else if tab === 'changes'}
    <section class="panel" aria-label="Changes">
      <ChangesView
        {ix}
        {selection}
        {compare}
        onview={view}
        onselect={(sel) => {
          tab = 'dashboard';
          select(sel);
        }}
      />
    </section>
  {:else if tab === 'overlap'}
    <section class="panel" aria-label="Overlap">
      <OverlapView
        view={featureOverlap(ix)}
        onselectfile={(id) => {
          tab = 'dashboard';
          select({ kind: 'file', id });
        }}
        onselectfeature={(id) => {
          tab = 'dashboard';
          select({ kind: 'feature', id });
        }}
        onview={view}
      />
    </section>
  {:else if matrix}
    <section class="panel" aria-label="Matrix">
      <p class="muted">Feature {matrixFeature}. Choose another in the Feature filter.</p>
      <Matrix
        view={matrix}
        {expanded}
        onexpand={(p) => (expanded = [...expanded, p])}
        oncollapse={(p) => (expanded = expanded.filter((x) => x !== p && !x.startsWith(`${p}/`)))}
      />
    </section>
  {/if}
  <SourceDrawer file={viewing} {readFile} onclose={() => (viewing = null)} />
</section>

<style>
  .dashboard {
    display: grid;
    gap: 0.75rem;
  }
  .toolbar {
    display: flex;
    flex-wrap: wrap;
    gap: 0.75rem 1.5rem;
    align-items: center;
  }
  .feature {
    display: inline-flex;
    gap: 0.4rem;
    align-items: center;
    font-weight: 600;
    font-size: 0.85rem;
  }
  select {
    font: inherit;
    font-weight: 400;
    padding: 0.3rem 0.4rem;
    border-radius: 6px;
    border: 1px solid var(--border);
    background: var(--surface);
    color: inherit;
    max-width: 22rem;
  }
  .tabs {
    margin-left: auto;
    display: inline-flex;
    border: 1px solid var(--border);
    border-radius: 8px;
    overflow: hidden;
  }
  .tabs button {
    border: none;
    border-radius: 0;
    background: transparent;
    color: var(--fg);
    padding: 0.35rem 0.8rem;
  }
  .tabs button[aria-selected='true'] {
    background: var(--accent);
    color: #fff;
  }
  .grid {
    display: grid;
    grid-template-columns: minmax(0, 50rem) minmax(0, 1fr);
    grid-template-areas:
      'trace code'
      'trace deps'
      'detail gaps';
    gap: 0.75rem;
    align-items: start;
  }
  @media (max-width: 1100px) {
    .grid {
      grid-template-columns: minmax(0, 1fr);
      grid-template-areas: 'trace' 'code' 'deps' 'detail' 'gaps';
    }
  }
  .panel {
    min-width: 0;
    border: 1px solid var(--border);
    border-radius: 10px;
    background: var(--surface);
    padding: 0.6rem 0.75rem;
  }
  .min-conf {
    display: inline-flex;
    gap: 0.3rem;
    align-items: center;
    font-size: 0.78rem;
    padding: 0.05rem 0.2rem 0.05rem 0.5rem;
    border-radius: 999px;
    background: var(--inferred-soft);
    color: var(--warn);
  }
  .min-conf button {
    background: none;
    border: none;
    padding: 0 0.3rem;
    font: inherit;
    color: inherit;
    cursor: pointer;
  }
  .trace {
    grid-area: trace;
    position: relative;
    display: grid;
    grid-template-columns: minmax(9rem, 11rem) minmax(0, 1fr) minmax(11rem, 14rem);
    column-gap: 2.5rem;
    align-items: start;
    max-height: 980px;
    overflow: auto;
    border: 1px solid var(--border);
    border-radius: 10px;
    background: var(--surface);
    padding: 0.6rem 0.75rem;
  }
  .axis {
    min-width: 0;
    position: relative;
  }
  .axis-tools {
    display: inline-flex;
    gap: 0.5rem;
    margin-left: 0.5rem;
    font-weight: 400;
  }
  .link-btn {
    background: none;
    border: none;
    padding: 0;
    font: inherit;
    font-size: 0.72rem;
    color: var(--accent);
    cursor: pointer;
  }
  .code {
    grid-area: code;
  }
  .deps {
    grid-area: deps;
  }
  .detail {
    grid-area: detail;
    font-size: 0.85rem;
  }
  .gaps {
    grid-area: gaps;
  }
  .clear {
    float: right;
    padding: 0.1rem 0.6rem;
    font-size: 0.75rem;
  }
  h3 {
    margin: 0 0 0.5rem;
    font-size: 0.85rem;
    text-transform: none;
  }
  .hint,
  .muted {
    color: var(--muted);
    font-weight: 400;
  }
  .legend {
    margin: 0.4rem 0 0;
    font-size: 0.75rem;
    color: var(--muted);
    display: flex;
    gap: 0.35rem;
    align-items: center;
  }
  .sw {
    display: inline-block;
    width: 0.8rem;
    height: 0.8rem;
    border-radius: 2px;
    border: 1px solid var(--border);
    margin-left: 0.5rem;
  }
  .sw.explicit {
    background: var(--accent-soft);
    border-color: var(--accent);
  }
  .sw.inferred {
    background: var(--inferred-soft);
    border-color: var(--inferred);
  }
  .sw.none {
    background: var(--surface-2);
  }
</style>
