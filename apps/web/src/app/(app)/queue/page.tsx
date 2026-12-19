import { ArrowRight, CheckCircle2, FileText, Layers } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactElement } from 'react';
import { buildPageMetadata } from '../../../lib/seo/site-metadata';

export const metadata: Metadata = buildPageMetadata({
  title: 'Review Queue & HITL Approvals',
  description:
    'Review matched opportunities, inspect 10-dimension fit scores, approve human-in-the-loop packets, and jump to the live Jobs Portal.',
  path: '/queue',
  noIndex: true,
});

function QueueActionCard(props: {
  href: string;
  title: string;
  description: string;
  ctaLabel: string;
  icon: ReactElement;
}): ReactElement {
  return (
    <article className="flex flex-col justify-between rounded-xl border border-border bg-surface p-5">
      <div>
        <div className="flex items-center gap-2 text-cobalt">
          {props.icon}
          <h2 className="font-sans text-base font-semibold text-ink">{props.title}</h2>
        </div>
        <p className="mt-2 text-sm leading-relaxed text-ink-secondary">{props.description}</p>
      </div>
      <Link
        href={props.href}
        className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-cobalt hover:underline"
      >
        <span>{props.ctaLabel}</span>
        <ArrowRight className="size-4" aria-hidden="true" />
      </Link>
    </article>
  );
}

export default function QueuePage(): ReactElement {
  return (
    <section aria-labelledby="review-queue-heading" className="mx-auto max-w-4xl space-y-6 py-2 text-start">
      <header className="space-y-1.5 border-b border-border pb-4">
        <p className="tabular-telemetry text-xs font-medium text-cobalt">HITL TRIAGE</p>
        <h1 id="review-queue-heading" className="font-sans text-2xl font-semibold tracking-tight text-ink">
          Review Queue
        </h1>
        <p className="max-w-2xl text-sm text-ink-secondary">
          Inspect matched roles across your active Role Loops, verify fact-locked CV packets, and approve submissions with full human-in-the-loop control.
        </p>
      </header>
      <div className="grid gap-4 md:grid-cols-3">
        <QueueActionCard
          href="/jobs"
          title="Jobs Portal & Scoring"
          description="Browse live opportunities across 18+ boards, inspect 10-dimension suitability grades, and stage tailored packets."
          ctaLabel="Open Jobs Portal"
          icon={<Layers className="size-4 shrink-0" aria-hidden="true" />}
        />
        <QueueActionCard
          href="/studio"
          title="Fact-Locked CV Studio"
          description="Customize per-job bullets, check ATS X-Ray keyword coverage, and export PDF, DOCX, LaTeX, or YAML."
          ctaLabel="Open CV Studio"
          icon={<FileText className="size-4 shrink-0" aria-hidden="true" />}
        />
        <QueueActionCard
          href="/applications"
          title="Applied Tracker"
          description="Follow approved applications, inspect exact tailored snapshots, and prepare screening answers."
          ctaLabel="View Applications"
          icon={<CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />}
        />
      </div>
    </section>
  );
}
