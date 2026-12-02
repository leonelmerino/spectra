// One AI request through the official SDK, from the browser with the developer's own key (002 research.md R1, R2).
import Anthropic, { APIConnectionError, APIError, APIUserAbortError, AuthenticationError, RateLimitError } from '@anthropic-ai/sdk';
import { jsonSchemaOutputFormat } from '@anthropic-ai/sdk/helpers/json-schema';
import { AI_OUTPUT_SCHEMA, costOf, type AiOutput, type AiRequest, type AiResult } from '@spectra/core';

/** The part of the SDK client Spectra uses; tests pass a stub. */
export interface AiClient {
  beta: { messages: { parse: (params: never, options?: { signal?: AbortSignal }) => Promise<unknown> } };
}

export function createAnthropicClient(apiKey: string): AiClient {
  // The key is the developer's own, typed into their own browser, never part of the published page.
  return new Anthropic({ apiKey, dangerouslyAllowBrowser: true }) as unknown as AiClient;
}

interface ParsedResponse {
  stop_reason: string | null;
  parsed_output: AiOutput | null;
  usage: { input_tokens: number; output_tokens: number };
}

export async function runAiRequest(client: AiClient, req: AiRequest, signal?: AbortSignal): Promise<AiResult> {
  const base = { hash: req.hash, model: req.model };
  try {
    const params = {
      model: req.model,
      max_tokens: 16000,
      system: req.system,
      messages: [{ role: 'user', content: req.user }],
      output_config: { effort: 'medium', format: jsonSchemaOutputFormat(AI_OUTPUT_SCHEMA) },
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
    };
    const res = (await client.beta.messages.parse(params as never, { signal })) as ParsedResponse;
    const usage = { inputTokens: res.usage.input_tokens, outputTokens: res.usage.output_tokens };
    const cost = costOf(req.model, usage.inputTokens, usage.outputTokens);
    if (res.stop_reason === 'refusal') return { ...base, status: 'refused', usage, cost };
    if (res.stop_reason === 'max_tokens') return { ...base, status: 'truncated', usage, cost };
    if (!res.parsed_output) {
      return { ...base, status: 'error', error: { kind: 'invalid-output', message: 'The response did not match the output schema' }, usage, cost };
    }
    return { ...base, status: 'ok', output: res.parsed_output, usage, cost };
  } catch (err) {
    if (err instanceof APIUserAbortError) return { ...base, status: 'cancelled' };
    if (err instanceof AuthenticationError) return { ...base, status: 'error', error: { kind: 'auth', message: 'Authentication failed: check the API key' } };
    if (err instanceof RateLimitError) return { ...base, status: 'error', error: { kind: 'rate-limit', message: 'Rate limited by the API: try again later' } };
    if (err instanceof APIConnectionError) return { ...base, status: 'error', error: { kind: 'network', message: `Could not reach the API: ${err.message}` } };
    if (err instanceof APIError) return { ...base, status: 'error', error: { kind: 'api', message: `API error ${err.status ?? ''}: ${err.message}`.trim() } };
    return { ...base, status: 'error', error: { kind: 'api', message: (err as Error).message } };
  }
}
