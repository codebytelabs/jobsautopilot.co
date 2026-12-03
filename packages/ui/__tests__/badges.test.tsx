import type { GhostRiskLevel, MatchGrade, SponsorConfidence } from '@ja/core/types';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  AiDisclosureTag,
  GhostRiskMeter,
  GradePill,
  VisaSponsorShield,
} from '../src/index';

describe('Semantic Badges (Non-Color Redundancy & Compliance)', () => {
  it('renders GradePill A-F with distinct geometric markers, <bdi dir="ltr"> score, and aria-label', () => {
    const cases: ReadonlyArray<{
      grade: MatchGrade;
      score: number;
      marker: string;
      label: string;
    }> = [
      { grade: 'A', score: 91, marker: '●', label: 'Strong match' },
      { grade: 'B', score: 78, marker: '◐', label: 'Good match' },
      { grade: 'C', score: 62, marker: '○', label: 'Stretch match' },
      { grade: 'D', score: 45, marker: '△', label: 'Weak fit' },
      { grade: 'F', score: 21, marker: '⊘', label: 'Filtered out' },
    ];

    render(
      <div>
        {cases.map((item) => (
          <GradePill key={item.grade} grade={item.grade} score={item.score} showLabel />
        ))}
      </div>,
    );

    for (const item of cases) {
      const pill = screen.getByLabelText(
        `Fit grade ${item.grade}, ${item.score} out of 100, ${item.label}`,
      );
      expect(pill).toHaveTextContent(item.marker);
      expect(pill).toHaveTextContent(item.label);
      const bdi = pill.querySelector('bdi');
      expect(bdi).not.toBeNull();
      expect(bdi).toHaveAttribute('dir', 'ltr');
    }
  });

  it('renders all 6 VisaSponsorShield statuses with icon + text and optional inspect button', () => {
    const statuses: ReadonlyArray<{ status: SponsorConfidence; text: string }> = [
      { status: 'verified_sponsor', text: 'Verified Sponsor' },
      { status: 'historical_sponsor', text: 'Past Sponsor' },
      { status: 'jd_mentioned', text: 'Sponsor Mentioned' },
      { status: 'explicitly_excluded', text: 'No Sponsorship' },
      { status: 'sanctioned_employer', text: 'Sanctioned Employer' },
      { status: 'unverified', text: 'Sponsor Unverified' },
    ];
    const onInspect = vi.fn();

    render(
      <div>
        {statuses.map((entry) => (
          <VisaSponsorShield
            key={entry.status}
            status={entry.status}
            filingCount={entry.status === 'verified_sponsor' ? 42 : undefined}
            onInspect={entry.status === 'verified_sponsor' ? onInspect : undefined}
            expanded={entry.status === 'verified_sponsor' ? false : undefined}
          />
        ))}
      </div>,
    );

    for (const entry of statuses) {
      expect(screen.getByText(entry.text)).toBeInTheDocument();
    }

    const inspectButton = screen.getByRole('button', { name: /Verified Sponsor/i });
    expect(inspectButton).toHaveAttribute('aria-expanded', 'false');
    expect(inspectButton.querySelector('bdi')).toHaveAttribute('dir', 'ltr');
    fireEvent.click(inspectButton);
    expect(onInspect).toHaveBeenCalledTimes(1);
  });

  it('renders GhostRiskMeter for low, medium, and high with non-accusatory likelihood aria-label', () => {
    const levels: ReadonlyArray<{ level: GhostRiskLevel; label: string; score: number }> = [
      { level: 'low', label: 'Low Ghost Risk', score: 8 },
      { level: 'medium', label: 'Medium Ghost Risk', score: 48 },
      { level: 'high', label: 'High Ghost Risk', score: 86 },
    ];

    render(
      <div>
        {levels.map((item) => (
          <GhostRiskMeter key={item.level} level={item.level} score={item.score} />
        ))}
      </div>,
    );

    for (const item of levels) {
      const meter = screen.getByLabelText(
        `${item.label} (${item.score}%), private likelihood signal`,
      );
      expect(meter).toHaveTextContent(item.label);
      expect(meter.querySelector('bdi')).toHaveAttribute('dir', 'ltr');
    }
  });

  it('renders EU AI Act Art. 50 AiDisclosureTag with Fact IDs in <bdi dir="ltr"> and Why? trigger', () => {
    const onExplain = vi.fn();
    render(
      <AiDisclosureTag
        status="review_required"
        factIds={['F-042', 'F-019']}
        onExplain={onExplain}
      />,
    );

    const tag = screen.getByRole('note', {
      name: /EU AI Act Article 50 disclosure/i,
    });
    expect(tag).toHaveTextContent('AI-assisted draft');
    expect(screen.getByText('F-042')).toHaveAttribute('dir', 'ltr');
    expect(screen.getByText('F-019')).toHaveAttribute('dir', 'ltr');

    fireEvent.click(screen.getByRole('button', { name: /Explain AI provenance/i }));
    expect(onExplain).toHaveBeenCalledTimes(1);
  });
});
