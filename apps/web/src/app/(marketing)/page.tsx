import Link from 'next/link';
import type { ReactElement } from 'react';

interface PublicToolCard {
  href: string;
  code: string;
  title: string;
  summary: string;
}

const PUBLIC_TOOLS: readonly PublicToolCard[] = [
  {
    href: '/tools/visa-checker',
    code: 'TOOL-01',
    title: 'Official Visa Sponsor Checker',
    summary: 'Search UK, US, NL, CA, IE, and AU sponsor registries plus SG COMPASS notes.',
  },
  {
    href: '/tools/ghost-check',
    code: 'TOOL-02',
    title: 'Ghost-Job Risk Analyzer',
    summary: 'Inspect posting age, evergreen language, and specificity signals before applying.',
  },
  {
    href: '/tools/cv-lint',
    code: 'TOOL-03',
    title: 'Multi-Country CV Linter',
    summary: 'Validate paper size, forbidden fields, and CEFR rules across 8 country packs.',
  },
  {
    href: '/tools/linkedin-audit',
    code: 'TOOL-04',
    title: 'LinkedIn 14-Point Profile Audit',
    summary: 'Analyze pasted profile sections or your own LinkedIn PDF export without scraping.',
  },
];

function MarketingHeader(): ReactElement {
  return (
    <header className="border-b border-border bg-surface">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 md:px-6">
        <span className="font-serif text-xl font-medium text-ink">JobsAutopilot</span>
        <nav aria-label="Public navigation" className="flex items-center gap-4 text-sm">
          <Link href="/tools" className="text-ink-secondary hover:text-ink">
            Free Tools
          </Link>
          <Link href="/today" className="rounded-md bg-cobalt px-3.5 py-2 font-medium text-surface">
            Open Workspace
          </Link>
        </nav>
      </div>
    </header>
  );
}

function HeroSection(): ReactElement {
  return (
    <section className="max-w-3xl">
      <p className="tabular-telemetry text-xs text-cobalt">
        VERIFIED TRUTH LEDGER · <bdi dir="ltr">8</bdi> COUNTRY PACKS · HUMAN SUBMIT GATE
      </p>
      <h1 className="mt-3 font-serif text-4xl font-medium tracking-tight text-ink">
        Aim sharp. Tailor truthfully. Apply in control.
      </h1>
      <p className="mt-4 text-base leading-relaxed text-ink-secondary">
        Every tailored bullet cites your confirmed facts. Every job score shows exact point math and
        ghost-risk evidence. Final application submission stays strictly in your hands.
      </p>
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <Link
          href="/onboarding"
          className="rounded-md bg-cobalt px-4 py-2.5 text-sm font-medium text-surface"
        >
          Build Truth Ledger in <bdi dir="ltr">&lt;4 min</bdi>
        </Link>
        <Link
          href="/tools/visa-checker"
          className="rounded-md border border-border-strong bg-surface px-4 py-2.5 text-sm font-medium text-ink"
        >
          Try Free Visa Checker
        </Link>
      </div>
    </section>
  );
}

function ToolNavigationGrid(): ReactElement {
  return (
    <section aria-labelledby="tools-heading" className="mt-12">
      <h2 id="tools-heading" className="text-sm font-semibold text-ink-secondary">
        Free Public Utilities (Zero Login Wall)
      </h2>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {PUBLIC_TOOLS.map((tool) => (
          <Link
            key={tool.href}
            href={tool.href}
            className="block rounded-lg border border-border bg-surface p-5 transition-colors hover:border-border-strong"
          >
            <bdi dir="ltr" className="tabular-telemetry text-xs text-cobalt">
              {tool.code}
            </bdi>
            <h3 className="mt-2 text-base font-semibold text-ink">{tool.title}</h3>
            <p className="mt-1 text-sm text-ink-secondary">{tool.summary}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}

export default function MarketingHomePage(): ReactElement {
  return (
    <div className="min-h-dvh bg-canvas text-ink">
      <MarketingHeader />
      <main className="mx-auto max-w-5xl px-4 py-12 md:px-6 md:py-16">
        <HeroSection />
        <ToolNavigationGrid />
      </main>
    </div>
  );
}
