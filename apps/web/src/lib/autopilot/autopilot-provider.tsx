'use client';

import { restitchCvForJob } from '@ja/core/tailoring';
import {
  DEFAULT_ANSWER_VAULT,
  projectV2ToLegacyBaseCv,
  type AnswerVault,
  type ApplicationStage,
  type AutopilotGlobalSettings,
  type AutopilotWorkspaceState,
  type BaseCvProfile,
  type CvProfileV2,
  type PortalJob,
  type ProfileLoop,
  type StudioJobSnapshot,
} from '@ja/core/types';
import {
  createContext, useCallback, useContext, useEffect, useMemo, useRef, useState,
  type MutableRefObject, type ReactElement, type ReactNode,
} from 'react';
import {
  CloudSyncBanner,
  fetchCloudWorkspaceState,
  hasActiveSessionCookie,
  pushCloudWorkspaceState,
  readLocalWorkspaceState,
  writeLocalWorkspaceState,
} from './cloud-sync';
import { applySingleJob, buildImportedPortalJob, executeAutopilotBatch, type CustomJobImportInput } from './engine-runner';
import { INITIAL_AUTOPILOT_STATE, createCleanWorkspaceState, isWorkspaceConfigured } from './seed-state';
import { isLiveJob } from './live-jobs';
import { useLiveJobsSync, type LiveJobsMeta } from './use-live-jobs';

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
  updateBaseCvV2: (v2: CvProfileV2) => void;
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
  saveStudioSnapshot: (jobId: string, snapshot: StudioJobSnapshot) => void;
  clearStudioSnapshot: (jobId: string) => void;
  stagePacketForExtension: (jobId: string) => void;
}

const AutopilotContext = createContext<AutopilotContextValue | null>(null);
type StateUpdater = (prev: AutopilotWorkspaceState) => AutopilotWorkspaceState;
type Commit = (updater: StateUpdater) => void;

function mergeBaseCvUpdate(p: AutopilotWorkspaceState, patch: Partial<BaseCvProfile>): AutopilotWorkspaceState {
  const replacingSample =
    p.baseCv.fullName === 'Alex Rivera' && typeof patch.fullName === 'string' &&
    patch.fullName.trim().length > 0 && patch.fullName.trim() !== 'Alex Rivera';
  return {
    ...p,
    baseCv: { ...p.baseCv, ...patch, updatedAt: new Date().toISOString() },
    ...(replacingSample ? { applications: [], activityFeed: [], settings: { ...p.settings, onboardingCompleted: true } } : {}),
  };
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
  const updateBaseCv = useCallback((patch: Partial<BaseCvProfile>) => { commit((p) => mergeBaseCvUpdate(p, patch)); }, [commit]);
  const updateBaseCvV2 = useCallback((v2: CvProfileV2) => {
    commit((p) => mergeBaseCvUpdate(p, projectV2ToLegacyBaseCv(v2)));
  }, [commit]);
  const updateSettings = useCallback((patch: Partial<AutopilotGlobalSettings>) => {
    commit((p) => ({ ...p, settings: { ...p.settings, ...patch } }));
  }, [commit]);
  return { toggleMasterAutopilot, toggleLoopActive, updateLoop, createLoop, updateBaseCv, updateBaseCvV2, updateSettings };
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
    commit((p) => {
      const next = applySingleJob(p, jobId, mode);
      const frozenSnapshot = p.studioSnapshotsByJob?.[jobId];
      if (!frozenSnapshot) return next;
      return { ...next, applications: next.applications.map((a) => (a.jobId === jobId ? { ...a, frozenSnapshot } : a)) };
    });
    setBanner(live && isLiveJob(live)
      ? `Marked as submitted. Your tailored packet for ${live.company} is saved in Applied.`
      : 'Tailored CV & screening answers marked submitted after your confirmation.');
  }, [ref, commit, setBanner]);
  const moveApplicationStage = useCallback((applicationId: string, stage: ApplicationStage) => {
    commit((p) => ({ ...p, applications: p.applications.map((a) => (a.id === applicationId ? { ...a, stage } : a)) }));
  }, [commit]);
  return { runAutopilotCycle, applyOrApproveJob, moveApplicationStage };
}

