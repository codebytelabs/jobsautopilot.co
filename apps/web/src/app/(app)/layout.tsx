import type { ReactElement, ReactNode } from 'react';
import { AppShellFrame } from '../../components/shell/app-shell-frame';
import { AutopilotProvider } from '../../lib/autopilot/autopilot-provider';

export default function AppShellLayout({
  children,
}: Readonly<{ children: ReactNode }>): ReactElement {
  return (
    <AutopilotProvider>
      <AppShellFrame>{children}</AppShellFrame>
    </AutopilotProvider>
  );
}
