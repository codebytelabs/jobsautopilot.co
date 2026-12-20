'use client';

import { evaluateEligibilityGate, type EligibilityGateResult } from '@ja/core/scoring';
import { restitchCvForJob } from '@ja/core/tailoring';
import type {
  AnswerVault,
  AppliedApplication,
  BaseCvProfile,
  PortalJob,
  ProfileLoop,
  RestitchedBulletDiff,
  RestitchedCvPacket,
  ScreeningQaItem,
} from '@ja/core/types';
import { getMatchTone } from '@ja/ui';
import { AlertTriangle, ArrowRight, CheckCircle2, ExternalLink, ShieldAlert, ShieldCheck, Sparkles } from 'lucide-react';
import Link from 'next/link';
import { useMemo, type ReactElement } from 'react';
import { getJobLifecycleLabel } from '../../lib/autopilot/submission-state';

interface PortalJobInspectorProps {
  baseCv: BaseCvProfile;
  loop: ProfileLoop;
  job: PortalJob;
  vault?: AnswerVault | undefined;
  applications?: readonly AppliedApplication[];
  onPrepare: (jobId: string) => void;
  onRequestConfirm: (jobId: string) => void;
}

function formatWorkModeBadge(job: PortalJob): string | null {
  const mode = job.posting?.workMode ?? job.workMode;
  if (mode === 'onsite') return 'Onsite';
  if (mode === 'hybrid') return 'Hybrid';
  if (mode === 'remote') return 'Remote';
  return null;
}

function InspectorHeader({ job, loop }: { job: PortalJob; loop: ProfileLoop }): ReactElement {
  const matchTone = getMatchTone(job.matchScore);
  const workModeBadge = formatWorkModeBadge(job);
  return (
    <header className="border-b border-border p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-ink-secondary">
            <span className="font-semibold text-ink">{job.company}</span>
            <span>·</span><span>{job.atsProvider}</span>
            <span>·</span><span className="break-words">{job.location}</span>
          </div>
          <h2 className="mt-1 break-words font-sans text-lg font-semibold tracking-tight text-ink">{job.title}</h2>
        </div>
        <span className={`tabular-telemetry rounded-md border px-2.5 py-1 text-sm font-semibold ${matchTone.className}`}>
          <bdi dir="ltr">{job.matchScore}%</bdi> Match
        </span>
      </div>
      <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs">
        <span className="rounded bg-cobalt-tint px-2 py-0.5 font-medium text-cobalt">Loop: {loop.name}</span>
        {workModeBadge ? <span className="rounded border border-border bg-surface-subtle px-2 py-0.5 font-medium text-ink">{workModeBadge}</span> : null}
        <bdi dir="ltr" className="tabular-telemetry rounded border border-border bg-surface-subtle px-2 py-0.5 text-ink">{job.salaryLabel}</bdi>
        <span className="rounded bg-emerald-tint px-2 py-0.5 font-medium text-emerald">✓ 100% Grounded in Your CV</span>
        <a href={job.sourceUrl} target="_blank" rel="noreferrer" className="ms-auto inline-flex items-center gap-1 text-xs font-medium text-ink-secondary hover:text-ink">
          <span>Role Post</span><ExternalLink className="size-3" aria-hidden="true" />
        </a>
      </div>
    </header>
  );
}

function getEligibilityTone(result: EligibilityGateResult): {
  containerClass: string; badgeClass: string; Icon: typeof ShieldCheck;
} {
  if (result.status === 'fail') return { containerClass: 'border-crimson-border bg-crimson-tint', badgeClass: 'text-crimson', Icon: ShieldAlert };
  if (result.status === 'pass') return { containerClass: 'border-emerald-border bg-emerald-tint', badgeClass: 'text-emerald', Icon: ShieldCheck };
  if (result.status === 'unverified') {
    return {
      containerClass: result.highRiskSector ? 'border-amber-border bg-amber-tint' : 'border-border bg-surface-subtle',
      badgeClass: result.highRiskSector ? 'text-amber' : 'text-ink-secondary',
      Icon: AlertTriangle,
    };
  }
  return { containerClass: 'border-border bg-surface-subtle', badgeClass: 'text-ink-secondary', Icon: ShieldCheck };
}

