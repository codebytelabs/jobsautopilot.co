'use client';

import type { ProfileLoop } from '@ja/core/types';
import { FileText, Link2, X } from 'lucide-react';
import { type FormEvent, type RefObject, useEffect, useRef, useState, type ReactElement } from 'react';
import type { CustomJobImportInput } from '../../lib/autopilot/engine-runner';

type ImportMode = 'url' | 'paste';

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
        <h2 id="import-job-title" className="font-sans text-base font-semibold tracking-tight text-ink">Import Job URL or Paste JD</h2>
        <p className="mt-0.5 text-xs text-ink-secondary">Paste a career URL or plain-text JD to score it and tailor your CV without inventing skills.</p>
      </div>
      <button type="button" onClick={onClose} aria-label="Close import modal" className="rounded-md p-1.5 text-ink-secondary hover:bg-surface-subtle hover:text-ink">
        <X className="size-4" aria-hidden="true" />
      </button>
    </div>
  );
}

function ImportModeToggle({ mode, onChange }: { mode: ImportMode; onChange: (next: ImportMode) => void }): ReactElement {
  const active = 'bg-cobalt-btn text-ink-on-cobalt';
  const idle = 'text-ink-secondary hover:text-ink';
  return (
    <div role="tablist" aria-label="Import mode" className="inline-flex rounded-lg border border-border bg-surface-subtle p-0.5 text-xs font-medium">
      <button type="button" role="tab" aria-selected={mode === 'url'} onClick={() => onChange('url')} className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 transition-colors ${mode === 'url' ? active : idle}`}>
        <Link2 className="size-3.5" aria-hidden="true" /><span>Job URL</span>
      </button>
      <button type="button" role="tab" aria-selected={mode === 'paste'} onClick={() => onChange('paste')} className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 transition-colors ${mode === 'paste' ? active : idle}`}>
        <FileText className="size-3.5" aria-hidden="true" /><span>Paste JD</span>
      </button>
    </div>
  );
}

function UrlFetchField(props: {
  url: string;
  urlRef: RefObject<HTMLInputElement | null>;
  urlNote: string | null;
  isFetchingUrl: boolean;
  onFetchUrl: () => void;
  onChange: (value: string) => void;
}): ReactElement {
  return (
    <div className="block text-xs font-medium text-ink-secondary">
      <label htmlFor="import-job-url">Job URL</label>
      <div className="mt-1 flex gap-2">
        <input id="import-job-url" ref={props.urlRef} type="url" required placeholder="https://boards.greenhouse.io/company/jobs/12345" value={props.url} onChange={(e) => props.onChange(e.target.value)} className="w-full rounded-md border border-border bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-tertiary focus:border-cobalt focus:outline-none" />
        <button type="button" disabled={props.isFetchingUrl || !props.url.trim()} onClick={props.onFetchUrl} className="shrink-0 rounded-md border border-border bg-surface-subtle px-3 py-2 text-xs font-medium text-ink hover:border-cobalt disabled:opacity-45">
          {props.isFetchingUrl ? 'Fetching...' : 'Auto-Fill'}
        </button>
      </div>
      {props.urlNote ? <p className="mt-1 text-[11px] text-ink-tertiary">{props.urlNote}</p> : null}
    </div>
  );
}

