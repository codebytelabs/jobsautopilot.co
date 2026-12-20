'use client';

import { usePathname } from 'next/navigation';
import type { ReactElement, ReactNode } from 'react';
import { AppSidebar, MobileBottomNav } from './app-sidebar';
import { AppTopbar } from './app-topbar';
import { BetaFeedbackWidget } from './beta-feedback-widget';
import { WorkspaceGuideBubble } from './workspace-guide-bubble';

export function AppShellFrame({ children }: { children: ReactNode }): ReactElement {
  const pathname = usePathname();
  if (pathname === '/onboarding') {
    return (
      <div className="min-h-dvh bg-canvas text-ink">
        <a href="#main-content" className="skip-link">
          Skip to setup content
        </a>
        <main id="main-content" className="mx-auto min-w-0 max-w-4xl px-4 py-5 sm:px-6">
          {children}
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh bg-canvas text-ink">
      <a href="#main-content" className="skip-link">
        Skip to workspace content
      </a>
      <AppSidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <AppTopbar />
        <main id="main-content" className="min-w-0 flex-1 overflow-x-hidden p-4 pb-28 md:p-6 md:pb-8">
          {children}
        </main>
      </div>
      <MobileBottomNav />
      <WorkspaceGuideBubble />
      <BetaFeedbackWidget />
    </div>
  );
}