function appendSkillToBaseCv(baseCv: BaseCvProfile, skill: string): BaseCvProfile {
  const has = baseCv.skills.some((s) => s.toLowerCase() === skill.toLowerCase());
  const skills = has ? baseCv.skills : [...baseCv.skills, skill];
  if (!baseCv.v2) return { ...baseCv, skills, updatedAt: new Date().toISOString() };
  const cats = baseCv.v2.skillCategories;
  const hasV2 = cats.some((c) => c.items.some((i) => i.toLowerCase() === skill.toLowerCase()));
  const nextCats = hasV2 ? cats : cats.length > 0
    ? cats.map((c, idx) => (idx === 0 ? { ...c, items: [...c.items, skill] } : c))
    : [{ id: 'skills_core', category: 'Core Skills', items: [skill] }];
  return { ...baseCv, skills, updatedAt: new Date().toISOString(), v2: { ...baseCv.v2, skillCategories: nextCats } };
}

function useStudioMutationActions(commit: Commit) {
  const updateAnswerVault = useCallback((patch: Partial<AnswerVault>) => {
    commit((p) => ({ ...p, answerVault: { ...(p.answerVault ?? DEFAULT_ANSWER_VAULT), ...patch } }));
  }, [commit]);
  const activateSuggestedLoop = useCallback((loop: ProfileLoop) => {
    commit((p) => (p.loops.some((item) => item.id === loop.id)
      ? { ...p, loops: p.loops.map((item) => (item.id === loop.id ? { ...item, ...loop, isActive: true } : item)) }
      : { ...p, loops: [...p.loops, { ...loop, isActive: true }] }));
  }, [commit]);
  const confirmSkillIntoBaseCv = useCallback((skill: string) => {
    const trimmed = skill.trim();
    if (!trimmed) return;
    commit((p) => ({ ...p, baseCv: appendSkillToBaseCv(p.baseCv, trimmed) }));
  }, [commit]);
  const saveStudioSnapshot = useCallback((jobId: string, snapshot: StudioJobSnapshot) => {
    commit((p) => ({ ...p, studioSnapshotsByJob: { ...(p.studioSnapshotsByJob ?? {}), [jobId]: snapshot } }));
  }, [commit]);
  const clearStudioSnapshot = useCallback((jobId: string) => {
    commit((p) => {
      const next = { ...(p.studioSnapshotsByJob ?? {}) };
      delete next[jobId];
      return { ...p, studioSnapshotsByJob: next };
    });
  }, [commit]);
  return { updateAnswerVault, activateSuggestedLoop, confirmSkillIntoBaseCv, saveStudioSnapshot, clearStudioSnapshot };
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
    commit((p) => {
      const replacingSample = p.baseCv.fullName === 'Alex Rivera' && payload.baseCv.fullName !== 'Alex Rivera';
      return {
        ...p,
        baseCv: payload.baseCv,
        loops: payload.loops.length > 0 ? payload.loops : p.loops,
        ...(replacingSample ? { applications: [], activityFeed: [] } : {}),
        settings: { ...p.settings, ...payload.settings, onboardingCompleted: true },
      };
    });
  }, [commit]);
  const resetDemoWorkspace = useCallback(() => {
    commit(() => createCleanWorkspaceState());
    setBanner('Local workspace cleared — ready for your Base CV.');
  }, [commit, setBanner]);
  return { stagePacketForExtension, importCustomJob, completeOnboarding, resetDemoWorkspace };
}

function useJobFlowActions(ref: MutableRefObject<AutopilotWorkspaceState>, commit: Commit, setBanner: (msg: string | null) => void) {
  const cycle = useCycleAndApplyActions(ref, commit, setBanner);
  const studio = useStudioMutationActions(commit);
  const workspace = useExtensionAndWorkspaceActions(ref, commit, setBanner);
  return { ...cycle, ...studio, ...workspace };
}

function scheduleCloudPush(timerRef: MutableRefObject<ReturnType<typeof setTimeout> | null>, next: AutopilotWorkspaceState): void {
  if (!hasActiveSessionCookie()) return;
  if (timerRef.current) clearTimeout(timerRef.current);
  timerRef.current = setTimeout(() => { void pushCloudWorkspaceState(next); }, 800);
}

