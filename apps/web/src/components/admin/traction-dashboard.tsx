'use client';

import { Check, Copy, RefreshCw, ShieldCheck, Star } from 'lucide-react';
import { useCallback, useEffect, useState, type ReactElement } from 'react';
import {
  TELEMETRY_EVENTS,
  type BetaFeedbackEntry,
  type BetterThanOriginal,
  type SystemReadiness,
  type TelemetryEventName,
  type TractionApiResponse,
  type TractionSnapshot,
} from '../../lib/telemetry/types';

const READINESS_ITEMS: readonly { key: keyof SystemReadiness; label: string }[] = [
  { key: 'database', label: 'Postgres DB' },
  { key: 'openrouter', label: 'OpenRouter AI' },
  { key: 'resend', label: 'Resend Email' },
  { key: 'stripe', label: 'Stripe' },
  { key: 'razorpay', label: 'Razorpay' },
  { key: 'cronSecret', label: 'Daily Cron Secret' },
  { key: 'rendercvSandbox', label: 'RenderCV Sandbox' },
  { key: 'betterAuth', label: 'Better Auth' },
];

const EVENT_LABELS: Record<TelemetryEventName, string> = {
  cv_uploaded: 'CVs Uploaded',
  cv_parsed_ok: 'CVs Parsed Successfully',
  export_pdf: 'Tailored PDF Exports',
  export_docx: 'Tailored DOCX Exports',
  export_cover_letter: 'Cover Letter Exports',
  guided_apply_opened: 'Guided Apply Opened',
  packet_prepared: 'Packets Prepared',
  submission_recorded: 'Submissions Recorded (Self-Reported)',
  application_submitted: 'Guided Applications Submitted',
  paywall_hit: 'Paywall Prompts Shown',
  signup_completed: 'Signups Completed',
  beta_feedback_submitted: 'Beta PMF Pulses Submitted',
};

const PMF_BADGES: Record<BetterThanOriginal, { label: string; cls: string }> = {
  yes: { label: 'Better: Yes', cls: 'border-emerald-border bg-emerald-tint text-emerald' },
  close: { label: 'Better: Close', cls: 'border-cobalt-border bg-cobalt-tint text-cobalt' },
  not_yet: { label: 'Better: Not yet', cls: 'border-amber-border bg-amber-tint text-amber' },
};

