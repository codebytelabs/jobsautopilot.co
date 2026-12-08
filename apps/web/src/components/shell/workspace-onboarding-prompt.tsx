'use client';

import { ArrowRight, Compass, FileUp } from 'lucide-react';
import Link from 'next/link';
import type { ReactElement } from 'react';
import { useAutopilot } from '../../lib/autopilot/autopilot-provider';

export function WorkspaceOnboardingPrompt({ surfaceTitle }: { surfaceTitle: string }): ReactElement {
  const { resetDemoWorkspace } = useAutopilot();

  return (
    <section
      aria-label={`${surfaceTitle} setup prompt`}
      className="mx-auto my-8 max-w-2xl rounded-2xl border border-border bg-surface p-8 text-center shadow-sm"
    >
      <div className="mx-auto mb-4 flex size-11 items-center justify-center rounded-xl border border-cobalt-border bg-cobalt-tint text-cobalt">
        <FileUp className="size-5" aria-hidden="true" />
      </div>
      <h1 className="font-serif text-2xl font-semibold tracking-tight text-ink">
        Start {surfaceTitle} with your real CV
      </h1>
      <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-ink-secondary">
        Upload your resume once in our 60-second setup to generate tailored role tracks and live job matches — or load our sample senior engineering workspace to explore first.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/onboarding"
          className="inline-flex h-10 items-center gap-2 rounded-lg bg-cobalt-btn px-4 text-sm font-semibold text-ink-on-cobalt hover:bg-cobalt-hover"
        >
          <span>Upload CV &amp; Set Up</span>
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
        <button
          type="button"
          onClick={resetDemoWorkspace}
          className="inline-flex h-10 items-center gap-2 rounded-lg border border-border-strong bg-surface px-4 text-sm font-medium text-ink hover:bg-surface-subtle"
        >
          <Compass className="size-4 text-cobalt" aria-hidden="true" />
          <span>Explore Sample Profile (Alex Rivera)</span>
        </button>
      </div>
    </section>
  );
}
