'use client';

import { ArrowUpRight } from 'lucide-react';
import Link from 'next/link';
import type { ReactElement } from 'react';
import { useAutopilot } from '../../lib/autopilot/autopilot-provider';
import { isWorkspaceConfigured } from '../../lib/autopilot/seed-state';
import { WorkspaceOnboardingPrompt } from '../shell/workspace-onboarding-prompt';
import { ActionHoldTray } from './action-hold-tray';
import { ActiveLoopsGrid } from './active-loops-grid';
import { AutopilotKpiStrip } from './autopilot-kpi-strip';
import { LiveActivityStream } from './live-activity-stream';

function CommandHeader(): ReactElement {
  return (
    <header className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-surface p-5">
      <div className="space-y-1">
        <h1 className="font-sans text-2xl font-semibold tracking-tight text-ink">
          Autopilot Command Center
        </h1>
        <p className="text-sm text-ink-secondary">
          100% Grounded in Your CV across parallel Role Loops, tailored packets, and human-confirmed review.
        </p>
      </div>
      <Link
        href="/jobs"
        className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-lg border border-border bg-canvas px-3.5 text-xs font-medium text-ink transition-colors hover:border-border-strong"
      >
        <span>Open Jobs Portal</span>
        <ArrowUpRight className="size-3.5" aria-hidden="true" />
      </Link>
    </header>
  );
}

export function AutopilotDashboard(): ReactElement {
  const { state, isHydrated } = useAutopilot();
  if (isHydrated && !isWorkspaceConfigured(state)) {
    return <WorkspaceOnboardingPrompt surfaceTitle="Autopilot" />;
  }
  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
      <CommandHeader />
      <AutopilotKpiStrip />
      <ActiveLoopsGrid />
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="xl:col-span-7">
          <ActionHoldTray />
        </div>
        <div className="xl:col-span-5">
          <LiveActivityStream />
        </div>
      </div>
    </div>
  );
}
