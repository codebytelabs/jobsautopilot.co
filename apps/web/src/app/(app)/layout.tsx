import type { ReactElement, ReactNode } from 'react';
import { AppSidebar, MobileBottomNav } from '../../components/shell/app-sidebar';
import { AppTopbar } from '../../components/shell/app-topbar';
import { AutopilotProvider } from '../../lib/autopilot/autopilot-provider';

export default function AppShellLayout({
  children,
}: Readonly<{ children: ReactNode }>): ReactElement {
  return (
    <AutopilotProvider>
      <div className="flex min-h-dvh bg-canvas text-ink">
        <a href="#main-content" className="skip-link">
          Skip to workspace content
        </a>
        <AppSidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          <AppTopbar />
          <main id="main-content" className="min-w-0 flex-1 overflow-x-hidden p-4 pb-20 md:p-6 md:pb-6">
            {children}
          </main>
        </div>
        <MobileBottomNav />
      </div>
    </AutopilotProvider>
  );
}
