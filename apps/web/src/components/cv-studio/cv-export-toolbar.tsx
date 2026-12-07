'use client';

import { CV_ARCHETYPES, type CvArchetypePolicy } from '@ja/core/country';
import type { AtsEvaluation, CvCompilerInput } from '@ja/core/tailoring';
import {
  compileLatexCv,
  compileMarkdownCv,
  compilePrintHtmlCv,
} from '@ja/core/tailoring';
import type { AppliedApplication, BaseCvProfile, CvArchetypeId, CvVisualTheme } from '@ja/core/types';
import { Download, FileText, Printer } from 'lucide-react';
import { useMemo, useState, type ReactElement } from 'react';

const THEME_PILLS: { id: CvVisualTheme; label: string }[] = [
  { id: 'classic_engineering', label: "Jake's Classic" },
  { id: 'modern_minimal', label: 'Modern Minimal' },
  { id: 'executive_international', label: 'Executive' },
];
const ARCHETYPE_IDS = Object.values(CV_ARCHETYPES).map((item) => item.id);

const BTN =
  'inline-flex items-center gap-1.5 rounded-md border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-ink hover:bg-surface-subtle disabled:opacity-45';

export interface CvExportToolbarProps {
  compilerInput: CvCompilerInput;
  previewApplication: AppliedApplication;
  baseCv: BaseCvProfile;
  selectedArchetype: CvArchetypeId;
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
  frame.style.position = 'fixed';
  frame.style.insetInlineEnd = '0';
  frame.style.insetBlockEnd = '0';
  frame.style.width = '0';
  frame.style.height = '0';
  frame.style.border = '0';
  frame.srcdoc = html;
  document.body.appendChild(frame);
  frame.onload = (): void => {
    const win = frame.contentWindow;
    if (!win) {
      frame.remove();
      return;
    }
    win.focus();
    win.print();
    window.setTimeout(() => frame.remove(), 1000);
  };
}

async function fetchDocx(
  app: AppliedApplication,
  baseCv: BaseCvProfile,
  archetype: CvArchetypeId,
  vault: CvCompilerInput['vault'],
): Promise<Blob | null> {
  const res = await fetch('/api/public/export-docx', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ application: app, baseCv, archetype, answerVault: vault }),
  });
  if (!res.ok) return null;
  return res.blob();
}

function buildExportLabels(
  compilerInput: CvCompilerInput,
  previewApplication: AppliedApplication,
  baseCv: BaseCvProfile,
  selectedArchetype: CvArchetypeId,
  slug: string,
  setBusy: (value: string | null) => void,
): { label: string; icon: ReactElement; run: () => void }[] {
  const onPdf = (): void => {
    setBusy('pdf');
    printHtmlCv(compilePrintHtmlCv(compilerInput));
    setBusy(null);
  };
  const onDocx = async (): Promise<void> => {
    setBusy('docx');
    try {
      const blob = await fetchDocx(previewApplication, baseCv, selectedArchetype, compilerInput.vault);
      if (blob) saveBlob(blob, `${slug}-cv.docx`);
    } finally {
      setBusy(null);
    }
  };
  const onTex = (): void => {
    saveBlob(new Blob([compileLatexCv(compilerInput)], { type: 'text/plain;charset=utf-8' }), `${slug}-cv.tex`);
  };
  const onMd = (): void => {
    saveBlob(new Blob([compileMarkdownCv(compilerInput)], { type: 'text/markdown;charset=utf-8' }), `${slug}-cv.md`);
  };
  return [
    { label: 'Save PDF', icon: <Printer className="size-3.5" aria-hidden="true" />, run: onPdf },
    { label: 'Download .DOCX', icon: <Download className="size-3.5" aria-hidden="true" />, run: () => void onDocx() },
    { label: 'LaTeX (.tex)', icon: <FileText className="size-3.5" aria-hidden="true" />, run: onTex },
    { label: 'Download .MD', icon: <FileText className="size-3.5" aria-hidden="true" />, run: onMd },
  ];
}

