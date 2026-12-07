import { ArrowUpRight, ClipboardCheck, FileCheck2, Radar, ShieldCheck } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactElement } from 'react';
import { EmailCaptureCta } from '../../../components/lead-magnets/email-capture-cta';

export const metadata: Metadata = {
  title: 'Free tools | JobsAutopilot',
  description: 'Public visa, ghost-job, CV lint, and LinkedIn audit utilities with zero signup.',
};

type ToolEntry = {
  href: string;
  label: string;
  tag: string;
  summary: string;
  icon: 'shield' | 'radar' | 'file' | 'clipboard';
};

const TOOLS: readonly ToolEntry[] = [
  {
    href: '/tools/visa-checker',
    label: 'Visa sponsor checker',
    tag: 'Fixture Registry',
    summary: 'Search official-style sponsor fixtures, sanctioned employer flags, and SG COMPASS guidance.',
    icon: 'shield',
  },
  {
    href: '/tools/ghost-check',
    label: 'Ghost-job risk',
    tag: 'Wording Signals',
    summary: 'Paste job text for transparent Low, Medium, or High evergreen and vague-apply risk signals.',
    icon: 'radar',
  },
  {
    href: '/tools/cv-lint',
    label: 'Country CV lint',
    tag: '8 Country Packs',
    summary: 'Ephemeral in-memory pack validation across US, UK, DACH, NL, SG, AU, IN, and MENA rules.',
    icon: 'file',
  },
  {
    href: '/tools/linkedin-audit',
    label: 'Profile audit',
    tag: '14-Point Rubric',
    summary: 'Score pasted profile text or PDF extracts across 14 criteria with zero scraping.',
    icon: 'clipboard',
  },
];

function ToolIcon({ icon }: { icon: ToolEntry['icon'] }): ReactElement {
  if (icon === 'shield') return <ShieldCheck className="size-4" aria-hidden="true" />;
  if (icon === 'radar') return <Radar className="size-4" aria-hidden="true" />;
  if (icon === 'file') return <FileCheck2 className="size-4" aria-hidden="true" />;
  return <ClipboardCheck className="size-4" aria-hidden="true" />;
}

function ToolsHeader(): ReactElement {
  return (
    <header className="space-y-2 border-b border-border pb-6">
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center rounded-full border border-cobalt-border bg-cobalt-tint px-2.5 py-0.5 text-xs font-medium text-cobalt">
          Public Verification Suite
        </span>
        <span className="tabular-telemetry text-xs text-ink-tertiary">
          <bdi dir="ltr">4</bdi> utilities · Zero signup
        </span>
      </div>
      <h1 className="font-serif text-3xl font-medium tracking-tight text-ink sm:text-4xl">Free tools</h1>
      <p className="max-w-2xl text-sm leading-relaxed text-ink-secondary">
        Rate-limited public utilities for global applicants. Inspect sponsor fixtures, wording freshness, country CV packs, and profile completeness with zero retention.
      </p>
    </header>
  );
}

function ToolCard({ tool }: { tool: ToolEntry }): ReactElement {
  return (
    <li>
      <Link
        href={tool.href}
        className="flex h-full flex-col justify-between rounded-xl border border-border bg-surface p-6 transition-colors hover:border-border-strong"
      >
        <div>
          <div className="flex items-center justify-between gap-3">
            <span className="inline-flex size-9 items-center justify-center rounded-lg border border-border bg-surface-subtle text-cobalt">
              <ToolIcon icon={tool.icon} />
            </span>
            <span className="tabular-telemetry rounded-full border border-border bg-surface-subtle px-2.5 py-0.5 text-[11px] font-medium text-ink-secondary">
              {tool.tag}
            </span>
          </div>
          <h2 className="mt-4 font-sans text-lg font-semibold tracking-tight text-ink">{tool.label}</h2>
          <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">{tool.summary}</p>
        </div>
        <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-cobalt">
          <span>Open tool</span>
          <ArrowUpRight className="size-3.5 icon-directional" aria-hidden="true" />
        </span>
      </Link>
    </li>
  );
}

export default function ToolsPage(): ReactElement {
  return (
    <section className="space-y-8">
      <ToolsHeader />
      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {TOOLS.map((tool) => <ToolCard key={tool.href} tool={tool} />)}
      </ul>
      <EmailCaptureCta toolName="free verification" />
    </section>
  );
}
