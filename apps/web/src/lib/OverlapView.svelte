<script lang="ts">
  import type { FeatureOverlap } from '@spectra/core';
  import ViewButton from './ViewButton.svelte';

  interface Props {
    view: FeatureOverlap;
    onselectfile: (fileId: string) => void;
    onview?: (path: string) => void;
    onselectfeature: (featureId: string) => void;
  }
  let { view, onselectfile, onselectfeature, onview }: Props = $props();

  let picked = $state<{ a: string; b: string } | null>(null);

  const order = $derived(new Map(view.features.map((f, i) => [f.id, i])));
  const byPair = $derived(new Map(view.cells.map((c) => [`${c.a}|${c.b}`, c.shared])));
  const sharedOf = (x: string, y: string) => {
    const [a, b] = order.get(x)! < order.get(y)! ? [x, y] : [y, x];
    return byPair.get(`${a}|${b}`) ?? [];
  };
  const max = $derived(Math.max(1, ...view.cells.map((c) => c.shared.length)));
  const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;
  const path = (id: string) => id.slice('file:'.length);
  const pickedFiles = $derived(picked ? sharedOf(picked.a, picked.b) : []);

  function pick(x: string, y: string) {
    const [a, b] = order.get(x)! < order.get(y)! ? [x, y] : [y, x];
    picked = { a, b };
  }
</script>

<div class="overlap">
  <div class="matrix-wrap">
    <p class="hint">
      Shared code files between features, in the order they were built. The diagonal is each feature's own file count.
      Select a cell to see the files.
    </p>
    {#if view.features.length < 2}
      <p class="muted">Only one feature: nothing to compare.</p>
    {/if}
    <table aria-label="Feature overlap">
      <thead>
        <tr>
          <th scope="col" class="corner"></th>
          {#each view.features as f (f.id)}
            <th scope="col" class="col" title={f.title}>{f.id}</th>
          {/each}
        </tr>
      </thead>
      <tbody>
        {#each view.features as r (r.id)}
          <tr>
            <th scope="row">
              <button type="button" class="feature" aria-label={`Select feature ${r.id}`} title={r.title} onclick={() => onselectfeature(r.id)}
                >{r.id} {r.title}</button
              >
            </th>
            {#each view.features as c (c.id)}
              <td>
                {#if r.id === c.id}
                  <button type="button" class="cell diag" aria-label={`${r.id}: ${plural(r.files, 'file')}`} onclick={() => onselectfeature(r.id)}>{r.files}</button>
                {:else}
                  {@const n = sharedOf(r.id, c.id).length}
                  {#if n}
                    <button
                      type="button"
                      class="cell"
                      class:sel={picked !== null && ((picked.a === r.id && picked.b === c.id) || (picked.a === c.id && picked.b === r.id))}
                      style={`--w: ${n / max}`}
                      aria-label={`${r.id} × ${c.id}: ${plural(n, 'shared file')}`}
                      title={`${r.id} × ${c.id}: ${plural(n, 'shared file')}`}
                      onclick={() => pick(r.id, c.id)}>{n}</button
                    >
                  {/if}
                {/if}
              </td>
            {/each}
          </tr>
        {/each}
      </tbody>
    </table>
  </div>

  <div class="side">
    {#if picked}
      <section class="list" aria-label={`Shared by ${picked.a} and ${picked.b}`}>
        <h4>Shared by {picked.a} and {picked.b} ({pickedFiles.length})</h4>
        <ul>
          {#each pickedFiles as f (f)}
            <li class="with-view">
              <button type="button" class="file" aria-label={path(f)} onclick={() => onselectfile(f)}>{path(f)}</button>
              {#if onview}<ViewButton path={path(f)} {onview} />{/if}
            </li>
          {/each}
        </ul>
      </section>
    {/if}
    <section class="list" aria-label="Hotspots">
      <h4>Hotspots <span class="muted">files reached by several features</span></h4>
      {#if view.hotspots.length === 0}
        <p class="muted">No file is reached by two or more features.</p>
      {:else}
        <ul>
          {#each view.hotspots as h (h.file)}
            <li class="hot">
              <button type="button" class="file" aria-label={`${path(h.file)} · ${plural(h.features.length, 'feature')}`} onclick={() => onselectfile(h.file)}
                >{path(h.file)}</button
              >
              {#if onview}<ViewButton path={path(h.file)} {onview} />{/if}
              <span class="chips">
                {#each h.features as id (id)}<span class="chip">{id}</span>{/each}
              </span>
            </li>
          {/each}
        </ul>
      {/if}
    </section>
  </div>
</div>

<style>
  .overlap {
    display: grid;
    grid-template-columns: minmax(0, auto) minmax(16rem, 1fr);
    gap: 1rem;
    align-items: start;
  }
  @media (max-width: 1000px) {
    .overlap {
      grid-template-columns: minmax(0, 1fr);
    }
  }
  .matrix-wrap {
    overflow: auto;
    min-width: 0;
  }
  .hint,
  .muted {
    color: var(--muted);
    font-size: 0.8rem;
    margin: 0 0 0.5rem;
  }
  table {
    border-collapse: separate;
    border-spacing: 2px;
    font-size: 0.78rem;
  }
  .col {
    font-family: var(--mono);
    font-weight: 500;
    color: var(--muted);
    padding: 0 0.2rem;
  }
  th[scope='row'] {
    text-align: left;
    white-space: nowrap;
    max-width: 16rem;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .feature {
    background: none;
    border: none;
    padding: 0.1rem 0.3rem 0.1rem 0;
    color: inherit;
    font: inherit;
    cursor: pointer;
    text-align: left;
  }
  .feature:hover {
    color: var(--accent);
  }
  td {
    width: 2.2rem;
    height: 2.2rem;
    padding: 0;
    background: var(--surface-2);
    border-radius: 4px;
  }
  .cell {
    width: 100%;
    height: 100%;
    padding: 0;
    border: 1px solid transparent;
    border-radius: 4px;
    font: inherit;
    font-family: var(--mono);
    font-size: 0.75rem;
    cursor: pointer;
    color: var(--fg);
    background: color-mix(in srgb, var(--inferred) calc(var(--w) * 85% + 10%), transparent);
  }
  .cell.diag {
    background: var(--accent-soft);
    color: var(--accent);
    font-weight: 600;
  }
  .cell.sel,
  .cell:hover {
    border-color: var(--fg);
  }
  .side {
    display: grid;
    gap: 1rem;
    min-width: 0;
  }
  h4 {
    margin: 0 0 0.35rem;
    font-size: 0.85rem;
  }
  ul {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: 0.2rem;
    max-height: 24rem;
    overflow: auto;
  }
  .file {
    background: none;
    border: none;
    padding: 0;
    color: var(--accent);
    font-family: var(--mono);
    font-size: 0.75rem;
    text-align: left;
    cursor: pointer;
    overflow-wrap: anywhere;
  }
  .with-view {
    display: flex;
    gap: 0.4rem;
    align-items: baseline;
    min-width: 0;
  }
  .hot {
    display: flex;
    flex-wrap: wrap;
    gap: 0.2rem 0.5rem;
    align-items: baseline;
  }
  .chips {
    display: inline-flex;
    gap: 0.2rem;
  }
  .chip {
    font-family: var(--mono);
    font-size: 0.68rem;
    padding: 0 0.3rem;
    border-radius: 999px;
    background: var(--surface-2);
    color: var(--muted);
  }
</style>
