import { tryParseModelJson } from './json-text';
import type { GeneratePort } from './ports';

export const OPENROUTER_API_URL = 'https://openrouter.ai/api/v1/chat/completions';
export const OPENROUTER_PRIMARY_MODEL = 'deepseek/deepseek-v4.1-flash-1017';
export const OPENROUTER_FALLBACK_MODEL = 'minimax/minimax-m3.1-flash';
export const OPENROUTER_DEFAULT_TIMEOUT_MS = 12_000;
export const OPENROUTER_REFERER = 'https://jobsautopilot.co';
export const OPENROUTER_TITLE = 'JobsAutopilot';

export interface OpenRouterMessage {
  readonly role: 'system' | 'user' | 'assistant';
  readonly content: string;
}

export interface OpenRouterCallOptions {
  readonly apiKey?: string;
  readonly model?: string;
  readonly primaryModel?: string;
  readonly fallbackModel?: string;
  readonly temperature?: number;
  readonly maxTokens?: number;
  readonly timeoutMs?: number;
  readonly jsonMode?: boolean;
  readonly fetchImpl?: typeof fetch;
}

export interface OpenRouterJsonResult {
  readonly model: string;
  readonly usedFallback: boolean;
  readonly rawText: string;
  readonly json: unknown;
  readonly latencyMs: number;
}

export class OpenRouterError extends Error {
  readonly status: number | undefined;
  readonly model: string | undefined;

  constructor(message: string, status?: number, model?: string) {
    super(message);
    this.name = 'OpenRouterError';
    this.status = status;
    this.model = model;
  }
}

interface OpenRouterResponseShape {
  readonly choices?: ReadonlyArray<{
    readonly message?: { readonly content?: string | null };
  }>;
}

function resolveApiKey(explicit?: string): string {
  const key = (explicit ?? process.env.OPENROUTER_API_KEY ?? '').trim();
  if (!key) throw new OpenRouterError('OPENROUTER_API_KEY is missing');
  return key;
}

function buildRequestBody(
  model: string,
  messages: readonly OpenRouterMessage[],
  opts: OpenRouterCallOptions,
): string {
  const payload: Record<string, unknown> = {
    model,
    messages,
    temperature: opts.temperature ?? 0,
    max_tokens: opts.maxTokens ?? 4000,
  };
  if (opts.jsonMode !== false) {
    payload.response_format = { type: 'json_object' };
  }
  return JSON.stringify(payload);
}

function buildHeaders(apiKey: string): Record<string, string> {
  return {
    Authorization: `Bearer ${apiKey}`,
    'Content-Type': 'application/json',
    'HTTP-Referer': OPENROUTER_REFERER,
    Referer: OPENROUTER_REFERER,
    'X-Title': OPENROUTER_TITLE,
  };
}

function extractMessageContent(data: unknown, model: string): string {
  const parsed = data as OpenRouterResponseShape | null;
  const content = parsed?.choices?.[0]?.message?.content;
  if (typeof content !== 'string' || content.trim().length === 0) {
    throw new OpenRouterError('OpenRouter returned empty content', 502, model);
  }
  return content;
}

async function fetchSingleModel(
  model: string,
  messages: readonly OpenRouterMessage[],
  opts: OpenRouterCallOptions,
  apiKey: string,
): Promise<{ rawText: string; json: unknown }> {
  const fetchFn = opts.fetchImpl ?? globalThis.fetch;
  const timeoutMs = opts.timeoutMs ?? OPENROUTER_DEFAULT_TIMEOUT_MS;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetchFn(OPENROUTER_API_URL, {
      method: 'POST',
      headers: buildHeaders(apiKey),
      body: buildRequestBody(model, messages, opts),
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new OpenRouterError(`OpenRouter HTTP ${res.status} (${model})`, res.status, model);
    }
    const rawText = extractMessageContent(await res.json(), model);
    if (opts.jsonMode === false) return { rawText, json: rawText };
    const parsed = tryParseModelJson(rawText);
    if (!parsed.ok) {
      throw new OpenRouterError(`OpenRouter returned invalid JSON (${model})`, 502, model);
    }
    return { rawText, json: parsed.value };
  } catch (err) {
    if (err instanceof OpenRouterError) throw err;
    const msg = err instanceof Error ? err.message : 'OpenRouter request failed';
    throw new OpenRouterError(msg, 502, model);
  } finally {
    clearTimeout(timer);
  }
}

export async function callOpenRouterJsonWithFallback(
  messages: readonly OpenRouterMessage[],
  opts: OpenRouterCallOptions = {},
): Promise<OpenRouterJsonResult> {
  const apiKey = resolveApiKey(opts.apiKey);
  const primary = opts.primaryModel ?? opts.model ?? OPENROUTER_PRIMARY_MODEL;
  const fallback = opts.fallbackModel ?? OPENROUTER_FALLBACK_MODEL;
  const started = Date.now();
  try {
    const out = await fetchSingleModel(primary, messages, opts, apiKey);
    return { model: primary, usedFallback: false, rawText: out.rawText, json: out.json, latencyMs: Date.now() - started };
  } catch (primaryErr) {
    if (!fallback || fallback === primary) throw primaryErr;
    const out = await fetchSingleModel(fallback, messages, opts, apiKey);
    return { model: fallback, usedFallback: true, rawText: out.rawText, json: out.json, latencyMs: Date.now() - started };
  }
}

function splitPromptMessages(prompt: string): OpenRouterMessage[] {
  const userMarker = '\nUSER:\n';
  const idx = prompt.indexOf(userMarker);
  if (idx < 0) return [{ role: 'user', content: prompt }];
  const sys = prompt.slice(0, idx).replace(/^SYSTEM:\s*/, '').trim();
  const user = prompt.slice(idx + userMarker.length).trim();
  return sys ? [{ role: 'system', content: sys }, { role: 'user', content: user }] : [{ role: 'user', content: user }];
}

export function createOpenRouterGenerate(opts: OpenRouterCallOptions = {}): GeneratePort {
  return async (prompt: string): Promise<string> => {
    const result = await callOpenRouterJsonWithFallback(splitPromptMessages(prompt), opts);
    return result.rawText;
  };
}
