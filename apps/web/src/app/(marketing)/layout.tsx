import type { ReactElement, ReactNode } from 'react';
import { MarketingFooter } from '../../components/marketing/marketing-footer';
import { MarketingNavbar } from '../../components/marketing/marketing-navbar';

export default function MarketingLayout({
  children,
}: Readonly<{ children: ReactNode }>): ReactElement {
  return (
    <div className="min-h-dvh bg-canvas text-ink">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      <MarketingNavbar />
      <main id="main-content">{children}</main>
      <MarketingFooter />
    </div>
  );
}
