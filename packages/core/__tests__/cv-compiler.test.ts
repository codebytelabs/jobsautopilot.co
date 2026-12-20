import { describe, expect, it } from 'vitest';
import { CV_ARCHETYPES } from '../src/country/archetype-resolver';
import { buildSampleCvCompilerInput, evaluateCompiledCvAts } from '../src/tailoring/ats-verifier';
import {
  compileLatexCv,
  compileLatexCvFromDoc,
  compileMarkdownCv,
  compilePrintHtmlCv,
  compilePrintHtmlCvFromDoc,
  escapeHtml,
  escapeLatex,
  type CvCompilerInput,
} from '../src/tailoring/cv-compiler';
import { buildCanonicalCvDocument } from '../src/tailoring/cv-document';
import { restitchCvForJob } from '../src/tailoring/restitcher';
import type { PortalJob } from '../src/types/autopilot';
import { DEFAULT_ANSWER_VAULT, type CvVisualTheme } from '../src/types/studio-v3';

const ALL_THEMES: CvVisualTheme[] = [
  'classic_engineering',
  'engineering_ats',
  'harvard_finance',
  'modern_minimal',
  'executive_international',
];

function makeRichInput(overrides: Partial<CvCompilerInput> = {}): CvCompilerInput {
  const base = buildSampleCvCompilerInput('americas_letter');
  const richBase = {
    ...base.baseCv,
    email: 'alex.rivera@example.com',
    phone: '+1 (415) 555-0194',
    linkedinUrl: 'linkedin.com/in/alexrivera',
    githubUrl: 'github.com/alexrivera',
    skills: ['Go', 'TypeScript', 'PostgreSQL', 'Kubernetes', 'AWS', 'React'],
  };
  return {
    ...base,
    baseCv: richBase,
    packet: { ...base.packet, reorderedSkills: richBase.skills },
    vault: { ...base.vault, compensationExpectation: '$220k base' },
    ...overrides,
  };
}

