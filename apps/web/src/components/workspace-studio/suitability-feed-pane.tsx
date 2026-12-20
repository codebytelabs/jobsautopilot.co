'use client';

import {
  FIT_GROUP_LABELS,
  groupRankedJobs,
  rankAndGroupJobs,
  type FitGroup,
  type RankedJobEntry,
} from '@ja/core/scoring';
import { DEFAULT_ANSWER_VAULT, type AnswerVault, type AppliedApplication, type BaseCvProfile, type PortalJob, type ProfileLoop } from '@ja/core/types';
import { getMatchTone } from '@ja/ui';
import { useEffect, useMemo, useState, type ReactElement } from 'react';
import { useAutopilot } from '../../lib/autopilot/autopilot-provider';
import { isLiveJob } from '../../lib/autopilot/live-jobs';
import { formatCheckedAtTime, isWithinFreshnessWindow } from '../../lib/jobs/posting-evidence';
import { isQuickFillEnabled } from '../../lib/release-mode';
import { ConfirmSubmissionDialog } from '../applied/confirm-submission-dialog';
import { OPEN_GUIDED_APPLY_EVENT } from '../applied/guided-apply-drawer';
import { FeedFiltersBar, type FeedPill } from './feed-filters-bar';
import { GuestPeekGate } from './guest-peek-gate';
import { QuickUrlTailor } from './quick-url-tailor';
import { SkillBridgeBar } from './skill-bridge-bar';

export interface SuitabilityFeedPaneProps {
  activeLoop: ProfileLoop;
  selectedJobId: string | null;
  onSelectJob: (jobId: string) => void;
  isGuestPeek: boolean;
}

const PEEK_FREE = 3;
const HIGH_FIT = 85;
const GROUP_ORDER: readonly FitGroup[] = ['target_fit', 'needs_review', 'outside_targets'];

function isPastedJob(job: PortalJob): boolean {
  if (job.posting?.sourceKind === 'pasted') return true;
  if (job.posting?.sourceKind === 'official_ats' || job.posting?.sourceKind === 'aggregator') return false;
  return job.id.startsWith('job-custom-');
}

function jobMatchesLocations(job: PortalJob, selected: readonly string[]): boolean {
  if (selected.length === 0) return true;
  const codes = selected.map((item) => item.toUpperCase());
  const postingCodes = job.posting?.countryCodes.map((c) => c.toUpperCase()) ?? [job.countryCode.toUpperCase()];
  if (postingCodes.some((c) => codes.includes(c))) return true;
  if (codes.includes('WORLDWIDE_REMOTE') && job.posting?.remoteEligibility.kind === 'worldwide') return true;
  if (codes.includes('WORLDWIDE_REMOTE') && !job.posting && job.workMode === 'remote' && job.countryCode.toUpperCase() === 'REMOTE') return true;
  return selected.some((loc) => job.location.toLowerCase().includes(loc.toLowerCase()));
}

function matchesPill(entry: RankedJobEntry, pill: FeedPill): boolean {
  const { job, score } = entry;
  if (pill === 'live') return isLiveJob(job);
  if (pill === 'visa') return job.posting ? job.posting.sponsorship === 'offered' : job.visaFriendly;
  if (pill === 'high_fit') return score >= HIGH_FIT && entry.group === 'target_fit';
  return true;
}

function matchesQuery(job: PortalJob, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const haystack = `${job.title} ${job.company} ${job.location} ${job.requiredSkills.join(' ')}`.toLowerCase();
  return haystack.includes(q);
}

function MatchScoreBadge({ score }: { score: number }): ReactElement {
  const { className, label } = getMatchTone(score);
  return (
    <span className={`tabular-telemetry shrink-0 rounded-full border px-2 py-0.5 text-xs font-semibold ${className}`} title={label}>
      <bdi dir="ltr">{score}%</bdi>
    </span>
  );
}

