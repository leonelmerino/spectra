<script lang="ts">
  import type { FlowNode, SpecFlow } from '@spectra/core';

  interface Props {
    flow: SpecFlow;
    depth: number;
    ondepth: (depth: number) => void;
    /** Opens a node in the dashboard: filters a feature, selects a principle or story, or zooms into a folder */
    onopen: (node: FlowNode) => void;
  }
  let { flow, depth, ondepth, onopen }: Props = $props();

  let measured = $state(0);
  let picked = $state<string | null>(null);

  const COLUMNS = ['Principles', 'Features', 'Stories', 'Code folders'];
  const PAD = 8;
  const NODE_W = 12;
  const LABEL_W = 230;
  const GAP = 8;
  const MAX_LABEL = 34;
  /** Room above the first node, so its label is not clipped */
  const TOP = 8;

  const W = $derived(Math.max(760, measured || 1100));
  const colX = (c: number) => PAD + (c * (W - 2 * PAD - NODE_W - LABEL_W)) / 3;

  const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;
  const short = (s: string) => (s.length > MAX_LABEL ? `${s.slice(0, MAX_LABEL - 1)}…` : s);
  const key = (l: { source: string; target: string }) => `${l.source}>${l.target}`;

  const layout = $derived.by(() => {
    const inSum = new Map<string, number>();
    const outSum = new Map<string, number>();
    for (const l of flow.links) {
      outSum.set(l.source, (outSum.get(l.source) ?? 0) + l.value);
      inSum.set(l.target, (inSum.get(l.target) ?? 0) + l.value);
    }
    const value = (id: string) => Math.max(inSum.get(id) ?? 0, outSum.get(id) ?? 0);
    const cols = [0, 1, 2, 3].map((c) => flow.nodes.filter((n) => n.column === c));
    const maxCount = Math.max(1, ...cols.map((c) => c.length));
    const H = Math.min(2400, Math.max(420, maxCount * 20)) + 2 * TOP;
    const k = Math.min(...cols.filter((c) => c.length).map((c) => (H - 2 * TOP - (c.length - 1) * GAP) / Math.max(1, c.reduce((s, n) => s + value(n.id), 0))));
    const pos = new Map<string, { x: number; y: number; h: number; v: number }>();
    for (const [c, col] of cols.entries()) {
      let y = TOP;
      for (const n of col) {
        const h = Math.max(3, value(n.id) * k);
        pos.set(n.id, { x: colX(c), y, h, v: value(n.id) });
        y += h + GAP;
      }
    }
    // Bands: sorted at each node by the other end's position, so they do not cross inside a node.
    const outOff = new Map<string, number>();
    const inOff = new Map<string, number>();
    const sorted = [...flow.links].sort((a, b) => pos.get(a.source)!.y - pos.get(b.source)!.y || pos.get(a.target)!.y - pos.get(b.target)!.y);
    const bands = sorted.map((l) => {
      const s = pos.get(l.source)!;
      const t = pos.get(l.target)!;
      const w = Math.max(1, l.value * k);
      const sy = s.y + (outOff.get(l.source) ?? 0) + w / 2;
      const ty = t.y + (inOff.get(l.target) ?? 0) + w / 2;
      outOff.set(l.source, (outOff.get(l.source) ?? 0) + w);
      inOff.set(l.target, (inOff.get(l.target) ?? 0) + w);
      const x1 = s.x + NODE_W;
      const x2 = t.x;
      const mid = (x1 + x2) / 2;
      return { ...l, w, d: `M ${x1} ${sy} C ${mid} ${sy}, ${mid} ${ty}, ${x2} ${ty}` };
    });
    return { pos, bands, H };
  });

  const byId = $derived(new Map(flow.nodes.map((n) => [n.id, n])));

  /** Links reachable from the picked node, downstream and upstream */
  const lit = $derived.by(() => {
    if (!picked) return null;
    const out = new Set<string>();
    const walk = (start: string, dir: 'down' | 'up') => {
      const queue = [start];
      const seen = new Set(queue);
      while (queue.length) {
        const id = queue.shift()!;
        for (const l of flow.links) {
          const [from, to] = dir === 'down' ? [l.source, l.target] : [l.target, l.source];
          if (from !== id) continue;
          out.add(key(l));
          if (!seen.has(to)) {
            seen.add(to);
            queue.push(to);
          }
        }
      }
    };
    walk(picked, 'down');
    walk(picked, 'up');
    return out;
  });

  const pickedNode = $derived(picked ? (byId.get(picked) ?? null) : null);
  const incoming = $derived(picked ? flow.links.filter((l) => l.target === picked) : []);
  const outgoing = $derived(picked ? flow.links.filter((l) => l.source === picked) : []);
  const pick = (id: string) => (picked = picked === id ? null : id);
</script>

