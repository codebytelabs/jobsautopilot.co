// @vitest-environment jsdom
import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';
import MarketingHomePage from '../../src/app/(marketing)/page';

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
  });
});
