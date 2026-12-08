import type { CanonicalCvDocument, PageDensity } from '@ja/core/tailoring';
import type { CvVisualTheme } from '@ja/core/types';

export interface PaperThemeStyleSpec {
  readonly fontClass: string;
  readonly headerAlignClass: 'text-center' | 'text-start';
  readonly nameSizeClass: string;
  readonly nameColorClass: string;
  readonly headlineColorClass: string;
  readonly headerBorderClass: string;
  readonly headingColorClass: string;
  readonly ruleMode: 'full' | 'full-harvard' | 'flanked' | 'accent-bar' | 'partial';
  readonly companyFirst: boolean;
  readonly companyUppercase: boolean;
  readonly twoLineHeader: boolean;
  readonly italicRole: boolean;
  readonly contactSeparator: ' · ' | ' | ';
  readonly bulletSpacingClass: string;
  readonly compact: boolean;
}

export const PAPER_THEME_STYLES: Record<CvVisualTheme, PaperThemeStyleSpec> = {
  classic_engineering: {
    fontClass: 'font-serif',
    headerAlignClass: 'text-center',
    nameSizeClass: 'text-[19px]',
    nameColorClass: 'text-zinc-900',
    headlineColorClass: 'text-zinc-600',
    headerBorderClass: 'border-b-[1.5px] border-zinc-900',
    headingColorClass: 'text-zinc-900',
    ruleMode: 'full',
    companyFirst: false,
    companyUppercase: false,
    twoLineHeader: false,
    italicRole: false,
    contactSeparator: ' · ',
    bulletSpacingClass: 'space-y-1',
    compact: false,
  },
  engineering_ats: {
    fontClass: 'font-serif',
    headerAlignClass: 'text-center',
    nameSizeClass: 'text-[18px]',
    nameColorClass: 'text-zinc-950',
    headlineColorClass: 'text-zinc-600',
    headerBorderClass: 'border-b border-zinc-950',
    headingColorClass: 'text-zinc-950',
    ruleMode: 'full',
    companyFirst: false,
    companyUppercase: false,
    twoLineHeader: false,
    italicRole: false,
    contactSeparator: ' · ',
    bulletSpacingClass: 'space-y-0.5',
    compact: true,
  },
  harvard_finance: {
    fontClass: 'font-serif',
    headerAlignClass: 'text-center',
    nameSizeClass: 'text-[19px] uppercase tracking-wide',
    nameColorClass: 'text-[#404040]',
    headlineColorClass: 'text-[#404040]',
    headerBorderClass: 'border-b border-[#404040]',
    headingColorClass: 'text-[#404040]',
    ruleMode: 'full-harvard',
    companyFirst: true,
    companyUppercase: true,
    twoLineHeader: true,
    italicRole: false,
    contactSeparator: ' | ',
    bulletSpacingClass: 'space-y-0.5 leading-tight',
    compact: false,
  },
  modern_minimal: {
    fontClass: 'font-serif',
    headerAlignClass: 'text-center',
    nameSizeClass: 'text-[17px]',
    nameColorClass: 'text-black',
    headlineColorClass: 'text-zinc-800',
    headerBorderClass: 'border-b border-black',
    headingColorClass: 'text-black',
    ruleMode: 'full',
    companyFirst: true,
    companyUppercase: false,
    twoLineHeader: true,
    italicRole: true,
    contactSeparator: ' | ',
    bulletSpacingClass: 'space-y-1.5 leading-relaxed',
    compact: false,
  },
  executive_international: {
    fontClass: 'font-sans',
    headerAlignClass: 'text-start',
    nameSizeClass: 'text-[19px]',
    nameColorClass: 'text-[#1b365d]',
    headlineColorClass: 'text-zinc-600',
    headerBorderClass: 'border-b-[1.5px] border-[#1b365d]',
    headingColorClass: 'text-[#1b365d]',
    ruleMode: 'partial',
    companyFirst: false,
    companyUppercase: false,
    twoLineHeader: false,
    italicRole: false,
    contactSeparator: ' · ',
    bulletSpacingClass: 'space-y-1',
    compact: false,
  },
};

export interface PageFoldPlan {
  readonly overflowLines: number;
  readonly foldExpIdx: number | null;
  readonly foldAfterExpSection: boolean;
}

export function computePageFoldPlan(
  doc: CanonicalCvDocument,
  summaryText: string,
  overrides: Record<string, string>,
  hiddenIds: ReadonlySet<string>,
  pageDensity?: PageDensity,
): PageFoldPlan {
  const budget = (doc.paperSize === 'letter' ? 44 : 48) * (pageDensity === '1_page_compact' ? 1.12 : 1);
  let cum = 5 + doc.complianceItems.length * 2 + (doc.policy.showSummary && summaryText ? Math.ceil(summaryText.length / 86) + 2 : 0)
    + (doc.skillsPosition === 'top' ? doc.skillGroups.length + 2 : 0);
  let foldExpIdx: number | null = null;
  doc.experiences.forEach((exp, expIdx) => {
    const visibleLines = exp.bullets.reduce((n, b, bi) => {
      const id = `${exp.id}-b${bi}`;
      if (hiddenIds.has(id)) return n;
      return n + Math.max(1, Math.ceil((overrides[id] ?? b).length / 82));
    }, 3);
    cum += visibleLines;
    if (foldExpIdx === null && cum > budget) foldExpIdx = expIdx;
  });
  const tailLines = (doc.skillsPosition === 'bottom' ? doc.skillGroups.length + 2 : 0) + ((doc.educationEntries?.length ?? 1) * 2.5)
    + (doc.certifications?.length ?? 0) * 1.4 + (doc.projects?.length ?? 0) * 2 + (doc.awards?.length ?? 0) * 1.3
    + (doc.publications?.length ?? 0) * 1.4 + (doc.languages.length ? 2 : 0);
  const totalLines = Math.ceil(cum + tailLines);
  const overflowLines = Math.max(0, Math.ceil(totalLines - budget));
  return { overflowLines, foldExpIdx: overflowLines > 0 ? foldExpIdx : null, foldAfterExpSection: overflowLines > 0 && foldExpIdx === null };
}
