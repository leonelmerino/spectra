// Models, prices and the pre-run estimate (research.md R5). Prices in US$ per million tokens.

export interface ModelInfo {
  id: string;
  label: string;
  input: number;
  output: number;
}

export const MODELS: ModelInfo[] = [
  { id: 'claude-opus-5-5', label: 'Claude Opus 5.5', input: 4, output: 20 },
  { id: 'claude-sonnet-5-5', label: 'Claude Sonnet 5.5', input: 2, output: 10 },
  { id: 'claude-haiku-5-5', label: 'Claude Haiku 5.5', input: 0.1, output: 0.5 },
];

export const DEFAULT_MODEL = MODELS[0]!.id;

/** Characters per input token, and output tokens per request and per element (calibrated in T028). */
export const CHARS_PER_TOKEN = 3.5;
export const OUTPUT_BASE = 600;
export const OUTPUT_PER_ELEMENT = 220;

export function priceOf(model: string): { input: number; output: number } {
  const m = MODELS.find((x) => x.id === model) ?? MODELS[0]!;
  return { input: m.input, output: m.output };
}

export function costOf(model: string, inputTokens: number, outputTokens: number): number {
  const p = priceOf(model);
  return (inputTokens * p.input + outputTokens * p.output) / 1e6;
}

export interface Estimate {
  inputTokens: number;
  outputTokens: number;
  cost: number;
}

export function estimateRequest(model: string, system: string, user: string, elements: number): Estimate {
  const inputTokens = Math.ceil((system.length + user.length) / CHARS_PER_TOKEN);
  const outputTokens = OUTPUT_BASE + elements * OUTPUT_PER_ELEMENT;
  return { inputTokens, outputTokens, cost: costOf(model, inputTokens, outputTokens) };
}