<div class="flow">
  <div class="top">
    <p class="hint">
      From intent to code: principles flow into the features whose plans cite them, features into their stories (with the requirements under
      each), and stories into the code folders their files live in. Band width is the number of distinct files. Click a node to follow its
      flow. Follows the Feature and <em>Show links</em> filters.
    </p>
    <label class="depth">
      Folder depth
      <select value={String(depth)} onchange={(e) => ondepth(Number(e.currentTarget.value))}>
        <option value="1">1</option>
        <option value="2">2</option>
        <option value="3">3</option>
      </select>
    </label>
  </div>

  {#if !flow.links.length}
    <p class="muted">Nothing flows into code with the current filters.</p>
  {:else}
    <div class="body">
      <div class="chart" bind:clientWidth={measured}>
        <div class="heads" aria-hidden="true">
          {#each COLUMNS as name, c (name)}<span style={`left:${colX(c)}px`}>{name}</span>{/each}
        </div>
        <svg width={W} height={layout.H} viewBox={`0 0 ${W} ${layout.H}`} role="group" aria-label="Specification flow">
          {#each layout.bands as b (key(b))}
            <path
              class="band"
              class:lit={lit?.has(key(b))}
              class:faded={lit !== null && !lit.has(key(b))}
              data-link={key(b)}
              d={b.d}
              stroke-width={b.w}
              fill="none"
            >
              <title>{byId.get(b.source)?.label} → {byId.get(b.target)?.label}: {plural(b.value, 'file')}</title>
            </path>
          {/each}
          {#each flow.nodes as n (n.id)}
            {@const p = layout.pos.get(n.id)!}
            <g
              class={`node ${n.kind}`}
              class:sel={picked === n.id}
              role="button"
              tabindex="0"
              aria-label={`${n.label} · ${plural(p.v, 'file')}`}
              onclick={() => pick(n.id)}
              onkeydown={(e) => e.key === 'Enter' && pick(n.id)}
            >
              <title>{n.title} · {plural(p.v, 'file')}</title>
              <rect x={p.x} y={p.y} width={NODE_W} height={p.h} rx="2" />
              <text x={p.x + NODE_W + 4} y={p.y + p.h / 2} dominant-baseline="middle">{short(n.label)}</text>
            </g>
          {/each}
        </svg>
      </div>

      {#if pickedNode}
        <section class="side" aria-label={`Flow of ${pickedNode.label}`}>
          <h4>{pickedNode.title}</h4>
          <button type="button" class="open" onclick={() => onopen(pickedNode)}>Open in dashboard</button>
          {#if incoming.length}
            <h5>From</h5>
            <ul>
              {#each incoming as l (key(l))}<li><span>{byId.get(l.source)?.label}</span><span class="n">{l.value}</span></li>{/each}
            </ul>
          {/if}
          {#if outgoing.length}
            <h5>To</h5>
            <ul>
              {#each outgoing as l (key(l))}<li><span>{byId.get(l.target)?.label}</span><span class="n">{l.value}</span></li>{/each}
            </ul>
          {/if}
          <button type="button" class="secondary" onclick={() => (picked = null)}>Clear</button>
        </section>
      {/if}
    </div>
  {/if}
</div>

<style>
  .flow {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 0.5rem;
    font-size: 0.8rem;
  }
  .top {
    display: flex;
    gap: 1rem;
    align-items: flex-start;
    justify-content: space-between;
  }
  .hint,
  .muted {
    color: var(--muted);
    margin: 0;
    font-size: 0.76rem;
    max-width: 60rem;
  }
  .depth {
    flex: none;
    display: inline-flex;
    gap: 0.4rem;
    align-items: center;
    font-weight: 600;
  }
  .body {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 1rem;
    align-items: start;
  }
  .chart {
    min-width: 0;
    max-height: 75vh;
    overflow: auto;
  }
  .heads {
    position: relative;
    height: 1.2rem;
  }
  .heads span {
    position: absolute;
    top: 0;
    font-size: 0.72rem;
    font-weight: 600;
    color: var(--muted);
    white-space: nowrap;
  }
  svg {
    display: block;
  }
  .band {
    stroke: var(--inferred);
    stroke-opacity: 0.25;
  }
  .band.lit {
    stroke-opacity: 0.6;
  }
  .band.faded {
    stroke-opacity: 0.05;
  }
  .node {
    cursor: pointer;
    outline: none;
  }
  .node rect {
    fill: var(--muted);
  }
  .node.principle rect {
    fill: var(--ok);
  }
  .node.feature rect {
    fill: var(--accent);
  }
  .node.group rect {
    fill: var(--fg);
  }
  .node.folder rect {
    fill: var(--inferred);
  }
  .node.sel rect,
  .node:focus-visible rect {
    stroke: var(--fg);
    stroke-width: 2;
  }
  .node text {
    font-size: 11px;
    fill: var(--fg);
  }
  .side {
    width: 17rem;
    display: grid;
    gap: 0.35rem;
    align-content: start;
    border-left: 1px solid var(--border);
    padding-left: 0.8rem;
  }
  h4 {
    margin: 0;
    font-size: 0.86rem;
  }
  h5 {
    margin: 0.3rem 0 0;
    font-size: 0.74rem;
    color: var(--muted);
  }
  ul {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 0.1rem;
    max-height: 18rem;
    overflow: auto;
  }
  li {
    display: flex;
    justify-content: space-between;
    gap: 0.5rem;
    font-size: 0.76rem;
  }
  li span:first-child {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .n {
    flex: none;
    font-family: var(--mono);
    color: var(--muted);
  }
  .open {
    justify-self: start;
  }
</style>
