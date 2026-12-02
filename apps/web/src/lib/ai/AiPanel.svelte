<script lang="ts">
  import { buildAiRequests, DEFAULT_MODEL, MODELS, type AiRequest, type AiResult, type TraceGraph } from '@spectra/core';
  import { createAnthropicClient, runAiRequest, type AiClient } from './client.ts';
  import { browserStorage, KEY_ITEM, MODEL_ITEM, safe, type KeyValueStorage } from './store.ts';

  interface Props {
    graph: TraceGraph;
    readFile: (path: string) => Promise<string>;
    /** Feature filter of the dashboard: the scope of the run (null = all features) */
    feature: string | null;
    createClient?: (apiKey: string) => AiClient;
    storage?: KeyValueStorage;
    onresults?: (requests: AiRequest[], results: Map<string, AiResult>) => void;
  }
  let { graph, readFile, feature, createClient = createAnthropicClient, storage = browserStorage(), onresults }: Props = $props();

  const CONCURRENCY = 4;
  /** The storage prop, guarded; read through a function so later prop changes are honored. */
  const store = () => safe(storage);
  const stored = (() => store().getItem(KEY_ITEM))();
  let key = $state(stored ?? '');
  let remember = $state(stored !== null);
  let model = $state((() => store().getItem(MODEL_ITEM) ?? DEFAULT_MODEL)());

  let requests = $state<AiRequest[] | null>(null);
  let estimating = $state(false);
  let estimateError = $state<string | null>(null);
  let phase = $state<'idle' | 'running' | 'done' | 'cancelled'>('idle');
  let results = $state<Map<string, AiResult>>(new Map());
  let controller: AbortController | null = null;

  $effect(() => {
    const scope = feature ? [feature] : null;
    const m = model;
    let stale = false;
    estimating = true;
    estimateError = null;
    buildAiRequests(graph, readFile, { model: m, featureIds: scope })
      .then((r) => {
        if (!stale) requests = r;
      })
      .catch((e) => {
        if (!stale) estimateError = `Could not prepare the requests: ${(e as Error).message}`;
      })
      .finally(() => {
        if (!stale) estimating = false;
      });
    return () => {
      stale = true;
    };
  });

  const fmt = (n: number) => Math.round(n).toLocaleString('en-US');
  const usd = (n: number) => `US$${n.toFixed(2)}`;
  const total = $derived.by(() => {
    const r = requests ?? [];
    return {
      n: r.length,
      input: r.reduce((s, x) => s + x.estimate.inputTokens, 0),
      output: r.reduce((s, x) => s + x.estimate.outputTokens, 0),
      cost: r.reduce((s, x) => s + x.estimate.cost, 0),
    };
  });
  const finished = $derived([...results.values()].filter((r) => r.status !== 'cancelled'));
  const spent = $derived({
    tokens: finished.reduce((s, r) => s + (r.usage ? r.usage.inputTokens + r.usage.outputTokens : 0), 0),
    cost: finished.reduce((s, r) => s + (r.cost ?? 0), 0),
  });
  const proposed = $derived(finished.reduce((s, r) => s + (r.output?.links.length ?? 0), 0));
  const discarded = $derived(finished.reduce((s, r) => s + (r.output?.discarded.length ?? 0), 0));
  const failures = $derived(
    (requests ?? []).flatMap((q) => {
      const r = results.get(q.hash);
      if (!r || r.status === 'ok' || r.status === 'cancelled') return [];
      const where = `${q.featureId} ${q.storyId ? q.storyId.slice(q.storyId.indexOf('/') + 1) : 'unassigned'}`;
      const why = r.error?.message ?? (r.status === 'refused' ? 'Declined by the model' : 'The response was cut off (max tokens)');
      return [{ id: q.hash, text: `${where}: ${why}` }];
    }),
  );

  function setKey(v: string) {
    key = v;
    if (remember) store().setItem(KEY_ITEM, v);
  }
  function setRemember(on: boolean) {
    remember = on;
    if (on && key) store().setItem(KEY_ITEM, key);
    if (!on) store().removeItem(KEY_ITEM);
  }
  function forget() {
    store().removeItem(KEY_ITEM);
    key = '';
    remember = false;
  }
  function setModel(m: string) {
    model = m;
    store().setItem(MODEL_ITEM, m);
  }

  async function run() {
    if (!requests?.length || !key) return;
    const queue = [...requests];
    const client = createClient(key);
    controller = new AbortController();
    const signal = controller.signal;
    results = new Map();
    phase = 'running';
    const worker = async () => {
      while (queue.length && !signal.aborted) {
        const req = queue.shift()!;
        const r = await runAiRequest(client, req, signal);
        results = new Map(results).set(req.hash, r);
        onresults?.(requests!, results);
      }
    };
    await Promise.all(Array.from({ length: Math.min(CONCURRENCY, queue.length) }, worker));
    phase = signal.aborted ? 'cancelled' : 'done';
    onresults?.(requests, results);
  }

  function cancel() {
    controller?.abort();
  }
