import { CheckCircle2, Globe2, Layers, ShieldCheck } from 'lucide-react';
import type { ReactElement } from 'react';

interface CapabilityCard {
  code: string;
  badge: string;
  title: string;
  description: string;
  tone: 'cobalt' | 'emerald' | 'amber';
  icon: 'layers' | 'check' | 'shield' | 'globe';
  proofPills?: readonly string[];
}

const CAPABILITIES: readonly CapabilityCard[] = [
  {
    code: '01',
    badge: 'Tailoring Studio',
    title: 'Fact-Locked Tailoring Engine',
    description:
      'Profiles, matched jobs, and your live paper CV stay synced in one view. Switch job tracks, suitability scores, and regional CV exports in under 50ms with zero page reloads — built for borderless hiring across 249 countries.',
    tone: 'cobalt',
    icon: 'layers',
    proofPills: ['100% Grounded', 'Zero Fake Skills', 'Reversible Diffs'],
  },
  {
    code: '02',
    badge: 'Lossless Multi-Format Parsing',
    title: 'Dynamic per-job CV re-stitching',
    description:
      'Every packet re-orders skills, adapts your summary angle, and tunes achievement bullets using only verified facts, whole-token checks, and real metrics.',
    tone: 'emerald',
    icon: 'check',
  },
  {
    code: '03',
    badge: 'Human-Confirmed Flow',
    title: 'Guided Apply Kit (You Always Click Submit)',
    description:
      'Live board discovery & fact-locked tailoring + Guided Apply Kit (Copy Answer Vault + Open Official Posting — you always review & submit). No unattended auto-submit.',
    tone: 'amber',
    icon: 'shield',
  },
  {
    code: '04',
    badge: 'Global Standards',
    title: '5 Verified Themes & Regional Formats',
    description:
      'Five verified CV themes and eight regional layouts (Letter vs A4, compliance strips, spelling) pair with live global boards and Guided Apply .PDF + Answer Vault packets.',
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

function ProofPillsRow({ pills }: { pills: readonly string[] }): ReactElement {
  return (
    <div className="mt-4 flex flex-col gap-2 md:mt-0 md:shrink-0 md:items-end">
      <ul className="flex flex-wrap gap-2" aria-label="Tailoring engine guarantees">
        {pills.map((pill) => (
          <li
            key={pill}
            className="inline-flex items-center gap-1.5 rounded-full border border-emerald/25 bg-emerald-tint px-3 py-1 text-xs font-medium text-emerald"
          >
            <CheckCircle2 className="size-3.5 shrink-0" aria-hidden="true" />
            <span>{pill}</span>
          </li>
        ))}
      </ul>
      <p className="text-xs text-ink-secondary">
        Verified on 160-case eval (120 adversarial, 40 valid):{' '}
        <a
          href="https://github.com/codebytelabs/jobsautopilot.co/blob/main/services/engine/app/tailoring/eval_cli.py"
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-cobalt hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt"
        >
          0.0% leak runner
        </a>
        {' · '}
        <a
          href="https://github.com/codebytelabs/jobsautopilot.co/blob/main/evals/datasets/150_fabrication_adversarial.jsonl"
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-cobalt hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt"
        >
          dataset
        </a>
      </p>
    </div>
  );
}

function CardHeader({ card }: { card: CapabilityCard }): ReactElement {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="tabular-telemetry text-xs font-medium text-ink-tertiary">
        <bdi dir="ltr">{card.code}</bdi>
      </span>
      <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${badgeToneClass(card.tone)}`}>
        <CapabilityIcon icon={card.icon} />
        <span>{card.badge}</span>
      </span>
    </div>
  );
}

function BentoCard({ card, featured = false }: { card: CapabilityCard; featured?: boolean }): ReactElement {
  const surfaceClass = featured
    ? 'md:col-span-3 border-cobalt/30 bg-surface-subtle/40'
    : 'border-border bg-surface hover:border-border-strong';
  return (
    <article className={`flex flex-col justify-between rounded-xl border p-6 text-start transition-colors ${surfaceClass}`}>
      <CardHeader card={card} />
      <div className={featured ? 'mt-4 flex flex-col justify-between gap-4 md:flex-row md:items-end' : 'mt-4'}>
        <div className={featured ? 'max-w-2xl' : undefined}>
          <h3 className="font-sans text-lg font-semibold tracking-tight text-ink">{card.title}</h3>
          <p className="mt-2 text-sm leading-relaxed text-ink-secondary">{card.description}</p>
        </div>
        {card.proofPills ? <ProofPillsRow pills={card.proofPills} /> : null}
      </div>
    </article>
  );
}

export function BentoCapabilities(): ReactElement {
  return (
    <section aria-labelledby="capabilities-heading" className="border-b border-border bg-canvas py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="max-w-2xl text-start">
          <h2 id="capabilities-heading" className="font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
            Fact-locked tailoring under the hood. You always click Submit on stage.
          </h2>
          <p className="mt-3 text-base text-ink-secondary">
            Built for senior candidates who want continuous board discovery and tailored packets without spam bots or invented resume claims.
          </p>
        </div>
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {CAPABILITIES.map((card, index) => (
            <BentoCard key={card.code} card={card} featured={index === 0} />
          ))}
        </div>
      </div>
    </section>
  );
}