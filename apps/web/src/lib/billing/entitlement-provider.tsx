'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react';
import type { EntitlementSnapshot } from './entitlement-types';
import { getPlan } from './plans';

export type PaywallReason =
  | 'guest_signin_required'
  | 'download_quota_exceeded'
  | 'profile_limit_exceeded'
  | 'active_loop_limit'
  | 'autopilot_trial_expired'
  | 'ai_quota_exceeded';

export interface PaywallContext {
  readonly reason: PaywallReason;
  readonly used?: number | undefined;
  readonly limit?: number | undefined;
  readonly trialEndsAt?: string | null | undefined;
  readonly freeAlternatives?: readonly string[] | undefined;
  readonly sourceAction?: string | undefined;
  readonly onFreeEscape?: (() => void) | undefined;
}

export interface EntitlementContextValue {
  readonly entitlement: EntitlementSnapshot | null;
  readonly snapshot: EntitlementSnapshot;
  readonly isAuthenticated: boolean;
  readonly loading: boolean;
  readonly paywall: PaywallContext | null;
  readonly refreshEntitlement: () => Promise<void>;
  readonly openPaywall: (ctx: PaywallContext) => void;
  readonly closePaywall: () => void;
  readonly handleQuotaError: (
    res: Response,
    extras?: { readonly onFreeEscape?: () => void; readonly sourceAction?: string },
  ) => Promise<boolean>;
}

const EntitlementContext = createContext<EntitlementContextValue | null>(null);

function createFallbackSnapshot(): EntitlementSnapshot {
  const free = getPlan('aim_free');
  return {
    userId: '', plan: 'aim_free', planId: 'aim_free', active: true, expiresAt: null, purchasedAt: null,
    autoRenew: false, paused: false, provider: null, subscriptionId: null,
    downloadsUsed: 0, downloadsLimit: free.downloadsLimit, downloadsRemaining: free.downloadsLimit,
    roleProfilesUsed: 0, roleProfilesLimit: free.roleProfilesLimit, activeLoopsLimit: free.activeLoopsLimit,
    trialStartedAt: null, trialEndsAt: null, trialDaysRemaining: free.autopilotTrialDays,
    aiNormalizeUsed: 0, aiNormalizeLimit: free.aiNormalizeLimit, aiNormalizeRemaining: free.aiNormalizeLimit,
    aiPolishUsed: 0, aiPolishLimit: free.aiPolishLimit, aiPolishRemaining: free.aiPolishLimit,
    tailoredCvsUsed: 0, tailoredCvsLimit: free.tailoredCvsPerMonth,
  };
}

function mapErrorCodeToReason(status: number, errorCode?: string): PaywallReason {
  if (status === 401 || errorCode === 'AUTH_REQUIRED_FOR_MORE_EXPORTS') return 'guest_signin_required';
  if (errorCode === 'ROLE_PROFILE_LIMIT_EXCEEDED') return 'profile_limit_exceeded';
  if (errorCode === 'ACTIVE_LOOP_LIMIT_EXCEEDED') return 'active_loop_limit';
  if (errorCode === 'AUTOPILOT_TRIAL_EXPIRED') return 'autopilot_trial_expired';
  if (errorCode === 'AI_QUOTA_EXCEEDED') return 'ai_quota_exceeded';
  return 'download_quota_exceeded';
}

interface QuotaEventDetail {
  readonly status?: number;
  readonly reason?: PaywallReason;
  readonly error?: string;
  readonly used?: number;
  readonly limit?: number;
  readonly trialEndsAt?: string | null;
  readonly freeAlternatives?: readonly string[];
  readonly sourceAction?: string;
  readonly onFreeEscape?: () => void;
}

