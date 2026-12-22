import type { ReactElement } from 'react';
import { BentoCapabilities } from '../../components/marketing/bento-capabilities';
import { CvStandardsExplorer } from '../../components/marketing/cv-standards-explorer';
import { FaqSection, LANDING_FAQS } from '../../components/marketing/faq-section';
import { HeroAutopilot } from '../../components/marketing/hero-autopilot';
import { HeroProductFilm } from '../../components/marketing/hero-product-film';
import { LivePipelineDemo } from '../../components/marketing/live-pipeline-demo';
import { PricingSection } from '../../components/marketing/pricing-section';
import { TrustProofStrip } from '../../components/marketing/trust-proof-strip';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://jobsautopilot.co';
const PUBLISHER_ORG = {
  '@type': 'Organization',
  name: 'Codebyte Labs',
  url: 'https://codebytelabs.com',
} as const;

function buildHomeStructuredData(): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        name: 'JobsAutopilot',
        url: SITE_URL,
        email: 'privacy@jobsautopilot.co',
        parentOrganization: PUBLISHER_ORG,
      },
      {
        '@type': 'SoftwareApplication',
        name: 'JobsAutopilot',
        applicationCategory: 'BusinessApplication',
        operatingSystem: 'Web',
        url: SITE_URL,
        publisher: PUBLISHER_ORG,
        offers: [
          { '@type': 'Offer', name: 'Free Explorer', price: '0', priceCurrency: 'USD' },
          { '@type': 'Offer', name: 'Starter Monthly', price: '12', priceCurrency: 'USD' },
          { '@type': 'Offer', name: '30-Day Sprint Pass', price: '39', priceCurrency: 'USD' },
          { '@type': 'Offer', name: '90-Day Pass', price: '79', priceCurrency: 'USD' },
          { '@type': 'Offer', name: 'Pro Monthly', price: '29', priceCurrency: 'USD' },
        ],
      },
      {
        '@type': 'FAQPage',
        mainEntity: LANDING_FAQS.map((item) => ({
          '@type': 'Question',
          name: item.question,
          acceptedAnswer: { '@type': 'Answer', text: item.answer },
        })),
      },
    ],
  };
}

export default function MarketingHomePage(): ReactElement {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(buildHomeStructuredData()) }}
      />
      <HeroAutopilot />
      <HeroProductFilm />
      <TrustProofStrip />
      <LivePipelineDemo />
      <CvStandardsExplorer />
      <BentoCapabilities />
      <PricingSection />
      <FaqSection />
    </>
  );
}
