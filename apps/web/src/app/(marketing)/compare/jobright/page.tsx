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
  title: 'JobsAutopilot vs Jobright',
  description:
    'Compare JobsAutopilot vs Jobright: upfront public pricing, fact-locked CV tailoring, HITL review, and full JSON and LaTeX export control.',
  path: '/compare/jobright',
});

const JOBRIGHT_COMPARISON: ComparisonPageData = {
  competitorName: 'Jobright',
  eyebrow: 'Honest Platform Comparison',
  title: 'JobsAutopilot vs Jobright',
  subtitle:
    'A transparent look at public pricing, fact-locked resume editing, and human-in-the-loop application control.',
  verificationNote:
    'Based on publicly reported user reviews and published pricing; verify competitor plans directly.',
  rows: [
    {
      criterion: 'Pricing transparency',
      jobsAutopilot:
        'All plan prices ($0, $12/mo, $39 30d pass, $79 90d pass, $29/mo) and refund rules are public on the landing page, /pricing, and /terms without logging in.',
      competitor:
        'Full tier pricing and quota details are typically surfaced after account creation or inside authenticated flows.',
    },
    {
      criterion: 'Skill & metric grounding',
      jobsAutopilot:
        'Zero fabricated skills or metrics — every tailored CV keeps 100% fidelity to your uploaded Base CV facts.',
      competitor:
        'AI copilot suggestions and resume tweaks that candidates review for tone and accuracy.',
    },
    {
      criterion: 'Application submission control',
      jobsAutopilot:
        'Human-in-the-loop review before submission via our Guided Apply Kit (Copy Answer Vault + Open Official Posting — you always review & submit).',
      competitor:
        'Copilot job matching with assisted or automated application workflows depending on tier.',
    },
    {
      criterion: 'Structured editing & exports',
      jobsAutopilot:
        'Full Section Editor, structured JSON/YAML inspect, RenderCV v2.8 PDF, DOCX, and LaTeX (.tex) exports.',
      competitor:
        'Visual resume builder and match-score tuning geared toward quick web adjustments.',
    },
    {
      criterion: 'Cancellation & Sprint Passes',
      jobsAutopilot:
        'One-time 30-day ($39) and 90-day ($79) passes never auto-renew; monthly plans cancel in 1 click with a 7-day fair refund guarantee.',
      competitor:
        'Recurring subscription plans managed through account billing settings.',
    },
    {
      criterion: 'On-device document privacy',
      jobsAutopilot:
        'DOCX, RTF, and TXT extraction runs in-browser on your device; zero model training on user CVs and 1-click erasure in Settings.',
      competitor:
        'Cloud profile storage powering ongoing copilot recommendations and job feeds.',
    },
  ],
  strengths: [
    {
      title: 'Upfront pricing and zero auto-renew passes',
      detail:
        'Know every limit, price, and refund rule before you create an account, with non-renewing 30d and 90d passes.',
    },
    {
      title: 'Full structured control over every bullet',
      detail:
        'Switch between Paper Preview, Section Editor, ATS X-Ray, and JSON without losing formatting across PDF and DOCX.',
    },
  ],
  tradeoffs: [
    {
      title: 'Discovery feed vs precision tailoring workflow',
      detail:
        'Jobright emphasizes an ongoing AI job-discovery feed and copilot chat; JobsAutopilot prioritizes multi-profile CV fidelity and controlled applying.',
    },
    {
      title: 'Human confirmation step',
      detail:
        'JobsAutopilot keeps you in the driver seat before final submission rather than submitting applications blindly.',
    },
  ],
};

const JOBRIGHT_FAQS: readonly FaqEntry[] = [
  {
    question: 'Can I see all JobsAutopilot prices and quotas without creating an account?',
    answer:
      'Yes. All five tiers — Free Explorer ($0), Starter ($12/mo), 30-Day Sprint ($39), 90-Day Pass ($79), and Pro ($29/mo) — plus the 7-day refund policy are public on /pricing and /terms.',
  },
  {
    question: 'How does JobsAutopilot handle multi-track job searches?',
    answer:
      'You can configure up to 5 distinct Role Profiles from a single verified Base CV, each with its own regional CV standard (Letter or A4), salary floor, and parallel Autopilot loop.',
  },
  {
    question: 'What export formats are included compared to web-only resume builders?',
    answer:
      'JobsAutopilot exports RenderCV-style single-column PDF, editable Word DOCX, LaTeX (.tex), RenderCV YAML, and structured JSON Resume directly from Studio.',
  },
  {
    question: 'Does JobsAutopilot auto-submit applications without my review?',
    answer:
      'No. JobsAutopilot uses a Guided Apply Kit (Copy Answer Vault + Open Official Posting) so you always review every tailored CV and screening answer and click Submit yourself.',
  },
];

export default function CompareJobrightPage(): ReactElement {
  const jsonLd = buildComparisonJsonLd({
    path: '/compare/jobright',
    title: 'JobsAutopilot vs Jobright',
    faqs: JOBRIGHT_FAQS,
  });

  return (
    <>
      <JsonLdScript data={jsonLd} />
      <div className="w-full max-w-full overflow-x-clip [&_div:has(>table)]:overflow-x-auto [&_table]:min-w-[680px] [&_tbody_td]:min-w-[210px] [&_thead_th]:min-w-[160px]">
        <ComparisonPageView data={JOBRIGHT_COMPARISON} />
      </div>
      <CompareFaqSection competitorName="Jobright" faqs={JOBRIGHT_FAQS} />
    </>
  );
}
