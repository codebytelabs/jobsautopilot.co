import type { ReactElement } from 'react';
import { FieldStatusList, type FieldStatusItem } from './field-status-list';
import { SubmitGateBanner } from './submit-gate-banner';

export interface ShadowHudProps {
  standardFilled: number;
  draftsNeedReview: number;
  fields: readonly FieldStatusItem[];
  showBrand?: boolean | undefined;
}

export interface FlightDirectorBrandProps {
  size?: number | undefined;
  showGatePill?: boolean | undefined;
}

export function FlightDirectorMark({ size = 18 }: { size?: number | undefined }): ReactElement {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 100 100"
      width={size}
      height={size}
      fill="none"
      focusable="false"
      aria-hidden="true"
    >
      <path d="M12 50 L88 12 L68 88 L48 88 L60 42 L12 66 Z" fill="var(--ja-cobalt, #1648D0)" />
      <path d="M12 76 L34 66 L34 88 L12 88 Z" fill="var(--ja-emerald, #006F49)" />
    </svg>
  );
}

export function FlightDirectorBrand({
  size = 18,
  showGatePill = true,
}: FlightDirectorBrandProps): ReactElement {
  return (
    <header className="ja-hud-header">
      <span className="ja-hud-brand" dir="ltr">
        <FlightDirectorMark size={size} />
        <span>
          Jobs<strong>Autopilot</strong>
        </span>
      </span>
      {showGatePill ? <span className="ja-hud-pill">Human Submit</span> : null}
    </header>
  );
}

export function ShadowHud({
  standardFilled,
  draftsNeedReview,
  fields,
  showBrand = true,
}: ShadowHudProps): ReactElement {
  return (
    <div className="ja-hud-root">
      {showBrand ? <FlightDirectorBrand /> : null}
      <SubmitGateBanner standardFilled={standardFilled} draftsNeedReview={draftsNeedReview} />
      <FieldStatusList items={fields} />
    </div>
  );
}
