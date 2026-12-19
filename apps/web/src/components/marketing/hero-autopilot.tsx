'use client';

import type { CanonicalArchetypeId } from '@ja/core/country';
import type { CvVisualTheme } from '@ja/core/types';
import { Upload } from 'lucide-react';
import Link from 'next/link';
import { useCallback, useRef, useState, type ChangeEvent, type DragEvent, type ReactElement, type RefObject } from 'react';
import {
  ACCEPTED_TYPES,
  HERO_COPY,
  HERO_DEFAULTS,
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

function HeroMicroRow(): ReactElement {
  return (
    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-start">
      <Link
        href="/studio"
        className="rounded-sm text-sm font-medium text-ink-secondary underline-offset-4 transition-colors hover:text-ink hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt"
      >
        Open blank Studio →
      </Link>
      <Link
        href="/compare/aiapply"
        className="rounded-sm text-xs font-medium text-cobalt underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt"
      >
        See how it compares to AIApply
      </Link>
    </div>
  );
}

function HeroDropzone({ onFile, status, busy }: { onFile: (file: File) => void; status: string | null; busy: boolean }): ReactElement {
  const dz = useHeroDropzone(onFile);
  const boxTone = dz.dragging ? 'border-cobalt bg-cobalt-tint/50 ring-4 ring-cobalt/10' : 'border-border-strong bg-surface hover:border-cobalt';
  return (
    <div className="mt-6">
      <button
        type="button"
        onClick={dz.pick}
        onDragOver={dz.onDragOver}
        onDragLeave={dz.onDragLeave}
        onDrop={dz.onDrop}
        disabled={busy}
        className={`flex w-full cursor-pointer items-center gap-3.5 rounded-2xl border-2 border-dashed p-5 text-start shadow-sm transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt sm:p-6 ${boxTone}`}
      >
        <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-cobalt-btn text-ink-on-cobalt">
          <Upload className="h-5 w-5" aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <span className="block text-sm font-semibold text-ink">{HERO_COPY.dropTitle}</span>
          <span className="mt-0.5 block text-xs text-ink-secondary">{HERO_COPY.dropHint}</span>
        </div>
      </button>
      <input ref={dz.inputRef} type="file" accept={ACCEPTED_TYPES} className="sr-only" onChange={dz.onInput} aria-label="Upload CV file" />
      {status ? (
        <p className="mt-2 text-xs text-ink-secondary" role="status" aria-live="polite">
          {status}
        </p>
      ) : null}
      <HeroMicroRow />
    </div>
  );
}

function HeroAutopilotCopy(): ReactElement {
  return (
    <>
      <p className="text-xs font-medium text-cobalt">{HERO_COPY.badge}</p>
      <h1
        className="mt-3 font-serif text-4xl font-semibold leading-[1.06] tracking-[-0.025em] text-ink sm:text-5xl lg:text-[3.35rem]"
        style={{ textWrap: 'balance' }}
      >
        {HERO_COPY.headlineLead} {HERO_COPY.headlineAccent}
      </h1>
      <p className="mt-4 max-w-lg text-base leading-relaxed text-ink-secondary sm:text-lg">{HERO_COPY.description}</p>
    </>
  );
}

function HeroAutopilotLead({ hero }: { hero: HeroController }): ReactElement {
  return (
    <div className="text-start">
      <HeroAutopilotCopy />
      <HeroDropzone onFile={hero.handleFile} status={hero.status} busy={hero.busy} />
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
    <section className="bg-canvas py-10 sm:py-12 lg:py-14">
      <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:gap-12">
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