describe('cv-compiler (GS-05 + CV-06)', () => {
  it('escapes LaTeX and HTML special characters strictly', () => {
    expect(escapeLatex('42% uplift & $140M #1_a{b}~^\\')).toBe(
      '42\\% uplift \\& \\$140M \\#1\\_a\\{b\\}\\textasciitilde{}\\textasciicircum{}\\textbackslash{}',
    );
    expect(escapeHtml('<script>alert("xss")</script> & \'test\'')).toBe(
      '&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt; &amp; &#39;test&#39;',
    );
  });

  it('adapts paper size between americas_letter and eu_dach_a4', () => {
    const letter = compileLatexCv(buildSampleCvCompilerInput('americas_letter'));
    const dach = compileLatexCv(buildSampleCvCompilerInput('eu_dach_a4'));
    expect(letter).toContain('\\documentclass[letterpaper,11pt]{article}');
    expect(dach).toContain('\\documentclass[a4paper,11pt]{article}');
    expect(letter).not.toContain('a4paper');

    const letterHtml = compilePrintHtmlCv(buildSampleCvCompilerInput('americas_letter'));
    const dachHtml = compilePrintHtmlCv(buildSampleCvCompilerInput('eu_dach_a4'));
    expect(letterHtml).toContain('size: letter');
    expect(dachHtml).toContain('size: A4');
  });

  it('emits real Jake LaTeX with titlesec, resumeSubheading, pdfgentounicode, hyperref, and 5 distinct themes', () => {
    const input = makeRichInput();
    const tex = compileLatexCv(input);
    expect(tex).toContain('\\usepackage{titlesec}');
    expect(tex).toContain('\\titlerule');
    expect(tex).toContain('\\scshape');
    expect(tex).toContain('\\resumeSubheading');
    expect(tex).toContain('\\pdfgentounicode=1');
    expect(tex).toContain('\\setcounter{secnumdepth}{0}');
    expect(tex).toContain('\\href{mailto:alex.rivera@example.com}');
    expect(tex).toContain('\\href{https://linkedin.com/in/alexrivera}{\\underline{LinkedIn}}');
    expect(tex).toContain('\\textbf{Languages}{: Go, TypeScript}');
    expect(tex).not.toMatch(/[^\\]%/);

    const doc = buildCanonicalCvDocument({ baseCv: input.baseCv, packet: input.packet, archetype: 'americas_letter', vault: input.vault });
    expect(compileLatexCv(doc)).toBe(compileLatexCvFromDoc(doc));
    expect(compileLatexCv(input.baseCv, input.packet, 'americas_letter', 'classic_engineering', input.vault)).toBe(tex);

    const rendered = ALL_THEMES.map((theme) => compileLatexCv({ ...input, theme }));
    expect(new Set(rendered).size).toBe(5);
    expect(rendered[3]).toContain('\\renewcommand{\\familydefault}{\\sfdefault}');
    expect(rendered[3]).toContain('37,99,235');
    expect(rendered[4]).toContain('27,54,93');
  });

  it('neutralizes <script> and javascript: URLs in Print HTML and renders 5 distinct theme stylesheets', () => {
    const base = makeRichInput();
    const xssInput = makeRichInput({
      baseCv: {
        ...base.baseCv,
        fullName: 'Alex <script>alert(1)</script> Rivera',
        portfolioUrl: 'javascript:alert(1)',
        experiences: [{
          ...base.baseCv.experiences[0]!,
          bullets: ['Reduced latency <img src=x onerror=alert(1)> by 40%'],
        }],
      },
    });
    const html = compilePrintHtmlCv(xssInput);
    expect(html).not.toContain('<script>');
    expect(html).not.toContain('<img ');
    expect(html).not.toContain('javascript:');
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(html).toContain('break-inside: avoid');
    expect(html).toContain('padding-inline-start');
    expect(html).toContain('text-align: end');
    expect(html).not.toMatch(/text-align:\s*(left|right)|margin-left|padding-left|border-left/i);
    expect(html).toContain('mailto:alex.rivera@example.com');
    expect(html).toContain('https://linkedin.com/in/alexrivera');

    const doc = buildCanonicalCvDocument({ baseCv: base.baseCv, packet: base.packet, archetype: 'uk_commonwealth_a4', vault: base.vault });
    expect(compilePrintHtmlCv(doc)).toBe(compilePrintHtmlCvFromDoc(doc));

    const themeHtmls = ALL_THEMES.map((theme) => compilePrintHtmlCv({ ...base, theme }));
    expect(new Set(themeHtmls).size).toBe(5);
    expect(themeHtmls[2]).toContain('data-theme="harvard_finance"');
    expect(themeHtmls[3]).toContain('#2563eb');
    expect(themeHtmls[4]).toContain('#1b365d');
  });

  it('produces clean Markdown with categorized skills, Experience before Education, and zero leaks', () => {
    const base = makeRichInput();
    const job: PortalJob = {
      id: 'j1', title: 'Staff Engineer', company: 'Stripe', location: 'San Francisco, CA',
      countryCode: 'US', workMode: 'hybrid', salaryLabel: '$200k', salaryMinUsd: 200000,
      atsProvider: 'Greenhouse', directAutoApplySupported: true, hasCaptchaOrLoginWall: false,
      visaFriendly: true, verifiedActive: true, postedAgo: '1h', matchedLoopId: base.loop.id,
      matchScore: 95, matchReasons: ['Go'], requiredSkills: ['Go'],
      descriptionSummary: 'Scale systems', sourceUrl: 'https://example.com', status: 'needs_1click',
    };
    const packet = restitchCvForJob(base.baseCv, base.loop, job);
    const usMd = compileMarkdownCv({ ...base, packet, archetype: 'americas_letter' });
    expect(usMd).toContain('- **Languages:** Go, TypeScript');
    expect(usMd).toContain('[LinkedIn](https://linkedin.com/in/alexrivera)');
    expect(usMd).not.toContain('Tailored for');
    expect(usMd).not.toContain('Compensation:');
    // LR-05 override: Letter retains a grounded summary by default unless user explicitly opts out.
    expect(usMd).toContain('## Summary');
    expect(usMd.indexOf('## Experience')).toBeLessThan(usMd.indexOf('## Education'));

    const dachMd = compileMarkdownCv({ ...base, packet, archetype: 'eu_dach_a4' });
    expect(dachMd.indexOf('## Experience')).toBeLessThan(dachMd.indexOf('## Skills'));

    const auMd = compileMarkdownCv({ ...base, packet, archetype: 'oceania_a4' });
    expect(auMd).toContain('## Referees');
  });

  it('flags regional photo warnings and surfaces archetype page budgets in ATS verifier', () => {
    const base = buildSampleCvCompilerInput('americas_letter');
    const clean = evaluateCompiledCvAts(base);
    expect(clean.checks.find((c) => c.label === 'Regional photo policy')?.ok).toBe(true);

    const risky = evaluateCompiledCvAts({
      ...base,
      vault: { ...DEFAULT_ANSWER_VAULT, showPhotoPlaceholder: true },
    });
    expect(risky.checks.find((c) => c.label === 'Regional photo policy')?.ok).toBe(false);
    expect(risky.score).toBeLessThan(clean.score);

    const report = evaluateCompiledCvAts(buildSampleCvCompilerInput('uk_commonwealth_a4'));
    expect(report.maxPages).toBe(CV_ARCHETYPES.uk_commonwealth_a4.maxPages);
    expect(report.score).toBeGreaterThan(0);
  });
});
