'use client';

import { ArrowRight, Compass, X } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState, type ReactElement } from 'react';
import { useAutopilot } from '../../lib/autopilot/autopilot-provider';
import { isWorkspaceConfigured } from '../../lib/autopilot/seed-state';

const GUIDE_DISMISSED_KEY = 'ja.workspace_guide.dismissed.v1';

interface GuideStep {
  title: string;
  body: string;
  ctaLabel: string;
  href: string;
}

const GUIDE_STEPS: readonly GuideStep[] = [
  {
    title: '1. Start with your real Base CV',
    body: 'Drop a PDF, DOCX, or TXT resume in Studio or Setup. Parsed locally with zero invented claims.',
    ctaLabel: 'Open Setup',
    href: '/onboarding',
  },
  {
    title: '2. Match boards or paste any job URL',
    body: 'Browse live ATS boards or paste a Greenhouse, Lever, or Ashby URL for instant tailoring.',
    ctaLabel: 'Browse Jobs',
    href: '/jobs',
  },
  {
    title: '3. Export A4 / Letter & stay in control',
    body: 'Download verified PDF/DOCX sheets and configure your own guardrails in Settings. You always click Submit.',
    ctaLabel: 'Check Settings',
    href: '/settings',
  },
];

function GuideFooter({
  stepIndex,
  onSkip,
  onNext,
}: {
  stepIndex: number;
  onSkip: () => void;
  onNext: () => void;
}): ReactElement {
  const step = GUIDE_STEPS[stepIndex] ?? GUIDE_STEPS[0]!;
  const isLast = stepIndex >= GUIDE_STEPS.length - 1;
  return (
    <div className="mt-3 flex items-center justify-between gap-2 border-t border-border pt-2.5">
      <Link href={step.href} className="inline-flex items-center gap-1 text-xs font-medium text-cobalt hover:underline">
        <span>{step.ctaLabel}</span>
        <ArrowRight className="size-3" aria-hidden="true" />
      </Link>
      <div className="flex items-center gap-1.5">
        <button type="button" onClick={onSkip} className="rounded-md px-2 py-1 text-xs text-ink-tertiary hover:bg-surface-subtle hover:text-ink">
          Skip
        </button>
        <button type="button" onClick={isLast ? onSkip : onNext} className="rounded-md bg-cobalt-btn px-2.5 py-1 text-xs font-semibold text-ink-on-cobalt hover:bg-cobalt-hover">
          {isLast ? 'Got it' : 'Next'}
        </button>
      </div>
    </div>
  );
}

export function WorkspaceGuideBubble(): ReactElement | null {
  const { state, isHydrated } = useAutopilot();
  const [dismissed, setDismissed] = useState(true);
  const [stepIndex, setStepIndex] = useState(0);

  useEffect(() => {
    try {
      setDismissed(window.localStorage.getItem(GUIDE_DISMISSED_KEY) === '1');
    } catch {
      setDismissed(false);
    }
  }, []);

  const handleDismiss = (): void => {
    setDismissed(true);
    try {
      window.localStorage.setItem(GUIDE_DISMISSED_KEY, '1');
    } catch {
      // Ignore private-browsing storage errors.
    }
  };

  if (!isHydrated || dismissed || isWorkspaceConfigured(state)) return null;
  const step = GUIDE_STEPS[stepIndex] ?? GUIDE_STEPS[0]!;

  return (
    <aside
      aria-label="Quick start guide"
      className="fixed bottom-20 start-4 z-30 w-[300px] max-w-[calc(100vw-2rem)] rounded-xl border border-border-strong bg-surface p-3.5 shadow-md md:bottom-4"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-cobalt">
          <Compass className="size-3.5" aria-hidden="true" />
          <span>Quick guide · {stepIndex + 1}/{GUIDE_STEPS.length}</span>
        </span>
        <button type="button" onClick={handleDismiss} aria-label="Skip workspace guide" className="rounded p-0.5 text-ink-tertiary hover:bg-surface-subtle hover:text-ink">
          <X className="size-3.5" aria-hidden="true" />
        </button>
      </div>
      <p className="mt-2 text-xs font-semibold text-ink">{step.title}</p>
      <p className="mt-1 text-xs leading-relaxed text-ink-secondary">{step.body}</p>
      <GuideFooter stepIndex={stepIndex} onSkip={handleDismiss} onNext={() => setStepIndex((i) => Math.min(GUIDE_STEPS.length - 1, i + 1))} />
    </aside>
  );
}
