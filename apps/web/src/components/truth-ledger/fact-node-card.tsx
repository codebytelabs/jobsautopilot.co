'use client';

import { BdiRun, Button } from '@ja/ui';
import type { ReactElement } from 'react';

export interface FactCard {
  id: string;
  text: string;
  excerpt: string;
}

export function FactNodeCard(props: {
  fact: FactCard;
  showExcerpt: boolean;
  onConfirm: () => void;
  onEdit: () => void;
  onReject: () => void;
}): ReactElement {
  return (
    <article>
      <BdiRun>{props.fact.id}</BdiRun>
      <p>{props.fact.text}</p>
      {props.showExcerpt ? <p>{props.fact.excerpt}</p> : null}
      <Button type="button" size="touch" onClick={props.onConfirm}>Confirm</Button>
      <Button type="button" size="touch" onClick={props.onEdit}>Edit</Button>
      <Button type="button" size="touch" onClick={props.onReject}>Reject</Button>
    </article>
  );
}
