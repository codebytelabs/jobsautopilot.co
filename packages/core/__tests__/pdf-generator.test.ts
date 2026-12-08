import { inflateSync } from 'node:zlib';
import { PDFDict, PDFDocument, PDFName, PDFRawStream, PDFString } from 'pdf-lib';
import { describe, expect, it } from 'vitest';
import type { DocxResumePayload } from '../src/docx/generator';
import { generateCvPdfBuffer, generatePdfBuffer } from '../src/server/pdf';
import { sanitizeWinAnsi } from '../src/server/pdf-layout';
import { buildCanonicalCvDocument, type CanonicalCvDocument } from '../src/tailoring/cv-document';
import type { BaseCvProfile } from '../src/types/autopilot';
import { DEFAULT_ANSWER_VAULT, type CvVisualTheme } from '../src/types/studio-v3';

const ALL_THEMES: readonly CvVisualTheme[] = [
  'classic_engineering',
  'engineering_ats',
  'harvard_finance',
  'modern_minimal',
  'executive_international',
];

function buildAlexRiveraProfile(): BaseCvProfile {
  return {
    fullName: 'Alex Rivera',
    headline: 'Principal Backend & AI Platform Engineer',
    location: 'San Francisco, CA',
    email: 'alex.rivera@example.com',
    phone: '+1 (415) 555-0194',
    linkedinUrl: 'linkedin.com/in/alexrivera',
    githubUrl: 'github.com/alexrivera',
    portfolioUrl: 'alexrivera.dev',
    summary: 'Principal engineer with 7+ years scaling distributed Go/TypeScript payment systems and RAG pipelines.',
    skills: ['Go', 'TypeScript', 'Python', 'PostgreSQL', 'Kafka', 'Kubernetes', 'Docker', 'AWS', 'Terraform', 'RAG', 'Redis', 'gRPC'],
    education: 'B.S. in Computer Science — University of California, Berkeley',
    languages: ['English (Native)', 'Spanish (Conversational)'],
    experiences: [
      {
        id: 'exp-1', roleTitle: 'Staff Infrastructure Engineer', company: 'PayFlow Systems', period: '2023 – Present', location: 'San Francisco, CA',
        bullets: [
          'Architected Kafka zero-loss payment settlement pipelines in Go processing 42,000 events/sec at 18ms p99 latency across 3 AWS regions with automated schema governance.',
          'Scaled Kubernetes and Terraform multi-cluster failover for PostgreSQL and Redis, cutting p99 checkout tail latency by 38% during peak traffic.',
        ],
      },
      {
        id: 'exp-2', roleTitle: 'Senior AI Platform Engineer', company: 'Verve AI', period: '2021 – 2023', location: 'New York, NY',
        bullets: [
          'Orchestrated hybrid RAG pipelines using Python, pgvector, and PostgreSQL over 14M indexed enterprise records with 94% retrieval precision.',
          'Engineered deterministic LLM Evals harnesses in TypeScript, catching 99.2% of grounding regressions before release.',
        ],
      },
      {
        id: 'exp-3', roleTitle: 'Full-Stack Software Engineer', company: 'Beacon Commerce', period: '2019 – 2021', location: 'Austin, TX',
        bullets: [
          'Shipped multi-currency Next.js storefront checkout integrated with Stripe Billing, lifting conversion by 22%.',
          'Built Node.js webhook ingestion workers handling $140M+ in annualized merchant GMV with idempotent retries.',
        ],
      },
      {
        id: 'exp-4', roleTitle: 'Software Engineer', company: 'CloudScale Labs', period: '2018 – 2019', location: 'Seattle, WA',
        bullets: ['Delivered containerized Go telemetry collectors across 1,200+ Kubernetes nodes with zero dropped metric batches.'],
      },
    ],
    sourceFileName: 'Alex_Rivera_2026.pdf',
    updatedAt: '2026-12-01T09:30:00Z',
  };
}

function buildSampleDoc(theme: CvVisualTheme, archetype: 'americas_letter' | 'eu_dach_a4' = 'americas_letter'): CanonicalCvDocument {
  return buildCanonicalCvDocument({
    baseCv: buildAlexRiveraProfile(),
    archetype,
    theme,
    vault: { ...DEFAULT_ANSWER_VAULT, workAuthorizationSummary: 'EU Blue Card', noticePeriodLabel: '30 days', showPhotoPlaceholder: archetype === 'eu_dach_a4' },
  });
}

function buildLegacyPayload(bulletCount = 4): DocxResumePayload {
  const bullets = Array.from({ length: bulletCount }, (_, idx) =>
    `Bullet ${idx + 1} • Built distributed telemetry — reduced latency 34% · saved $120k/yr (José / 東京 / مهندس)`,
  );
  return {
    country_pack: 'us',
    contact: { full_name: 'Ada Lovelace', email: 'ada@example.com', phone: '+1 555 0100', location: 'Austin, TX · linkedin.com/in/ada' },
    sections: [
      { key: 'summary', heading: 'Summary', paragraphs: ['Platform engineer shipping reliable APIs — 99.99% uptime across 12 regions.'], entries: [] },
      { key: 'experience', heading: 'Experience', paragraphs: [], entries: [{ title: 'Staff Platform Engineer', subtitle: 'CloudCore · Austin, TX', meta: '2022 — Present', paragraphs: [], bullets }] },
    ],
  };
}

