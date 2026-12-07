'use client';

import { ArrowRight, CheckCircle2, FileText, Sparkles } from 'lucide-react';
import { useState, type ReactElement } from 'react';

interface DemoStatusItem {
  company: string;
  role: string;
  score: string;
  status: string;
  tone: 'emerald' | 'amber';
  timeAgo: string;
}

interface DemoLoopScenario {
  id: string;
  code: string;
  title: string;
  regions: string;
  workMode: string;
  salaryFloor: string;
  modeLabel: string;
  modeTone: 'emerald' | 'amber';
  accentAngle: string;
  tailoredHeadline: string;
  beforeBullet: string;
  restitchedBullet: string;
  feed: readonly DemoStatusItem[];
}

const DEMO_SCENARIOS: readonly DemoLoopScenario[] = [
  {
    id: 'loop-backend',
    code: 'Loop 01',
    title: 'Senior Backend · US & Remote',
    regions: 'US · Global Remote',
    workMode: 'Remote / Hybrid',
    salaryFloor: '$160k+',
    modeLabel: 'Autopilot ON',
    modeTone: 'emerald',
    accentAngle: 'Distributed Go APIs, zero-loss Kafka pipelines & sub-25ms p99 latency',
    tailoredHeadline: 'Staff Backend & Distributed Systems Engineer · Go · Kafka · Kubernetes',
    beforeBullet: 'Architected Kafka payment pipelines in Go processing 42,000 events/sec at 18ms p99 latency across 3 AWS regions.',
    restitchedBullet: 'Engineered multi-region Go & Kafka streams sustaining 42,000 events/sec at 18ms p99 latency with zero settlement loss.',
    feed: [
      { company: 'Linear', role: 'Senior Backend Systems', score: '93%', status: 'Auto-Applied', tone: 'emerald', timeAgo: '2m ago' },
      { company: 'Stripe', role: 'Staff Infrastructure Eng', score: '96%', status: 'Held · 1-Click', tone: 'amber', timeAgo: '11m ago' },
      { company: 'Cloudflare', role: 'Distributed Edge Eng', score: '91%', status: 'Auto-Applied', tone: 'emerald', timeAgo: '18m ago' },
    ],
  },
  {
    id: 'loop-ai',
    code: 'Loop 02',
    title: 'AI Platform · UK / EU / SG',
    regions: 'UK · NL · SG · DE',
    workMode: 'Remote / Hybrid · Visa Friendly',
    salaryFloor: '$155k+',
    modeLabel: 'Dream Hold 92%+',
    modeTone: 'amber',
    accentAngle: 'Production RAG retrieval, deterministic LLM eval harnesses & GPU gateways',
    tailoredHeadline: 'Principal AI Platform Engineer · Python · RAG · LLM Evals · pgvector',
    beforeBullet: 'Orchestrated hybrid RAG pipelines using Python, pgvector, and PostgreSQL over 14M records with 94% precision.',
    restitchedBullet: 'Built production Python + pgvector RAG orchestration over 14M records achieving 94% precision and 99.2% eval coverage.',
    feed: [
      { company: 'Mistral', role: 'AI Platform Eng (Paris)', score: '89%', status: 'Auto-Applied', tone: 'emerald', timeAgo: '6m ago' },
      { company: 'Anthropic', role: 'AI Systems · London', score: '95%', status: 'Held · 1-Click', tone: 'amber', timeAgo: '14m ago' },
      { company: 'Grab', role: 'Staff LLM Platform · SG', score: '88%', status: 'Auto-Applied', tone: 'emerald', timeAgo: '29m ago' },
    ],
  },
  {
    id: 'loop-founding',
    code: 'Loop 03',
    title: 'Founding Eng · Global Remote',
    regions: 'US · UK · SG · Global Remote',
    workMode: 'Remote Only',
    salaryFloor: '$145k+',
    modeLabel: 'Autopilot ON',
    modeTone: 'emerald',
    accentAngle: '0-to-1 product shipping, Next.js/TypeScript architecture & Stripe billing',
    tailoredHeadline: 'Founding Full-Stack Engineer · Next.js · TypeScript · Stripe · AI',
    beforeBullet: 'Shipped multi-currency Next.js, React, and TypeScript storefront checkout integrated with Stripe Billing (+22% conversion).',
    restitchedBullet: 'Owned 0-to-1 Next.js, React & TypeScript revenue workflows on Stripe Billing ($140M+ GMV), lifting conversion by 22%.',
    feed: [
      { company: 'Raycast', role: 'Founding Product Eng', score: '91%', status: 'Auto-Applied', tone: 'emerald', timeAgo: '4m ago' },
      { company: 'Supabase', role: 'Full-Stack Studio Eng', score: '94%', status: 'Auto-Applied', tone: 'emerald', timeAgo: '19m ago' },
      { company: 'PostHog', role: 'Product Engineer', score: '92%', status: 'Auto-Applied', tone: 'emerald', timeAgo: '33m ago' },
    ],
  },
];

