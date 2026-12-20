'use client';

import {
  DEFAULT_ANSWER_VAULT, projectV2ToLegacyBaseCv,
  type AnswerVault, type ApplicationStage, type AppliedApplication, type AutopilotGlobalSettings,
  type AutopilotWorkspaceState, type BaseCvProfile, type CvProfileV2, type PortalJob, type ProfileLoop, type StudioJobSnapshot,
} from '@ja/core/types';
import {
  createContext, useCallback, useContext, useEffect, useMemo, useRef, useState,
  type MutableRefObject, type ReactElement, type ReactNode,
} from 'react';
import type { QuotaCheckSnapshot } from '../billing/quota-guard';
import { isCloudSyncEnabled, isDemoMode, isQuickFillEnabled } from '../release-mode';
import {
  appendSkillToBaseCv, applyImportedJobState, applyOnboardingState,
  checkAndNotifyQuota as checkQuotaWithSnapshot, clampOnboardingLoops, createFreeQuotaSnapshot,
  mergeBaseCvUpdate, mergeImportedJobIntoExisting, removeLoopFromState, type OnboardingCompletionPayload,
} from './autopilot-state-helpers';
import {
  CloudSyncBanner, fetchCloudWorkspaceState, hasActiveSessionCookie,
  pushCloudWorkspaceState, readLocalWorkspaceState, writeLocalWorkspaceState,
} from './cloud-sync';
import {
  buildImportedPortalJob, confirmExternalSubmission as confirmSubmissionMutation,
  executeAutopilotBatch, findDuplicatePortalJob, moveApplicationStageSafe,
  prepareApplicationPacket, undoSubmissionRecord as undoSubmissionMutation,
  type CustomJobImportInput,
} from './engine-runner';
import { emitLifecycleTelemetry } from './lifecycle-telemetry';
import { createCleanWorkspaceState, isWorkspaceConfigured } from './seed-state';
import { buildLiveJobsRefreshKey, useLiveJobsSync, type LiveJobsMeta } from './use-live-jobs';
import { isExactSeedSampleWorkspace, migrateWorkspaceState, remediateLegacyActiveLoops } from './workspace-migration';

export type { OnboardingCompletionPayload };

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
  createLoop: (input: Omit<ProfileLoop, 'id' | 'stats'>) => ProfileLoop | null;
  deleteLoop: (loopId: string) => void;
  updateBaseCv: (patch: Partial<BaseCvProfile>) => void;
  updateBaseCvV2: (v2: CvProfileV2) => void;
  updateSettings: (patch: Partial<AutopilotGlobalSettings>) => void;
  runAutopilotCycle: () => { autoApplied: number; prepared: number; heldFor1Click: number };
  prepareApplication: (jobId: string, mode?: '1click_approved' | 'browser_companion') => AppliedApplication | null;
  confirmExternalSubmission: (applicationId: string, options: { confirmed: boolean }) => boolean;
  undoSubmissionRecord: (applicationId: string) => boolean;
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
type Commit = (updater: StateUpdater) => boolean;
type QuotaRef = MutableRefObject<QuotaCheckSnapshot>;

function checkAndNotifyQuota(before: AutopilotWorkspaceState, after: AutopilotWorkspaceState, quotaRef: QuotaRef, sourceAction: string, setBanner?: (m: string | null) => void): boolean {
  return checkQuotaWithSnapshot(before, after, quotaRef.current, sourceAction, setBanner);
}

function useQuotaSnapshot(commit: Commit): QuotaRef {
  const quotaRef = useRef<QuotaCheckSnapshot>(createFreeQuotaSnapshot());
  useEffect(() => {
    let active = true;
    const load = async (): Promise<void> => {
      try {
        const res = await fetch('/api/public/guest-quota', { cache: 'no-store' });
        if (!res?.ok) return;
        const data = (await res.json()) as { authenticated?: boolean; entitlement?: Partial<QuotaCheckSnapshot> };
        const e = data?.authenticated ? data.entitlement : undefined;
        if (active && e && e.planId && typeof e.roleProfilesLimit === 'number' && typeof e.activeLoopsLimit === 'number') {
          quotaRef.current = { planId: e.planId, roleProfilesLimit: e.roleProfilesLimit, activeLoopsLimit: e.activeLoopsLimit, trialStartedAt: e.trialStartedAt ?? null, trialEndsAt: e.trialEndsAt ?? null };
          commit((p) => remediateLegacyActiveLoops(p, quotaRef.current.activeLoopsLimit));
        } else if (active && !data?.authenticated) {
          commit((p) => remediateLegacyActiveLoops(p, quotaRef.current.activeLoopsLimit));
        }
      } catch { /* stay on free defaults */ }
    };
    void load();
    const onRefresh = (): void => { void load(); };
    window.addEventListener('ja:entitlement-refresh', onRefresh);
    return () => { active = false; window.removeEventListener('ja:entitlement-refresh', onRefresh); };
  }, [commit]);
  return quotaRef;
}

