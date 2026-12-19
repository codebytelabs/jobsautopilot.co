'use client';

import { ChevronDown } from 'lucide-react';
import { useState, type ReactElement } from 'react';
import type { FaqItem } from './faq-section';

export function FaqAccordionItem({ item, index }: { item: FaqItem; index: number }): ReactElement {
  const [open, setOpen] = useState(false);
  const buttonId = `faq-trigger-${index}`;
  const panelId = `faq-panel-${index}`;
  const borderClass = open ? 'border-cobalt/50' : 'border-border';

  return (
    <div className={`rounded-xl border bg-surface p-5 text-start transition-colors ${borderClass}`}>
      <h3 className="m-0 font-sans text-base font-medium text-ink">
        <button
          id={buttonId}
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((prev) => !prev)}
          className="flex min-h-[40px] w-full cursor-pointer items-center justify-between gap-4 rounded-md text-start font-sans text-base font-medium text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt"
        >
          <span>{item.question}</span>
          <ChevronDown
            className={`h-4 w-4 shrink-0 text-ink-tertiary transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
            aria-hidden="true"
          />
        </button>
      </h3>
      <div id={panelId} role="region" aria-labelledby={buttonId} hidden={!open} className={open ? 'mt-3 text-sm leading-relaxed text-ink-secondary' : 'hidden'}>
        <p>{item.answer}</p>
      </div>
    </div>
  );
}
