'use client';

import { CV_ARCHETYPES, type CvArchetypePolicy } from '@ja/core/country';
import {
  buildCanonicalCvDocument, compileMarkdownCv, compilePrintHtmlCv,
  type AtsEvaluation, type CanonicalCvDocument, type CvCompilerInput, type PageDensity,
} from '@ja/core/tailoring';
import type { AppliedApplication, BaseCvProfile, CvArchetypeId, CvVisualTheme } from '@ja/core/types';
import { Braces, Check, ChevronDown, Copy, Download, ExternalLink, FileCode2, FileText, Printer, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactElement } from 'react';
import { useOptionalEntitlement } from '../../lib/billing/entitlement-provider';
import { serializeCrossTabExport } from '../../lib/billing/quota-guard';
import { isSourceExportEnabled } from '../../lib/release-mode';
import { canonicalDocToJsonResume } from './studio-derived';

const THEME_OPTIONS: ReadonlyArray<{ id: CvVisualTheme; label: string; note: string; accent: string; centered: boolean; serif: boolean }> = [
  { id: 'harvard_finance', label: 'Harvard Classic', note: 'Garamond · Charcoal · Company-first', accent: '#404040', centered: true, serif: true },
  { id: 'modern_minimal', label: 'Minimalist Monochrome', note: 'Serif · Pure black · Airy 1.5x', accent: '#000000', centered: true, serif: true },
  { id: 'classic_engineering', label: "Jake's Classic", note: 'LaTeX serif · Crisp full rules', accent: '#18181b', centered: true, serif: true },
  { id: 'engineering_ats', label: 'Tech Dense', note: 'Compact ATS serif · Max density', accent: '#09090b', centered: true, serif: true },
  { id: 'executive_international', label: 'Executive Global', note: 'Sans · Oxford navy · Partial rules', accent: '#1b365d', centered: false, serif: false },
];
const DENSITY_OPTIONS: ReadonlyArray<{ id: PageDensity; label: string }> = [
  { id: 'auto', label: 'Auto' }, { id: '1_page_compact', label: '1 Page' },
  { id: '2_page_balanced', label: '2 Pages' }, { id: 'full_unabridged', label: 'Full' },
];
const ARCHETYPE_IDS = Object.values(CV_ARCHETYPES).map((item) => item.id);
const PRIMARY_BTN = 'inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md bg-cobalt-btn px-2.5 py-1.5 text-xs font-semibold text-ink-on-cobalt transition-colors hover:bg-cobalt-hover disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt';
const SECONDARY_BTN = 'inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-ink transition-colors hover:bg-surface-subtle disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt';

export interface CvExportToolbarProps {
  compilerInput: CvCompilerInput; previewApplication: AppliedApplication; baseCv: BaseCvProfile;
  selectedArchetype: CvArchetypeId; theme: CvVisualTheme; canonicalDoc?: CanonicalCvDocument | undefined;
  pageDensity?: PageDensity | undefined; disabled?: boolean;
}

function saveBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url; link.download = filename;
  document.body.appendChild(link); link.click(); link.remove();
  URL.revokeObjectURL(url);
}

function printHtmlCv(html: string): void {
  const frame = document.createElement('iframe');
  frame.setAttribute('aria-hidden', 'true');
  Object.assign(frame.style, { position: 'fixed', insetInlineEnd: '0', insetBlockEnd: '0', width: '0', height: '0', border: '0' });
  frame.srcdoc = html; document.body.appendChild(frame);
  frame.onload = (): void => {
    const win = frame.contentWindow;
    if (!win) { frame.remove(); return; }
    win.focus(); win.print();
    window.setTimeout(() => frame.remove(), 1000);
  };
}

