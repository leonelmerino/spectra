<script lang="ts">
  import type { DepNode, DependencyView, Related, Selection } from '@spectra/core';

  interface Props {
    view: DependencyView;
    related: Related | null;
    selected: string | null;
    width?: number;
    height?: number;
    onopen: (path: string) => void;
    onselect: (sel: Selection) => void;
    /** Double-click on a file opens it in the source viewer (006) */
    onview?: (path: string) => void;
  }
  let { view, related, selected, width = 0, height = 360, onopen, onselect, onview }: Props = $props();

  let measured = $state(0);
  let hovered = $state<string | null>(null);
  const W = $derived(width || measured || 800);
  const NODE_H = 24;
  const PAD = 18;

  const perLevel = $derived.by(() => {
    const counts = new Map<number, number>();
    for (const n of view.nodes) counts.set(n.level, (counts.get(n.level) ?? 0) + 1);
    return counts;
  });
  const rowH = $derived(view.levels ? (height - 2 * PAD) / view.levels : 0);
  const pos = $derived(
    new Map(
      view.nodes.map((n) => {
        const k = perLevel.get(n.level)!;
        const x = (W * (n.order + 1)) / (k + 1);
        const y = PAD + (view.levels - 1 - n.level) * rowH + rowH / 2;
        return [n.id, { x, y, w: Math.max(28, Math.min(170, W / (k + 1) - 8)) }];
      }),
    ),
  );

  const isFile = (n: DepNode) => n.kind === 'file' || (n.kind === 'outside' && /\.\w+$/.test(n.name));
  const dirOf = (p: string) => (p.includes('/') ? p.slice(0, p.lastIndexOf('/')) : '');
  const label = (n: DepNode) => {
    if (n.kind === 'other') return `${n.name} · level ${n.level}`;
    if (n.kind === 'outside') return `outside ${n.path}${isFile(n) ? '' : '/'} · level ${n.level}`;
    return `${n.path}${n.kind === 'folder' ? '/' : ''} · level ${n.level} · ${n.lines} lines`;
  };
  const CHAR_W = 6.7;
  /** The node's name, cut to fit its box so labels never spill over neighbors. */
  const shown = (n: DepNode, w: number) => {
    const full = n.kind === 'other' ? n.name : `${n.name}${isFile(n) ? '' : '/'}`;
    const max = Math.max(1, Math.floor((w - 10) / CHAR_W));
    return full.length <= max ? full : `${full.slice(0, Math.max(1, max - 1))}…`;
  };

  const relatedDirs = $derived.by(() => {
    const dirs = new Set<string>();
    for (const f of related?.files ?? []) {
      const parts = f.slice(5).split('/');
      for (let i = 1; i <= parts.length; i++) dirs.add(parts.slice(0, i).join('/'));
    }
    return dirs;
  });
  const isHl = (n: DepNode) => related !== null && n.kind !== 'other' && relatedDirs.has(n.path);
  const isSel = (n: DepNode) => selected !== null && (selected === n.path || selected === `file:${n.path}`);

  function select(n: DepNode) {
    if (n.kind === 'other') return;
    onselect(isFile(n) ? { kind: 'file', id: `file:${n.path}` } : { kind: 'folder', id: n.path });
  }
  function open(n: DepNode) {
    if (isFile(n) && n.kind !== 'outside') onview?.(n.path);
    else if (n.kind === 'folder') onopen(n.path);
    else if (n.kind === 'outside') onopen(isFile(n) ? dirOf(n.path) : n.path);
  }

  function edgePath(fromId: string, toId: string): string {
    const a = pos.get(fromId)!;
    const b = pos.get(toId)!;
    if (Math.abs(a.y - b.y) < 1) {
      const top = a.y - NODE_H / 2;
      return `M ${a.x} ${top} Q ${(a.x + b.x) / 2} ${top - rowH * 0.45} ${b.x} ${top}`;
    }
    const down = a.y < b.y;
    const y1 = a.y + (down ? NODE_H / 2 : -NODE_H / 2);
    const y2 = b.y + (down ? -NODE_H / 2 : NODE_H / 2);
    const mid = (y1 + y2) / 2;
    return `M ${a.x} ${y1} C ${a.x} ${mid}, ${b.x} ${mid}, ${b.x} ${y2}`;
  }
