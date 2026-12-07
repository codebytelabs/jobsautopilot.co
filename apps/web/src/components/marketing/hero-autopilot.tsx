'use client';

import type { CanonicalArchetypeId } from '@ja/core/country';
import type { CvVisualTheme } from '@ja/core/types';
import { ArrowUpRight, Upload } from 'lucide-react';
import Link from 'next/link';
import { useCallback, useRef, useState, type ChangeEvent, type DragEvent, type ReactElement, type RefObject } from 'react';
import { ACCEPTED_TYPES, parseCvFile, persistUpload, REGION_PILLS } from './hero-cv-upload';
import { HeroPaperMorph } from './hero-paper-morph';

function HeroDropzoneButton({
  dragging,
  busy,
  onPick,
  onDragOver,
  onDragLeave,
  onDrop,
}: {
  dragging: boolean;
  busy: boolean;
  onPick: () => void;
  onDragOver: (e: DragEvent<HTMLButtonElement>) => void;
  onDragLeave: () => void;
  onDrop: (e: DragEvent<HTMLButtonElement>) => void;
}): ReactElement {
  return (
    <button
      type="button"
      onClick={onPick}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      disabled={busy}
      className={`flex w-full flex-col items-center gap-2 rounded-xl border border-dashed px-4 py-8 text-center transition-colors ${
        dragging ? 'border-cobalt bg-cobalt-tint/40' : 'border-border-strong bg-surface hover:border-cobalt'
      }`}
    >
      <Upload className="h-6 w-6 text-cobalt" aria-hidden="true" />
      <span className="text-sm font-medium text-ink">Drop your CV (.pdf / .docx / .txt)</span>
      <span className="text-xs text-ink-tertiary">or click to browse — parsed locally, then opens your studio</span>
    </button>
  );
}

function useHeroDropzone(onFile: (file: File) => void): {
  inputRef: RefObject<HTMLInputElement | null>;
  dragging: boolean;
  pick: () => void;
  onInput: (e: ChangeEvent<HTMLInputElement>) => void;
  onDrop: (e: DragEvent<HTMLButtonElement>) => void;
  onDragOver: (e: DragEvent<HTMLButtonElement>) => void;
  onDragLeave: () => void;
} {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const pick = (): void => {
    inputRef.current?.click();
  };
  const onInput = (e: ChangeEvent<HTMLInputElement>): void => {
    const file = e.target.files?.[0];
    if (file) onFile(file);
  };
  const onDrop = (e: DragEvent<HTMLButtonElement>): void => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) onFile(file);
  };
  const onDragOver = (e: DragEvent<HTMLButtonElement>): void => {
    e.preventDefault();
    setDragging(true);
  };
  const onDragLeave = (): void => {
    setDragging(false);
  };
  return { inputRef, dragging, pick, onInput, onDrop, onDragOver, onDragLeave };
}

function HeroDropzone({
  onFile,
  status,
  busy,
}: {
  onFile: (file: File) => void;
  status: string | null;
  busy: boolean;
}): ReactElement {
  const dropzone = useHeroDropzone(onFile);
  return (
    <div className="mt-6">
      <HeroDropzoneButton dragging={dropzone.dragging} busy={busy} onPick={dropzone.pick} onDragOver={dropzone.onDragOver} onDragLeave={dropzone.onDragLeave} onDrop={dropzone.onDrop} />
      <input ref={dropzone.inputRef} type="file" accept={ACCEPTED_TYPES} className="sr-only" onChange={dropzone.onInput} aria-label="Upload CV file" />
      {status ? <p className="mt-2 text-xs text-ink-secondary">{status}</p> : null}
    </div>
  );
}