function ModalPrimaryFields({
  mode,
  form,
  urlRef,
  urlNote,
  isFetchingUrl,
  onFetchUrl,
  onPatch,
}: {
  mode: ImportMode;
  form: CustomJobImportInput;
  urlRef: RefObject<HTMLInputElement | null>;
  urlNote: string | null;
  isFetchingUrl: boolean;
  onFetchUrl: () => void;
  onPatch: (patch: Partial<CustomJobImportInput>) => void;
}): ReactElement {
  return (
    <>
      {mode === 'url' ? (
        <UrlFetchField url={form.url} urlRef={urlRef} urlNote={urlNote} isFetchingUrl={isFetchingUrl} onFetchUrl={onFetchUrl} onChange={(url) => onPatch({ url })} />
      ) : null}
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
  mode,
  form,
  loops,
  onPatch,
}: {
  mode: ImportMode;
  form: CustomJobImportInput;
  loops: readonly ProfileLoop[];
  onPatch: (patch: Partial<CustomJobImportInput>) => void;
}): ReactElement {
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-xs font-medium text-ink-secondary">
          Location
          <input type="text" placeholder="Remote (US) or Singapore" value={form.location} onChange={(e) => onPatch({ location: e.target.value })} className={INPUT_CLASS} />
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
        {mode === 'paste' ? 'Paste Job Description' : 'JD Snippet'}
        <textarea rows={mode === 'paste' ? 5 : 3} required={mode === 'paste'} placeholder="Paste key skills or responsibilities (e.g. Go, Rust, Kubernetes, Distributed Systems)..." value={form.description} onChange={(e) => onPatch({ description: e.target.value })} className={INPUT_CLASS} />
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

async function requestImportedJobFields(
  url: string,
): Promise<{ ok: true; fields: { title: string; company: string; location: string; description: string } } | { ok: false; message: string }> {
  try {
    const res = await fetch('/api/public/jobs/import-url', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url }) });
    const json = (await res.json()) as { ok?: boolean; fields?: { title: string; company: string; location: string; description: string }; message?: string };
    if (res.ok && json.ok && json.fields) return { ok: true, fields: json.fields };
    return { ok: false, message: json.message ?? 'Fill job details below.' };
  } catch {
    return { ok: false, message: 'Could not fetch URL automatically — enter details below.' };
  }
}

function useImportModalForm(defaultLoopId: string, onImport: (input: CustomJobImportInput) => void) {
  const empty: CustomJobImportInput = { url: '', title: '', company: '', location: '', loopId: defaultLoopId, description: '' };
  const [mode, setMode] = useState<ImportMode>('url');
  const [form, setForm] = useState<CustomJobImportInput>(empty);
  const [urlNote, setUrlNote] = useState<string | null>(null);
  const [isFetchingUrl, setIsFetchingUrl] = useState(false);

  async function handleFetchUrl(): Promise<void> {
    setIsFetchingUrl(true);
    const result = await requestImportedJobFields(form.url.trim());
    setIsFetchingUrl(false);
    if (result.ok) {
      setForm((prev) => ({ ...prev, ...result.fields }));
      setUrlNote('Imported live posting details cleanly.');
      return;
    }
    setUrlNote(result.message);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const loopId = form.loopId || defaultLoopId;
    const payload: CustomJobImportInput = mode === 'paste'
      ? { url: '', title: form.title, company: form.company, location: form.location, loopId, description: form.description }
      : { ...form, loopId };
    onImport(payload);
    setForm(empty);
    setUrlNote(null);
  }

  return { mode, setMode, activeForm: { ...form, loopId: form.loopId || defaultLoopId }, setForm, urlNote, isFetchingUrl, handleFetchUrl, handleSubmit };
}

export function ImportJobModal({
  isOpen,
  loops,
  onClose,
  onImport,
}: ImportJobModalProps): ReactElement | null {
  const { mode, setMode, activeForm, setForm, urlNote, isFetchingUrl, handleFetchUrl, handleSubmit } = useImportModalForm(loops[0]?.id ?? '', onImport);
  const urlRef = useRef<HTMLInputElement | null>(null);
  useEscapeClose(isOpen, onClose, () => urlRef.current?.focus());

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-canvas/80 p-4 backdrop-blur-sm"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div role="dialog" aria-modal="true" aria-labelledby="import-job-title" className="w-full max-w-lg rounded-xl border border-border-strong bg-surface p-5 shadow-2xl">
        <ModalHeader onClose={onClose} />
        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <ImportModeToggle mode={mode} onChange={setMode} />
          <ModalPrimaryFields mode={mode} form={activeForm} urlRef={urlRef} urlNote={urlNote} isFetchingUrl={isFetchingUrl} onFetchUrl={() => void handleFetchUrl()} onPatch={(p) => setForm((prev) => ({ ...prev, ...p }))} />
          <ModalSecondaryFields mode={mode} form={activeForm} loops={loops} onPatch={(p) => setForm((prev) => ({ ...prev, ...p }))} />
          <div className="flex items-center justify-end gap-2 border-t border-border pt-3">
            <button type="button" onClick={onClose} className="rounded-md border border-border px-3 py-2 text-xs font-medium text-ink-secondary hover:bg-surface-subtle hover:text-ink">
              Cancel
            </button>
            <button type="submit" className="rounded-md bg-cobalt-btn px-4 py-2 text-xs font-semibold text-ink-on-cobalt transition-colors hover:bg-cobalt-hover">
              Score &amp; Re-Stitch Role
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
