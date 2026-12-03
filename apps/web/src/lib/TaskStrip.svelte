<script lang="ts">
  import type { Related, Selection, TaskFeature, TaskStoryGroup } from '@spectra/core';
  import { allOpen, featureTasksNode, groupKey, groupNode, type OpenState } from './axes.ts';

  interface Props {
    tree: TaskFeature[];
    related: Related | null;
    selected: string | null;
    onselect: (sel: Selection) => void;
    /** Open features and story groups (014); everything open when absent */
    open?: OpenState;
    ontogglefeature?: (featureId: string) => void;
    ontogglegroup?: (key: string) => void;
  }
  let { tree, related, selected, onselect, open, ontogglefeature, ontogglegroup }: Props = $props();

  const state = $derived(open ?? allOpen(tree));
  const tasksOf = (f: TaskFeature) => f.groups.flatMap((g) => g.tasks);
  const counts = (list: { done: boolean }[]) =>
    list.length ? `${list.length} task${list.length === 1 ? '' : 's'} · ${list.filter((t) => t.done).length} done` : 'no tasks';
  const holdsRelated = (list: { id: string }[]) => related !== null && list.some((t) => related!.tasks.has(t.id));
  const groupLabel = (g: TaskStoryGroup) => `${g.label} ${g.title} · ${counts(g.tasks)}`;
</script>

<div class="list">
  {#each tree as f (f.featureId)}
    {@const all = tasksOf(f)}
    {@const isOpen = state.features.has(f.featureId)}
    <section class="feature" aria-label={`Tasks of feature ${f.featureId}`}>
      <button
        type="button"
        class="fh"
        class:collapsed={!isOpen}
        class:hl={!isOpen && holdsRelated(all)}
        class:dim={!isOpen && related !== null && !holdsRelated(all)}
        aria-expanded={isOpen}
        aria-label={`${f.featureId} ${f.title} · ${counts(all)}`}
        data-node-id={isOpen ? undefined : featureTasksNode(f.featureId)}
        onclick={() => ontogglefeature?.(f.featureId)}
      >
        <span class="caret" aria-hidden="true">{isOpen ? '▾' : '▸'}</span>
        <span class="id">{f.featureId}</span>
        <span class="ftitle">{f.title}</span>
        <span class="count">{counts(all)}</span>
      </button>
      {#if isOpen}
        {#each f.groups.filter((x) => x.tasks.length) as g (g.storyId ?? 'shared')}
          {@const gOpen = state.groups.has(groupKey(f.featureId, g.storyId))}
          <button
            type="button"
            class="gh"
            class:hl={!gOpen && holdsRelated(g.tasks)}
            class:dim={!gOpen && related !== null && !holdsRelated(g.tasks)}
            aria-expanded={gOpen}
            aria-label={groupLabel(g)}
            data-node-id={gOpen ? undefined : groupNode(f.featureId, g.storyId)}
            onclick={() => ontogglegroup?.(groupKey(f.featureId, g.storyId))}
          >
            <span class="caret" aria-hidden="true">{gOpen ? '▾' : '▸'}</span>
            <span class="gname">{g.label} {g.title}</span>
            <span class="count">{counts(g.tasks)}</span>
          </button>
          {#if gOpen}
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
          {/if}
        {/each}
      {/if}
    </section>
  {/each}
</div>

<style>
  .list {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 0.6rem;
    font-size: 0.76rem;
  }
  ul {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .feature {
    min-width: 0;
  }
  .fh,
  .gh {
    overflow: hidden;
    display: flex;
    gap: 0.35rem;
    align-items: baseline;
    width: 100%;
    background: none;
    border: 1px solid transparent;
    border-radius: 4px;
    padding: 0.1rem 0.25rem;
    font: inherit;
    color: inherit;
    text-align: left;
    cursor: pointer;
    min-width: 0;
  }
  .fh {
    font-weight: 600;
    font-size: 0.78rem;
  }
  .fh.collapsed {
    background: var(--surface-2);
  }
  .gh {
    margin: 0.25rem 0 0.1rem;
    color: var(--muted);
  }
  .fh.hl,
  .gh.hl {
    border-color: var(--accent);
    background: var(--accent-soft);
  }
  .fh.dim,
  .gh.dim {
    opacity: 0.45;
  }
  .caret {
    flex: none;
    width: 0.8rem;
    color: var(--muted);
  }
  .ftitle,
  .gname {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    min-width: 0;
  }
  .count {
    flex: none;
    margin-left: auto;
    font-weight: 400;
    font-size: 0.7rem;
    color: var(--muted);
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
