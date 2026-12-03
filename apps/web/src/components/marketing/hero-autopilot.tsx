import { ArrowUpRight, Zap } from 'lucide-react';
import Link from 'next/link';
import type { ReactElement } from 'react';

interface HeroStat {
  label: string;
  value: string;
}

const HERO_STATS: readonly HeroStat[] = [
  { value: '2–5', label: 'Parallel Role Loops' },
  { value: '0%', label: 'Invented CV Claims' },
  { value: '24/7', label: 'Hybrid Auto-Apply' },
  { value: '100%', label: 'Before/After CV Diffs' },
];

function HeroStatStrip(): ReactElement {
  return (
    <dl className="mx-auto mt-10 grid max-w-3xl grid-cols-2 gap-3 rounded-xl border border-border bg-surface/80 p-4 sm:grid-cols-4">
      {HERO_STATS.map((stat) => (
        <div key={stat.label} className="rounded-lg bg-surface-subtle/60 px-3 py-2.5 text-start">
          <dt className="text-xs text-ink-tertiary">{stat.label}</dt>
          <dd className="tabular-telemetry mt-1 text-lg font-semibold text-ink">
            <bdi dir="ltr">{stat.value}</bdi>
          </dd>
        </div>
      ))}
    </dl>
  );
}

function HeroCtaRow(): ReactElement {
  return (
    <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
      <Link
        href="/onboarding"
        className="inline-flex items-center gap-2 rounded-lg bg-cobalt px-5 py-3 text-sm font-semibold text-surface shadow-sm transition-opacity hover:opacity-90"
      >
        <Zap className="h-4 w-4" aria-hidden="true" />
        <span>Launch My Autopilot</span>
      </Link>
      <Link
        href="/autopilot"
        className="inline-flex items-center gap-1.5 rounded-lg border border-border-strong bg-surface px-5 py-3 text-sm font-medium text-ink transition-colors hover:bg-surface-subtle"
      >
        <span>Explore Live Workspace</span>
        <ArrowUpRight className="h-4 w-4 text-ink-tertiary" aria-hidden="true" />
      </Link>
    </div>
  );
}

export function HeroAutopilot(): ReactElement {
  return (
    <section className="relative overflow-hidden border-b border-border pt-16 pb-14 sm:pt-24 sm:pb-20">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_70%_50%_at_50%_0%,var(--signal-cobalt-tint),transparent_72%)]"
      />
      <div className="mx-auto max-w-4xl px-4 text-center sm:px-6">
        <div className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3.5 py-1.5 text-xs font-medium text-ink-secondary">
          <span className="h-2 w-2 rounded-full bg-emerald" aria-hidden="true" />
          <span>Hybrid AI Autopilot · Multi-Region</span>
        </div>
        <h1 className="mt-6 font-sans text-4xl font-semibold tracking-tight text-ink sm:text-6xl sm:leading-[1.06]">
          Upload your CV once.
          <span className="block text-cobalt">Put your entire job hunt on Autopilot.</span>
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-ink-secondary sm:text-lg">
          Spin up multiple Role Loops across US, UK, EU &amp; APAC. JobsAutopilot discovers active
          roles, dynamically re-stitches your real CV for every job description, and auto-applies
          <bdi dir="ltr" className="tabular-telemetry mx-1 font-medium text-ink">24/7</bdi>
          — while holding dream companies for your 1-click sign-off.
        </p>
        <HeroCtaRow />
        <HeroStatStrip />
      </div>
    </section>
  );
}
