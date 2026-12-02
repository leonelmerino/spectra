<script lang="ts">
  import type { ConfidenceView } from '@spectra/core';

  interface Props {
    view: ConfidenceView;
    /** The lowest threshold: θ, below which no inferred link is stored */
    min: number;
    onthreshold: (t: number) => void;
    /** Opens a spec item selected in the dashboard */
    onselect: (elementId: string) => void;
    /** Opens a file selected in the dashboard */
    onselectfile: (fileId: string) => void;
  }
  let { view, min, onthreshold, onselect, onselectfile }: Props = $props();

  const LIMIT = 40;
  const f2 = (x: number) => x.toFixed(2);
  const bins = $derived(view.bins.filter((b) => Math.round(b.from * 100) >= Math.round(min * 100) - 4));
  const top = $derived(Math.max(1, ...bins.map((b) => b.kept + b.dropped)));
  const pct = $derived(view.total ? Math.round((100 * view.kept) / view.total) : 0);
  const raised = $derived(Math.round(view.threshold * 100) > Math.round(min * 100));
</script>

<div class="confidence">
  <p class="hint">
    Inferred links are guesses from shared names, each with a confidence. Links are stored from θ = {f2(min)} up. Raise the minimum to see what
    a stricter bar keeps and what it costs; the minimum applies to every view until you reset it.
  </p>

  {#if view.total === 0}
    <p class="muted">No inferred links with the current filters.</p>
  {/if}

  <div class="controls">
    <label>
      Minimum confidence
      <input
        type="range"
        aria-label="Minimum confidence"
        min={min}
        max="1"
        step="0.05"
        value={view.threshold}
        disabled={view.total === 0}
        oninput={(e) => onthreshold(Number(e.currentTarget.value))}
      />
      <output>{f2(view.threshold)}</output>
    </label>
    {#if raised}
      <button type="button" class="secondary" onclick={() => onthreshold(min)}>Reset to {f2(min)}</button>
    {/if}
    {#if view.total}
      <p class="counts">{view.kept} of {view.total} inferred links kept ({pct}%) · {view.dropped} dropped</p>
    {/if}
  </div>

  <div class="chart" role="group" aria-label="Confidence of inferred links">
    {#each bins as b (b.from)}
      {@const label = `${f2(b.from)}–${f2(b.to)}: ${b.kept} kept, ${b.dropped} dropped`}
      <div class="col" role="img" aria-label={label} title={label}>
        <div class="stack" style={`height:${(100 * (b.kept + b.dropped)) / top}%`}>
          {#if b.dropped}<span class="dropped" style={`flex:${b.dropped}`}></span>{/if}
          {#if b.kept}<span class="kept" style={`flex:${b.kept}`}></span>{/if}
        </div>
        <span class="tick">{f2(b.from)}</span>
      </div>
    {/each}
  </div>
  <p class="legend" aria-hidden="true"><span class="sw kept"></span> kept <span class="sw dropped"></span> dropped at {f2(view.threshold)}</p>

  <div class="lists">
    <section aria-label="Would lose all their code">
      <h4>Would lose all their code ({view.losing.length})</h4>
      {#if view.losing.length}
        <ul>
          {#each view.losing.slice(0, LIMIT) as i (i.id)}
            <li>
              <button type="button" aria-label={`${i.id} ${i.text}`} title={i.text} onclick={() => onselect(i.id)}>
                <span class="mono">{i.id}</span>
                {i.text}
              </button>
            </li>
          {/each}
        </ul>
        {#if view.losing.length > LIMIT}<p class="muted">and {view.losing.length - LIMIT} more</p>{/if}
      {:else}
        <p class="muted">None: every item keeps some code.</p>
      {/if}
    </section>
    <section aria-label="No specification would reach">
      <h4>Files no specification would reach ({view.unreached.length})</h4>
      {#if view.unreached.length}
        <ul>
          {#each view.unreached.slice(0, LIMIT) as f (f)}
            <li><button type="button" class="mono" onclick={() => onselectfile(f)}>{f.slice('file:'.length)}</button></li>
          {/each}
        </ul>
        {#if view.unreached.length > LIMIT}<p class="muted">and {view.unreached.length - LIMIT} more</p>{/if}
      {:else}
        <p class="muted">None.</p>
      {/if}
    </section>
  </div>
</div>

<style>
  .confidence {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 0.6rem;
    font-size: 0.8rem;
  }
  .hint,
  .muted,
  .legend {
    color: var(--muted);
    margin: 0;
    font-size: 0.76rem;
  }
  .controls {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem 1rem;
    align-items: center;
  }
  .controls label {
    display: inline-flex;
    gap: 0.5rem;
    align-items: center;
    font-weight: 600;
  }
  input[type='range'] {
    width: 16rem;
  }
  output {
    font-family: var(--mono);
    min-width: 2.5rem;
  }
  .counts {
    margin: 0;
  }
  .chart {
    display: flex;
    align-items: flex-end;
    gap: 0.3rem;
    height: 11rem;
    padding: 0.3rem 0;
    border-bottom: 1px solid var(--border);
  }
  .col {
    flex: 1;
    height: 100%;
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    align-items: stretch;
    min-width: 0;
    position: relative;
  }
  .stack {
    display: flex;
    flex-direction: column;
    border-radius: 3px 3px 0 0;
    overflow: hidden;
    min-height: 0;
  }
  .kept {
    background: var(--inferred);
  }
  .dropped {
    background: repeating-linear-gradient(45deg, var(--border) 0 3px, var(--surface-2) 3px 6px);
  }
  .tick {
    position: absolute;
    bottom: -1.2rem;
    left: 0;
    right: 0;
    text-align: center;
    font-family: var(--mono);
    font-size: 0.64rem;
    color: var(--muted);
  }
  .legend {
    margin-top: 1rem;
  }
  .sw {
    display: inline-block;
    width: 0.7rem;
    height: 0.7rem;
    vertical-align: middle;
    border-radius: 2px;
    margin-left: 0.4rem;
  }
  .sw.kept {
    background: var(--inferred);
  }
  .sw.dropped {
    background: repeating-linear-gradient(45deg, var(--border) 0 3px, var(--surface-2) 3px 6px);
  }
  .lists {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: 1rem;
  }
  h4 {
    margin: 0 0 0.3rem;
    font-size: 0.82rem;
  }
  ul {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: 0.15rem;
    max-height: 18rem;
    overflow: auto;
  }
  li {
    min-width: 0;
  }
  li button {
    display: block;
    background: none;
    border: none;
    padding: 0;
    font: inherit;
    font-size: 0.76rem;
    text-align: left;
    color: var(--accent);
    cursor: pointer;
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .mono {
    font-family: var(--mono);
  }
</style>
