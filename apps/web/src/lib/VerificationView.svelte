<script lang="ts">
  import type { Reach, VerificationRow, VerificationState, VerificationView } from '@spectra/core';
  import ViewButton from './ViewButton.svelte';

  interface Props {
    view: VerificationView;
    /** Opens a file in the source viewer */
    onview: (path: string) => void;
    /** Opens a spec item selected in the dashboard */
    onselect: (elementId: string) => void;
  }
  let { view, onview, onselect }: Props = $props();

  let only = $state<VerificationState | null>(null);

  const STATES: { state: VerificationState; key: keyof VerificationView['totals']; name: string; text: string }[] = [
    { state: 'verified', key: 'verified', name: 'Verified', text: 'verified' },
    { state: 'code-only', key: 'codeOnly', name: 'Code only', text: 'code only' },
    { state: 'tests-only', key: 'testsOnly', name: 'Tests only', text: 'tests only' },
    { state: 'none', key: 'none', name: 'Nothing', text: 'nothing' },
  ];
  const TEXT = Object.fromEntries(STATES.map((s) => [s.state, s.text])) as Record<VerificationState, string>;
  const total = $derived(STATES.reduce((n, s) => n + view.totals[s.key], 0));

  const path = (id: string) => id.slice('file:'.length);
  const base = (id: string) => id.slice(id.lastIndexOf('/') + 1);
  const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;
  const reachText = (r: Reach) => `${path(r.file)} · ${r.provenance}${r.confidence !== undefined ? ` ${r.confidence.toFixed(2)}` : ''}`;
  const shows = (r: VerificationRow) => only === null || r.state === only;
</script>

