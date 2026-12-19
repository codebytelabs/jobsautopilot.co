import type { CanonicalArchetypeId } from '@ja/core/country';
import type { CvVisualTheme } from '@ja/core/types';

export type HeroCvViewMode = 'original' | 'tailored';

export interface HeroArchetypeOption {
  readonly id: CanonicalArchetypeId;
  readonly label: string;
}

export interface HeroThemeOption {
  readonly id: CvVisualTheme;
  readonly label: string;
}

export interface HeroPaperThemeStyle {
  readonly fontClass: string;
  readonly headerAlignClass: string;
  readonly nameClass: string;
  readonly titleClass: string;
  readonly contactSep: string;
  readonly headerBorderClass: string;
  readonly sectionHeadingClass: string;
  readonly sectionAccentBar: boolean;
  readonly companyFirst: boolean;
  readonly singleLineMeta: boolean;
  readonly roleItalic: boolean;
  readonly companyUppercase: boolean;
  readonly sectionGapClass: string;
  readonly bulletGapClass: string;
}

export interface TailoredSegment {
  readonly text: string;
  readonly highlighted: boolean;
}

export interface SampleExperienceRole {
  readonly id: string;
  readonly company: string;
  readonly location: string;
  readonly role: string;
  readonly dates: string;
  readonly originalBullet: string;
  readonly tailoredSegments: readonly TailoredSegment[];
}

export interface CandidatePaperSample {
  readonly fileName: string;
  readonly name: string;
  readonly title: string;
  readonly contactParts: readonly string[];
  readonly summary: string;
  readonly roles: readonly SampleExperienceRole[];
  readonly skills: string;
  readonly education: string;
}

export const HERO_ARCHETYPES: readonly HeroArchetypeOption[] = [
  { id: 'americas_letter', label: 'Americas Letter' },
  { id: 'uk_commonwealth_a4', label: 'UK A4' },
  { id: 'eu_dach_a4', label: 'Europe A4' },
  { id: 'mena_gcc_a4', label: 'GCC A4' },
  { id: 'apac_metrics_a4', label: 'APAC A4' },
  { id: 'oceania_a4', label: 'AU/NZ A4' },
];

export const THEME_OPTIONS: readonly HeroThemeOption[] = [
  { id: 'harvard_finance', label: 'Harvard Classic' },
  { id: 'modern_minimal', label: 'Minimalist' },
  { id: 'classic_engineering', label: "Jake's Classic" },
  { id: 'engineering_ats', label: 'Tech Dense' },
  { id: 'executive_international', label: 'Executive' },
];