function ReadinessSection({ readiness }: { readiness: SystemReadiness }): ReactElement {
  const configuredCount = READINESS_ITEMS.filter((item) => readiness[item.key]).length;
  return (
    <section aria-labelledby="readiness-heading" className="rounded-xl border border-border bg-surface p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ShieldCheck className="size-4 text-cobalt" aria-hidden="true" />
          <h2 id="readiness-heading" className="text-sm font-semibold text-ink">
            Production Readiness Matrix
          </h2>
        </div>
        <span className="tabular-telemetry text-xs text-ink-secondary">
          {configuredCount}/{READINESS_ITEMS.length} configured
        </span>
      </div>
      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        {READINESS_ITEMS.map((item) => {
          const ok = readiness[item.key];
          const badgeCls = ok ? 'border-emerald-border bg-emerald-tint text-emerald' : 'border-amber-border bg-amber-tint text-amber';
          return (
            <div key={item.key} className="flex items-center justify-between rounded-lg border border-border bg-surface-subtle px-3 py-2">
              <span className="text-xs font-medium text-ink">{item.label}</span>
              <span className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${badgeCls}`}>
                {ok ? 'Configured' : 'Needs Env Key'}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function KpiGrid({ metrics }: { metrics: TractionSnapshot }): ReactElement {
  const { counts } = metrics;
  const cards = [
    { label: 'CVs Parsed', value: String(counts.cv_parsed_ok), hint: `${counts.cv_uploaded} uploaded · ${metrics.cvUploadToExportPct}% to export` },
    { label: 'Total Exports', value: String(metrics.totalExports), hint: `${counts.export_pdf} PDF · ${counts.export_docx} DOCX · ${counts.export_cover_letter} Cover` },
    { label: 'Guided Applications', value: String(counts.application_submitted), hint: `${counts.guided_apply_opened} opened · ${metrics.guidedApplyConversionPct}% submit rate` },
    { label: 'Better-than-Original PMF', value: `${metrics.pmfBetterThanOriginalPct}%`, hint: `${metrics.feedbackCount} beta PMF responses` },
    { label: 'Avg Beta Rating', value: `${metrics.avgBetaRating} / 5`, hint: 'Closed beta satisfaction pulse' },
    { label: 'Paywall Hits', value: String(counts.paywall_hit), hint: `${counts.signup_completed} signups completed` },
  ];
  return (
    <section aria-labelledby="kpi-heading" className="space-y-2.5">
      <h2 id="kpi-heading" className="text-sm font-semibold text-ink">Investor KPIs</h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((card) => (
          <div key={card.label} className="rounded-xl border border-border bg-surface p-4">
            <p className="text-xs font-medium text-ink-secondary">{card.label}</p>
            <p className="tabular-telemetry mt-1.5 text-2xl font-semibold tracking-tight text-ink">{card.value}</p>
            <p className="mt-1 text-[11px] text-ink-tertiary">{card.hint}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function FunnelEventsTable({ counts }: { counts: Record<TelemetryEventName, number> }): ReactElement {
  return (
    <section aria-labelledby="funnel-table-heading" className="rounded-xl border border-border bg-surface p-4">
      <h2 id="funnel-table-heading" className="mb-3 text-sm font-semibold text-ink">Funnel Event Counts</h2>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-start text-xs">
          <thead>
            <tr className="border-b border-border text-ink-tertiary">
              <th className="py-2 pe-3 font-medium">Stage</th>
              <th className="py-2 pe-3 font-medium">Event Key</th>
              <th className="py-2 text-end font-medium">Count</th>
            </tr>
          </thead>
          <tbody>
            {TELEMETRY_EVENTS.map((eventKey) => (
              <tr key={eventKey} className="border-b border-border/60 last:border-0">
                <td className="py-2 pe-3 font-medium text-ink">{EVENT_LABELS[eventKey]}</td>
                <td className="py-2 pe-3 font-mono text-[11px] text-ink-secondary">{eventKey}</td>
                <td className="tabular-telemetry py-2 text-end font-semibold text-ink">{counts[eventKey] ?? 0}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function FeedbackCard({ entry }: { entry: BetaFeedbackEntry }): ReactElement {
  const badge = PMF_BADGES[entry.betterThanOriginal];
  const metaParts = [entry.roleCategory, entry.market].filter(Boolean).join(' · ');
  return (
    <li className="rounded-lg border border-border bg-surface-subtle p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-ink">
            <Star className="size-3.5 fill-amber text-amber" aria-hidden="true" />
            <span className="tabular-telemetry">{entry.rating}/5</span>
          </span>
          <span className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${badge.cls}`}>{badge.label}</span>
        </div>
        {metaParts ? <span className="text-[11px] text-ink-secondary">{metaParts}</span> : null}
      </div>
      {entry.note ? <p className="mt-2 text-xs text-ink">&ldquo;{entry.note}&rdquo;</p> : null}
    </li>
  );
}

function RecentFeedbackSection({ entries }: { entries: readonly BetaFeedbackEntry[] }): ReactElement {
  return (
    <section aria-labelledby="feedback-heading" className="rounded-xl border border-border bg-surface p-4">
      <h2 id="feedback-heading" className="mb-3 text-sm font-semibold text-ink">Recent Beta PMF Feedback</h2>
      {entries.length === 0 ? (
        <p className="text-xs text-ink-secondary">
          No beta feedback submitted yet. Use the workspace &ldquo;Beta Feedback&rdquo; button to log a pulse.
        </p>
      ) : (
        <ul className="space-y-2.5">
          {entries.map((entry) => <FeedbackCard key={entry.id} entry={entry} />)}
        </ul>
      )}
    </section>
  );
}

function CockpitActions(props: {
  copied: boolean; loading: boolean; hasData: boolean; onRefresh: () => void; onCopy: () => void;
}): ReactElement {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={props.onRefresh}
        disabled={props.loading}
        className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-border bg-surface px-3 py-1.5 text-xs font-medium text-ink-secondary hover:border-border-strong hover:text-ink disabled:opacity-50"
      >
        <RefreshCw className={`size-3.5 ${props.loading ? 'animate-spin' : ''}`} aria-hidden="true" />
        <span>Refresh</span>
      </button>
      <button
        type="button"
        onClick={props.onCopy}
        disabled={!props.hasData}
        className="inline-flex min-h-9 items-center gap-1.5 rounded-md bg-cobalt-btn px-3.5 py-1.5 text-xs font-semibold text-ink-on-cobalt hover:bg-cobalt-hover disabled:opacity-50"
      >
        {props.copied ? <Check className="size-3.5" aria-hidden="true" /> : <Copy className="size-3.5" aria-hidden="true" />}
        <span>{props.copied ? 'Copied Snapshot JSON' : 'Copy Investor Snapshot JSON'}</span>
      </button>
    </div>
  );
}

function CockpitHeader(props: {
  generatedAt: string | null; copied: boolean; loading: boolean; hasData: boolean; onRefresh: () => void; onCopy: () => void;
}): ReactElement {
  return (
    <header className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
      <div className="space-y-1">
        <p className="text-xs font-medium text-cobalt">V12 Founder &amp; Investor Cockpit</p>
        <h1 className="font-serif text-2xl font-medium tracking-tight text-ink">Readiness &amp; Live Traction</h1>
        <p className="text-xs text-ink-secondary">
          Zero-PII funnel telemetry, PMF pulse ratings, and live environment readiness flags.
          {props.generatedAt ? ` Updated ${props.generatedAt}` : ''}
        </p>
      </div>
      <CockpitActions copied={props.copied} loading={props.loading} hasData={props.hasData} onRefresh={props.onRefresh} onCopy={props.onCopy} />
    </header>
  );
}

async function copySnapshotToClipboard(data: TractionApiResponse): Promise<boolean> {
  if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) return false;
  try {
    await navigator.clipboard.writeText(JSON.stringify(data, null, 2));
    return true;
  } catch {
    return false;
  }
}

function useTractionFeed(initialData?: TractionApiResponse): {
  data: TractionApiResponse | null;
  loading: boolean;
  notice: string | null;
  loadTraction: () => Promise<void>;
} {
  const [data, setData] = useState<TractionApiResponse | null>(initialData ?? null);
  const [loading, setLoading] = useState(!initialData);
  const [notice, setNotice] = useState<string | null>(null);

  const loadTraction = useCallback(async (): Promise<void> => {
    setLoading(true);
    try {
      const res = await fetch('/api/v1/admin/traction', { cache: 'no-store' });
      if (!res.ok) {
        setNotice(initialData ? 'Showing server snapshot (sign in for live client refresh).' : `Failed to load traction metrics (${res.status}).`);
        return;
      }
      const json = (await res.json()) as TractionApiResponse;
      if (json?.ok) {
        setData(json);
        setNotice(null);
      }
    } catch {
      if (!initialData) setNotice('Unable to reach /api/v1/admin/traction.');
    } finally {
      setLoading(false);
    }
  }, [initialData]);

  useEffect(() => {
    void loadTraction();
  }, [loadTraction]);

  return { data, loading, notice, loadTraction };
}

export function TractionDashboard({ initialData }: { initialData?: TractionApiResponse }): ReactElement {
  const { data, loading, notice, loadTraction } = useTractionFeed(initialData);
  const [copied, setCopied] = useState(false);

  const handleCopy = async (): Promise<void> => {
    if (!data || !(await copySnapshotToClipboard(data))) return;
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <main className="mx-auto max-w-5xl space-y-5">
      <CockpitHeader generatedAt={data?.generatedAt ?? null} copied={copied} loading={loading} hasData={Boolean(data)} onRefresh={() => void loadTraction()} onCopy={() => void handleCopy()} />
      {notice ? <p role="status" className="rounded-md border border-border bg-surface-subtle px-3 py-2 text-xs text-ink-secondary">{notice}</p> : null}
      {data ? (
        <>
          <ReadinessSection readiness={data.readiness} />
          <KpiGrid metrics={data.metrics} />
          <div className="grid gap-4 lg:grid-cols-2">
            <FunnelEventsTable counts={data.metrics.counts} />
            <RecentFeedbackSection entries={data.metrics.recentFeedback} />
          </div>
        </>
      ) : (
        <p className="text-sm text-ink-secondary">{loading ? 'Loading traction snapshot…' : 'No traction snapshot available.'}</p>
      )}
    </main>
  );
}
