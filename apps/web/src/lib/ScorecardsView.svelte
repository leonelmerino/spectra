<script lang="ts">
  import { orderScorecards, type FeatureScorecard, type ScorecardOrder } from '@spectra/core';

  interface Props {
    cards: FeatureScorecard[];
    /** Opens the dashboard filtered to a feature */
    onopen: (featureId: string) => void;
  }
  let { cards, onopen }: Props = $props();

  let order = $state<ScorecardOrder>('build');
  const shown = $derived(orderScorecards(cards, order));

  const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
  const pct = (n: number, d: number) => Math.round((100 * n) / d);

  interface Bar {
    name: string;
    total: number;
    /** Segments, in order, as counts out of total */
    parts: { cls: string; n: number }[];
    text: string;
    empty: string;
  }

  function bars(c: FeatureScorecard): Bar[] {
    const r = c.requirements;
    const withCode = c.counts.requirements - r.none;
    const filesTotal = c.files.explicit + c.files.derived + c.files.inferred;
    const detail = [r.explicit && `${r.explicit} explicit`, r.derived && `${r.derived} derived`, r.inferred && `${r.inferred} inferred`].filter(Boolean).join(', ');
    return [
      {
        name: 'Requirements with code',
        total: c.counts.requirements,
        parts: [{ cls: 'explicit', n: r.explicit }, { cls: 'derived', n: r.derived }, { cls: 'inferred', n: r.inferred }],
        text: `${withCode} of ${c.counts.requirements} (${pct(withCode, c.counts.requirements || 1)}%)${detail ? `: ${detail}` : ''}`,
        empty: 'no requirements',
      },
      {
        name: 'Stories with code',
        total: c.stories.total,
        parts: [{ cls: 'plain', n: c.stories.withCode }],
        text: `${c.stories.withCode} of ${c.stories.total} (${pct(c.stories.withCode, c.stories.total || 1)}%)`,
        empty: 'no stories',
      },
      {
        name: 'Tasks done',
        total: c.tasks.total,
        parts: [{ cls: 'done', n: c.tasks.done }],
        text: `${c.tasks.done} of ${c.tasks.total} (${pct(c.tasks.done, c.tasks.total || 1)}%)`,
        empty: 'no tasks',
      },
      {
        name: 'Files reached explicitly',
        total: filesTotal,
        parts: [{ cls: 'explicit', n: c.files.explicit }],
        text: `${c.files.explicit} of ${filesTotal} (${pct(c.files.explicit, filesTotal || 1)}%)`,
        empty: 'no files reached',
      },
    ];
  }

  function issues(c: FeatureScorecard): string[] {
    const i = c.issues;
    return [
      i.absentPaths && plural(i.absentPaths, 'absent path'),
      i.stalePrinciples && plural(i.stalePrinciples, 'stale principle reference'),
      i.unparsed && plural(i.unparsed, 'line not understood', 'lines not understood'),
      i.missingArtifacts && plural(i.missingArtifacts, 'missing artifact'),
    ].filter((x): x is string => Boolean(x));
  }
</script>