</script>

<section class="ai" aria-label="AI links">
  <p class="muted">
    Claude reviews the name-matching links and proposes the ones they miss, explaining each one. Your key is sent only to
    Anthropic's API, and only when you run the analysis.
  </p>
  <div class="row">
    <label class="field">
      <span>Anthropic API key</span>
      <input type="password" autocomplete="off" spellcheck="false" placeholder="sk-ant-…" value={key} oninput={(e) => setKey(e.currentTarget.value)} />
    </label>
    <label class="check">
      <input type="checkbox" checked={remember} onchange={(e) => setRemember(e.currentTarget.checked)} /> Remember in this browser
    </label>
    {#if key || remember}
      <button type="button" class="secondary small" onclick={forget}>Forget key</button>
    {/if}
    <label class="field">
      <span>Model</span>
      <select value={model} onchange={(e) => setModel(e.currentTarget.value)}>
        {#each MODELS as m (m.id)}
          <option value={m.id}>{m.label}</option>
        {/each}
      </select>
    </label>
  </div>

  <p class="scope">Scope: {feature ? `feature ${feature}` : 'all features'}</p>
  {#if estimateError}
    <p class="error" role="alert">{estimateError}</p>
  {:else if estimating && !requests}
    <p class="muted">Estimating…</p>
  {:else if requests && requests.length === 0}
    <p class="muted">No requests: nothing in scope has candidate files.</p>
  {:else if requests}
    <p class="estimate">{total.n} request{total.n === 1 ? '' : 's'} · ~{fmt(total.input)} input tokens · ~{fmt(total.output)} output tokens · ~{usd(total.cost)}</p>
  {/if}

  <div class="row">
    <button type="button" disabled={!key || !requests?.length || phase === 'running'} onclick={run}>Run analysis</button>
    {#if phase === 'running'}
      <button type="button" class="secondary" onclick={cancel}>Cancel</button>
    {/if}
  </div>

  {#if phase !== 'idle'}
    <p class="progress" role="status">
      {phase === 'running' ? 'Running' : phase === 'done' ? 'Done' : 'Cancelled'}: {finished.length} of {total.n} requests · {fmt(spent.tokens)} tokens · {usd(spent.cost)} · {proposed} links proposed, {discarded} discarded
    </p>
  {/if}
  {#if failures.length}
    <ul class="failures">
      {#each failures as f (f.id)}
        <li>{f.text}</li>
      {/each}
    </ul>
  {/if}
</section>

<style>
  .ai {
    display: grid;
    gap: 0.5rem;
    font-size: 0.85rem;
  }
  .row {
    display: flex;
    flex-wrap: wrap;
    gap: 0.6rem 1rem;
    align-items: flex-end;
  }
  .field {
    display: grid;
    gap: 0.2rem;
    font-weight: 600;
    font-size: 0.8rem;
  }
  .field input,
  .field select {
    font: inherit;
    font-weight: 400;
    padding: 0.35rem 0.5rem;
    border-radius: 6px;
    border: 1px solid var(--border);
    background: var(--surface);
    color: inherit;
    min-width: 16rem;
  }
  .check {
    display: inline-flex;
    gap: 0.35rem;
    align-items: center;
  }
  .small {
    padding: 0.25rem 0.6rem;
    font-size: 0.78rem;
  }
  .muted,
  .scope {
    color: var(--muted);
    margin: 0;
  }
  .estimate,
  .progress {
    margin: 0;
    font-family: var(--mono);
    font-size: 0.8rem;
  }
  .error,
  .failures {
    color: var(--danger);
    margin: 0;
  }
  .failures {
    padding-left: 1.1rem;
  }
</style>
