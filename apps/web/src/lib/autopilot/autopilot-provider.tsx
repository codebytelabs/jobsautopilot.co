'use client';

import {
  AutopilotWorkspaceStateSchema,
  type ApplicationStage,
  type AutopilotGlobalSettings,
  type AutopilotWorkspaceState,
  type BaseCvProfile,
  type PortalJob,
  type ProfileLoop,
} from '@ja/core/types';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MutableRefObject,
  type ReactElement,
  type ReactNode,
} from 'react';
import {
  applySingleJob,
  buildImportedPortalJob,
  executeAutopilotBatch,
  type CustomJobImportInput,
} from './engine-runner';
import { INITIAL_AUTOPILOT_STATE } from './seed-state';
import { isLiveJob } from './live-jobs';
import { useLiveJobsSync, type LiveJobsMeta } from './use-live-jobs';

const STORAGE_KEY = 'ja_autopilot_v2_state';

export interface OnboardingCompletionPayload {
  baseCv: BaseCvProfile;
  loops: ProfileLoop[];
  settings: Partial<AutopilotGlobalSettings>;
}

export interface AutopilotContextValue {
  state: AutopilotWorkspaceState;
  isHydrated: boolean;
  cycleBannerMessage: string | null;
  clearCycleBanner: () => void;
  liveJobs: LiveJobsMeta;
  refreshLiveJobs: () => Promise<void>;
  toggleMasterAutopilot: () => void;
  toggleLoopActive: (loopId: string) => void;
  updateLoop: (loopId: string, patch: Partial<ProfileLoop>) => void;
  createLoop: (input: Omit<ProfileLoop, 'id' | 'stats'>) => ProfileLoop;
  updateBaseCv: (patch: Partial<BaseCvProfile>) => void;
  updateSettings: (patch: Partial<AutopilotGlobalSettings>) => void;
  runAutopilotCycle: () => { autoApplied: number; heldFor1Click: number };
  applyOrApproveJob: (jobId: string, mode?: '1click_approved' | 'browser_companion') => void;
  moveApplicationStage: (applicationId: string, stage: ApplicationStage) => void;
  importCustomJob: (input: CustomJobImportInput) => PortalJob;
  completeOnboarding: (payload: OnboardingCompletionPayload) => void;
  resetDemoWorkspace: () => void;
}

const AutopilotContext = createContext<AutopilotContextValue | null>(null);
type StateUpdater = (prev: AutopilotWorkspaceState) => AutopilotWorkspaceState;

function readStoredState(): AutopilotWorkspaceState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = AutopilotWorkspaceStateSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

function writeStoredState(next: AutopilotWorkspaceState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors in restricted browser contexts.
  }
}

