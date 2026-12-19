import { CV_ARCHETYPES } from '@ja/core/country';
import { ArrowRight, ExternalLink, ShieldCheck } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactElement } from 'react';
import { getLiveJobs } from '../../../lib/jobs/live-ats';
import { JsonLdScript, buildBreadcrumbJsonLd } from '../../../lib/seo/json-ld';
import { buildPageMetadata } from '../../../lib/seo/site-metadata';

export const revalidate = 300;

export const metadata: Metadata = buildPageMetadata({
  title: 'Investor Overview & Verified Product Thesis',
  description:
    'Fact-locked career infrastructure with live ATS metrics, verified market comps, ~95% gross margin target, and pre-seed beta milestones.',
  path: '/investors',
});

interface LiveSnapshot {
  readonly ok: boolean;
  readonly freshRoles: number | null;
  readonly totalActiveRoles: number | null;
  readonly activeBoards: number | null;
  readonly catalogBoards: number | null;
  readonly stalePurged: number | null;
  readonly maxAgeDays: number;
  readonly fetchedAt: string | null;
}

interface MetricCardData {
  readonly label: string;
  readonly value: string;
  readonly detail: string;
  readonly tone?: 'default' | 'cobalt' | 'emerald';
}

const ARCHETYPE_COUNT = Object.keys(CV_ARCHETYPES).length;
const RENDERCV_THEME_COUNT = 5;

const WEDGE_CARDS = [
  { competitor: 'AIApply', gap: 'Publicly reported inbox-lockout and recurring-charge complaints around proxy-routed application threads.', response: 'Candidates apply via their own browser and email with zero auto-renew Sprint Passes.', href: '/compare/aiapply' },
  { competitor: 'Kickresume', gap: 'Reported mid-cycle AI caps on "unlimited" tiers and two-column layouts that scramble legacy ATS parsers.', response: 'Explicit published export caps and 5 single-column RenderCV-inspired ATS layouts.', href: '/compare/kickresume' },
  { competitor: 'Jobright', gap: 'US-centric discovery bias and gated post-login pricing obscure true cost for global candidates.', response: 'Upfront public pricing, Letter/A4 global archetypes, and India PPP checkout support.', href: '/compare/jobright' },
] as const;

const MARKET_COMPS = [
  { company: 'AIApply', capital: '$546K', source: 'Haatch SH01 filing', wedge: 'Proxy email & subscription lock-in vs user-owned inbox + Sprint Passes.' },
  { company: 'Simplify', capital: '$4.2M', source: 'YC / Seed reported', wedge: 'Autofill extension vs fact-locked multi-region CV compiler + Role Loops.' },
  { company: 'Jobright', capital: "$7.7M · $10M ARR (Oct '26)", source: 'Public press reports', wedge: 'US-first feed vs borderless Letter/A4 archetypes & PPP pricing.' },
  { company: 'Teal', capital: '$7.5M', source: 'Series A reported', wedge: 'Resume tracker SaaS vs live ATS freshness gate + HITL Quick-Fill.' },
] as const;

const PRE_SEED_MILESTONES = [
  { gate: '200–500 WAU', title: 'Active Weekly Candidates', detail: 'Repeat job seekers running parallel Role Loops across two or more global regions.' },
  { gate: '20–50 Paid Passes', title: 'Sprint Pass Conversion', detail: 'Verified paid demand for non-renewing $39 / $79 Sprint Passes and PPP Starter plans.' },
  { gate: '5–10 Callbacks', title: 'Interview Signal', detail: 'Candidate-reported interview callbacks tied to fact-locked tailored CV packets.' },
] as const;

const ENGINE_MOATS = [
  { tag: 'Input Integrity', title: 'Posting Prompt-Injection Guard', detail: 'Strips hidden HTML/CSS blocks, zero-width and bidi controls, and Unicode Tag characters (U+E0000–U+E007F), while flagging mixed-script homoglyphs and agent-targeted instructions before text enters matching.' },
  { tag: 'Eligibility', title: 'Verbatim Work-Auth Eligibility Gate', detail: 'Extracts exact citizenship, permanent-residency, security-clearance, and no-sponsorship clauses verbatim from postings, and warns on high-risk sectors when silence cannot be treated as permission.' },
  { tag: 'Human Voice', title: 'Echo-Trap & AI-Cliché Detector', detail: 'Flags 5+ word job-description phrase lifts, echoed informal posting buzzwords, and common AI cover-letter clichés to keep drafts specific, forward-looking, and interview-defensible.' },
  { tag: 'Export Safety', title: 'Post-Export PDF ATS Verifier', detail: 'Runs deterministic pdf-lib inspection on every exported PDF for valid structure, readable text layer/fonts, page budget, and upload size limits, emitting X-ATS-Verified, X-ATS-Parse-Score, and X-ATS-Page-Count headers.' },
] as const;

