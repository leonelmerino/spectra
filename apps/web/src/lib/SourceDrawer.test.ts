import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
import SourceDrawer from './SourceDrawer.svelte';

const GO = 'package server\n\n// NewRouter wires the routes.\nfunc NewRouter() {\n\tr.Post("/auth/login", h)\n}';

describe('SourceDrawer', () => {
  it('shows the file with line numbers, colored, with the target line current', async () => {
    const readFile = vi.fn(async () => GO);
    render(SourceDrawer, { file: { path: 'internal/server/router.go', line: 5 }, readFile, onclose: vi.fn() });
    const region = await screen.findByRole('dialog', { name: 'Source internal/server/router.go' });
    expect(readFile).toHaveBeenCalledWith('internal/server/router.go');
    await waitFor(() => expect(region.querySelector('[aria-current="true"]')).toHaveTextContent('r.Post("/auth/login", h)'));
    expect(region.querySelector('[aria-current="true"] .num')).toHaveTextContent('5');
    expect(region.querySelectorAll('li')).toHaveLength(6);
    expect(region.querySelector('.hljs-keyword')).toHaveTextContent('package');
    expect(region.querySelector('.hljs-comment')).toHaveTextContent('// NewRouter wires the routes.');
    expect(screen.getByText('go')).toBeInTheDocument();
  });

  it('reads the file once, not again each time it is shown (it used to loop)', async () => {
    const readFile = vi.fn(async () => GO);
    render(SourceDrawer, { file: { path: 'internal/server/router.go', line: 5 }, readFile, onclose: vi.fn() });
    const region = await screen.findByRole('dialog', { name: 'Source internal/server/router.go' });
    await waitFor(() => expect(region.querySelectorAll('li')).toHaveLength(6));
    await new Promise((r) => setTimeout(r, 100));
    expect(readFile).toHaveBeenCalledTimes(1);
  });

  it('shows unknown files as plain text', async () => {
    render(SourceDrawer, { file: { path: 'Makefile', line: 1 }, readFile: async () => 'all: <b>', onclose: vi.fn() });
    const region = await screen.findByRole('dialog', { name: 'Source Makefile' });
    await waitFor(() => expect(region.querySelector('li code')).toHaveTextContent('all: <b>'));
    expect(region.querySelector('[class^="hljs"]')).toBeNull();
    expect(screen.getByText('plain text')).toBeInTheDocument();
  });

  it('says why a file could not be read', async () => {
    render(SourceDrawer, { file: { path: 'a.go', line: 1 }, readFile: async () => { throw new Error('rate limited'); }, onclose: vi.fn() });
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not read a.go: rate limited');
  });

  it('closes with the button and with Escape, and focuses Close when it opens', async () => {
    const onclose = vi.fn();
    render(SourceDrawer, { file: { path: 'a.go', line: 1 }, readFile: async () => 'package a', onclose });
    const close = await screen.findByRole('button', { name: 'Close source' });
    await waitFor(() => expect(close).toHaveFocus());
    await fireEvent.click(close);
    await fireEvent.keyDown(window, { key: 'Escape' });
    expect(onclose).toHaveBeenCalledTimes(2);
  });

  it('renders nothing without a target', () => {
    render(SourceDrawer, { file: null, readFile: vi.fn(), onclose: vi.fn() });
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
