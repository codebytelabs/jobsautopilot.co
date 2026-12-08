import { CheckCircle2, Globe2, Layers, ShieldCheck } from 'lucide-react';
import type { ReactElement } from 'react';

interface CapabilityCard {
  code: string;
  badge: string;
  title: string;
  description: string;
  tone: 'cobalt' | 'emerald' | 'amber';
  icon: 'layers' | 'check' | 'shield' | 'globe';
}

const CAPABILITIES: readonly CapabilityCard[] = [
  {
    code: '01',
    badge: 'Tailoring Studio',
    title: 'Profiles, jobs, and live paper CV in one view',
    description:
      'Switch job tracks, suitability scores, and regional CV exports in under 50ms with zero page reloads — built for borderless hiring across 249 countries.',
    tone: 'cobalt',
    icon: 'layers',
  },
  {
    code: '02',
    badge: 'Grounded re-stitching',
    title: 'Dynamic per-job CV re-stitching',
    description:
      'Every packet re-orders skills, adapts your summary angle, and tunes achievement bullets using only verified facts, whole-token checks, and real metrics.',
    tone: 'emerald',
    icon: 'check',
  },
  {
    code: '03',
    badge: 'Honest HITL lifecycle',
    title: '1-Click Human-in-the-Loop Quick-Fill (You click Submit)',
    description:
      '24/7 Discovery & Fact-Locked Tailoring + 1-Click Human-in-the-Loop Extension Quick-Fill (You always click Submit). No unattended cloud auto-submit — plus a Guided Apply Kit fallback anytime.',
    tone: 'amber',
    icon: 'shield',
  },
  {
    code: '04',
    badge: 'Global standards',
    title: 'Regional CV formats & live boards',
    description:
      'Eight canonical archetypes (Letter vs A4, compliance strips, spelling) pair with live global boards, visa-friendly tags, and Guided Apply .PDF + Answer Vault packets.',
    tone: 'emerald',
    icon: 'globe',
  },
];

function CapabilityIcon({ icon }: { icon: CapabilityCard['icon'] }): ReactElement {
  if (icon === 'layers') return <Layers className="h-4 w-4" aria-hidden="true" />;
  if (icon === 'check') return <CheckCircle2 className="h-4 w-4" aria-hidden="true" />;
  if (icon === 'shield') return <ShieldCheck className="h-4 w-4" aria-hidden="true" />;
  return <Globe2 className="h-4 w-4" aria-hidden="true" />;
}

function badgeToneClass(tone: CapabilityCard['tone']): string {
  if (tone === 'cobalt') return 'bg-cobalt-tint text-cobalt';
  if (tone === 'amber') return 'bg-amber-tint text-amber';
  return 'bg-emerald-tint text-emerald';
}

function BentoCard({ card }: { card: CapabilityCard }): ReactElement {
  return (
    <article className="flex flex-col justify-between rounded-xl border border-border bg-surface p-6 transition-colors hover:border-border-strong">
      <div>
        <div className="flex items-center justify-between gap-3">
          <span className="tabular-telemetry text-xs font-medium text-ink-tertiary">
            <bdi dir="ltr">{card.code}</bdi>
          </span>
          <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${badgeToneClass(card.tone)}`}>
            <CapabilityIcon icon={card.icon} />
            <span>{card.badge}</span>
          </span>
        </div>
        <h3 className="mt-4 font-sans text-lg font-semibold tracking-tight text-ink">{card.title}</h3>
        <p className="mt-2 text-sm leading-relaxed text-ink-secondary">{card.description}</p>
      </div>
    </article>
  );
}

export function BentoCapabilities(): ReactElement {
  return (
    <section id="how-it-works" aria-labelledby="capabilities-heading" className="border-b border-border py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="max-w-2xl text-start">
          <p className="tabular-telemetry text-xs font-medium uppercase tracking-wider text-cobalt">
            How JobsAutopilot Works
          </p>
          <h2 id="capabilities-heading" className="mt-2 font-sans text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
            Fact-locked tailoring under the hood. You always click Submit on stage.
          </h2>
          <p className="mt-3 text-base text-ink-secondary">
            Built for senior candidates who want 24/7 discovery and tailored packets without spam bots or invented resume claims.
          </p>
        </div>
        <div className="mt-10 grid gap-4 md:grid-cols-2">
          {CAPABILITIES.map((card) => (
            <BentoCard key={card.code} card={card} />
          ))}
        </div>
      </div>
    </section>
  );
}