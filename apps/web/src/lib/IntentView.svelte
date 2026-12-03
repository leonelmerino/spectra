<script lang="ts">
  // User intent as its own layer (feature 018): what the user asked for → what was specified → the code.
  import { intentView, related, type Selection, type TraceIndex } from '@spectra/core';
  import ViewButton from './ViewButton.svelte';

  interface Props {
    ix: TraceIndex;
    onselect: (sel: Selection) => void;
    onview: (path: string, line?: number) => void;
  }
  let { ix, onselect, onview }: Props = $props();

  const groups = $derived(intentView(ix));
  const entries = $derived(groups.flatMap((g) => g.entries.map((e) => ({ ...e, group: g }))));
  let chosenId = $state<string | null>(null);
  const current = $derived(entries.find((e) => e.id === chosenId) ?? entries[0] ?? null);
  const reach = $derived(current ? related(ix, { kind: 'intent', id: current.id }) : null);
  const files = $derived(reach ? [...reach.files].map((f) => f.slice('file:'.length)).sort() : []);

  const total = $derived(groups.reduce((n, g) => n + g.motivated.length + g.elaborated.length, 0));
  const motivated = $derived(groups.reduce((n, g) => n + g.motivated.length, 0));
  const share = (g: (typeof groups)[number]) => `${g.motivated.length} of ${g.motivated.length + g.elaborated.length} elements from intent`;
  const STEP_ORDER = ['constitution', 'specify', 'clarify', 'plan', 'tasks', 'implement', 'review', 'amend', 'other'];
  const bySteps = (g: (typeof groups)[number]) =>
    STEP_ORDER.map((s) => ({ step: s, list: g.entries.filter((e) => e.step === s) })).filter((x) => x.list.length);

  const node = (id: string) => ix.graph.nodes.find((n) => n.id === id);
  const textOf = (id: string) => {
    if (id.startsWith('feature:')) return ix.graph.features.find((f) => `feature:${f.id}` === id)?.title ?? '';
    const n = node(id);
    return n?.kind === 'story' ? n.label : (n?.text ?? n?.label ?? '');
  };
  const targetSel = (id: string): Selection | null => {
    if (id.startsWith('feature:')) return { kind: 'feature', id: id.slice('feature:'.length) };
    const n = node(id);
    if (!n) return null;
    if (n.kind === 'principle') return { kind: 'principle', id };
    if (n.kind === 'task') return { kind: 'task', id };
    return { kind: 'element', id };
  };
  const pct = (a: number, b: number) => (b ? Math.round((100 * a) / b) : 0);
</script>

