'use client';

import type { AutopilotGlobalSettings } from '@ja/core/types';
import { Check, Copy, Plus, RotateCcw, Shield, X } from 'lucide-react';
import Link from 'next/link';
import { useState, type FormEvent, type ReactElement } from 'react';
import { useAutopilot } from '../../lib/autopilot/autopilot-provider';

function GuardrailSliders({ settings, onUpdate }: { settings: AutopilotGlobalSettings; onUpdate: (patch: Partial<AutopilotGlobalSettings>) => void }): ReactElement {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <label className="space-y-1.5 rounded-xl border border-border bg-canvas p-3.5 text-xs font-medium text-ink-secondary">
        <div className="flex items-center justify-between">
          <span>Daily Application Cap</span>
          <bdi dir="ltr" className="tabular-telemetry font-semibold text-ink">{settings.dailyApplicationCap} / day</bdi>
        </div>
        <input type="range" min={1} max={30} value={settings.dailyApplicationCap} onChange={(e) => onUpdate({ dailyApplicationCap: Number(e.target.value) })} className="w-full accent-cobalt" />
      </label>
      <label className="space-y-1.5 rounded-xl border border-border bg-canvas p-3.5 text-xs font-medium text-ink-secondary">
        <div className="flex items-center justify-between">
          <span>Dream-Role Hold Threshold</span>
          <bdi dir="ltr" className="tabular-telemetry font-semibold text-ink">{settings.dreamRoleThreshold}%+</bdi>
        </div>
        <input type="range" min={80} max={99} value={settings.dreamRoleThreshold} onChange={(e) => onUpdate({ dreamRoleThreshold: Number(e.target.value) })} className="w-full accent-cobalt" />
      </label>
    </div>
  );
}

function BlockedCompaniesEditor({ blocked, onUpdate }: { blocked: readonly string[]; onUpdate: (next: string[]) => void }): ReactElement {
  const [company, setCompany] = useState('');
  function handleAdd(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const cleaned = company.trim();
    if (cleaned && !blocked.some((c) => c.toLowerCase() === cleaned.toLowerCase())) onUpdate([...blocked, cleaned]);
    setCompany('');
  }
  return (
    <div className="space-y-2.5">
      <span className="text-xs font-medium text-ink-secondary">Blocked Companies (Never Apply)</span>
      <div className="flex flex-wrap gap-1.5">
        {blocked.length === 0 ? (
          <p className="text-xs text-ink-tertiary">No excluded employers yet.</p>
        ) : (
          blocked.map((name) => (
            <span key={name} className="inline-flex items-center gap-1 rounded-md border border-border bg-canvas px-2.5 py-1 text-xs text-ink">
              <span>{name}</span>
              <button type="button" aria-label={`Unblock ${name}`} onClick={() => onUpdate(blocked.filter((c) => c !== name))} className="text-ink-tertiary hover:text-crimson"><X className="h-3 w-3" aria-hidden="true" /></button>
            </span>
          ))
        )}
      </div>
      <form onSubmit={handleAdd} className="flex gap-2">
        <input type="text" value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Add current or excluded employer..." aria-label="Add blocked company" className="flex-1 rounded-lg border border-border bg-canvas px-3 py-1.5 text-xs text-ink" />
        <button type="submit" className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface-subtle px-3 py-1.5 text-xs font-medium text-ink hover:border-border-strong"><Plus className="h-3.5 w-3.5" aria-hidden="true" /><span>Exclude</span></button>
      </form>
    </div>
  );
}

function TrackingEmailBox({ email }: { email: string }): ReactElement {
  const [copied, setCopied] = useState(false);
  async function copyEmail(): Promise<void> {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }
  if (!email.trim()) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-canvas p-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-ink-secondary">Auto-Tracking Forwarding Email</p>
          <p className="text-xs text-ink-tertiary">Not provisioned yet — sign in to generate your private forwarding inbox.</p>
        </div>
        <Link href="/login" className="inline-flex items-center rounded-lg border border-border bg-surface-subtle px-2.5 py-1.5 text-xs font-medium text-ink hover:border-border-strong">
          Sign in
        </Link>
      </div>
    );
  }
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-canvas p-3">
      <div className="min-w-0">
        <p className="text-xs font-medium text-ink-secondary">Auto-Tracking Forwarding Email</p>
        <p className="truncate font-mono text-xs text-ink">{email}</p>
      </div>
      <button type="button" onClick={() => void copyEmail()} className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface-subtle px-2.5 py-1.5 text-xs font-medium text-ink">
        {copied ? <Check className="h-3.5 w-3.5 text-emerald" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
        <span>{copied ? 'Copied' : 'Copy'}</span>
      </button>
    </div>
  );
}

function PlanAndResetBar({ onReset }: { onReset: () => void }): ReactElement {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-2 text-xs">
        <span className="rounded-full border border-border bg-surface-subtle px-2.5 py-1 font-medium text-ink-secondary">Free Explorer · Local Workspace</span>
        <Link href="/billing" className="font-medium text-cobalt hover:underline">Manage Plan</Link>
      </div>
      <button type="button" onClick={onReset} className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface-subtle px-3 py-1.5 text-xs font-medium text-ink-secondary hover:text-ink">
        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /><span>Clear Local Workspace</span>
      </button>
    </div>
  );
}

export function AutopilotGuardrailsCard(): ReactElement {
  const { state, toggleMasterAutopilot, updateSettings, resetDemoWorkspace } = useAutopilot();
  const { settings } = state;

  return (
    <section aria-label="Autopilot Guardrails" className="space-y-5 rounded-2xl border border-border bg-surface p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Shield className="h-4 w-4 text-cobalt" aria-hidden="true" />
          <h2 className="font-sans text-base font-semibold text-ink">Autopilot Guardrails &amp; Tracking</h2>
        </div>
        <button type="button" role="switch" aria-checked={settings.masterAutopilotEnabled} onClick={toggleMasterAutopilot} className={`rounded-full px-3 py-1 text-xs font-semibold ${settings.masterAutopilotEnabled ? 'bg-emerald-tint text-emerald' : 'bg-surface-subtle text-ink-secondary'}`}>
          {settings.masterAutopilotEnabled ? '● Master Autopilot ON' : 'Master Autopilot Paused'}
        </button>
      </div>
      <GuardrailSliders settings={settings} onUpdate={updateSettings} />
      <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-border bg-canvas p-3.5 text-xs font-medium text-ink">
        <span>Pause cleanly for 1-click sign-off on CAPTCHA, login walls, or Workday portals</span>
        <input type="checkbox" checked={settings.pauseOnCaptchaOrLogin} onChange={(e) => updateSettings({ pauseOnCaptchaOrLogin: e.target.checked })} className="h-4 w-4 accent-cobalt" />
      </label>
      <BlockedCompaniesEditor blocked={settings.blockedCompanies} onUpdate={(blockedCompanies) => updateSettings({ blockedCompanies })} />
      <div className="space-y-3 border-t border-border pt-4">
        <TrackingEmailBox email={settings.inboundTrackingEmail} />
        <PlanAndResetBar onReset={resetDemoWorkspace} />
      </div>
    </section>
  );
}
