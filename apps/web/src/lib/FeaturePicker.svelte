<script lang="ts">
  import { plural, type FeatureSummary } from './summary.ts';

  interface Props {
    features: FeatureSummary[];
    selected: string | null;
    onselect: (id: string) => void;
  }
  let { features, selected, onselect }: Props = $props();
</script>

<nav aria-label="Features">
  <ul>
    {#each features as f (f.id)}
      <li>
        <button type="button" aria-pressed={selected === f.id} onclick={() => onselect(f.id)}>
          <span class="title"><span class="id">{f.id}</span> {f.title}</span>
          <span class="counts">
            <span>{plural(f.counts.stories, 'story', 'stories')}</span>
            <span>{plural(f.counts.requirements, 'requirement')}</span>
            <span>{plural(f.counts.tasks, 'task')}</span>
          </span>
          {#if f.unmet.length}
            <span class="unmet">{plural(f.unmet.length, 'requirement')} not met</span>
          {/if}
        </button>
      </li>
    {/each}
  </ul>
</nav>

<style>
  ul {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: 0.25rem;
  }
  button {
    width: 100%;
    text-align: left;
    display: grid;
    gap: 0.2rem;
    padding: 0.55rem 0.7rem;
    border-radius: 8px;
    border: 1px solid transparent;
    background: transparent;
    color: inherit;
    font: inherit;
    cursor: pointer;
  }
  button:hover {
    background: var(--surface-2);
  }
  button[aria-pressed='true'] {
    background: var(--accent-soft);
    border-color: var(--accent);
  }
  .title {
    font-weight: 600;
  }
  .id {
    font-family: var(--mono);
    color: var(--muted);
    font-weight: 500;
  }
  .counts {
    display: flex;
    flex-wrap: wrap;
    gap: 0.6rem;
    font-size: 0.8rem;
    color: var(--muted);
  }
  .unmet {
    font-size: 0.8rem;
    color: var(--warn);
  }
</style>
