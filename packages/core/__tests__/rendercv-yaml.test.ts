import { existsSync } from 'node:fs';
import path from 'node:path';
import { PDFDocument } from 'pdf-lib';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildCanonicalCvDocument } from '../src/tailoring/cv-document';
import { compileRenderCvYaml, sanitizeRenderCvText } from '../src/tailoring/rendercv-yaml';
import { tryRenderCvSandbox } from '../src/server/rendercv-client';
import type { BaseCvProfile } from '../src/types/autopilot';
import { DEFAULT_ANSWER_VAULT, type CvVisualTheme } from '../src/types/studio-v3';

function makeAlexBaseCv(overrides: Partial<BaseCvProfile> = {}): BaseCvProfile {
  return {
    fullName: 'Alex Rivera',
    headline: 'Principal Backend & AI Platform Engineer',
    location: 'San Francisco, CA',
    email: 'alex.rivera@example.com',
    phone: '+1 (415) 555-0194',
    linkedinUrl: 'https://www.linkedin.com/in/alexrivera/',
    githubUrl: 'github.com/alexrivera',
    portfolioUrl: 'alexrivera.dev',
    summary: 'Principal engineer scaling Go payment pipelines and production RAG systems.',
    skills: [
      'Go', 'TypeScript', 'Python', 'Next.js', 'React', 'Node.js',
      'PostgreSQL', 'Kafka', 'Kubernetes', 'Docker', 'AWS', 'Terraform',
      'RAG', 'LLM Evals', 'pgvector', 'Redis', 'gRPC', 'Stripe',
    ],
    education: 'B.S. in Computer Science — University of California, Berkeley',
    languages: ['English (Native)', 'Spanish (Conversational)'],
    experiences: [
      {
        id: 'exp-1',
        roleTitle: 'Staff Infrastructure Engineer',
        company: 'PayFlow Systems',
        period: '2023 – Present',
        location: 'San Francisco, CA (Hybrid)',
        bullets: [
          'Architected Kafka payment pipelines in Go processing 42,000 events/sec at 18ms p99 latency.',
          'Scaled Kubernetes and Terraform multi-cluster failover for PostgreSQL, cutting latency by 38%.',
        ],
      },
      {
        id: 'exp-2',
        roleTitle: 'Senior AI Platform Engineer',
        company: 'Verve AI',
        period: '2021 – 2023',
        location: 'New York, NY (Remote)',
        bullets: [
          'Orchestrated hybrid RAG pipelines using Python, pgvector, and PostgreSQL over 14M records.',
          'Built Node.js billing workers handling $140M+ in annualized merchant GMV.',
        ],
      },
    ],
    sourceFileName: 'Alex_Rivera_2026.pdf',
    updatedAt: '2026-12-01T09:30:00Z',
    ...overrides,
  };
}

function findLocalRenderCv(): string | null {
  const candidates = [
    path.resolve(process.cwd(), '.venv/bin/rendercv'),
    path.resolve(process.cwd(), '../../.venv/bin/rendercv'),
  ];
  return candidates.find((p) => existsSync(p)) ?? null;
}

afterEach(() => {
  delete process.env.RENDERCV_SANDBOX_URL;
  delete process.env.ENABLE_LOCAL_RENDERCV;
  delete process.env.RENDERCV_BIN;
  vi.unstubAllGlobals();
});