function useExtensionConnected(): boolean {
  const [connected, setConnected] = useState(false);
  useEffect(() => {
    if (!isQuickFillEnabled() || typeof window === 'undefined') return undefined;
    const nonce = `ja-feed-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const origin = window.location.origin;
    const onMessage = (event: MessageEvent): void => {
      if (origin && origin !== 'null' && event.origin !== origin) return;
      const data = event.data as Record<string, unknown> | null;
      if (data?.type === 'JA_EXTENSION_PONG' && data.nonce === nonce) setConnected(true);
    };
    window.addEventListener('message', onMessage);
    const timer = window.setTimeout(() => window.removeEventListener('message', onMessage), 800);
    try {
      window.postMessage({ type: 'JA_EXTENSION_PING', nonce }, origin && origin !== 'null' ? origin : '*');
    } catch { /* ignore */ }
    return (): void => { window.clearTimeout(timer); window.removeEventListener('message', onMessage); };
  }, []);
  return connected;
}

function copyVaultSummary(vault: AnswerVault): void {
  if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) return;
  const lines = [
    `Work Auth: ${vault.workAuthorizationSummary || 'Not set'}`,
    `Notice Period: ${vault.noticePeriodLabel || 'Not set'}`,
    `Compensation: ${vault.compensationExpectation || 'Not set'}`,
    ...(vault.linkedinUrl ? [`LinkedIn: ${vault.linkedinUrl}`] : []),
    ...(vault.githubUrl ? [`GitHub: ${vault.githubUrl}`] : []),
  ];
  void navigator.clipboard.writeText(lines.join('\n')).catch(() => undefined);
}

function SourceBadge({ job, liveFetchedAt }: { job: PortalJob; liveFetchedAt: string | null }): ReactElement {
  if (isPastedJob(job)) {
    return <span className="rounded bg-amber-tint px-2 py-0.5 text-[11px] font-medium text-amber">Pasted job · Not verified</span>;
  }
  const sourceKind = job.posting?.sourceKind;
  if (isLiveJob(job) || sourceKind === 'official_ats' || sourceKind === 'aggregator') {
    const checkedAt = job.posting?.checkedAt ?? liveFetchedAt;
    if (isWithinFreshnessWindow(checkedAt)) {
      return <span className="inline-flex items-center rounded bg-emerald-tint px-2 py-0.5 text-[11px] font-medium text-emerald">Live</span>;
    }
    if (checkedAt) {
      return <span className="rounded bg-surface-subtle px-2 py-0.5 text-[11px] text-ink-secondary">Last checked {formatCheckedAtTime(checkedAt)}</span>;
    }
    return <span className="rounded bg-surface-subtle px-2 py-0.5 text-[11px] text-ink-tertiary">Unverified listing</span>;
  }
  return <span className="rounded bg-surface-subtle px-2 py-0.5 text-[11px] text-ink-tertiary">Sample</span>;
}

function StudioJobCardHeader({ entry, liveFetchedAt, isSelected, onSelect }: { entry: RankedJobEntry; liveFetchedAt: string | null; isSelected: boolean; onSelect: () => void }): ReactElement {
  const { job, score, isLimitedEvidence } = entry;
  return (
    <button type="button" onClick={onSelect} aria-pressed={isSelected} className="w-full text-start">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0"><p className="text-sm font-semibold text-ink">{job.title}</p><p className="text-xs text-ink-secondary">{job.company} · {job.location}</p></div>
        <MatchScoreBadge score={score} />
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5">
        <span className="rounded bg-surface-subtle px-2 py-0.5 text-[11px] font-medium text-ink-secondary">{job.atsProvider}</span>
        <SourceBadge job={job} liveFetchedAt={liveFetchedAt} />
        {isLimitedEvidence ? <span className="rounded bg-amber-tint px-2 py-0.5 text-[11px] font-medium text-amber">Limited evidence</span> : null}
      </div>
    </button>
  );
}

function StudioJobCard(props: {
  entry: RankedJobEntry; baseCv: BaseCvProfile; isSelected: boolean; extensionConnected: boolean;
  liveFetchedAt: string | null; onSelect: () => void; onQuickFill: () => void; onMarkSubmitted: () => void;
}): ReactElement {
  const shell = props.isSelected ? 'border-cobalt bg-cobalt-tint/35' : 'border-border bg-surface hover:border-border-strong';
  const actionLabel = isQuickFillEnabled() && props.extensionConnected ? 'Quick-Fill & Open Form' : 'Open Official Form + Copy Vault';
  return (
    <article className={`rounded-lg border p-3 transition-colors ${shell}`}>
      <StudioJobCardHeader entry={props.entry} liveFetchedAt={props.liveFetchedAt} isSelected={props.isSelected} onSelect={props.onSelect} />
      <SkillBridgeBar baseCv={props.baseCv} job={props.entry.job} />
      <div className="mt-2.5 flex flex-wrap gap-2">
        <button type="button" onClick={props.onQuickFill} className="rounded-md border border-cobalt-border bg-cobalt-tint px-2.5 py-1 text-[11px] font-semibold text-cobalt transition-colors hover:bg-cobalt/10">{actionLabel}</button>
        <button type="button" onClick={props.onMarkSubmitted} className="rounded-md border border-border bg-surface-subtle px-2.5 py-1 text-[11px] font-medium text-ink hover:border-border-strong">Mark Submitted</button>
      </div>
    </article>
  );
}

interface FeedActionCtx {
  baseCv: BaseCvProfile;
  selectedJobId: string | null;
  extensionConnected: boolean;
  liveFetchedAt: string | null;
  onSelectJob: (jobId: string) => void;
  onOpenForm: (job: PortalJob) => void;
  markSubmitted: (jobId: string) => void;
}

function renderGroupedJobList(items: readonly RankedJobEntry[], ctx: FeedActionCtx): ReactElement {
  const grouped = groupRankedJobs(items);
  return (
    <div className="space-y-3">
      {GROUP_ORDER.map((groupKey) => {
        const list = grouped[groupKey];
        if (list.length === 0) return null;
        return (
          <div key={groupKey} className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-[11px] font-semibold uppercase tracking-wide text-ink-secondary">
                {FIT_GROUP_LABELS[groupKey]}
              </h3>
              <span className="tabular-telemetry text-[11px] text-ink-tertiary">{list.length}</span>
            </div>
            {list.map((entry) => (
              <StudioJobCard
                key={entry.job.id}
                entry={entry}
                baseCv={ctx.baseCv}
                isSelected={ctx.selectedJobId === entry.job.id}
                extensionConnected={ctx.extensionConnected}
                liveFetchedAt={ctx.liveFetchedAt}
                onSelect={() => ctx.onSelectJob(entry.job.id)}
                onQuickFill={() => ctx.onOpenForm(entry.job)}
                onMarkSubmitted={() => ctx.markSubmitted(entry.job.id)}
              />
            ))}
          </div>
        );
      })}
    </div>
  );
}

function useRankedStudioJobs(
  baseCv: BaseCvProfile,
  jobs: readonly PortalJob[],
  activeLoop: ProfileLoop,
  query: string,
  locations: string[],
  pill: FeedPill,
): RankedJobEntry[] {
  return useMemo((): RankedJobEntry[] => {
    const ranked = rankAndGroupJobs({ baseCv, loops: [activeLoop], jobs, explicitLoopId: activeLoop.id });
    return ranked.filter(
      (entry) => matchesQuery(entry.job, query) && jobMatchesLocations(entry.job, locations) && matchesPill(entry, pill),
    );
  }, [baseCv, jobs, activeLoop, query, locations, pill]);
}

function StudioJobFeedList(props: {
  entries: RankedJobEntry[];
  isGuestPeek: boolean;
  ctx: FeedActionCtx;
}): ReactElement {
  if (props.entries.length === 0) {
    return (
      <p className="rounded-lg border border-border bg-surface-subtle p-6 text-center text-xs text-ink-secondary">
        No roles match these filters for this profile.
      </p>
    );
  }
  const peekJobs = props.entries.slice(0, PEEK_FREE);
  const gatedJobs = props.entries.slice(PEEK_FREE);
  return (
    <>
      {renderGroupedJobList(peekJobs, props.ctx)}
      {gatedJobs.length > 0 ? (
        <GuestPeekGate isGuestPeek={props.isGuestPeek}>
          {renderGroupedJobList(gatedJobs, props.ctx)}
        </GuestPeekGate>
      ) : null}
    </>
  );
}

export function SuitabilityFeedPane({ activeLoop, selectedJobId, onSelectJob, isGuestPeek }: SuitabilityFeedPaneProps): ReactElement {
  const { state, liveJobs, stagePacketForExtension, prepareApplication, confirmExternalSubmission } = useAutopilot();
  const extensionConnected = useExtensionConnected();
  const [query, setQuery] = useState('');
  const [pill, setPill] = useState<FeedPill>('all');
  const [locations, setLocations] = useState<string[]>([]);
  const [confirmApp, setConfirmApp] = useState<AppliedApplication | null>(null);
  const entries = useRankedStudioJobs(state.baseCv, state.jobs, activeLoop, query, locations, pill);
  const onOpenForm = (job: PortalJob): void => {
    onSelectJob(job.id);
    prepareApplication(job.id, 'browser_companion');
    if (isQuickFillEnabled()) stagePacketForExtension(job.id);
    if (!extensionConnected) copyVaultSummary(state.answerVault ?? DEFAULT_ANSWER_VAULT);
    if (job.sourceUrl && /^https?:\/\//i.test(job.sourceUrl)) window.open(job.sourceUrl, '_blank', 'noopener,noreferrer');
    else window.dispatchEvent(new CustomEvent(OPEN_GUIDED_APPLY_EVENT, { detail: { jobId: job.id, job } }));
  };
  const ctx: FeedActionCtx = {
    baseCv: state.baseCv, selectedJobId, extensionConnected, liveFetchedAt: liveJobs.fetchedAt, onSelectJob, onOpenForm,
    markSubmitted: (id: string) => { const app = prepareApplication(id, 'browser_companion'); if (app) setConfirmApp(app); },
  };
  const onConfirm = (): void => { if (confirmApp) confirmExternalSubmission(confirmApp.id, { confirmed: true }); setConfirmApp(null); };
  return (
    <section aria-labelledby="studio-jobs-heading" className="flex flex-col gap-2.5 p-3">
      <header>
        <h2 id="studio-jobs-heading" className="text-xs font-semibold text-ink-secondary">Ranked for {activeLoop.name}</h2>
        <p className="mt-0.5 text-[11px] text-ink-tertiary">Scores refresh when you switch profiles or confirm new skills.</p>
      </header>
      <QuickUrlTailor loopId={activeLoop.id} onSelectJob={onSelectJob} />
      <FeedFiltersBar query={query} pill={pill} locations={locations} onQuery={setQuery} onPill={setPill} onLocations={setLocations} />
      <StudioJobFeedList entries={entries} isGuestPeek={isGuestPeek} ctx={ctx} />
      <ConfirmSubmissionDialog open={Boolean(confirmApp)} company={confirmApp?.company ?? ''} roleTitle={confirmApp?.roleTitle ?? ''} onCancel={() => setConfirmApp(null)} onConfirm={onConfirm} />
    </section>
  );
}
