'use client';

import { restitchCvForJob } from '@ja/core/tailoring';
import {
  AutopilotWorkspaceStateSchema,
  DEFAULT_ANSWER_VAULT,
  type AnswerVault,
  type ApplicationStage,
  type AutopilotGlobalSettings,
  type AutopilotWorkspaceState,
  type BaseCvProfile,
  type PortalJob,
  type ProfileLoop,
} from '@ja/core/types';
import {
  createContext, useCallback, useContext, useEffect, useMemo, useRef, useState,
  type MutableRefObject, type ReactElement, type ReactNode,
} from 'react';
import { applySingleJob, buildImportedPortalJob, executeAutopilotBatch, type CustomJobImportInput } from './engine-runner';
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
  updateAnswerVault: (patch: Partial<AnswerVault>) => void;
  activateSuggestedLoop: (loop: ProfileLoop) => void;
  confirmSkillIntoBaseCv: (skill: string) => void;
  stagePacketForExtension: (jobId: string) => void;
}

const AutopilotContext = createContext<AutopilotContextValue | null>(null);
type StateUpdater = (prev: AutopilotWorkspaceState) => AutopilotWorkspaceState;
type Commit = (updater: StateUpdater) => void;

function readStoredState(): AutopilotWorkspaceState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = AutopilotWorkspaceStateSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch { return null; }
}

function writeStoredState(next: AutopilotWorkspaceState): void {
  if (typeof window === 'undefined') return;
  try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); } catch { /* quota */ }
}

async function fetchRemoteState(): Promise<AutopilotWorkspaceState | null> {
  if (typeof document === 'undefined' || !/(ja[.-]session_token)=/.test(document.cookie)) return null;
  try {
    const res = await fetch('/api/v1/autopilot/state', { method: 'GET', cache: 'no-store' });
    if (!res.ok) return null;
    const json = (await res.json()) as { ok?: boolean; persistence?: string; data?: unknown };
    if (!json.ok || json.persistence !== 'postgres') return null;
    const parsed = AutopilotWorkspaceStateSchema.safeParse(json.data);
    return parsed.success ? parsed.data : null;
  } catch { return null; }
}

function useProfileActions(commit: Commit) {
  const toggleMasterAutopilot = useCallback(() => {
    commit((p) => ({ ...p, settings: { ...p.settings, masterAutopilotEnabled: !p.settings.masterAutopilotEnabled } }));
  }, [commit]);
  const toggleLoopActive = useCallback((loopId: string) => {
    commit((p) => ({ ...p, loops: p.loops.map((l) => (l.id === loopId ? { ...l, isActive: !l.isActive } : l)) }));
  }, [commit]);
  const updateLoop = useCallback((loopId: string, patch: Partial<ProfileLoop>) => {
    commit((p) => ({ ...p, loops: p.loops.map((l) => (l.id === loopId ? { ...l, ...patch } : l)) }));
  }, [commit]);
  const createLoop = useCallback((input: Omit<ProfileLoop, 'id' | 'stats'>): ProfileLoop => {
    const created: ProfileLoop = { ...input, id: `loop-${Date.now().toString(36)}`, stats: { matchedCount: 0, restitchedCount: 0, autoAppliedCount: 0, needsActionCount: 0, repliesCount: 0 } };
    commit((p) => ({ ...p, loops: [...p.loops, created] }));
    return created;
  }, [commit]);
  const updateBaseCv = useCallback((patch: Partial<BaseCvProfile>) => {
    commit((p) => ({ ...p, baseCv: { ...p.baseCv, ...patch, updatedAt: new Date().toISOString() } }));
  }, [commit]);
  const updateSettings = useCallback((patch: Partial<AutopilotGlobalSettings>) => {
    commit((p) => ({ ...p, settings: { ...p.settings, ...patch } }));
  }, [commit]);
  return { toggleMasterAutopilot, toggleLoopActive, updateLoop, createLoop, updateBaseCv, updateSettings };
}

function useCycleAndApplyActions(ref: MutableRefObject<AutopilotWorkspaceState>, commit: Commit, setBanner: (msg: string | null) => void) {
  const runAutopilotCycle = useCallback((): { autoApplied: number; heldFor1Click: number } => {
    const result = executeAutopilotBatch(ref.current);
    commit(() => result.nextState);
    const { autoApplied, heldFor1Click } = result.summary;
    setBanner(autoApplied + heldFor1Click > 0
      ? `Cycle complete: ${autoApplied} packets prepared, ${heldFor1Click} held for dream-role sign-off.`
      : 'All active loop jobs are up to date — no new queued matches.');
    return result.summary;
  }, [ref, commit, setBanner]);
  const applyOrApproveJob = useCallback((jobId: string, mode?: '1click_approved' | 'browser_companion') => {
    const live = ref.current.jobs.find((j) => j.id === jobId);
    commit((p) => applySingleJob(p, jobId, mode));
    setBanner(live && isLiveJob(live)
      ? `Marked as submitted. Your tailored packet for ${live.company} is saved in Applied.`
      : 'Tailored CV & screening answers marked submitted after your confirmation.');
  }, [ref, commit, setBanner]);
  const moveApplicationStage = useCallback((applicationId: string, stage: ApplicationStage) => {
    commit((p) => ({ ...p, applications: p.applications.map((a) => (a.id === applicationId ? { ...a, stage } : a)) }));
  }, [commit]);
  return { runAutopilotCycle, applyOrApproveJob, moveApplicationStage };
}

