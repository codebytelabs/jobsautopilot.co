'use client';

import { Button } from '@ja/ui';
import { useState, type ReactElement } from 'react';
import { canContinue, type ConsentGrants } from './consent-rules';

export interface ConsentModalProps {
  onSubmit: (grants: ConsentGrants) => void;
}

export function ConsentModal({ onSubmit }: ConsentModalProps): ReactElement {
  const [grants, setGrants] = useState<ConsentGrants>({
    ageConfirmed18: false,
    coreLedger: false,
    crossBorder: false,
  });
  return (
    <form
      role="dialog"
      aria-labelledby="consent-title"
      onSubmit={(event) => submitConsent(event, grants, onSubmit)}
    >
      <h2 id="consent-title">Before we read your record</h2>
      <ConsentBox id="age_confirmed_18" label="I am 18 or older" checked={grants.ageConfirmed18} onChange={(ageConfirmed18) => setGrants({ ...grants, ageConfirmed18 })} />
      <ConsentBox id="core" label="Store my CV facts in the ledger" checked={grants.coreLedger} onChange={(coreLedger) => setGrants({ ...grants, coreLedger })} />
      <ConsentBox id="transfer" label="Allow cross-border model processing" checked={grants.crossBorder} onChange={(crossBorder) => setGrants({ ...grants, crossBorder })} />
      <Button type="submit" size="touch" disabled={!canContinue(grants)}>
        Continue
      </Button>
    </form>
  );
}

function submitConsent(
  event: { preventDefault: () => void },
  grants: ConsentGrants,
  onSubmit: (grants: ConsentGrants) => void,
): void {
  event.preventDefault();
  if (canContinue(grants)) onSubmit(grants);
}

function ConsentBox(props: {
  id: string;
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}): ReactElement {
  return (
    <label htmlFor={props.id}>
      <input
        id={props.id}
        type="checkbox"
        checked={props.checked}
        onChange={(event) => props.onChange(event.target.checked)}
      />
      {props.label}
    </label>
  );
}
