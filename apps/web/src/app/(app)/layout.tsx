import type { ReactElement, ReactNode } from 'react';
import { SoftPaywallModal } from '../../components/billing/soft-paywall-modal';
import { AppShellFrame } from '../../components/shell/app-shell-frame';
import { AutopilotProvider } from '../../lib/autopilot/autopilot-provider';
import { EntitlementProvider } from '../../lib/billing/entitlement-provider';

export default function AppShellLayout({
  children,
}: Readonly<{ children: ReactNode }>): ReactElement {
  return (
    <AutopilotProvider>
      <EntitlementProvider>
        <AppShellFrame>{children}</AppShellFrame>
        <SoftPaywallModal />
      </EntitlementProvider>
    </AutopilotProvider>
  );
}
