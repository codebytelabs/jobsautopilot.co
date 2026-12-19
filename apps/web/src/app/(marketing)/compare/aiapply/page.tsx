import type { Metadata } from 'next';
import type { ReactElement } from 'react';
import {
  ComparisonPageView,
  type ComparisonPageData,
} from '../../../../components/marketing/comparison-page-view';

export const metadata: Metadata = {
  title: 'JobsAutopilot vs AIApply',
  description:
    'Honest comparison of JobsAutopilot vs AIApply: fact-locked CV tailoring, 3 free downloads, zero auto-renew Sprint Passes, and Harvard/RenderCV fidelity.',
  alternates: { canonical: '/compare/aiapply' },
  openGraph: {
    title: 'JobsAutopilot vs AIApply | JobsAutopilot',
    description:
      'Compare fact-locked CV tailoring, 3 free exports, non-renewing Sprint Passes, and 1-click cancel against AIApply.',
    url: '/compare/aiapply',
    type: 'website',
  },
};

const AIAPPLY_COMPARISON: ComparisonPageData = {
  competitorName: 'AIApply',
  eyebrow: 'Honest Platform Comparison',
  title: 'JobsAutopilot vs AIApply',
  subtitle:
    'Built for candidates who want verifiable, fact-locked CVs, three free watermark-free exports before paying, and Sprint Passes that never auto-renew.',
  verificationNote:
    'Based on publicly reported user reviews and published pricing; verify competitor plans directly.',
  rows: [
    {
      criterion: 'CV tailoring integrity',
      jobsAutopilot:
        'Fact-locked to your uploaded Base CV facts — reorders and emphasizes relevant experience without inventing employers, degrees, or metrics.',
      competitor:
        'AI-generated resume and cover letter rewriting where candidates must manually verify claims against their true history.',
    },
    {
      criterion: 'Free tier before paying',
      jobsAutopilot:
        '3 watermark-free combined CV & Cover Letter exports, 2 Role Profiles, plus forever-free editing, Paper Preview, ATS X-Ray, and JSON copy.',
      competitor:
        'Immediate paywall or tightly gated export workflows before downloading tailored documents.',
    },
    {
      criterion: 'Billing & auto-renew control',
      jobsAutopilot:
        '30-Day ($39) and 90-Day ($79) Sprint Passes never auto-renew; rolling Starter ($12/mo) & Pro ($29/mo) include 1-click cancel with zero exit surveys.',
      competitor:
        'Subscription-first billing and optional add-on tiers where users must track renewal dates manually.',
    },
    {
      criterion: 'Templates & export formats',
      jobsAutopilot:
        'Harvard, Minimalist, and 5 RenderCV v2.8 typographic themes with clean PDF, DOCX, LaTeX (.tex), and YAML/JSON exports.',
      competitor:
        'Standard web-rendered resume and cover letter templates focused on quick generation.',
    },
    {
      criterion: 'Global Starter & PPP',
      jobsAutopilot:
        'Starter plan at $12/month globally plus India PPP (\u20b9399/mo or \u20b91,299 30-day sprint) via Razorpay.',
      competitor:
        'Standard USD-anchored pricing tiers without published regional PPP checkout.',
    },
    {
      criterion: 'Refund policy',
      jobsAutopilot:
        'Automatic 7-day fair refund when fewer than 10 tailored CVs have been used; human review otherwise.',
      competitor:
        'Standard subscription cancellation and support-reviewed refund terms.',
    },
  ],
  strengths: [
    {
      title: 'Zero hallucinated claims on your CV',
      detail:
        'Fact-locking guarantees every bullet, metric, and role traces back to your Base CV before you export or apply.',
    },
    {
      title: 'Try 3 exports free & buy non-renewing passes',
      detail:
        'Test real PDF and DOCX output in Studio first, then pick a fixed-term $39 Sprint Pass with zero surprise renewals.',
    },
  ],
  tradeoffs: [
    {
      title: 'Human-in-the-loop vs hands-off mass blasting',
      detail:
        'JobsAutopilot favors HITL Extension Quick-Fill and verified accuracy over unreviewed high-volume auto-submits.',
    },
    {
      title: 'Interview prep focus',
      detail:
        'If your primary goal is standalone mock-interview bots rather than structured CV fidelity, compare AIApply add-ons carefully.',
    },
  ],
};

export default function CompareAiApplyPage(): ReactElement {
  return <ComparisonPageView data={AIAPPLY_COMPARISON} />;
}
