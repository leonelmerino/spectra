// AI results (data-model.md "AiResult").

export interface AiOutput {
  links: { element: string; file: string; confidence: number; line: number; reason: string }[];
  discarded: { element: string; file: string; reason: string }[];
}

export type AiResultStatus = 'ok' | 'refused' | 'truncated' | 'error' | 'cancelled';
export type AiErrorKind = 'auth' | 'rate-limit' | 'network' | 'api' | 'invalid-output';

export interface AiResult {
  hash: string;
  model: string;
  status: AiResultStatus;
  error?: { kind: AiErrorKind; message: string };
  output?: AiOutput;
  usage?: { inputTokens: number; outputTokens: number };
  cost?: number;
}
