'use client';

import { rankAndGroupJobs } from '@ja/core/scoring';
import type { BaseCvProfile, PortalJob, ProfileLoop } from '@ja/core/types';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState, type ReactElement } from 'react';
import { AtsXrayModal } from '../cv-studio/ats-xray-modal';
import { LiveCvStudioPane, type AtsXrayContext } from '../cv-studio/live-cv-studio-pane';
import { useAutopilot } from '../../lib/autopilot/autopilot-provider';
import { isWorkspaceConfigured } from '../../lib/autopilot/seed-state';
import { useOptionalEntitlement } from '../../lib/billing/entitlement-provider';
import { WorkspaceOnboardingPrompt } from '../shell/workspace-onboarding-prompt';
import { ProfilesTrackPane } from './profiles-track-pane';
import { SuitabilityFeedPane } from './suitability-feed-pane';

type MobilePane = 'jobs' | 'cv';

function useGuestPeek(): boolean {
  const search = useSearchParams();
  return process.env.NEXT_PUBLIC_GUEST_PEEK_GATE === 'true' || search.get('peek') === '1';
}

function MobilePaneSwitcher({ active, onChange }: { active: MobilePane; onChange: (pane: MobilePane) => void }): ReactElement {
  const item = (id: MobilePane, label: string): ReactElement => (
    <button
      key={id}
      type="button"
      role="tab"
      aria-selected={active === id}
      onClick={() => onChange(id)}
      className={`flex-1 rounded-md px-2 py-1.5 text-xs font-semibold transition-colors ${
        active === id ? 'bg-cobalt-btn text-ink-on-cobalt hover:bg-cobalt-hover' : 'text-ink-secondary hover:text-ink'
      }`}
    >
      {label}
    </button>
  );
  return (
    <div className="mb-2 inline-flex w-full rounded-lg border border-border bg-surface p-0.5 lg:hidden" role="tablist" aria-label="Studio panes">
      {item('jobs', 'Jobs & Profiles')}
      {item('cv', 'CV Studio')}
    </div>
  );
}

function leftRailClass(active: MobilePane): string {
  const shell = 'min-h-0 min-w-0 overflow-x-hidden overflow-y-auto rounded-xl border border-border bg-surface';
  return active === 'jobs' ? `${shell} flex flex-col` : `${shell} hidden flex-col lg:flex`;
}

function rightCanvasClass(active: MobilePane): string {
  const shell = 'min-h-0 min-w-0 overflow-hidden rounded-xl border border-border bg-surface';
  return active === 'cv' ? `${shell} flex flex-col` : `${shell} hidden flex-col lg:flex`;
}

function syncSelectedJobGlobal(jobId: string | null): void {
  if (typeof window === 'undefined') return;
  const win = window as Window & { __jaSelectedJob?: string };
  if (jobId) win.__jaSelectedJob = jobId;
  else delete win.__jaSelectedJob;
}

function useStudioPaneState(baseCv: BaseCvProfile, loops: readonly ProfileLoop[], jobs: readonly PortalJob[]) {
  const defaultLoop = useMemo(() => loops.find((loop) => loop.isActive) ?? loops[0], [loops]);
  const [selectedLoop, setSelectedLoop] = useState<ProfileLoop | null>(null);
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [mobilePane, setMobilePane] = useState<MobilePane>('jobs');
  const activeLoop = useMemo(() => (!selectedLoop ? defaultLoop : loops.find((l) => l.id === selectedLoop.id) ?? selectedLoop), [defaultLoop, loops, selectedLoop]);
  const topRankedJob = useMemo((): PortalJob | null => {
    if (!activeLoop || jobs.length === 0) return null;
    return rankAndGroupJobs({ baseCv, loops: [activeLoop], jobs, explicitLoopId: activeLoop.id })[0]?.job ?? null;
  }, [activeLoop, baseCv, jobs]);
  const selectedJob = useMemo((): PortalJob | null => (selectedJobId ? jobs.find((job) => job.id === selectedJobId) ?? topRankedJob : topRankedJob), [selectedJobId, jobs, topRankedJob]);
  const effectiveJobId = selectedJob?.id ?? null;
  useEffect(() => {
    syncSelectedJobGlobal(effectiveJobId);
  }, [effectiveJobId]);
  const onSelectLoop = useCallback((loop: ProfileLoop): void => {
    setSelectedLoop(loop);
    setSelectedJobId(null);
    setMobilePane('jobs');
  }, []);
  const onSelectJob = useCallback((jobId: string): void => {
    syncSelectedJobGlobal(jobId);
    setSelectedJobId(jobId);
    setMobilePane('cv');
  }, []);
  return { mobilePane, setMobilePane, activeLoop, selectedJob, selectedJobId: effectiveJobId, onSelectLoop, onSelectJob };
}

function resolveLiveKeywords(
  xrayCtx: AtsXrayContext,
  baseSkills: readonly string[],
): { matchedKeywords: string[]; missingKeywords: string[] } {
  const owned = new Set(baseSkills.map((s) => s.trim().toLowerCase()));
  const matchedSet = new Set(xrayCtx.matchedKeywords);
  const matchedKeywords = [
    ...xrayCtx.matchedKeywords,
    ...xrayCtx.missingKeywords.filter((k) => !matchedSet.has(k) && owned.has(k.trim().toLowerCase())),
  ];
  const missingKeywords = xrayCtx.missingKeywords.filter((k) => !owned.has(k.trim().toLowerCase()));
  return { matchedKeywords, missingKeywords };
}

