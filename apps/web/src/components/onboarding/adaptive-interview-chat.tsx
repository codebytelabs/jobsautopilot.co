'use client';

import { Button } from '@ja/ui';
import { useState, type ReactElement } from 'react';

export function AdaptiveInterviewChat(): ReactElement {
  const [turn, setTurn] = useState(1);
  return (
    <section aria-label="Interview">
      <p>Turn {turn}/8</p>
      <Button type="button" size="touch" onClick={() => setTurn((current) => Math.min(8, current + 1))}>
        Next
      </Button>
      <Button type="button" size="touch" onClick={() => setTurn(8)}>
        Finish early
      </Button>
    </section>
  );
}