const PROOF_LINKS = [
  { href: '/api/public/status', label: 'Live Status API' },
  { href: '/api/public/digest-preview', label: 'Digest Preview API' },
  { href: '/api/public/jobs/live', label: 'Live ATS Feed JSON' },
  { href: '/api/public/cv/templates?format=tex&archetype=americas_letter', label: 'LaTeX Starter API' },
] as const;

async function loadLiveSnapshot(): Promise<LiveSnapshot> {
  try {
    const res = await getLiveJobs({ maxAgeDays: 45 });
    return { ok: true, freshRoles: res.freshCount, totalActiveRoles: res.jobs.length, activeBoards: res.boards.filter((b) => b.ok).length, catalogBoards: res.totalCatalogBoards ?? null, stalePurged: res.staleFilteredCount, maxAgeDays: res.maxAgeDays, fetchedAt: res.fetchedAt };
  } catch {
    return { ok: false, freshRoles: null, totalActiveRoles: null, activeBoards: null, catalogBoards: null, stalePurged: null, maxAgeDays: 45, fetchedAt: null };
  }
}

const fmt = (value: number | null): string =>
  value === null ? 'Unavailable' : value.toLocaleString('en-US');

function buildMetricCards(snapshot: LiveSnapshot): readonly MetricCardData[] {
  const rolesDetail = snapshot.ok && snapshot.totalActiveRoles !== null
    ? `${fmt(snapshot.totalActiveRoles)} total active within ${snapshot.maxAgeDays}d`
    : 'Live ATS feed temporarily unreachable; no fallback counts fabricated.';
  const boardsDetail = snapshot.ok && snapshot.catalogBoards !== null
    ? `Responding live of ${fmt(snapshot.catalogBoards)} cataloged boards`
    : 'Live ATS health check unavailable right now.';
  const staleDetail = snapshot.ok
    ? `Ghost roles older than ${snapshot.maxAgeDays}d dropped automatically`
    : 'Freshness filter status unavailable right now.';

  return [
    { label: 'Fresh Verified Roles', value: fmt(snapshot.freshRoles), detail: rolesDetail, tone: 'cobalt' },
    { label: 'Active ATS Boards', value: fmt(snapshot.activeBoards), detail: boardsDetail },
    { label: 'Stale Ghosts Purged', value: fmt(snapshot.stalePurged), detail: staleDetail },
    { label: 'RenderCV Themes', value: String(RENDERCV_THEME_COUNT), detail: 'Single-column ATS layouts (PDF, DOCX, LaTeX, YAML)' },
    { label: 'Regional Archetypes', value: String(ARCHETYPE_COUNT), detail: 'Americas, UK, EU, MENA, APAC, Oceania & Universal' },
    { label: 'Gross Margin Target', value: '~95%', detail: 'Target at $0 GPU burn using serverless + API inference', tone: 'emerald' },
  ];
}

function InvestorsHero(): ReactElement {
  return (
    <section className="border-b border-border bg-surface py-12 sm:py-16">
      <div className="mx-auto max-w-6xl px-4 text-start sm:px-6">
        <p className="tabular-telemetry text-xs font-medium uppercase tracking-wider text-cobalt">
          Investor Brief · Closed Beta
        </p>
        <h1 className="mt-2 max-w-4xl font-serif text-4xl font-semibold tracking-tight text-ink sm:text-5xl">
          Borderless, Fact-Locked Career Infrastructure — Built for Trust, Not Spam.
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-ink-secondary">
          JobsAutopilot pairs a verified Base CV Fact Ledger with live ATS freshness gating, global Letter/A4 formatting, and zero-auto-renew Sprint Passes. Every metric below comes from live endpoints, repo constants, or cited public filings.
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Link href="/studio" className="inline-flex items-center gap-1.5 rounded-lg bg-cobalt-btn px-4 py-2.5 text-sm font-semibold text-ink-on-cobalt transition-colors hover:bg-cobalt-hover">
            <span>Try Live CV Studio</span>
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
          <Link href="/pricing" className="inline-flex items-center rounded-lg border border-border bg-canvas px-4 py-2.5 text-sm font-semibold text-ink transition-colors hover:border-border-strong">
            Review Live Pricing
          </Link>
        </div>
      </div>
    </section>
  );
}