async function runGatedExport(
  endpoint: '/api/public/export-pdf' | '/api/public/export-docx' | '/api/v1/export/source',
  payload: Record<string, unknown>, filename: string, busyKey: string,
  setBusy: (v: string | null) => void, onQuotaError: (msg: string | null) => void,
): Promise<void> {
  setBusy(busyKey); onQuotaError(null);
  try {
    await serializeCrossTabExport('cv-export', async () => {
      const res = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      if (res.ok) { saveBlob(await res.blob(), filename); window.dispatchEvent(new CustomEvent('ja:entitlement-refresh')); return; }
      if (res.status === 401 || res.status === 402 || res.status === 422 || res.status === 403) {
        const detail = (await res.json().catch(() => ({}))) as { message?: string; error?: string; freeDownloadsRemaining?: number };
        if (res.status === 401 || res.status === 402) {
          window.dispatchEvent(new CustomEvent('ja:quota-blocked', { detail: { status: res.status, endpoint, ...detail } }));
        }
        onQuotaError(detail.message ?? '3/3 free exports used — upgrade or use Print / JSON Resume free.');
      }
    });
  } finally { setBusy(null); }
}

function useDismissPopover(open: boolean, ref: React.RefObject<HTMLDivElement | null>, close: () => void): void {
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent): void => { if (ref.current && !ref.current.contains(e.target as Node)) close(); };
    const onKey = (e: KeyboardEvent): void => { if (e.key === 'Escape') close(); };
    window.addEventListener('pointerdown', onDown); window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('pointerdown', onDown); window.removeEventListener('keydown', onKey); };
  }, [open, ref, close]);
}

function JsonResumeModal({ jsonText, slug, onClose }: { jsonText: string; slug: string; onClose: () => void }): ReactElement {
  const [copied, setCopied] = useState(false);
  const copy = (): void => { void navigator.clipboard.writeText(jsonText).then(() => { setCopied(true); window.setTimeout(() => setCopied(false), 1800); }); };
  return (
    <div role="dialog" aria-modal="true" aria-label="JSON Resume viewer" className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4">
      <div className="flex max-h-[82vh] w-full max-w-2xl flex-col rounded-xl border border-border bg-surface shadow-modal">
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <div><h3 className="text-sm font-semibold text-ink">Structured JSON Resume (Always Free)</h3><p className="text-[11px] text-ink-tertiary">Portable JSON Resume v1.0.0 schema</p></div>
          <div className="flex items-center gap-1.5">
            <button type="button" onClick={copy} className={SECONDARY_BTN}>{copied ? <Check className="size-3.5 text-emerald" aria-hidden="true" /> : <Copy className="size-3.5" aria-hidden="true" />}<span>{copied ? 'Copied' : 'Copy JSON'}</span></button>
            <button type="button" onClick={() => saveBlob(new Blob([jsonText], { type: 'application/json;charset=utf-8' }), `${slug}-resume.json`)} className={PRIMARY_BTN}><Download className="size-3.5" aria-hidden="true" /><span>.json</span></button>
            <button type="button" aria-label="Close JSON viewer" onClick={onClose} className="rounded-md p-1 text-ink-tertiary hover:bg-surface-subtle hover:text-ink"><X className="size-4" aria-hidden="true" /></button>
          </div>
        </div>
        <pre className="min-h-0 flex-1 overflow-auto bg-canvas p-4 font-mono text-[11px] leading-relaxed text-ink">{jsonText}</pre>
      </div>
    </div>
  );
}

interface ExportActionItem { label: string; icon: ReactElement; primary?: boolean; badge?: string; ariaLabel?: string; run: () => void; }

