import { ArrowRight, CheckCircle2, Info } from 'lucide-react';
import Link from 'next/link';
import type { ReactElement } from 'react';

export interface ComparisonRow {
  readonly criterion: string;
  readonly jobsAutopilot: string;
  readonly competitor: string;
}

export interface ComparisonSummaryCard {
  readonly title: string;
  readonly detail: string;
}

export interface ComparisonPageData {
  readonly competitorName: string;
  readonly eyebrow: string;
  readonly title: string;
  readonly subtitle: string;
  readonly verificationNote: string;
  readonly rows: readonly ComparisonRow[];
  readonly strengths: readonly ComparisonSummaryCard[];
  readonly tradeoffs: readonly ComparisonSummaryCard[];
}

function ComparisonHeader({ data }: { data: ComparisonPageData }): ReactElement {
  return (
    <header className="max-w-3xl text-start">
      <p className="text-xs font-semibold uppercase tracking-wider text-cobalt">{data.eyebrow}</p>
      <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
        {data.title}
      </h1>
      <p className="mt-3 text-base leading-relaxed text-ink-secondary">{data.subtitle}</p>
      <p className="mt-4 inline-flex items-start gap-2 rounded-lg border border-border bg-surface px-3.5 py-2.5 text-xs text-ink-tertiary">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cobalt" aria-hidden="true" />
        <span>{data.verificationNote}</span>
      </p>
    </header>
  );
}

function ComparisonTable({ data }: { data: ComparisonPageData }): ReactElement {
  return (
    <section aria-labelledby="comparison-table-heading" className="mt-10">
      <h2 id="comparison-table-heading" className="font-serif text-2xl font-semibold text-ink">
        Side-by-side breakdown
      </h2>
      <div className="mt-4 overflow-x-auto rounded-xl border border-border bg-surface">
        <table className="w-full min-w-[600px] border-collapse text-start text-sm">
          <thead>
            <tr className="border-b border-border bg-surface-subtle text-xs font-semibold uppercase tracking-wider text-ink-secondary">
              <th scope="col" className="px-4 py-3.5 text-start">Category</th>
              <th scope="col" className="px-4 py-3.5 text-start text-cobalt">JobsAutopilot</th>
              <th scope="col" className="px-4 py-3.5 text-start">{data.competitorName}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {data.rows.map((row) => (
              <tr key={row.criterion} className="align-top">
                <th scope="row" className="px-4 py-4 text-start font-medium text-ink">
                  {row.criterion}
                </th>
                <td className="px-4 py-4 text-ink-secondary">{row.jobsAutopilot}</td>
                <td className="px-4 py-4 text-ink-tertiary">{row.competitor}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function SummaryCardList({
  headingId,
  heading,
  items,
  accent,
}: {
  headingId: string;
  heading: string;
  items: readonly ComparisonSummaryCard[];
  accent: 'emerald' | 'neutral';
}): ReactElement {
  const iconClass = accent === 'emerald' ? 'text-emerald' : 'text-ink-tertiary';
  return (
    <section aria-labelledby={headingId} className="rounded-xl border border-border bg-surface p-6">
      <h2 id={headingId} className="font-serif text-xl font-semibold text-ink">
        {heading}
      </h2>
      <ul className="mt-4 space-y-3.5">
        {items.map((item) => (
          <li key={item.title} className="flex items-start gap-2.5 text-sm">
            <CheckCircle2 className={`mt-0.5 h-4 w-4 shrink-0 ${iconClass}`} aria-hidden="true" />
            <div>
              <p className="font-medium text-ink">{item.title}</p>
              <p className="mt-0.5 text-ink-secondary">{item.detail}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function ComparisonCta({ competitorName }: { competitorName: string }): ReactElement {
  return (
    <section className="mt-12 rounded-xl border border-cobalt/30 bg-surface p-6 sm:flex sm:items-center sm:justify-between sm:gap-6">
      <div>
        <h2 className="font-serif text-xl font-semibold text-ink">
          Try fact-locked CV tailoring before paying anything
        </h2>
        <p className="mt-1 text-sm text-ink-secondary">
          Upload a Base CV in Studio, get 3 watermark-free exports free, and compare directly with {competitorName}.
        </p>
      </div>
      <div className="mt-4 flex shrink-0 flex-wrap gap-3 sm:mt-0">
        <Link
          href="/studio"
          className="inline-flex items-center gap-1.5 rounded-lg bg-cobalt-btn px-4 py-2.5 text-sm font-medium text-ink-on-cobalt transition-colors hover:bg-cobalt-hover"
        >
          <span>Open Studio Free</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
        <Link
          href="/pricing"
          className="inline-flex items-center rounded-lg border border-border bg-canvas px-4 py-2.5 text-sm font-medium text-ink transition-colors hover:border-border-strong"
        >
          View Transparent Pricing
        </Link>
      </div>
    </section>
  );
}

export function ComparisonPageView({ data }: { data: ComparisonPageData }): ReactElement {
  return (
    <article className="mx-auto max-w-5xl px-4 py-14 text-start sm:px-6 sm:py-20">
      <ComparisonHeader data={data} />
      <ComparisonTable data={data} />
      <div className="mt-10 grid gap-6 md:grid-cols-2">
        <SummaryCardList
          headingId="when-jobsautopilot-fits"
          heading="Where JobsAutopilot stands out"
          items={data.strengths}
          accent="emerald"
        />
        <SummaryCardList
          headingId="honest-tradeoffs"
          heading={`When ${data.competitorName} may fit differently`}
          items={data.tradeoffs}
          accent="neutral"
        />
      </div>
      <ComparisonCta competitorName={data.competitorName} />
    </article>
  );
}
