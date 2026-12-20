'use client';

import { CheckCircle2, MessageSquarePlus, Star, X } from 'lucide-react';
import { useEffect, useState, type FormEvent, type ReactElement } from 'react';
import type { BetterThanOriginal } from '../../lib/telemetry/types';

interface FeedbackDraft {
  rating: number | null;
  betterThanOriginal: BetterThanOriginal | null;
  roleCategory: string;
  market: string;
  note: string;
}

const EMPTY_DRAFT: FeedbackDraft = { rating: null, betterThanOriginal: null, roleCategory: '', market: '', note: '' };

const PMF_OPTIONS: readonly { value: BetterThanOriginal; label: string }[] = [
  { value: 'yes', label: 'Yes' },
  { value: 'close', label: 'Close' },
  { value: 'not_yet', label: 'Not yet' },
];

function useEscapeClose(open: boolean, onClose: () => void): void {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);
}

function StarRatingRow(props: { rating: number | null; onSelect: (value: number) => void }): ReactElement {
  return (
    <fieldset className="space-y-1.5">
      <legend className="text-xs font-medium text-ink">Overall experience (1–5★)</legend>
      <div className="flex items-center gap-1.5">
        {[1, 2, 3, 4, 5].map((n) => {
          const active = props.rating !== null && n <= props.rating;
          const cls = active ? 'border-cobalt bg-cobalt-tint text-cobalt' : 'border-border bg-surface-subtle text-ink-secondary hover:border-border-strong hover:text-ink';
          return (
            <button key={n} type="button" aria-label={`Rate ${n} ${n === 1 ? 'star' : 'stars'}`} aria-pressed={props.rating === n} onClick={() => props.onSelect(n)} className={`inline-flex min-h-9 min-w-10 items-center justify-center gap-1 rounded-md border px-2 text-xs font-medium transition-colors ${cls}`}>
              <Star className={`size-3.5 ${active ? 'fill-current' : ''}`} aria-hidden="true" />
              <span className="tabular-telemetry">{n}</span>
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

function PmfQuestionRow(props: { value: BetterThanOriginal | null; onSelect: (value: BetterThanOriginal) => void }): ReactElement {
  return (
    <fieldset className="space-y-1.5">
      <legend className="text-xs font-medium text-ink">Is the exported CV better than your original?</legend>
      <div className="grid grid-cols-3 gap-2">
        {PMF_OPTIONS.map((opt) => {
          const selected = props.value === opt.value;
          const cls = selected ? 'border-cobalt bg-cobalt-tint text-cobalt' : 'border-border bg-surface-subtle text-ink-secondary hover:border-border-strong hover:text-ink';
          return (
            <button key={opt.value} type="button" aria-pressed={selected} onClick={() => props.onSelect(opt.value)} className={`min-h-9 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors ${cls}`}>
              {opt.label}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

function OptionalContextFields(props: { draft: FeedbackDraft; onPatch: (patch: Partial<FeedbackDraft>) => void }): ReactElement {
  const inputCls = 'mt-1 h-9 w-full rounded-md border border-border bg-surface-subtle px-2.5 text-xs text-ink placeholder:text-ink-tertiary';
  return (
    <div className="space-y-3">
      <div className="grid gap-2.5 sm:grid-cols-2">
        <label className="block text-xs font-medium text-ink-secondary">
          Role category (optional)
          <input type="text" maxLength={60} value={props.draft.roleCategory} onChange={(e) => props.onPatch({ roleCategory: e.target.value })} placeholder="e.g. Backend, PM, Finance" className={inputCls} />
        </label>
        <label className="block text-xs font-medium text-ink-secondary">
          Market (optional)
          <input type="text" maxLength={40} value={props.draft.market} onChange={(e) => props.onPatch({ market: e.target.value })} placeholder="e.g. US, EU, UK, India" className={inputCls} />
        </label>
      </div>
      <label className="block text-xs font-medium text-ink-secondary">
        One-line note (optional, no personal info)
        <input type="text" maxLength={280} value={props.draft.note} onChange={(e) => props.onPatch({ note: e.target.value })} placeholder="What stood out or felt off?" className={inputCls} />
      </label>
    </div>
  );
}

async function postFeedback(draft: FeedbackDraft): Promise<{ ok: true } | { ok: false; error: string }> {
  const body = {
    rating: draft.rating,
    betterThanOriginal: draft.betterThanOriginal,
    ...(draft.roleCategory.trim() ? { roleCategory: draft.roleCategory.trim() } : {}),
    ...(draft.market.trim() ? { market: draft.market.trim() } : {}),
    ...(draft.note.trim() ? { note: draft.note.trim() } : {}),
  };
  try {
    const res = await fetch('/api/public/beta-feedback', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    return res.ok ? { ok: true } : { ok: false, error: 'Could not save feedback right now. Please try again.' };
  } catch {
    return { ok: false, error: 'Network error sending feedback. Please try again.' };
  }
}

function ThankYouPanel(props: { onClose: () => void; onReset: () => void }): ReactElement {
  return (
    <div role="status" className="space-y-3 py-3 text-center">
      <CheckCircle2 className="mx-auto size-8 text-emerald" aria-hidden="true" />
      <div className="space-y-1">
        <p className="text-sm font-semibold text-ink">Thank you for the beta signal</p>
        <p className="text-xs text-ink-secondary">Your rating was logged anonymously to shape V12 exports and matching.</p>
      </div>
      <div className="flex items-center justify-center gap-2 pt-1">
        <button type="button" onClick={props.onReset} className="rounded-md border border-border px-3 py-1.5 text-xs font-medium text-ink-secondary hover:border-border-strong hover:text-ink">Send another</button>
        <button type="button" onClick={props.onClose} className="rounded-md bg-cobalt-btn px-3.5 py-1.5 text-xs font-semibold text-ink-on-cobalt hover:bg-cobalt-hover">Done</button>
      </div>
    </div>
  );
}

interface DialogProps {
  draft: FeedbackDraft; error: string | null; submitting: boolean; submitted: boolean;
  onPatch: (patch: Partial<FeedbackDraft>) => void; onSubmit: (e: FormEvent) => void; onClose: () => void; onReset: () => void;
}

function FeedbackDialogBody(props: DialogProps): ReactElement {
  if (props.submitted) return <ThankYouPanel onClose={props.onClose} onReset={props.onReset} />;
  const canSubmit = props.draft.rating !== null && props.draft.betterThanOriginal !== null && !props.submitting;
  return (
    <form onSubmit={props.onSubmit} className="space-y-4">
      <StarRatingRow rating={props.draft.rating} onSelect={(rating) => props.onPatch({ rating })} />
      <PmfQuestionRow value={props.draft.betterThanOriginal} onSelect={(betterThanOriginal) => props.onPatch({ betterThanOriginal })} />
      <OptionalContextFields draft={props.draft} onPatch={props.onPatch} />
      {props.error ? <p role="alert" className="text-xs font-medium text-crimson">{props.error}</p> : null}
      <div className="flex items-center justify-end gap-2 border-t border-border pt-3">
        <button type="button" onClick={props.onClose} className="rounded-md border border-border px-3 py-1.5 text-xs font-medium text-ink-secondary hover:text-ink">Cancel</button>
        <button type="submit" disabled={!canSubmit} className="rounded-md bg-cobalt-btn px-3.5 py-1.5 text-xs font-semibold text-ink-on-cobalt hover:bg-cobalt-hover disabled:cursor-not-allowed disabled:opacity-50">
          {props.submitting ? 'Sending…' : 'Send Feedback'}
        </button>
      </div>
    </form>
  );
}

function FeedbackDialog(props: DialogProps): ReactElement {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-end p-4 sm:items-center sm:justify-center">
      <button type="button" tabIndex={-1} aria-label="Close feedback backdrop" onClick={props.onClose} className="fixed inset-0 bg-ink/35 backdrop-blur-[1px]" />
      <div role="dialog" aria-modal="true" aria-labelledby="beta-feedback-modal-title" className="relative z-10 w-full max-w-md rounded-xl border border-border-strong bg-surface p-5 shadow-lg">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2 id="beta-feedback-modal-title" className="text-sm font-semibold text-ink">Closed Beta PMF Pulse</h2>
            <p className="mt-0.5 text-xs text-ink-secondary">Anonymous 10-second check — zero PII collected.</p>
          </div>
          <button type="button" onClick={props.onClose} aria-label="Close beta feedback" className="rounded-md p-1 text-ink-tertiary hover:bg-surface-subtle hover:text-ink">
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>
        <FeedbackDialogBody {...props} />
      </div>
    </div>
  );
}

function useFeedbackController(): {
  open: boolean; draft: FeedbackDraft; submitting: boolean; submitted: boolean; error: string | null;
  setOpen: (v: boolean) => void; handlePatch: (p: Partial<FeedbackDraft>) => void;
  handleSubmit: (e: FormEvent) => Promise<void>; handleReset: () => void;
} {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<FeedbackDraft>(EMPTY_DRAFT);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEscapeClose(open, () => setOpen(false));

  const handlePatch = (patch: Partial<FeedbackDraft>): void => {
    setError(null);
    setDraft((prev) => ({ ...prev, ...patch }));
  };

  const handleSubmit = async (event: FormEvent): Promise<void> => {
    event.preventDefault();
    if (draft.rating === null || draft.betterThanOriginal === null) {
      setError('Select a star rating and PMF answer first.');
      return;
    }
    setSubmitting(true);
    const result = await postFeedback(draft);
    setSubmitting(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setSubmitted(true);
    setDraft(EMPTY_DRAFT);
  };

  const handleReset = (): void => {
    setSubmitted(false);
    setError(null);
  };

  return { open, draft, submitting, submitted, error, setOpen, handlePatch, handleSubmit, handleReset };
}

export function BetaFeedbackWidget(): ReactElement {
  const ctl = useFeedbackController();
  return (
    <>
      <button type="button" onClick={() => ctl.setOpen(true)} aria-haspopup="dialog" aria-expanded={ctl.open} className="fixed bottom-16 start-3 z-30 hidden min-h-7 items-center gap-1.5 rounded-full border border-border bg-surface/95 px-2.5 py-1 text-[11px] font-medium text-ink-secondary shadow-sm backdrop-blur-sm transition-colors hover:border-cobalt-border hover:bg-cobalt-tint hover:text-cobalt md:bottom-2 md:start-4 md:inline-flex">
        <MessageSquarePlus className="size-3.5 text-cobalt" aria-hidden="true" />
        <span>Beta Feedback</span>
      </button>
      {ctl.open ? (
        <FeedbackDialog draft={ctl.draft} error={ctl.error} submitting={ctl.submitting} submitted={ctl.submitted} onPatch={ctl.handlePatch} onSubmit={(e) => void ctl.handleSubmit(e)} onClose={() => ctl.setOpen(false)} onReset={ctl.handleReset} />
      ) : null}
    </>
  );
}
