import type { Metadata } from 'next';
import type { ReactElement } from 'react';
import { OnboardingWizard } from '../../../components/onboarding-v2/onboarding-wizard';
import { buildPageMetadata } from '../../../lib/seo/site-metadata';

export const metadata: Metadata = buildPageMetadata({
  title: '2-Minute Autopilot Setup',
  description:
    'Upload your Base CV, configure regional Role Loops, set compensation floors, and launch human-in-the-loop job matching in two minutes.',
  path: '/onboarding',
});

export default function OnboardingPage(): ReactElement {
  return <OnboardingWizard />;
}
