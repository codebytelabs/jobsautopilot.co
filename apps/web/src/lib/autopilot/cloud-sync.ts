'use client';

import { AutopilotWorkspaceStateSchema, type AutopilotWorkspaceState } from '@ja/core/types';
import { createElement, useCallback, useEffect, useState, type ReactElement } from 'react';
import { isCloudSyncEnabled, isDemoMode } from '../release-mode';

export const STORAGE_KEY = 'ja_autopilot_v2_state';
export const DEMO_STORAGE_KEY = 'ja_autopilot_v2_demo_state';
const SESSION_COOKIE_RE = /(ja[.-]session_token)=/;

export interface PushCloudSyncResult {
  ok: boolean;
  persistence: 'postgres' | 'local_workspace';
}

export interface CloudWorkspaceSyncHandle {
  signedIn: boolean;
  hasLocalToMigrate: boolean;
  syncing: boolean;
  syncMessage: string | null;
  dismissed: boolean;
  migrateToCloud: () => Promise<void>;
  dismiss: () => void;
}

export function getWorkspaceStorageKey(): string {
  return isDemoMode() ? DEMO_STORAGE_KEY : STORAGE_KEY;
}

export function hasActiveSessionCookie(): boolean {
  return typeof document !== 'undefined' && SESSION_COOKIE_RE.test(document.cookie);
}

export function readLocalWorkspaceState(): AutopilotWorkspaceState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(getWorkspaceStorageKey());
    if (!raw) return null;
    const parsed = AutopilotWorkspaceStateSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch { return null; }
}

export function writeLocalWorkspaceState(next: AutopilotWorkspaceState): boolean {
  if (typeof window === 'undefined') return false;
  try {
    window.localStorage.setItem(getWorkspaceStorageKey(), JSON.stringify(next));
    return true;
  } catch {
    return false;
  }
}

export async function fetchCloudWorkspaceState(): Promise<AutopilotWorkspaceState | null> {
  if (!isCloudSyncEnabled() || !hasActiveSessionCookie()) return null;
  try {
    const res = await fetch('/api/v1/autopilot/state', { method: 'GET', cache: 'no-store' });
    if (!res.ok) return null;
    const json = (await res.json()) as { ok?: boolean; persistence?: string; data?: unknown };
    if (!json.ok || json.persistence !== 'postgres') return null;
    const parsed = AutopilotWorkspaceStateSchema.safeParse(json.data);
    return parsed.success ? parsed.data : null;
  } catch { return null; }
}

export async function pushCloudWorkspaceState(
  state: AutopilotWorkspaceState,
): Promise<PushCloudSyncResult> {
  if (!isCloudSyncEnabled()) return { ok: false, persistence: 'local_workspace' };
  try {
    const res = await fetch('/api/v1/autopilot/state', {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(state),
    });
    if (!res.ok) return { ok: false, persistence: 'local_workspace' };
    const json = (await res.json()) as { ok?: boolean; persistence?: string };
    const persistence = json.persistence === 'postgres' ? 'postgres' : 'local_workspace';
    return { ok: Boolean(json.ok), persistence };
  } catch { return { ok: false, persistence: 'local_workspace' }; }
}

export function useCloudWorkspaceSync(state: AutopilotWorkspaceState): CloudWorkspaceSyncHandle {
  const [signedIn, setSignedIn] = useState(false);
  const [hasLocalToMigrate, setHasLocalToMigrate] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const active = isCloudSyncEnabled() && hasActiveSessionCookie();
    setSignedIn(active);
    setHasLocalToMigrate(active && readLocalWorkspaceState() !== null);
  }, []);

  const migrateToCloud = useCallback(async (): Promise<void> => {
    setSyncing(true);
    const result = await pushCloudWorkspaceState(state);
    setSyncing(false);
    if (result.ok && result.persistence === 'postgres') {
      setHasLocalToMigrate(false);
      setSyncMessage('Local workspace migrated to Cloud Postgres.');
      return;
    }
    setSyncMessage(
      result.ok
        ? 'Saved locally — cloud database is unavailable in preview.'
        : 'Could not reach cloud sync — local workspace remains safe.',
    );
  }, [state]);

  const dismiss = useCallback((): void => { setDismissed(true); }, []);
  return { signedIn, hasLocalToMigrate, syncing, syncMessage, dismissed, migrateToCloud, dismiss };
}

function renderBannerActions(sync: CloudWorkspaceSyncHandle): ReactElement {
  return createElement(
    'div',
    { className: 'flex items-center gap-2' },
    sync.hasLocalToMigrate
      ? createElement(
          'button',
          {
            type: 'button',
            disabled: sync.syncing,
            onClick: () => void sync.migrateToCloud(),
            className: 'rounded-md bg-cobalt-btn px-3 py-1.5 text-xs font-semibold text-ink-on-cobalt transition-colors hover:bg-cobalt-hover disabled:opacity-50',
          },
          sync.syncing ? 'Migrating...' : 'Migrate Local Workspace to Cloud',
        )
      : null,
    createElement(
      'button',
      {
        type: 'button',
        onClick: sync.dismiss,
        className: 'rounded-md border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-ink-secondary hover:text-ink',
      },
      'Dismiss',
    ),
  );
}

export function CloudSyncBanner({ state }: { state: AutopilotWorkspaceState }): ReactElement | null {
  const sync = useCloudWorkspaceSync(state);
  if (!sync.signedIn || sync.dismissed) return null;
  if (!sync.hasLocalToMigrate && !sync.syncMessage) return null;
  const label = sync.syncMessage
    ?? 'Local workspace detected. Sync your Base CV, Role Loops, and applications to Cloud Postgres.';
  return createElement(
    'div',
    {
      role: 'region',
      'aria-label': 'Cloud workspace sync',
      className: 'flex flex-wrap items-center justify-between gap-2 border-b border-cobalt-border bg-cobalt-tint px-4 py-2 text-xs text-ink md:px-6',
    },
    createElement('span', { className: 'font-medium text-ink' }, label),
    renderBannerActions(sync),
  );
}
