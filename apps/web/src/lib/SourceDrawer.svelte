<script lang="ts">
  import { untrack } from 'svelte';
  import { highlight, type Highlighted } from './source/highlight.ts';

  interface Props {
    /** The file to show and the line to bring into view; null hides the viewer */
    file: { path: string; line: number } | null;
    readFile: (path: string) => Promise<string>;
    onclose: () => void;
  }
  let { file, readFile, onclose }: Props = $props();

  let shown = $state<(Highlighted & { path: string }) | null>(null);
  let error = $state<string | null>(null);
  let list = $state<HTMLOListElement>();
  let closeButton = $state<HTMLButtonElement>();
  /** Where focus was before the viewer opened, to give it back on close (006 plan, Decisions) */
  let returnTo: HTMLElement | null = null;

  $effect(() => {
    const t = file;
    if (!t) return;
    let live = true;
    error = null;
    // untrack: reading `shown` here must not make the effect re-run when it is set below (it looped forever).
    if (untrack(() => shown?.path) !== t.path) shown = null;
    readFile(t.path)
      .then((text) => highlight(t.path, text))
      .then((h) => {
        if (live) shown = { ...h, path: t.path };
      })
      .catch((e: unknown) => {
        if (live) error = `Could not read ${t.path}: ${(e as Error).message}`;
      });
    return () => {
      live = false;
    };
  });

  // Focus moves to Close when the viewer opens, and back when it closes.
  $effect(() => {
    if (!file) return;
    if (!returnTo && document.activeElement instanceof HTMLElement && document.activeElement !== document.body) returnTo = document.activeElement;
    closeButton?.focus();
  });

  // Bring the file line into view whenever the file or the line changes.
  $effect(() => {
    void shown;
    const line = file?.line;
    if (line === undefined) return;
    list?.querySelector<HTMLElement>('[aria-current="true"]')?.scrollIntoView?.({ block: 'center' });
  });

  function close() {
    const back = returnTo;
    returnTo = null;
    onclose();
    back?.focus?.();
  }

  function onkeydown(e: KeyboardEvent) {
    if (file && e.key === 'Escape') close();
  }
</script>

<svelte:window {onkeydown} />

{#if file}
  <div class="drawer" role="dialog" aria-modal="false" aria-label={`Source ${file.path}`}>
    <header>
      <code class="path" title={file.path}>{file.path}</code>
      <span class="muted">line {file.line}</span>
      {#if shown}<span class="lang">{shown.language ?? 'plain text'}</span>{/if}
      <button type="button" class="secondary close" aria-label="Close source" bind:this={closeButton} onclick={close}>Close</button>
    </header>
    {#if error}
      <p class="error" role="alert">{error}</p>
    {:else if !shown}
      <p class="muted loading">Loading…</p>
    {:else}
      <ol bind:this={list}>
        {#each shown.lines as html, i (i)}
          <li aria-current={i + 1 === file.line ? 'true' : undefined}>
            <span class="num">{i + 1}</span><code>{@html html || ' '}</code>
          </li>
        {/each}
      </ol>
    {/if}
  </div>
{/if}

<style>
  .drawer {
    position: fixed;
    top: 0.75rem;
    right: 0.75rem;
    bottom: 0.75rem;
    width: min(46rem, calc(100vw - 1.5rem));
    z-index: 20;
    display: flex;
    flex-direction: column;
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 10px;
    box-shadow: 0 12px 32px rgb(0 0 0 / 0.18);
    overflow: hidden;
  }
  header {
    display: flex;
    gap: 0.6rem;
    align-items: center;
    padding: 0.45rem 0.7rem;
    background: var(--surface-2);
    border-bottom: 1px solid var(--border);
    font-size: 0.8rem;
  }
  .path {
    font-family: var(--mono);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    min-width: 0;
  }
  .lang {
    font-size: 0.72rem;
    padding: 0 0.45rem;
    border-radius: 999px;
    border: 1px solid var(--border);
    color: var(--muted);
  }
  .close {
    margin-left: auto;
    padding: 0.15rem 0.6rem;
    font-size: 0.78rem;
  }
  .muted {
    color: var(--muted);
    flex: none;
  }
  .loading,
  .error {
    padding: 0.6rem 0.8rem;
    margin: 0;
    font-size: 0.82rem;
  }
  .error {
    color: var(--danger);
  }
  ol {
    list-style: none;
    margin: 0;
    padding: 0.4rem 0;
    overflow: auto;
    flex: 1;
    font-size: 0.78rem;
    line-height: 1.5;
  }
  li {
    display: flex;
    gap: 0.75rem;
    padding: 0 0.7rem;
    white-space: pre;
  }
  li[aria-current='true'] {
    background: var(--accent-soft);
    box-shadow: inset 3px 0 0 var(--accent);
  }
  .num {
    flex: 0 0 2.8rem;
    text-align: right;
    color: var(--muted);
    font-family: var(--mono);
    user-select: none;
  }
  code {
    font-family: var(--mono);
    tab-size: 4;
  }
</style>