function buildExportActions(p: {
  compilerInput: CvCompilerInput; previewApplication: AppliedApplication; baseCv: BaseCvProfile;
  selectedArchetype: CvArchetypeId; theme: CvVisualTheme; canonicalDoc: CanonicalCvDocument;
  slug: string; setBusy: (v: string | null) => void; onQuotaError: (m: string | null) => void; onOpenJson: () => void;
}): ExportActionItem[] {
  const onPdf = (): void => void runGatedExport('/api/public/export-pdf', { application: p.previewApplication, baseCv: p.baseCv, archetype: p.selectedArchetype, theme: p.theme, answerVault: p.compilerInput.vault }, `${p.slug}-cv.pdf`, 'pdf', p.setBusy, p.onQuotaError);
  const onDocx = (): void => void runGatedExport('/api/public/export-docx', { application: p.previewApplication, baseCv: p.baseCv, archetype: p.selectedArchetype, theme: p.theme, answerVault: p.compilerInput.vault }, `${p.slug}-cv.docx`, 'docx', p.setBusy, p.onQuotaError);
  const onYaml = (): void => void runGatedExport('/api/v1/export/source', { format: 'yaml', document: p.canonicalDoc }, `${p.slug}-rendercv.yaml`, 'yaml', p.setBusy, p.onQuotaError);
  const onTex = (): void => void runGatedExport('/api/v1/export/source', { format: 'tex', document: p.canonicalDoc }, `${p.slug}-cv.tex`, 'tex', p.setBusy, p.onQuotaError);
  const sourceItems: ExportActionItem[] = isSourceExportEnabled() ? [
    { label: 'RenderCV (.yaml)', icon: <FileCode2 className="size-3.5" aria-hidden="true" />, run: onYaml },
    { label: 'LaTeX (.tex)', icon: <FileText className="size-3.5" aria-hidden="true" />, run: onTex },
  ] : [];
  return [
    { label: 'Download .PDF', primary: true, icon: <Download className="size-3.5" aria-hidden="true" />, run: onPdf },
    { label: 'Print View', badge: 'Free', ariaLabel: 'Print View', icon: <Printer className="size-3.5" aria-hidden="true" />, run: () => printHtmlCv(compilePrintHtmlCv(p.compilerInput)) },
    { label: 'Download .DOCX', icon: <Download className="size-3.5" aria-hidden="true" />, run: onDocx },
    ...sourceItems,
    { label: 'JSON Resume', badge: 'Free', ariaLabel: 'JSON Resume (Free)', icon: <Braces className="size-3.5" aria-hidden="true" />, run: p.onOpenJson },
    { label: 'Download .MD', icon: <FileText className="size-3.5" aria-hidden="true" />, run: () => saveBlob(new Blob([compileMarkdownCv(p.compilerInput)], { type: 'text/markdown;charset=utf-8' }), `${p.slug}-cv.md`) },
    { label: 'Guided Apply ↗', icon: <ExternalLink className="size-3.5" aria-hidden="true" />, run: () => window.dispatchEvent(new CustomEvent('ja:open-guided-apply', { detail: { application: p.previewApplication, baseCv: p.baseCv, packet: p.previewApplication.restitchedPacket } })) },
  ];
}

function QuotaAlertBanner({ msg, onPrint, onDismiss }: { msg: string; onPrint: () => void; onDismiss: () => void }): ReactElement {
  return (
    <div role="alert" className="flex items-center gap-2 rounded-md border border-amber/40 bg-amber-tint px-2.5 py-1 text-[11px] text-ink">
      <span>{msg}</span>
      <button type="button" onClick={onPrint} className="inline-flex items-center gap-1 font-semibold text-cobalt underline">
        <span>Print</span>{' '}<span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 no-underline dark:text-emerald-300">Free</span>
      </button>
      <button type="button" aria-label="Dismiss quota notice" onClick={onDismiss} className="text-ink-tertiary hover:text-ink"><X className="size-3" aria-hidden="true" /></button>
    </div>
  );
}

function ExportQuotaPill(): ReactElement {
  const entitlement = useOptionalEntitlement();
  const snap = entitlement?.snapshot;
  const remaining = snap?.downloadsRemaining ?? 3;
  const limit = snap?.downloadsLimit ?? 3;
  const isFree = (snap?.planId ?? 'aim_free') === 'aim_free';
  return (
    <span className="tabular-telemetry shrink-0 whitespace-nowrap rounded-full border border-border bg-surface-subtle px-2 py-0.5 text-[11px] font-medium text-ink-secondary">
      <bdi dir="ltr">{remaining}/{limit}</bdi> {isFree ? 'free exports left' : 'exports left'}
    </span>
  );
}

