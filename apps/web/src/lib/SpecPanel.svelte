<script lang="ts">
  import type { Related, Selection, SpecItem } from '@spectra/core';

  interface Props {
    items: SpecItem[];
    related: Related | null;
    selected: string | null;
    onselect: (sel: Selection) => void;
  }
  let { items, related, selected, onselect }: Props = $props();

  let open = $state<Set<string>>(new Set());
  let closed = $state<Set<string>>(new Set());

  const total = (i: SpecItem) => i.coverage.explicit + i.coverage.derived + i.coverage.inferred;
  const isHl = (i: SpecItem) =>
    related !== null && (related.elements.has(i.id) || (i.kind === 'feature' && related.features.has(i.id)));
  const isDim = (i: SpecItem) => related !== null && !isHl(i);
  const toggle = (set: Set<string>, id: string) => {
    const next = new Set(set);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    return next;
  };
  const coverageText = (i: SpecItem) => (i.gap ? 'no code' : `${total(i)} file${total(i) === 1 ? '' : 's'}`);
  const maxOf = (list: SpecItem[]) => Math.max(1, ...list.map(total));
</script>

{#snippet bar(i: SpecItem, max: number)}
  <span class="bar" aria-hidden="true">
    <i class="explicit" style={`width:${(i.coverage.explicit / max) * 100}%`}></i>
    <i class="derived" style={`width:${(i.coverage.derived / max) * 100}%`}></i>
    <i class="inferred" style={`width:${(i.coverage.inferred / max) * 100}%`}></i>
  </span>
{/snippet}

{#snippet leaf(i: SpecItem, max: number)}
  <li>
    <button
      type="button"
      class="row leaf"
      class:hl={isHl(i)}
      class:dim={isDim(i)}
      class:gap={i.gap}
      aria-pressed={selected === i.id}
      aria-label={`${i.id} ${i.title}`}
      onclick={() => onselect({ kind: 'element', id: i.id })}
    >
      <span class="id">{i.label}</span>
      <span class="title">{i.title}</span>
      <span class="cov">{coverageText(i)}</span>
      {@render bar(i, max)}
    </button>
  </li>
{/snippet}

<ul class="tree">
  {#each items as f (f.id)}
    <li class="feature">
      <button
        type="button"
        class="row feat"
        class:hl={isHl(f)}
        class:dim={isDim(f)}
        aria-expanded={!closed.has(f.id)}
        aria-label={`${f.id} ${f.title}`}
        onclick={() => (closed = toggle(closed, f.id))}
      >
        <span class="caret" aria-hidden="true">{closed.has(f.id) ? '▸' : '▾'}</span>
        <span class="id">{f.label}</span>
        <span class="title">{f.title}</span>
        <span class="cov">{coverageText(f)}</span>
      </button>
      {#if !closed.has(f.id)}
        {@const max = maxOf(f.children)}
        <ul>
          {#each f.children as s (s.id)}
            <li>
              <div class="story-line">
                {#if s.children.length}
                  <button
                    type="button"
                    class="toggle"
                    aria-label={`${open.has(s.id) ? 'Hide' : 'Show'} requirements of ${s.id}`}
                    aria-expanded={open.has(s.id)}
                    onclick={() => (open = toggle(open, s.id))}>{open.has(s.id) ? '▾' : '▸'}</button
                  >
                {:else}
                  <span class="toggle" aria-hidden="true"></span>
                {/if}
                {#if s.kind === 'group'}
                  <span class="row group">{s.label} <span class="cov">{s.children.length}</span></span>
                {:else}
                  <button
                    type="button"
                    class="row story"
                    class:hl={isHl(s)}
                    class:dim={isDim(s)}
                    class:gap={s.gap}
                    aria-pressed={selected === s.id}
                    aria-label={`${s.id} ${s.title}`}
                    onclick={() => onselect({ kind: 'element', id: s.id })}
                  >
                    <span class="id">{s.label}</span>
                    <span class="title">{s.title}</span>
                    <span class="cov">{coverageText(s)}</span>
                    {@render bar(s, max)}
                  </button>
                {/if}
              </div>
              {#if open.has(s.id) && s.children.length}
                {@const rmax = maxOf(s.children)}
                <ul class="reqs">
                  {#each s.children as r (r.id)}
                    {@render leaf(r, rmax)}
                  {/each}
                </ul>
              {/if}
            </li>
          {/each}
        </ul>
      {/if}
    </li>
  {/each}
</ul>

<style>
  ul {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .tree {
    font-size: 0.82rem;
  }
  .feature + .feature {
    margin-top: 0.35rem;
  }
  .reqs {
    margin-left: 1.4rem;
  }
  .story-line {
    display: flex;
    align-items: stretch;
  }
  .toggle {
    flex: 0 0 1.2rem;
    padding: 0;
    border: none;
    background: none;
    color: var(--muted);
    cursor: pointer;
    font-size: 0.75rem;
  }
  .row {
    flex: 1;
    min-width: 0;
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    grid-template-rows: auto auto;
    column-gap: 0.45rem;
    align-items: baseline;
    width: 100%;
    text-align: left;
    padding: 0.3rem 0.45rem;
    border: 1px solid transparent;
    border-radius: 6px;
    background: none;
    color: inherit;
    font: inherit;
    cursor: pointer;
  }
  .row:hover {
    background: var(--surface-2);
  }
  .feat {
    grid-template-columns: auto auto minmax(0, 1fr) auto;
    font-weight: 600;
  }
  .group {
    display: block;
    cursor: default;
    color: var(--muted);
    font-style: italic;
  }
  .id {
    font-family: var(--mono);
    color: var(--muted);
    font-size: 0.78rem;
  }
  .title {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .cov {
    color: var(--muted);
    font-size: 0.75rem;
    white-space: nowrap;
  }
  .gap .cov {
    color: var(--warn);
  }
  .bar {
    grid-column: 2 / -1;
    display: flex;
    height: 4px;
    margin-top: 0.2rem;
    border-radius: 2px;
    background: var(--surface-2);
    overflow: hidden;
  }
  .bar i.explicit {
    background: var(--accent);
  }
  .bar i.derived {
    background: var(--accent);
    opacity: 0.6;
  }
  .bar i.inferred {
    background: var(--inferred);
  }
  .hl {
    background: var(--accent-soft);
  }
  .dim {
    opacity: 0.45;
  }
  [aria-pressed='true'] {
    border-color: var(--accent);
  }
</style>
