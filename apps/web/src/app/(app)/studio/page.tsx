import type { Metadata } from 'next';
import { Suspense, type ReactElement } from 'react';
import { GuestPreviewNotice } from '../../../components/workspace-studio/guest-preview-notice';
import { ThreePaneStudio } from '../../../components/workspace-studio/three-pane-studio';
import { buildPageMetadata } from '../../../lib/seo/site-metadata';

export const metadata: Metadata = buildPageMetadata({
  title: 'Fact-Locked CV Studio',
  description:
    'Tailor your CV per role with zero hallucinated skills. Preview 5 RenderCV themes, inspect ATS X-Ray, and export PDF, DOCX, LaTeX, and YAML.',
  path: '/studio',
});

function StudioFallback(): ReactElement {
  return (
    <section className="py-2">
      <h1 className="sr-only">JobsAutopilot CV Studio</h1>
      <p className="text-sm text-ink-secondary">Loading studio…</p>
    </section>
  );
}

export default function StudioPage(): ReactElement {
  return (
    <div className="w-full min-w-0">
      <GuestPreviewNotice />
      <Suspense fallback={<StudioFallback />}>
        <ThreePaneStudio />
      </Suspense>
    </div>
  );
}