async function inspectPdf(bytes: Uint8Array): Promise<{ streams: string[]; baseFonts: string[]; uris: string[] }> {
  const doc = await PDFDocument.load(bytes);
  const streams: string[] = [];
  const baseFonts: string[] = [];
  const uris: string[] = [];
  for (const [, obj] of doc.context.enumerateIndirectObjects()) {
    if (obj instanceof PDFRawStream) {
      streams.push(inflateSync(obj.contents).toString('latin1'));
    } else if (obj instanceof PDFDict) {
      const bf = obj.get(PDFName.of('BaseFont'));
      if (bf) baseFonts.push(bf.toString());
      const action = obj.get(PDFName.of('A'));
      if (action instanceof PDFDict) {
        const uriObj = action.get(PDFName.of('URI'));
        if (uriObj instanceof PDFString) uris.push(uriObj.decodeText());
      }
    }
  }
  return { streams, baseFonts, uris };
}

describe('CV-04 pdf-lib publication engine', () => {
  it('preserves WinAnsi bullets, dashes, middle dots, and transliterates/strips unsupported scripts', () => {
    const cleaned = sanitizeWinAnsi('“Quoted” ‘text’ … • — – · € ₹ → 🚀 日本語 العربية');
    expect(cleaned).toContain('•');
    expect(cleaned).toContain('—');
    expect(cleaned).toContain('–');
    expect(cleaned).toContain('·');
    expect(cleaned).toContain('INR');
    expect(cleaned).toContain('->');
    expect(cleaned).not.toContain('🚀');
    expect(cleaned).not.toContain('日本語');
  });

  it('produces 5 distinct PDFs across all themes with embedded TTF fonts and 1-page Letter fit', async () => {
    const streamFingerprints = new Set<string>();
    for (const theme of ALL_THEMES) {
      const bytes = await generateCvPdfBuffer(buildSampleDoc(theme, 'americas_letter'), { useSandbox: false });
      expect(bytes.byteLength).toBeGreaterThan(15_000);
      expect(Buffer.from(bytes.slice(0, 5)).toString('ascii')).toBe('%PDF-');
      const loaded = await PDFDocument.load(bytes);
      expect(loaded.getPageCount()).toBe(1);
      const { width, height } = loaded.getPage(0).getSize();
      expect(width).toBeCloseTo(612, 1);
      expect(height).toBeCloseTo(792, 1);

      const { streams, baseFonts, uris } = await inspectPdf(bytes);
      streamFingerprints.add(streams.join('\n'));
      const expectedFamily = theme === 'harvard_finance' ? 'EBGaramond' : theme === 'executive_international' ? 'NotoSans' : 'LiberationSerif';
      expect(baseFonts.some((f) => f.includes(expectedFamily))).toBe(true);
      expect(baseFonts.some((f) => f.includes('Bold'))).toBe(true);
      expect(uris).toContain('mailto:alex.rivera@example.com');
      expect(uris).toContain('https://linkedin.com/in/alexrivera');
      expect(uris).toContain('https://github.com/alexrivera');
      expect(uris).toContain('https://alexrivera.dev');
    }
    expect(streamFingerprints.size).toBe(5);
  });

  it('renders valid A4 dimensions (595 x 842 pts) for A4 archetypes and photo box on executive_international', async () => {
    const bytes = await generateCvPdfBuffer(buildSampleDoc('executive_international', 'eu_dach_a4'), { useSandbox: false });
    const loaded = await PDFDocument.load(bytes);
    const { width, height } = loaded.getPage(0).getSize();
    expect(width).toBeCloseTo(595.28, 1);
    expect(height).toBeCloseTo(841.89, 1);
    const { streams } = await inspectPdf(bytes);
    const joined = streams.join('\n');
    expect(joined).toContain('0.97 0.98 0.99 rg'); // photo box fill
    expect(joined).toContain('<0050>'); // 'P' in /ToUnicode CMap for "PHOTO"
  });

  it('supports legacy DocxResumePayload, multi-page pagination, and optional sandbox bridge', async () => {
    const multiPage = await generatePdfBuffer(buildLegacyPayload(75), { paperSize: 'A4', theme: 'engineering_ats', useSandbox: false });
    const loaded = await PDFDocument.load(multiPage);
    expect(loaded.getPageCount()).toBeGreaterThanOrEqual(2);

    const fakeSandbox = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x37]);
    const fromSandbox = await generateCvPdfBuffer(buildSampleDoc('harvard_finance'), {
      sandboxRenderer: async () => fakeSandbox,
    });
    expect(fromSandbox).toEqual(fakeSandbox);
  });
});
