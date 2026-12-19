import type { ReactElement } from 'react';

export interface SubmitGateBannerProps {
  standardFilled: number;
  draftsNeedReview: number;
}

export function SubmitGateBanner({ standardFilled, draftsNeedReview }: SubmitGateBannerProps): ReactElement {
  return (
    <div className="ja-hud-banner" role="status" aria-live="polite">
      <span>
        {standardFilled} standard fields filled · {draftsNeedReview} AI drafts need review · You
        always review and click Submit.
      </span>
    </div>
  );
}