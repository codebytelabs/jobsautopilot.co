import type { ReactElement } from 'react';

export function RelaySessionBanner(props: {
  status: 'active' | 'consumed' | 'expired';
}): ReactElement {
  const copy =
    props.status === 'active'
      ? 'Relay link is active on this device.'
      : props.status === 'consumed'
        ? 'This relay session was already used.'
        : 'This relay session expired.';
  return (
    <p
      role="status"
      className="rounded-md border border-border bg-surface px-3 py-2 font-serif text-sm text-ink"
    >
      {copy}
    </p>
  );
}