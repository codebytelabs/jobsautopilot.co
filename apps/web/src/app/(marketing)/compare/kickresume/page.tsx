import type { Metadata } from 'next';
import type { ReactElement } from 'react';
import {
  ComparisonPageView,
  type ComparisonPageData,
} from '../../../../components/marketing/comparison-page-view';
import { JsonLdScript, buildComparisonJsonLd } from '../../../../lib/seo/json-ld';
import { buildPageMetadata, type FaqEntry } from '../../../../lib/seo/site-metadata';
import { CompareFaqSection } from '../compare-faq-section';

export const metadata: Metadata = buildPageMetadata({
  title: 'JobsAutopilot vs Kickresume',
  description:
    'Compare JobsAutopilot vs Kickresume: transparent export caps, single-column ATS PDFs, multi-loop Autopilot, and non-renewing $39 Sprint Passes.',
  path: '/compare/kickresume',
});

const KICKRESUME_COMPARISON: ComparisonPageData = {
  competitorName: 'Kickresume',
  eyebrow: 'Honest Platform Comparison',
  title: 'JobsAutopilot vs Kickresume',
  subtitle:
    'Built for job seekers who want explicit export quotas without surprise mid-cycle AI lockouts, single-column ATS-safe PDFs, and multi-loop job discovery.',
  verificationNote:
    'Based on publicly reported user reviews and published pricing; verify competitor plans directly.',
  rows: [
    {
      criterion: 'Transparent quotas vs hidden AI caps',
      jobsAutopilot:
        'Explicit published export limits per plan (3 free, 50/mo Starter, 120 30-Day Sprint, 360 90-Day Pass, 150/mo Pro) with zero hidden mid-cycle AI lockouts.',
      competitor:
        'Advertises "$24/mo unlimited" AI access, where users have publicly reported unexpected mid-cycle AI usage caps and lockouts.',
    },
    {
      criterion: 'ATS parser reliability & column layout',
      jobsAutopilot:
        'Single-column RenderCV-inspired themes (Harvard, Minimalist, Jake’s Classic, Tech Dense, Executive Global) engineered for clean linear ATS text extraction.',
      competitor:
        'Visual two-column and sidebar templates that look polished to humans but frequently scramble reading order in legacy enterprise ATS parsers.',
    },
    {
      criterion: 'End-to-end workflow vs builder-only',
      jobsAutopilot:
        'Multi-loop Job Autopilot discovers roles globally, scores fit across 10 dimensions, pairs matched Cover Letters, and prepares Guided Apply Kits (Copy Answer Vault + Open Official Posting).',
      competitor:
        'Primarily a standalone resume and cover letter builder, leaving job discovery, multi-role targeting, and application tracking manual.',
    },
    {
      criterion: 'Sprint Passes & cancellation control',
      jobsAutopilot:
        'One-time 30-Day Sprint ($39) and 90-Day Pass ($79) with zero auto-renew, plus 1-click cancel on Starter ($12/mo) and Pro ($29/mo) and 7-day fair refunds.',
      competitor:
        'Recurring subscription tiers focused on monthly or quarterly billing renewals.',
    },
    {
      criterion: 'Fact-locked career integrity',
      jobsAutopilot:
        'Strictly grounded in your uploaded Base CV Fact Ledger with ATS X-Ray gap flags — never invents degrees, employers, or metrics.',
      competitor:
        'Prompt-driven AI writer suggestions that candidates must audit manually against their verified experience.',
    },
    {
      criterion: 'Export formats & privacy',
      jobsAutopilot:
        'Export PDF, editable DOCX, LaTeX (.tex), RenderCV YAML, and JSON Resume; DOCX/RTF parsing runs on-device with zero model training on CVs.',
      competitor:
        'Cloud-hosted visual builder exporting standard PDF and web formats.',
    },
  ],
  strengths: [
    {
      title: 'Predictable quotas without mid-cycle surprises',
      detail:
        'Every tier states exact export counts upfront, and forever-free editing, Paper Preview, ATS X-Ray, and print never lock you out.',
    },
    {
      title: 'ATS-proven single-column typography + Autopilot',
      detail:
        'Combine crisp RenderCV single-column PDFs and matched cover letters with parallel Role Loops that surface verified roles daily.',
    },
  ],
  tradeoffs: [
    {
      title: 'Creative multi-column graphic templates',
      detail:
        'If you specifically want decorative two-column infographics or colorful sidebars for design portfolios, Kickresume offers more visual layouts.',
    },
    {
      title: 'Builder simplicity vs multi-role pipeline',
      detail:
        'Candidates looking only for a quick static resume download without Role Loops or HITL application tracking may prefer a standalone editor.',
    },
  ],
};

const KICKRESUME_FAQS: readonly FaqEntry[] = [
  {
    question: 'Why does JobsAutopilot publish exact export counts instead of "unlimited"?',
    answer:
      'Transparent quotas (50, 120, 150, or 360 exports) prevent surprise mid-cycle AI lockouts reported on nominally "unlimited" plans while keeping editing, preview, and print free forever.',
  },
  {
    question: 'Are JobsAutopilot templates safer for enterprise ATS parsers than 2-column resumes?',
    answer:
      'Yes. All five RenderCV-inspired themes use clean single-column linear hierarchy so Workday, Greenhouse, Lever, and Taleo extract roles, dates, and skills in the exact order intended.',
  },
  {
    question: 'Does JobsAutopilot include matched cover letters and job matching?',
    answer:
      'Yes. Every tailored export pairs a fact-locked CV with a matched cover letter, and parallel Role Loops automatically discover and score open roles across 18+ boards.',
  },
  {
    question: 'Can I buy a one-time pass instead of a recurring Kickresume subscription?',
    answer:
      'Yes. Our 30-Day Sprint Pass ($39) and 90-Day Pass ($79) are one-time payments with zero auto-renew, alongside 1-click cancel monthly plans starting at $12/mo.',
  },
];

export default function CompareKickresumePage(): ReactElement {
  const jsonLd = buildComparisonJsonLd({
    path: '/compare/kickresume',
    title: 'JobsAutopilot vs Kickresume',
    faqs: KICKRESUME_FAQS,
  });

  return (
    <>
      <JsonLdScript data={jsonLd} />
      <div className="w-full max-w-full overflow-x-clip [&_div:has(>table)]:overflow-x-auto [&_table]:min-w-[680px] [&_tbody_td]:min-w-[210px] [&_thead_th]:min-w-[160px]">
        <ComparisonPageView data={KICKRESUME_COMPARISON} />
      </div>
      <CompareFaqSection competitorName="Kickresume" faqs={KICKRESUME_FAQS} />
    </>
  );
}