function StudioTwoPaneGrid(props: {
  mobilePane: MobilePane;
  activeLoop: ProfileLoop;
  selectedJob: PortalJob | null;
  selectedJobId: string | null;
  isGuestPeek: boolean;
  onSelectLoop: (loop: ProfileLoop) => void;
  onSelectJob: (jobId: string) => void;
  onOpenAtsXray: (ctx: AtsXrayContext) => void;
}): ReactElement {
  return (
    <div className="grid min-h-0 w-full min-w-0 flex-1 gap-3 lg:grid-cols-[minmax(320px,38%)_minmax(0,62%)]">
      <div className={leftRailClass(props.mobilePane)}>
        <ProfilesTrackPane selectedLoopId={props.activeLoop.id} onSelectLoop={props.onSelectLoop} />
        <SuitabilityFeedPane activeLoop={props.activeLoop} selectedJobId={props.selectedJobId} onSelectJob={props.onSelectJob} isGuestPeek={props.isGuestPeek} />
      </div>
      <div className={rightCanvasClass(props.mobilePane)}>
        <LiveCvStudioPane activeLoop={props.activeLoop} selectedJob={props.selectedJob} isGuestPeek={props.isGuestPeek} onOpenAtsXray={props.onOpenAtsXray} />
      </div>
    </div>
  );
}

function StudioXrayLayer({
  xrayCtx,
  skills,
  onClose,
  onConfirmSkill,
}: {
  xrayCtx: AtsXrayContext | null;
  skills: readonly string[];
  onClose: () => void;
  onConfirmSkill: (skill: string) => void;
}): ReactElement | null {
  const coverage = useMemo(
    () => (xrayCtx ? resolveLiveKeywords(xrayCtx, skills) : null),
    [xrayCtx, skills],
  );
  if (!xrayCtx || !coverage) return null;
  return (
    <AtsXrayModal
      open
      onClose={onClose}
      score={xrayCtx.atsReport.score}
      estimatedPages={xrayCtx.atsReport.estimatedPages}
      maxPages={xrayCtx.atsReport.maxPages}
      archetypeLabel={xrayCtx.archetypeLabel}
      checks={xrayCtx.atsReport.checks}
      matchedKeywords={coverage.matchedKeywords}
      missingKeywords={coverage.missingKeywords}
      onConfirmSkill={onConfirmSkill}
    />
  );
}

function GuestPreviewNotice(): ReactElement {
  return (
    <div role="note" className="mb-2 flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-border bg-amber-tint/50 px-3 py-1.5 text-xs text-ink">
      <span>
        <strong className="font-semibold text-amber">Closed Beta (preview, no charge):</strong>{' '}
        Running as guest in local browser storage with 3 free exports active.
      </span>
      <span className="flex items-center gap-3 font-medium">
        <Link href="/login" className="text-cobalt hover:underline">Sign in</Link>
        <Link href="/pricing" className="text-cobalt hover:underline">Pricing</Link>
      </span>
    </div>
  );
}

export function ThreePaneStudio(): ReactElement {
  const { state, isHydrated, confirmSkillIntoBaseCv } = useAutopilot();
  const entitlement = useOptionalEntitlement();
  const isGuestPeek = useGuestPeek();
  const studio = useStudioPaneState(state.baseCv, state.loops, state.jobs);
  const [xrayCtx, setXrayCtx] = useState<AtsXrayContext | null>(null);
  if ((isHydrated && !isWorkspaceConfigured(state)) || !studio.activeLoop) {
    return <WorkspaceOnboardingPrompt surfaceTitle="Studio" />;
  }
  return (
    <div className="flex min-h-[32rem] w-full min-w-0 flex-col lg:h-[calc(100dvh-6.5rem)]">
      <header className="mb-2 flex shrink-0 flex-wrap items-baseline justify-between gap-2">
        <h1 className="text-lg font-semibold text-ink">Studio</h1>
        <p className="text-xs text-ink-secondary">
          Switch profiles, rank roles, and tailor verified CV sheets on-device.
        </p>
      </header>
      {!entitlement?.isAuthenticated ? <GuestPreviewNotice /> : null}
      <MobilePaneSwitcher active={studio.mobilePane} onChange={studio.setMobilePane} />
      <StudioTwoPaneGrid
        mobilePane={studio.mobilePane}
        activeLoop={studio.activeLoop}
        selectedJob={studio.selectedJob}
        selectedJobId={studio.selectedJobId}
        isGuestPeek={isGuestPeek}
        onSelectLoop={studio.onSelectLoop}
        onSelectJob={studio.onSelectJob}
        onOpenAtsXray={setXrayCtx}
      />
      <StudioXrayLayer xrayCtx={xrayCtx} skills={state.baseCv.skills} onClose={() => setXrayCtx(null)} onConfirmSkill={confirmSkillIntoBaseCv} />
    </div>
  );
}
