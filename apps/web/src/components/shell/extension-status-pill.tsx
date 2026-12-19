'use client';

import { ArrowUpRight, ChevronDown, Puzzle, Settings, X } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState, type ReactElement } from 'react';

interface HandshakeState {
  connected: boolean;
  version: string;
  supportedAtsCount: number;
}

const PING_TIMEOUT_MS = 800;

function useExtensionHandshake(): HandshakeState {
  const [status, setStatus] = useState<HandshakeState>({ connected: false, version: '0.1.0', supportedAtsCount: 112 });

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const nonce = `ja-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
    const origin = window.location.origin;
    const onMessage = (event: MessageEvent): void => {
      if (origin && origin !== 'null' && event.origin !== origin) return;
      const data = event.data as Record<string, unknown> | null;
      if (!data || data.type !== 'JA_EXTENSION_PONG' || data.nonce !== nonce) return;
      setStatus({
        connected: true,
        version: typeof data.version === 'string' ? data.version : '0.1.0',
        supportedAtsCount: typeof data.supportedAtsCount === 'number' ? data.supportedAtsCount : 112,
      });
      window.removeEventListener('message', onMessage);
    };
    window.addEventListener('message', onMessage);
    const timer = window.setTimeout(() => window.removeEventListener('message', onMessage), PING_TIMEOUT_MS);
    try {
      window.postMessage({ type: 'JA_EXTENSION_PING', nonce }, origin && origin !== 'null' ? origin : '*');
    } catch {
      /* ignore cross-origin test harness */
    }
    return (): void => {
      window.clearTimeout(timer);
      window.removeEventListener('message', onMessage);
    };
  }, []);

  return status;
}

function BetaInstallSteps(): ReactElement {
  return (
    <div className="mt-2.5 rounded-lg border border-border bg-canvas p-2.5 text-[11px] text-ink-secondary">
      <p className="font-semibold text-ink">Chrome Quick-Fill Extension (Beta Unpacked)</p>
      <ol className="mt-1.5 list-inside list-decimal space-y-1">
        <li>Open <code className="font-mono text-ink">chrome://extensions</code> in Chrome.</li>
        <li>Toggle <strong className="font-semibold text-ink">Developer mode</strong> on.</li>
        <li>Click <strong className="font-semibold text-ink">Load unpacked</strong> and pick <code className="font-mono text-ink">apps/extension/.output/chrome-mv3</code>.</li>
      </ol>
    </div>
  );
}

function StatusPopover({ status, onClose }: { status: HandshakeState; onClose: () => void }): ReactElement {
  const openGuidedPreview = (): void => {
    onClose();
    if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('ja:open-guided-apply'));
  };

  return (
    <div role="dialog" aria-label="Extension and Guided Apply details" className="absolute end-0 top-11 z-40 w-80 rounded-xl border border-border bg-surface p-4 text-start shadow-xl">
      <div className="flex items-start justify-between gap-2">
        <span className="flex items-center gap-2 text-xs font-semibold text-ink">
          <Puzzle className="size-3.5 text-cobalt" aria-hidden="true" />
          {status.connected ? `Chrome Quick-Fill Extension · v${status.version}` : 'Guided Apply Mode (Human-Confirmed)'}
        </span>
        <button type="button" onClick={onClose} aria-label="Close extension info" className="rounded p-0.5 text-ink-tertiary hover:text-ink">
          <X className="size-3.5" aria-hidden="true" />
        </button>
      </div>
      <p className="mt-2 text-xs leading-relaxed text-ink-secondary">
        {status.connected
          ? `Chrome Quick-Fill Extension is active across ${status.supportedAtsCount} ATS adapters. You always review and click Submit.`
          : 'Built-in Guided Apply Mode (Human-Confirmed) gives you 1-click PDF download, Answer Vault copy, and employer form launch with zero auto-submit.'}
      </p>
      {!status.connected ? <BetaInstallSteps /> : null}
      <div className="mt-3 grid gap-2">
        <button type="button" onClick={openGuidedPreview} className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-cobalt-btn px-3 py-2 text-xs font-semibold text-ink-on-cobalt transition-colors hover:bg-cobalt-hover">
          <span>Open Guided Apply Kit</span>
          <ArrowUpRight className="size-3.5" aria-hidden="true" />
        </button>
        <Link href="/settings" onClick={onClose} className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-border bg-surface-subtle px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:border-border-strong">
          <Settings className="size-3.5" aria-hidden="true" />
          <span>Email Digest Setup in Settings</span>
        </Link>
      </div>
    </div>
  );
}

export function ExtensionStatusPill(): ReactElement {
  const status = useExtensionHandshake();
  const [open, setOpen] = useState(false);
  const pillStyle = status.connected
    ? 'border-emerald/30 bg-emerald-tint text-emerald'
    : 'border-border-strong bg-surface text-ink hover:bg-surface-subtle';

  return (
    <div className="relative">
      <button type="button" onClick={() => setOpen((prev) => !prev)} aria-expanded={open} className={`inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 text-xs font-medium transition-colors ${pillStyle}`}>
        <Puzzle className="size-3.5 shrink-0" aria-hidden="true" />
        <span>{status.connected ? 'Companion Connected' : 'Guided Apply Mode'}</span>
        <ChevronDown className="size-3 opacity-70" aria-hidden="true" />
      </button>
      {open ? <StatusPopover status={status} onClose={() => setOpen(false)} /> : null}
    </div>
  );
}
