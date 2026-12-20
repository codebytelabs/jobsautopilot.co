'use client';

import { ShieldCheck, X } from 'lucide-react';
import { useEffect, useRef, type ReactElement, type RefObject } from 'react';
import {
  CONFIRM_SUBMISSION_DISCLOSURE,
  CONFIRM_SUBMISSION_QUESTION,
} from '../../lib/autopilot/submission-state';

export interface ConfirmSubmissionDialogProps {
  open: boolean;
  company: string;
  roleTitle: string;
  onConfirm: () => void;
  onCancel: () => void;
}

function useDialogEscapeAndFocus(open: boolean, onCancel: () => void, cancelRef: RefObject<HTMLButtonElement | null>): void {
  useEffect(() => {
    if (!open) return undefined;
    cancelRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKeyDown);
    return (): void => window.removeEventListener('keydown', onKeyDown);
  }, [open, onCancel, cancelRef]);
}

function DialogBody(props: {
  company: string;
  roleTitle: string;
  cancelRef: RefObject<HTMLButtonElement | null>;
  onConfirm: () => void;
  onCancel: () => void;
}): ReactElement {
  return (
    <div role="dialog" aria-modal="true" aria-labelledby="confirm-submission-title" className="relative z-10 w-full max-w-md rounded-xl border border-border bg-surface p-5 text-start shadow-2xl">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-emerald">
          <ShieldCheck className="size-4 shrink-0" aria-hidden="true" />
          <span>Self-Reported Submission</span>
        </div>
        <button type="button" onClick={props.onCancel} aria-label="Dismiss dialog" className="rounded-md border border-border p-1 text-ink-secondary hover:bg-surface-subtle">
          <X className="size-3.5" aria-hidden="true" />
        </button>
      </div>
      <h2 id="confirm-submission-title" className="mt-3 font-sans text-base font-semibold tracking-tight text-ink">
        {CONFIRM_SUBMISSION_QUESTION}
      </h2>
      <p className="mt-1.5 text-sm font-medium text-ink">
        {props.roleTitle} <span className="font-normal text-ink-secondary">at {props.company}</span>
      </p>
      <p className="mt-2.5 text-xs leading-relaxed text-ink-secondary">{CONFIRM_SUBMISSION_DISCLOSURE}</p>
      <div className="mt-5 flex flex-wrap items-center justify-end gap-2">
        <button ref={props.cancelRef} type="button" onClick={props.onCancel} className="inline-flex min-h-9 items-center rounded-lg border border-border bg-surface-subtle px-3.5 text-xs font-medium text-ink hover:border-border-strong">
          Not yet
        </button>
        <button type="button" onClick={props.onConfirm} className="inline-flex min-h-9 items-center rounded-lg bg-cobalt-btn px-3.5 text-xs font-semibold text-ink-on-cobalt transition-colors hover:bg-cobalt-hover">
          Yes, I submitted it
        </button>
      </div>
    </div>
  );
}

export function ConfirmSubmissionDialog({ open, company, roleTitle, onConfirm, onCancel }: ConfirmSubmissionDialogProps): ReactElement | null {
  const cancelRef = useRef<HTMLButtonElement | null>(null);
  useDialogEscapeAndFocus(open, onCancel, cancelRef);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs">
      <button type="button" aria-label="Close submission confirmation" onClick={onCancel} className="fixed inset-0 cursor-default" />
      <DialogBody company={company} roleTitle={roleTitle} cancelRef={cancelRef} onConfirm={onConfirm} onCancel={onCancel} />
    </div>
  );
}
