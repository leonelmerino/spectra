<script lang="ts">
  import type { VocabularyEntry, VocabularyView } from '@spectra/core';

  interface Props {
    view: VocabularyView;
    /** Opens a spec item selected in the dashboard */
    onselect: (elementId: string) => void;
    /** Opens a file in the source viewer */
    onview: (path: string) => void;
  }
  let { view, onselect, onview }: Props = $props();

  const LIMIT = 120;
  let query = $state('');
  let picked = $state<VocabularyEntry | null>(null);

  const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;
  const matches = (t: VocabularyEntry) => !query.trim() || t.display.toLowerCase().includes(query.trim().toLowerCase());
  const counts = (t: VocabularyEntry) =>
    [t.items.length ? plural(t.items.length, 'spec item') : '', t.files.length ? plural(t.files.length, 'file') : ''].filter(Boolean).join(', ');

  const LISTS = $derived([
    { name: 'Only in the specification', note: 'Specified concepts the code never names: possible gaps.', terms: view.specOnly.filter(matches), cls: 'spec' },
    { name: 'In both', note: 'Shared language, by how many spec items use it.', terms: view.shared.filter(matches), cls: 'both' },
    {
      name: 'Only in code',
      note: 'Names the specification never uses: unspecified behavior, or just implementation words.',
      terms: view.codeOnly.filter(matches),
      cls: 'code',
    },
  ]);
  const top = $derived(Math.max(1, ...[...view.specOnly, ...view.shared].map((t) => t.items.length), ...view.codeOnly.map((t) => t.files.length)));
  const weight = (t: VocabularyEntry, cls: string) => (cls === 'code' ? t.files.length : t.items.length) / top;
</script>

<div class="vocabulary">
  <div class="top">
    <p class="hint">
      The terms name matching uses (words and HTTP routes), from the specification's stories, requirements and criteria and from every code
      file. The specification side follows the Feature filter. Click a term to see where it is used.
    </p>
    <input type="search" aria-label="Search terms" placeholder="Search terms" value={query} oninput={(e) => (query = e.currentTarget.value)} />
  </div>

  <div class="cols">
    {#each LISTS as list (list.name)}
      <section aria-label={list.name} class={list.cls}>
        <h4>{list.name} ({list.terms.length})</h4>
        <p class="note">{list.note}</p>
        <ul>
          {#each list.terms.slice(0, LIMIT) as t (t.term)}
            <li>
              <button
                type="button"
                class="term"
                class:sel={picked?.term === t.term}
                aria-label={`${t.display} · ${counts(t)}`}
                title={`${t.display} · ${counts(t)}`}
                onclick={() => (picked = picked?.term === t.term ? null : t)}
              >
                <span class="bar" style={`width:${Math.max(4, 100 * weight(t, list.cls))}%`}></span>
                <span class="word">{t.display}</span>
                <span class="n">{list.cls === 'code' ? t.files.length : t.items.length}</span>
              </button>
            </li>
          {/each}
        </ul>
        {#if list.terms.length > LIMIT}<p class="note">and {list.terms.length - LIMIT} more; search to narrow</p>{/if}
      </section>
    {/each}

    {#if picked}
      <section class="panel" aria-label={`Term ${picked.display}`}>
        <h4>{picked.display}</h4>
        <h5>Spec items ({picked.items.length})</h5>
        {#if picked.items.length}
          <ul>
            {#each picked.items as id (id)}
              <li><button type="button" class="link" onclick={() => onselect(id)}>{id}</button></li>
            {/each}
          </ul>
        {:else}
          <p class="note">No spec item of the filtered features uses it.</p>
        {/if}
        <h5>Files ({picked.files.length})</h5>
        {#if picked.files.length}
          <ul>
            {#each picked.files as f (f)}
              <li><button type="button" class="link mono" onclick={() => onview(f.slice('file:'.length))}>{f.slice('file:'.length)}</button></li>
            {/each}
          </ul>
        {:else}
          <p class="note">No code file uses it.</p>
        {/if}
      </section>
    {/if}
  </div>
</div>

<style>
  .vocabulary {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 0.6rem;
    font-size: 0.8rem;
  }
  .top {
    display: flex;
    gap: 1rem;
    align-items: flex-start;
    justify-content: space-between;
  }
  .hint,
  .note {
    color: var(--muted);
    margin: 0;
    font-size: 0.74rem;
  }
  .top input {
    flex: none;
    width: 16rem;
  }
  .cols {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr));
    gap: 1rem;
    align-items: start;
  }
  section {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 0.3rem;
    min-width: 0;
  }
  h4 {
    margin: 0;
    font-size: 0.86rem;
  }
  h5 {
    margin: 0.4rem 0 0;
    font-size: 0.76rem;
    color: var(--muted);
  }
  ul {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 0.12rem;
    max-height: 30rem;
    overflow: auto;
  }
  .term {
    position: relative;
    width: 100%;
    display: flex;
    justify-content: space-between;
    gap: 0.5rem;
    background: none;
    border: 1px solid transparent;
    border-radius: 4px;
    padding: 0.05rem 0.35rem;
    font: inherit;
    font-size: 0.76rem;
    color: var(--fg);
    text-align: left;
    cursor: pointer;
    overflow: hidden;
  }
  .term:hover,
  .term.sel {
    border-color: var(--accent);
  }
  .bar {
    position: absolute;
    inset: 0 auto 0 0;
    z-index: 0;
    opacity: 0.18;
  }
  .spec .bar {
    background: var(--danger);
  }
  .both .bar {
    background: var(--ok);
  }
  .code .bar {
    background: var(--muted);
  }
  .word,
  .n {
    position: relative;
    z-index: 1;
  }
  .word {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    min-width: 0;
  }
  .n {
    flex: none;
    font-family: var(--mono);
    color: var(--muted);
  }
  .panel {
    border-left: 1px solid var(--border);
    padding-left: 0.8rem;
  }
  .link {
    background: none;
    border: none;
    padding: 0;
    font: inherit;
    font-size: 0.76rem;
    color: var(--accent);
    cursor: pointer;
    text-align: left;
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    display: block;
  }
  .mono {
    font-family: var(--mono);
  }
</style>
