<script lang="ts">
  /** The small "view" button beside a file name that opens it in the source viewer (feature 006). */
  interface Props {
    path: string;
    onview: (path: string) => void;
  }
  let { path, onview }: Props = $props();
</script>

<button type="button" class="view" aria-label={`View source of ${path}`} title="View source" onclick={() => onview(path)}>view</button>

<style>
  .view {
    flex: none;
    background: none;
    border: 1px solid var(--border);
    border-radius: 4px;
    padding: 0 0.3rem;
    font-size: 0.66rem;
    line-height: 1.4;
    color: var(--muted);
    cursor: pointer;
  }
  .view:hover,
  .view:focus-visible {
    color: var(--accent);
    border-color: var(--accent);
  }
</style>
