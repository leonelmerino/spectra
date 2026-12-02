<script lang="ts">
  import type { FileImpact, Selection } from '@spectra/core';
  import Connectors, { type Edge } from './Connectors.svelte';

  interface Props {
    impact: FileImpact | null;
    /** Every code file id, for the search field */
    files: string[];
    /** Centers the view on a file */
    onpick: (fileId: string) => void;
    /** Opens a spec item, task, feature or principle selected in the dashboard */
    onselect: (sel: Selection) => void;
    onview: (path: string) => void;
  }
  let { impact, files, onpick, onselect, onview }: Props = $props();

  let canvas = $state<HTMLElement>();
  let query = $state('');
  const paths = $derived(files.map((f) => f.slice('file:'.length)));

  const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
  const path = (id: string) => id.slice('file:'.length);

  function pick(value: string) {
    const p = value.trim();
    if (paths.includes(p)) onpick(`file:${p}`);
  }

  const edges = $derived.by((): Edge[] => {
    if (!impact) return [];
    const out: Edge[] = impact.edges.map((e) => ({
      from: e.from,
      to: e.to,
      cls: `${e.kind === 'complies' ? e.cls : e.cls || 'contains'} strong`,
    }));
    for (const u of impact.uses) out.push({ from: impact.file.id, to: `uses:${u}`, cls: 'dep strong' });
    for (const u of impact.usedBy) out.push({ from: impact.file.id, to: `usedby:${u}`, cls: 'dep strong' });
    return out;
  });
</script>