function BaseCvColumn(): ReactElement {
  const coreSkills = ['Go', 'TypeScript', 'Python', 'Kafka', 'Kubernetes', 'RAG', 'Next.js', 'PostgreSQL'];
  return (
    <div className="flex flex-col justify-between rounded-xl border border-border bg-surface p-5 text-start">
      <div>
        <div className="flex items-center justify-between gap-2">
          <span className="tabular-telemetry text-xs font-medium text-ink-tertiary">01 · YOUR BASE CV</span>
          <FileText className="h-4 w-4 text-cobalt" aria-hidden="true" />
        </div>
        <p className="mt-3 font-sans text-sm font-semibold text-ink">Alex_Rivera_Principal_2026.pdf</p>
        <p className="mt-1 text-xs text-ink-secondary">7+ yrs · Principal Backend &amp; AI Platform · UC Berkeley CS</p>
        <div className="mt-4 flex flex-wrap gap-1.5">
          {coreSkills.map((skill) => (
            <span key={skill} className="rounded-md border border-border bg-surface-subtle px-2 py-0.5 text-xs text-ink-secondary">
              {skill}
            </span>
          ))}
        </div>
      </div>
      <div className="mt-5 rounded-lg border border-border bg-canvas/60 p-3 text-xs leading-relaxed text-ink-secondary">
        Uploaded once. Every bullet &amp; metric stays locked to your verified career history.
      </div>
    </div>
  );
}

function LoopPillButton({ loop, isSelected, onSelect }: {
  loop: DemoLoopScenario;
  isSelected: boolean;
  onSelect: (id: string) => void;
}): ReactElement {
  const tone = isSelected
    ? 'border-cobalt bg-cobalt-tint text-ink'
    : 'border-border bg-surface-subtle/60 text-ink-secondary hover:border-border-strong hover:text-ink';
  return (
    <button
      type="button"
      aria-pressed={isSelected}
      onClick={() => onSelect(loop.id)}
      className={`flex w-full items-center justify-between rounded-lg border px-3 py-2.5 text-start text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt ${tone}`}
    >
      <span className="flex items-center gap-2">
        <span className={`h-2 w-2 rounded-full ${isSelected ? 'bg-emerald' : 'bg-ink-tertiary'}`} aria-hidden="true" />
        <span>{loop.code}: {loop.title}</span>
      </span>
      <ArrowRight className="h-3.5 w-3.5 shrink-0 rtl:rotate-180" aria-hidden="true" />
    </button>
  );
}

function LoopSelectorColumn({ activeId, onSelect, activeLoop }: {
  activeId: string;
  onSelect: (id: string) => void;
  activeLoop: DemoLoopScenario;
}): ReactElement {
  return (
    <div className="flex flex-col justify-between rounded-xl border border-border bg-surface p-5 text-start">
      <div>
        <span className="tabular-telemetry text-xs font-medium text-ink-tertiary">02 · CLICK A ROLE LOOP</span>
        <div className="mt-3 space-y-2" role="group" aria-label="Role Loop presets">
          {DEMO_SCENARIOS.map((loop) => (
            <LoopPillButton key={loop.id} loop={loop} isSelected={loop.id === activeId} onSelect={onSelect} />
          ))}
        </div>
      </div>
      <div className="mt-4 rounded-lg border border-border bg-canvas/60 p-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-ink-secondary">{activeLoop.regions} · {activeLoop.workMode}</span>
          <span className="tabular-telemetry font-medium text-ink"><bdi dir="ltr">{activeLoop.salaryFloor}</bdi></span>
        </div>
        <p className="mt-1 text-ink-tertiary">Angle: {activeLoop.accentAngle}</p>
      </div>
    </div>
  );
}

