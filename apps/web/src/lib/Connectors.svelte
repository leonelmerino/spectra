<script lang="ts">
  /**
   * Edges between axes, in the style of parallel coordinates: from the right side of the
   * element marked data-node-id={from} to the left side of data-node-id={to}, inside `container`.
   */
  export interface Edge {
    from: string;
    to: string;
    cls?: string;
  }

  interface Props {
    container: HTMLElement | undefined;
    edges: Edge[];
  }
  let { container, edges }: Props = $props();

  let paths = $state<{ from: string; to: string; cls: string; d: string }[]>([]);
  let size = $state({ w: 0, h: 0 });

  const find = (id: string) => container?.querySelector<HTMLElement>(`[data-node-id="${id.replace(/"/g, '\\"')}"]`) ?? null;

  function measure() {
    if (!container) return;
    const box = container.getBoundingClientRect();
    const out: typeof paths = [];
    for (const e of edges) {
      const a = find(e.from);
      const b = find(e.to);
      if (!a || !b) continue;
      const ra = a.getBoundingClientRect();
      const rb = b.getBoundingClientRect();
      const x1 = ra.right - box.left + container.scrollLeft;
      const y1 = ra.top + ra.height / 2 - box.top + container.scrollTop;
      const x2 = rb.left - box.left + container.scrollLeft;
      const y2 = rb.top + rb.height / 2 - box.top + container.scrollTop;
      const mid = (x1 + x2) / 2;
      out.push({ from: e.from, to: e.to, cls: e.cls ?? '', d: `M ${x1} ${y1} C ${mid} ${y1}, ${mid} ${y2}, ${x2} ${y2}` });
    }
    paths = out;
    size = { w: container.scrollWidth, h: container.scrollHeight };
  }

  $effect(() => {
    void edges;
    measure();
  });

  $effect(() => {
    if (!container) return;
    let frame = 0;
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(schedule);
    ro?.observe(container);
    const mo = typeof MutationObserver === 'undefined' ? null : new MutationObserver(schedule);
    mo?.observe(container, { childList: true, subtree: true });
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(frame);
      ro?.disconnect();
      mo?.disconnect();
      window.removeEventListener('resize', schedule);
    };
  });
</script>

<svg class="connectors" width={size.w} height={size.h} aria-hidden="true">
  {#each paths as p (`${p.from}>${p.to}`)}
    <path class={`edge ${p.cls}`} data-from={p.from} data-to={p.to} d={p.d} fill="none" />
  {/each}
</svg>

<style>
  .connectors {
    position: absolute;
    top: 0;
    left: 0;
    pointer-events: none;
    z-index: 0;
    overflow: visible;
  }
  .edge {
    stroke: var(--muted);
    stroke-width: 1;
    opacity: 0.28;
  }
  .edge.story {
    stroke: var(--accent);
  }
  .edge.pass {
    stroke: var(--ok);
  }
  .edge.pass-with-note {
    stroke: var(--ok);
    stroke-dasharray: 5 3;
  }
  .edge.deferred,
  .edge.simplified {
    stroke: var(--warn);
    stroke-dasharray: 2 3;
  }
  .edge.deviation,
  .edge.fail {
    stroke: var(--danger);
  }
  .edge.explicit {
    stroke: var(--accent);
  }
  .edge.inferred {
    stroke: var(--inferred);
    stroke-dasharray: 4 3;
  }
  .edge.dep {
    stroke: var(--muted);
    stroke-dasharray: 1 3;
  }
  .edge.strong {
    opacity: 0.65;
  }
  /* Constitution: pass edges recede, exceptions stand out (015) */
  .edge.pass {
    opacity: 0.08;
  }
  .edge.exception {
    opacity: 0.85;
    stroke-width: 2;
  }
  .edge.hl {
    opacity: 0.95;
    stroke-width: 2;
  }
  .edge.dim {
    opacity: 0.06;
  }
</style>