function useProfileActions(ref: MutableRefObject<AutopilotWorkspaceState>, quotaRef: QuotaRef, commit: Commit, setBanner: (m: string | null) => void) {
  const toggleMasterAutopilot = useCallback(() => {
    const cur = ref.current;
    const next = { ...cur, settings: { ...cur.settings, masterAutopilotEnabled: !cur.settings.masterAutopilotEnabled } };
    if (!cur.settings.masterAutopilotEnabled && !checkAndNotifyQuota(cur, next, quotaRef, 'toggle_master_autopilot', setBanner)) return;
    commit((p) => ({ ...p, settings: { ...p.settings, masterAutopilotEnabled: !p.settings.masterAutopilotEnabled } }));
  }, [ref, quotaRef, commit, setBanner]);
  const toggleLoopActive = useCallback((loopId: string) => {
    const cur = ref.current;
    const nextLoops = cur.loops.map((l) => (l.id === loopId ? { ...l, isActive: !l.isActive } : l));
    if (!checkAndNotifyQuota(cur, { ...cur, loops: nextLoops }, quotaRef, 'toggle_loop', setBanner)) return;
    commit((p) => ({ ...p, loops: p.loops.map((l) => (l.id === loopId ? { ...l, isActive: !l.isActive } : l)) }));
  }, [ref, quotaRef, commit, setBanner]);
  const updateLoop = useCallback((loopId: string, patch: Partial<ProfileLoop>) => {
    const cur = ref.current;
    if (patch.isActive === true && !checkAndNotifyQuota(cur, { ...cur, loops: cur.loops.map((l) => (l.id === loopId ? { ...l, ...patch } : l)) }, quotaRef, 'update_loop', setBanner)) return;
    commit((p) => ({ ...p, loops: p.loops.map((l) => (l.id === loopId ? { ...l, ...patch } : l)) }));
  }, [ref, quotaRef, commit, setBanner]);
  const createLoop = useCallback((input: Omit<ProfileLoop, 'id' | 'stats'>): ProfileLoop | null => {
    const cur = ref.current;
    const created: ProfileLoop = { ...input, id: `loop-${Date.now().toString(36)}`, stats: { matchedCount: 0, restitchedCount: 0, autoAppliedCount: 0, needsActionCount: 0, repliesCount: 0 } };
    if (!checkAndNotifyQuota(cur, { ...cur, loops: [...cur.loops, created] }, quotaRef, 'create_loop', setBanner)) return null;
    commit((p) => ({ ...p, loops: [...p.loops, created] }));
    return created;
  }, [ref, quotaRef, commit, setBanner]);
  const deleteLoop = useCallback((loopId: string) => { commit((p) => removeLoopFromState(p, loopId)); }, [commit]);
  const updateBaseCv = useCallback((patch: Partial<BaseCvProfile>) => { commit((p) => mergeBaseCvUpdate(p, patch)); }, [commit]);
  const updateBaseCvV2 = useCallback((v2: CvProfileV2) => { commit((p) => mergeBaseCvUpdate(p, projectV2ToLegacyBaseCv(v2))); }, [commit]);
  const updateSettings = useCallback((patch: Partial<AutopilotGlobalSettings>) => { commit((p) => ({ ...p, settings: { ...p.settings, ...patch } })); }, [commit]);
  return { toggleMasterAutopilot, toggleLoopActive, updateLoop, createLoop, deleteLoop, updateBaseCv, updateBaseCvV2, updateSettings };
}

