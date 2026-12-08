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
    <div className="mt-5">
      <button
        type="button"
        onClick={dz.pick}
        onDragOver={dz.onDragOver}
        onDragLeave={dz.onDragLeave}
        onDrop={dz.onDrop}
        disabled={busy}
        className={`flex w-full items-center gap-3 rounded-xl border border-dashed px-4 py-4 text-start transition-colors ${boxTone}`}
      >
        <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-cobalt-border bg-cobalt-tint text-cobalt">
          <Upload className="h-4 w-4" aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <span className="block text-sm font-medium text-ink">{HERO_COPY.dropTitle}</span>
          <span className="block text-xs text-ink-tertiary">{HERO_COPY.dropHint}</span>
        </div>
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
      <p className="text-xs font-medium text-cobalt">Borderless CV Studio · Human-Confirmed Submissions</p>
      <h1
        className="mt-3 font-serif text-3xl font-semibold tracking-[-0.02em] text-ink sm:text-[2.75rem] sm:leading-[1.08]"
        style={{ textWrap: 'balance' }}
      >
        {HERO_COPY.headlineLead} {HERO_COPY.headlineAccent}
      </h1>
      <p className="mt-3.5 max-w-xl text-base leading-relaxed text-ink-secondary">{HERO_COPY.description}</p>
    </>
  );
}

function HeroAutopilotCtas(): ReactElement {
  return (
    <div className="mt-5 flex flex-wrap gap-3">
      <Link
        href="/onboarding"
        className="inline-flex items-center gap-2 rounded-lg bg-cobalt-btn px-5 py-2.5 text-sm font-semibold text-ink-on-cobalt shadow-sm transition-colors hover:bg-cobalt-hover"
      >
        {HERO_COPY.primaryCta}
        <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
      </Link>
      <Link
        href="/studio?demo=1"
        className="inline-flex items-center rounded-lg border border-border-strong bg-surface px-4 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-surface-subtle"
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
      <HeroAutopilotCtas />
      <HeroDropzone onFile={hero.handleFile} status={hero.status} busy={hero.busy} />
      <Link href="/studio?demo=1" className="mt-2 inline-block text-xs font-medium text-cobalt hover:underline">
        {HERO_COPY.sampleLink}
      </Link>
      <RegionPills activeLabel={hero.regionLabel} onSelect={hero.handleRegionSelect} />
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
    <section className="border-b border-border pt-8 pb-10 sm:pt-10 sm:pb-12">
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
