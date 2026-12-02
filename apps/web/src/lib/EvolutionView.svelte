<script lang="ts">
  import type { SpecEvolution } from '@spectra/core';
  import ViewButton from './ViewButton.svelte';

  interface Props {
    view: SpecEvolution;
    width?: number;
    onselectfile: (fileId: string) => void;
    onselecttask: (taskId: string) => void;
    onview?: (path: string) => void;
  }
  let { view, width = 0, onselectfile, onselecttask, onview }: Props = $props();

  let measured = $state(0);
  let picked = $state<{ kind: 'feature'; id: string } | { kind: 'arc'; from: string; to: string } | null>(null);

  const W = $derived(Math.max(480, width || measured || 900));
  const H = 340;
  const PAD = 24;
  const ARC_BASE = 110;
  const AXIS = 210;
  const UP = 95;
  const DOWN = 60;

  const n = $derived(view.features.length);
  const step = $derived((W - 2 * PAD) / Math.max(1, n));
  const xOf = $derived(new Map(view.features.map((f, i) => [f.id, PAD + i * step + step / 2])));
  const maxIntro = $derived(Math.max(1, ...view.features.map((f) => f.introduced.length)));
  const maxMod = $derived(Math.max(1, ...view.features.map((f) => f.modified.length)));
  const maxAbsent = $derived(Math.max(1, ...view.features.map((f) => f.absent.length)));
  const maxArc = $derived(Math.max(1, ...view.arcs.map((a) => a.files.length)));
  const barW = $derived(Math.max(6, Math.min(28, step * 0.45)));

  const plural = (k: number, w: string) => `${k} ${w}${k === 1 ? '' : 's'}`;
  const path = (id: string) => id.slice('file:'.length);
  const local = (id: string) => id.slice(id.indexOf('/') + 1);
  const arcPath = (from: string, to: string) => {
    const x1 = xOf.get(from)!;
    const x2 = xOf.get(to)!;
    const r = (x2 - x1) / 2;
    return `M ${x1} ${ARC_BASE} A ${r} ${Math.min(r, ARC_BASE - 12)} 0 0 1 ${x2} ${ARC_BASE}`;
  };
  const isPickedArc = (from: string, to: string) => picked?.kind === 'arc' && picked.from === from && picked.to === to;
  const pickedFeature = $derived.by(() => {
    const p = picked;
    return p && p.kind === 'feature' ? (view.features.find((f) => f.id === p.id) ?? null) : null;
  });
  const pickedArc = $derived(picked?.kind === 'arc' ? view.arcs.find((a) => isPickedArc(a.from, a.to)) ?? null : null);
  const touchesPicked = (from: string, to: string) => picked?.kind === 'feature' && (picked.id === from || picked.id === to);
</script>

