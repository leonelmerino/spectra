<script lang="ts">
  import type { ProgressPhase, TaskProgress } from '@spectra/core';

  interface Props {
    progress: TaskProgress;
    /** Opens a task selected in the dashboard */
    onselect: (taskId: string) => void;
  }
  let { progress, onselect }: Props = $props();

  /** Open phase per feature */
  let open = $state<Record<string, string | null>>({});

  const STATE_TEXT = { done: 'done', 'in-progress': 'in progress', 'not-started': 'not started', 'no-tasks': 'no tasks' } as const;
  const short = (name: string) => name.replace(/^Phase\s+(\d+[a-z]?)\s*[:—-]\s*/i, 'P$1 ').replace(/User Story\s+(\d+)/i, 'US$1');
  const label = (p: ProgressPhase, stopped: boolean) => `${p.name} · ${p.done} of ${p.total} done${stopped ? ' · stopped here' : ''}`;
  const toggle = (id: string, name: string) => (open = { ...open, [id]: open[id] === name ? null : name });
  const sorted = (p: ProgressPhase) => [...p.tasks].sort((a, b) => Number(a.done) - Number(b.done));
  const t = $derived(progress.totals);
</script>

<div class="progress">
  <p class="hint">
    The checkboxes of each feature's tasks.md, phase by phase. A segment is as wide as its tasks and filled as far as they are done; the first
    phase with an unchecked task is marked <em>stopped here</em>. Click a phase to see its tasks.
  </p>
  <p class="summary">{t.done} done · {t.inProgress} in progress · {t.notStarted} not started · {t.noTasks} without tasks</p>

  {#each progress.features as f (f.id)}
    {@const current = open[f.id] ?? null}
    {@const phase = f.phases.find((p) => p.name === current)}
    <section class="feature" aria-label={`Feature ${f.id} ${f.title}`}>
      <header>
        <h4><span class="fid">{f.id}</span> {f.title}</h4>
        <span class={`state ${f.state}`}>{STATE_TEXT[f.state]}</span>
        {#if f.total}<span class="muted">{f.done} of {f.total} tasks done</span>{/if}
        {#if f.parallel}<span class="muted">{f.parallel} [P]</span>{/if}
      </header>
      {#if f.phases.length}
        <div class="strip">
          {#each f.phases as p (p.name)}
            {@const stopped = f.stoppedAt === p.name}
            <button
              type="button"
              class="seg"
              class:stopped
              class:open={current === p.name}
              style={`flex:${p.total} 1 0`}
              aria-label={label(p, stopped)}
              title={label(p, stopped)}
              onclick={() => toggle(f.id, p.name)}
            >
              <span class="fill" style={`width:${(100 * p.done) / p.total}%`}></span>
              <span class="name">{short(p.name)}</span>
            </button>
          {/each}
        </div>
      {/if}
      {#if phase}
        <ul class="tasks" aria-label={`Tasks of ${f.id} ${phase.name}`}>
          {#each sorted(phase) as task (task.id)}
            <li>
              <button
                type="button"
                class:done={task.done}
                aria-label={`${task.label} ${task.text}${task.done ? ' (done)' : ''}${task.parallel ? ' [P]' : ''}`}
                onclick={() => onselect(task.id)}
              >
                <span class="box" aria-hidden="true">{task.done ? '✓' : '○'}</span>
                <span class="mono">{task.label}</span>
                {#if task.parallel}<span class="tag">P</span>{/if}
                {#if task.storyRef}<span class="tag">{task.storyRef}</span>{/if}
                <span class="text">{task.text}</span>
              </button>
            </li>
          {/each}
        </ul>
      {/if}
    </section>
  {/each}
</div>

<style>
  .progress {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 0.55rem;
    font-size: 0.8rem;
  }
  .hint,
  .muted {
    color: var(--muted);
    margin: 0;
    font-size: 0.76rem;
  }
  .summary {
    margin: 0;
    font-weight: 600;
  }
  .feature {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 0.3rem;
    padding: 0.4rem 0;
    border-top: 1px solid var(--border);
  }
  header {
    display: flex;
    flex-wrap: wrap;
    gap: 0.3rem 0.7rem;
    align-items: baseline;
  }
  h4 {
    margin: 0;
    font-size: 0.86rem;
  }
  .fid {
    font-family: var(--mono);
    color: var(--muted);
  }
  .state {
    font-size: 0.72rem;
    padding: 0 0.45rem;
    border-radius: 999px;
    background: var(--surface-2);
  }
  .state.done {
    color: var(--ok);
  }
  .state.in-progress {
    color: var(--warn);
    background: var(--inferred-soft);
  }
  .state.not-started {
    color: var(--danger);
  }
  .state.no-tasks {
    color: var(--muted);
  }
  .strip {
    display: flex;
    gap: 2px;
    height: 1.6rem;
  }
  .seg {
    position: relative;
    min-width: 1.2rem;
    border: 1px solid var(--border);
    border-radius: 4px;
    background: var(--surface-2);
    padding: 0;
    overflow: hidden;
    cursor: pointer;
    font: inherit;
  }
  .seg.stopped {
    border: 2px solid var(--warn);
  }
  .seg.open {
    outline: 2px solid var(--accent);
    outline-offset: 1px;
  }
  .fill {
    position: absolute;
    inset: 0 auto 0 0;
    background: var(--ok);
    opacity: 0.35;
  }
  .name {
    position: relative;
    display: block;
    padding: 0 0.3rem;
    font-size: 0.68rem;
    line-height: 1.5rem;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    text-align: left;
    color: var(--fg);
  }
  .tasks {
    list-style: none;
    margin: 0.2rem 0 0;
    padding: 0;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 0.1rem;
    max-height: 16rem;
    overflow: auto;
  }
  .tasks button {
    display: flex;
    gap: 0.4rem;
    align-items: baseline;
    width: 100%;
    background: none;
    border: none;
    padding: 0.05rem 0;
    font: inherit;
    font-size: 0.76rem;
    color: var(--fg);
    text-align: left;
    cursor: pointer;
  }
  .tasks button.done {
    color: var(--muted);
  }
  .box {
    flex: none;
    width: 1rem;
  }
  .mono {
    flex: none;
    font-family: var(--mono);
  }
  .tag {
    flex: none;
    font-size: 0.66rem;
    padding: 0 0.3rem;
    border-radius: 3px;
    background: var(--surface-2);
  }
  .text {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    min-width: 0;
  }
</style>