function RegionPills({
  activeLabel,
  onSelect,
}: {
  activeLabel: string;
  onSelect: (archetype: CanonicalArchetypeId, label: string) => void;
}): ReactElement {
  return (
    <div className="mt-4">
      <p className="text-xs font-medium text-ink-secondary">Target anywhere</p>
      <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Target regions">
        {REGION_PILLS.map((pill) => {
          const pressed = pill.label === activeLabel;
          return (
            <button
              key={pill.label}
              type="button"
              aria-pressed={pressed}
              onClick={() => onSelect(pill.archetype, pill.label)}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                pressed
                  ? 'border-cobalt bg-cobalt-tint text-cobalt'
                  : 'border-border bg-surface text-ink-secondary hover:border-border-strong'
              }`}
            >
              {pill.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function openStudioAfterUpload(): void {
  if (typeof window !== 'undefined') window.location.assign('/studio');
}

function HeroAutopilotCopy(): ReactElement {
  return (
    <>
      <div className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1 text-xs font-medium text-ink-secondary">
        <span className="h-2 w-2 rounded-full bg-emerald" aria-hidden="true" />
        Borderless Career Studio · All countries
      </div>
      <h1 className="mt-5 font-sans text-4xl font-semibold tracking-tight text-ink sm:text-5xl sm:leading-[1.08]">
        One Base CV. Tailored to any country &amp; role.
        <span className="mt-2 block text-cobalt">Put your entire job hunt on Autopilot.</span>
      </h1>
      <p className="mt-4 max-w-xl text-base leading-relaxed text-ink-secondary">
        Applied at 10× reach with verified re-stitching, regional CV formats, and 1-click Quick-Fill packets — never
        invented resume claims.
      </p>
    </>
  );
}

function HeroAutopilotCtas(): ReactElement {
  return (
    <div className="mt-8 flex flex-wrap gap-3">
      <Link
        href="/studio"
        className="inline-flex items-center gap-2 rounded-lg bg-cobalt px-5 py-3 text-sm font-semibold text-surface shadow-sm transition-opacity hover:opacity-90"
      >
        Launch 3-Pane Studio
        <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
      </Link>
      <Link
        href="/onboarding"
        className="inline-flex items-center rounded-lg border border-border-strong bg-surface px-5 py-3 text-sm font-medium text-ink transition-colors hover:bg-surface-subtle"
      >
        Guided 30s setup
      </Link>
    </div>
  );
}

function HeroAutopilotLead({
  status,
  busy,
  regionLabel,
  onFile,
  onRegionSelect,
}: {
  status: string | null;
  busy: boolean;
  regionLabel: string;
  onFile: (file: File) => void;
  onRegionSelect: (id: CanonicalArchetypeId, label: string) => void;
}): ReactElement {
  return (
    <div className="text-start">
      <HeroAutopilotCopy />
      <HeroDropzone onFile={onFile} status={status} busy={busy} />
      <Link href="/onboarding" className="mt-2 inline-block text-xs font-medium text-cobalt hover:underline">
        or try the sample senior CV in guided 30s setup
      </Link>
      <RegionPills activeLabel={regionLabel} onSelect={onRegionSelect} />
      <HeroAutopilotCtas />
    </div>
  );
}

function useHeroAutopilotController(): {
  archetypeId: CanonicalArchetypeId;
  setArchetypeId: (id: CanonicalArchetypeId) => void;
  theme: CvVisualTheme;
  setTheme: (theme: CvVisualTheme) => void;
  status: string | null;
  busy: boolean;
  regionLabel: string;
  handleFile: (file: File) => void;
  handleRegionSelect: (id: CanonicalArchetypeId, label: string) => void;
} {
  const [archetypeId, setArchetypeId] = useState<CanonicalArchetypeId>('eu_dach_a4');
  const [theme, setTheme] = useState<CvVisualTheme>('classic_engineering');
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [regionLabel, setRegionLabel] = useState('Worldwide Remote');

  const handleFile = useCallback(async (file: File) => {
    setBusy(true);
    setStatus(`Reading ${file.name}…`);
    const result = await parseCvFile(file);
    setBusy(false);
    if (!result.ok) {
      setStatus('Could not parse that file. Try a text-based PDF or DOCX.');
      return;
    }
    persistUpload(result.baseCv, result.loops);
    setStatus('CV saved — opening studio…');
    openStudioAfterUpload();
  }, []);

  const handleRegionSelect = useCallback((id: CanonicalArchetypeId, label: string) => {
    setRegionLabel(label);
    setArchetypeId(id);
  }, []);

  return { archetypeId, setArchetypeId, theme, setTheme, status, busy, regionLabel, handleFile, handleRegionSelect };
}

export function HeroAutopilot(): ReactElement {
  const hero = useHeroAutopilotController();

  return (
    <section className="border-b border-border pt-12 pb-14 sm:pt-16 sm:pb-20">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 sm:px-6 lg:grid-cols-2 lg:items-start lg:gap-12">
        <HeroAutopilotLead
          status={hero.status}
          busy={hero.busy}
          regionLabel={hero.regionLabel}
          onFile={hero.handleFile}
          onRegionSelect={hero.handleRegionSelect}
        />
        <HeroPaperMorph
          archetypeId={hero.archetypeId}
          theme={hero.theme}
          onArchetypeChange={hero.setArchetypeId}
          onThemeChange={hero.setTheme}
        />
      </div>
    </section>
  );
}