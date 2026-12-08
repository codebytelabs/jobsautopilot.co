'use client';

import type { PortalJob, ProfileLoop } from '@ja/core/types';
import { useSearchParams } from 'next/navigation';
import { useCallback, useMemo, useState, type ReactElement } from 'react';
import { AtsXrayModal } from '../cv-studio/ats-xray-modal';
import { LiveCvStudioPane, type AtsXrayContext } from '../cv-studio/live-cv-studio-pane';
import { useAutopilot } from '../../lib/autopilot/autopilot-provider';
import { ProfilesTrackPane } from './profiles-track-pane';
import { SampleProfileBanner } from './sample-profile-banner';
import { SuitabilityFeedPane } from './suitability-feed-pane';

type MobilePane = 'profiles' | 'jobs' | 'cv';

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
      className={`flex-1 rounded-md px-2 py-2 text-xs font-semibold transition-colors ${
        active === id ? 'bg-cobalt-btn text-ink-on-cobalt hover:bg-cobalt-hover' : 'text-ink-secondary hover:text-ink'
      }`}
    >
      {label}
    </button>
  );
  return (
    <div className="mb-3 inline-flex w-full rounded-lg border border-border bg-surface p-0.5 lg:hidden" role="tablist" aria-label="Studio panes">
      {item('profiles', 'Profiles')}
      {item('jobs', 'Jobs')}
      {item('cv', 'CV Studio')}
    </div>
  );
}

function paneClass(active: MobilePane, pane: MobilePane): string {
  const shell = 'min-h-0 min-w-0 overflow-x-hidden overflow-y-auto rounded-xl border border-border bg-surface';
  return active === pane ? `${shell} flex flex-col` : `${shell} hidden flex-col lg:flex`;
}

function useStudioPaneState(loops: readonly ProfileLoop[], jobs: readonly PortalJob[]) {
  const defaultLoop = useMemo(() => loops.find((loop) => loop.isActive) ?? loops[0], [loops]);
  const [selectedLoop, setSelectedLoop] = useState<ProfileLoop | null>(null);
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [mobilePane, setMobilePane] = useState<MobilePane>('jobs');
  const activeLoop = useMemo(() => selectedLoop ?? defaultLoop, [defaultLoop, selectedLoop]);
  const selectedJob = useMemo((): PortalJob | null => {
    if (!selectedJobId) return null;
    return jobs.find((job) => job.id === selectedJobId) ?? null;
  }, [selectedJobId, jobs]);
  const onSelectLoop = useCallback((loop: ProfileLoop): void => {
    setSelectedLoop(loop);
    setSelectedJobId(null);
    setMobilePane('jobs');
  }, []);
  const onSelectJob = useCallback((jobId: string): void => {
    setSelectedJobId(jobId);
    setMobilePane('cv');
  }, []);
  return { mobilePane, setMobilePane, activeLoop, selectedJob, selectedJobId, onSelectLoop, onSelectJob };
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

function StudioThreePaneGrid(props: {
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
    <div className="grid min-h-0 w-full min-w-0 flex-1 gap-3 lg:grid-cols-[196px_minmax(0,1fr)_minmax(0,1.25fr)] xl:grid-cols-[204px_minmax(0,1fr)_minmax(0,1.25fr)] 2xl:grid-cols-[236px_minmax(320px,1fr)_440px]">
      <div className={paneClass(props.mobilePane, 'profiles')}><ProfilesTrackPane selectedLoopId={props.activeLoop.id} onSelectLoop={props.onSelectLoop} /></div>
      <div className={paneClass(props.mobilePane, 'jobs')}>
        <SuitabilityFeedPane activeLoop={props.activeLoop} selectedJobId={props.selectedJobId} onSelectJob={props.onSelectJob} isGuestPeek={props.isGuestPeek} />
      </div>
      <div className={paneClass(props.mobilePane, 'cv')}>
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

export function ThreePaneStudio(): ReactElement {
  const { state, confirmSkillIntoBaseCv } = useAutopilot();
  const isGuestPeek = useGuestPeek();
  const studio = useStudioPaneState(state.loops, state.jobs);
  const [xrayCtx, setXrayCtx] = useState<AtsXrayContext | null>(null);
  if (!studio.activeLoop) {
    return <p className="text-sm text-ink-secondary">Add a profile loop in My Profiles &amp; CVs to open the studio.</p>;
  }
  return (
    <div className="flex min-h-[32rem] w-full min-w-0 flex-col lg:h-[calc(100dvh-7.5rem)]">
      <header className="mb-3 shrink-0">
        <h1 className="text-lg font-semibold text-ink">3-Pane Studio</h1>
        <p className="text-xs text-ink-secondary">
          Switch profiles, rank roles, and preview verified CV packets — instant on-device transitions.
        </p>
      </header>
      <SampleProfileBanner />
      <MobilePaneSwitcher active={studio.mobilePane} onChange={studio.setMobilePane} />
      <StudioThreePaneGrid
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
