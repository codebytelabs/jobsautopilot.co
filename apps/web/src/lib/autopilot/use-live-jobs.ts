'use client';

import type { AutopilotWorkspaceState } from '@ja/core/types';
import { useCallback, useEffect, useRef, useState, type MutableRefObject } from 'react';
import { isLiveJobDto, type LiveJobDto } from '../jobs/live-types';
import { mergeLiveJobs } from './live-jobs';

export type LiveJobsStatus = 'idle' | 'loading' | 'ok' | 'error';

export interface LiveJobsMeta {
  status: LiveJobsStatus;
  boardCount: number;
  fetchedAt: string | null;
}

export function buildLiveJobsRefreshKey(state: AutopilotWorkspaceState): string {
  const activeLoops = state.loops
    .filter((loop) => loop.isActive)
    .map((loop) => [
      loop.id,
      [...loop.targetCountries].sort().join(','),
      [...loop.workModes].sort().join(','),
      loop.minSalaryUsd,
      loop.currency,
      loop.visaSponsorshipNeeded ? '1' : '0',
      loop.stretchMode,
      [...loop.roleTitles].sort().join(','),
      [...loop.highlightedSkills].sort().join(','),
    ].join(':'))
    .sort()
    .join(';');
  const skills = [...state.baseCv.skills].sort().join(',');
  const prefs = `${state.settings.preferVisaSponsors ? '1' : '0'}:${[...state.settings.blockedCompanies].sort().join(',')}`;
  return `${activeLoops}|${skills}|${prefs}`;
}

async function fetchLiveDtos(): Promise<{ jobs: LiveJobDto[]; boards: number; fetchedAt: string } | null> {
  try {
    const res = await fetch('/api/public/jobs/live', { cache: 'no-store' });
    if (!res.ok) return null;
    const json = (await res.json()) as { ok?: boolean; fetchedAt?: string; boards?: unknown[]; jobs?: unknown[] };
    if (!json.ok || !Array.isArray(json.jobs)) return null;
    const boards = Array.isArray(json.boards) ? json.boards.length : 0;
    return { jobs: json.jobs.filter(isLiveJobDto), boards, fetchedAt: json.fetchedAt ?? new Date().toISOString() };
  } catch {
    return null;
  }
}

export function useLiveJobsSync(
  stateRef: MutableRefObject<AutopilotWorkspaceState>,
  commitState: (updater: (prev: AutopilotWorkspaceState) => AutopilotWorkspaceState) => void,
  isHydrated: boolean,
  loopKey: string,
): { liveJobs: LiveJobsMeta; refreshLiveJobs: () => Promise<void> } {
  const dtosRef = useRef<LiveJobDto[]>([]);
  const [meta, setMeta] = useState<LiveJobsMeta>({ status: 'idle', boardCount: 0, fetchedAt: null });

  const refreshLiveJobs = useCallback(async (): Promise<void> => {
    setMeta((m) => ({ ...m, status: 'loading' }));
    const data = await fetchLiveDtos();
    if (!data) {
      setMeta((m) => ({ ...m, status: 'error' }));
      return;
    }
    dtosRef.current = data.jobs;
    commitState((prev) => mergeLiveJobs(prev, data.jobs));
    setMeta({ status: 'ok', boardCount: data.boards, fetchedAt: data.fetchedAt });
  }, [commitState]);

  useEffect(() => {
    if (isHydrated) void refreshLiveJobs();
  }, [isHydrated, refreshLiveJobs]);

  useEffect(() => {
    if (dtosRef.current.length > 0) commitState((prev) => mergeLiveJobs(prev, dtosRef.current));
  }, [loopKey, commitState, stateRef]);

  return { liveJobs: meta, refreshLiveJobs };
}
