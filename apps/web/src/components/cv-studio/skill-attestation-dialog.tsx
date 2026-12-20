'use client';

import { ShieldCheck, X } from 'lucide-react';
import { useEffect, useId, useState, type FormEvent, type ReactElement } from 'react';
import { createPortal } from 'react-dom';

export interface SkillAttestationDialogProps {
  skill: string | null;
  onCancel: () => void;
  onConfirm: (skill: string, context: string) => void;
}

const MIN_CONTEXT_CHARS = 6;

function useEscapeToCancel(onCancel: () => void): void {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      onCancel();
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [onCancel]);
}

function DialogHeader(props: { titleId: string; skill: string; onCancel: () => void }): ReactElement {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-border pb-3">
      <div className="space-y-1">
        <span className="inline-flex items-center gap-1 rounded bg-amber-tint px-2 py-0.5 text-[10px] font-medium text-amber">
          <ShieldCheck className="size-3 shrink-0" aria-hidden="true" />
          <span>Attestation Required · Never Auto-Fabricated</span>
        </span>
        <h2 id={props.titleId} className="font-sans text-sm font-semibold tracking-tight text-ink">
          Confirm real experience with &quot;{props.skill}&quot;
        </h2>
      </div>
      <button type="button" onClick={props.onCancel} aria-label="Close attestation dialog" className="rounded-md p-1 text-ink-secondary hover:bg-surface-subtle hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt">
        <X className="size-4" aria-hidden="true" />
      </button>
    </div>
  );
}

interface FieldsProps {
  inputId: string; checkId: string; skill: string; context: string; attested: boolean;
  onContextChange: (value: string) => void; onAttestedChange: (checked: boolean) => void;
}

function AttestationFields(props: FieldsProps): ReactElement {
  const trimmedLen = props.context.trim().length;
  const needsMore = trimmedLen > 0 && trimmedLen < MIN_CONTEXT_CHARS;
  return (
    <div className="space-y-3">
      <div className="space-y-1">
        <label htmlFor={props.inputId} className="block text-xs font-medium text-ink">
          Where did you use <span className="font-semibold">{props.skill}</span> in real work?
        </label>
        <input
          id={props.inputId}
          type="text"
          autoFocus
          required
          value={props.context}
          onChange={(e) => props.onContextChange(e.target.value)}
          placeholder={`Where did you use ${props.skill}? e.g. Operated ${props.skill} clusters at Acme Corp (2023)`}
          className="w-full rounded-md border border-border bg-canvas px-2.5 py-1.5 text-xs text-ink placeholder:text-ink-tertiary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt"
        />
        <p className={`text-[11px] ${needsMore ? 'text-amber' : 'text-ink-tertiary'}`}>
          Minimum {MIN_CONTEXT_CHARS} trimmed characters ({trimmedLen}/{MIN_CONTEXT_CHARS}).
        </p>
      </div>
      <label htmlFor={props.checkId} className="flex cursor-pointer items-start gap-2 rounded-lg border border-border bg-surface-subtle p-2.5 text-xs text-ink">
        <input
          id={props.checkId}
          type="checkbox"
          checked={props.attested}
          onChange={(e) => props.onAttestedChange(e.target.checked)}
          className="mt-0.5 size-3.5 shrink-0 accent-cobalt"
        />
        <span>I confirm I have real hands-on experience with {props.skill} and want to add it to my Base CV.</span>
      </label>
    </div>
  );
}

function DialogFooter({ canConfirm, onCancel }: { canConfirm: boolean; onCancel: () => void }): ReactElement {
  return (
    <div className="flex justify-end gap-2 pt-1">
      <button type="button" onClick={onCancel} className="rounded-md border border-border bg-surface px-3 py-1.5 text-xs font-medium text-ink-secondary hover:bg-surface-subtle hover:text-ink">
        Cancel
      </button>
      <button type="submit" disabled={!canConfirm} className="rounded-md bg-cobalt-btn px-3 py-1.5 text-xs font-semibold text-ink-on-cobalt hover:bg-cobalt-hover disabled:cursor-not-allowed disabled:opacity-50">
        Confirm &amp; Add to Base CV
      </button>
    </div>
  );
}

function AttestationDialogBody({ skill, onCancel, onConfirm }: { skill: string; onCancel: () => void; onConfirm: (skill: string, context: string) => void }): ReactElement {
  const [context, setContext] = useState('');
  const [attested, setAttested] = useState(false);
  const [titleId, inputId, checkId] = [useId(), useId(), useId()];
  useEscapeToCancel(onCancel);
  const trimmed = context.trim();
  const canConfirm = attested && trimmed.length >= MIN_CONTEXT_CHARS;
  const handleSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    event.stopPropagation();
    if (canConfirm) onConfirm(skill, trimmed);
  };
  const modal = (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-canvas/80 p-4 backdrop-blur-sm"
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => { e.stopPropagation(); if (e.target === e.currentTarget) onCancel(); }}
    >
      <div role="dialog" aria-modal="true" aria-labelledby={titleId} onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()} className="w-full max-w-md rounded-xl border border-amber bg-surface p-5 shadow-2xl">
        <DialogHeader titleId={titleId} skill={skill} onCancel={onCancel} />
        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <AttestationFields inputId={inputId} checkId={checkId} skill={skill} context={context} attested={attested} onContextChange={setContext} onAttestedChange={setAttested} />
          <DialogFooter canConfirm={canConfirm} onCancel={onCancel} />
        </form>
      </div>
    </div>
  );
  return typeof document === 'undefined' ? modal : createPortal(modal, document.body);
}

export function SkillAttestationDialog(props: SkillAttestationDialogProps): ReactElement | null {
  if (!props.skill) return null;
  return <AttestationDialogBody key={props.skill} skill={props.skill} onCancel={props.onCancel} onConfirm={props.onConfirm} />;
}
