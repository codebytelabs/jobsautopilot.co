import Link from 'next/link';
import type { ReactElement } from 'react';

export default function CareerHubPage(): ReactElement {
  return (
    <main>
      <h1>Career OS</h1>
      <ul>
        <li>
          <Link href="/career/linkedin-audit">LinkedIn 14-point audit</Link>
        </li>
        <li>
          <Link href="/career/skill-roadmap">Skill-gap roadmap</Link>
        </li>
        <li>
          <Link href="/offers">Offer calculator</Link>
        </li>
        <li>
          <Link href="/referrals">Warm referrals</Link>
        </li>
      </ul>
    </main>
  );
}