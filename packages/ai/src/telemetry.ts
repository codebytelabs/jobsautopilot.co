import { createHash } from 'node:crypto';

export type LlmCallStatus = 'ok' | 'schema_error' | 'budget_exceeded';

export interface LlmTelemetryRecord {
  readonly sha256: string;
  readonly purpose: string;
  readonly model: string;
  readonly tokens: number;
  readonly tokens_in: number;
  readonly tokens_out: number;
  readonly cache_read_tokens: number;
  readonly cost_usd: number;
  readonly latency_ms: number;
  readonly status: LlmCallStatus;
}

export interface LlmTelemetryInput {
  readonly redactedRequest: string;
  readonly purpose: string;
  readonly model: string;
  readonly tokensIn: number;
  readonly tokensOut: number;
  readonly cacheReadTokens: number;
  readonly costUsd: number;
  readonly latencyMs: number;
  readonly status: LlmCallStatus;
}

export function sha256Hex(text: string): string {
  return createHash('sha256').update(text, 'utf8').digest('hex');
}

export function estimateTokens(text: string): number {
  if (text.length === 0) return 0;
  return Math.ceil(text.length / 4);
}

export function buildLlmTelemetry(input: LlmTelemetryInput): LlmTelemetryRecord {
  const tokensIn = input.tokensIn;
  const tokensOut = input.tokensOut;
  return {
    sha256: sha256Hex(input.redactedRequest),
    purpose: input.purpose,
    model: input.model,
    tokens: tokensIn + tokensOut,
    tokens_in: tokensIn,
    tokens_out: tokensOut,
    cache_read_tokens: input.cacheReadTokens,
    cost_usd: input.costUsd,
    latency_ms: input.latencyMs,
    status: input.status,
  };
}
