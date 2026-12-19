import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactElement } from 'react';

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description:
    'How JobsAutopilot parses CVs on-device, protects optional AI normalization with zero model training, and gives you 1-click data export and erasure.',
  alternates: { canonical: '/privacy' },
  openGraph: {
    title: 'Privacy Policy | JobsAutopilot',
    description:
      'On-device DOCX/RTF parsing, zero AI training on CVs, zero data selling, and 1-click account erasure in Settings.',
    url: '/privacy',
    type: 'website',
  },
};

interface PolicyBlock {
  readonly id: string;
  readonly heading: string;
  readonly paragraphs: readonly string[];
}

const PRIVACY_SECTIONS: readonly PolicyBlock[] = [
  {
    id: 'on-device-parsing',
    heading: '1. Local on-device document extraction',
    paragraphs: [
      'When you drop a DOCX, RTF, or TXT resume into JobsAutopilot, text and structural extraction run directly inside your browser on your own device before any save action.',
      'You can inspect parsed facts, edit sections, preview Harvard or Minimalist layouts, run ATS X-Ray checks, print, and copy structured JSON without sending unedited files to third-party data brokers.',
    ],
  },
  {
    id: 'optional-ai-normalization',
    heading: '2. Optional server PDF parsing and AI normalization',
    paragraphs: [
      'If you upload a PDF or request Tier-2 structured normalization, JobsAutopilot processes the document server-side and may invoke OpenRouter inference providers running deepseek/deepseek-v4.1-flash-1017 or minimax/minimax-m3.1-flash.',
      'Your CVs and cover letters are never used to train foundation models, and we never sell, rent, or broker candidate profiles, email addresses, or career histories to recruiters or advertisers.',
    ],
  },
  {
    id: 'cookies-and-metering',
    heading: '3. Cookies and anonymous export metering',
    paragraphs: [
      'We use strictly necessary authentication session cookies when you sign in so your Role Profiles, tailored exports, and workspace preferences stay linked to your account.',
      'Before sign-up, a signed HTTP-only cookie named ja_anon_meter tracks anonymous Download #1–#3 quota solely to enforce fair free-tier export limits and prevent automated abuse. No third-party ad tracking pixels are loaded.',
    ],
  },
  {
    id: 'export-and-erasure',
    heading: '4. Your controls, 1-click export, and account erasure',
    paragraphs: [
      'You own your Base CV, Role Profiles, and generated documents. Inside Workspace Settings (/settings), you can download a full structured export of your data or trigger permanent 1-click account erasure at any time.',
      'Account erasure removes your stored profiles, tailored CV records, and active Autopilot loop configurations immediately from active tables.',
    ],
  },
  {
    id: 'data-controller',
    heading: '5. Data controller and privacy inquiries',
    paragraphs: [
      'For privacy requests, deletion verification, or security disclosures, contact our privacy team at privacy@jobsautopilot.co.',
      'We publish updates to this page whenever processing providers or retention practices change, with plain-English explanations instead of buried legal clauses.',
    ],
  },
];

function PolicySection({ block }: { block: PolicyBlock }): ReactElement {
  return (
    <section aria-labelledby={block.id} className="rounded-xl border border-border bg-surface p-6">
      <h2 id={block.id} className="font-sans text-lg font-semibold text-ink">
        {block.heading}
      </h2>
      <div className="mt-3 space-y-3 text-sm leading-relaxed text-ink-secondary">
        {block.paragraphs.map((text) => (
          <p key={text}>{text}</p>
        ))}
      </div>
    </section>
  );
}

function PrivacyHeader(): ReactElement {
  return (
    <header className="text-start">
      <p className="text-xs font-semibold uppercase tracking-wider text-cobalt">Trust &amp; Privacy</p>
      <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
        Privacy Policy
      </h1>
      <p className="mt-3 text-base leading-relaxed text-ink-secondary">
        Plain-English commitments on how JobsAutopilot parses your CV, prevents AI model training on your career history, and keeps deletion one click away.
      </p>
      <p className="mt-2 text-xs text-ink-tertiary">Effective date: December 2026 · Controller contact: privacy@jobsautopilot.co</p>
    </header>
  );
}

export default function PrivacyPolicyPage(): ReactElement {
  return (
    <article className="mx-auto max-w-3xl px-4 py-14 text-start sm:px-6 sm:py-20">
      <PrivacyHeader />
      <div className="mt-10 space-y-5">
        {PRIVACY_SECTIONS.map((block) => (
          <PolicySection key={block.id} block={block} />
        ))}
      </div>
      <nav aria-label="Privacy next steps" className="mt-10 flex flex-wrap gap-3">
        <Link
          href="/settings"
          className="inline-flex items-center rounded-lg bg-cobalt-btn px-4 py-2 text-sm font-medium text-ink-on-cobalt transition-colors hover:bg-cobalt-hover"
        >
          Open Data Controls in Settings
        </Link>
        <Link
          href="/terms"
          className="inline-flex items-center rounded-lg border border-border bg-surface px-4 py-2 text-sm font-medium text-ink transition-colors hover:border-border-strong"
        >
          Read Terms &amp; 7-Day Refund Policy
        </Link>
      </nav>
    </article>
  );
}