<div class="scorecards">
  <div class="bar-top">
    <p class="hint">
      One card per feature, every bar on the same 0–100% scale. Coverage follows the <em>Show links</em> filter; every feature is shown,
      whatever the feature filter. Open a card to see its details in the dashboard.
    </p>
    <label class="order">
      Order
      <select value={order} onchange={(e) => (order = e.currentTarget.value as ScorecardOrder)}>
        <option value="build">Build order</option>
        <option value="coverage">Least covered first</option>
        <option value="issues">Most issues first</option>
      </select>
    </label>
  </div>

  <div class="grid">
    {#each shown as c (c.id)}
      {@const list = issues(c)}
      <article aria-label={`Feature ${c.id} ${c.title}`} class:attention={c.issueCount > 0}>
        <header>
          <button type="button" class="title" aria-label={`Open ${c.id} ${c.title} in the dashboard`} onclick={() => onopen(c.id)}>
            <span class="id">{c.id}</span>
            {c.title}
          </button>
          <span class="count" class:none={c.issueCount === 0}>{c.issueCount ? plural(c.issueCount, 'issue') : 'ok'}</span>
        </header>
        <p class="counts">
          {plural(c.counts.stories, 'story', 'stories')} · {plural(c.counts.requirements, 'requirement')} · {plural(c.counts.criteria, 'criterion', 'criteria')}
          · {plural(c.counts.tasks, 'task')}
        </p>

        <dl class="bars">
          {#each bars(c) as b (b.name)}
            {@const value = b.total ? pct(b.parts.reduce((s, p) => s + p.n, 0), b.total) : 0}
            <dt>{b.name}</dt>
            <dd>
              <div
                class="meter"
                class:empty={!b.total}
                role="meter"
                aria-label={b.name}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={value}
                aria-valuetext={b.total ? b.text : b.empty}
                title={b.total ? b.text : b.empty}
              >
                {#if b.total}
                  {#each b.parts as p (p.cls)}
                    {#if p.n}<span class={`seg ${p.cls}`} style={`width:${(100 * p.n) / b.total}%`}></span>{/if}
                  {/each}
                {/if}
              </div>
              <span class="value">{b.total ? `${value}%` : 'none'}</span>
            </dd>
          {/each}
        </dl>

        <ul class="checks" aria-label="Checks">
          {#each c.checks as k (k.id)}
            <li class:fail={!k.met} title={k.detail}>{k.id} {k.met ? '✓' : '✗'}</li>
          {/each}
          {#if c.constitutionCheck !== null}
            <li class:fail={!c.constitutionCheck}>Constitution Check {c.constitutionCheck ? '✓' : '✗'}</li>
          {/if}
        </ul>

        {#if list.length}
          <ul class="issues" aria-label="Issues">
            {#each list as text (text)}
              <li><button type="button" onclick={() => onopen(c.id)}>{text}</button></li>
            {/each}
          </ul>
        {:else}
          <p class="ok">No issues</p>
        {/if}
      </article>
    {/each}
  </div>
</div>

<style>
  .bar-top {
    display: flex;
    gap: 1rem;
    align-items: flex-start;
    justify-content: space-between;
    margin-bottom: 0.6rem;
  }
  .hint {
    color: var(--muted);
    font-size: 0.78rem;
    margin: 0;
    max-width: 52rem;
  }
  .order {
    display: inline-flex;
    gap: 0.4rem;
    align-items: center;
    font-size: 0.82rem;
    font-weight: 600;
    flex: none;
  }
  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(17rem, 1fr));
    gap: 0.75rem;
  }
  article {
    border: 1px solid var(--border);
    border-radius: 10px;
    background: var(--surface);
    padding: 0.6rem 0.75rem 0.7rem;
    display: grid;
    gap: 0.45rem;
    align-content: start;
  }
  article.attention {
    border-top: 3px solid var(--warn);
  }
  header {
    display: flex;
    gap: 0.5rem;
    align-items: flex-start;
    justify-content: space-between;
  }
  .title {
    background: none;
    border: none;
    padding: 0;
    text-align: left;
    font: inherit;
    font-weight: 600;
    font-size: 0.9rem;
    color: var(--fg);
    cursor: pointer;
  }
  .title:hover {
    color: var(--accent);
  }
  .id {
    font-family: var(--mono);
    color: var(--muted);
    margin-right: 0.2rem;
  }
  .count {
    flex: none;
    font-size: 0.72rem;
    padding: 0.05rem 0.45rem;
    border-radius: 999px;
    background: var(--inferred-soft);
    color: var(--warn);
  }
  .count.none {
    background: var(--surface-2);
    color: var(--ok);
  }
  .counts {
    margin: 0;
    font-size: 0.76rem;
    color: var(--muted);
  }
  .bars {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: 0.25rem 0.6rem;
    margin: 0;
    font-size: 0.76rem;
    align-items: center;
  }
  dt {
    color: var(--muted);
  }
  dd {
    margin: 0;
    display: flex;
    gap: 0.4rem;
    align-items: center;
  }
  .meter {
    flex: 1;
    height: 0.55rem;
    border-radius: 999px;
    background: var(--surface-2);
    display: flex;
    overflow: hidden;
  }
  .meter.empty {
    background: repeating-linear-gradient(45deg, var(--surface-2) 0 4px, transparent 4px 8px);
  }
  .seg.explicit {
    background: var(--accent);
  }
  .seg.derived {
    background: var(--muted);
  }
  .seg.inferred {
    background: var(--inferred);
  }
  .seg.plain {
    background: var(--accent);
  }
  .seg.done {
    background: var(--ok);
  }
  .value {
    flex: 0 0 2.6rem;
    text-align: right;
    font-family: var(--mono);
    font-size: 0.72rem;
  }
  .checks,
  .issues {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-wrap: wrap;
    gap: 0.25rem;
    font-size: 0.72rem;
  }
  .checks li {
    padding: 0 0.4rem;
    border-radius: 4px;
    background: var(--surface-2);
    color: var(--ok);
  }
  .checks li.fail {
    color: var(--danger);
  }
  .issues button {
    background: var(--inferred-soft);
    border: none;
    border-radius: 4px;
    padding: 0.05rem 0.4rem;
    font: inherit;
    color: var(--warn);
    cursor: pointer;
  }
  .ok {
    margin: 0;
    font-size: 0.74rem;
    color: var(--ok);
  }
</style>
