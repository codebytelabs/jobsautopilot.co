'use client';

import type { CanonicalArchetypeId } from '@ja/core/country';
import type { CvVisualTheme } from '@ja/core/types';
import { ArrowUpRight, Upload } from 'lucide-react';
import Link from 'next/link';
import { useCallback, useRef, useState, type ChangeEvent, type DragEvent, type ReactElement, type RefObject } from 'react';
import {
  ACCEPTED_TYPES,
  HERO_COPY,
  HERO_DEFAULTS,
  REGION_PILLS,
  uploadHeroCv,
  type HeroController,
} from './hero-cv-upload';
import { HeroPaperMorph } from './hero-paper-morph';

interface DropzoneHandlers {
  inputRef: RefObject<HTMLInputElement | null>;
  dragging: boolean;
  pick: () => void;
  onInput: (e: ChangeEvent<HTMLInputElement>) => void;
  onDrop: (e: DragEvent<HTMLButtonElement>) => void;
  onDragOver: (e: DragEvent<HTMLButtonElement>) => void;
  onDragLeave: () => void;
}

function useHeroDropzone(onFile: (file: File) => void): DropzoneHandlers {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const pick = (): void => inputRef.current?.click();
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
  const onDragLeave = (): void => setDragging(false);
  return { inputRef, dragging, pick, onInput, onDrop, onDragOver, onDragLeave };
}

function HeroDropzone({ onFile, status, busy }: { onFile: (file: File) => void; status: string | null; busy: boolean }): ReactElement {
  const dz = useHeroDropzone(onFile);
  const boxTone = dz.dragging ? 'border-cobalt bg-cobalt-tint/40' : 'border-border-strong bg-surface hover:border-cobalt';
  return (
    <div className="mt-6">
      <button
        type="button"
        onClick={dz.pick}
        onDragOver={dz.onDragOver}
        onDragLeave={dz.onDragLeave}
        onDrop={dz.onDrop}
        disabled={busy}
        className={`flex w-full flex-col items-center gap-2 rounded-xl border border-dashed px-4 py-8 text-center transition-colors ${boxTone}`}
      >
        <Upload className="h-6 w-6 text-cobalt" aria-hidden="true" />
        <span className="text-sm font-medium text-ink">{HERO_COPY.dropTitle}</span>
        <span className="text-xs text-ink-tertiary">{HERO_COPY.dropHint}</span>
      </button>
      <input ref={dz.inputRef} type="file" accept={ACCEPTED_TYPES} className="sr-only" onChange={dz.onInput} aria-label="Upload CV file" />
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
      <p className="text-xs font-medium text-ink-secondary">{HERO_COPY.regionsLabel}</p>
      <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Target regions">
        {REGION_PILLS.map((pill) => {
          const pressed = pill.label === activeLabel;
          const tone = pressed
            ? 'border-cobalt bg-cobalt-tint text-cobalt'
            : 'border-border bg-surface text-ink-secondary hover:border-border-strong';
          return (
            <button
              key={pill.label}
              type="button"
              aria-pressed={pressed}
              onClick={() => onSelect(pill.archetype, pill.label)}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${tone}`}
            >
              {pill.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function HeroAutopilotCopy(): ReactElement {
  return (
    <>
      <div className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1 text-xs font-medium text-ink-secondary">
        <span className="h-2 w-2 rounded-full bg-emerald" aria-hidden="true" />
        {HERO_COPY.badge}
      </div>
      <h1 className="mt-5 font-sans text-4xl font-semibold tracking-tight text-ink sm:text-5xl sm:leading-[1.08]">
        {HERO_COPY.headlineLead}
        <span className="mt-2 block text-cobalt">{HERO_COPY.headlineAccent}</span>
      </h1>
      <p className="mt-4 max-w-xl text-base leading-relaxed text-ink-secondary">{HERO_COPY.description}</p>
    </>
  );
}

function HeroAutopilotCtas(): ReactElement {
  return (
    <div className="mt-8 flex flex-wrap gap-3">
      <Link
        href="/studio"
        className="inline-flex items-center gap-2 rounded-lg bg-cobalt-btn px-5 py-3 text-sm font-semibold text-ink-on-cobalt shadow-sm transition-colors hover:bg-cobalt-hover"
      >
        {HERO_COPY.primaryCta}
        <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
      </Link>
      <Link
        href="/onboarding"
        className="inline-flex items-center rounded-lg border border-border-strong bg-surface px-5 py-3 text-sm font-medium text-ink transition-colors hover:bg-surface-subtle"
      >
        {HERO_COPY.secondaryCta}
      </Link>
    </div>
  );
}

function HeroAutopilotLead({ hero }: { hero: HeroController }): ReactElement {
  return (
    <div className="text-start">
      <HeroAutopilotCopy />
      <HeroDropzone onFile={hero.handleFile} status={hero.status} busy={hero.busy} />
      <Link href="/onboarding" className="mt-2 inline-block text-xs font-medium text-cobalt hover:underline">
        {HERO_COPY.sampleLink}
      </Link>
      <RegionPills activeLabel={hero.regionLabel} onSelect={hero.handleRegionSelect} />
      <HeroAutopilotCtas />
    </div>
  );
}

function useHeroAutopilotController(): HeroController {
  const [archetypeId, setArchetypeId] = useState<CanonicalArchetypeId>(HERO_DEFAULTS.archetypeId);
  const [theme, setTheme] = useState<CvVisualTheme>(HERO_DEFAULTS.theme);
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [regionLabel, setRegionLabel] = useState(HERO_DEFAULTS.regionLabel);

  const handleFile = useCallback((file: File): void => {
    void (async () => {
      setBusy(true);
      try {
        await uploadHeroCv(file, setStatus);
      } finally {
        setBusy(false);
      }
    })();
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
        <HeroAutopilotLead hero={hero} />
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