function DemoStatusRow({ item }: { item: DemoStatusItem }): ReactElement {
  const pillClass = item.tone === 'emerald' ? 'bg-emerald-tint text-emerald' : 'bg-amber-tint text-amber';
  return (
    <li className="flex items-center justify-between gap-2 rounded-lg border border-border bg-canvas/70 px-3 py-2 text-xs">
      <div className="min-w-0">
        <p className="truncate font-medium text-ink">{item.company} · {item.role}</p>
        <p className="tabular-telemetry text-[11px] text-ink-tertiary"><bdi dir="ltr">{item.timeAgo}</bdi></p>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <span className="tabular-telemetry font-semibold text-ink"><bdi dir="ltr">{item.score}</bdi></span>
        <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${pillClass}`}>{item.status}</span>
      </div>
    </li>
  );
}

function RestitchedOutputColumn({ activeLoop }: { activeLoop: DemoLoopScenario }): ReactElement {
  const modeClass = activeLoop.modeTone === 'emerald' ? 'bg-emerald-tint text-emerald' : 'bg-amber-tint text-amber';
  return (
    <div className="flex flex-col justify-between rounded-xl border border-border-strong bg-surface p-5 text-start">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="tabular-telemetry text-xs font-medium text-cobalt">03 · LIVE RE-STITCH &amp; FEED</span>
          <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${modeClass}`}>{activeLoop.modeLabel}</span>
        </div>
        <p className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-ink">
          <Sparkles className="h-3.5 w-3.5 text-cobalt" aria-hidden="true" />
          <span>{activeLoop.tailoredHeadline}</span>
        </p>
        <div className="mt-3 space-y-2 rounded-lg border border-border bg-canvas/60 p-3 text-xs">
          <p className="text-ink-tertiary line-through decoration-ink-tertiary/50">Before: {activeLoop.beforeBullet}</p>
          <p className="font-medium text-emerald">Re-Stitched: {activeLoop.restitchedBullet}</p>
          <p className="flex items-center gap-1 pt-1 text-[11px] text-ink-secondary">
            <CheckCircle2 className="h-3 w-3 text-emerald" aria-hidden="true" />
            <span>✓ 100% Grounded in Your CV</span>
          </p>
        </div>
      </div>
      <ul className="mt-3 space-y-1.5" aria-label="Simulated autopilot activity feed">
        {activeLoop.feed.map((item) => (
          <DemoStatusRow key={`${activeLoop.id}-${item.company}`} item={item} />
        ))}
      </ul>
    </div>
  );
}

export function LivePipelineDemo(): ReactElement {
  const [activeId, setActiveId] = useState<string>('loop-backend');
  const activeLoop = DEMO_SCENARIOS.find((item) => item.id === activeId) ?? DEMO_SCENARIOS[0]!;

  return (
    <section id="demo" aria-labelledby="demo-heading" className="border-b border-border bg-surface-subtle/35 py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div className="text-start">
            <p className="tabular-telemetry text-xs font-medium uppercase tracking-wider text-emerald">Interactive Pipeline Preview</p>
            <h2 id="demo-heading" className="mt-1.5 font-sans text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
              Watch one Base CV re-stitch across 3 parallel Role Loops.
            </h2>
          </div>
          <p className="text-xs text-ink-secondary">Click any Role Loop in Column 2 to inspect live CV re-stitching.</p>
        </div>
        <div className="mt-8 grid gap-4 lg:grid-cols-3">
          <BaseCvColumn />
          <LoopSelectorColumn activeId={activeLoop.id} onSelect={setActiveId} activeLoop={activeLoop} />
          <RestitchedOutputColumn activeLoop={activeLoop} />
        </div>
      </div>
    </section>
  );
}
