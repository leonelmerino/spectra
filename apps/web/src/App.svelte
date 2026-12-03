<script lang="ts">
  import { analyze, GitHubSource, LocalSource, SourceError, type RepoSource, type TraceGraph } from '@spectra/core';
  import Dashboard from './lib/Dashboard.svelte';
  import OpenRepo from './lib/OpenRepo.svelte';
  import { checkNames, plural, repoChecks } from './lib/summary.ts';
  import './app.css';

  type State =
    | { kind: 'idle'; error: string | null }
    | { kind: 'loading'; label: string }
    | { kind: 'loaded'; graph: TraceGraph };

  let app = $state<State>({ kind: 'idle', error: null });
  let source = $state.raw<RepoSource | null>(null);
  /** The dashboard's feature filter (null = all features). */
  let selected = $state<string | null>(null);
  const select = (id: string | null) => (selected = id);

  async function load(label: string, open: () => Promise<RepoSource>) {
    app = { kind: 'loading', label };
    selected = null;
    try {
      source = await open();
      const graph = await analyze(source);
      app = { kind: 'loaded', graph };
      if (graph.features.length === 1) select(graph.features[0]!.id);
    } catch (err) {
      const message = err instanceof SourceError ? err.message : `Could not read the repository: ${(err as Error).message}`;
      const reset = err instanceof SourceError && err.resetAt ? ` (resets at ${err.resetAt.toLocaleTimeString()})` : '';
      app = { kind: 'idle', error: message + reset };
    }
  }

  const graph = $derived(app.kind === 'loaded' ? app.graph : null);
</script>

<header>
  <h1>Spectra</h1>
  <p>Traceability from a specification (Spec Kit, or a backlog of GitHub issues) to the code built from it.</p>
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
          <li class:unmet={!c.met}><b>{c.id}</b> {checkNames(graph)[c.id]}: {c.met ? 'met' : 'not met'} · {c.detail}</li>
        {/each}
      </ul>
    </section>

    {#key graph}
      <Dashboard {graph} feature={selected} onfeature={select} readFile={(p) => source!.read(p)} compare={source?.compare ? (b) => source!.compare!(b) : undefined} />
    {/key}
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
    max-width: 1600px;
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
</style>
