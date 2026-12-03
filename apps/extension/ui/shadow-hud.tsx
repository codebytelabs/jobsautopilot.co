import { FieldStatusList, type FieldStatusItem } from './field-status-list';
import { SubmitGateBanner } from './submit-gate-banner';

export interface ShadowHudProps {
  standardFilled: number;
  draftsNeedReview: number;
  fields: readonly FieldStatusItem[];
}

export function ShadowHud({ standardFilled, draftsNeedReview, fields }: ShadowHudProps) {
  return (
    <div className="ja-hud-root">
      <SubmitGateBanner standardFilled={standardFilled} draftsNeedReview={draftsNeedReview} />
      <FieldStatusList items={fields} />
    </div>
  );
}