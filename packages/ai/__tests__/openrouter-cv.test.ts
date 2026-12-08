import { describe, expect, it } from 'vitest';

import {
  callOpenRouterJsonWithFallback,
  createSdkGenerate,
  languageModelFor,
  loadAllPrompts,
  loadPrompt,
  MODEL_FAMILIES,
  OPENROUTER_API_URL,
  OPENROUTER_FALLBACK_MODEL,
  OPENROUTER_PRIMARY_MODEL,
  OpenRouterError,
  PROMPT_IDS,
  selectRoute,
  TASK_NAMES,
} from '../src/index';

function mockJsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('openrouter CV route & prompt registration', () => {
  it('registers openrouter family, cv_normalize, and cv_bullet_polish cleanly', () => {
    expect(MODEL_FAMILIES).toContain('openrouter');
    expect(TASK_NAMES).toContain('cv_normalize');
    expect(TASK_NAMES).toContain('cv_bullet_polish');
    expect(PROMPT_IDS).toContain('cv-normalize');
    expect(PROMPT_IDS).toContain('cv-bullet-polish');
    expect(loadAllPrompts()).toHaveLength(8);
    expect(loadAllPrompts(true)).toHaveLength(10);

    for (const task of ['cv_normalize', 'cv_bullet_polish'] as const) {
      const route = selectRoute(task);
      const doc = loadPrompt(route.promptId);
      expect(route.modelFamily).toBe('openrouter');
      expect(route.modelId).toBe(OPENROUTER_PRIMARY_MODEL);
      expect(doc.task_tier).toBe(route.tier);
      expect(doc.temperature).toBe(route.temperature);
      expect(doc.max_output_tokens).toBe(route.maxOutputTokens);
      expect(doc.prompt_cache).toBe(route.promptCache);
      expect(doc.tools_enabled).toBe(false);
      expect(doc.version).toBe('1.0.0');
      expect(doc.body.startsWith('SYSTEM:')).toBe(true);
    }

    expect(() => languageModelFor('openrouter', OPENROUTER_PRIMARY_MODEL)).toThrow(/createOpenRouterGenerate/);
    expect(typeof createSdkGenerate(selectRoute('cv_normalize'))).toBe('function');
  });
});

describe('callOpenRouterJsonWithFallback', () => {
  it('calls primary deepseek model with required headers, temperature 0, and json_object format', async () => {
    const seen: Array<{ url: string; headers: Record<string, string>; body: Record<string, unknown> }> = [];
    const fetchImpl: typeof fetch = async (input, init) => {
      const url = typeof input === 'string' ? input : input.toString();
      const headers = (init?.headers ?? {}) as Record<string, string>;
      const body = JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>;
      seen.push({ url, headers, body });
      return mockJsonResponse({ choices: [{ message: { content: '{"schemaVersion":"2.0"}' } }] });
    };

    const res = await callOpenRouterJsonWithFallback(
      [{ role: 'system', content: 'sys' }, { role: 'user', content: 'cv' }],
      { apiKey: 'test-key-123', fetchImpl },
    );

    expect(res.model).toBe(OPENROUTER_PRIMARY_MODEL);
    expect(res.usedFallback).toBe(false);
    expect(res.json).toEqual({ schemaVersion: '2.0' });
    expect(seen).toHaveLength(1);
    expect(seen[0]?.url).toBe(OPENROUTER_API_URL);
    expect(seen[0]?.headers.Authorization).toBe('Bearer test-key-123');
    expect(seen[0]?.headers['HTTP-Referer']).toBe('https://jobsautopilot.co');
    expect(seen[0]?.headers['X-Title']).toBe('JobsAutopilot');
    expect(seen[0]?.body.model).toBe(OPENROUTER_PRIMARY_MODEL);
    expect(seen[0]?.body.temperature).toBe(0);
    expect(seen[0]?.body.response_format).toEqual({ type: 'json_object' });
  });

  it('falls back to minimax-m3.1-flash on 429 or invalid JSON from primary', async () => {
    const modelsCalled: string[] = [];
    const fetch429: typeof fetch = async (_input, init) => {
      const body = JSON.parse(String(init?.body ?? '{}')) as { model: string };
      modelsCalled.push(body.model);
      if (modelsCalled.length === 1) return mockJsonResponse({ error: 'rate_limit' }, 429);
      return mockJsonResponse({ choices: [{ message: { content: '{"ok":true,"source":"fallback"}' } }] });
    };

    const r1 = await callOpenRouterJsonWithFallback([{ role: 'user', content: 'hi' }], { apiKey: 'k', fetchImpl: fetch429 });
    expect(modelsCalled).toEqual([OPENROUTER_PRIMARY_MODEL, OPENROUTER_FALLBACK_MODEL]);
    expect(r1.usedFallback).toBe(true);
    expect(r1.model).toBe(OPENROUTER_FALLBACK_MODEL);
    expect(r1.json).toEqual({ ok: true, source: 'fallback' });

    const invalidModels: string[] = [];
    const fetchBadJson: typeof fetch = async (_input, init) => {
      const body = JSON.parse(String(init?.body ?? '{}')) as { model: string };
      invalidModels.push(body.model);
      if (invalidModels.length === 1) return mockJsonResponse({ choices: [{ message: { content: 'not valid json {' } }] });
      return mockJsonResponse({ choices: [{ message: { content: '{"repaired":1}' } }] });
    };

    const r2 = await callOpenRouterJsonWithFallback([{ role: 'user', content: 'hi' }], { apiKey: 'k', fetchImpl: fetchBadJson });
    expect(invalidModels).toEqual([OPENROUTER_PRIMARY_MODEL, OPENROUTER_FALLBACK_MODEL]);
    expect(r2.usedFallback).toBe(true);
    expect(r2.json).toEqual({ repaired: 1 });
  });

  it('throws OpenRouterError when API key is missing or both models fail', async () => {
    await expect(
      callOpenRouterJsonWithFallback([{ role: 'user', content: 'hi' }], { apiKey: '' }),
    ).rejects.toBeInstanceOf(OpenRouterError);

    const fetchFail: typeof fetch = async () => mockJsonResponse({ error: 'down' }, 503);
    await expect(
      callOpenRouterJsonWithFallback([{ role: 'user', content: 'hi' }], { apiKey: 'k', fetchImpl: fetchFail }),
    ).rejects.toBeInstanceOf(OpenRouterError);
  });
});
