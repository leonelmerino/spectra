<script lang="ts">
  import type { LinkClass } from '@spectra/core';

  interface Props {
    selected: ReadonlySet<LinkClass>;
    counts: Record<LinkClass, number>;
    onchange: (next: Set<LinkClass>) => void;
  }
  let { selected, counts, onchange }: Props = $props();

  const KINDS: [LinkClass, string][] = [
    ['explicit', 'Explicit'],
    ['derived', 'Derived'],
    ['inferred', 'Inferred by names'],
    ['ai', 'Inferred by AI'],
  ];

  function toggle(p: LinkClass, on: boolean) {
    const next = new Set(selected);
    if (on) next.add(p);
    else next.delete(p);
    onchange(next);
  }
</script>

<fieldset>
  <legend>Show links</legend>
  {#each KINDS.filter(([p]) => p !== 'ai' || counts.ai > 0) as [p, name] (p)}
    <label class:off={counts[p] === 0}>
      <input
        type="checkbox"
        checked={selected.has(p)}
        disabled={counts[p] === 0}
        onchange={(e) => toggle(p, e.currentTarget.checked)}
      />
      {name} ({counts[p]})
    </label>
  {/each}
</fieldset>

<style>
  fieldset {
    border: none;
    padding: 0;
    margin: 0;
    display: flex;
    flex-wrap: wrap;
    gap: 1rem;
    align-items: center;
    font-size: 0.85rem;
  }
  legend {
    float: left;
    margin-right: 0.25rem;
    font-weight: 600;
  }
  label {
    display: inline-flex;
    gap: 0.3rem;
    align-items: center;
  }
  .off {
    color: var(--muted);
  }
</style>