describe('compileRenderCvYaml', () => {
  it('maps all 5 CvVisualTheme IDs to RenderCV 2.8 themes with clean margins and disabled chrome', () => {
    const expected: Record<CvVisualTheme, { theme: string; margin: string }> = {
      classic_engineering: { theme: 'sb2nov', margin: '0.55in' },
      engineering_ats: { theme: 'engineeringresumes', margin: '0.55in' },
      harvard_finance: { theme: 'harvard', margin: '0.6in' },
      modern_minimal: { theme: 'ink', margin: '0.65in' },
      executive_international: { theme: 'classic', margin: '0.65in' },
    };

    for (const [cvTheme, spec] of Object.entries(expected) as Array<[CvVisualTheme, { theme: string; margin: string }]>) {
      const doc = buildCanonicalCvDocument({ baseCv: makeAlexBaseCv(), archetype: 'americas_letter', theme: cvTheme });
      const yaml = compileRenderCvYaml(doc);
      expect(yaml).toContain(`theme: "${spec.theme}"`);
      expect(yaml).toContain(`top_margin: "${spec.margin}"`);
      expect(yaml).toContain('size: "us-letter"');
      expect(yaml).toContain('show_footer: false');
      expect(yaml).toContain('show_top_note: false');
    }
  });

  it('supports A4 sizing, bottom skills placement, categorized OneLineEntry skills, and social links', () => {
    const doc = buildCanonicalCvDocument({
      baseCv: makeAlexBaseCv(),
      archetype: 'eu_dach_a4',
      theme: 'executive_international',
      vault: { ...DEFAULT_ANSWER_VAULT, workAuthorizationSummary: 'EU Blue Card' },
    });
    const yaml = compileRenderCvYaml(doc);
    expect(yaml).toContain('size: "a4"');
    expect(yaml).toContain('network: "LinkedIn"\n      username: "alexrivera"');
    expect(yaml).toContain('network: "GitHub"\n      username: "alexrivera"');
    expect(yaml).toContain('website: "https://alexrivera.dev/"');
    expect(yaml).toContain('- label: "Languages"');
    expect(yaml).toContain('details: "Go, TypeScript, Python"');
    expect(yaml.indexOf('"Experience":')).toBeLessThan(yaml.indexOf('"Skills":'));
    expect(yaml).not.toContain('candidate@jobsautopilot.co');
  });

  it('neutralizes Typst injection directives and math tokens while preserving C#', () => {
    const hostile = makeAlexBaseCv({
      skills: ['C#', 'Go', '#read("/etc/passwd")'],
      experiences: [{
        id: 'exp-hostile',
        roleTitle: 'Engineer: #import("evil.typ")',
        company: 'Acme "Quoted" Inc\nNextLine',
        location: 'Remote',
        period: '2024',
        bullets: [
          'Blocked #read("/etc/shadow") and #include("x.typ") and $$x^2$$ payloads safely.',
        ],
      }],
    });
    const doc = buildCanonicalCvDocument({ baseCv: hostile, archetype: 'americas_letter' });
    const yaml = compileRenderCvYaml(doc);
    expect(yaml).not.toContain('#read');
    expect(yaml).not.toContain('#include');
    expect(yaml).not.toContain('#import');
    expect(yaml).not.toContain('$$');
    expect(yaml).toContain('C#');
    expect(sanitizeRenderCvText('C# #read("x")')).toBe('C# # read("x")');
  });
});

describe('tryRenderCvSandbox', () => {
  it('fails closed to null when sandbox and local CLI are disabled', async () => {
    const doc = buildCanonicalCvDocument({ baseCv: makeAlexBaseCv(), archetype: 'americas_letter' });
    const pdf = await tryRenderCvSandbox(compileRenderCvYaml(doc), 'letter');
    expect(pdf).toBeNull();
  });

  it('posts { source, paper } to RENDERCV_SANDBOX_URL and decodes pdf_base64', async () => {
    const fakePdf = Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\n%%EOF').toString('base64');
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      headers: new Headers({ 'content-type': 'application/json' }),
      json: async () => ({ pdf_base64: fakePdf }),
    });
    vi.stubGlobal('fetch', fetchMock);
    process.env.RENDERCV_SANDBOX_URL = 'http://sandbox.local:8085';

    const doc = buildCanonicalCvDocument({ baseCv: makeAlexBaseCv(), archetype: 'americas_letter' });
    const yaml = compileRenderCvYaml(doc);
    const bytes = await tryRenderCvSandbox(yaml, 'letter');

    expect(bytes).not.toBeNull();
    expect(new TextDecoder().decode(bytes?.slice(0, 5))).toBe('%PDF-');
    expect(fetchMock).toHaveBeenCalledWith(
      'http://sandbox.local:8085/compile',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ source: yaml, paper: 'letter' }),
      }),
    );
  });

  it('compiles real 1-page Letter and A4 Typst PDFs across all 5 themes when local rendercv is installed', async () => {
    const bin = findLocalRenderCv();
    if (!bin) return;
    process.env.ENABLE_LOCAL_RENDERCV = 'true';
    process.env.RENDERCV_BIN = bin;

    const themes: CvVisualTheme[] = [
      'classic_engineering',
      'engineering_ats',
      'harvard_finance',
      'modern_minimal',
      'executive_international',
    ];
    for (const theme of themes) {
      const letterDoc = buildCanonicalCvDocument({ baseCv: makeAlexBaseCv(), archetype: 'americas_letter', theme });
      const letterBytes = await tryRenderCvSandbox(compileRenderCvYaml(letterDoc), 'letter');
      expect(letterBytes).not.toBeNull();
      const letterPdf = await PDFDocument.load(letterBytes!);
      expect(letterPdf.getPageCount()).toBe(1);
      const { width, height } = letterPdf.getPage(0).getSize();
      expect(Math.round(width)).toBe(612);
      expect(Math.round(height)).toBe(792);
    }

    const a4Doc = buildCanonicalCvDocument({
      baseCv: makeAlexBaseCv(),
      archetype: 'global_universal_a4',
      theme: 'executive_international',
    });
    const a4Bytes = await tryRenderCvSandbox(compileRenderCvYaml(a4Doc), 'A4');
    expect(a4Bytes).not.toBeNull();
    const a4Pdf = await PDFDocument.load(a4Bytes!);
    const { width: a4W, height: a4H } = a4Pdf.getPage(0).getSize();
    expect(Math.round(a4W)).toBe(595);
    expect(Math.round(a4H)).toBe(842);
  }, 60_000);
});