function ExportOverflowMenu({ actions, locked, closeMenu }: { actions: ExportActionItem[]; locked: boolean; closeMenu: () => void }): ReactElement {
  return (
    <div role="menu" aria-label="Additional export formats" className="absolute end-0 top-full z-30 mt-1.5 min-w-[190px] rounded-lg border border-border-strong bg-surface p-1 shadow-lg">
      {actions.slice(1).map((item) => (
        <button key={item.label} type="button" role="menuitem" disabled={locked} aria-label={item.ariaLabel} onClick={() => { closeMenu(); item.run(); }} className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-start text-xs font-medium text-ink transition-colors hover:bg-surface-subtle disabled:opacity-45">
          {item.icon}<span className="flex-1">{item.label}</span>
          {item.badge ? <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">{item.badge}</span> : null}
        </button>
      ))}
    </div>
  );
}

export function CvExportToolbar({ compilerInput, previewApplication, baseCv, selectedArchetype, theme, canonicalDoc, pageDensity, disabled = false }: CvExportToolbarProps): ReactElement {
  const [busy, setBusy] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [jsonOpen, setJsonOpen] = useState(false);
  const [quotaMsg, setQuotaMsg] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const closeMenu = useCallback(() => setMenuOpen(false), []);
  useDismissPopover(menuOpen, menuRef, closeMenu);
  const resolvedDoc = useMemo(() => canonicalDoc ?? buildCanonicalCvDocument({ baseCv, packet: compilerInput.packet, archetype: compilerInput.archetype, theme, ...(pageDensity ? { pageDensity } : {}), vault: compilerInput.vault }), [baseCv, canonicalDoc, compilerInput, pageDensity, theme]);
  const slug = previewApplication.company.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'tailored';
  const actions = useMemo(() => buildExportActions({ compilerInput, previewApplication, baseCv, selectedArchetype, theme, canonicalDoc: resolvedDoc, slug, setBusy, onQuotaError: setQuotaMsg, onOpenJson: () => setJsonOpen(true) }), [compilerInput, previewApplication, baseCv, selectedArchetype, theme, resolvedDoc, slug]);
  const locked = disabled || busy !== null;
  const jsonText = useMemo(() => (jsonOpen ? JSON.stringify(canonicalDocToJsonResume(resolvedDoc, baseCv), null, 2) : ''), [jsonOpen, resolvedDoc, baseCv]);

  return (
    <div className="flex flex-col items-end gap-1.5">
      <div ref={menuRef} className="relative flex items-center gap-1.5" role="group" aria-label="CV export formats">
        <ExportQuotaPill />
        <button type="button" disabled={locked} onClick={actions[0]!.run} className={PRIMARY_BTN}>{actions[0]!.icon}<span>{busy === 'pdf' ? 'Exporting…' : actions[0]!.label}</span></button>
        <button type="button" disabled={locked} aria-haspopup="menu" aria-expanded={menuOpen} onClick={() => setMenuOpen((o) => !o)} className={SECONDARY_BTN}>
          <span>Export</span><ChevronDown className={`size-3.5 transition-transform ${menuOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
        </button>
        {menuOpen ? <ExportOverflowMenu actions={actions} locked={locked} closeMenu={closeMenu} /> : null}
      </div>
      {quotaMsg ? <QuotaAlertBanner msg={quotaMsg} onPrint={() => printHtmlCv(compilePrintHtmlCv(compilerInput))} onDismiss={() => setQuotaMsg(null)} /> : null}
      {jsonOpen ? <JsonResumeModal jsonText={jsonText} slug={slug} onClose={() => setJsonOpen(false)} /> : null}
    </div>
  );
}

function CvThemeGallery({ theme, onThemeChange }: { theme: CvVisualTheme; onThemeChange: (next: CvVisualTheme) => void }): ReactElement {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);
  useDismissPopover(open, ref, () => setOpen(false));
  const current = THEME_OPTIONS.find((t) => t.id === theme) ?? THEME_OPTIONS[0]!;
  return (
    <div ref={ref} className="relative flex items-center gap-1.5">
      <label className="shrink-0 text-xs font-medium text-ink-secondary" htmlFor="cv-theme-trigger">Style</label>
      <button id="cv-theme-trigger" type="button" aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen((v) => !v)} className="inline-flex min-w-[148px] items-center justify-between gap-2 rounded-md border border-border bg-surface px-2.5 py-1 text-xs font-medium text-ink hover:border-border-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt">
        <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: current.accent }} aria-hidden="true" />{current.label}</span>
        <ChevronDown className={`size-3.5 text-ink-tertiary transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
      {open ? (
        <div role="listbox" aria-label="Visual theme gallery" className="absolute start-0 top-full z-30 mt-1.5 grid w-[310px] grid-cols-1 gap-1.5 rounded-xl border border-border-strong bg-surface p-2 shadow-modal">
          {THEME_OPTIONS.map((opt) => (
            <button key={opt.id} type="button" role="option" aria-selected={opt.id === theme} onClick={() => { onThemeChange(opt.id); setOpen(false); }} className={`flex items-center gap-2.5 rounded-lg border p-2 text-start transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt ${opt.id === theme ? 'border-cobalt bg-cobalt-tint' : 'border-border bg-canvas hover:border-border-strong'}`}>
              <div className="flex h-10 w-8 shrink-0 flex-col justify-between rounded-sm border border-zinc-300 bg-white p-1" aria-hidden="true">
                <div className={`h-1 w-full rounded-sm ${opt.centered ? 'mx-auto w-4/5' : ''}`} style={{ backgroundColor: opt.accent }} />
                <div className="space-y-0.5"><div className="h-0.5 w-full bg-zinc-300" /><div className="h-0.5 w-4/5 bg-zinc-200" /><div className="h-0.5 w-3/4 bg-zinc-200" /></div>
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold text-ink">{opt.label}</div>
                <div className="text-[10.5px] text-ink-tertiary">{opt.note}</div>
              </div>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function DensityControl({ value, onChange }: { value: PageDensity; onChange: (next: PageDensity) => void }): ReactElement {
  return (
    <div role="group" aria-label="Page density" className="inline-flex items-center rounded-md border border-border bg-surface p-0.5">
      {DENSITY_OPTIONS.map((opt) => (
        <button key={opt.id} type="button" aria-pressed={value === opt.id} onClick={() => onChange(opt.id)} className={`rounded px-2 py-0.5 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt ${value === opt.id ? 'bg-cobalt-btn text-ink-on-cobalt' : 'text-ink-secondary hover:text-ink'}`}>
          {opt.label}
        </button>
      ))}
    </div>
  );
}

export interface CvFormatExportBarProps extends CvExportToolbarProps {
  archetype: CvArchetypePolicy; atsReport?: AtsEvaluation | undefined;
  onThemeChange: (next: CvVisualTheme) => void; onArchetypeChange: (next: CvArchetypeId) => void;
  onPageDensityChange?: ((next: PageDensity) => void) | undefined; onOpenAtsXray?: (() => void) | undefined;
}

export function CvFormatExportBar({ archetype, theme, onThemeChange, selectedArchetype, onArchetypeChange, pageDensity = 'auto', onPageDensityChange, ...toolbarProps }: CvFormatExportBarProps): ReactElement {
  const shortArchetype = (archetype.label.split('(')[0] ?? archetype.label).trim().replace(/\s+ATS Standard$/i, '').replace(/\s+Standard$/i, '');
  return (
    <div className="flex flex-wrap items-center justify-between gap-2.5">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <div className="flex items-center gap-1.5">
          <label className="shrink-0 text-xs font-medium text-ink-secondary" htmlFor="cv-archetype-select">Format</label>
          <select id="cv-archetype-select" value={selectedArchetype} onChange={(e) => onArchetypeChange(e.target.value as CvArchetypeId)} className="w-[178px] max-w-[240px] truncate rounded-md border border-border bg-surface py-1 pl-2 pr-7 text-xs text-ink sm:w-[200px]">
            <option value="auto">Auto ({shortArchetype})</option>
            {ARCHETYPE_IDS.map((id) => (<option key={id} value={id}>{CV_ARCHETYPES[id].label}</option>))}
          </select>
        </div>
        <CvThemeGallery theme={theme} onThemeChange={onThemeChange} />
        {onPageDensityChange ? <DensityControl value={pageDensity} onChange={onPageDensityChange} /> : null}
      </div>
      <CvExportToolbar {...toolbarProps} theme={theme} selectedArchetype={selectedArchetype} pageDensity={pageDensity} />
    </div>
  );
}