function useCycleAndApplyActions(ref: MutableRefObject<AutopilotWorkspaceState>, commit: Commit, setBanner: (msg: string | null) => void) {
  const runAutopilotCycle = useCallback(() => {
    const result = executeAutopilotBatch(ref.current);
    const saved = commit(() => result.nextState);
    if (!saved) { setBanner('Could not save workspace changes — check browser storage.'); return { autoApplied: 0, prepared: 0, heldFor1Click: 0 }; }
    const { prepared, heldFor1Click } = result.summary;
    setBanner(prepared + heldFor1Click > 0 ? `Cycle complete: ${prepared} packets prepared, ${heldFor1Click} held for review.` : 'All active loop jobs are up to date — no new queued matches.');
    return result.summary;
  }, [ref, commit, setBanner]);
  const prepareApplication = useCallback((jobId: string, mode: '1click_approved' | 'browser_companion' = '1click_approved'): AppliedApplication | null => {
    const result = prepareApplicationPacket(ref.current, jobId, mode);
    if (!result.application) return null;
    if (!result.created) return result.application;
    if (!commit(() => result.nextState)) { setBanner('Could not save prepared packet — check browser storage.'); return null; }
    emitLifecycleTelemetry('packet_prepared', { atsProvider: result.application.atsProvider, source: mode });
    setBanner(`Packet prepared for ${result.application.company}. Review and submit on the employer’s site.`);
    return result.application;
  }, [ref, commit, setBanner]);
  const confirmExternalSubmission = useCallback((applicationId: string, options: { confirmed: boolean }): boolean => {
    if (options.confirmed !== true) return false;
    const result = confirmSubmissionMutation(ref.current, applicationId, options);
    if (!result.recorded || !result.application) return false;
    if (!commit(() => result.nextState)) { setBanner('Could not record submission — check browser storage.'); return false; }
    emitLifecycleTelemetry('submission_recorded', { atsProvider: result.application.atsProvider, stage: result.application.stage });
    setBanner(`Submitted by you recorded for ${result.application.company}.`);
    return true;
  }, [ref, commit, setBanner]);
  const undoSubmissionRecord = useCallback((applicationId: string): boolean => {
    const result = undoSubmissionMutation(ref.current, applicationId);
    if (!result.undone || !result.application) return false;
    if (!commit(() => result.nextState)) { setBanner('Could not undo submission record — check browser storage.'); return false; }
    setBanner(`Submission record cleared for ${result.application.company}.`);
    return true;
  }, [ref, commit, setBanner]);
  const applyOrApproveJob = useCallback((jobId: string, mode?: '1click_approved' | 'browser_companion') => { prepareApplication(jobId, mode); }, [prepareApplication]);
  const moveApplicationStage = useCallback((applicationId: string, stage: ApplicationStage) => { commit((p) => moveApplicationStageSafe(p, applicationId, stage)); }, [commit]);
  return { runAutopilotCycle, prepareApplication, confirmExternalSubmission, undoSubmissionRecord, applyOrApproveJob, moveApplicationStage };
}