<div class="evo">
  <div class="chart" bind:clientWidth={measured}>
    <p class="hint">
      Features in the order they were built. Above the axis, the files each one introduces; below, the files of earlier features it
      modifies; the gray mark, paths its tasks name that are absent now. Arcs go from the feature that introduced files to the later
      ones that changed them. Uses explicit links only (the files tasks name); the provenance filter does not apply.
    </p>
    {#if n < 2}<p class="muted">Only one feature: no arcs to draw.</p>{/if}
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="group" aria-label="Specification evolution">
      <line class="axis" x1={PAD} x2={W - PAD} y1={AXIS} y2={AXIS} />
      {#each view.arcs as a (`${a.from}>${a.to}`)}
        {@const label = `${a.from} → ${a.to}: ${plural(a.files.length, 'file')}`}
        <g
          role="button"
          tabindex="0"
          class="arc"
          class:sel={isPickedArc(a.from, a.to)}
          class:near={touchesPicked(a.from, a.to)}
          aria-label={label}
          onclick={() => (picked = { kind: 'arc', from: a.from, to: a.to })}
          onkeydown={(e) => e.key === 'Enter' && (picked = { kind: 'arc', from: a.from, to: a.to })}
        >
          <title>{label}</title>
          <path class="grab" d={arcPath(a.from, a.to)} fill="none" stroke-width="14" />
          <path class="line" d={arcPath(a.from, a.to)} fill="none" stroke-width={1 + (6 * a.files.length) / maxArc} />
        </g>
      {/each}
      {#each view.features as f (f.id)}
        {@const x = xOf.get(f.id)!}
        {@const up = (UP * f.introduced.length) / maxIntro}
        {@const down = (DOWN * f.modified.length) / maxMod}
        {@const r = f.absent.length ? 3 + (7 * Math.sqrt(f.absent.length)) / Math.sqrt(maxAbsent) : 0}
        {@const label = `${f.id} ${f.title}: ${f.introduced.length} introduced, ${f.modified.length} modified, ${f.absent.length} absent now`}
        <g
          role="button"
          tabindex="0"
          class="feature"
          class:sel={picked?.kind === 'feature' && picked.id === f.id}
          aria-label={label}
          onclick={() => (picked = { kind: 'feature', id: f.id })}
          onkeydown={(e) => e.key === 'Enter' && (picked = { kind: 'feature', id: f.id })}
        >
          <title>{label} · tasks {f.tasks.done}/{f.tasks.total} done</title>
          <rect class="hit" x={x - step / 2} y={ARC_BASE} width={step} height={H - ARC_BASE} />
          <rect class="intro" x={x - barW / 2} y={AXIS - up} width={barW} height={up} />
          <rect class="mod" x={x - barW / 2} y={AXIS} width={barW} height={down} />
          {#if f.introduced.length}<text class="count" x={x} y={AXIS - up - 4} text-anchor="middle">{f.introduced.length}</text>{/if}
          {#if f.modified.length}<text class="count" x={x} y={AXIS + down + 12} text-anchor="middle">{f.modified.length}</text>{/if}
          {#if r}<circle class="absent" cx={x} cy={AXIS + DOWN + 30} {r} />{/if}
          <text class="id" x={x} y={H - 8} text-anchor="middle">{f.id}</text>
        </g>
      {/each}
    </svg>
    <p class="legend" aria-hidden="true">
      <span class="sw intro"></span> introduced <span class="sw mod"></span> modified from earlier features
      <span class="sw absent"></span> absent now <span class="sw arc"></span> files carried from one feature to a later one
    </p>
  </div>

  <div class="side">
    {#if pickedFeature}
      {@const f = pickedFeature}
      <section aria-label={`Feature ${f.id}`}>
        <h4>{f.id} {f.title}</h4>
        <p class="muted">Tasks {f.tasks.done} of {f.tasks.total} done</p>
        <h5>Introduced ({f.introduced.length})</h5>
        <ul>
          {#each f.introduced as x (x.file)}
            <li>
              <button type="button" class="file" aria-label={path(x.file)} onclick={() => onselectfile(x.file)}>{path(x.file)}</button>
              {#if onview}<ViewButton path={path(x.file)} {onview} />{/if}
              {#each x.laterBy as id (id)}<span class="chip">then {id}</span>{/each}
            </li>
          {/each}
        </ul>
        <h5>Modified ({f.modified.length})</h5>
        <ul>
          {#each f.modified as x (x.file)}
            <li>
              <button type="button" class="file" aria-label={path(x.file)} onclick={() => onselectfile(x.file)}>{path(x.file)}</button>
              {#if onview}<ViewButton path={path(x.file)} {onview} />{/if}
              <span class="chip">from {x.from}</span>
            </li>
          {/each}
        </ul>
        <h5>Absent now ({f.absent.length})</h5>
        <ul>
          {#each f.absent as x, i (i)}
            {@const name = `${x.path} — ${local(x.taskId)}`}
            <li><button type="button" class="file absent-path" aria-label={name} onclick={() => onselecttask(x.taskId)}>{name}</button></li>
          {/each}
        </ul>
      </section>
    {:else if pickedArc}
      <section aria-label={`${pickedArc.from} → ${pickedArc.to}`}>
        <h4>{pickedArc.from} → {pickedArc.to} ({pickedArc.files.length})</h4>
        <p class="muted">Files {pickedArc.from} introduced that {pickedArc.to} changed.</p>
        <ul>
          {#each pickedArc.files as file (file)}
            <li>
              <button type="button" class="file" aria-label={path(file)} onclick={() => onselectfile(file)}>{path(file)}</button>
              {#if onview}<ViewButton path={path(file)} {onview} />{/if}
            </li>
          {/each}
        </ul>
      </section>
    {:else}
      <p class="muted">Select a feature or an arc.</p>
    {/if}
  </div>
</div>

<style>
  .evo {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(16rem, 22rem);
    gap: 1rem;
    align-items: start;
  }
  @media (max-width: 1000px) {
    .evo {
      grid-template-columns: minmax(0, 1fr);
    }
  }
  .chart {
    min-width: 0;
    overflow: hidden;
  }
  svg {
    display: block;
  }
  .hint,
  .muted,
  .legend {
    color: var(--muted);
    font-size: 0.78rem;
    margin: 0 0 0.5rem;
  }
  .axis {
    stroke: var(--border);
  }
  .arc .grab {
    stroke: transparent;
    pointer-events: stroke;
    cursor: pointer;
  }
  .arc .line {
    stroke: var(--inferred);
    opacity: 0.45;
    pointer-events: none;
  }
  .arc:hover .line,
  .arc.near .line {
    opacity: 0.8;
  }
  .arc.sel .line {
    opacity: 1;
    stroke: var(--fg);
  }
  .feature {
    cursor: pointer;
    outline: none;
  }
  .hit {
    fill: transparent;
  }
  .feature:hover .hit,
  .feature.sel .hit {
    fill: var(--surface-2);
  }
  .intro {
    fill: var(--accent);
  }
  .mod {
    fill: var(--inferred);
  }
  .absent {
    fill: var(--muted);
    opacity: 0.6;
  }
  .count,
  .id {
    font-size: 11px;
    font-family: var(--mono);
    fill: var(--fg);
  }
  .id {
    fill: var(--muted);
  }
  .sw {
    display: inline-block;
    width: 0.7rem;
    height: 0.7rem;
    border-radius: 2px;
    vertical-align: middle;
    margin-left: 0.5rem;
  }
  .sw.intro {
    background: var(--accent);
  }
  .sw.mod {
    background: var(--inferred);
  }
  .sw.absent {
    background: var(--muted);
    border-radius: 50%;
  }
  .sw.arc {
    height: 0;
    border-top: 3px solid var(--inferred);
  }
  .side {
    min-width: 0;
    font-size: 0.8rem;
  }
  h4 {
    margin: 0 0 0.2rem;
    font-size: 0.9rem;
  }
  h5 {
    margin: 0.6rem 0 0.2rem;
    font-size: 0.78rem;
  }
  ul {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: 0.15rem;
    max-height: 14rem;
    overflow: auto;
  }
  li {
    display: flex;
    flex-wrap: wrap;
    gap: 0.2rem 0.4rem;
    align-items: baseline;
  }
  .file {
    background: none;
    border: none;
    padding: 0;
    color: var(--accent);
    font-family: var(--mono);
    font-size: 0.74rem;
    text-align: left;
    cursor: pointer;
    overflow-wrap: anywhere;
  }
  .absent-path {
    color: var(--warn);
  }
  .chip {
    font-family: var(--mono);
    font-size: 0.66rem;
    padding: 0 0.3rem;
    border-radius: 999px;
    background: var(--surface-2);
    color: var(--muted);
  }
</style>
