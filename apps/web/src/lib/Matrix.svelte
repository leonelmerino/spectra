<script lang="ts">
  import type { MatrixCell, MatrixColumn, MatrixRow, MatrixView } from '@spectra/core';

  interface Props {
    view: MatrixView;
    expanded: string[];
    onexpand: (path: string) => void;
    oncollapse: (path: string) => void;
  }
  let { view, expanded, onexpand, oncollapse }: Props = $props();

  const cellAt = $derived(new Map(view.cells.map((c) => [`${c.rowId}|${c.columnId}`, c])));
  const colLabel = (c: MatrixColumn) => (c.kind === 'folder' ? `${c.path}/` : c.path);
  const shortName = (c: MatrixColumn) => {
    const name = c.path.slice(c.path.lastIndexOf('/') + 1);
    return c.kind === 'folder' ? `${name}/` : name;
  };
  const describe = (r: MatrixRow, c: MatrixColumn, cell: MatrixCell) =>
    `${r.label} × ${colLabel(c)}: ${cell.provenance}` +
    (cell.provenance === 'inferred' && cell.confidence !== undefined ? `, confidence ${cell.confidence.toFixed(2)}` : '');
</script>

<div class="toolbar">
  <div class="legend" aria-hidden="true">
    <span><span class="mark explicit"></span> explicit</span>
    <span><span class="mark inferred" style="--c: 0.8"></span> inferred (opacity = confidence)</span>
  </div>
  {#if expanded.length}
    <div class="chips">
      {#each [...expanded].sort() as path (path)}
        <button type="button" class="chip" aria-label={`Collapse ${path}/`} onclick={() => oncollapse(path)}>{path}/ ✕</button>
      {/each}
    </div>
  {/if}
</div>

<div class="scroll">
  <table aria-label="Traceability matrix">
    <thead>
      <tr>
        <th scope="col" class="corner">Specification</th>
        {#each view.columns as c (c.id)}
          <th scope="col" class="col" class:folder={c.kind === 'folder'} title={c.kind === 'folder' ? `${c.path}/ (${c.childCount} files)` : c.path}>
            {#if c.kind === 'folder'}
              <button type="button" aria-label={`Expand ${c.path}/`} onclick={() => onexpand(c.path)}>
                <span class="name">{shortName(c)}</span><span class="count">{c.childCount}</span>
              </button>
            {:else}
              <span class="name">{shortName(c)}</span>
            {/if}
          </th>
        {/each}
      </tr>
    </thead>
    <tbody>
      {#each view.rows as r (r.id)}
        <tr class={r.kind}>
          <th scope="row" style={`--depth: ${r.depth}`} title={r.title}>
            {#if r.kind === 'group'}
              <span class="group">{r.label}</span>
            {:else}
              <span class="id">{r.label}</span> <span class="title">{r.title}</span>
            {/if}
          </th>
          {#each view.columns as c (c.id)}
            {@const cell = cellAt.get(`${r.id}|${c.id}`)}
            <td>
              {#if cell}
                <span
                  role="img"
                  class={`mark ${cell.provenance}`}
                  style={`--c: ${cell.confidence ?? 1}`}
                  aria-label={describe(r, c, cell)}
                  title={describe(r, c, cell)}
                ></span>
              {/if}
            </td>
          {/each}
        </tr>
      {/each}
    </tbody>
  </table>
</div>

<style>
  .toolbar {
    display: flex;
    flex-wrap: wrap;
    gap: 0.75rem 1.5rem;
    align-items: center;
    font-size: 0.8rem;
    color: var(--muted);
    margin-bottom: 0.5rem;
  }
  .legend {
    display: flex;
    gap: 1rem;
  }
  .legend > span {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 0.35rem;
  }
  .chip {
    padding: 0.15rem 0.55rem;
    font-size: 0.78rem;
    font-family: var(--mono);
    border-radius: 999px;
    background: var(--surface-2);
    border: 1px solid var(--border);
    color: var(--fg);
  }
  .scroll {
    overflow: auto;
    max-height: 70vh;
    border: 1px solid var(--border);
    border-radius: 8px;
    background: var(--surface);
  }
  table {
    border-collapse: separate;
    border-spacing: 0;
    font-size: 0.82rem;
  }
  thead th {
    position: sticky;
    top: 0;
    background: var(--surface);
    z-index: 1;
    border-bottom: 1px solid var(--border);
  }
  .corner {
    left: 0;
    z-index: 2;
    text-align: left;
    vertical-align: bottom;
    padding: 0.4rem 0.6rem;
    color: var(--muted);
    font-weight: 500;
  }
  .col {
    vertical-align: bottom;
    padding: 0.4rem 0.15rem;
    min-width: 1.8rem;
    max-width: 1.8rem;
  }
  .col .name,
  .col button {
    writing-mode: vertical-rl;
    transform: rotate(180deg);
    white-space: nowrap;
    font-family: var(--mono);
    font-weight: 400;
    font-size: 0.78rem;
  }
  .col button {
    background: none;
    border: none;
    color: var(--accent);
    padding: 0;
    display: inline-flex;
    gap: 0.3rem;
    align-items: center;
  }
  .col .count {
    color: var(--muted);
    font-size: 0.7rem;
  }
  tbody th {
    position: sticky;
    left: 0;
    background: var(--surface);
    text-align: left;
    font-weight: 400;
    padding: 0.25rem 0.6rem 0.25rem calc(0.6rem + var(--depth) * 1rem);
    max-width: 24rem;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    border-right: 1px solid var(--border);
  }
  tr.story th,
  tr.group th {
    font-weight: 600;
  }
  tr.story,
  tr.group {
    border-top: 1px solid var(--border);
  }
  tr.story th,
  tr.story td,
  tr.group th,
  tr.group td {
    border-top: 1px solid var(--border);
  }
  .id {
    font-family: var(--mono);
    color: var(--muted);
  }
  tr.story .id {
    color: var(--fg);
  }
  .title {
    color: inherit;
  }
  td {
    text-align: center;
    padding: 0.2rem 0.15rem;
  }
  tbody tr:hover th,
  tbody tr:hover td {
    background: var(--surface-2);
  }
  .mark {
    display: inline-block;
    width: 0.8rem;
    height: 0.8rem;
    border-radius: 3px;
    vertical-align: middle;
  }
  .mark.explicit {
    background: var(--accent);
  }
  .mark.derived {
    background: var(--accent);
    opacity: 0.6;
  }
  .mark.inferred {
    border-radius: 50%;
    border: 2px solid var(--inferred);
    background: color-mix(in srgb, var(--inferred) calc(var(--c) * 70%), transparent);
  }
</style>