function useStudioMutationActions(ref: MutableRefObject<AutopilotWorkspaceState>, quotaRef: QuotaRef, commit: Commit, setBanner: (msg: string | null) => void) {
  const updateAnswerVault = useCallback((patch: Partial<AnswerVault>) => { commit((p) => ({ ...p, answerVault: { ...(p.answerVault ?? DEFAULT_ANSWER_VAULT), ...patch } })); }, [commit]);
  const activateSuggestedLoop = useCallback((loop: ProfileLoop) => {
    const cur = ref.current;
    const nextLoops = cur.loops.some((i) => i.id === loop.id) ? cur.loops.map((i) => (i.id === loop.id ? { ...i, ...loop, isActive: true } : i)) : [...cur.loops, { ...loop, isActive: true }];
    if (!checkAndNotifyQuota(cur, { ...cur, loops: nextLoops }, quotaRef, 'activate_suggested_loop', setBanner)) return;
    commit((p) => (p.loops.some((i) => i.id === loop.id) ? { ...p, loops: p.loops.map((i) => (i.id === loop.id ? { ...i, ...loop, isActive: true } : i)) } : { ...p, loops: [...p.loops, { ...loop, isActive: true }] }));
  }, [ref, quotaRef, commit, setBanner]);
  const confirmSkillIntoBaseCv = useCallback((skill: string) => { const t = skill.trim(); if (t) commit((p) => ({ ...p, baseCv: appendSkillToBaseCv(p.baseCv, t) })); }, [commit]);
  const saveStudioSnapshot = useCallback((jobId: string, snapshot: StudioJobSnapshot) => { commit((p) => ({ ...p, studioSnapshotsByJob: { ...(p.studioSnapshotsByJob ?? {}), [jobId]: snapshot }, settings: snapshot.archetype && snapshot.archetype !== 'auto' ? { ...p.settings, preferredArchetype: snapshot.archetype } : p.settings })); }, [commit]);
  const clearStudioSnapshot = useCallback((jobId: string) => { commit((p) => { const next = { ...(p.studioSnapshotsByJob ?? {}) }; delete next[jobId]; return { ...p, studioSnapshotsByJob: next }; }); }, [commit]);
  return { updateAnswerVault, activateSuggestedLoop, confirmSkillIntoBaseCv, saveStudioSnapshot, clearStudioSnapshot };
}

function buildMinimalProfileLink(raw: string | undefined): string | undefined {
  const clean = raw?.trim();
  if (!clean) return undefined;
  return /^https:\/\//i.test(clean) ? clean : undefined;
}

