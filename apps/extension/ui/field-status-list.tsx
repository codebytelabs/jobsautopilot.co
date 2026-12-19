import type { ReactElement } from 'react';

export type FieldFillStatus = 'filled' | 'draft' | 'pending' | 'skipped';

export interface FieldStatusItem {
  id: string;
  label: string;
  status: FieldFillStatus;
}

export interface FieldStatusListProps {
  items: readonly FieldStatusItem[];
}

const STATUS_LABEL: Record<FieldFillStatus, string> = {
  filled: 'Filled',
  draft: 'Review draft',
  pending: 'Pending',
  skipped: 'Skipped',
};

export function FieldStatusList({ items }: FieldStatusListProps): ReactElement | null {
  if (items.length === 0) return null;
  return (
    <ul className="ja-hud-fields">
      {items.map((item) => (
        <li key={item.id} className="ja-hud-field">
          <span>{item.label}</span>
          <span className="ja-hud-field-status">{STATUS_LABEL[item.status]}</span>
        </li>
      ))}
    </ul>
  );
}