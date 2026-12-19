import type { Metadata } from 'next';
import type { ReactElement } from 'react';
import {
  ComparisonPageView,
  type ComparisonPageData,
} from '../../../../components/marketing/comparison-page-view';

export const metadata: Metadata = {
  title: 'JobsAutopilot vs Jobright',
  description:
    'Honest comparison of JobsAutopilot vs Jobright: public pricing without login gates, fact-locked CV bullets, HITL review, and full JSON/Section editing.',
  alternates: { canonical: '/compare/jobright' },
  openGraph: {
    title: 'JobsAutopilot vs Jobright | JobsAutopilot',
    description:
      'Compare transparent public pricing, zero fabricated skills, HITL review before submission, and full CV editing against Jobright.',
    url: '/compare/jobright',
    type: 'website',
  },
};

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
        'Human-in-the-loop review before submission via 1-Click HITL Extension Quick-Fill and Guided Apply Kits.',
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

export default function CompareJobrightPage(): ReactElement {
  return <ComparisonPageView data={JOBRIGHT_COMPARISON} />;
}
