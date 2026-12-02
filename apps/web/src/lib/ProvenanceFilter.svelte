<script lang="ts">
  import type { Provenance } from '@spectra/core';

  interface Props {
    selected: ReadonlySet<Provenance>;
    counts: Record<Provenance, number>;
    onchange: (next: Set<Provenance>) => void;
  }
  let { selected, counts, onchange }: Props = $props();

  const KINDS: [Provenance, string][] = [
    ['explicit', 'Explicit'],
    ['derived', 'Derived'],
    ['inferred', 'Inferred'],
  ];

  function toggle(p: Provenance, on: boolean) {
    const next = new Set(selected);
    if (on) next.add(p);
    else next.delete(p);
    onchange(next);
  }
</script>

<fieldset>
  <legend>Show links</legend>
  {#each KINDS as [p, name] (p)}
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
