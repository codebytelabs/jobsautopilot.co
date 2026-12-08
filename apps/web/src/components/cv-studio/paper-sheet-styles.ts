import type { CvVisualTheme } from '@ja/core/types';

export interface PaperThemeStyleSpec {
  readonly fontClass: string;
  readonly headerAlignClass: 'text-center' | 'text-start';
  readonly nameColorClass: string;
  readonly headlineColorClass: string;
  readonly headerBorderClass: string;
  readonly headingColorClass: string;
  readonly ruleMode: 'full' | 'flanked' | 'accent-bar' | 'partial';
  readonly companyFirst: boolean;
  readonly compact: boolean;
}

export const PAPER_THEME_STYLES: Record<CvVisualTheme, PaperThemeStyleSpec> = {
  classic_engineering: {
    fontClass: 'font-serif',
    headerAlignClass: 'text-center',
    nameColorClass: 'text-zinc-900',
    headlineColorClass: 'text-zinc-600',
    headerBorderClass: 'border-b-[1.5px] border-zinc-900',
    headingColorClass: 'text-zinc-900',
    ruleMode: 'full',
    companyFirst: false,
    compact: false,
  },
  engineering_ats: {
    fontClass: 'font-serif',
    headerAlignClass: 'text-center',
    nameColorClass: 'text-zinc-950',
    headlineColorClass: 'text-zinc-600',
    headerBorderClass: 'border-b border-zinc-950',
    headingColorClass: 'text-zinc-950',
    ruleMode: 'full',
    companyFirst: false,
    compact: true,
  },
  harvard_finance: {
    fontClass: 'font-serif',
    headerAlignClass: 'text-center',
    nameColorClass: 'text-zinc-900',
    headlineColorClass: 'text-zinc-600',
    headerBorderClass: 'border-b border-zinc-900',
    headingColorClass: 'text-zinc-900',
    ruleMode: 'flanked',
    companyFirst: true,
    compact: false,
  },
  modern_minimal: {
    fontClass: 'font-sans',
    headerAlignClass: 'text-start',
    nameColorClass: 'text-zinc-900',
    headlineColorClass: 'text-[#2563eb]',
    headerBorderClass: 'border-b-2 border-[#2563eb]',
    headingColorClass: 'text-[#2563eb]',
    ruleMode: 'accent-bar',
    companyFirst: false,
    compact: false,
  },
  executive_international: {
    fontClass: 'font-sans',
    headerAlignClass: 'text-start',
    nameColorClass: 'text-[#1b365d]',
    headlineColorClass: 'text-zinc-600',
    headerBorderClass: 'border-b-[1.5px] border-[#1b365d]',
    headingColorClass: 'text-[#1b365d]',
    ruleMode: 'partial',
    companyFirst: false,
    compact: false,
  },
};
