import type { ReactElement } from 'react';
import { BentoCapabilities } from '../../components/marketing/bento-capabilities';
import { CvStandardsExplorer } from '../../components/marketing/cv-standards-explorer';
import { HeroAutopilot } from '../../components/marketing/hero-autopilot';
import { LivePipelineDemo } from '../../components/marketing/live-pipeline-demo';
import { MarketingFooter } from '../../components/marketing/marketing-footer';
import { MarketingNavbar } from '../../components/marketing/marketing-navbar';
import { PricingSection } from '../../components/marketing/pricing-section';

export default function MarketingHomePage(): ReactElement {
  return (
    <div className="min-h-dvh bg-canvas text-ink">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      <MarketingNavbar />
      <main id="main-content">
        <HeroAutopilot />
        <CvStandardsExplorer />
        <LivePipelineDemo />
        <BentoCapabilities />
        <PricingSection />
      </main>
      <MarketingFooter />
    </div>
  );
}
