'use client';

import { CV_ARCHETYPES, type CvArchetypePolicy } from '@ja/core/country';
import {
  compileLatexCv, compileMarkdownCv, compilePrintHtmlCv,
  type AtsEvaluation, type CvCompilerInput,
} from '@ja/core/tailoring';
import type { AppliedApplication, BaseCvProfile, CvArchetypeId, CvVisualTheme } from '@ja/core/types';
import { Download, ExternalLink, FileText, Printer } from 'lucide-react';
import { useMemo, useState, type ReactElement } from 'react';

const THEME_PILLS: { id: CvVisualTheme; label: string }[] = [
  { id: 'classic_engineering', label: "Jake's Classic" },
  { id: 'engineering_ats', label: 'Tech Dense ATS' },
  { id: 'harvard_finance', label: 'Harvard / Finance' },
  { id: 'modern_minimal', label: 'Modern Minimal' },
  { id: 'executive_international', label: 'Executive Global' },
];
const ARCHETYPE_IDS = Object.values(CV_ARCHETYPES).map((item) => item.id);
const BTN = 'inline-flex items-center gap-1.5 rounded-md border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-ink hover:bg-surface-subtle disabled:opacity-45';
const PRIMARY_BTN = 'inline-flex items-center gap-1.5 rounded-md bg-cobalt-btn px-2.5 py-1.5 text-xs font-semibold text-ink-on-cobalt transition-colors hover:bg-cobalt-hover disabled:opacity-45';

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

export function CvExportToolbar({ compilerInput, previewApplication, baseCv, selectedArchetype, theme, disabled = false }: CvExportToolbarProps): ReactElement {
  const [busy, setBusy] = useState<string | null>(null);
  const slug = previewApplication.company.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'tailored';
  const actions = useMemo(
    () => buildExportActions(compilerInput, previewApplication, baseCv, selectedArchetype, theme, slug, setBusy),
    [compilerInput, previewApplication, baseCv, selectedArchetype, theme, slug],
  );
  const locked = disabled || busy !== null;
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="CV export formats">
      {actions.map((item) => (
        <button key={item.label} type="button" disabled={locked} aria-label={item.ariaLabel} onClick={item.run} className={item.primary ? PRIMARY_BTN : BTN}>
          {item.icon}<span>{item.label}</span>
        </button>
      ))}
    </div>
  );
}

function CvArchetypeSelector(props: {
  archetype: CvArchetypePolicy; atsReport: AtsEvaluation; selectedArchetype: CvArchetypeId;
  onArchetypeChange: (next: CvArchetypeId) => void; onOpenAtsXray?: (() => void) | undefined;
}): ReactElement {
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-2">
      <label className="shrink-0 text-xs text-ink-secondary" htmlFor="cv-archetype-select">Format</label>
      <select id="cv-archetype-select" value={props.selectedArchetype} onChange={(e) => props.onArchetypeChange(e.target.value as CvArchetypeId)} className="min-w-0 flex-1 truncate rounded-md border border-border bg-surface px-2 py-1 text-xs text-ink">
        <option value="auto">Auto ({props.archetype.label})</option>
        {ARCHETYPE_IDS.map((id) => (<option key={id} value={id}>{CV_ARCHETYPES[id].label}</option>))}
      </select>
      <button type="button" onClick={props.onOpenAtsXray} className="tabular-telemetry rounded-md border border-border bg-surface px-2 py-1 text-[11px] text-ink-secondary transition-colors hover:border-cobalt-border hover:text-ink">
        ATS Parse {props.atsReport.score}/100 · {props.atsReport.estimatedPages}/{props.atsReport.maxPages} pg {props.archetype.paperSize.toUpperCase()}
      </button>
    </div>
  );
}

function CvThemePills({ theme, onThemeChange }: { theme: CvVisualTheme; onThemeChange: (next: CvVisualTheme) => void }): ReactElement {
  return (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label="CV theme">
      {THEME_PILLS.map((pill) => (
        <button key={pill.id} type="button" aria-pressed={theme === pill.id} onClick={() => onThemeChange(pill.id)} className={`rounded-md border px-2 py-1 text-[11px] font-medium ${theme === pill.id ? 'border-cobalt bg-cobalt-tint text-cobalt' : 'border-border bg-surface text-ink-secondary hover:text-ink'}`}>
          {pill.label}
        </button>
      ))}
    </div>
  );
}

export interface CvFormatExportBarProps extends CvExportToolbarProps {
  archetype: CvArchetypePolicy;
  atsReport: AtsEvaluation;
  onThemeChange: (next: CvVisualTheme) => void;
  onArchetypeChange: (next: CvArchetypeId) => void;
  onOpenAtsXray?: (() => void) | undefined;
}

export function CvFormatExportBar({ archetype, atsReport, theme, onThemeChange, selectedArchetype, onArchetypeChange, onOpenAtsXray, ...toolbarProps }: CvFormatExportBarProps): ReactElement {
  return (
    <div className="space-y-2">
      <CvArchetypeSelector archetype={archetype} atsReport={atsReport} selectedArchetype={selectedArchetype} onArchetypeChange={onArchetypeChange} onOpenAtsXray={onOpenAtsXray} />
      <CvThemePills theme={theme} onThemeChange={onThemeChange} />
      <CvExportToolbar {...toolbarProps} theme={theme} selectedArchetype={selectedArchetype} />
    </div>
  );
}
