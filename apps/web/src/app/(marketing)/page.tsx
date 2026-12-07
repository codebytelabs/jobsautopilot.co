import type { ReactElement } from 'react';
import { BentoCapabilities } from '../../components/marketing/bento-capabilities';
import { CvStandardsExplorer } from '../../components/marketing/cv-standards-explorer';
import { HeroAutopilot } from '../../components/marketing/hero-autopilot';
import { LivePipelineDemo } from '../../components/marketing/live-pipeline-demo';
import { PricingSection } from '../../components/marketing/pricing-section';

export default function MarketingHomePage(): ReactElement {
  return (
    <>
      <HeroAutopilot />
      <CvStandardsExplorer />
      <LivePipelineDemo />
      <BentoCapabilities />
      <PricingSection />
    </>
  );
}
