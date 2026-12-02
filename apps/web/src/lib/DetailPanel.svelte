<script lang="ts">
  import type { Detail, EvidenceItem, Selection, SourceRef } from '@spectra/core';
  import SourceView from './SourceView.svelte';

  interface Props {
    detail: Detail | null;
    readFile: (path: string) => Promise<string>;
    onselect: (sel: Selection) => void;
  }
  let { detail, readFile, onselect }: Props = $props();

  let opened = $state<{ path: string; line: number; text: string } | null>(null);
  let error = $state<string | null>(null);

  $effect(() => {
    void detail;
    opened = null;
    error = null;
  });

  async function open(r: SourceRef) {
    error = null;
    try {
      opened = { path: r.path, line: r.line, text: await readFile(r.path) };
    } catch (e) {
      error = `Could not read ${r.path}: ${(e as Error).message}`;
    }
  }

  const badge = (i: EvidenceItem) =>
    i.method === 'ai'
      ? `AI ${(i.confidence ?? 0).toFixed(2)}`
      : i.provenance === 'inferred' && i.confidence !== undefined
        ? `inferred ${i.confidence.toFixed(2)}`
        : i.provenance;
  const base = (p: string) => p.slice(p.lastIndexOf('/') + 1);
  const segments = (r: SourceRef) => {
    const out: { text: string; mark: boolean }[] = [];
    let at = 0;
    for (const [a, b] of r.highlights) {
      if (a > at) out.push({ text: r.excerpt.slice(at, a), mark: false });
      out.push({ text: r.excerpt.slice(a, b), mark: true });
      at = b;
    }
    if (at < r.excerpt.length) out.push({ text: r.excerpt.slice(at), mark: false });
    return out;
  };
</script>

{#snippet refLine(r: SourceRef)}
  <div class="ref">
    <button type="button" class="open" aria-label={`Open ${r.path} at line ${r.line}`} onclick={() => open(r)}>{base(r.path)}:{r.line}</button>
    {#if r.excerpt}
      <code class="excerpt">{#each segments(r) as s, i (i)}{#if s.mark}<mark>{s.text}</mark>{:else}{s.text}{/if}{/each}</code>
    {/if}
  </div>
{/snippet}

{#if !detail}
  <p class="muted">Select a story, requirement, task or file to see the evidence behind its links.</p>
{:else}
  <h4>{detail.title}</h4>
  <p class="muted sub">{detail.subtitle}</p>
  {#if detail.source}
    {@render refLine(detail.source)}
  {/if}
  {#if detail.items.length}
    <ul class="items">
      {#each detail.items as item (item.linkIds.join('|') + (item.file ?? ''))}
        <li>
          <div class="head">
            <span class={`badge ${item.method === 'ai' ? 'ai' : item.provenance}`}>{badge(item)}</span>
            <span class="label">{item.label}</span>
            {#if item.file && item.file !== detail.title}
              <button type="button" class="link" onclick={() => onselect({ kind: 'file', id: item.file! })}>{item.file.slice(5)}</button>
            {/if}
          </div>
          {#if item.rationale}<p class="rationale">{item.rationale}</p>{/if}
          {#if item.spec}{@render refLine(item.spec)}{/if}
          {#if item.code}{@render refLine(item.code)}{/if}
        </li>
      {/each}
    </ul>
  {/if}
  {#if detail.discarded.length}
    <h5 id="discarded-head">Discarded by AI ({detail.discarded.length})</h5>
    <ul class="discarded" aria-labelledby="discarded-head">
      {#each detail.discarded as d (d.from + d.file)}
        <li>
          {#if d.file !== `file:${detail.title}`}
            <button type="button" class="link" onclick={() => onselect({ kind: 'file', id: d.file })}>{d.file.slice(5)}</button>
          {:else}
            <span class="from">{d.from}</span>
          {/if}
          <span class="reason">{d.reason}</span>
        </li>
      {/each}
    </ul>
  {/if}
  {#if error}<p class="error" role="alert">{error}</p>{/if}
  {#if opened}
    <SourceView path={opened.path} text={opened.text} line={opened.line} onclose={() => (opened = null)} />
  {/if}
{/if}

<style>
  h4 {
    margin: 0;
    font-size: 0.95rem;
  }
  .sub {
    margin: 0.1rem 0 0.4rem;
  }
  .muted {
    color: var(--muted);
    font-size: 0.82rem;
  }
  .items {
    list-style: none;
    margin: 0.5rem 0 0;
    padding: 0;
    display: grid;
    gap: 0.5rem;
    max-height: 18rem;
    overflow: auto;
  }
  .items li {
    border-top: 1px solid var(--border);
    padding-top: 0.4rem;
  }
  .head {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    align-items: baseline;
    font-size: 0.82rem;
  }
  .badge {
    font-size: 0.72rem;
    padding: 0.05rem 0.45rem;
    border-radius: 999px;
    border: 1px solid var(--border);
  }
  .badge.explicit {
    background: var(--accent-soft);
    border-color: var(--accent);
  }
  .badge.inferred {
    background: var(--inferred-soft);
    border-color: var(--inferred);
  }
  .badge.ai {
    background: var(--inferred-soft);
    border-color: var(--inferred);
    border-style: dashed;
  }
  .rationale {
    margin: 0.2rem 0 0;
    font-size: 0.8rem;
  }
  h5 {
    margin: 0.7rem 0 0.2rem;
    font-size: 0.8rem;
    color: var(--muted);
  }
  .discarded {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: 0.25rem;
    font-size: 0.78rem;
  }
  .discarded li {
    display: flex;
    flex-wrap: wrap;
    gap: 0.2rem 0.5rem;
    align-items: baseline;
  }
  .discarded .link {
    text-decoration: line-through;
  }
  .reason,
  .from {
    color: var(--muted);
  }
  .link {
    background: none;
    border: none;
    padding: 0;
    color: var(--accent);
    font-family: var(--mono);
    font-size: 0.78rem;
    cursor: pointer;
  }
  .ref {
    display: flex;
    gap: 0.5rem;
    align-items: baseline;
    margin-top: 0.2rem;
    min-width: 0;
  }
  .open {
    flex: none;
    background: none;
    border: none;
    padding: 0;
    color: var(--accent);
    font-family: var(--mono);
    font-size: 0.76rem;
    cursor: pointer;
    text-decoration: underline;
  }
  .excerpt {
    font-family: var(--mono);
    font-size: 0.76rem;
    color: var(--fg);
    overflow-wrap: anywhere;
  }
  mark {
    background: var(--inferred-soft);
    color: inherit;
    border-bottom: 2px solid var(--inferred);
  }
  .error {
    color: var(--danger);
  }
</style>
