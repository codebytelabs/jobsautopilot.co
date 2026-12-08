'use client';

import { CV_ARCHETYPES, type CvArchetypePolicy } from '@ja/core/country';
import {
  compileLatexCv, compileMarkdownCv, compilePrintHtmlCv,
  type AtsEvaluation, type CvCompilerInput,
} from '@ja/core/tailoring';
import type { AppliedApplication, BaseCvProfile, CvArchetypeId, CvVisualTheme } from '@ja/core/types';
import { ChevronDown, Download, ExternalLink, FileText, Printer } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactElement } from 'react';

const THEME_OPTIONS: { id: CvVisualTheme; label: string }[] = [
  { id: 'classic_engineering', label: "Jake's Classic" },
  { id: 'engineering_ats', label: 'Tech Dense ATS' },
  { id: 'harvard_finance', label: 'Harvard / Finance' },
  { id: 'modern_minimal', label: 'Modern Minimal' },
  { id: 'executive_international', label: 'Executive Global' },
];
const ARCHETYPE_IDS = Object.values(CV_ARCHETYPES).map((item) => item.id);
const PRIMARY_BTN = 'inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md bg-cobalt-btn px-2.5 py-1.5 text-xs font-semibold text-ink-on-cobalt transition-colors hover:bg-cobalt-hover disabled:opacity-45';
const SECONDARY_BTN = 'inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-ink transition-colors hover:bg-surface-subtle disabled:opacity-45';

export interface CvExportToolbarProps {
  compilerInput: CvCompilerInput;
  previewApplication: AppliedApplication;
  baseCv: BaseCvProfile;
  selectedArchetype: CvArchetypeId;
  theme: CvVisualTheme;
  disabled?: boolean;
}

function saveBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function printHtmlCv(html: string): void {
  const frame = document.createElement('iframe');
  frame.setAttribute('aria-hidden', 'true');
  Object.assign(frame.style, { position: 'fixed', insetInlineEnd: '0', insetBlockEnd: '0', width: '0', height: '0', border: '0' });
  frame.srcdoc = html;
  document.body.appendChild(frame);
  frame.onload = (): void => {
    const win = frame.contentWindow;
    if (!win) { frame.remove(); return; }
    win.focus();
    win.print();
    window.setTimeout(() => frame.remove(), 1000);
  };
}

async function runBinaryDownload(
  endpoint: '/api/public/export-pdf' | '/api/public/export-docx',
  payload: Record<string, unknown>,
  filename: string,
  busyKey: string,
  setBusy: (value: string | null) => void,
): Promise<void> {
  setBusy(busyKey);
  try {
    const res = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    if (res.ok) saveBlob(await res.blob(), filename);
  } finally {
    setBusy(null);
  }
}

interface ExportActionItem { label: string; icon: ReactElement; primary?: boolean; ariaLabel?: string; run: () => void; }

function buildExportActions(
  compilerInput: CvCompilerInput, previewApplication: AppliedApplication, baseCv: BaseCvProfile,
  selectedArchetype: CvArchetypeId, theme: CvVisualTheme, slug: string, setBusy: (v: string | null) => void,
): ExportActionItem[] {
  const onPdf = (): void => void runBinaryDownload('/api/public/export-pdf', { application: previewApplication, baseCv, archetype: selectedArchetype, theme, answerVault: compilerInput.vault }, `${slug}-cv.pdf`, 'pdf', setBusy);
  const onDocx = (): void => void runBinaryDownload('/api/public/export-docx', { application: previewApplication, baseCv, archetype: selectedArchetype, theme, answerVault: compilerInput.vault }, `${slug}-cv.docx`, 'docx', setBusy);
  const onGuidedApply = (): void => {
    window.dispatchEvent(new CustomEvent('ja:open-guided-apply', { detail: { application: previewApplication, baseCv, packet: previewApplication.restitchedPacket } }));
  };
  return [
    { label: 'Download .PDF', primary: true, icon: <Download className="size-3.5" aria-hidden="true" />, run: onPdf },
    { label: 'Print View', ariaLabel: 'Print View', icon: <Printer className="size-3.5" aria-hidden="true" />, run: () => printHtmlCv(compilePrintHtmlCv(compilerInput)) },
    { label: 'Download .DOCX', icon: <Download className="size-3.5" aria-hidden="true" />, run: onDocx },
    { label: 'LaTeX (.tex)', icon: <FileText className="size-3.5" aria-hidden="true" />, run: () => saveBlob(new Blob([compileLatexCv(compilerInput)], { type: 'text/plain;charset=utf-8' }), `${slug}-cv.tex`) },
    { label: 'Download .MD', icon: <FileText className="size-3.5" aria-hidden="true" />, run: () => saveBlob(new Blob([compileMarkdownCv(compilerInput)], { type: 'text/markdown;charset=utf-8' }), `${slug}-cv.md`) },
    { label: 'Guided Apply ↗', icon: <ExternalLink className="size-3.5" aria-hidden="true" />, run: onGuidedApply },
  ];
}

