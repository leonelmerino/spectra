<script lang="ts">
  import type { Related, Selection, TaskFeature } from '@spectra/core';

  interface Props {
    tree: TaskFeature[];
    related: Related | null;
    selected: string | null;
    onselect: (sel: Selection) => void;
  }
  let { tree, related, selected, onselect }: Props = $props();
</script>

<div class="list">
  {#each tree as f (f.featureId)}
    <section class="feature" aria-label={`Tasks of feature ${f.featureId}`}>
      <p class="fh"><span class="id">{f.featureId}</span> {f.title}</p>
      {#each f.groups as g (g.storyId ?? 'shared')}
        <p class="gh">{g.label} {g.title}</p>
        <ul>
          {#each g.tasks as t (t.id)}
            {@const name = `${t.id} ${t.title} (${t.done ? 'done' : 'open'})`}
            <li>
              <button
                type="button"
                class="task"
                class:done={t.done}
                class:hl={related !== null && related.tasks.has(t.id)}
                class:dim={related !== null && !related.tasks.has(t.id)}
                class:sel={selected === t.id}
                aria-label={name}
                title={name}
                data-node-id={t.id}
                onclick={() => onselect({ kind: 'task', id: t.id })}
              >
                <span class="mark" aria-hidden="true">{t.done ? '✓' : '○'}</span>
                <span class="tid">{t.label}</span>
                <span class="text">{t.title}</span>
              </button>
              {#if selected === t.id}
                <section class="card" aria-label={`Task ${t.id}`}>
                  <p><b>{t.label}</b> · {t.done ? 'done' : 'open'} · {t.phase}</p>
                  <p>Story: {g.storyId ? `${g.label} ${g.title}` : 'none (shared task)'}</p>
                  <p class="full">{t.title}</p>
                  {#if t.files.length || t.missing.length}
                    <p>Names {t.files.length + t.missing.length} file{t.files.length + t.missing.length === 1 ? '' : 's'}:</p>
                    <ul class="files">
                      {#each t.files as file (file)}
                        <li><code>{file.slice(5)}</code></li>
                      {/each}
                      {#each t.missing as m (m)}
                        <li class="missing">{m} — missing</li>
                      {/each}
                    </ul>
                  {:else}
                    <p class="muted">Names no code file.</p>
                  {/if}
                </section>
              {/if}
            </li>
          {/each}
        </ul>
      {/each}
    </section>
  {/each}
</div>

<style>
  .list {
    display: grid;
    gap: 0.6rem;
    font-size: 0.76rem;
  }
  ul {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .fh {
    margin: 0;
    font-weight: 600;
    font-size: 0.78rem;
  }
  .gh {
    margin: 0.35rem 0 0.1rem;
    color: var(--muted);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .id {
    font-family: var(--mono);
    color: var(--muted);
  }
  .task {
    position: relative;
    z-index: 1;
    width: 100%;
    display: grid;
    grid-template-columns: 1rem auto minmax(0, 1fr);
    gap: 0.35rem;
    align-items: baseline;
    text-align: left;
    padding: 0.12rem 0.3rem;
    border: 1px solid transparent;
    border-radius: 4px;
    background: var(--surface);
    color: inherit;
    font: inherit;
    cursor: pointer;
  }
  .task:hover {
    background: var(--surface-2);
  }
  .mark {
    color: var(--muted);
  }
  .done .mark {
    color: var(--ok);
  }
  .tid {
    font-family: var(--mono);
    color: var(--muted);
  }
  .text {
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .hl {
    background: var(--accent-soft);
  }
  .dim {
    opacity: 0.35;
  }
  .sel {
    border-color: var(--accent);
  }
  .card {
    position: relative;
    z-index: 1;
    margin: 0.2rem 0 0.4rem 1.2rem;
    padding: 0.4rem 0.55rem;
    border: 1px solid var(--accent);
    border-radius: 6px;
    background: var(--surface);
    box-shadow: 0 2px 8px rgb(0 0 0 / 0.08);
  }
  .card p {
    margin: 0 0 0.25rem;
  }
  .full {
    color: var(--muted);
    overflow-wrap: anywhere;
  }
  .files code {
    font-family: var(--mono);
    font-size: 0.72rem;
  }
  .missing {
    color: var(--warn);
    font-family: var(--mono);
    font-size: 0.72rem;
  }
  .muted {
    color: var(--muted);
  }
</style>