function hydrateLegacyState(parsed: AutopilotWorkspaceState): AutopilotWorkspaceState {
  const seedCv = INITIAL_AUTOPILOT_STATE.baseCv;
  const baseCv = parsed.baseCv.fullName === seedCv.fullName
    ? {
        ...parsed.baseCv,
        email: parsed.baseCv.email ?? seedCv.email,
        phone: parsed.baseCv.phone ?? seedCv.phone,
        linkedinUrl: parsed.baseCv.linkedinUrl ?? seedCv.linkedinUrl,
        githubUrl: parsed.baseCv.githubUrl ?? seedCv.githubUrl,
      }
    : parsed.baseCv;
  return {
    ...parsed,
    baseCv,
    answerVault: parsed.answerVault ?? DEFAULT_ANSWER_VAULT,
    studioSnapshotsByJob: parsed.studioSnapshotsByJob ?? {},
  };
}

function isLegacySampleWorkspace(state: AutopilotWorkspaceState): boolean {
  return (
    state.baseCv.fullName === 'Alex Rivera' ||
    state.baseCv.email === 'alex.rivera@example.com' ||
    state.settings.inboundTrackingEmail === 'alex.rivera.9f2a@track.jobsautopilot.co'
  );
}

function useWorkspaceHydration(
  stateRef: MutableRefObject<AutopilotWorkspaceState>,
  setState: (s: AutopilotWorkspaceState) => void,
  setHydrated: (v: boolean) => void,
  syncTimerRef: MutableRefObject<ReturnType<typeof setTimeout> | null>,
): void {
  useEffect(() => {
    const storedRaw = readLocalWorkspaceState();
    const allowSampleInTests = process.env.NODE_ENV === 'test';
    const isStaleSample = Boolean(storedRaw && !allowSampleInTests && isLegacySampleWorkspace(storedRaw));
    const stored = storedRaw && !isStaleSample ? hydrateLegacyState(storedRaw) : null;
    if (isStaleSample) {
      const clean = createCleanWorkspaceState();
      stateRef.current = clean;
      setState(clean);
      writeLocalWorkspaceState(clean);
    } else if (stored) {
      stateRef.current = stored;
      setState(stored);
    }
    setHydrated(true);
    void fetchCloudWorkspaceState().then((remote) => {
      if (remote && !stored && !(allowSampleInTests === false && isLegacySampleWorkspace(remote))) {
        const clean = hydrateLegacyState(remote);
        stateRef.current = clean;
        setState(clean);
        writeLocalWorkspaceState(clean);
      }
    });
    const timerRef = syncTimerRef;
    return () => { if (timerRef.current) clearTimeout(timerRef.current); };
  }, [stateRef, setState, setHydrated, syncTimerRef]);
}

export function AutopilotProvider({ children }: { children: ReactNode }): ReactElement {
  const [state, setState] = useState<AutopilotWorkspaceState>(() => createCleanWorkspaceState());
  const [isHydrated, setIsHydrated] = useState(false);
  const [cycleBannerMessage, setCycleBannerMessage] = useState<string | null>(null);
  const stateRef = useRef<AutopilotWorkspaceState>(state);
  const syncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const commitState = useCallback((updater: StateUpdater) => {
    const next = updater(stateRef.current);
    stateRef.current = next;
    setState(next);
    writeLocalWorkspaceState(next);
    scheduleCloudPush(syncTimerRef, next);
  }, []);
  useWorkspaceHydration(stateRef, setState, setIsHydrated, syncTimerRef);
  const clearCycleBanner = useCallback(() => setCycleBannerMessage(null), []);
  const loopKey = useMemo(() => `${state.loops.filter((l) => l.isActive).map((l) => l.id).join(',')}|${state.baseCv.skills.join(',')}`, [state.loops, state.baseCv.skills]);
  const { liveJobs, refreshLiveJobs } = useLiveJobsSync(stateRef, commitState, isHydrated && isWorkspaceConfigured(state), loopKey);
  const profileActions = useProfileActions(commitState);
  const flowActions = useJobFlowActions(stateRef, commitState, setCycleBannerMessage);
  const value = useMemo<AutopilotContextValue>(
    () => ({ state, isHydrated, cycleBannerMessage, clearCycleBanner, liveJobs, refreshLiveJobs, ...profileActions, ...flowActions }),
    [state, isHydrated, cycleBannerMessage, clearCycleBanner, liveJobs, refreshLiveJobs, profileActions, flowActions],
  );
  return <AutopilotContext.Provider value={value}><CloudSyncBanner state={state} />{children}</AutopilotContext.Provider>;
}

export function useAutopilot(): AutopilotContextValue {
  const ctx = useContext(AutopilotContext);
  if (!ctx) throw new Error('useAutopilot must be used inside AutopilotProvider');
  return ctx;
}