<div class="impact">
  <div class="top">
    <label class="search">
      File
      <input
        type="search"
        list="impact-files"
        placeholder="path/to/file"
        value={query}
        oninput={(e) => {
          query = e.currentTarget.value;
          pick(query);
        }}
        onchange={(e) => pick(e.currentTarget.value)}
        onkeydown={(e) => e.key === 'Enter' && pick(e.currentTarget.value)}
      />
    </label>
    <datalist id="impact-files">
      {#each paths as p (p)}<option value={p}></option>{/each}
    </datalist>
    <p class="hint">
      Everything that reaches one file: the principles, features, stories, requirements and tasks behind it, and the files it uses and that
      use it. The specification side follows the <em>Show links</em> filter; imports always show.
    </p>
  </div>

  {#if !impact}
    <p class="muted">Choose a file above, or press <em>Show impact</em> on a file selected in the dashboard.</p>
  {:else}
    <p class="summary">
      <strong>{impact.file.path}</strong>
      {plural(impact.features.length, 'feature')} · {plural(impact.items.length, 'spec item')} · {plural(impact.tasks.length, 'task')}
    </p>
    <div class="canvas" bind:this={canvas}>
      <Connectors container={canvas} {edges} />
      {#if impact.principles.length}
        <section class="col" aria-label="Principles">
          <h4>Principles</h4>
          {#each impact.principles as p (p.id)}
            <button type="button" class="node" data-node-id={p.id} onclick={() => onselect({ kind: 'principle', id: p.id })}>{p.label}</button>
          {/each}
        </section>
      {/if}
      <section class="col" aria-label="Features">
        <h4>Features</h4>
        {#each impact.features as f (f.id)}
          <button type="button" class="node" data-node-id={`feature:${f.id}`} aria-label={`${f.id} ${f.title}`} onclick={() => onselect({ kind: 'feature', id: f.id })}
            ><span class="mono">{f.id}</span> {f.title}</button
          >
        {/each}
      </section>
      <section class="col wide" aria-label="Specification">
        <h4>Stories, requirements, criteria</h4>
        {#each impact.items as i (i.id)}
          {@const how = i.provenance + (i.confidence !== undefined ? ` ${i.confidence.toFixed(2)}` : '')}
          <button
            type="button"
            class={`node ${i.kind} ${i.provenance}`}
            data-node-id={i.id}
            aria-label={`${i.label} ${i.text} · ${how}`}
            title={`${i.label} ${i.text} · ${how}`}
            onclick={() => onselect({ kind: 'element', id: i.id })}><span class="mono">{i.label}</span> {i.text}</button
          >
        {/each}
        {#if !impact.items.length && !impact.tasks.length}
          <p class="muted">No specification reaches this file with the links shown.</p>
        {/if}
      </section>
      {#if impact.tasks.length}
      <section class="col" aria-label="Tasks">
        <h4>Tasks</h4>
        {#each impact.tasks as t (t.id)}
          <button
            type="button"
            class="node task"
            class:done={t.done}
            data-node-id={t.id}
            aria-label={`${t.label} ${t.text}${t.done ? ' (done)' : ''}`}
            title={t.text}
            onclick={() => onselect({ kind: 'task', id: t.id })}><span class="mono">{t.label}</span> {t.text}</button
          >
        {/each}
      </section>
      {/if}
      <section class="col center" aria-label="Selected file">
        <h4>File</h4>
        <button
          type="button"
          class="node file"
          data-node-id={impact.file.id}
          aria-label={`Open ${impact.file.path} in the source viewer`}
          onclick={() => onview(impact!.file.path)}>{impact.file.path}</button
        >
        {#if impact.file.test}<span class="tag">test file</span>{/if}
        <p class="muted">{plural(impact.dependents, 'file')} depend{impact.dependents === 1 ? 's' : ''} on it</p>
      </section>
      <div class="col code">
        <section class="sub" aria-label="Used by">
          <h4>Used by ({impact.usedBy.length})</h4>
          {#each impact.usedBy as u (u)}
            <button type="button" class="node dep" data-node-id={`usedby:${u}`} aria-label={path(u)} title={path(u)} onclick={() => onpick(u)}>{path(u)}</button>
          {/each}
        </section>
        <section class="sub" aria-label="Uses">
          <h4>Uses ({impact.uses.length})</h4>
          {#each impact.uses as u (u)}
            <button type="button" class="node dep" data-node-id={`uses:${u}`} aria-label={path(u)} title={path(u)} onclick={() => onpick(u)}>{path(u)}</button>
          {/each}
        </section>
      </div>
    </div>
  {/if}
</div>

<style>
  .impact {
    display: grid;
    gap: 0.6rem;
    font-size: 0.8rem;
  }
  .top {
    display: flex;
    gap: 1rem;
    align-items: flex-start;
  }
  .search {
    display: inline-flex;
    gap: 0.4rem;
    align-items: center;
    font-weight: 600;
    flex: none;
  }
  .search input {
    width: 26rem;
    max-width: 50vw;
    font-family: var(--mono);
    font-size: 0.78rem;
  }
  .hint,
  .muted {
    color: var(--muted);
    margin: 0;
    font-size: 0.76rem;
  }
  .summary {
    margin: 0;
  }
  .summary strong {
    font-family: var(--mono);
    margin-right: 0.6rem;
  }
  .canvas {
    position: relative;
    display: flex;
    gap: 2.2rem;
    align-items: start;
    max-height: 70vh;
    overflow: auto;
    padding: 0.2rem;
  }
  .col {
    position: relative;
    z-index: 1;
    display: grid;
    gap: 0.3rem;
    min-width: 0;
    flex: 1 1 8rem;
  }
  .col[aria-label='Specification'] {
    flex: 2 1 14rem;
  }
  .col.code {
    flex: 1.4 1 12rem;
    gap: 0.9rem;
  }
  .sub {
    display: grid;
    gap: 0.3rem;
  }
  .center {
    align-self: center;
  }
  h4 {
    margin: 0 0 0.2rem;
    font-size: 0.74rem;
    color: var(--muted);
    font-weight: 600;
  }
  .node {
    text-align: left;
    border: 1px solid var(--border);
    background: var(--surface);
    border-radius: 6px;
    padding: 0.2rem 0.4rem;
    font: inherit;
    font-size: 0.74rem;
    color: var(--fg);
    cursor: pointer;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .node:hover {
    border-color: var(--accent);
  }
  .node.story {
    font-weight: 600;
  }
  .node.explicit {
    border-left: 3px solid var(--accent);
  }
  .node.inferred {
    border-left: 3px dashed var(--inferred);
  }
  .node.task.done {
    color: var(--muted);
  }
  .node.file {
    font-family: var(--mono);
    border: 2px solid var(--accent);
    background: var(--accent-soft);
    white-space: normal;
    overflow-wrap: anywhere;
  }
  .node.dep {
    font-family: var(--mono);
    font-size: 0.7rem;
  }
  .mono {
    font-family: var(--mono);
    color: var(--muted);
  }
  .tag {
    justify-self: start;
    font-size: 0.7rem;
    padding: 0 0.4rem;
    border-radius: 999px;
    background: var(--surface-2);
  }
</style>
