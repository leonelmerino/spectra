<script lang="ts">
  interface Props {
    path: string;
    text: string;
    line: number;
    onclose: () => void;
  }
  let { path, text, line, onclose }: Props = $props();

  const lines = $derived(text.split(/\r?\n/));
  let list = $state<HTMLOListElement>();

  $effect(() => {
    const target = list?.querySelector<HTMLElement>('[aria-current="true"]');
    target?.scrollIntoView?.({ block: 'center' });
  });
</script>

<section class="source" aria-label={`Source ${path}`}>
  <header>
    <code>{path}</code>
    <span class="muted">line {line}</span>
    <button type="button" class="secondary close" onclick={onclose}>Close</button>
  </header>
  <ol bind:this={list}>
    {#each lines as l, i (i)}
      <li aria-current={i + 1 === line ? 'true' : undefined}><span class="num">{i + 1}</span><code>{l || ' '}</code></li>
    {/each}
  </ol>
</section>

<style>
  .source {
    border: 1px solid var(--border);
    border-radius: 8px;
    margin-top: 0.6rem;
    overflow: hidden;
  }
  header {
    display: flex;
    gap: 0.6rem;
    align-items: center;
    padding: 0.35rem 0.6rem;
    background: var(--surface-2);
    font-size: 0.8rem;
  }
  .close {
    margin-left: auto;
    padding: 0.15rem 0.6rem;
    font-size: 0.78rem;
  }
  .muted {
    color: var(--muted);
  }
  ol {
    list-style: none;
    margin: 0;
    padding: 0.3rem 0;
    max-height: 22rem;
    overflow: auto;
    font-size: 0.76rem;
  }
  li {
    display: flex;
    gap: 0.75rem;
    padding: 0 0.6rem;
    white-space: pre;
  }
  li[aria-current='true'] {
    background: var(--accent-soft);
    box-shadow: inset 3px 0 0 var(--accent);
  }
  .num {
    flex: 0 0 2.8rem;
    text-align: right;
    color: var(--muted);
    font-family: var(--mono);
    user-select: none;
  }
  code {
    font-family: var(--mono);
  }
</style>