function useDismissMenu(open: boolean, menuRef: React.RefObject<HTMLDivElement | null>, close: () => void): void {
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent): void => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) close();
    };
    const onKeyDown = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') close();
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, menuRef, close]);
}

function ExportMenuDropdown({
  actions, locked, onPick,
}: {
  actions: ExportActionItem[]; locked: boolean; onPick: (run: () => void) => void;
}): ReactElement {
  return (
    <div role="menu" aria-label="Additional export formats" className="absolute end-0 top-full z-30 mt-1.5 min-w-[180px] rounded-lg border border-border-strong bg-surface p-1 shadow-lg">
      {actions.map((item) => (
        <button key={item.label} type="button" role="menuitem" disabled={locked} aria-label={item.ariaLabel} onClick={() => onPick(item.run)} className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-start text-xs font-medium text-ink transition-colors hover:bg-surface-subtle disabled:opacity-45">
          {item.icon}<span>{item.label}</span>
        </button>
      ))}
    </div>
  );
}

export function CvExportToolbar({ compilerInput, previewApplication, baseCv, selectedArchetype, theme, disabled = false }: CvExportToolbarProps): ReactElement {
  const [busy, setBusy] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const closeMenu = useCallback(() => setMenuOpen(false), []);
  useDismissMenu(menuOpen, menuRef, closeMenu);
  const slug = previewApplication.company.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'tailored';
  const actions = useMemo(
    () => buildExportActions(compilerInput, previewApplication, baseCv, selectedArchetype, theme, slug, setBusy),
    [compilerInput, previewApplication, baseCv, selectedArchetype, theme, slug],
  );
  const primaryAction = actions[0]!;
  const locked = disabled || busy !== null;

  return (
    <div ref={menuRef} className="relative flex items-center gap-1.5" role="group" aria-label="CV export formats">
      <button type="button" disabled={locked} onClick={primaryAction.run} className={PRIMARY_BTN}>
        {primaryAction.icon}<span>{busy === 'pdf' ? 'Exporting…' : primaryAction.label}</span>
      </button>
      <button type="button" disabled={locked} aria-haspopup="menu" aria-expanded={menuOpen} onClick={() => setMenuOpen((o) => !o)} className={SECONDARY_BTN}>
        <span>Export</span>
        <ChevronDown className={`size-3.5 transition-transform ${menuOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
      {menuOpen ? <ExportMenuDropdown actions={actions.slice(1)} locked={locked} onPick={(run) => { closeMenu(); run(); }} /> : null}
    </div>
  );
}

function CvArchetypeSelect(props: {
  archetype: CvArchetypePolicy; selectedArchetype: CvArchetypeId;
  onArchetypeChange: (next: CvArchetypeId) => void;
}): ReactElement {
  return (
    <div className="flex items-center gap-1.5">
      <label className="shrink-0 text-xs font-medium text-ink-secondary" htmlFor="cv-archetype-select">Format</label>
      <select
        id="cv-archetype-select"
        value={props.selectedArchetype}
        onChange={(e) => props.onArchetypeChange(e.target.value as CvArchetypeId)}
        className="min-w-[165px] rounded-md border border-border bg-surface px-2 py-1 text-xs text-ink"
      >
        <option value="auto">Auto ({props.archetype.label})</option>
        {ARCHETYPE_IDS.map((id) => (<option key={id} value={id}>{CV_ARCHETYPES[id].label}</option>))}
      </select>
    </div>
  );
}

function CvThemeSelect({ theme, onThemeChange }: { theme: CvVisualTheme; onThemeChange: (next: CvVisualTheme) => void }): ReactElement {
  return (
    <div className="flex items-center gap-1.5">
      <label className="shrink-0 text-xs font-medium text-ink-secondary" htmlFor="cv-theme-select">Style</label>
      <select
        id="cv-theme-select"
        value={theme}
        onChange={(e) => onThemeChange(e.target.value as CvVisualTheme)}
        className="min-w-[140px] rounded-md border border-border bg-surface px-2 py-1 text-xs text-ink"
      >
        {THEME_OPTIONS.map((opt) => (
          <option key={opt.id} value={opt.id}>{opt.label}</option>
        ))}
      </select>
    </div>
  );
}

export interface CvFormatExportBarProps extends CvExportToolbarProps {
  archetype: CvArchetypePolicy;
  atsReport?: AtsEvaluation | undefined;
  onThemeChange: (next: CvVisualTheme) => void;
  onArchetypeChange: (next: CvArchetypeId) => void;
  onOpenAtsXray?: (() => void) | undefined;
}

export function CvFormatExportBar({ archetype, theme, onThemeChange, selectedArchetype, onArchetypeChange, ...toolbarProps }: CvFormatExportBarProps): ReactElement {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="flex flex-wrap items-center gap-2.5">
        <CvArchetypeSelect archetype={archetype} selectedArchetype={selectedArchetype} onArchetypeChange={onArchetypeChange} />
        <CvThemeSelect theme={theme} onThemeChange={onThemeChange} />
      </div>
      <CvExportToolbar {...toolbarProps} theme={theme} selectedArchetype={selectedArchetype} />
    </div>
  );
}