function MetricCard({ metric }: { metric: MetricCardData }): ReactElement {
  const tone = metric.tone === 'cobalt' ? 'text-cobalt' : metric.tone === 'emerald' ? 'text-emerald' : 'text-ink';
  return (
    <article className="rounded-xl border border-border bg-surface p-5 text-start">
      <p className="text-xs font-semibold uppercase tracking-wider text-ink-tertiary">{metric.label}</p>
      <p className={`mt-2 font-serif text-3xl font-semibold tabular-nums ${tone}`}>{metric.value}</p>
      <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">{metric.detail}</p>
    </article>
  );
}

function LiveProofStrip(): ReactElement {
  return (
    <div className="mt-5 flex flex-wrap items-center gap-3 text-xs text-ink-tertiary">
      <span className="font-medium text-ink-secondary">Verifiable endpoints:</span>
      {PROOF_LINKS.map((item) => (
        <a key={item.href} href={item.href} className="inline-flex items-center gap-1 rounded-md border border-border bg-surface px-2.5 py-1 text-cobalt hover:underline">
          <span>{item.label}</span>
          <ExternalLink className="size-3" aria-hidden="true" />
        </a>
      ))}
    </div>
  );
}

function LiveMetricsSection({ snapshot }: { snapshot: LiveSnapshot }): ReactElement {
  const metrics = buildMetricCards(snapshot);
  const freshness = snapshot.fetchedAt
    ? `Snapshot polled ${snapshot.fetchedAt.slice(0, 16).replace('T', ' ')} UTC · ISR 300s`
    : 'Live ATS feed unavailable at render time · ISR retries every 300s';

  return (
    <section aria-labelledby="live-metrics-heading" className="py-12 sm:py-14">
      <div className="mx-auto max-w-6xl px-4 text-start sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="live-metrics-heading" className="font-serif text-2xl font-semibold text-ink">Live Verified Product Metrics</h2>
            <p className="mt-1 text-sm text-ink-secondary">Zero fabricated traction. Runtime ATS telemetry and verified repository specifications only.</p>
          </div>
          <p className="tabular-telemetry text-xs text-ink-tertiary">{freshness}</p>
        </div>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {metrics.map((metric) => <MetricCard key={metric.label} metric={metric} />)}
        </div>
        <LiveProofStrip />
      </div>
    </section>
  );
}

