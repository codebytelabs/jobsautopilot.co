import type { CompanionStatus, PreparedQuickFillPlan } from '../lib/autopilot-companion';

export type CompanionBannerTone = 'emerald' | 'amber' | 'cobalt';

export interface CompanionBannerState {
  status: CompanionStatus;
  tone: CompanionBannerTone;
  badgeLabel: string;
  headline: string;
  detail: string;
}

const BANNER_COPY: Record<
  CompanionStatus,
  { tone: CompanionBannerTone; badgeLabel: string; headline: string }
> = {
  ready_quick_fill: {
    tone: 'emerald',
    badgeLabel: 'Autopilot Companion',
    headline: 'Active Role Loop · Ready to Quick-Fill',
  },
  pause_captcha_or_login: {
    tone: 'amber',
    badgeLabel: 'Paused Cleanly',
    headline: 'Paused cleanly — please complete CAPTCHA/review and click Submit yourself',
  },
  pause_eeo_attestation: {
    tone: 'amber',
    badgeLabel: 'Manual Fields',
    headline: 'Paused cleanly — please complete EEO/attestation fields and click Submit yourself',
  },
  dream_role_confirm: {
    tone: 'cobalt',
    badgeLabel: 'Dream Role Hold',
    headline: 'Dream Role Hold — review tailored CV and click Submit yourself',
  },
};

export function buildCompanionBannerState(plan: PreparedQuickFillPlan): CompanionBannerState {
  const copy = BANNER_COPY[plan.status];
  const filledCount = Object.keys(plan.fieldValues).length;
  const detail = `${plan.loopName} (${plan.adapterId}) · ${filledCount} fields prepared · ${plan.matchScore}% match`;
  return {
    status: plan.status,
    tone: copy.tone,
    badgeLabel: copy.badgeLabel,
    headline: copy.headline,
    detail,
  };
}

function accentColorForTone(tone: CompanionBannerTone): string {
  if (tone === 'emerald') return '#059669';
  if (tone === 'amber') return '#D97706';
  return '#2563EB';
}

export function renderCompanionHudBanner(doc: Document, plan: PreparedQuickFillPlan): HTMLElement {
  const state = buildCompanionBannerState(plan);
  const accent = accentColorForTone(state.tone);
  const section = doc.createElement('section');
  section.className = 'ja-hud-banner';
  section.setAttribute('role', 'status');
  section.setAttribute('aria-live', 'polite');
  section.setAttribute('data-companion-status', state.status);
  section.style.borderInlineStart = `3px solid ${accent}`;
  section.style.paddingInline = '0.75rem';
  section.style.paddingBlock = '0.5rem';
  section.style.textAlign = 'start';

  const badge = doc.createElement('span');
  badge.className = 'ja-hud-badge';
  badge.textContent = state.badgeLabel;

  const title = doc.createElement('strong');
  title.className = 'ja-hud-headline';
  title.textContent = state.headline;

  const meta = doc.createElement('span');
  meta.className = 'ja-hud-detail';
  meta.textContent = state.detail;

  section.append(badge, title, meta);
  return section;
}