export const THEME_STYLE_MAP: Record<CvVisualTheme, HeroPaperThemeStyle> = {
  harvard_finance: {
    fontClass: 'font-serif text-[10px] leading-[1.24]',
    headerAlignClass: 'text-center',
    nameClass: 'font-serif text-[15px] font-bold uppercase tracking-wide text-[#404040]',
    titleClass: 'text-[9.5px] font-medium text-[#404040]',
    contactSep: ' | ',
    headerBorderClass: 'border-b border-[#404040] pb-2',
    sectionHeadingClass: 'border-b border-[#404040] pb-0.5 text-[8.5px] font-bold uppercase tracking-wider text-[#404040]',
    sectionAccentBar: false,
    companyFirst: true,
    singleLineMeta: false,
    roleItalic: false,
    companyUppercase: true,
    sectionGapClass: 'mt-2',
    bulletGapClass: 'mt-0.5 space-y-0.5',
  },
  modern_minimal: {
    fontClass: 'font-serif text-[10px] leading-[1.42]',
    headerAlignClass: 'text-center',
    nameClass: 'font-serif text-[14.5px] font-bold tracking-normal text-[#000000]',
    titleClass: 'text-[9.5px] text-[#374151]',
    contactSep: ' | ',
    headerBorderClass: 'border-b border-[#000000] pb-2.5',
    sectionHeadingClass: 'border-b border-[#000000] pb-0.5 text-[8.5px] font-bold uppercase tracking-wider text-[#000000]',
    sectionAccentBar: false,
    companyFirst: true,
    singleLineMeta: false,
    roleItalic: true,
    companyUppercase: false,
    sectionGapClass: 'mt-2.5',
    bulletGapClass: 'mt-1 space-y-1',
  },
  classic_engineering: {
    fontClass: 'font-serif text-[10px] leading-[1.24]',
    headerAlignClass: 'text-center',
    nameClass: 'font-serif text-[15px] font-bold tracking-tight text-[#111827]',
    titleClass: 'text-[9.5px] text-[#374151]',
    contactSep: ' · ',
    headerBorderClass: 'border-b-[1.5px] border-[#111827] pb-2',
    sectionHeadingClass: 'border-b-[1.5px] border-[#111827] pb-0.5 text-[8.5px] font-bold uppercase tracking-wider text-[#111827]',
    sectionAccentBar: false,
    companyFirst: false,
    singleLineMeta: false,
    roleItalic: true,
    companyUppercase: false,
    sectionGapClass: 'mt-2',
    bulletGapClass: 'mt-0.5 space-y-0.5',
  },
  engineering_ats: {
    fontClass: 'font-sans text-[9.5px] leading-[1.18]',
    headerAlignClass: 'text-center',
    nameClass: 'font-sans text-[14px] font-bold tracking-tight text-[#111827]',
    titleClass: 'text-[9px] font-medium text-[#374151]',
    contactSep: ' · ',
    headerBorderClass: 'border-b border-[#111827] pb-1.5',
    sectionHeadingClass: 'border-b border-[#111827] pb-0.5 text-[8px] font-bold uppercase tracking-wider text-[#111827]',
    sectionAccentBar: false,
    companyFirst: false,
    singleLineMeta: true,
    roleItalic: false,
    companyUppercase: false,
    sectionGapClass: 'mt-1.5',
    bulletGapClass: 'mt-0.5 space-y-0.5',
  },
  executive_international: {
    fontClass: 'font-sans text-[10px] leading-[1.28]',
    headerAlignClass: 'text-start',
    nameClass: 'font-sans text-[15px] font-bold tracking-tight text-[#1B365D]',
    titleClass: 'text-[9.5px] font-semibold text-[#1B365D]',
    contactSep: ' · ',
    headerBorderClass: 'border-b-2 border-[#1B365D] pb-2',
    sectionHeadingClass: 'text-[8.5px] font-bold uppercase tracking-wider text-[#1B365D]',
    sectionAccentBar: true,
    companyFirst: false,
    singleLineMeta: false,
    roleItalic: true,
    companyUppercase: false,
    sectionGapClass: 'mt-2.5',
    bulletGapClass: 'mt-0.5 space-y-0.5',
  },
};

export const ARJUN_SAMPLE: CandidatePaperSample = {
  fileName: 'arjun_mehta_cv.pdf',
  name: 'Arjun Mehta',
  title: 'Senior Database Infrastructure Engineer',
  contactParts: ['Singapore', '+65-9000-1122', 'arjun.mehta@example.com', 'linkedin.com/in/arjun-mehta'],
  summary:
    'Principal-track database reliability engineer with 8+ years architecting multi-region PostgreSQL, AlwaysOn SQL, and zero-downtime disaster recovery across regulated banking platforms.',
  roles: [
    {
      id: 'helios-financial',
      company: 'Helios Financial',
      location: 'Singapore',
      role: 'Lead Database Administrator',
      dates: '2021-04 – Present',
      originalBullet: 'Managed AlwaysOn Availability Groups and Azure SQL backups across regional banking clusters.',
      tailoredSegments: [
        { text: 'Architected ', highlighted: false },
        { text: 'multi-region AlwaysOn Availability Groups', highlighted: true },
        { text: ' and automated Azure SQL failover across ', highlighted: false },
        { text: '14 regulated banking clusters (99.99% uptime)', highlighted: true },
        { text: '.', highlighted: false },
      ],
    },
    {
      id: 'northstar-systems',
      company: 'Northstar Systems',
      location: 'Bengaluru',
      role: 'Senior Database Engineer',
      dates: '2018-10 – 2021-03',
      originalBullet: 'Maintained PostgreSQL replication and cutover scripts for high-volume payment ledgers.',
      tailoredSegments: [
        { text: 'Hardened ', highlighted: false },
        { text: 'zero-downtime PostgreSQL streaming replication', highlighted: true },
        { text: ' for payment ledgers sustaining ', highlighted: false },
        { text: '18,000 TPS at sub-12ms p99', highlighted: true },
        { text: '.', highlighted: false },
      ],
    },
  ],
  skills: 'PostgreSQL, SQL Server AlwaysOn, Azure SQL, Terraform, PgBouncer, Patroni, Prometheus, Python',
  education: 'B.Tech. Computer Science · National Institute of Technology',
};
