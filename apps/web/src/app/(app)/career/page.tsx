import { ArrowUpRight, LayoutTemplate, Radar, Scale, ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import type { ReactElement } from 'react';

type ActionCard = {
  href: string;
  title: string;
  description: string;
  badge: string;
  badgeTone: 'amber' | 'cobalt' | 'emerald';
  metric: string;
  icon: 'scale' | 'studio' | 'autopilot' | 'tools';
};

const WORKSPACE_ACTIONS: readonly ActionCard[] = [
  {
    href: '/offers',
    title: 'Offer Calculator',
    description: 'Compare up to 3 cross-border offers with RSU vesting and ESTIMATE tax & CPF deductions.',
    badge: 'ESTIMATE',
    badgeTone: 'amber',
    metric: '8 currencies',
    icon: 'scale',
  },
  {
    href: '/studio',
    title: '3-Pane Studio',
    description: 'Match Truth-Ledger facts against role requirements and export regional paper CVs.',
    badge: 'Fact-Locked',
    badgeTone: 'emerald',
    metric: '249 countries',
    icon: 'studio',
  },
  {
    href: '/autopilot',
    title: 'Autopilot Command',
    description: 'Monitor parallel Role Loops, review queued packets, and hold dream applications.',
    badge: 'HITL Gate',
    badgeTone: 'cobalt',
    metric: '0 auto-submit',
    icon: 'autopilot',
  },
  {
    href: '/tools',
    title: 'Verification Tools',
    description: 'Inspect visa sponsor fixtures, ghost-job freshness, country CV lint, and profile scorecards.',
    badge: 'Public Suite',
    badgeTone: 'cobalt',
    metric: '4 utilities',
    icon: 'tools',
  },
];

const CAREER_MODULES = [
  { href: '/career/linkedin-audit', label: 'LinkedIn 14-point audit', note: 'Rubric scorecard from pasted text' },
  { href: '/career/skill-roadmap', label: 'Skill-gap roadmap', note: 'Prioritized 30-day bridge plan' },
  { href: '/referrals', label: 'Warm referrals', note: 'Grounded outreach studio' },
] as const;

function badgeClass(tone: ActionCard['badgeTone']): string {
  if (tone === 'amber') return 'border-amber-border bg-amber-tint text-amber';
  if (tone === 'emerald') return 'border-emerald-border bg-emerald-tint text-emerald';
  return 'border-cobalt-border bg-cobalt-tint text-cobalt';
}

function ActionIcon({ icon }: { icon: ActionCard['icon'] }): ReactElement {
  if (icon === 'scale') return <Scale className="size-4" aria-hidden="true" />;
  if (icon === 'studio') return <LayoutTemplate className="size-4" aria-hidden="true" />;
  if (icon === 'autopilot') return <Radar className="size-4" aria-hidden="true" />;
  return <ShieldCheck className="size-4" aria-hidden="true" />;
}

function WorkspaceActionCard({ card }: { card: ActionCard }): ReactElement {
  return (
    <Link
      href={card.href}
      className="flex flex-col justify-between rounded-xl border border-border bg-surface p-5 transition-colors hover:border-border-strong"
    >
      <div>
        <div className="flex items-center justify-between gap-3">
          <span className="inline-flex size-9 items-center justify-center rounded-lg border border-border bg-surface-subtle text-cobalt">
            <ActionIcon icon={card.icon} />
          </span>
          <span className={`rounded border px-2 py-0.5 text-[11px] font-semibold ${badgeClass(card.badgeTone)}`}>
            {card.badge}
          </span>
        </div>
        <h2 className="mt-4 font-sans text-lg font-semibold tracking-tight text-ink">{card.title}</h2>
        <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">{card.description}</p>
      </div>
      <div className="mt-5 flex items-center justify-between border-t border-border pt-3 text-xs">
        <bdi dir="ltr" className="tabular-telemetry text-ink-tertiary">{card.metric}</bdi>
        <span className="inline-flex items-center gap-1 font-semibold text-cobalt">
          <span>Open</span>
          <ArrowUpRight className="size-3.5 icon-directional" aria-hidden="true" />
        </span>
      </div>
    </Link>
  );
}

function CareerModulesSection(): ReactElement {
  return (
    <section aria-label="Career planning modules" className="space-y-3 rounded-xl border border-border bg-surface p-5">
      <h2 className="font-serif text-lg font-medium text-ink">Career planning modules</h2>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {CAREER_MODULES.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="flex items-center justify-between gap-2 rounded-lg border border-border bg-surface-subtle px-4 py-3 transition-colors hover:border-border-strong"
          >
            <div>
              <p className="text-sm font-medium text-ink">{item.label}</p>
              <p className="text-xs text-ink-secondary">{item.note}</p>
            </div>
            <ArrowUpRight className="size-4 shrink-0 icon-directional text-ink-tertiary" aria-hidden="true" />
          </Link>
        ))}
      </div>
    </section>
  );
}

export default function CareerHubPage(): ReactElement {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <header className="rounded-xl border border-border bg-surface p-5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center rounded border border-amber-border bg-amber-tint px-2 py-0.5 text-[11px] font-semibold text-amber">
            ESTIMATE &amp; STRATEGY
          </span>
          <span className="tabular-telemetry text-xs text-ink-tertiary">
            <bdi dir="ltr">4</bdi> core workspaces · <bdi dir="ltr">3</bdi> career modules
          </span>
        </div>
        <h1 className="mt-2 font-serif text-3xl font-medium tracking-tight text-ink">Career OS</h1>
        <p className="mt-1 max-w-2xl text-sm text-ink-secondary">
          Navigate from verified CV tailoring and Role Loops to side-by-side compensation analysis and public verification tools.
        </p>
      </header>
      <section aria-label="Primary workspaces" className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {WORKSPACE_ACTIONS.map((card) => <WorkspaceActionCard key={card.href} card={card} />)}
      </section>
      <CareerModulesSection />
    </div>
  );
}
