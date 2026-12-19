import { ChevronDown } from 'lucide-react';
import Link from 'next/link';
import type { ReactElement } from 'react';

export interface FaqItem {
  readonly question: string;
  readonly answer: string;
}

export const LANDING_FAQS: ReadonlyArray<FaqItem> = [
  {
    question: 'How does JobsAutopilot tailor my CV without inventing skills or metrics?',
    answer:
      'Every tailored bullet is fact-locked to the verified Base CV facts you upload. JobsAutopilot reorders and emphasizes relevant experience to match a job description, and never fabricates employers, titles, degrees, or unverified metrics.',
  },
  {
    question: 'What is included in Free Explorer, and what stays free forever?',
    answer:
      'Free Explorer gives you 3 watermark-free combined CV and Cover Letter exports, 2 Role Profiles, and 1 active Autopilot loop for 7 days. Structured CV editing, Paper Preview, ATS X-Ray inspection, print, and JSON or text copy stay free forever.',
  },
  {
    question: 'How is my CV data handled, and is it used to train AI models?',
    answer:
      'DOCX, RTF, and TXT extraction runs locally in your browser. Optional server PDF parsing and Tier-2 AI normalization run with zero model training on user CVs, zero selling of candidate data, and 1-click full export or erasure in Settings.',
  },
  {
    question: 'How do 1-click cancellation, Sprint Passes, and the 7-day refund policy work?',
    answer:
      'The 30-day ($39) and 90-day ($79) Sprint Passes are single one-time payments with zero auto-renew. Rolling plans ($12/mo Starter, $29/mo Pro) cancel in one click without exit surveys. Within 7 days and under 10 tailored CVs used, refunds are automatic.',
  },
  {
    question: 'Which CV templates and export formats are supported?',
    answer:
      'JobsAutopilot ships Harvard, Minimalist, and five RenderCV v2.8 typographic themes built for clean ATS parsing and editorial readability. Export directly to PDF, DOCX, LaTeX (.tex), and structured YAML or JSON.',
  },
  {
    question: 'How does JobsAutopilot compare to AIApply and Jobright?',
    answer:
      'Unlike tools that gate pricing behind sign-up, auto-renew by default, or invent resume claims, JobsAutopilot shows transparent public pricing, locks every bullet to verified facts, offers non-renewing Sprint Passes, and keeps a human in the loop before submission.',
  },
];

function FaqAccordionItem({ item }: { item: FaqItem }): ReactElement {
  return (
    <details className="group rounded-xl border border-border bg-surface p-5 text-start transition-colors open:border-cobalt/50">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-sans text-base font-medium text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt [&::-webkit-details-marker]:hidden">
        <span>{item.question}</span>
        <ChevronDown
          className="h-4 w-4 shrink-0 text-ink-tertiary transition-transform duration-200 group-open:rotate-180"
          aria-hidden="true"
        />
      </summary>
      <p className="mt-3 text-sm leading-relaxed text-ink-secondary">{item.answer}</p>
    </details>
  );
}

function FaqFooterLinks(): ReactElement {
  return (
    <p className="mt-6 text-sm text-ink-secondary">
      Read full details in our{' '}
      <Link href="/privacy" className="font-medium text-cobalt hover:underline">
        Privacy Policy
      </Link>
      ,{' '}
      <Link href="/terms" className="font-medium text-cobalt hover:underline">
        Terms &amp; 7-Day Refund Policy
      </Link>
      , or compare{' '}
      <Link href="/compare/aiapply" className="font-medium text-cobalt hover:underline">
        vs AIApply
      </Link>{' '}
      and{' '}
      <Link href="/compare/jobright" className="font-medium text-cobalt hover:underline">
        vs Jobright
      </Link>
      .
    </p>
  );
}

export function FaqSection(): ReactElement {
  return (
    <section id="faq" aria-labelledby="faq-heading" className="border-b border-border py-16 sm:py-20">
      <div className="mx-auto max-w-4xl px-4 sm:px-6">
        <div className="max-w-2xl text-start">
          <h2 id="faq-heading" className="font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
            Frequently asked questions
          </h2>
          <p className="mt-3 text-base text-ink-secondary">
            Clear answers on fact-locked CV tailoring, free exports, privacy controls, and fair billing.
          </p>
        </div>
        <div className="mt-10 space-y-3">
          {LANDING_FAQS.map((item) => (
            <FaqAccordionItem key={item.question} item={item} />
          ))}
        </div>
        <FaqFooterLinks />
      </div>
    </section>
  );
}
