<script lang="ts">
  import type { Related, Selection, TaskGroup } from '@spectra/core';

  interface Props {
    groups: TaskGroup[];
    related: Related | null;
    selected: string | null;
    onselect: (sel: Selection) => void;
  }
  let { groups, related, selected, onselect }: Props = $props();
</script>

<div class="strip">
  {#each groups as g, i (`${g.featureId}|${g.phase}|${i}`)}
    <div class="group">
      <span class="label">{g.featureId} · {g.phase}</span>
      <div class="tasks">
        {#each g.tasks as t (t.id)}
          {@const name = `${t.id} ${t.title} (${t.done ? 'done' : 'open'})`}
          <button
            type="button"
            class="task"
            class:done={t.done}
            class:hl={related !== null && related.tasks.has(t.id)}
            class:dim={related !== null && !related.tasks.has(t.id)}
            class:sel={selected === t.id}
            aria-label={name}
            title={name}
            onclick={() => onselect({ kind: 'task', id: t.id })}
          ></button>
        {/each}
      </div>
    </div>
  {/each}
</div>

<style>
  .strip {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem 1rem;
    max-height: 9rem;
    overflow: auto;
  }
  .group {
    display: grid;
    gap: 0.2rem;
  }
  .label {
    font-size: 0.7rem;
    color: var(--muted);
    white-space: nowrap;
    max-width: 16rem;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .tasks {
    display: flex;
    flex-wrap: wrap;
    gap: 2px;
    max-width: 16rem;
  }
  .task {
    width: 11px;
    height: 11px;
    padding: 0;
    border-radius: 2px;
    border: 1px solid var(--muted);
    background: transparent;
    cursor: pointer;
  }
  .task.done {
    background: var(--muted);
  }
  .task.hl {
    border-color: var(--accent);
  }
  .task.hl.done {
    background: var(--accent);
  }
  .task.hl:not(.done) {
    box-shadow: inset 0 0 0 2px var(--accent);
  }
  .dim {
    opacity: 0.25;
  }
  .sel {
    outline: 2px solid var(--fg);
    outline-offset: 1px;
  }
</style>
