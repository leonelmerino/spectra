<script lang="ts">
  import type { GapSummary, Selection } from '@spectra/core';
  import ViewButton from './ViewButton.svelte';

  interface Props {
    summary: GapSummary;
    titleOf: (id: string) => string;
    onselect: (sel: Selection) => void;
    onview?: (path: string, line?: number) => void;
  }
  let { summary, titleOf, onselect, onview }: Props = $props();
  const LIMIT = 30;
</script>

<div class="gaps">
  <section>
    <h4>Requirements with no code ({summary.requirements.length})</h4>
    <ul>
      {#each summary.requirements.slice(0, LIMIT) as id (id)}
        {@const name = `${id} ${titleOf(id)}`}
        <li><button type="button" aria-label={name} title={name} onclick={() => onselect({ kind: 'element', id })}>{name}</button></li>
      {/each}
    </ul>
    {#if summary.requirements.length > LIMIT}<p class="more">and {summary.requirements.length - LIMIT} more</p>{/if}
  </section>
  <section>
    <h4>Code no specification reaches ({summary.files.length})</h4>
    <ul>
      {#each summary.files.slice(0, LIMIT) as id (id)}
        <li class="with-view">
          <button type="button" aria-label={id.slice(5)} title={id.slice(5)} onclick={() => onselect({ kind: 'file', id })}>{id.slice(5)}</button>
          {#if onview}<ViewButton path={id.slice(5)} {onview} />{/if}
        </li>
      {/each}
    </ul>
    {#if summary.files.length > LIMIT}<p class="more">and {summary.files.length - LIMIT} more</p>{/if}
  </section>
  <section>
    <h4>Files named by tasks that do not exist ({summary.missingFiles.length})</h4>
    <ul>
      {#each summary.missingFiles.slice(0, LIMIT) as g, i (i)}
        {@const name = `${g.nodeId} ${g.path}`}
        <li><button type="button" aria-label={name} title={g.message} onclick={() => onselect({ kind: 'task', id: g.nodeId! })}>{name}</button></li>
      {/each}
    </ul>
    {#if summary.missingFiles.length > LIMIT}<p class="more">and {summary.missingFiles.length - LIMIT} more</p>{/if}
  </section>
  <section>
    <h4>Features missing artifacts ({summary.missingArtifacts.length})</h4>
    <ul>
      {#each summary.missingArtifacts as g, i (i)}
        <li class="text">{g.message}</li>
      {/each}
    </ul>
  </section>
  <section>
    <h4>Lines not understood ({summary.unparsed.length})</h4>
    <ul>
      {#each summary.unparsed.slice(0, LIMIT) as u, i (i)}
        {@const where = `${u.path.slice(u.path.lastIndexOf('/') + 1)}:${u.line}`}
        <li>
          <button type="button" aria-label={`${where} ${u.reason}`} title={`${u.path}:${u.line} · ${u.text}`} onclick={() => onview?.(u.path, u.line)}
            >{where} {u.reason}</button
          >
        </li>
      {/each}
    </ul>
    {#if summary.unparsed.length > LIMIT}<p class="more">and {summary.unparsed.length - LIMIT} more</p>{/if}
  </section>
</div>

<style>
  .gaps {
    display: grid;
    gap: 0.5rem;
    font-size: 0.8rem;
    max-height: 26rem;
    overflow: auto;
  }
  h4 {
    margin: 0 0 0.2rem;
    font-size: 0.8rem;
  }
  ul {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  button {
    background: none;
    border: none;
    padding: 0.05rem 0;
    color: var(--accent);
    font: inherit;
    font-family: var(--mono);
    font-size: 0.75rem;
    text-align: left;
    cursor: pointer;
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    display: block;
  }
  .with-view {
    display: flex;
    gap: 0.4rem;
    align-items: baseline;
    min-width: 0;
  }
  .text,
  .more {
    color: var(--muted);
    margin: 0;
  }
</style>
