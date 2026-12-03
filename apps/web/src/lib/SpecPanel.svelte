<script lang="ts">
  import type { Related, Selection, SpecItem } from '@spectra/core';

  interface Props {
    items: SpecItem[];
    related: Related | null;
    selected: string | null;
    /** Show every story's requirements (used when one feature is filtered) */
    expandAll?: boolean;
    onselect: (sel: Selection) => void;
    /** Open features, shared with the Tasks column (014); the panel keeps its own when absent */
    open?: ReadonlySet<string>;
    ontoggle?: (featureId: string) => void;
    /** Elements amended by later features, by target id (feature 017) */
    amended?: Map<string, { featureId: string; op: string }[]>;
  }
  let { items, related, selected, expandAll = false, onselect, open, ontoggle, amended }: Props = $props();
  /** "modified by 015, 016": how later features amend an element, by operation */
  const amendedText = (id: string) => {
    const list = amended?.get(id) ?? [];
    const byOp = new Map<string, string[]>();
    for (const a of list) byOp.set(a.op, [...(byOp.get(a.op) ?? []), a.featureId]);
    const verb: Record<string, string> = { modifies: 'modified', removes: 'removed', withdraws: 'withdrawn' };
    return [...byOp].map(([op, fs]) => `${verb[op] ?? op} by ${fs.join(', ')}`).join('; ');
  };

  /** Stories toggled away from the default (closed by default, open with expandAll). */
  let toggled = $state<Set<string>>(new Set());
  const isOpen = (id: string) => expandAll !== toggled.has(id);
  let closed = $state<Set<string>>(new Set());
  const featureOpen = (id: string) => (open ? open.has(id) : !closed.has(id));
  const toggleFeature = (id: string) => (ontoggle ? ontoggle(id) : (closed = toggle(closed, id)));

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
  const coverageText = (i: SpecItem) => {
    if (i.gap) return 'no code';
    const parts = [`${i.coverage.explicit} explicit`, ...(i.coverage.derived ? [`${i.coverage.derived} derived`] : []), `${i.coverage.inferred} inferred`];
    return `${total(i)} file${total(i) === 1 ? '' : 's'}: ${parts.join(', ')}`;
  };
  const reqCount = (s: SpecItem) => `${s.children.length} requirement${s.children.length === 1 ? '' : 's'}`;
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
      data-node-id={i.id}
      onclick={() => onselect({ kind: 'element', id: i.id })}
    >
      <span class="id">{i.label}</span>
      <span class="title">{i.title}</span>
      {#if amended?.has(i.id)}<span class="amended">{amendedText(i.id)}</span>{/if}
      <span class="cov">{coverageText(i)}</span>
      {@render bar(i, max)}
    </button>
  </li>
{/snippet}

<p class="legend">
  bar length = files reached, relative to the largest story in the feature ·
  <span class="sw explicit"></span> explicit <span class="sw inferred"></span> inferred
</p>

<ul class="tree">
  {#each items as f (f.id)}
    <li class="feature">
      <button
        type="button"
        class="row feat"
        class:hl={isHl(f)}
        class:dim={isDim(f)}
        aria-expanded={featureOpen(f.id)}
        aria-label={`${f.id} ${f.title}`}
        data-node-id={f.id}
        onclick={() => toggleFeature(f.id)}
      >
        <span class="caret" aria-hidden="true">{featureOpen(f.id) ? '▾' : '▸'}</span>
        <span class="id">{f.label}</span>
        <span class="title">{f.title}</span>
        {#if amended?.has(`feature:${f.id}`)}<span class="amended">{amendedText(`feature:${f.id}`)}</span>{/if}
        <span class="cov">{coverageText(f)}</span>
      </button>
      {#if featureOpen(f.id)}
        {@const max = maxOf(f.children)}
        <ul>
          {#each f.children as s (s.id)}
            <li>
              <div class="story-line">
                {#if s.children.length}
                  <button
                    type="button"
                    class="toggle"
                    aria-label={`${isOpen(s.id) ? 'Hide' : 'Show'} requirements of ${s.id}`}
                    aria-expanded={isOpen(s.id)}
                    onclick={() => (toggled = toggle(toggled, s.id))}>{isOpen(s.id) ? '▾' : '▸'} <span class="n">{reqCount(s)}</span></button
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
                    data-node-id={s.id}
                    onclick={() => onselect({ kind: 'element', id: s.id })}
                  >
                    <span class="id">{s.label}</span>
                    <span class="title">{s.title}</span>
                    {#if amended?.has(s.id)}<span class="amended">{amendedText(s.id)}</span>{/if}
                    <span class="cov">{coverageText(s)}</span>
                    {@render bar(s, max)}
                  </button>
                {/if}
              </div>
              {#if isOpen(s.id) && s.children.length}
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
  .amended {
    flex: none;
    font-size: 0.64rem;
    color: var(--warn, #b54708);
    border: 1px solid currentColor;
    border-radius: 4px;
    padding: 0 0.25rem;
    white-space: nowrap;
  }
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
    flex-direction: column;
  }
  .story-line > .toggle {
    order: 2;
    align-self: flex-start;
    margin-left: 1.4rem;
  }
  .toggle {
    flex: none;
    padding: 0;
    border: none;
    background: none;
    color: var(--muted);
    cursor: pointer;
    font-size: 0.75rem;
  }
  .n {
    font-size: 0.72rem;
  }
  .legend {
    margin: 0 0 0.4rem;
    font-size: 0.72rem;
    color: var(--muted);
  }
  .sw {
    display: inline-block;
    width: 0.6rem;
    height: 0.6rem;
    border-radius: 2px;
    vertical-align: middle;
  }
  .sw.explicit {
    background: var(--accent);
  }
  .sw.inferred {
    background: var(--inferred);
  }
  .row {
    flex: 1;
    min-width: 0;
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    grid-template-rows: auto auto auto;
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
    position: relative;
    z-index: 1;
    background: var(--surface);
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
    grid-column: 2;
    color: var(--muted);
    font-size: 0.72rem;
    white-space: nowrap;
  }
  .feat .cov {
    grid-column: auto;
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
