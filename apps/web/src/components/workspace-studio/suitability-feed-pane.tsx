'use client';

import { scoreJobAgainstLoop } from '@ja/core/scoring';
import { DEFAULT_ANSWER_VAULT, type AnswerVault, type BaseCvProfile, type PortalJob, type ProfileLoop } from '@ja/core/types';
import { getMatchTone } from '@ja/ui';
import { useEffect, useMemo, useState, type ReactElement } from 'react';
import { useAutopilot } from '../../lib/autopilot/autopilot-provider';
import { isLiveJob } from '../../lib/autopilot/live-jobs';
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

interface ScoredJob {
  job: PortalJob;
  score: number;
}

const PEEK_FREE = 3;
const HIGH_FIT = 85;

function jobMatchesLocations(job: PortalJob, selected: readonly string[]): boolean {
  if (selected.length === 0) return true;
  const codes = selected.map((item) => item.toUpperCase());
  if (codes.includes(job.countryCode.toUpperCase())) return true;
  if (codes.includes('WORLDWIDE_REMOTE') && job.workMode === 'remote') return true;
  return selected.some((loc) => job.location.toLowerCase().includes(loc.toLowerCase()));
}

function matchesPill(job: PortalJob, score: number, pill: FeedPill): boolean {
  if (pill === 'live') return isLiveJob(job);
  if (pill === 'visa') return job.visaFriendly;
  if (pill === 'high_fit') return score >= HIGH_FIT;
  return true;
}

function matchesQuery(job: PortalJob, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const haystack = `${job.title} ${job.company} ${job.location} ${job.requiredSkills.join(' ')}`.toLowerCase();
  return haystack.includes(q);
}

function LivePill(): ReactElement {
  return (
    <span className="inline-flex items-center rounded bg-emerald-tint px-2 py-0.5 text-[11px] font-medium text-emerald">
      Live
    </span>
  );
}

function MatchScoreBadge({ score }: { score: number }): ReactElement {
  const { className, label } = getMatchTone(score);
  return (
    <span
      className={`tabular-telemetry shrink-0 rounded-full border px-2 py-0.5 text-xs font-semibold ${className}`}
      title={label}
    >
      <bdi dir="ltr">{score}%</bdi>
    </span>
  );
}

