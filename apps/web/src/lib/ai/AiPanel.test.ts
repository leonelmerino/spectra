import { AuthenticationError } from '@anthropic-ai/sdk';
import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
import { twoFeatures } from '../../../../../packages/core/test/view/fixture-graph.ts';
import AiPanel from './AiPanel.svelte';
import type { AiClient } from './client.ts';

const files: Record<string, string> = {
  'src/api/search.ts': 'export function search(q) {\n  return find(q);\n}',
  'src/api/add.ts': 'export function add() {}',
  'src/main.ts': 'search();',
  'README.sh': 'echo docs',
};
const readFile = async (p: string) => files[p] ?? '';
const ok = (n: number) => ({
  stop_reason: 'end_turn',
  parsed_output: { links: [{ element: 'E1', file: 'F1', confidence: 0.8, line: 1, reason: `Reason ${n}` }], discarded: [] },
  usage: { input_tokens: 500, output_tokens: 100 },
});

function memoryStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem: vi.fn((k: string) => data.get(k) ?? null),
    setItem: vi.fn((k: string, v: string) => void data.set(k, v)),
    removeItem: vi.fn((k: string) => void data.delete(k)),
  };
}

function setup(parse: (params: unknown, opts?: { signal?: AbortSignal }) => Promise<unknown>, storage = memoryStorage()) {
  const parseFn = vi.fn(parse);
  const createClient = vi.fn((): AiClient => ({ beta: { messages: { parse: parseFn } } }) as unknown as AiClient);
  const onresults = vi.fn();
  render(AiPanel, { graph: twoFeatures(), readFile, feature: null, createClient, storage, onresults });
  return { parseFn, createClient, onresults, storage };
}

const estimateText = () => screen.findByText(/^\d+ requests? · ~[\d,]+ input tokens · ~[\d,]+ output tokens · ~US\$\d+\.\d+$/);

describe('AiPanel', () => {
  it('asks for a key, says where it goes, and cannot run without it', async () => {
    const { storage } = setup(async () => ok(1));
    expect(screen.getByText(/sent only to Anthropic/)).toBeInTheDocument();
    expect(screen.getByLabelText('Anthropic API key')).toHaveValue('');
    expect(screen.getByRole('button', { name: 'Run analysis' })).toBeDisabled();
    expect(storage.setItem).not.toHaveBeenCalled();
  });

  it('remembers the key only when asked, and forgets it', async () => {
    const { storage } = setup(async () => ok(1));
    await fireEvent.input(screen.getByLabelText('Anthropic API key'), { target: { value: 'sk-test' } });
    expect(storage.setItem).not.toHaveBeenCalledWith('spectra.ai.key', 'sk-test');
    await fireEvent.click(screen.getByLabelText('Remember in this browser'));
    expect(storage.setItem).toHaveBeenCalledWith('spectra.ai.key', 'sk-test');
    await fireEvent.click(screen.getByRole('button', { name: 'Forget key' }));
    expect(storage.removeItem).toHaveBeenCalledWith('spectra.ai.key');
    expect(screen.getByLabelText('Anthropic API key')).toHaveValue('');
  });

  it('shows the estimate before anything is sent, with Claude Opus 5.5 as the default model', async () => {
    const { createClient, parseFn } = setup(async () => ok(1));
    expect(screen.getByLabelText('Model')).toHaveValue('claude-opus-5-5');
    await estimateText();
    expect(createClient).not.toHaveBeenCalled();
    expect(parseFn).not.toHaveBeenCalled();
  });

  it('runs every request, shows progress and hands the results over', async () => {
    let n = 0;
    const { parseFn, onresults } = setup(async () => ok(++n));
    const count = Number((await estimateText()).textContent!.split(' ')[0]);
    await fireEvent.input(screen.getByLabelText('Anthropic API key'), { target: { value: 'sk-test' } });
    await fireEvent.click(screen.getByRole('button', { name: 'Run analysis' }));
    await screen.findByText(new RegExp(`^Done: ${count} of ${count} requests`));
    expect(parseFn).toHaveBeenCalledTimes(count);
    expect(onresults).toHaveBeenCalled();
    const [requests, results] = onresults.mock.calls.at(-1)!;
    expect(requests).toHaveLength(count);
    expect([...results.values()].every((r: { status: string }) => r.status === 'ok')).toBe(true);
  });

  it('reports a failed request and keeps the others', async () => {
    let n = 0;
    setup(async () => {
      n += 1;
      if (n === 1) throw new AuthenticationError(401, {}, 'invalid x-api-key', new Headers());
      return ok(n);
    });
    await estimateText();
    await fireEvent.input(screen.getByLabelText('Anthropic API key'), { target: { value: 'sk-bad' } });
    await fireEvent.click(screen.getByRole('button', { name: 'Run analysis' }));
    expect(await screen.findByText(/Authentication failed/)).toBeInTheDocument();
    await screen.findByText(/^Done: /);
  });

  it('cancels the remaining requests', async () => {
    const { parseFn } = setup(
      (_p, opts) =>
        new Promise((_resolve, reject) => {
          opts?.signal?.addEventListener('abort', async () => {
            const { APIUserAbortError } = await import('@anthropic-ai/sdk');
            reject(new APIUserAbortError());
          });
        }),
    );
    await estimateText();
    await fireEvent.input(screen.getByLabelText('Anthropic API key'), { target: { value: 'sk-test' } });
    await fireEvent.click(screen.getByRole('button', { name: 'Run analysis' }));
    await waitFor(() => expect(parseFn).toHaveBeenCalled());
    await fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(await screen.findByText(/^Cancelled: /)).toBeInTheDocument();
  });
});