function EligibilityGateBanner({ result }: { result: EligibilityGateResult }): ReactElement {
  const { containerClass, badgeClass, Icon } = getEligibilityTone(result);
  return (
    <section
      aria-label="Work-Auth and Eligibility Gate"
      className={`rounded-lg border p-3 ${containerClass}`}
    >
      <div className="flex flex-wrap items-center gap-2">
        <Icon className={`size-4 shrink-0 ${badgeClass}`} aria-hidden="true" />
        <span className={`font-sans text-xs font-semibold ${badgeClass}`}>{result.label}</span>
        <span className="text-xs text-ink-secondary">{result.reason}</span>
      </div>
      {result.quotedClause ? (
        <blockquote className="mt-2 border-s-2 border-current ps-2.5 text-xs italic text-ink">
          &ldquo;{result.quotedClause}&rdquo;
        </blockquote>
      ) : null}
    </section>
  );
}

function MatchBreakdownSection({ job, atsScore }: { job: PortalJob; atsScore: number }): ReactElement {
  return (
    <section aria-label="Why you match" className="rounded-lg border border-border bg-surface-subtle p-3.5">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-sans text-xs font-semibold uppercase tracking-wide text-ink-secondary">
          Why You Match (Loop Alignment)
        </h3>
        <span className="tabular-telemetry text-xs font-medium text-emerald">
          ATS Fit <bdi dir="ltr">{atsScore}%</bdi>
        </span>
      </div>
      <ul className="mt-2 space-y-1.5 text-xs text-ink">
        {job.matchReasons.map((reason) => (
          <li key={reason} className="flex items-start gap-2">
            <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-emerald" aria-hidden="true" />
            <span>{reason}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function BulletDiffCard({ diff }: { diff: RestitchedBulletDiff }): ReactElement {
  return (
    <div className="rounded-md border border-border bg-canvas p-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-ink-tertiary">
        <span className="font-medium text-ink-secondary">{diff.experienceLabel}</span>
        <span className="text-emerald">{diff.groundedFactLabel}</span>
      </div>
      <div className="mt-2 space-y-2 text-xs">
        <div className="rounded border border-border bg-surface-subtle p-2 text-ink-tertiary">
          <span className="font-semibold text-ink-secondary">Before: </span>
          {diff.originalBullet}
        </div>
        <div className="rounded border border-cobalt/30 bg-cobalt-tint/35 p-2 text-ink">
          <span className="font-semibold text-cobalt">Re-Stitched: </span>
          {diff.restitchedBullet}
        </div>
      </div>
      {diff.matchedKeywords.length > 0 ? (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {diff.matchedKeywords.map((kw) => (
            <span key={kw} className="rounded bg-emerald-tint px-1.5 py-0.5 text-[11px] font-medium text-emerald">
              {kw}
            </span>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function RestitchPreviewSection({ packet }: { packet: RestitchedCvPacket }): ReactElement {
  return (
    <section aria-label="Live dynamic CV re-stitch preview" className="space-y-3 rounded-lg border border-border bg-surface-subtle p-3.5">
      <h3 className="flex items-center gap-1.5 font-sans text-xs font-semibold uppercase tracking-wide text-ink-secondary">
        <Sparkles className="size-3.5 text-cobalt" aria-hidden="true" />
        <span>Live Re-Stitched CV Preview · Before -&gt; Re-Stitched</span>
      </h3>
      <div className="rounded-md border border-border bg-canvas p-3">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-tertiary">Tailored Headline</p>
        <p className="mt-1 text-sm font-semibold text-ink">{packet.tailoredHeadline}</p>
        <p className="mt-2.5 text-[11px] font-semibold uppercase tracking-wide text-ink-tertiary">Tailored Summary</p>
        <p className="mt-1 text-xs leading-relaxed text-ink-secondary">{packet.tailoredSummary}</p>
      </div>
      <div className="space-y-2.5">
        {packet.bulletDiffs.map((diff) => (
          <BulletDiffCard key={diff.id} diff={diff} />
        ))}
      </div>
    </section>
  );
}

function ScreeningQaSection({ items }: { items: readonly ScreeningQaItem[] }): ReactElement {
  return (
    <section aria-label="Drafted screening answers" className="space-y-2 rounded-lg border border-border bg-surface-subtle p-3.5">
      <h3 className="font-sans text-xs font-semibold uppercase tracking-wide text-ink-secondary">
        Drafted Screening Answers
      </h3>
      <div className="space-y-2">
        {items.map((item) => (
          <div key={item.id} className="rounded-md border border-border bg-canvas p-2.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <p className="font-medium text-ink">{item.question}</p>
              {item.needsHumanInput ? (
                <span className="shrink-0 rounded bg-amber-tint px-1.5 py-0.5 text-[11px] font-medium text-amber">
                  Check before send
                </span>
              ) : null}
            </div>
            <p className="mt-1 text-ink-secondary">{item.answer}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function LiveJobActions({ job, onPrepare, onRequestConfirm }: { job: PortalJob; onPrepare: (jobId: string) => void; onRequestConfirm: (jobId: string) => void }): ReactElement {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {job.sourceUrl ? (
        <a
          href={job.sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => onPrepare(job.id)}
          className="inline-flex items-center gap-1.5 rounded-md bg-cobalt-btn px-4 py-2 text-xs font-semibold text-ink-on-cobalt transition-colors hover:bg-cobalt-hover"
        >
          <span>Open official application</span>
          <ExternalLink className="size-3.5" aria-hidden="true" />
        </a>
      ) : (
        <button type="button" onClick={() => onPrepare(job.id)} className="inline-flex items-center gap-1.5 rounded-md bg-cobalt-btn px-4 py-2 text-xs font-semibold text-ink-on-cobalt transition-colors hover:bg-cobalt-hover">
          <span>Prepare application packet</span>
        </button>
      )}
      <button type="button" onClick={() => onRequestConfirm(job.id)} className="inline-flex items-center rounded-md border border-border bg-surface-subtle px-3 py-2 text-xs font-medium text-ink hover:border-border-strong">
        I submitted it
      </button>
    </div>
  );
}

function InspectorFooterCta({ job, applications, onPrepare, onRequestConfirm }: { job: PortalJob; applications: readonly AppliedApplication[]; onPrepare: (jobId: string) => void; onRequestConfirm: (jobId: string) => void }): ReactElement {
  const lifecycle = getJobLifecycleLabel(job, applications);
  const caption = 'Packet ready · copy Answer Vault and submit on employer site';
  return (
    <footer className="sticky bottom-0 flex flex-wrap items-center justify-between gap-3 border-t border-border bg-surface px-4 py-3">
      <span className="text-xs text-ink-secondary">{caption}</span>
      {lifecycle === 'Submitted by you' ? (
        <Link href="/applications" className="inline-flex items-center gap-1.5 rounded-md border border-emerald/40 bg-emerald-tint px-4 py-2 text-xs font-semibold text-emerald hover:opacity-90">
          <span>Submitted by you — View in Applied</span>
          <ArrowRight className="size-3.5" aria-hidden="true" />
        </Link>
      ) : (
        <LiveJobActions job={job} onPrepare={onPrepare} onRequestConfirm={onRequestConfirm} />
      )}
    </footer>
  );
}

export function PortalJobInspector({
  baseCv,
  loop,
  job,
  vault,
  applications = [],
  onPrepare,
  onRequestConfirm,
}: PortalJobInspectorProps): ReactElement {
  const packet = useMemo(() => restitchCvForJob(baseCv, loop, job, vault ? { vault } : undefined), [baseCv, loop, job, vault]);
  const eligibility = useMemo(() => evaluateEligibilityGate({
    jobText: `${job.title}. ${job.descriptionSummary}`,
    jobCountryCode: job.countryCode,
    evidencedCountryCodes: job.posting?.countryCodes,
    jobWorkMode: job.posting?.workMode ?? job.workMode,
    visaFriendlyFlag: job.posting ? job.posting.sponsorship === 'offered' : job.visaFriendly,
    sponsorshipEvidence: job.posting ? job.posting.sponsorship : (job.visaFriendly ? 'offered' : 'unknown'),
    candidateNeedsSponsorship: loop.visaSponsorshipNeeded,
    workAuthByCountry: vault?.workAuthByCountry ?? {},
  }), [job, loop, vault]);

  return (
    <article aria-label={`Job inspector for ${job.title} at ${job.company}`} className="flex min-w-0 flex-col overflow-hidden rounded-lg border border-border bg-surface">
      <InspectorHeader job={job} loop={loop} />
      <div className="space-y-4 p-4">
        <EligibilityGateBanner result={eligibility} />
        <MatchBreakdownSection job={job} atsScore={packet.atsCompatibilityScore} />
        <RestitchPreviewSection packet={packet} />
        <ScreeningQaSection items={packet.screeningQa} />
      </div>
      <InspectorFooterCta job={job} applications={applications} onPrepare={onPrepare} onRequestConfirm={onRequestConfirm} />
    </article>
  );
}
