import type { ReactElement } from 'react';
import type { FaqEntry } from '../../../lib/seo/site-metadata';

export function CompareFaqSection({
  competitorName,
  faqs,
}: {
  competitorName: string;
  faqs: readonly FaqEntry[];
}): ReactElement {
  return (
    <section
      aria-labelledby="compare-faq-heading"
      className="mx-auto max-w-5xl px-4 pb-16 text-start sm:px-6"
    >
      <h2 id="compare-faq-heading" className="font-serif text-2xl font-semibold text-ink">
        Switching from {competitorName}: Common Questions
      </h2>
      <dl className="mt-6 grid gap-4 md:grid-cols-2">
        {faqs.map((faq) => (
          <div key={faq.question} className="rounded-xl border border-border bg-surface p-5">
            <dt className="font-sans text-sm font-semibold text-ink">{faq.question}</dt>
            <dd className="mt-2 text-sm leading-relaxed text-ink-secondary">{faq.answer}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