{#snippet item(r: VerificationRow, story: boolean)}
  <tr class:story class={r.state}>
    <th scope="row">
      <button type="button" class="id" aria-label={`Select ${r.id}`} onclick={() => onselect(r.id)}>{r.label}</button>
      <span class="text" title={r.text}>{r.text}</span>
    </th>
    <td><span class={`state ${r.state}`}>{TEXT[r.state]}</span></td>
    <td class="code">
      {#if r.code.length}<span title={r.code.map((c) => path(c.file)).join('\n')}>{plural(r.code.length, 'file')}</span>{:else}<span class="muted">—</span>{/if}
    </td>
    <td class="tests">
      {#each r.tests as t (t.file)}
        <button type="button" class={`chip ${t.provenance}`} aria-label={`View test ${path(t.file)}`} title={reachText(t)} onclick={() => onview(path(t.file))}
          >{base(t.file)}</button
        >
      {:else}
        <span class="muted">—</span>
      {/each}
    </td>
  </tr>
{/snippet}

<div class="verification">
  <p class="hint">
    A requirement or criterion is <strong>verified</strong> when it reaches code and a test file; <strong>code only</strong> when it
    reaches code but no test. Tests are recognized by path (<code>tests/</code>, <code>*_test.go</code>, <code>*.test.ts</code>,
    <code>*.Tests</code>…). States follow the <em>Show links</em> and Feature filters.
  </p>

  {#if view.testFiles === 0}
    <p class="muted">No test files found in this repository: every item with code is "code only".</p>
  {:else}
    <p class="muted">{plural(view.testFiles, 'test file')} in the repository</p>
  {/if}

  <div class="summary">
    <div class="stack" aria-hidden="true">
      {#each STATES as s (s.state)}
        {#if view.totals[s.key]}<span class={`seg ${s.state}`} style={`width:${(100 * view.totals[s.key]) / (total || 1)}%`}></span>{/if}
      {/each}
    </div>
    <div class="legend" role="group" aria-label="Show only">
      {#each STATES as s (s.state)}
        <button
          type="button"
          class={`filter ${s.state}`}
          aria-pressed={only === s.state}
          onclick={() => (only = only === s.state ? null : s.state)}>{s.name} ({view.totals[s.key]})</button
        >
      {/each}
    </div>
  </div>

  {#each view.features as f (f.id)}
    {@const groups = f.groups.filter((g) => g.items.some(shows) || (g.story && shows(g.story)))}
    {#if groups.length}
      <section class="feature" aria-label={`Feature ${f.id} ${f.title}`}>
        <h4><span class="fid">{f.id}</span> {f.title}</h4>
        <table aria-label={`Verification of ${f.id} ${f.title}`}>
          <thead>
            <tr><th scope="col">Spec item</th><th scope="col">State</th><th scope="col">Code</th><th scope="col">Tests</th></tr>
          </thead>
          <tbody>
            {#each groups as g, gi (g.story?.id ?? `unassigned-${gi}`)}
              {#if g.story}
                {@render item(g.story, true)}
              {:else}
                <tr class="group"><th scope="rowgroup" colspan="4">Unassigned</th></tr>
              {/if}
              {#each g.items.filter(shows) as r (r.id)}
                {@render item(r, false)}
              {/each}
            {/each}
          </tbody>
        </table>
      </section>
    {/if}
  {/each}

  {#if view.orphanTests.length}
    <section class="orphans" aria-label="Tests no specification reaches">
      <h4>Tests no specification reaches ({view.orphanTests.length})</h4>
      <ul>
        {#each view.orphanTests as t (t)}
          <li><code>{path(t)}</code> <ViewButton path={path(t)} {onview} /></li>
        {/each}
      </ul>
    </section>
  {/if}
</div>

<style>
  .verification {
    display: grid;
    gap: 0.6rem;
    font-size: 0.8rem;
  }
  .hint,
  .muted {
    color: var(--muted);
    margin: 0;
    font-size: 0.78rem;
  }
  .hint code {
    font-size: 0.74rem;
  }
  .summary {
    display: grid;
    gap: 0.35rem;
  }
  .stack {
    display: flex;
    height: 0.7rem;
    border-radius: 999px;
    overflow: hidden;
    background: var(--surface-2);
  }
  .legend {
    display: flex;
    flex-wrap: wrap;
    gap: 0.35rem;
  }
  .filter {
    border: 1px solid var(--border);
    background: var(--surface);
    border-radius: 999px;
    padding: 0.1rem 0.6rem;
    font: inherit;
    font-size: 0.76rem;
    cursor: pointer;
    color: var(--fg);
  }
  .filter::before {
    content: '';
    display: inline-block;
    width: 0.6rem;
    height: 0.6rem;
    border-radius: 2px;
    margin-right: 0.35rem;
    vertical-align: -0.05rem;
  }
  .filter[aria-pressed='true'] {
    border-color: var(--accent);
    background: var(--accent-soft);
  }
  .seg.verified,
  .filter.verified::before {
    background: var(--ok);
  }
  .seg.code-only,
  .filter.code-only::before {
    background: var(--warn);
  }
  .seg.tests-only,
  .filter.tests-only::before {
    background: var(--accent);
  }
  .seg.none,
  .filter.none::before {
    background: var(--border);
  }
  h4 {
    margin: 0.3rem 0 0.3rem;
    font-size: 0.88rem;
  }
  .fid {
    font-family: var(--mono);
    color: var(--muted);
  }
  table {
    width: 100%;
    border-collapse: collapse;
    table-layout: fixed;
  }
  thead th {
    text-align: left;
    font-weight: 600;
    color: var(--muted);
    font-size: 0.72rem;
    border-bottom: 1px solid var(--border);
    padding: 0.2rem 0.4rem;
  }
  thead th:first-child {
    width: 48%;
  }
  thead th:nth-child(2) {
    width: 7rem;
  }
  thead th:nth-child(3) {
    width: 5rem;
  }
  tbody th,
  td {
    text-align: left;
    font-weight: normal;
    padding: 0.2rem 0.4rem;
    border-bottom: 1px solid var(--surface-2);
    vertical-align: top;
  }
  tbody th {
    display: flex;
    gap: 0.45rem;
    min-width: 0;
    padding-left: 1.2rem;
  }
  tr.story th {
    padding-left: 0.4rem;
    font-weight: 600;
  }
  tr.group th {
    padding-left: 0.4rem;
    color: var(--muted);
    font-style: italic;
  }
  .id {
    flex: none;
    background: none;
    border: none;
    padding: 0;
    font: inherit;
    font-family: var(--mono);
    font-size: 0.76rem;
    color: var(--accent);
    cursor: pointer;
  }
  .text {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    min-width: 0;
  }
  .state {
    font-size: 0.72rem;
    padding: 0 0.45rem;
    border-radius: 999px;
    background: var(--surface-2);
    white-space: nowrap;
  }
  .state.verified {
    color: var(--ok);
  }
  .state.code-only {
    color: var(--warn);
    background: var(--inferred-soft);
  }
  .state.tests-only {
    color: var(--accent);
    background: var(--accent-soft);
  }
  .state.none {
    color: var(--muted);
  }
  .tests {
    display: flex;
    flex-wrap: wrap;
    gap: 0.25rem;
  }
  .chip {
    border: 1px solid var(--border);
    background: var(--surface);
    border-radius: 4px;
    padding: 0 0.35rem;
    font-family: var(--mono);
    font-size: 0.7rem;
    cursor: pointer;
    color: var(--fg);
  }
  .chip.explicit {
    border-color: var(--accent);
  }
  .chip.inferred {
    border-color: var(--inferred);
    border-style: dashed;
  }
  .orphans ul {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: 0.15rem;
  }
  .orphans li {
    display: flex;
    gap: 0.4rem;
    align-items: baseline;
  }
  .orphans code {
    font-size: 0.74rem;
  }
</style>
