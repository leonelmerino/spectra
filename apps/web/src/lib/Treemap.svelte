<script lang="ts">
  import { findCodeNode, type CodeNode, type Related, type Selection } from '@spectra/core';
  import { hierarchy, treemap, treemapSquarify, type HierarchyRectangularNode } from 'd3-hierarchy';

  interface Props {
    root: CodeNode;
    focus: string;
    related: Related | null;
    selected: string | null;
    width?: number;
    height?: number;
    onfocus: (path: string) => void;
    onselect: (sel: Selection) => void;
    /** Double-click on a file opens it in the source viewer (006) */
    onview?: (path: string) => void;
  }
  let { root, focus, related, selected, width = 0, height = 440, onfocus, onselect, onview }: Props = $props();

  let measured = $state(0);
  const W = $derived(width || measured || 800);
  const focusNode = $derived(findCodeNode(root, focus) ?? root);

  const boxes = $derived.by(() => {
    const h = hierarchy<CodeNode>(focusNode, (d) => (d.kind === 'folder' ? d.children : undefined))
      .sum((d) => (d.kind === 'file' ? Math.max(d.lines, 1) : 0))
      .sort((a, b) => (b.value ?? 0) - (a.value ?? 0));
    treemap<CodeNode>()
      .tile(treemapSquarify)
      .size([W, height])
      .paddingOuter(2)
      .paddingInner(2)
      .paddingTop((d) => (d.depth === 1 ? 18 : d.depth === 2 && d.children && d.y1 - d.y0 > 40 ? 14 : 2))
      .round(true)(h);
    return (h as HierarchyRectangularNode<CodeNode>)
      .descendants()
      .filter((d) => d.depth === 1 || d.depth === 2 || (d.depth === 3 && d.x1 - d.x0 >= 4 && d.y1 - d.y0 >= 4));
  });

  const relatedDirs = $derived.by(() => {
    const dirs = new Set<string>();
    for (const f of related?.files ?? []) {
      const parts = f.slice('file:'.length).split('/');
      for (let i = 1; i < parts.length; i++) dirs.add(parts.slice(0, i).join('/'));
    }
    return dirs;
  });

  const STATE_TEXT = { explicit: 'explicit', derived: 'derived', inferred: 'inferred', none: 'no link' } as const;
  const label = (n: CodeNode) => `${n.kind === 'folder' ? `${n.path}/` : n.path} — ${n.lines} lines, ${STATE_TEXT[n.state]}`;
  const isHl = (n: CodeNode) =>
    related !== null && (n.kind === 'file' ? related.files.has(n.id) : relatedDirs.has(n.path) || selected === n.path);
  const isSelected = (n: CodeNode) => (n.kind === 'file' ? selected === n.id : selected === n.path);

  function choose(n: CodeNode) {
    if (n.kind === 'folder') {
      onfocus(n.path);
      onselect({ kind: 'folder', id: n.path });
    } else {
      onselect({ kind: 'file', id: n.id });
    }
  }

  const crumbs = $derived(focus === '' ? [] : focus.split('/').map((name, i, all) => ({ name, path: all.slice(0, i + 1).join('/') })));
</script>

<nav class="crumbs" aria-label="Code path">
  <button type="button" aria-label="Repository root" onclick={() => onfocus('')}>repository</button>
  {#each crumbs as c (c.path)}
    <span aria-hidden="true">/</span>
    <button type="button" aria-current={c.path === focus ? 'location' : undefined} onclick={() => onfocus(c.path)}>{c.name}</button>
  {/each}
</nav>

<div class="tm" bind:clientWidth={measured} style={`height:${height}px`}>
  {#each boxes as b (b.data.id)}
    {@const n = b.data}
    {@const w = b.x1 - b.x0}
    {@const h = b.y1 - b.y0}
    <button
      type="button"
      class={`box d${b.depth} ${n.kind} ${n.state}`}
      class:hl={isHl(n)}
      class:dim={related !== null && !isHl(n)}
      class:sel={isSelected(n)}
      style={`left:${b.x0}px;top:${b.y0}px;width:${w}px;height:${h}px`}
      aria-label={label(n)}
      title={label(n)}
      onclick={() => choose(n)}
      ondblclick={() => n.kind === 'file' && onview?.(n.path)}
    >
      {#if (b.depth === 1 && w > 30) || (b.depth === 2 && n.kind === 'folder' && w > 40 && h > 40) || (w > 46 && h > 16 && !(b.depth === 2 && n.kind === 'folder'))}
        <span class="name">{n.kind === 'folder' ? `${n.name}/` : n.name}</span>
      {/if}
    </button>
  {/each}
</div>

<style>
  .crumbs {
    display: flex;
    flex-wrap: wrap;
    gap: 0.25rem;
    align-items: center;
    font-family: var(--mono);
    font-size: 0.78rem;
    color: var(--muted);
    margin-bottom: 0.4rem;
  }
  .crumbs button {
    background: none;
    border: none;
    padding: 0.1rem 0.2rem;
    color: var(--accent);
    font: inherit;
    cursor: pointer;
  }
  .crumbs button[aria-current] {
    color: var(--fg);
    font-weight: 600;
  }
  .tm {
    position: relative;
    width: 100%;
    overflow: hidden;
    border-radius: 6px;
    background: var(--surface-2);
  }
  .box {
    position: absolute;
    box-sizing: border-box;
    padding: 1px 4px;
    margin: 0;
    border: 1px solid var(--border);
    border-radius: 3px;
    font: inherit;
    font-size: 0.72rem;
    text-align: left;
    vertical-align: top;
    overflow: hidden;
    cursor: pointer;
    color: var(--fg);
    display: flex;
    align-items: flex-start;
    transition: opacity 0.15s;
  }
  .box .name {
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    font-family: var(--mono);
  }
  .d1.folder {
    background: var(--surface);
    font-weight: 600;
  }
  .d2,
  .d1.file {
    z-index: 1;
  }
  .d3 {
    z-index: 2;
    font-size: 0.66rem;
  }
  .file.explicit,
  .d3.explicit {
    background: var(--accent-soft);
    border-color: var(--accent);
  }
  .file.inferred,
  .d3.inferred {
    background: var(--inferred-soft);
    border-color: var(--inferred);
  }
  .file.none,
  .d3.none {
    background: var(--surface-2);
  }
  .d2.folder {
    background: var(--surface);
    border-style: dashed;
  }
  .d3.folder {
    border-style: dashed;
  }
  .box:hover {
    outline: 2px solid var(--accent);
    outline-offset: -2px;
  }
  .dim {
    opacity: 0.3;
  }
  .sel {
    outline: 2px solid var(--fg);
    outline-offset: -2px;
  }
</style>
