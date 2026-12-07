import { describe, expect, it } from 'vitest';
import { CV_ARCHETYPES } from '../src/country/archetype-resolver';
import { compileLatexCv, compilePrintHtmlCv, escapeLatex } from '../src/tailoring/cv-compiler';
import { buildSampleCvCompilerInput, evaluateCompiledCvAts } from '../src/tailoring/ats-verifier';
import { DEFAULT_ANSWER_VAULT } from '../src/types/studio-v3';

describe('cv-compiler (GS-05)', () => {
  it('escapes LaTeX special characters', () => {
    expect(escapeLatex('42% uplift')).toBe('42\\% uplift');
    expect(escapeLatex('$140M GMV')).toBe('\\$140M GMV');
    expect(escapeLatex('a_b{c}')).toBe('a\\_b\\{c\\}');
  });

  it('adapts paper size between americas_letter and eu_dach_a4', () => {
    const letter = compileLatexCv(buildSampleCvCompilerInput('americas_letter'));
    const dach = compileLatexCv(buildSampleCvCompilerInput('eu_dach_a4'));
    expect(letter).toContain('letterpaper');
    expect(dach).toContain('a4paper');
    expect(letter).not.toContain('a4paper');
    const letterHtml = compilePrintHtmlCv(buildSampleCvCompilerInput('americas_letter'));
    expect(letterHtml).toContain('size: letter');
    expect(compilePrintHtmlCv(buildSampleCvCompilerInput('eu_dach_a4'))).toContain('size: A4');
  });

  it('flags regional photo warnings in ATS verifier', () => {
    const base = buildSampleCvCompilerInput('americas_letter');
    const clean = evaluateCompiledCvAts(base);
    expect(clean.checks.find((c) => c.label === 'Regional photo policy')?.ok).toBe(true);

    const risky = evaluateCompiledCvAts({
      ...base,
      vault: { ...DEFAULT_ANSWER_VAULT, showPhotoPlaceholder: true },
    });
    const photoCheck = risky.checks.find((c) => c.label === 'Regional photo policy');
    expect(photoCheck?.ok).toBe(false);
    expect(risky.score).toBeLessThan(clean.score);
  });

  it('surfaces archetype policy page budgets', () => {
    const report = evaluateCompiledCvAts(buildSampleCvCompilerInput('uk_commonwealth_a4'));
    expect(report.maxPages).toBe(CV_ARCHETYPES.uk_commonwealth_a4.maxPages);
    expect(report.score).toBeGreaterThan(0);
  });
});