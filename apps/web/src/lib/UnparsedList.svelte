<script lang="ts">
  import type { Unparsed } from '@spectra/core';
  import { plural } from './summary.ts';

  let { items }: { items: Unparsed[] } = $props();
  const file = (p: string) => p.slice(p.lastIndexOf('/') + 1);
</script>

<section aria-label="Unparsed content">
  <h3>Not understood <span class="n">{plural(items.length, 'line')}</span></h3>
  {#if items.length === 0}
    <p class="muted">Spectra understood every line it looked at.</p>
  {:else}
    <ul>
      {#each items as u (u.path + u.line + u.reason)}
        <li>
          <span class="loc">{file(u.path)}:{u.line}</span>
          <span class="reason">{u.reason}</span>
          <code>{u.text}</code>
        </li>
      {/each}
    </ul>
  {/if}
</section>

<style>
  h3 {
    font-size: 1rem;
    margin: 0 0 0.5rem;
  }
  .n {
    color: var(--muted);
    font-weight: 400;
    font-size: 0.85rem;
  }
  ul {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: 0.4rem;
  }
  li {
    display: grid;
    grid-template-columns: max-content 1fr;
    column-gap: 0.75rem;
    font-size: 0.85rem;
  }
  .loc {
    font-family: var(--mono);
    color: var(--muted);
  }
  code {
    grid-column: 2;
    font-family: var(--mono);
    font-size: 0.78rem;
    color: var(--muted);
    overflow-wrap: anywhere;
  }
  .muted {
    color: var(--muted);
    margin: 0;
  }
</style>
