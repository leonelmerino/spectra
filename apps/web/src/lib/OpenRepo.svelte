<script lang="ts">
  import { parseGitHubUrl } from '@spectra/core';

  interface Props {
    busy: boolean;
    error?: string | null;
    onurl: (url: string) => void;
    onfolder: (files: File[]) => void;
  }
  let { busy, error = null, onurl, onfolder }: Props = $props();

  let url = $state('');
  let invalid = $state<string | null>(null);
  let folderInput: HTMLInputElement;

  function submit(e: SubmitEvent) {
    e.preventDefault();
    const value = url.trim();
    try {
      parseGitHubUrl(value);
    } catch (err) {
      invalid = (err as Error).message;
      return;
    }
    invalid = null;
    onurl(value);
  }

  function picked() {
    const files = Array.from(folderInput.files ?? []);
    if (files.length) onfolder(files);
    folderInput.value = '';
  }

  const message = $derived(invalid ?? error);
</script>

<section class="open" aria-label="Open a repository">
  <form onsubmit={submit}>
    <label for="repo-url">GitHub repository URL</label>
    <div class="row">
      <input
        id="repo-url"
        type="text"
        inputmode="url"
        autocomplete="off"
        spellcheck="false"
        placeholder="https://github.com/owner/repo"
        bind:value={url}
        oninput={() => (invalid = null)}
      />
      <button type="submit" disabled={busy}>Open</button>
      <span class="or">or</span>
      <button type="button" class="secondary" disabled={busy} onclick={() => folderInput.click()}>
        Choose folder…
      </button>
      <input
        bind:this={folderInput}
        class="visually-hidden"
        type="file"
        aria-label="Local folder"
        multiple
        {...{ webkitdirectory: true }}
        onchange={picked}
      />
    </div>
  </form>
  {#if message}
    <p class="error" role="alert">{message}</p>
  {/if}
</section>

<style>
  .open {
    display: grid;
    gap: 0.5rem;
  }
  label {
    font-weight: 600;
    font-size: 0.9rem;
  }
  .row {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    align-items: center;
    margin-top: 0.35rem;
  }
  input[type='text'] {
    flex: 1 1 22rem;
    min-width: 0;
  }
  .or {
    color: var(--muted);
    font-size: 0.85rem;
  }
  .error {
    margin: 0;
    color: var(--danger);
  }
</style>
