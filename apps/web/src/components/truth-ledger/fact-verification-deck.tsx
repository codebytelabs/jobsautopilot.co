'use client';

import { useState, type ReactElement } from 'react';
import { FactNodeCard, type FactCard } from './fact-node-card';
import { factActionForKey, type FactAction } from './fact-keys';

export interface FactVerificationDeckProps {
  facts: readonly FactCard[];
  onAction: (factId: string, action: FactAction) => void;
}

export function FactVerificationDeck({ facts, onAction }: FactVerificationDeckProps): ReactElement {
  const [showExcerpt, setShowExcerpt] = useState(false);
  const current = facts[0];
  if (!current) return <p>No extracted facts yet.</p>;
  return (
    <section
      tabIndex={0}
      aria-label="Fact ledger"
      onKeyDown={(event) => onDeckKey(event, current.id, onAction, setShowExcerpt)}
    >
      <FactNodeCard
        fact={current}
        showExcerpt={showExcerpt}
        onConfirm={() => onAction(current.id, 'confirm')}
        onEdit={() => onAction(current.id, 'edit')}
        onReject={() => onAction(current.id, 'reject')}
      />
    </section>
  );
}

function onDeckKey(
  event: { key: string; preventDefault: () => void },
  factId: string,
  onAction: (factId: string, action: FactAction) => void,
  setShowExcerpt: (value: boolean | ((current: boolean) => boolean)) => void,
): void {
  const action = factActionForKey(event.key);
  if (!action) return;
  event.preventDefault();
  if (action === 'excerpt') {
    setShowExcerpt((current) => !current);
    return;
  }
  onAction(factId, action);
}