function EngineMoatsSection(): ReactElement {
  return (
    <section aria-labelledby="engine-moats-heading" className="border-t border-border py-12 sm:py-14">
      <div className="mx-auto max-w-6xl px-4 text-start sm:px-6">
        <h2 id="engine-moats-heading" className="font-serif text-2xl font-semibold text-ink">
          Deterministic Engine Moats (V14)
        </h2>
        <p className="mt-1 max-w-2xl text-sm text-ink-secondary">
          Four pure TypeScript verification layers protect candidates from adversarial postings, wasted visa-ineligible applications, generic AI prose, and broken ATS exports.
        </p>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {ENGINE_MOATS.map((moat) => (
            <article key={moat.title} className="rounded-xl border border-border bg-surface p-5">
              <p className="tabular-telemetry text-xs font-semibold uppercase tracking-wider text-cobalt">{moat.tag}</p>
              <h3 className="mt-1.5 font-sans text-base font-semibold text-ink">{moat.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-secondary">{moat.detail}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function WhyNowSection(): ReactElement {
  return (
    <section aria-labelledby="why-now-heading" className="border-t border-border bg-surface-subtle/50 py-12 sm:py-14">
      <div className="mx-auto max-w-6xl px-4 text-start sm:px-6">
        <h2 id="why-now-heading" className="font-serif text-2xl font-semibold text-ink">Why Now — Dec 2026 Competitor Wedge</h2>
        <p className="mt-1 max-w-2xl text-sm text-ink-secondary">Incumbent workflows trade candidate trust for volume or lock-in. We anchor directly on transparent pricing, ATS parser safety, and candidate-owned workflows.</p>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {WEDGE_CARDS.map((card) => (
            <article key={card.competitor} className="flex flex-col rounded-xl border border-border bg-surface p-5">
              <h3 className="font-sans text-base font-semibold text-ink">{card.competitor}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-tertiary">{card.gap}</p>
              <p className="mt-3 text-sm leading-relaxed text-ink-secondary">{card.response}</p>
              <Link href={card.href} className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-cobalt hover:underline">
                <span>Read comparison</span>
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function CompsTableSection(): ReactElement {
  return (
    <section aria-labelledby="comps-heading" className="border-t border-border py-12 sm:py-14">
      <div className="mx-auto max-w-6xl px-4 text-start sm:px-6">
        <h2 id="comps-heading" className="font-serif text-2xl font-semibold text-ink">Verified Private Market Comps</h2>
        <div className="mt-4 overflow-x-auto rounded-xl border border-border bg-surface">
          <table className="w-full min-w-[640px] border-collapse text-start text-sm">
            <thead>
              <tr className="border-b border-border bg-surface-subtle text-xs font-semibold uppercase tracking-wider text-ink-secondary">
                <th scope="col" className="px-4 py-3.5 text-start">Company</th>
                <th scope="col" className="px-4 py-3.5 text-start">Capital / Scale</th>
                <th scope="col" className="px-4 py-3.5 text-start">Stage &amp; Source</th>
                <th scope="col" className="px-4 py-3.5 text-start">Wedge vs JobsAutopilot</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {MARKET_COMPS.map((row) => (
                <tr key={row.company} className="align-top">
                  <th scope="row" className="px-4 py-4 text-start font-semibold text-ink">{row.company}</th>
                  <td className="px-4 py-4 font-medium tabular-nums text-ink">{row.capital}</td>
                  <td className="px-4 py-4 text-ink-tertiary">{row.source}</td>
                  <td className="px-4 py-4 text-ink-secondary">{row.wedge}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-ink-tertiary">Note: Competitor figures reflect cited public filings and press reports, not JobsAutopilot revenue or user traction. JobsAutopilot is currently in Closed Beta prior to raising a priced pre-seed round.</p>
      </div>
    </section>
  );
}

function MilestonesSection(): ReactElement {
  return (
    <section aria-labelledby="milestones-heading" className="border-t border-border bg-surface-subtle/50 py-12 sm:py-16">
      <div className="mx-auto max-w-6xl px-4 text-start sm:px-6">
        <div className="inline-flex items-center gap-2 rounded-full border border-cobalt/30 bg-surface px-3 py-1 text-xs font-medium text-cobalt">
          <ShieldCheck className="size-3.5" aria-hidden="true" />
          <span>Closed Beta Live — Raising post-PMF proof</span>
        </div>
        <h2 id="milestones-heading" className="mt-3 font-serif text-2xl font-semibold text-ink">Pre-Seed Milestones &amp; Ask Framework</h2>
        <p className="mt-1 max-w-2xl text-sm text-ink-secondary">Rather than raising on projected spreadsheets, we are gating our pre-seed ask behind three verifiable beta proof points while maintaining a ~95% gross margin target at $0 GPU burn.</p>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {PRE_SEED_MILESTONES.map((item) => (
            <article key={item.gate} className="rounded-xl border border-border bg-surface p-5">
              <p className="font-serif text-2xl font-semibold tabular-nums text-cobalt">{item.gate}</p>
              <h3 className="mt-1 font-sans text-sm font-semibold text-ink">{item.title}</h3>
              <p className="mt-2 text-xs leading-relaxed text-ink-secondary">{item.detail}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export default async function InvestorsPage(): Promise<ReactElement> {
  const snapshot = await loadLiveSnapshot();
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: 'Home', path: '/' },
    { name: 'Investors', path: '/investors' },
  ]);

  return (
    <>
      <JsonLdScript data={breadcrumbJsonLd} />
      <InvestorsHero />
      <LiveMetricsSection snapshot={snapshot} />
      <EngineMoatsSection />
      <WhyNowSection />
      <CompsTableSection />
      <MilestonesSection />
    </>
  );
}
