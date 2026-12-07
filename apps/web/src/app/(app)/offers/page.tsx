import { ArrowUpRight, Compass } from 'lucide-react';
import Link from 'next/link';
import type { ReactElement } from 'react';
import { OfferCalculator } from '../../../components/career/offer-calculator';

export default function OffersPage(): ReactElement {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <header className="flex flex-wrap items-start justify-between gap-4 rounded-xl border border-border bg-surface p-5">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center rounded border border-amber-border bg-amber-tint px-2 py-0.5 text-[11px] font-semibold tracking-wide text-amber">
              ESTIMATE
            </span>
            <span className="tabular-telemetry text-xs text-ink-tertiary">
              Up to <bdi dir="ltr">3</bdi> cross-border packages · <bdi dir="ltr">8</bdi> currencies
            </span>
          </div>
          <h1 className="font-serif text-3xl font-medium tracking-tight text-ink">Offers</h1>
          <p className="max-w-2xl text-sm text-ink-secondary">
            Compare up to three compensation packages side by side with ESTIMATE regional income-tax and Singapore CPF planning labels.
          </p>
        </div>
        <Link
          href="/career"
          className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-border bg-canvas px-3.5 py-2 text-xs font-medium text-ink transition-colors hover:border-border-strong"
        >
          <Compass className="size-3.5 text-cobalt" aria-hidden="true" />
          <span>Career Hub</span>
          <ArrowUpRight className="size-3.5 icon-directional text-ink-tertiary" aria-hidden="true" />
        </Link>
      </header>

      <OfferCalculator />
    </div>
  );
}
