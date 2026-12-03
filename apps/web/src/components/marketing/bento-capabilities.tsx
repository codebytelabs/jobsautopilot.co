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
    badge: 'Multi-Profile Targeting',
    title: 'Parallel Role Loops from One Base CV',
    description:
      'Run 2 to 5 targeted loops simultaneously across Global Regions (US, UK, EU, SG, UAE, IN, AU, Remote) with independent salary floors, work modes, and stretch levels.',
    tone: 'cobalt',
    icon: 'layers',
  },
  {
    code: '02',
    badge: '✓ 100% Grounded in Your CV',
    title: 'Dynamic Per-Job CV Re-Stitching',
    description:
      'Every application re-orders skills, adapts your summary angle, and tunes achievement bullets to match the job description using only verified facts and real metrics.',
    tone: 'emerald',
    icon: 'check',
  },
  {
    code: '03',
    badge: 'Autopilot ON + Dream Hold',
    title: '24/7 Auto-Apply with Smart Safety Holds',
    description:
      'Direct ATS roles submit automatically around the clock. High-match dream roles (92%+) and login/CAPTCHA portals pause cleanly into Needs 1-Click Action.',
    tone: 'amber',
    icon: 'shield',
  },
  {
    code: '04',
    badge: '✓ Verified Active Role',
    title: 'Silent Stale-Role Filter & Visa Tagging',
    description:
      'Stale evergreen listings are dropped silently before wasting an application. Cross-border loops surface ✓ Visa Friendly tags and apply Local CV Formatting automatically.',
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
            Engine precision under the hood. Effortless autopilot on stage.
          </h2>
          <p className="mt-3 text-base text-ink-secondary">
            Built for senior candidates who want 24/7 velocity without generic spam or invented resume claims.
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