function useCvExportActions(
  compilerInput: CvCompilerInput,
  previewApplication: AppliedApplication,
  baseCv: BaseCvProfile,
  selectedArchetype: CvArchetypeId,
  slug: string,
): { locked: boolean; labels: { label: string; icon: ReactElement; run: () => void }[] } {
  const [busy, setBusy] = useState<string | null>(null);
  const labels = useMemo(
    () => buildExportLabels(compilerInput, previewApplication, baseCv, selectedArchetype, slug, setBusy),
    [compilerInput, previewApplication, baseCv, selectedArchetype, slug],
  );
  return { locked: busy !== null, labels };
}

export function CvExportToolbar({ compilerInput, previewApplication, baseCv, selectedArchetype, disabled = false }: CvExportToolbarProps): ReactElement {
  const slug = previewApplication.company.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'tailored';
  const { locked: exportLocked, labels } = useCvExportActions(compilerInput, previewApplication, baseCv, selectedArchetype, slug);
  const locked = disabled || exportLocked;
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="CV export formats">
      {labels.map((item) => (
        <button key={item.label} type="button" disabled={locked} onClick={item.run} className={BTN}>
          {item.icon}
          <span>{item.label}</span>
        </button>
      ))}
    </div>
  );
}

function CvArchetypeSelector(props: { archetype: CvArchetypePolicy; atsReport: AtsEvaluation; selectedArchetype: CvArchetypeId; onArchetypeChange: (next: CvArchetypeId) => void }): ReactElement {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <label className="text-xs text-ink-secondary" htmlFor="cv-archetype-select">Format</label>
      <select
        id="cv-archetype-select"
        value={props.selectedArchetype}
        onChange={(event) => props.onArchetypeChange(event.target.value as CvArchetypeId)}
        className="max-w-full rounded-md border border-border bg-surface px-2 py-1 text-xs text-ink"
      >
        <option value="auto">Auto ({props.archetype.label})</option>
        {ARCHETYPE_IDS.map((id) => (<option key={id} value={id}>{CV_ARCHETYPES[id].label}</option>))}
      </select>
      <span className="tabular-telemetry rounded-md border border-border bg-surface px-2 py-1 text-[11px] text-ink-secondary">
        ATS Parse {props.atsReport.score}/100 · {props.atsReport.estimatedPages}/{props.atsReport.maxPages} pg {props.archetype.paperSize.toUpperCase()}
      </span>
    </div>
  );
}

function CvThemePills({ theme, onThemeChange }: { theme: CvVisualTheme; onThemeChange: (next: CvVisualTheme) => void }): ReactElement {
  return (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label="CV theme">
      {THEME_PILLS.map((pill) => (
        <button
          key={pill.id}
          type="button"
          aria-pressed={theme === pill.id}
          onClick={() => onThemeChange(pill.id)}
          className={`rounded-md border px-2 py-1 text-[11px] font-medium ${theme === pill.id ? 'border-cobalt bg-cobalt-tint text-cobalt' : 'border-border bg-surface text-ink-secondary hover:text-ink'}`}
        >
          {pill.label}
        </button>
      ))}
    </div>
  );
}

export interface CvFormatExportBarProps extends CvExportToolbarProps {
  archetype: CvArchetypePolicy;
  atsReport: AtsEvaluation;
  theme: CvVisualTheme;
  onThemeChange: (next: CvVisualTheme) => void;
  onArchetypeChange: (next: CvArchetypeId) => void;
}

export function CvFormatExportBar({ archetype, atsReport, theme, onThemeChange, selectedArchetype, onArchetypeChange, ...toolbarProps }: CvFormatExportBarProps): ReactElement {
  return (
    <div className="space-y-2">
      <CvArchetypeSelector archetype={archetype} atsReport={atsReport} selectedArchetype={selectedArchetype} onArchetypeChange={onArchetypeChange} />
      <CvThemePills theme={theme} onThemeChange={onThemeChange} />
      <CvExportToolbar {...toolbarProps} selectedArchetype={selectedArchetype} />
    </div>
  );
}