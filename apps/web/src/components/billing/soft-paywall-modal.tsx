'use client';

import { ArrowRight, Check, Copy, Printer, RefreshCw, X } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef, useState, type ReactElement } from 'react';
import { useOptionalEntitlement, type PaywallContext, type PaywallReason } from '../../lib/billing/entitlement-provider';

export interface SoftPaywallModalProps {
  readonly open?: boolean | undefined;
  readonly context?: PaywallContext | null | undefined;
  readonly onClose?: (() => void) | undefined;
}

interface CopySpec {
  readonly title: string;
  readonly badge: string;
  readonly description: string;
  readonly showSignIn: boolean;
  readonly showSwapLoop: boolean;
}

const REASON_COPY: Record<PaywallReason, (ctx: PaywallContext) => CopySpec> = {
  guest_signin_required: (ctx) => {
    const used = ctx.used ?? 0;
    const limit = ctx.limit ?? 3;
    const left = Math.max(0, limit - used);
    return {
      title: 'All 3 free exports unlocked — save to your account',
      badge: `${used} of ${limit} free exports used (${left} left)`,
      description: 'Enjoy all 3 watermark-free combined CV and Cover Letter exports in Local Workspace. Create a free account anytime to sync across devices.',
      showSignIn: true, showSwapLoop: false,
    };
  },
  download_quota_exceeded: (ctx) => {
    const used = ctx.used ?? 3;
    const limit = ctx.limit ?? 3;
    const left = Math.max(0, limit - used);
    return {
      title: `${used}/${limit} free watermark-free exports used`,
      badge: `${used} of ${limit} free exports used (${left} left)`,
      description: 'Your 3 combined CV and Cover Letter exports on Free Explorer are complete. Upgrade for more exports, or keep using free text, JSON, and print forever.',
      showSignIn: false, showSwapLoop: false,
    };
  },
  profile_limit_exceeded: (ctx) => ({
    title: '2/2 free Role Profiles active',
    badge: `${ctx.used ?? 2}/${ctx.limit ?? 2} Profiles`,
    description: 'Free Explorer supports up to 2 distinct Role Profiles. Upgrade to manage 3 to 5 profiles, or edit an existing Role Loop.',
    showSignIn: false, showSwapLoop: true,
  }),
  active_loop_limit: () => ({
    title: '1 active Autopilot loop limit reached',
    badge: 'Free Explorer Cap',
    description: 'Free Explorer runs 1 active Autopilot loop at a time. Upgrade for parallel loops, or swap your active loop for free.',
    showSignIn: false, showSwapLoop: true,
  }),
  autopilot_trial_expired: () => ({
    title: 'Your 7-day Autopilot trial has ended',
    badge: 'Trial Ended',
    description: 'Your Base CV studio, live paper preview, ATS X-Ray, job board, and manual tracker stay free forever. Upgrade to resume automated loop cycles.',
    showSignIn: false, showSwapLoop: false,
  }),
  ai_quota_exceeded: () => ({
    title: 'Monthly AI polish limit reached',
    badge: 'AI Cap Reached',
    description: 'Deterministic fact-locked tailoring, manual editing, and ATS X-Ray remain unlimited. Upgrade for higher monthly AI normalization and polish limits.',
    showSignIn: false, showSwapLoop: false,
  }),
};

function useModalDialogFocus(isOpen: boolean, onClose: () => void, closeBtnRef: React.RefObject<HTMLButtonElement | null>): void {
  const prevFocusRef = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (!isOpen) return;
    prevFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeBtnRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      prevFocusRef.current?.focus();
    };
  }, [isOpen, onClose, closeBtnRef]);
}

async function startUpgradeCheckout(planId: 'starter_monthly' | 'sprint_30d'): Promise<void> {
  try {
    const res = await fetch('/api/v1/billing/checkout', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ plan_id: planId, provider: 'stripe' }),
    });
    if (res.ok) {
      const data = (await res.json()) as { live?: boolean; url?: string };
      if (data.live && data.url) { window.location.assign(data.url); return; }
    }
  } catch { /* fall back to billing page */ }
  window.location.assign(`/billing?plan=${planId}`);
}

function SignInUnlockBlock({ onClose }: { onClose: () => void }): ReactElement {
  return (
    <div className="space-y-1.5">
      <Link
        href="/login?next=/studio&reason=unlock-exports"
        onClick={onClose}
        className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-cobalt-btn px-4 py-2.5 text-sm font-semibold text-ink-on-cobalt transition-colors hover:bg-cobalt-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt"
      >
        <span>Sign in free to save &amp; sync exports</span>
        <ArrowRight className="size-4" aria-hidden="true" />
      </Link>
      <div className="flex flex-col items-center gap-1 pt-0.5 text-center">
        <Link
          href="/signup?next=/studio&reason=unlock-exports"
          onClick={onClose}
          className="text-xs font-semibold text-cobalt hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt"
        >
          New here? Create free account
        </Link>
        <p className="text-[11px] text-ink-secondary">
          Your uploaded CV &amp; Studio edits stay saved locally while you sign in.
        </p>
      </div>
    </div>
  );
}

