import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactElement } from 'react';

export const metadata: Metadata = {
  title: 'Free tools | JobsAutopilot',
  description: 'Public visa, ghost-job, CV lint, and LinkedIn audit utilities with zero signup.',
};

const TOOLS = [
  ['/tools/visa-checker', 'Visa sponsor checker', 'Search fixture sponsor registries and SG COMPASS notes.'],
  ['/tools/ghost-check', 'Ghost-job risk', 'Paste job text for transparent risk signals.'],
  ['/tools/cv-lint', 'Country CV lint', 'Ephemeral in-memory pack validation.'],
  ['/tools/linkedin-audit', 'Profile audit', '14-point scorecard from pasted profile text.'],
] as const;

export default function ToolsPage(): ReactElement {
  return (
    <div className="min-h-dvh bg-canvas text-ink">
      <main className="mx-auto max-w-3xl px-4 py-12 md:px-6">
        <h1 className="font-serif text-3xl font-medium text-ink">Free tools</h1>
        <p className="mt-2 text-sm text-ink-secondary">Rate-limited public APIs. No account required for core results.</p>
        <ul className="mt-8 space-y-4">
          {TOOLS.map(([href, label, summary]) => (
            <li key={href}>
              <Link
                href={href}
                className="block rounded-lg border border-border bg-surface p-5 hover:border-border-strong"
              >
                <h2 className="text-lg font-semibold text-ink">{label}</h2>
                <p className="mt-1 text-sm text-ink-secondary">{summary}</p>
              </Link>
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}