<div class="intent">
  <p class="lead">
    <strong>User intent → Specification → Code.</strong>
    What the user asked for at each step, kept apart from what the agent generated from it.
    {#if total}{motivated} of {total} stories, requirements and criteria ({pct(motivated, total)}%) come from an intent entry; the rest were elaborated by the agent.{/if}
  </p>
  {#if !entries.length}
    <p class="muted">No intent found: add an <code>intent.md</code> next to each spec.md, or an <code>**Input**</code> line as Spec Kit writes it.</p>
  {:else}
    <div class="cols">
      <nav aria-label="User intent">
        {#each groups as g (g.featureId ?? 'project')}
          <section class="group">
            <h5>
              {g.featureId ?? ''} {g.title}
              {#if g.featureId}<span class="share">{share(g)}</span>{/if}
            </h5>
            {#each bySteps(g) as s (s.step)}
              <ul>
                {#each s.list as e (e.id)}
                  <li>
                    <button
                      type="button"
                      aria-pressed={current?.id === e.id}
                      aria-label={`${e.id} ${e.step}: ${e.text}`}
                      onclick={() => (chosenId = e.id)}
                    >
                      <span class="id">{e.label}</span> <span class="step">{e.step}</span>
                      <span class="text">{e.text}</span>
                      {#if e.source === 'spec'}<span class="tag">from spec.md</span>{/if}
                    </button>
                  </li>
                {/each}
              </ul>
            {/each}
            {#if !g.entries.length}<p class="muted">No intent recorded.</p>{/if}
          </section>
        {/each}
      </nav>

      {#if current}
        <section class="spec" aria-label="Motivated">
          <h4>
            <code>{current.id}</code> <span class="step">{current.step}</span>{#if current.date} <span class="muted">{current.date}</span>{/if}
          </h4>
          <p class="quote">{current.text}</p>
          <p class="actions">
            <button type="button" aria-label={`View ${current.id} in the dashboard`} onclick={() => onselect({ kind: 'intent', id: current.id })}>View in dashboard</button>
            <button type="button" class="link" onclick={() => onview(current.path, current.line)}>{current.path}:{current.line}</button>
          </p>
          <h5>Specification ({current.targets.length})</h5>
          {#if !current.targets.length}
            <p class="muted">This entry names no element: a preference about the work, or intent not yet traced.</p>
          {/if}
          <ul aria-label="Specification">
            {#each current.targets as t (t)}
              {@const sel = targetSel(t)}
              <li>
                {#if sel}<button type="button" class="link" onclick={() => onselect(sel)}><code>{t.replace(/^feature:/, '')}</code></button>{:else}<code>{t}</code>{/if}
                <span class="text">{textOf(t)}</span>
              </li>
            {/each}
          </ul>
          {#if current.group.featureId}
            <h5>Elaborated by the agent in {current.group.featureId} ({current.group.elaborated.length})</h5>
            <ul class="elaborated" aria-label={`Elaborated by the agent in ${current.group.featureId}`}>
              {#each current.group.elaborated as id (id)}
                <li><button type="button" class="link" onclick={() => onselect({ kind: 'element', id })}><code>{id}</code></button> <span class="muted">{textOf(id)}</span></li>
              {/each}
            </ul>
          {/if}
        </section>
        <section class="code" aria-label="Reached code">
          <h5>Code ({files.length}) · tasks {reach?.tasks.size ?? 0}</h5>
          <ul aria-label="Code">
            {#each files as p (p)}
              <li><code>{p}</code> <ViewButton path={p} {onview} /></li>
            {/each}
          </ul>
        </section>
      {/if}
    </div>
  {/if}
</div>

<style>
  .intent {
    display: grid;
    gap: 0.8rem;
    font-size: 0.8rem;
  }
  .lead {
    margin: 0;
    color: var(--muted);
  }
  .lead strong {
    color: var(--fg);
  }
  .cols {
    display: grid;
    grid-template-columns: minmax(16rem, 26rem) minmax(0, 1.4fr) minmax(0, 1fr);
    gap: 1.2rem;
    align-items: start;
  }
  nav {
    max-height: 70vh;
    overflow: auto;
    display: grid;
    gap: 0.8rem;
  }
  h4,
  h5 {
    margin: 0 0 0.4rem;
  }
  h5 {
    font-size: 0.76rem;
  }
  .share {
    font-weight: 400;
    color: var(--muted);
    margin-left: 0.3rem;
  }
  ul {
    list-style: none;
    margin: 0 0 0.3rem;
    padding: 0;
    display: grid;
    gap: 0.2rem;
  }
  nav button {
    width: 100%;
    text-align: left;
    color: var(--fg);
    background: none;
    border: 1px solid var(--border);
    border-radius: 6px;
    padding: 0.3rem 0.5rem;
    font: inherit;
    cursor: pointer;
  }
  nav button[aria-pressed='true'] {
    border-color: var(--accent);
    box-shadow: inset 3px 0 0 var(--accent);
  }
  .id,
  code {
    font-family: var(--mono);
    font-size: 0.74rem;
  }
  .step,
  .tag {
    font-size: 0.68rem;
    border-radius: 4px;
    padding: 0 0.3rem;
    color: var(--muted);
    border: 1px solid var(--border);
  }
  .text {
    color: var(--fg);
  }
  .quote {
    margin: 0 0 0.5rem;
    padding-left: 0.6rem;
    border-left: 3px solid var(--accent);
  }
  .actions {
    display: flex;
    gap: 0.6rem;
    align-items: center;
    margin: 0 0 0.6rem;
  }
  .link {
    background: none;
    border: none;
    padding: 0;
    cursor: pointer;
    font: inherit;
    color: var(--accent);
  }
  li {
    overflow-wrap: anywhere;
  }
  .muted {
    color: var(--muted);
  }
</style>
