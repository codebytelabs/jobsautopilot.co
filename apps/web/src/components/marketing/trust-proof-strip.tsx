import { FileCheck2, Lock, RefreshCw, ShieldCheck, type LucideIcon } from 'lucide-react';
import type { ReactElement } from 'react';

interface TrustItem {
  readonly icon: LucideIcon;
  readonly iconClassName: string;
  readonly title: string;
  readonly subtitle: string;
  readonly proofHref?: string;
  readonly proofLabel?: string;
}

const TRUST_ITEMS: readonly TrustItem[] = [
  {
    icon: FileCheck2,
    iconClassName: 'text-emerald',
    title: '3 Free Exports',
    subtitle: 'Watermark-free PDF, DOCX & Cover Letter before paying',
  },
  {
    icon: ShieldCheck,
    iconClassName: 'text-cobalt',
    title: 'Zero Fake Skills',
    subtitle: 'Every tailored bullet stays locked to your real CV',
    proofHref: 'https://github.com/codebytelabs/jobsautopilot.co/blob/main/services/engine/app/tailoring/eval_cli.py',
    proofLabel: '160-case eval: 0.0% leak',
  },
  {
    icon: Lock,
    iconClassName: 'text-cobalt',
    title: 'Local-First Parsing',
    subtitle: 'DOCX/RTF parsed in your browser · zero model training',
  },
  {
    icon: RefreshCw,
    iconClassName: 'text-emerald',
    title: 'Zero Auto-Renew',
    subtitle: 'One-time Sprint Passes · 1-click cancel · 7-day refund',
  },
];

export function TrustProofStrip(): ReactElement {
  return (
    <section aria-label="Core product guarantees" className="border-y border-border bg-surface-subtle/60 py-4 sm:py-5">
      <div className="mx-auto grid max-w-6xl grid-cols-2 gap-4 px-4 sm:px-6 md:grid-cols-4">
        {TRUST_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.title} className="flex items-start gap-2.5 text-start">
              <span className="mt-0.5 shrink-0" aria-hidden="true">
                <Icon className={`size-4 ${item.iconClassName}`} />
              </span>
              <div>
                <p className="text-sm font-semibold text-ink">{item.title}</p>
                <p className="text-xs leading-snug text-ink-secondary">{item.subtitle}</p>
                {item.proofHref && item.proofLabel ? (
                  <a
                    href={item.proofHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-0.5 inline-block text-xs font-medium text-cobalt hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt"
                  >
                    {item.proofLabel}
                  </a>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
