'use client';

import type { ProfileLoop } from '@ja/core/types';
import { X } from 'lucide-react';
import { type FormEvent, type RefObject, useEffect, useRef, useState, type ReactElement } from 'react';
import type { CustomJobImportInput } from '../../lib/autopilot/engine-runner';

interface ImportJobModalProps {
  isOpen: boolean;
  loops: readonly ProfileLoop[];
  onClose: () => void;
  onImport: (input: CustomJobImportInput) => void;
}

const INPUT_CLASS = 'mt-1 w-full rounded-md border border-border bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-tertiary focus:border-cobalt focus:outline-none';

function ModalHeader({ onClose }: { onClose: () => void }): ReactElement {
  return (
    <div className="flex items-center justify-between border-b border-border pb-3">
      <div>
        <h2 id="import-job-title" className="font-sans text-base font-semibold tracking-tight text-ink">Import Job URL for Live Re-Stitch</h2>
        <p className="mt-0.5 text-xs text-ink-secondary">Paste any career URL to score it against your Role Loop and tailor your CV.</p>
      </div>
      <button type="button" onClick={onClose} aria-label="Close import modal" className="rounded-md p-1.5 text-ink-secondary hover:bg-surface-subtle hover:text-ink">
        <X className="size-4" aria-hidden="true" />
      </button>
    </div>
  );
}

function ModalPrimaryFields({
  form,
  urlRef,
  onPatch,
}: {
  form: CustomJobImportInput;
  urlRef: RefObject<HTMLInputElement | null>;
  onPatch: (patch: Partial<CustomJobImportInput>) => void;
}): ReactElement {
  return (
    <>
      <label className="block text-xs font-medium text-ink-secondary">
        Job URL
        <input ref={urlRef} type="url" required placeholder="https://boards.greenhouse.io/company/jobs/12345" value={form.url} onChange={(e) => onPatch({ url: e.target.value })} className={INPUT_CLASS} />
      </label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-xs font-medium text-ink-secondary">
          Role Title
          <input type="text" required placeholder="Staff Platform Engineer" value={form.title} onChange={(e) => onPatch({ title: e.target.value })} className={INPUT_CLASS} />
        </label>
        <label className="block text-xs font-medium text-ink-secondary">
          Company
          <input type="text" required placeholder="Acme Cloud" value={form.company} onChange={(e) => onPatch({ company: e.target.value })} className={INPUT_CLASS} />
        </label>
      </div>
    </>
  );
}

function ModalSecondaryFields({
  form,
  loops,
  onPatch,
}: {
  form: CustomJobImportInput;
  loops: readonly ProfileLoop[];
  onPatch: (patch: Partial<CustomJobImportInput>) => void;
}): ReactElement {
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-xs font-medium text-ink-secondary">
          Location
          <input type="text" placeholder="Remote (US) or London, UK" value={form.location} onChange={(e) => onPatch({ location: e.target.value })} className={INPUT_CLASS} />
        </label>
        <label className="block text-xs font-medium text-ink-secondary">
          Target Loop
          <select value={form.loopId} onChange={(e) => onPatch({ loopId: e.target.value })} className={INPUT_CLASS}>
            {loops.map((loop) => (
              <option key={loop.id} value={loop.id}>{loop.name}</option>
            ))}
          </select>
        </label>
      </div>
      <label className="block text-xs font-medium text-ink-secondary">
        JD Snippet
        <textarea rows={3} placeholder="Paste key skills or responsibilities (e.g. Go, Kafka, Kubernetes, RAG)..." value={form.description} onChange={(e) => onPatch({ description: e.target.value })} className={INPUT_CLASS} />
      </label>
    </>
  );
}

function useEscapeClose(isOpen: boolean, onClose: () => void, onFocus: () => void): void {
  useEffect(() => {
    if (!isOpen) return;
    onFocus();
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose, onFocus]);
}

export function ImportJobModal({
  isOpen,
  loops,
  onClose,
  onImport,
}: ImportJobModalProps): ReactElement | null {
  const defaultLoopId = loops[0]?.id ?? '';
  const [form, setForm] = useState<CustomJobImportInput>({
    url: '', title: '', company: '', location: 'Remote', loopId: defaultLoopId, description: '',
  });
  const urlRef = useRef<HTMLInputElement | null>(null);
  useEscapeClose(isOpen, onClose, () => urlRef.current?.focus());

  if (!isOpen) return null;

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    onImport({ ...form, loopId: form.loopId || defaultLoopId });
    setForm({ url: '', title: '', company: '', location: 'Remote', loopId: defaultLoopId, description: '' });
  }

  const activeForm = { ...form, loopId: form.loopId || defaultLoopId };
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-canvas/80 p-4 backdrop-blur-sm" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-labelledby="import-job-title" onClick={(e) => e.stopPropagation()} className="w-full max-w-lg rounded-xl border border-border-strong bg-surface p-5 shadow-2xl">
        <ModalHeader onClose={onClose} />
        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <ModalPrimaryFields form={activeForm} urlRef={urlRef} onPatch={(p) => setForm((prev) => ({ ...prev, ...p }))} />
          <ModalSecondaryFields form={activeForm} loops={loops} onPatch={(p) => setForm((prev) => ({ ...prev, ...p }))} />
          <div className="flex items-center justify-end gap-2 border-t border-border pt-3">
            <button type="button" onClick={onClose} className="rounded-md border border-border px-3 py-2 text-xs font-medium text-ink-secondary hover:bg-surface-subtle hover:text-ink">
              Cancel
            </button>
            <button type="submit" className="rounded-md bg-cobalt px-4 py-2 text-xs font-semibold text-surface hover:opacity-90">
              Score &amp; Re-Stitch Role
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
