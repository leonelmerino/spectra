<script lang="ts">
  import { analyze, GitHubSource, LocalSource, SourceError, toMatrix, type Provenance, type RepoSource, type TraceGraph } from '@spectra/core';
  import FeaturePicker from './lib/FeaturePicker.svelte';
  import Matrix from './lib/Matrix.svelte';
  import ProvenanceFilter from './lib/ProvenanceFilter.svelte';
  import OpenRepo from './lib/OpenRepo.svelte';
  import UnparsedList from './lib/UnparsedList.svelte';
  import { CHECK_NAMES, featureChecks, featureSummaries, linkCounts, plural, repoChecks, unparsedFor } from './lib/summary.ts';
  import './app.css';

  type State =
    | { kind: 'idle'; error: string | null }
    | { kind: 'loading'; label: string }
    | { kind: 'loaded'; graph: TraceGraph };

  let app = $state<State>({ kind: 'idle', error: null });
  let selected = $state<string | null>(null);
  let expanded = $state<string[]>([]);
  let provenance = $state<Set<Provenance>>(new Set(['explicit', 'derived', 'inferred']));

  function select(id: string) {
    selected = id;
    expanded = [];
  }
  const expand = (path: string) => (expanded = [...expanded, path]);
  const collapse = (path: string) => (expanded = expanded.filter((p) => p !== path && !p.startsWith(`${path}/`)));

  async function load(label: string, open: () => Promise<RepoSource>) {
    app = { kind: 'loading', label };
    selected = null;
    try {
      const graph = await analyze(await open());
      app = { kind: 'loaded', graph };
      if (graph.features.length === 1) select(graph.features[0]!.id);
    } catch (err) {
      const message = err instanceof SourceError ? err.message : `Could not read the repository: ${(err as Error).message}`;
      const reset = err instanceof SourceError && err.resetAt ? ` (resets at ${err.resetAt.toLocaleTimeString()})` : '';
      app = { kind: 'idle', error: message + reset };
    }
  }

  const graph = $derived(app.kind === 'loaded' ? app.graph : null);
  const summaries = $derived(graph ? featureSummaries(graph) : []);
  const feature = $derived(graph?.features.find((f) => f.id === selected) ?? null);
  const summary = $derived(summaries.find((s) => s.id === selected) ?? null);
  const view = $derived(graph && selected ? toMatrix(graph, selected, { expanded: new Set(expanded), provenance }) : null);
  const counts = $derived(graph && selected ? linkCounts(graph, selected) : null);
</script>

<header>
  <h1>Spectra</h1>
  <p>Traceability from a Spec Kit specification to the code built from it.</p>
</header>

<main>
  <OpenRepo
    busy={app.kind === 'loading'}
    error={app.kind === 'idle' ? app.error : null}
    onurl={(url) => load(url, () => GitHubSource.open(url))}
    onfolder={(files) => load(files[0]?.webkitRelativePath.split('/')[0] ?? 'folder', async () => new LocalSource(files))}
  />

  {#if app.kind === 'loading'}
    <p class="status" role="status">Reading {app.label}…</p>
  {/if}

  {#if graph}
    <section class="repo" aria-label="Repository">
      <div class="source">
        <strong>{graph.source.label}</strong>
        {#if graph.source.commit}<code>{graph.source.commit.slice(0, 7)}</code>{/if}
        <span class="muted">{plural(graph.source.fileCount ?? 0, 'file')}</span>
      </div>
      {#each graph.warnings as w (w.code)}
        <p class="warn" role="status">{w.message}</p>
      {/each}
      <ul class="checks">
        {#each repoChecks(graph) as c (c.id)}
          <li class:unmet={!c.met}><b>{c.id}</b> {CHECK_NAMES[c.id]}: {c.met ? 'met' : 'not met'} · {c.detail}</li>
        {/each}
      </ul>
    </section>

    <div class="layout">
      <FeaturePicker features={summaries} {selected} onselect={select} />

      {#if feature && summary}
        <section class="feature" aria-label={`Feature ${feature.id}`}>
          <h2><span class="muted">{feature.id}</span> {feature.title}</h2>
          <p class="dir"><code>{feature.dir}</code></p>
          <ul class="counts">
            <li>{plural(summary.counts.stories, 'story', 'stories')}</li>
            <li>{plural(summary.counts.requirements, 'requirement')}</li>
            <li>{plural(summary.counts.criteria, 'success criterion', 'success criteria')}</li>
            <li>{plural(summary.counts.tasks, 'task')}</li>
          </ul>
          {#if view && counts}
            <section class="matrix" aria-label="Matrix">
              <ProvenanceFilter selected={provenance} {counts} onchange={(next) => (provenance = next)} />
              <Matrix {view} {expanded} onexpand={expand} oncollapse={collapse} />
            </section>
          {/if}
          <h3>Repository Requirements</h3>
          <ul class="checks">
            {#each featureChecks(graph, feature.id) as c (c.id)}
              <li class:unmet={!c.met}><b>{c.id}</b> {CHECK_NAMES[c.id]}: {c.met ? 'met' : 'not met'} · {c.detail}</li>
            {/each}
          </ul>
          <UnparsedList items={unparsedFor(graph, feature)} />
        </section>
      {:else}
        <p class="muted pick">Pick a feature to see its specification.</p>
      {/if}
    </div>
  {/if}
</main>

<style>
  header {
    padding: 1.25rem 1.5rem 0.75rem;
    border-bottom: 1px solid var(--border);
  }
  h1 {
    margin: 0;
    font-size: 1.35rem;
    letter-spacing: -0.01em;
  }
  header p {
    margin: 0.2rem 0 0;
    color: var(--muted);
  }
  main {
    padding: 1.25rem 1.5rem 3rem;
    display: grid;
    gap: 1.25rem;
    max-width: 1400px;
  }
  .status,
  .muted {
    color: var(--muted);
  }
  .repo {
    display: grid;
    gap: 0.5rem;
  }
  .source {
    display: flex;
    gap: 0.75rem;
    align-items: baseline;
    flex-wrap: wrap;
  }
  .warn {
    color: var(--warn);
    margin: 0;
  }
  .checks {
    list-style: none;
    padding: 0;
    margin: 0;
    display: grid;
    gap: 0.25rem;
    font-size: 0.85rem;
  }
  .checks li::before {
    content: '✓ ';
    color: var(--ok);
  }
  .checks li.unmet::before {
    content: '✗ ';
    color: var(--warn);
  }
  .layout {
    display: grid;
    grid-template-columns: minmax(12rem, 18rem) minmax(0, 1fr);
    gap: 1.5rem;
    align-items: start;
  }
  @media (max-width: 760px) {
    .layout {
      grid-template-columns: 1fr;
    }
  }
  .feature {
    display: grid;
    gap: 0.75rem;
    min-width: 0;
  }
  h2 {
    margin: 0;
    font-size: 1.2rem;
  }
  h3 {
    margin: 0.5rem 0 0;
    font-size: 1rem;
  }
  .dir {
    margin: 0;
  }
  .counts {
    list-style: none;
    padding: 0;
    margin: 0;
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
  }
  .counts li {
    background: var(--surface-2);
    border-radius: 999px;
    padding: 0.2rem 0.7rem;
    font-size: 0.85rem;
  }
  .matrix {
    display: grid;
    gap: 0.6rem;
    min-width: 0;
  }
  .pick {
    margin: 0.5rem 0;
  }
</style>