async function fetchRemoteState(): Promise<AutopilotWorkspaceState | null> {
  if (typeof document === 'undefined' || !/(ja[.-]session_token)=/.test(document.cookie)) {
    return null;
  }
  try {
    const res = await fetch('/api/v1/autopilot/state', { method: 'GET', cache: 'no-store' });
    if (!res.ok) return null;
    const json = (await res.json()) as { ok?: boolean; persistence?: string; data?: unknown };
    if (!json.ok || json.persistence !== 'postgres') return null;
    const parsed = AutopilotWorkspaceStateSchema.safeParse(json.data);
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

function useLoopAndProfileActions(commitState: (updater: StateUpdater) => void) {
  const toggleMasterAutopilot = useCallback(() => {
    commitState((p) => ({ ...p, settings: { ...p.settings, masterAutopilotEnabled: !p.settings.masterAutopilotEnabled } }));
  }, [commitState]);
  const toggleLoopActive = useCallback((loopId: string) => {
    commitState((p) => ({ ...p, loops: p.loops.map((l) => (l.id === loopId ? { ...l, isActive: !l.isActive } : l)) }));
  }, [commitState]);
  const updateLoop = useCallback((loopId: string, patch: Partial<ProfileLoop>) => {
    commitState((p) => ({ ...p, loops: p.loops.map((l) => (l.id === loopId ? { ...l, ...patch } : l)) }));
  }, [commitState]);
  const createLoop = useCallback((input: Omit<ProfileLoop, 'id' | 'stats'>): ProfileLoop => {
    const created: ProfileLoop = {
      ...input,
      id: `loop-${Date.now().toString(36)}`,
      stats: { matchedCount: 0, restitchedCount: 0, autoAppliedCount: 0, needsActionCount: 0, repliesCount: 0 },
    };
    commitState((p) => ({ ...p, loops: [...p.loops, created] }));
    return created;
  }, [commitState]);
  const updateBaseCv = useCallback((patch: Partial<BaseCvProfile>) => {
    commitState((p) => ({ ...p, baseCv: { ...p.baseCv, ...patch, updatedAt: new Date().toISOString() } }));
  }, [commitState]);
  const updateSettings = useCallback((patch: Partial<AutopilotGlobalSettings>) => {
    commitState((p) => ({ ...p, settings: { ...p.settings, ...patch } }));
  }, [commitState]);
  return { toggleMasterAutopilot, toggleLoopActive, updateLoop, createLoop, updateBaseCv, updateSettings };
}

function useCycleAndApplyActions(
  stateRef: MutableRefObject<AutopilotWorkspaceState>,
  commitState: (updater: StateUpdater) => void,
  setBanner: (msg: string | null) => void,
) {
  const runAutopilotCycle = useCallback((): { autoApplied: number; heldFor1Click: number } => {
    const result = executeAutopilotBatch(stateRef.current);
    commitState(() => result.nextState);
    const { autoApplied, heldFor1Click } = result.summary;
    setBanner(
      autoApplied + heldFor1Click > 0
        ? `Cycle complete: ${autoApplied} auto-applied, ${heldFor1Click} held for 1-click sign-off.`
        : 'All active loop jobs are up to date — no new queued matches.',
    );
    return result.summary;
  }, [stateRef, commitState, setBanner]);
  const applyOrApproveJob = useCallback((jobId: string, mode?: '1click_approved' | 'browser_companion') => {
    const live = stateRef.current.jobs.find((j) => j.id === jobId);
    commitState((p) => applySingleJob(p, jobId, mode));
    setBanner(
      live && isLiveJob(live)
        ? `Marked as submitted. Your tailored packet for ${live.company} is saved in Applied.`
        : 'Tailored CV & screening answers submitted cleanly.',
    );
  }, [stateRef, commitState, setBanner]);
  const moveApplicationStage = useCallback((applicationId: string, stage: ApplicationStage) => {
    commitState((p) => ({
      ...p,
      applications: p.applications.map((a) => (a.id === applicationId ? { ...a, stage } : a)),
    }));
  }, [commitState]);
  return { runAutopilotCycle, applyOrApproveJob, moveApplicationStage };
}

function useWorkspaceFlowActions(
  stateRef: MutableRefObject<AutopilotWorkspaceState>,
  commitState: (updater: StateUpdater) => void,
  setBanner: (msg: string | null) => void,
) {
  const importCustomJob = useCallback((input: CustomJobImportInput): PortalJob => {
    const job = buildImportedPortalJob(stateRef.current, input);
    commitState((p) => ({ ...p, jobs: [job, ...p.jobs] }));
    return job;
  }, [stateRef, commitState]);
  const completeOnboarding = useCallback((payload: OnboardingCompletionPayload) => {
    commitState((p) => ({
      ...p,
      baseCv: payload.baseCv,
      loops: payload.loops.length > 0 ? payload.loops : p.loops,
      settings: { ...p.settings, ...payload.settings, onboardingCompleted: true },
    }));
  }, [commitState]);
  const resetDemoWorkspace = useCallback(() => {
    commitState(() => INITIAL_AUTOPILOT_STATE);
    setBanner('Demo workspace restored to initial flagship state.');
  }, [commitState, setBanner]);
  return { importCustomJob, completeOnboarding, resetDemoWorkspace };
}

export function AutopilotProvider({ children }: { children: ReactNode }): ReactElement {
  const [state, setState] = useState<AutopilotWorkspaceState>(INITIAL_AUTOPILOT_STATE);
  const [isHydrated, setIsHydrated] = useState(false);
  const [cycleBannerMessage, setCycleBannerMessage] = useState<string | null>(null);
  const stateRef = useRef<AutopilotWorkspaceState>(INITIAL_AUTOPILOT_STATE);
  const commitState = useCallback((updater: StateUpdater) => {
    const next = updater(stateRef.current);
    stateRef.current = next;
    setState(next);
    writeStoredState(next);
  }, []);

  useEffect(() => {
    const stored = readStoredState();
    if (stored) {
      stateRef.current = stored;
      setState(stored);
    }
    setIsHydrated(true);
    void fetchRemoteState().then((remote) => {
      if (remote && !stored) {
        stateRef.current = remote;
        setState(remote);
      }
    });
  }, []);

  const clearCycleBanner = useCallback(() => setCycleBannerMessage(null), []);
  const loopKey = useMemo(
    () => `${state.loops.filter((l) => l.isActive).map((l) => l.id).join(',')}|${state.baseCv.skills.join(',')}`,
    [state.loops, state.baseCv.skills],
  );
  const { liveJobs, refreshLiveJobs } = useLiveJobsSync(stateRef, commitState, isHydrated, loopKey);
  const profileActions = useLoopAndProfileActions(commitState);
  const cycleActions = useCycleAndApplyActions(stateRef, commitState, setCycleBannerMessage);
  const flowActions = useWorkspaceFlowActions(stateRef, commitState, setCycleBannerMessage);
  const value = useMemo<AutopilotContextValue>(
    () => ({ state, isHydrated, cycleBannerMessage, clearCycleBanner, liveJobs, refreshLiveJobs, ...profileActions, ...cycleActions, ...flowActions }),
    [state, isHydrated, cycleBannerMessage, clearCycleBanner, liveJobs, refreshLiveJobs, profileActions, cycleActions, flowActions],
  );
  return <AutopilotContext.Provider value={value}>{children}</AutopilotContext.Provider>;
}

export function useAutopilot(): AutopilotContextValue {
  const ctx = useContext(AutopilotContext);
  if (!ctx) throw new Error('useAutopilot must be used inside AutopilotProvider');
  return ctx;
}
