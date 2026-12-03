<script lang="ts">
  // Changes and their impact, in both directions (feature 017).
  import {
    changeImpact,
    codeChangeDelta,
    compareEstimate,
    declaredChanges,
    draftAmendments,
    impactOfChange,
    type CodeChanges,
    type Selection,
    type TraceIndex,
  } from '@spectra/core';
  import ViewButton from './ViewButton.svelte';

  interface Props {
    ix: TraceIndex;
    /** The dashboard's selection, offered as a change not written yet (US3) */
    selection: Selection | null;
    /** GitHub's compare for the opened repository; absent for local folders */
    compare?: (base: string) => Promise<CodeChanges>;
    onview: (path: string, line?: number) => void;
    onselect: (sel: Selection) => void;
  }
  let { ix, selection, compare, onview, onselect }: Props = $props();

  const changes = $derived(declaredChanges(ix.graph));
  /** A declared change by feature id, or the selection */
  let chosen = $state<{ kind: 'change'; featureId: string } | { kind: 'selection' } | null>(null);
  const selectionStart = $derived.by(() => {
    if (!selection) return null;
    if (selection.kind === 'element' || selection.kind === 'task') return selection.id;
    if (selection.kind === 'feature') return `feature:${selection.id}`;
    return null;
  });
  const current = $derived.by(() => {
    if (chosen?.kind === 'selection' && selectionStart) return { kind: 'selection' as const };
    const id = chosen?.kind === 'change' ? chosen.featureId : changes[0]?.featureId;
    const c = changes.find((x) => x.featureId === id);
    return c ? { kind: 'change' as const, change: c } : null;
  });
  const impact = $derived.by(() => {
    if (!current) return null;
    return current.kind === 'selection' ? changeImpact(ix, [selectionStart!]) : impactOfChange(ix, current.change);
  });

  const opsOf = (c: (typeof changes)[number]) => {
    if (c.withdrawn) return 'withdrawn';
    const n = new Map<string, number>();
    for (const a of c.amendments) n.set(a.op, (n.get(a.op) ?? 0) + 1);
    return [...n].map(([op, k]) => `${op} ${k}`).join(', ');
  };
  const pct = (x: number) => x.toFixed(2);
  const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

  // Code changes (US2)
  let base = $state('');
  let busy = $state(false);
  let error = $state<string | null>(null);
  let code = $state<CodeChanges | null>(null);
  const delta = $derived(code ? codeChangeDelta(ix, code) : null);
  const draft = $derived(delta ? draftAmendments(delta) : '');
  const estimate = $derived(code && current?.kind === 'change' ? compareEstimate(impactOfChange(ix, current.change), code) : null);
  let copied = $state(false);

  async function runCompare(e: Event) {
    e.preventDefault();
    if (!compare || !base.trim()) return;
    busy = true;
    error = null;
    try {
      code = await compare(base.trim());
    } catch (err) {
      code = null;
      error = (err as Error).message;
    } finally {
      busy = false;
    }
  }
  async function copy() {
    await navigator.clipboard?.writeText(draft);
    copied = true;
    setTimeout(() => (copied = false), 1500);
  }
</script>

