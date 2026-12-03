import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';

import { BudgetExceededError } from '../src/budget-guard';
import { loadAllPrompts, loadPrompt } from '../src/prompt-loader';
import { selectRoute, TASK_NAMES, type RouteDecision } from '../src/route-table';
import { SchemaRepairError, runRoutedCall, type RouterCallInput } from '../src/router';
import { JdNonceError, wrapUntrustedJd } from '../src/untrusted-jd';

const SECRET = 'SECRET_RESUME_BODY_ZXQ jane.doe@example.com';

function sha256(text: string): string {
  return createHash('sha256').update(text, 'utf8').digest('hex');
}

function input(generate: RouterCallInput['generate'], patch: Partial<RouterCallInput> = {}): RouterCallInput {
  return {
    task: 'jd_extract',
    text: 'Build APIs',
    generate,
    plan: 'aim_free',
    spentTodayUsd: 0,
    callCostUsd: 0.01,
    purpose: 'jd_extract',
    ...patch,
  };
}

describe('prompt loader and route table', () => {
  it('loads eight versioned prompts and matches route data', () => {
    const docs = loadAllPrompts();
    expect(docs.map((doc) => doc.id)).toEqual([
      'jd-extract',
      'onboarding-interview',
      'resume-drafter',
      'fact-check-reviewer',
      'gap-questions',
      'ats-custom-qa',
      'ghost-specificity',
      'interview-dossier',
    ]);
    for (const task of TASK_NAMES) {
      const route = selectRoute(task);
      const doc = loadPrompt(route.promptId);
      expect(doc.task_tier).toBe(route.tier);
      expect(doc.temperature).toBe(route.temperature);
      expect(doc.max_output_tokens).toBe(route.maxOutputTokens);
      expect(doc.prompt_cache).toBe(route.promptCache);
      expect(doc.tools_enabled).toBe(false);
      expect(doc.version).toBe('1.0.0');
      expect(doc.body.startsWith('SYSTEM:')).toBe(true);
    }
    const verifier = selectRoute('fact_check_reviewer');
    const drafter = selectRoute('resume_drafter');
    expect(verifier.tier).toBe('verifier');
    expect(verifier.temperature).toBe(0);
    expect(verifier.modelFamily).not.toBe(drafter.modelFamily);
    expect(selectRoute('jd_extract').tier).toBe('budget');
    expect(selectRoute('ghost_rubric').tier).toBe('budget');
    expect(selectRoute('custom_qa').tier).toBe('budget');
    expect(selectRoute('interview_turn').tier).toBe('budget');
    expect(selectRoute('interview_dossier').tier).toBe('frontier');
  });
});

describe('router', () => {
  it('parses the first JSON response with one generate call', async () => {
    let calls = 0;
    let seen = '';
    const result = await runRoutedCall(
      input((prompt) => {
        calls += 1;
        seen = prompt;
        return '{"ok":true}';
      }),
    );
    expect(calls).toBe(1);
    expect(result.output).toEqual({ ok: true });
    expect(result.telemetry.sha256).toBe(sha256(seen));
    expect(result.telemetry.purpose).toBe('jd_extract');
    expect(result.telemetry.model).toBe('gemini-2.5-flash');
    expect(result.telemetry.status).toBe('ok');
    expect(result.telemetry.cache_read_tokens).toBe(0);
    expect(result.telemetry.tokens).toBe(result.telemetry.tokens_in + result.telemetry.tokens_out);
    expect(JSON.stringify(result.telemetry)).not.toContain('Build APIs');
  });

  it('repairs invalid JSON once', async () => {
    let calls = 0;
    const result = await runRoutedCall(
      input(() => {
        calls += 1;
        return calls === 1 ? 'not-json' : '{"ok":true}';
      }),
    );
    expect(calls).toBe(2);
    expect(result.output).toEqual({ ok: true });
  });

  it('fails after one repair when both responses are invalid', async () => {
    let calls = 0;
    const pending = runRoutedCall(
      input(() => {
        calls += 1;
        return calls === 1 ? 'not-json' : 'still-bad';
      }),
    );
    try {
      await pending;
      expect.fail('expected schema repair failure');
    } catch (error) {
      expect(error).toBeInstanceOf(SchemaRepairError);
      expect((error as SchemaRepairError).attempts).toBe(2);
    }
    expect(calls).toBe(2);
  });

  it('does not call the model when the budget is exceeded', async () => {
    let calls = 0;
    const pending = runRoutedCall(
      input(() => {
        calls += 1;
        return '{"ok":true}';
      }, { plan: 'pro', spentTodayUsd: 0, callCostUsd: 0.13, purpose: 'resume_drafter', task: 'resume_drafter' }),
    );
    await expect(pending).rejects.toBeInstanceOf(BudgetExceededError);
    expect(calls).toBe(0);
  });

  it('redacts before the call and restores placeholders in the output', async () => {
    let seen = '';
    const result = await runRoutedCall(
      input((prompt) => {
        seen = prompt;
        return '{"contact":"<PII_EMAIL_1>"}';
      }, { text: SECRET, purpose: 'resume_drafter', task: 'resume_drafter' }),
    );
    expect(seen).not.toContain('jane.doe@example.com');
    expect(seen).toContain('SECRET_RESUME_BODY_ZXQ');
    expect(seen).toContain('<PII_EMAIL_1>');
    expect(result.output).toEqual({ contact: 'jane.doe@example.com' });
    expect(JSON.stringify(result.telemetry)).not.toContain(SECRET);
    expect(JSON.stringify(result.telemetry)).not.toContain('jane.doe@example.com');
    const route: RouteDecision = result.route;
    expect(route.promptCache).toBe(true);
    expect(result.telemetry.cache_read_tokens).toBe(result.telemetry.tokens_in);
  });

  it('keeps contact fields when allowContactFields is set', async () => {
    let seen = '';
    await runRoutedCall(
      input((prompt) => {
        seen = prompt;
        return '{"ok":true}';
      }, { text: 'jane.doe@example.com', allowContactFields: true }),
    );
    expect(seen).toContain('jane.doe@example.com');
  });
});

describe('untrusted job text', () => {
  it('strips tags and control characters and wraps a 12-hex nonce', () => {
    const wrapped = wrapUntrustedJd(
      '<p>Hello\u200b<script>alert(1)</script>\u0000</p>',
      'ab12cd34ef56',
    );
    expect(wrapped.nonce).toBe('ab12cd34ef56');
    expect(wrapped.text.startsWith('<UNTRUSTED_JD_ab12cd34ef56>')).toBe(true);
    expect(wrapped.text).toContain('</UNTRUSTED_JD_ab12cd34ef56>');
    expect(wrapped.text).toContain('Hello');
    expect(wrapped.text).not.toContain('<p>');
    expect(wrapped.text).not.toContain('alert');
    expect(wrapped.text).not.toContain('\u200b');
    expect(wrapped.text).not.toContain('\u0000');
    const auto = wrapUntrustedJd('Role');
    expect(auto.nonce).toMatch(/^[0-9a-f]{12}$/);
    expect(() => wrapUntrustedJd('Role', 'ZZ')).toThrow(JdNonceError);
  });
});