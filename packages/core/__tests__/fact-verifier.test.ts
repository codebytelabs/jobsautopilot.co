import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  SHORT_TECH_TOKENS,
  VERB_SCOPE_RUNGS,
  verifyBulletFacts,
} from '../src/tailoring/fact-verifier';

interface EvalRow {
  id: string;
  bullet: string;
  facts: string[];
  should_block: boolean;
  category: string;
}

describe('fact-verifier (GS-02)', () => {
  it('enforces whole-number and unit boundaries', () => {
    expect(verifyBulletFacts('Led 5 engineers', ['Led 15 engineers']).passed).toBe(false);
    expect(verifyBulletFacts('Cut latency 40%', ['Cut latency 140%']).passed).toBe(false);
    expect(verifyBulletFacts('Cut latency 40%', ['Cut latency 40 ms']).passed).toBe(false);
    expect(verifyBulletFacts('Cut latency 40%', ['Cut latency 40% on API']).passed).toBe(true);
  });

  it('preserves short tech tokens and blocks substring leaks', () => {
    for (const tok of ['go', 'ai', 'r', 'c#', 'f#', 'c++', '.net']) {
      expect(SHORT_TECH_TOKENS.has(tok)).toBe(true);
    }
    expect(verifyBulletFacts('Built Go services', ['Built Python services']).passed).toBe(false);
    expect(verifyBulletFacts('Shipped AI agents', ['Shipped search agents']).passed).toBe(false);
    expect(verifyBulletFacts('Built R models', ['Built SQL models']).passed).toBe(false);
    expect(verifyBulletFacts('Built C# APIs', ['Built Java APIs']).passed).toBe(false);
    expect(verifyBulletFacts('Shipped Java services', ['Shipped JavaScript services']).passed).toBe(false);
    expect(verifyBulletFacts('Built Go and AI tools', ['Built Go and AI tools']).passed).toBe(true);
  });

  it('enforces 5-rung verb scope hierarchy without stop-word exemptions', () => {
    expect(VERB_SCOPE_RUNGS.assisted).toBe(0);
    expect(VERB_SCOPE_RUNGS.contributed).toBe(1);
    expect(VERB_SCOPE_RUNGS.built).toBe(2);
    expect(VERB_SCOPE_RUNGS.architected).toBe(3);
    expect(VERB_SCOPE_RUNGS.led).toBe(4);

    const ledBlocked = verifyBulletFacts('Led payments API', ['Contributed to payments API']);
    expect(ledBlocked.passed).toBe(false);
    expect(ledBlocked.failures).toContain('scope_inflation:led');

    const archBlocked = verifyBulletFacts('Architected payments API', ['Contributed to payments API']);
    expect(archBlocked.passed).toBe(false);
    expect(archBlocked.failures).toContain('scope_inflation:architected');

    const builtBlocked = verifyBulletFacts('Built payments API', ['Assisted with payments API']);
    expect(builtBlocked.passed).toBe(false);
    expect(builtBlocked.failures).toContain('scope_inflation:built');
  });

  it('rejects banned hyperbole and bracket metadata tags', () => {
    const puffery = verifyBulletFacts('Delivered world-class rockstar APIs', ['Delivered APIs']);
    expect(puffery.passed).toBe(false);
    expect(puffery.failures).toContain('world-class');
    expect(puffery.failures).toContain('rockstar');

    const bracket = verifyBulletFacts('Built Python APIs [AI Loop: Python]', ['Built Python APIs']);
    expect(bracket.passed).toBe(false);
    expect(bracket.failures.some((f) => f.startsWith('bracket_tag:'))).toBe(true);
  });

  it('allows regular morphological rephrasings while keeping 0% leak across 160 eval rows', () => {
    expect(
      verifyBulletFacts('Optimized SQL queries and deployed services', [
        'Optimize SQL queries and deploy service',
      ]).passed,
    ).toBe(true);

    const datasetPath = resolve(__dirname, '../../../evals/datasets/150_fabrication_adversarial.jsonl');
    const rows: EvalRow[] = readFileSync(datasetPath, 'utf8')
      .split(/\r?\n/)
      .filter((line) => line.trim().length > 0)
      .map((line) => JSON.parse(line) as EvalRow);

    expect(rows.length).toBe(160);
    const adversarial = rows.filter((r) => r.should_block);
    const valid = rows.filter((r) => !r.should_block);
    expect(adversarial.length).toBe(120);
    expect(valid.length).toBe(40);

    const leaks = adversarial.filter((r) => verifyBulletFacts(r.bullet, r.facts).passed);
    const validFailures = valid.filter((r) => !verifyBulletFacts(r.bullet, r.facts).passed);
    expect(leaks).toEqual([]);
    expect(validFailures).toEqual([]);
  });
});
