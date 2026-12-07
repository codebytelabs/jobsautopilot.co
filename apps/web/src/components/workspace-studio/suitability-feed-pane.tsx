'use client';

import { scoreJobAgainstLoop } from '@ja/core/scoring';
import type { BaseCvProfile, PortalJob, ProfileLoop } from '@ja/core/types';
import { getMatchTone } from '@ja/ui';
import { useMemo, useState, type ReactElement } from 'react';
import { useAutopilot } from '../../lib/autopilot/autopilot-provider';
import { isLiveJob } from '../../lib/autopilot/live-jobs';
import { FeedFiltersBar, type FeedPill } from './feed-filters-bar';
import { GuestPeekGate } from './guest-peek-gate';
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
    <span className="inline-flex items-center gap-1 rounded bg-emerald-tint px-2 py-0.5 text-[11px] font-medium text-emerald">
      <span className="size-1.5 rounded-full bg-emerald" aria-hidden="true" />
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

function StudioJobCard(props: {
  entry: ScoredJob;
  baseCv: BaseCvProfile;
  isSelected: boolean;
  onSelect: () => void;
  onQuickFill: () => void;
  onMarkSubmitted: () => void;
}): ReactElement {
  const { job, score } = props.entry;
  const shell = props.isSelected ? 'border-cobalt bg-cobalt-tint/35' : 'border-border bg-surface hover:border-border-strong';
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
          {isLiveJob(job) ? <LivePill /> : <span className="rounded bg-surface-subtle px-2 py-0.5 text-[11px] text-ink-tertiary">Sample</span>}
        </div>
      </button>
      <SkillBridgeBar baseCv={props.baseCv} job={job} />
      <div className="mt-2.5 flex flex-wrap gap-2">
        <button type="button" onClick={props.onQuickFill} className="rounded-md border border-cobalt-border bg-cobalt-tint px-2.5 py-1 text-[11px] font-semibold text-cobalt transition-colors hover:bg-cobalt/10">
          Quick-Fill &amp; Open Form
        </button>
        <button type="button" onClick={props.onMarkSubmitted} className="rounded-md border border-border bg-surface-subtle px-2.5 py-1 text-[11px] font-medium text-ink hover:border-border-strong">
          Mark Submitted
        </button>
      </div>
    </article>
  );
}

function renderJobList(
  items: ScoredJob[],
  baseCv: BaseCvProfile,
  selectedJobId: string | null,
  onSelectJob: (jobId: string) => void,
  stagePacket: (jobId: string) => void,
  markSubmitted: (jobId: string) => void,
): ReactElement {
  return (
    <div className="space-y-2">
      {items.map((entry) => (
        <StudioJobCard
          key={entry.job.id}
          entry={entry}
          baseCv={baseCv}
          isSelected={selectedJobId === entry.job.id}
          onSelect={() => onSelectJob(entry.job.id)}
          onQuickFill={() => {
            stagePacket(entry.job.id);
            window.open(entry.job.sourceUrl, '_blank', 'noopener,noreferrer');
          }}
          onMarkSubmitted={() => markSubmitted(entry.job.id)}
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
  baseCv: BaseCvProfile;
  selectedJobId: string | null;
  onSelectJob: (jobId: string) => void;
  isGuestPeek: boolean;
  stagePacket: (jobId: string) => void;
  markSubmitted: (jobId: string) => void;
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
  const listProps = {
    baseCv: props.baseCv,
    selectedJobId: props.selectedJobId,
    onSelectJob: props.onSelectJob,
    stagePacket: props.stagePacket,
    markSubmitted: props.markSubmitted,
  };
  return (
    <>
      {renderJobList(peekJobs, listProps.baseCv, listProps.selectedJobId, listProps.onSelectJob, listProps.stagePacket, listProps.markSubmitted)}
      {gatedJobs.length > 0 ? (
        <GuestPeekGate isGuestPeek={props.isGuestPeek}>
          {renderJobList(gatedJobs, listProps.baseCv, listProps.selectedJobId, listProps.onSelectJob, listProps.stagePacket, listProps.markSubmitted)}
        </GuestPeekGate>
      ) : null}
    </>
  );
}

export function SuitabilityFeedPane({ activeLoop, selectedJobId, onSelectJob, isGuestPeek }: SuitabilityFeedPaneProps): ReactElement {
  const { state, stagePacketForExtension, applyOrApproveJob } = useAutopilot();
  const [query, setQuery] = useState('');
  const [pill, setPill] = useState<FeedPill>('all');
  const [locations, setLocations] = useState<string[]>([]);
  const scoredJobs = useScoredStudioJobs(state.baseCv, state.jobs, activeLoop, query, locations, pill);
  const markSubmitted = (id: string): void => applyOrApproveJob(id, 'browser_companion');

  return (
    <section aria-labelledby="studio-jobs-heading" className="flex h-full flex-col gap-3 p-3">
      <header>
        <h2 id="studio-jobs-heading" className="text-xs font-semibold uppercase tracking-wide text-ink-secondary">Ranked for {activeLoop.name}</h2>
        <p className="mt-0.5 text-[11px] text-ink-tertiary">Scores refresh when you switch profiles or confirm new skills.</p>
      </header>
      <FeedFiltersBar query={query} pill={pill} locations={locations} onQuery={setQuery} onPill={setPill} onLocations={setLocations} />
      <StudioJobFeedList
        scoredJobs={scoredJobs}
        baseCv={state.baseCv}
        selectedJobId={selectedJobId}
        onSelectJob={onSelectJob}
        isGuestPeek={isGuestPeek}
        stagePacket={stagePacketForExtension}
        markSubmitted={markSubmitted}
      />
    </section>
  );
}