function normalizeQuotaEvent(detail: unknown): PaywallContext {
  const d = (typeof detail === 'object' && detail !== null ? detail : {}) as QuotaEventDetail;
  const reason = d.reason ?? mapErrorCodeToReason(d.status ?? 402, d.error);
  return {
    reason,
    ...(d.used !== undefined ? { used: d.used } : {}),
    ...(d.limit !== undefined ? { limit: d.limit } : {}),
    ...(d.trialEndsAt !== undefined ? { trialEndsAt: d.trialEndsAt } : {}),
    ...(d.freeAlternatives ? { freeAlternatives: d.freeAlternatives } : {}),
    ...(d.sourceAction ? { sourceAction: d.sourceAction } : {}),
    ...(d.onFreeEscape ? { onFreeEscape: d.onFreeEscape } : {}),
  };
}

async function fetchEntitlementSnapshot(): Promise<{ snapshot: EntitlementSnapshot | null; authenticated: boolean }> {
  try {
    const res = await fetch('/api/v1/billing/entitlement', { cache: 'no-store' });
    if (!res.ok) return { snapshot: null, authenticated: false };
    const json = (await res.json()) as { entitlement?: EntitlementSnapshot };
    return json.entitlement ? { snapshot: json.entitlement, authenticated: true } : { snapshot: null, authenticated: false };
  } catch {
    return { snapshot: null, authenticated: false };
  }
}

function useEntitlementEvents(setPaywall: (ctx: PaywallContext) => void, refreshEntitlement: () => Promise<void>): void {
  useEffect(() => {
    void refreshEntitlement();
  }, [refreshEntitlement]);
  useEffect(() => {
    const onQuotaBlocked = (event: Event): void => setPaywall(normalizeQuotaEvent((event as CustomEvent<unknown>).detail));
    const onRefresh = (): void => { void refreshEntitlement(); };
    window.addEventListener('ja:quota-blocked', onQuotaBlocked);
    window.addEventListener('ja:entitlement-refresh', onRefresh);
    return () => {
      window.removeEventListener('ja:quota-blocked', onQuotaBlocked);
      window.removeEventListener('ja:entitlement-refresh', onRefresh);
    };
  }, [setPaywall, refreshEntitlement]);
}

export function EntitlementProvider({ children }: { children: ReactNode }): ReactElement {
  const [entitlement, setEntitlement] = useState<EntitlementSnapshot | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);
  const [paywall, setPaywall] = useState<PaywallContext | null>(null);

  const refreshEntitlement = useCallback(async (): Promise<void> => {
    const res = await fetchEntitlementSnapshot();
    setEntitlement(res.snapshot);
    setIsAuthenticated(res.authenticated);
    setLoading(false);
  }, []);
  useEntitlementEvents(setPaywall, refreshEntitlement);

  const openPaywall = useCallback((ctx: PaywallContext): void => setPaywall(ctx), []);
  const closePaywall = useCallback((): void => setPaywall(null), []);
  const handleQuotaError = useCallback(async (res: Response, extras?: { readonly onFreeEscape?: () => void; readonly sourceAction?: string }): Promise<boolean> => {
    if (res.status !== 401 && res.status !== 402) return false;
    const body = (await res.clone().json().catch(() => null)) as QuotaEventDetail | null;
    setPaywall(normalizeQuotaEvent({ ...(body ?? {}), status: res.status, ...extras }));
    return true;
  }, []);

  const fallback = useMemo(() => createFallbackSnapshot(), []);
  const value = useMemo<EntitlementContextValue>(() => ({
    entitlement, snapshot: entitlement ?? fallback, isAuthenticated, loading, paywall, refreshEntitlement, openPaywall, closePaywall, handleQuotaError,
  }), [entitlement, fallback, isAuthenticated, loading, paywall, refreshEntitlement, openPaywall, closePaywall, handleQuotaError]);

  return <EntitlementContext.Provider value={value}>{children}</EntitlementContext.Provider>;
}

export function useOptionalEntitlement(): EntitlementContextValue | null {
  return useContext(EntitlementContext);
}

export function useEntitlement(): EntitlementContextValue {
  const ctx = useContext(EntitlementContext);
  if (!ctx) throw new Error('useEntitlement must be used inside EntitlementProvider');
  return ctx;
}
