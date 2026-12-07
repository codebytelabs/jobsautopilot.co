import type { ReactElement, ReactNode } from 'react';
import { ToolsSubnav } from '../../../components/marketing/tools-subnav';

export default function ToolsLayout({
  children,
}: Readonly<{ children: ReactNode }>): ReactElement {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <ToolsSubnav />
      {children}
    </div>
  );
}