function useStudioMutationActions(commit: Commit) {
  const updateAnswerVault = useCallback((patch: Partial<AnswerVault>) => {
    commit((p) => ({ ...p, answerVault: { ...(p.answerVault ?? DEFAULT_ANSWER_VAULT), ...patch } }));
  }, [commit]);
  const activateSuggestedLoop = useCallback((loop: ProfileLoop) => {
    commit((p) => {
      if (p.loops.some((item) => item.id === loop.id)) {
        return { ...p, loops: p.loops.map((item) => (item.id === loop.id ? { ...item, ...loop, isActive: true } : item)) };
      }
      return { ...p, loops: [...p.loops, { ...loop, isActive: true }] };
    });
  }, [commit]);
  const confirmSkillIntoBaseCv = useCallback((skill: string) => {
    const trimmed = skill.trim();
    if (!trimmed) return;
    commit((p) => {
      const has = p.baseCv.skills.some((s) => s.toLowerCase() === trimmed.toLowerCase());
      const skills = has ? p.baseCv.skills : [...p.baseCv.skills, trimmed];
      return { ...p, baseCv: { ...p.baseCv, skills, updatedAt: new Date().toISOString() } };
    });
  }, [commit]);
  return { updateAnswerVault, activateSuggestedLoop, confirmSkillIntoBaseCv };
}

function useExtensionAndWorkspaceActions(ref: MutableRefObject<AutopilotWorkspaceState>, commit: Commit, setBanner: (msg: string | null) => void) {
  const stagePacketForExtension = useCallback((jobId: string) => {
    if (typeof window === 'undefined') return;
    const snap = ref.current;
    const job = snap.jobs.find((item) => item.id === jobId);
    const loop = job ? snap.loops.find((item) => item.id === job.matchedLoopId) ?? snap.loops[0] : undefined;
    if (!job || !loop) return;
    window.postMessage({
      source: 'jobsautopilot-web',
      type: 'JA_STAGE_APPLICATION_PACKET',
      payload: { job, packet: restitchCvForJob(snap.baseCv, loop, job), answerVault: snap.answerVault ?? DEFAULT_ANSWER_VAULT },
    }, window.location.origin);
  }, [ref]);
  const importCustomJob = useCallback((input: CustomJobImportInput): PortalJob => {
    const job = buildImportedPortalJob(ref.current, input);
    commit((p) => ({ ...p, jobs: [job, ...p.jobs] }));
    return job;
  }, [ref, commit]);
  const completeOnboarding = useCallback((payload: OnboardingCompletionPayload) => {
    commit((p) => ({
      ...p, baseCv: payload.baseCv, loops: payload.loops.length > 0 ? payload.loops : p.loops,
      settings: { ...p.settings, ...payload.settings, onboardingCompleted: true },
    }));
  }, [commit]);
  const resetDemoWorkspace = useCallback(() => {
    commit(() => INITIAL_AUTOPILOT_STATE);
    setBanner('Demo workspace restored to initial flagship state.');
  }, [commit, setBanner]);
  return { stagePacketForExtension, importCustomJob, completeOnboarding, resetDemoWorkspace };
}

function useJobFlowActions(ref: MutableRefObject<AutopilotWorkspaceState>, commit: Commit, setBanner: (msg: string | null) => void) {
  const cycle = useCycleAndApplyActions(ref, commit, setBanner);
  const studio = useStudioMutationActions(commit);
  const workspace = useExtensionAndWorkspaceActions(ref, commit, setBanner);
  return { ...cycle, ...studio, ...workspace };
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
    if (stored) { stateRef.current = stored; setState(stored); }
    setIsHydrated(true);
    void fetchRemoteState().then((remote) => { if (remote && !stored) { stateRef.current = remote; setState(remote); } });
  }, []);
  const clearCycleBanner = useCallback(() => setCycleBannerMessage(null), []);
  const loopKey = useMemo(() => `${state.loops.filter((l) => l.isActive).map((l) => l.id).join(',')}|${state.baseCv.skills.join(',')}`, [state.loops, state.baseCv.skills]);
  const { liveJobs, refreshLiveJobs } = useLiveJobsSync(stateRef, commitState, isHydrated, loopKey);
  const profileActions = useProfileActions(commitState);
  const flowActions = useJobFlowActions(stateRef, commitState, setCycleBannerMessage);
  const value = useMemo<AutopilotContextValue>(
    () => ({ state, isHydrated, cycleBannerMessage, clearCycleBanner, liveJobs, refreshLiveJobs, ...profileActions, ...flowActions }),
    [state, isHydrated, cycleBannerMessage, clearCycleBanner, liveJobs, refreshLiveJobs, profileActions, flowActions],
  );
  return <AutopilotContext.Provider value={value}>{children}</AutopilotContext.Provider>;
}

export function useAutopilot(): AutopilotContextValue {
  const ctx = useContext(AutopilotContext);
  if (!ctx) throw new Error('useAutopilot must be used inside AutopilotProvider');
  return ctx;
}