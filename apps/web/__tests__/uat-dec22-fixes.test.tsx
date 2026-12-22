// @vitest-environment jsdom
import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import nextConfig from '../next.config';
import MarketingHomePage from '../src/app/(marketing)/page';
import PricingPage from '../src/app/(marketing)/pricing/page';
import NotFoundPage from '../src/app/not-found';
import { BillingPlanCard } from '../src/components/billing/billing-plan-card';
import { MarketingNavbar } from '../src/components/marketing/marketing-navbar';
import { HERO_CV_SAMPLE } from '../src/components/marketing/hero-paper-samples';
import { GuestPreviewNotice } from '../src/components/workspace-studio/guest-preview-notice';
import { SEED_BASE_CV } from '../src/lib/autopilot/seed-profile';
import { buildSampleDocxPayload } from '../src/lib/cv/build-docx-payload';

describe('UAT Dec 22 fixes (P1 #4, P1 #5, P2 #9)', () => {
  it('P1 #4: links directly to the public 160-case eval runner and dataset on /', () => {
    render(<MarketingHomePage />);
    const runnerLinks = screen.getAllByRole('link', { name: /160-case eval|0\.0% leak runner/i });
    expect(runnerLinks.length).toBeGreaterThanOrEqual(2);
    for (const link of runnerLinks) {
      expect(link).toHaveAttribute(
        'href',
        'https://github.com/codebytelabs/jobsautopilot.co/blob/main/services/engine/app/tailoring/eval_cli.py',
      );
    }
    expect(screen.getByRole('link', { name: 'dataset' })).toHaveAttribute(
      'href',
      'https://github.com/codebytelabs/jobsautopilot.co/blob/main/evals/datasets/150_fabrication_adversarial.jsonl',
    );
  });

  it('P1 #5: marks /pricing and billing cards as Closed Beta (preview, no charge) with clear auth links', () => {
    render(<PricingPage />);
    expect(screen.getAllByText(/Closed Beta \(preview, no charge\)/i).length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByRole('link', { name: 'Sign in' })[0]).toHaveAttribute('href', '/login');
    expect(screen.getAllByRole('link', { name: 'Create account' })[0]).toHaveAttribute('href', '/signup');
    expect(screen.getByRole('link', { name: 'Preview Starter ($12/mo)' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Preview 30-Day Sprint ($39)' })).toBeInTheDocument();

    const { container } = render(
      <BillingPlanCard id="sprint_30d" isCurrent={false} highlighted previewMode onSelect={() => undefined} />,
    );
    expect(container.textContent).toContain('Preview plan (no charge)');
  });

  it('P1 #5: exposes Sign in link in the marketing navbar', () => {
    render(<MarketingNavbar />);
    expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/login');
  });

  it('P1 #5: renders guest Closed Beta banner outside Suspense for unauthenticated /studio visitors', () => {
    render(<GuestPreviewNotice />);
    expect(screen.getByText(/Closed Beta \(preview, no charge\)/i)).toBeInTheDocument();
    expect(screen.getByText(/Guest mode using local browser storage \(3 free exports active\)\./i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/login');
    expect(screen.getByRole('link', { name: 'Pricing' })).toHaveAttribute('href', '/pricing');
  });

  it('P2 #9: permanently redirects /templates to /#cv-standards and renders styled not-found page', async () => {
    const redirects = await nextConfig.redirects?.();
    expect(redirects).toEqual(
      expect.arrayContaining([
        { source: '/templates', destination: '/#cv-standards', permanent: true },
        { source: '/templates/:path*', destination: '/#cv-standards', permanent: true },
      ]),
    );

    render(<NotFoundPage />);
    expect(screen.getByRole('heading', { name: /We could not find that page/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'CV Templates' })).toHaveAttribute('href', '/#cv-standards');
  });

  it('P2 #9: replaces example.com demo CV placeholders with RFC 6761 example.invalid', () => {
    expect(SEED_BASE_CV.email).toBe('alex.rivera@example.invalid');
    expect(buildSampleDocxPayload('americas_letter').contact.email).toBe('jordan.taylor@example.invalid');
    expect(HERO_CV_SAMPLE.contactParts.join(' ')).toContain('john.doe@example.invalid');
    expect(HERO_CV_SAMPLE.contactParts.join(' ')).not.toContain('example.com');
  });
});
