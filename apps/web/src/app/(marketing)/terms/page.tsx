import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactElement } from 'react';

export const metadata: Metadata = {
  title: 'Terms of Service & Fair Billing',
  description:
    'JobsAutopilot terms: Free Explorer limits, zero auto-renew Sprint Passes, 1-click cancellation, 7-day fair refund policy, and human-in-the-loop review.',
  alternates: { canonical: '/terms' },
  openGraph: {
    title: 'Terms of Service & Fair Billing | JobsAutopilot',
    description:
      'Transparent Free Explorer limits, non-renewing Sprint Passes, 1-click cancel, and 7-day automatic refund guarantee.',
    url: '/terms',
    type: 'website',
  },
};

interface TermsBlock {
  readonly id: string;
  readonly heading: string;
  readonly paragraphs: readonly string[];
}

const TERMS_SECTIONS: readonly TermsBlock[] = [
  {
    id: 'free-explorer',
    heading: '1. Free Explorer limits and forever-free features',
    paragraphs: [
      'Free Explorer accounts include 3 watermark-free combined CV and Cover Letter exports, up to 2 Role Profiles, and 1 active Autopilot loop for 7 days.',
      'Core workspace tools remain free forever with no paywall: Base CV editing, structured Section and JSON views, Paper Preview, ATS X-Ray keyword inspection, browser print, and plain-text copy.',
    ],
  },
  {
    id: 'paid-plans',
    heading: '2. Paid plans and zero auto-renew Sprint Passes',
    paragraphs: [
      'Paid options are published openly: Starter at $12/month (and regional PPP where supported), 30-Day Sprint Pass at $39 one-time, 90-Day Pass at $79 one-time, and Pro at $29/month.',
      'Both the 30-Day Sprint Pass ($39) and 90-Day Pass ($79) are single fixed-term purchases with zero auto-renew. When your sprint ends, your account returns smoothly to Free Explorer without surprise charges.',
    ],
  },
  {
    id: 'one-click-cancel',
    heading: '3. 1-Click Cancel Guarantee',
    paragraphs: [
      'Rolling monthly subscriptions (Starter $12/mo and Pro $29/mo) can be canceled in one click directly inside Billing (/billing) or Workspace Settings (/settings).',
      'We never require phone calls, support tickets, retention mazes, or mandatory exit surveys to stop a recurring plan. Cancellation takes effect at the end of the current billing period.',
    ],
  },
  {
    id: 'fair-refund-policy',
    heading: '4. 7-Day Fair Refund Policy',
    paragraphs: [
      'If you purchase a paid plan or Sprint Pass and request a refund within 7 calendar days while having generated fewer than 10 tailored CVs on that purchase, your refund is approved automatically in full.',
      'Requests outside those thresholds (after 7 days or 10 or more tailored CVs used) are reviewed promptly by a human support engineer for billing errors, duplicate charges, or service failures.',
    ],
  },
  {
    id: 'human-in-the-loop',
    heading: '5. Human-in-the-loop responsibility and acceptable use',
    paragraphs: [
      'JobsAutopilot enforces fact-locking so tailored CVs stay grounded in your uploaded Base CV, and provides 1-click Human-in-the-Loop (HITL) Extension Quick-Fill so you stay in control.',
      'You remain responsible for reviewing every tailored resume, cover letter, and employer form submission for accuracy before applying. Automated scraping abuse, multi-account quota evasion, or unlawful use is prohibited.',
    ],
  },
];

function TermsSection({ block }: { block: TermsBlock }): ReactElement {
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

function TermsHeader(): ReactElement {
  return (
    <header className="text-start">
      <p className="text-xs font-semibold uppercase tracking-wider text-cobalt">Terms &amp; Billing Guarantee</p>
      <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
        Terms of Service &amp; Fair Refund Policy
      </h1>
      <p className="mt-3 text-base leading-relaxed text-ink-secondary">
        Straightforward rules with zero dark patterns: public pricing, non-renewing Sprint Passes, 1-click cancellation, and an automatic 7-day refund window.
      </p>
      <p className="mt-2 text-xs text-ink-tertiary">Effective date: December 2026 · Questions: privacy@jobsautopilot.co</p>
    </header>
  );
}

export default function TermsPage(): ReactElement {
  return (
    <article className="mx-auto max-w-3xl px-4 py-14 text-start sm:px-6 sm:py-20">
      <TermsHeader />
      <div className="mt-10 space-y-5">
        {TERMS_SECTIONS.map((block) => (
          <TermsSection key={block.id} block={block} />
        ))}
      </div>
      <nav aria-label="Terms next steps" className="mt-10 flex flex-wrap gap-3">
        <Link
          href="/billing"
          className="inline-flex items-center rounded-lg bg-cobalt-btn px-4 py-2 text-sm font-medium text-ink-on-cobalt transition-colors hover:bg-cobalt-hover"
        >
          Manage Plan &amp; Billing
        </Link>
        <Link
          href="/privacy"
          className="inline-flex items-center rounded-lg border border-border bg-surface px-4 py-2 text-sm font-medium text-ink transition-colors hover:border-border-strong"
        >
          Read Privacy Policy
        </Link>
      </nav>
    </article>
  );
}
