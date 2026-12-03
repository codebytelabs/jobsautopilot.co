'use client';

import type { ReactElement } from 'react';
import { OfferCalculator } from '../../../components/career/offer-calculator';

export default function OffersPage(): ReactElement {
  return (
    <main>
      <h1>Offers</h1>
      <p>Compare up to three packages with ESTIMATE tax and CPF labels.</p>
      <OfferCalculator />
    </main>
  );
}