function postExtensionStagePacket(snap: AutopilotWorkspaceState, jobId: string): void {
  if (!isQuickFillEnabled() || typeof window === 'undefined') return;
  const job = snap.jobs.find((item) => item.id === jobId);
  const targetUrl = job?.posting?.applyUrl ?? job?.sourceUrl ?? '';
  const name = snap.baseCv.fullName.trim();
  const email = (snap.baseCv.email ?? '').trim();
  if (!job || !targetUrl || !/^https:\/\/jobs\.ashbyhq\.com\//i.test(targetUrl) || !name || !email) return;
  const phone = snap.baseCv.phone?.trim();
  const linkedinUrl = buildMinimalProfileLink(snap.baseCv.linkedinUrl);
  const githubUrl = buildMinimalProfileLink(snap.baseCv.githubUrl);
  const portfolioUrl = buildMinimalProfileLink(snap.baseCv.portfolioUrl);
  const correlationId = `qf-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  const basics = {
    name, email,
    ...(phone ? { phone } : {}), ...(linkedinUrl ? { linkedinUrl } : {}),
    ...(githubUrl ? { githubUrl } : {}), ...(portfolioUrl ? { portfolioUrl } : {}),
  };
  window.postMessage({ source: 'jobsautopilot-web', type: 'JA_QUICK_FILL_STAGE', version: 1, correlationId, jobId: job.id, targetUrl, basics }, window.location.origin);
}

function useExtensionAndWorkspaceActions(ref: MutableRefObject<AutopilotWorkspaceState>, quotaRef: QuotaRef, commit: Commit, setBanner: (msg: string | null) => void) {
  const stagePacketForExtension = useCallback((jobId: string) => postExtensionStagePacket(ref.current, jobId), [ref]);
  const importCustomJob = useCallback((input: CustomJobImportInput): PortalJob => {
    const built = buildImportedPortalJob(ref.current, input);
    const dup = findDuplicatePortalJob(ref.current.jobs, input);
    const resolved = dup ? mergeImportedJobIntoExisting(dup, built) : built;
    commit((p) => applyImportedJobState(p, input, built));
    setBanner(`Tailored for ${resolved.company} — ${resolved.title} ✓`);
    return resolved;
  }, [ref, commit, setBanner]);
  const completeOnboarding = useCallback((payload: OnboardingCompletionPayload) => {
    const clampedLoops = payload.loops.length > 0 ? clampOnboardingLoops(payload.loops, quotaRef.current) : payload.loops;
    commit((p) => applyOnboardingState(p, { ...payload, loops: clampedLoops }));
  }, [quotaRef, commit]);
  const resetDemoWorkspace = useCallback(() => { commit(() => createCleanWorkspaceState()); setBanner('Local workspace cleared — ready for your Base CV.'); }, [commit, setBanner]);
  return { stagePacketForExtension, importCustomJob, completeOnboarding, resetDemoWorkspace };
}

function useJobFlowActions(ref: MutableRefObject<AutopilotWorkspaceState>, quotaRef: QuotaRef, commit: Commit, setBanner: (msg: string | null) => void) {
  return { ...useCycleAndApplyActions(ref, commit, setBanner), ...useStudioMutationActions(ref, quotaRef, commit, setBanner), ...useExtensionAndWorkspaceActions(ref, quotaRef, commit, setBanner) };
}

function scheduleCloudPush(timerRef: MutableRefObject<ReturnType<typeof setTimeout> | null>, next: AutopilotWorkspaceState): void {
  if (!isCloudSyncEnabled() || !hasActiveSessionCookie()) return;
  if (timerRef.current) clearTimeout(timerRef.current);
  timerRef.current = setTimeout(() => { void pushCloudWorkspaceState(next); }, 800);
}

function useWorkspaceHydration(
  stateRef: MutableRefObject<AutopilotWorkspaceState>, setState: (s: AutopilotWorkspaceState) => void,
  setHydrated: (v: boolean) => void, syncTimerRef: MutableRefObject<ReturnType<typeof setTimeout> | null>,
  quotaRef: QuotaRef,
): void {
  useEffect(() => {
    const storedRaw = readLocalWorkspaceState();
    const stripFixtures = process.env.NODE_ENV !== 'test' && !isDemoMode();
    const isStaleSeed = Boolean(storedRaw && stripFixtures && isExactSeedSampleWorkspace(storedRaw));
    const migrated = storedRaw && !isStaleSeed ? migrateWorkspaceState(storedRaw, { stripSampleFixtures: stripFixtures }) : null;
    const remediated = migrated && !hasActiveSessionCookie() ? remediateLegacyActiveLoops(migrated, quotaRef.current.activeLoopsLimit) : migrated;
    const initial = isStaleSeed ? createCleanWorkspaceState() : remediated;
    if (initial) { stateRef.current = initial; setState(initial); if (isStaleSeed || remediated !== migrated) writeLocalWorkspaceState(initial); }
    setHydrated(true);
    if (isCloudSyncEnabled()) {
      void fetchCloudWorkspaceState().then((remote) => {
        if (remote && !migrated && !(stripFixtures && isExactSeedSampleWorkspace(remote))) {
          const clean = migrateWorkspaceState(remote, { stripSampleFixtures: stripFixtures });
          stateRef.current = clean; setState(clean); writeLocalWorkspaceState(clean);
        }
      });
    }
    const timerRef = syncTimerRef;
    return () => { if (timerRef.current) clearTimeout(timerRef.current); };
  }, [stateRef, setState, setHydrated, syncTimerRef, quotaRef]);
}

export function AutopilotProvider({ children }: { children: ReactNode }): ReactElement {
  const [state, setState] = useState<AutopilotWorkspaceState>(() => createCleanWorkspaceState());
  const [isHydrated, setIsHydrated] = useState(false);
  const [cycleBannerMessage, setCycleBannerMessage] = useState<string | null>(null);
  const stateRef = useRef<AutopilotWorkspaceState>(state);
  const syncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const commitState = useCallback((updater: StateUpdater): boolean => {
    const next = updater(stateRef.current);
    if (!writeLocalWorkspaceState(next)) return false;
    stateRef.current = next; setState(next); scheduleCloudPush(syncTimerRef, next);
    return true;
  }, []);
  const quotaRef = useQuotaSnapshot(commitState);
  useWorkspaceHydration(stateRef, setState, setIsHydrated, syncTimerRef, quotaRef);
  const clearCycleBanner = useCallback(() => setCycleBannerMessage(null), []);
  const loopKey = useMemo(() => buildLiveJobsRefreshKey(state), [state]);
  const { liveJobs, refreshLiveJobs } = useLiveJobsSync(stateRef, commitState, isHydrated && isWorkspaceConfigured(state), loopKey);
  const profileActions = useProfileActions(stateRef, quotaRef, commitState, setCycleBannerMessage);
  const flowActions = useJobFlowActions(stateRef, quotaRef, commitState, setCycleBannerMessage);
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