<div class="changes">
  <div class="top">
    <nav aria-label="Changes">
      <h4>Declared changes ({changes.length})</h4>
      {#if changes.length === 0}
        <p class="muted">No feature declares <code>## Amendments</code> or a Withdrawn status.</p>
      {/if}
      <ul>
        {#each changes as c (c.featureId)}
          <li>
            <button
              type="button"
              aria-pressed={current?.kind === 'change' && current.change.featureId === c.featureId}
              onclick={() => (chosen = { kind: 'change', featureId: c.featureId })}
            >
              <span class="id">{c.featureId}</span> {c.title} <span class="ops" class:withdrawn={c.withdrawn}>{opsOf(c)}</span>
            </button>
          </li>
        {/each}
      </ul>
      {#if selectionStart}
        <button
          type="button"
          class="what-if"
          aria-pressed={current?.kind === 'selection'}
          aria-label={`Impact of the selection: ${selectionStart.replace(/^feature:/, '')}`}
          onclick={() => (chosen = { kind: 'selection' })}
        >
          What if? Impact of the selection <code>{selectionStart.replace(/^feature:/, '')}</code>
        </button>
      {:else}
        <p class="muted">Select a story, requirement, task or feature on the dashboard to see what changing it would reach.</p>
      {/if}
    </nav>

    <section class="impact" aria-label="Estimated impact">
      {#if !impact}
        <p class="muted">Choose a change.</p>
      {:else}
        {#if current?.kind === 'change'}
          <h4>
            {current.change.featureId} {current.change.title}
            {#if current.change.status}<span class="status">{current.change.status}</span>{/if}
          </h4>
          {#if current.change.amendments.length}
            <ul class="amendments" aria-label="Amendments">
              {#each current.change.amendments as a (a.target + a.op)}
                <li>
                  <span class="op {a.op}">{a.op}</span> <code>{a.target}</code>
                  {#if a.reason}<span class="reason">{a.reason}</span>{/if}
                  <button type="button" class="link" aria-label={`Open ${a.path} at line ${a.line}`} onclick={() => onview(a.path, a.line)}>{a.path.split('/').at(-1)}:{a.line}</button>
                </li>
              {/each}
            </ul>
          {/if}
        {:else}
          <h4>What if <code>{selectionStart}</code> changed?</h4>
        {/if}

        <div class="cols">
          <div class="col">
            <h5>Starting set ({impact.start.length})</h5>
            <ul aria-label="Starting set">
              {#each impact.start as s (s.id)}
                <li class={s.role}>
                  <button type="button" class="link" onclick={() => onselect({ kind: 'element', id: s.id })}><code>{s.id}</code></button>
                  {#if s.op}<span class="op {s.op}">{s.op}</span>{:else if s.role === 'own'}<span class="tag">own</span>{/if}
                  <span class="text">{s.text}</span>
                </li>
              {/each}
            </ul>
          </div>
          <div class="col">
            <h5>Tasks ({impact.tasks.length})</h5>
            <ul aria-label="Tasks">
              {#each impact.tasks as t (t.id)}
                <li class:done={t.done}>
                  <button type="button" class="link" onclick={() => onselect({ kind: 'task', id: t.id })}><code>{t.id}</code></button>
                  <span class="text">{t.text}</span>
                </li>
              {/each}
            </ul>
          </div>
          <div class="col">
            <h5>Code ({impact.files.length}) · tests {impact.tests.length}</h5>
            <ul aria-label="Code">
              {#each impact.files as f (f.id)}
                <li class="file {f.provenance}">
                  <code>{f.path}</code>
                  {#if f.test}<span class="tag test">test</span>{/if}
                  <span class="prov">{f.provenance}{f.confidence !== undefined ? ` ${pct(f.confidence)}` : ''}</span>
                  <ViewButton path={f.path} {onview} />
                </li>
              {/each}
            </ul>
          </div>
          <div class="col">
            <h5>Dependents ({impact.dependents.length})</h5>
            <ul aria-label="Dependents">
              {#each impact.dependents as d (d.id)}
                <li class="file derived">
                  <code>{d.path}</code>
                  {#if d.test}<span class="tag test">test</span>{/if}
                  <span class="prov">depth {d.depth}</span>
                </li>
              {/each}
            </ul>
          </div>
        </div>
        {#if impact.intents.length}
          <h5>User intent behind it ({impact.intents.length})</h5>
          <ul class="intents" aria-label="User intent">
            {#each impact.intents as i (i.id)}
              <li>
                <button type="button" class="link" onclick={() => onselect({ kind: 'intent', id: i.id })}><code>{i.id}</code></button>
                <span class="tag">{i.step}</span>
                <span class="text">{i.text}</span>
              </li>
            {/each}
          </ul>
        {/if}
        {#if impact.regress.length}
          <h5>May regress: other elements reaching the same code ({impact.regress.length})</h5>
          <ul class="regress" aria-label="May regress">
            {#each impact.regress as r (r.id)}
              <li>
                <button type="button" class="link" onclick={() => onselect({ kind: 'element', id: r.id })}><code>{r.id}</code></button>
                <span class="prov {r.provenance}">{r.provenance}</span>
                <span class="text">{r.text}</span>
                <span class="muted">· {r.files.join(', ')}</span>
              </li>
            {/each}
          </ul>
        {/if}
      {/if}
    </section>
  </div>

  <section class="code" aria-label="Code changes">
    <h4>From code back to the specification</h4>
    {#if !compare}
      <p class="muted">Comparing code changes needs a repository opened from GitHub.</p>
    {:else}
      <form onsubmit={runCompare}>
        <label for="base-ref">Base commit, branch or tag</label>
        <input id="base-ref" bind:value={base} placeholder="e.g. v1.0, main~10, 5db3543" />
        <button type="submit" disabled={busy || !base.trim()}>Compare</button>
        <span class="muted">with the opened commit, in one GitHub request</span>
      </form>
      {#if error}<p class="error" role="alert">{error}</p>{/if}
      {#if code && delta}
        <p class="summary">{plural(code.files.length, 'file')} changed in {plural(code.commits, 'commit')}</p>
        {#if code.truncated}<p class="warn" role="status">GitHub lists at most 300 files; later ones are missing.</p>{/if}
        <div class="cols">
          <div class="col wide">
            <h5>Reached by the specification</h5>
            <ul aria-label="Reached by the specification">
              {#each delta.features as f (f.featureId)}
                <li>
                  <strong>{f.featureId} {f.title}</strong>
                  {#if f.specChanged}<span class="tag">spec changed too</span>{/if}
                  <ul>
                    {#each f.elements as e (e.id)}
                      <li>
                        <button type="button" class="link" onclick={() => onselect({ kind: 'element', id: e.id })}><code>{e.id}</code></button>
                        <span class="prov {e.provenance}">{e.provenance}</span>
                        {#if e.viaShared}<span class="tag">shared files</span>{/if}
                        {#if e.intents.length}<span class="tag intent">intent {e.intents.join(', ')}</span>{/if}
                        <span class="muted">{e.files.join(', ')}</span>
                      </li>
                    {/each}
                    {#each f.tasks as t (t.id)}
                      <li><code>{t.id}</code> <span class="muted">{t.files.join(', ')}</span></li>
                    {/each}
                  </ul>
                </li>
              {/each}
            </ul>
          </div>
          <div class="col">
            <h5>Not reached by the specification ({delta.unspecified.length})</h5>
            <ul aria-label="Not reached by the specification">
              {#each delta.unspecified as u (u.path)}
                <li class="file"><code>{u.path}</code> <span class="muted">{u.status}</span> <ViewButton path={u.path} {onview} /></li>
              {/each}
            </ul>
            <h5>Removed, still named by tasks ({delta.removed.length})</h5>
            <ul aria-label="Removed, still named by tasks">
              {#each delta.removed as r (r.path)}
                <li><code>{r.path}</code> <span class="muted">{r.status} · {r.tasks.join(', ')}</span></li>
              {/each}
            </ul>
            {#if delta.shared.length}
              <h5>Shared files</h5>
              <ul aria-label="Shared files">
                {#each delta.shared as s (s.path)}
                  <li><code>{s.path}</code> <span class="muted">{s.features} features</span></li>
                {/each}
              </ul>
            {/if}
            <p class="muted">{plural(delta.otherFiles, 'other file')} (not code, not specification)</p>
          </div>
        </div>
        {#if delta.intentChanged.length}
          <p class="warn" role="status">The user's intent changed in this range: {delta.intentChanged.join(', ')}.</p>
        {/if}
        {#if delta.intents.length}
          <h5>User intent behind the changed elements ({delta.intents.length}): check it still holds</h5>
          <ul class="intents" aria-label="User intent behind the changed elements">
            {#each delta.intents as i (i.id)}
              <li>
                <button type="button" class="link" onclick={() => onselect({ kind: 'intent', id: i.id })}><code>{i.id}</code></button>
                <span class="tag">{i.step}</span>
                <span class="text">{i.text}</span>
              </li>
            {/each}
          </ul>
        {/if}
        {#if estimate && current?.kind === 'change'}
          <section class="estimate" aria-label={`Estimate of ${current.change.featureId} against the code`}>
            <h5>Estimate of {current.change.featureId} against the code: precision {pct(estimate.precision)} · recall {pct(estimate.recall)}</h5>
            <p class="muted">
              {estimate.anticipatedChanged.length} anticipated and changed · {estimate.anticipatedUnchanged.length} anticipated, unchanged ·
              {estimate.unanticipated.length} changed, not anticipated
            </p>
            {#if estimate.unanticipated.length}
              <ul aria-label="Changed, not anticipated">
                {#each estimate.unanticipated as p (p)}<li><code>{p}</code></li>{/each}
              </ul>
            {/if}
          </section>
        {/if}
        <div class="draft">
          <h5>
            Draft amendments
            <button type="button" onclick={copy}>{copied ? 'Copied' : 'Copy'}</button>
          </h5>
          <p class="muted">Paste it into the spec.md of the feature that records this work. Spectra never writes to the repository.</p>
          <pre aria-label="Draft amendments">{draft}</pre>
        </div>
      {/if}
    {/if}
  </section>
</div>

<style>
  .changes {
    display: grid;
    gap: 1rem;
    font-size: 0.8rem;
  }
  .top {
    display: grid;
    grid-template-columns: minmax(14rem, 20rem) minmax(0, 1fr);
    gap: 1.2rem;
    align-items: start;
  }
  h4,
  h5 {
    margin: 0 0 0.4rem;
  }
  h5 {
    font-size: 0.76rem;
    color: var(--muted);
  }
  ul {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: 0.2rem;
  }
  ul ul {
    padding-left: 0.8rem;
    margin-top: 0.2rem;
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
  .what-if {
    margin-top: 0.6rem;
  }
  .id,
  code {
    font-family: var(--mono);
    font-size: 0.74rem;
  }
  .ops,
  .tag,
  .prov,
  .op {
    font-size: 0.68rem;
    border-radius: 4px;
    padding: 0 0.3rem;
    color: var(--muted);
    border: 1px solid var(--border);
  }
  .ops.withdrawn,
  .op.removes,
  .op.withdraws {
    color: var(--danger, #b42318);
    border-color: currentColor;
  }
  .op.modifies {
    color: var(--warn, #b54708);
    border-color: currentColor;
  }
  .tag.intent {
    color: var(--accent);
  }
  .tag.test {
    color: var(--accent);
    border-color: currentColor;
  }
  .status {
    font-weight: 400;
    color: var(--muted);
    margin-left: 0.4rem;
    font-size: 0.74rem;
  }
  .cols {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 1rem;
    margin: 0.6rem 0;
  }
  .code .cols {
    grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
  }
  .col li,
  .regress li {
    overflow-wrap: anywhere;
  }
  .text {
    color: var(--fg);
  }
  .done .text {
    color: var(--muted);
  }
  .file.explicit code {
    color: var(--explicit, inherit);
  }
  .file.inferred code {
    color: var(--inferred, inherit);
  }
  .link {
    background: none;
    border: none;
    padding: 0;
    cursor: pointer;
    font: inherit;
    color: var(--accent);
  }
  .amendments {
    margin-bottom: 0.4rem;
  }
  .reason {
    margin-left: 0.3rem;
  }
  form {
    display: flex;
    gap: 0.5rem;
    align-items: center;
    flex-wrap: wrap;
  }
  form label {
    font-weight: 600;
  }
  form input {
    font-family: var(--mono);
    width: 16rem;
  }
  .summary {
    margin: 0.5rem 0 0;
    font-weight: 600;
  }
  .muted {
    color: var(--muted);
    margin: 0;
  }
  .error {
    color: var(--danger, #b42318);
  }
  .draft pre {
    background: var(--panel, #f6f6f4);
    border: 1px solid var(--border);
    border-radius: 6px;
    padding: 0.6rem;
    white-space: pre-wrap;
    font-family: var(--mono);
    font-size: 0.72rem;
    max-height: 22rem;
    overflow: auto;
  }
  .draft h5 button {
    margin-left: 0.5rem;
    font-size: 0.7rem;
  }
</style>