</script>

<div class="wrap" bind:clientWidth={measured}>
  {#if view.nodes.length === 0}
    <p class="empty">No code in this folder.</p>
  {:else}
    <svg width={W} {height} viewBox={`0 0 ${W} ${height}`} role="group" aria-label="Dependency graph">
      <defs>
        <marker id="dep-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M1 1L9 5L1 9" fill="none" stroke="context-stroke" stroke-width="1.5" />
        </marker>
      </defs>
      {#each view.edges as e (`${e.from}>${e.to}`)}
        <path
          class="edge"
          class:cycle={e.cycle}
          class:hot={hovered !== null && (e.from === hovered || e.to === hovered)}
          data-from={e.from}
          data-to={e.to}
          d={edgePath(e.from, e.to)}
          fill="none"
          stroke-width={String(Math.min(4, 1 + Math.log2(e.count)))}
          marker-end="url(#dep-arrow)"
        >
          <title>{e.from.replace(/^\w+:/, '')} → {e.to.replace(/^\w+:/, '')} ({e.count})</title>
        </path>
      {/each}
      {#each view.nodes as n (n.id)}
        {@const p = pos.get(n.id)!}
        <g
          role="button"
          tabindex="0"
          class={`node ${n.kind}`}
          class:cycle={n.cycle}
          class:hl={isHl(n)}
          class:dim={related !== null && !isHl(n)}
          class:sel={isSel(n)}
          aria-label={label(n)}
          data-level={n.level}
          data-x={p.x}
          data-y={p.y}
          transform={`translate(${p.x - p.w / 2}, ${p.y - NODE_H / 2})`}
          onclick={() => select(n)}
          ondblclick={() => open(n)}
          onkeydown={(ev) => {
            if (ev.key === 'Enter') open(n);
            else if (ev.key === ' ') select(n);
          }}
          onmouseenter={() => (hovered = n.id)}
          onmouseleave={() => (hovered = null)}
          onfocus={() => (hovered = n.id)}
          onblur={() => (hovered = null)}
        >
          <title>{label(n)}</title>
          <rect width={p.w} height={NODE_H} rx="5" />
          <text x="5" y={NODE_H / 2} dominant-baseline="central">{shown(n, p.w)}</text>
        </g>
      {/each}
    </svg>
    {#if view.edges.length === 0}
      <p class="empty">No dependencies found here. Spectra reads dependencies of JS/TS, Go and C# files.</p>
    {/if}
  {/if}
</div>

<style>
  .wrap {
    width: 100%;
    overflow: hidden;
  }
  svg {
    display: block;
  }
  .edge {
    stroke: var(--muted);
    opacity: 0.55;
  }
  .edge.cycle {
    stroke: var(--danger);
    stroke-dasharray: 4 3;
  }
  .edge.hot {
    stroke: var(--accent);
    opacity: 1;
  }
  .node {
    cursor: pointer;
    outline: none;
  }
  .node rect {
    fill: var(--surface-2);
    stroke: var(--border);
  }
  .node.folder rect {
    fill: var(--surface);
    stroke: var(--muted);
  }
  .node.outside rect,
  .node.other rect {
    fill: transparent;
    stroke: var(--muted);
    stroke-dasharray: 3 2;
  }
  .node.cycle rect {
    stroke: var(--danger);
  }
  .node.hl rect {
    fill: var(--accent-soft);
    stroke: var(--accent);
  }
  .node.dim {
    opacity: 0.35;
  }
  .node.sel rect,
  .node:focus-visible rect {
    stroke: var(--fg);
    stroke-width: 2;
  }
  .node:hover rect {
    stroke: var(--accent);
  }
  .node text {
    font-family: var(--mono);
    font-size: 11px;
    fill: var(--fg);
    pointer-events: none;
  }
  .empty {
    color: var(--muted);
    font-size: 0.82rem;
    margin: 0.5rem 0;
  }
</style>
