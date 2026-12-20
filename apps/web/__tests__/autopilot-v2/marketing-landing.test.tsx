// @vitest-environment jsdom
import React from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';
import MarketingHomePage from '../../src/app/(marketing)/page';
import { MarketingNavbar } from '../../src/components/marketing/marketing-navbar';
import { PricingSection } from '../../src/components/marketing/pricing-section';
import { StepCvUpload } from '../../src/components/onboarding-v2/step-cv-upload';
import { SEED_BASE_CV } from '../../src/lib/autopilot/seed-profile';

const BANNED_JARGON = [
  'Truth Ledger',
  'Build Truth Ledger',
  '8 Country Packs',
  'Human Submit Gate',
  'Fabrication Gate',
] as const;

describe('marketing landing page (/)', () => {
  it('renders plain-English copy with zero banned internal jargon', () => {
    const { container } = render(<MarketingHomePage />);
    const fullText = container.textContent ?? '';

    for (const phrase of BANNED_JARGON) {
      expect(fullText).not.toContain(phrase);
    }
    expect(
      screen.getByRole('heading', { name: /Put your entire job hunt on Autopilot/i }),
    ).toBeInTheDocument();
  });

  it('updates re-stitched CV headline and bullets when clicking Loop 2 in the pipeline simulator', () => {
    render(<MarketingHomePage />);

    expect(
      screen.getByText(/Staff Backend & Distributed Systems Engineer · Go · Kafka · Kubernetes/i),
    ).toBeInTheDocument();

    const loop2Btn = screen.getByRole('button', { name: /Loop 02: AI Platform/i });
    fireEvent.click(loop2Btn);

    expect(loop2Btn).toHaveAttribute('aria-pressed', 'true');
    expect(
      screen.getByText(/Principal AI Platform Engineer · Python · RAG · LLM Evals · pgvector/i),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Built production Python \+ pgvector RAG orchestration over 14M records/i),
    ).toBeInTheDocument();
  });

  it('switches hero visual themes and toggles Original CV / Fact-Locked Tailored bullet proof', () => {
    render(<MarketingHomePage />);

    for (const label of ['Harvard Classic', 'Minimalist', "Jake's Classic", 'Tech Dense', 'Executive']) {
      expect(screen.getByRole('button', { name: label })).toBeInTheDocument();
    }

    expect(screen.getByText('John Doe')).toBeInTheDocument();
    expect(screen.getByText('john_doe_cv.pdf')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Minimalist' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('combobox', { name: 'Regional CV format' })).toHaveValue('eu_dach_a4');

    const harvardBtn = screen.getByRole('button', { name: 'Harvard Classic' });
    fireEvent.click(harvardBtn);
    expect(harvardBtn).toHaveAttribute('aria-pressed', 'true');

    const originalBtn = screen.getByRole('button', { name: 'Original CV' });
    const tailoredBtn = screen.getByRole('button', { name: 'Fact-Locked Tailored' });

    fireEvent.click(originalBtn);
    expect(originalBtn).toHaveAttribute('aria-pressed', 'true');
    expect(
      screen.getByText(/Managed AlwaysOn Availability Groups and Azure SQL backups across regional banking clusters/i),
    ).toBeInTheDocument();

    fireEvent.click(tailoredBtn);
    expect(tailoredBtn).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText(/0 invented skills/i)).toBeInTheDocument();
    expect(screen.getByText(/14 regulated banking clusters \(99\.99% uptime\)/i)).toBeInTheDocument();
  });

  it('renders the TrustProofStrip core guarantees', () => {
    render(<MarketingHomePage />);
    const trustStrip = screen.getByRole('region', { name: 'Core product guarantees' });

    for (const guarantee of ['3 Free Exports', 'Zero Fake Skills', 'Local-First Parsing', 'Zero Auto-Renew']) {
      expect(within(trustStrip).getByText(guarantee)).toBeInTheDocument();
    }
  });

  it('passes WCAG 2.2 AA accessibility audit in LTR and RTL layouts', async () => {
    const ltrView = render(<MarketingHomePage />);
    expect(await axe(ltrView.container)).toHaveNoViolations();
    ltrView.unmount();

    const rtlView = render(
      <div dir="rtl" lang="ar">
        <MarketingHomePage />
      </div>,
    );
    expect(await axe(rtlView.container)).toHaveNoViolations();
  }, 30000);

  it('toggles FAQ accordion aria-expanded and links aria-controls to answer panels', () => {
    render(<MarketingHomePage />);

    const faqHeading = screen.getByRole('heading', { name: /Frequently asked questions/i });
    const faqSection = faqHeading.closest('section');
    expect(faqSection).not.toBeNull();

    const faqButtons = within(faqSection as HTMLElement).getAllByRole('button');
    expect(faqButtons.length).toBeGreaterThanOrEqual(6);

    const firstBtn = faqButtons[0]!;
    const controlsId = firstBtn.getAttribute('aria-controls');
    expect(controlsId).toBeTruthy();
    expect(firstBtn).toHaveAttribute('aria-expanded', 'false');

    const panel = document.getElementById(controlsId!);
    expect(panel).not.toBeNull();
    expect(panel).toHaveAttribute('hidden');

    fireEvent.click(firstBtn);
    expect(firstBtn).toHaveAttribute('aria-expanded', 'true');
    expect(panel).not.toHaveAttribute('hidden');

    fireEvent.click(firstBtn);
    expect(firstBtn).toHaveAttribute('aria-expanded', 'false');
    expect(panel).toHaveAttribute('hidden');
  });

  it('uses cohesive John Doe persona, honest HTML download label, and single-line Explore 90d & Pro CTA', () => {
    render(<MarketingHomePage />);

    expect(screen.getByText('John_Doe_Infrastructure_2026.pdf')).toBeInTheDocument();
    expect(screen.queryByText('Maya_Chen_Principal_2026.pdf')).toBeNull();

    expect(screen.getByRole('link', { name: 'Download HTML (.html)' })).toBeInTheDocument();
    expect(screen.queryByText('Print-ready HTML')).toBeNull();

    const exploreCta = screen.getByRole('link', { name: 'Explore 90d & Pro' });
    expect(exploreCta).toHaveClass('whitespace-nowrap');
  });

  it('supports PricingSection hideHeader prop to avoid duplicate H1/header blocks', () => {
    const { rerender } = render(<PricingSection />);
    expect(screen.getByRole('heading', { name: /Start free\. Sprint when you are ready\./i })).toBeInTheDocument();

    rerender(<PricingSection hideHeader />);
    expect(screen.queryByRole('heading', { name: /Start free\. Sprint when you are ready\./i })).toBeNull();
    expect(screen.getByRole('link', { name: 'Explore 90d & Pro' })).toBeInTheDocument();
  });

  it('renders mobile navbar Start Free with nowrap/shrink-0 and 40x40 mobile icon buttons', () => {
    render(<MarketingNavbar />);
    const startFree = screen.getByRole('link', { name: 'Start Free' });
    expect(startFree).toHaveClass('whitespace-nowrap', 'shrink-0');

    const menuBtn = screen.getByRole('button', { name: 'Open navigation menu' });
    expect(menuBtn).toHaveClass('h-10', 'w-10');
  });

  it('renders helpful placeholder text on the onboarding Core summary textarea', () => {
    render(<StepCvUpload baseCv={{ ...SEED_BASE_CV, summary: '' }} onChangeCv={vi.fn()} />);
    const textarea = screen.getByLabelText('Core summary');
    expect(textarea).toHaveAttribute('placeholder');
    expect(textarea.getAttribute('placeholder')).toMatch(/PostgreSQL/i);
  });
});