function UpgradeOffers({ showSignIn, onClose }: { showSignIn: boolean; onClose: () => void }): ReactElement {
  const [busyPlan, setBusyPlan] = useState<string | null>(null);
  const pick = (planId: 'starter_monthly' | 'sprint_30d'): void => {
    setBusyPlan(planId);
    void startUpgradeCheckout(planId).finally(() => setBusyPlan(null));
  };
  return (
    <div className="space-y-2.5">
      {showSignIn ? <SignInUnlockBlock onClose={onClose} /> : null}
      <div className="grid gap-2.5 sm:grid-cols-2">
        <button type="button" disabled={busyPlan !== null} onClick={() => pick('starter_monthly')} className="flex flex-col items-start rounded-lg border border-border-strong bg-canvas p-3 text-start transition-colors hover:border-cobalt focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt disabled:opacity-50">
          <span className="text-xs font-semibold text-ink">Starter · $12/mo</span>
          <span className="mt-0.5 text-[11px] text-ink-secondary">50 exports, 3 profiles · 1-click cancel</span>
        </button>
        <button type="button" disabled={busyPlan !== null} onClick={() => pick('sprint_30d')} className="flex flex-col items-start rounded-lg border border-cobalt bg-cobalt-tint/50 p-3 text-start transition-colors hover:bg-cobalt-tint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt disabled:opacity-50">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-cobalt">
            <span>Sprint 30d · $39</span>
            <span className="rounded bg-emerald-tint px-1.5 py-0.5 text-[10px] font-medium text-emerald">Zero Auto-Renew</span>
          </span>
          <span className="mt-0.5 text-[11px] text-ink-secondary">120 exports, 5 parallel loops, 30 days</span>
        </button>
      </div>
    </div>
  );
}

function dispatchFreeEscape(action: 'copy_plain_text' | 'browser_print' | 'copy_json' | 'swap_loop', onFreeEscape: (() => void) | undefined, onClose: () => void): void {
  if (action === 'browser_print') window.print();
  if (onFreeEscape && (action === 'swap_loop' || action === 'copy_plain_text')) onFreeEscape();
  window.dispatchEvent(new CustomEvent('ja:free-escape', { detail: { action } }));
  onClose();
}

function FreeEscapeHatches({ showSwapLoop, onFreeEscape, onClose }: { showSwapLoop: boolean; onFreeEscape?: (() => void) | undefined; onClose: () => void }): ReactElement {
  const chip = 'inline-flex items-center gap-1.5 rounded-md border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-ink-secondary transition-colors hover:border-border-strong hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt';
  return (
    <div className="rounded-lg border border-border bg-surface-subtle p-3">
      <p className="text-xs font-semibold text-ink-secondary">Always Free Alternatives</p>
      <div className="mt-2 flex flex-wrap gap-2">
        <button type="button" onClick={() => dispatchFreeEscape('copy_plain_text', onFreeEscape, onClose)} className={chip}><Copy className="size-3.5" aria-hidden="true" /><span>Copy Plain Text Free</span></button>
        <button type="button" onClick={() => dispatchFreeEscape('browser_print', onFreeEscape, onClose)} className={chip}><Printer className="size-3.5" aria-hidden="true" /><span>Print Free</span></button>
        <button type="button" onClick={() => dispatchFreeEscape('copy_json', onFreeEscape, onClose)} className={chip}><Check className="size-3.5" aria-hidden="true" /><span>Copy JSON Free</span></button>
        {showSwapLoop ? <Link href="/autopilot" onClick={() => dispatchFreeEscape('swap_loop', onFreeEscape, onClose)} className={chip}><RefreshCw className="size-3.5" aria-hidden="true" /><span>Swap Active Loop Free</span></Link> : null}
      </div>
    </div>
  );
}

export function SoftPaywallModal({ open, context, onClose }: SoftPaywallModalProps): ReactElement | null {
  const entitlement = useOptionalEntitlement();
  const activeContext = context !== undefined ? context : entitlement?.paywall ?? null;
  const isOpen = open !== undefined ? open && activeContext !== null : activeContext !== null;
  const handleClose = onClose ?? entitlement?.closePaywall ?? ((): void => {});
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  useModalDialogFocus(isOpen, handleClose, closeBtnRef);

  if (!isOpen || !activeContext) return null;
  const copy = REASON_COPY[activeContext.reason](activeContext);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-canvas/80 p-4 backdrop-blur-sm" onPointerDown={(e) => { if (e.target === e.currentTarget) handleClose(); }}>
      <div role="dialog" aria-modal="true" aria-labelledby="soft-paywall-title" className="w-full max-w-lg rounded-xl border border-border-strong bg-surface p-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-border pb-3">
          <div>
            <span className="inline-block rounded-full border border-border bg-surface-subtle px-2.5 py-0.5 text-[11px] font-medium text-ink-secondary">{copy.badge}</span>
            <h2 id="soft-paywall-title" className="mt-1.5 font-serif text-xl font-semibold tracking-tight text-ink">{copy.title}</h2>
          </div>
          <button ref={closeBtnRef} type="button" onClick={handleClose} aria-label="Close upgrade options" className="rounded-md p-1.5 text-ink-secondary hover:bg-surface-subtle hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt">
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>
        <div className="mt-4 space-y-4">
          <p className="text-sm leading-relaxed text-ink-secondary">{copy.description}</p>
          <UpgradeOffers showSignIn={copy.showSignIn} onClose={handleClose} />
          <FreeEscapeHatches showSwapLoop={copy.showSwapLoop} onFreeEscape={activeContext.onFreeEscape} onClose={handleClose} />
        </div>
      </div>
    </div>
  );
}
