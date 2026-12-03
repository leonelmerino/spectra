<script lang="ts">
  import type { ConstitutionView, Related, Selection } from '@spectra/core';

  interface Props {
    view: ConstitutionView;
    related: Related | null;
    selected: string | null;
    onselect: (sel: Selection) => void;
    /** ADRs of a backlog project (feature 016) */
    backlog?: boolean;
  }
  let { view, related, selected, onselect, backlog = false }: Props = $props();
  const unit = $derived(backlog ? 'epic' : 'feature');

  const max = $derived(Math.max(1, ...view.principles.map((p) => p.weight)));
  const isHl = (id: string) => related !== null && (related.principles?.has(id) ?? false);
  const withoutCheck = $derived(view.features.filter((f) => !f.hasCheck).length);
</script>

{#if view.principles.length === 0}
  {#if backlog}
    <p class="muted">No ADRs found in a folder named <code>adr</code> (R6).</p>
  {:else}
    <p class="muted">No principles found in <code>.specify/memory/constitution.md</code> (R6).</p>
  {/if}
{:else}
  <ul class="principles">
    {#each view.principles as p (p.id)}
      {@const name = `${p.label} · cited by ${p.weight} ${unit}${p.weight === 1 ? '' : 's'}`}
      <li>
        <button
          type="button"
          class="principle"
          class:gap={p.gap}
          class:hl={isHl(p.id)}
          class:dim={related !== null && !isHl(p.id)}
          aria-pressed={selected === p.id}
          aria-label={name}
          title={name}
          data-node-id={p.id}
          onclick={() => onselect({ kind: 'principle', id: p.id })}
        >
          <span class="label">{p.label}</span>
          <span class="weight" aria-hidden="true"><i style={`width:${(p.weight / max) * 100}%`}></i></span>
          <span class="n">{p.weight}</span>
        </button>
      </li>
    {/each}
  </ul>
  <p class="legend">
    {#if backlog}
      <span class="sw pass"></span> accepted (faint) <span class="sw deferred"></span> proposed <span class="sw deviation"></span> superseded · exceptions stand out
    {:else}
      <span class="sw pass"></span> pass (faint) <span class="sw note"></span> with note <span class="sw deferred"></span> deferred or simplified
      <span class="sw deviation"></span> deviation · exceptions stand out
    {/if}
  </p>
  {#if withoutCheck && !backlog}
    <p class="muted">{withoutCheck} feature{withoutCheck === 1 ? '' : 's'} without a Constitution Check</p>
  {/if}
  {#if view.stale.length}
    <h4>Stale references ({view.stale.length})</h4>
    <ul class="stale">
      {#each view.stale as s, i (i)}
        {@const name = `${s.featureId} · ${s.text}`}
        <li>
          <button type="button" aria-label={name} title={`${s.loc.path}:${s.loc.line}`} onclick={() => onselect({ kind: 'feature', id: s.featureId })}>{name}</button>
        </li>
      {/each}
    </ul>
  {/if}
{/if}

<style>
  ul {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .principles {
    display: grid;
    gap: 0.35rem;
  }
  .principle {
    width: 100%;
    display: grid;
    grid-template-columns: 1fr auto;
    gap: 0.15rem 0.4rem;
    text-align: left;
    padding: 0.35rem 0.45rem;
    border-radius: 6px;
    border: 1px solid var(--border);
    background: var(--surface);
    color: inherit;
    font: inherit;
    font-size: 0.78rem;
    cursor: pointer;
    position: relative;
    z-index: 1;
  }
  .label {
    font-weight: 600;
  }
  .weight {
    grid-column: 1;
    height: 4px;
    background: var(--surface-2);
    border-radius: 2px;
    overflow: hidden;
  }
  .weight i {
    display: block;
    height: 100%;
    background: var(--ok);
  }
  .n {
    grid-row: 1 / span 2;
    grid-column: 2;
    align-self: center;
    font-family: var(--mono);
    color: var(--muted);
  }
  .gap {
    border-style: dashed;
    color: var(--warn);
  }
  .hl {
    border-color: var(--accent);
    background: var(--accent-soft);
  }
  .dim {
    opacity: 0.4;
  }
  [aria-pressed='true'] {
    outline: 2px solid var(--fg);
  }
  .legend,
  .muted {
    font-size: 0.7rem;
    color: var(--muted);
    margin: 0.5rem 0 0;
  }
  .sw {
    display: inline-block;
    width: 0.9rem;
    height: 0;
    border-top: 2px solid var(--ok);
    vertical-align: middle;
  }
  .sw.note {
    border-top-style: dashed;
  }
  .sw.deferred {
    border-top: 2px dotted var(--warn);
  }
  .sw.deviation {
    border-top-color: var(--danger);
  }
  h4 {
    margin: 0.7rem 0 0.2rem;
    font-size: 0.75rem;
  }
  .stale button {
    background: none;
    border: none;
    padding: 0.05rem 0;
    color: var(--warn);
    font: inherit;
    font-size: 0.72rem;
    text-align: left;
    cursor: pointer;
  }
</style>