function useExtensionConnected(): boolean {
  const [connected, setConnected] = useState(false);
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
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

function SourceBadge({ job }: { job: PortalJob }): ReactElement {
  if (isLiveJob(job)) return <LivePill />;
  if (job.id.startsWith('job-custom-')) {
    return <span className="rounded bg-cobalt-tint px-2 py-0.5 text-[11px] font-medium text-cobalt">Imported</span>;
  }
  return <span className="rounded bg-surface-subtle px-2 py-0.5 text-[11px] text-ink-tertiary">Sample</span>;
}

function StudioJobCard(props: {
  entry: ScoredJob;
  baseCv: BaseCvProfile;
  isSelected: boolean;
  extensionConnected: boolean;
  onSelect: () => void;
  onQuickFill: () => void;
  onMarkSubmitted: () => void;
}): ReactElement {
  const { job, score } = props.entry;
  const shell = props.isSelected ? 'border-cobalt bg-cobalt-tint/35' : 'border-border bg-surface hover:border-border-strong';
  const actionLabel = props.extensionConnected ? 'Quick-Fill & Open Form' : 'Open Form + Copy Answers';
  return (
    <article className={`rounded-lg border p-3 transition-colors ${shell}`}>
      <button type="button" onClick={props.onSelect} aria-pressed={props.isSelected} className="w-full text-start">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-ink">{job.title}</p>
            <p className="text-xs text-ink-secondary">{job.company} · {job.location}</p>
          </div>
          <MatchScoreBadge score={score} />
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          <span className="rounded bg-surface-subtle px-2 py-0.5 text-[11px] font-medium text-ink-secondary">{job.atsProvider}</span>
          <SourceBadge job={job} />
        </div>
      </button>
      <SkillBridgeBar baseCv={props.baseCv} job={job} />
      <div className="mt-2.5 flex flex-wrap gap-2">
        <button type="button" onClick={props.onQuickFill} className="rounded-md border border-cobalt-border bg-cobalt-tint px-2.5 py-1 text-[11px] font-semibold text-cobalt transition-colors hover:bg-cobalt/10">
          {actionLabel}
        </button>
        <button type="button" onClick={props.onMarkSubmitted} className="rounded-md border border-border bg-surface-subtle px-2.5 py-1 text-[11px] font-medium text-ink hover:border-border-strong">
          Mark Submitted
        </button>
      </div>
    </article>
  );
}

interface FeedActionCtx {
  baseCv: BaseCvProfile;
  selectedJobId: string | null;
  extensionConnected: boolean;
  onSelectJob: (jobId: string) => void;
  onOpenForm: (job: PortalJob) => void;
  markSubmitted: (jobId: string) => void;
}

function renderJobList(items: ScoredJob[], ctx: FeedActionCtx): ReactElement {
  return (
    <div className="space-y-2">
      {items.map((entry) => (
        <StudioJobCard
          key={entry.job.id}
          entry={entry}
          baseCv={ctx.baseCv}
          isSelected={ctx.selectedJobId === entry.job.id}
          extensionConnected={ctx.extensionConnected}
          onSelect={() => ctx.onSelectJob(entry.job.id)}
          onQuickFill={() => ctx.onOpenForm(entry.job)}
          onMarkSubmitted={() => ctx.markSubmitted(entry.job.id)}
        />
      ))}
    </div>
  );
}

function useScoredStudioJobs(
  baseCv: BaseCvProfile,
  jobs: readonly PortalJob[],
  activeLoop: ProfileLoop,
  query: string,
  locations: string[],
  pill: FeedPill,
): ScoredJob[] {
  return useMemo((): ScoredJob[] => {
    const rows: ScoredJob[] = [];
    for (const job of jobs) {
      const { score } = scoreJobAgainstLoop(baseCv, activeLoop, job);
      if (!matchesQuery(job, query)) continue;
      if (!jobMatchesLocations(job, locations)) continue;
      if (!matchesPill(job, score, pill)) continue;
      rows.push({ job, score });
    }
    rows.sort((a, b) => b.score - a.score);
    return rows;
  }, [baseCv, jobs, activeLoop, query, locations, pill]);
}

function StudioJobFeedList(props: {
  scoredJobs: ScoredJob[];
  isGuestPeek: boolean;
  ctx: FeedActionCtx;
}): ReactElement {
  if (props.scoredJobs.length === 0) {
    return (
      <p className="rounded-lg border border-border bg-surface-subtle p-6 text-center text-xs text-ink-secondary">
        No roles match these filters for this profile.
      </p>
    );
  }
  const peekJobs = props.scoredJobs.slice(0, PEEK_FREE);
  const gatedJobs = props.scoredJobs.slice(PEEK_FREE);
  return (
    <>
      {renderJobList(peekJobs, props.ctx)}
      {gatedJobs.length > 0 ? (
        <GuestPeekGate isGuestPeek={props.isGuestPeek}>
          {renderJobList(gatedJobs, props.ctx)}
        </GuestPeekGate>
      ) : null}
    </>
  );
}

export function SuitabilityFeedPane({ activeLoop, selectedJobId, onSelectJob, isGuestPeek }: SuitabilityFeedPaneProps): ReactElement {
  const { state, stagePacketForExtension, applyOrApproveJob } = useAutopilot();
  const extensionConnected = useExtensionConnected();
  const [query, setQuery] = useState('');
  const [pill, setPill] = useState<FeedPill>('all');
  const [locations, setLocations] = useState<string[]>([]);
  const scoredJobs = useScoredStudioJobs(state.baseCv, state.jobs, activeLoop, query, locations, pill);
  const onOpenForm = (job: PortalJob): void => {
    onSelectJob(job.id);
    stagePacketForExtension(job.id);
    if (!extensionConnected) copyVaultSummary(state.answerVault ?? DEFAULT_ANSWER_VAULT);
    if (job.sourceUrl && /^https?:\/\//i.test(job.sourceUrl)) {
      window.open(job.sourceUrl, '_blank', 'noopener,noreferrer');
    } else {
      window.dispatchEvent(new CustomEvent(OPEN_GUIDED_APPLY_EVENT, { detail: { jobId: job.id, job } }));
    }
  };
  const ctx: FeedActionCtx = {
    baseCv: state.baseCv,
    selectedJobId,
    extensionConnected,
    onSelectJob,
    onOpenForm,
    markSubmitted: (id: string) => applyOrApproveJob(id, 'browser_companion'),
  };

  return (
    <section aria-labelledby="studio-jobs-heading" className="flex flex-col gap-2.5 p-3">
      <header>
        <h2 id="studio-jobs-heading" className="text-xs font-semibold text-ink-secondary">Ranked for {activeLoop.name}</h2>
        <p className="mt-0.5 text-[11px] text-ink-tertiary">Scores refresh when you switch profiles or confirm new skills.</p>
      </header>
      <QuickUrlTailor loopId={activeLoop.id} onSelectJob={onSelectJob} />
      <FeedFiltersBar query={query} pill={pill} locations={locations} onQuery={setQuery} onPill={setPill} onLocations={setLocations} />
      <StudioJobFeedList scoredJobs={scoredJobs} isGuestPeek={isGuestPeek} ctx={ctx} />
    </section>
  );
}