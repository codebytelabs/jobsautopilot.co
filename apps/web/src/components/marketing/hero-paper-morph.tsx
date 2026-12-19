'use client';

import { CV_ARCHETYPES, type CanonicalArchetypeId, type CvArchetypePolicy } from '@ja/core/country';
import type { CvVisualTheme } from '@ja/core/types';
import { FileText } from 'lucide-react';
import { useState, type ChangeEvent, type ReactElement } from 'react';
import {
  HERO_CV_SAMPLE,
  HERO_ARCHETYPES,
  THEME_OPTIONS,
  THEME_STYLE_MAP,
  type HeroCvViewMode,
  type HeroPaperThemeStyle,
  type SampleExperienceRole,
  type TailoredSegment,
} from './hero-paper-samples';

export interface HeroPaperMorphProps {
  archetypeId: CanonicalArchetypeId;
  theme: CvVisualTheme;
  onArchetypeChange: (id: CanonicalArchetypeId) => void;
  onThemeChange: (theme: CvVisualTheme) => void;
}

const VIEW_BTN_BASE =
  'min-h-[38px] rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt sm:min-h-[34px] sm:py-1';

function ThemeSelectorBar({
  theme,
  onThemeChange,
}: {
  theme: CvVisualTheme;
  onThemeChange: (next: CvVisualTheme) => void;
}): ReactElement {
  return (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label="CV visual theme">
      {THEME_OPTIONS.map((opt) => {
        const active = theme === opt.id;
        const tone = active
          ? 'bg-cobalt-btn text-ink-on-cobalt hover:bg-cobalt-hover'
          : 'border border-border bg-surface text-ink-secondary hover:border-border-strong hover:text-ink';
        return (
          <button
            key={opt.id}
            type="button"
            aria-pressed={active}
            onClick={() => onThemeChange(opt.id)}
            className={`min-h-[40px] rounded-lg px-2.5 py-2 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt sm:min-h-[36px] sm:py-1.5 ${tone}`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

function ViewModeToggle({
  viewMode,
  onViewModeChange,
}: {
  viewMode: HeroCvViewMode;
  onViewModeChange: (mode: HeroCvViewMode) => void;
}): ReactElement {
  const options: readonly { readonly id: HeroCvViewMode; readonly label: string }[] = [
    { id: 'original', label: 'Original CV' },
    { id: 'tailored', label: 'Fact-Locked Tailored' },
  ];
  return (
    <div className="inline-flex rounded-lg border border-border bg-surface p-0.5" role="group" aria-label="CV tailoring view">
      {options.map((opt) => {
        const active = viewMode === opt.id;
        const tone = active ? 'bg-cobalt-btn text-ink-on-cobalt' : 'text-ink-secondary hover:text-ink';
        return (
          <button
            key={opt.id}
            type="button"
            aria-pressed={active}
            onClick={() => onViewModeChange(opt.id)}
            className={`${VIEW_BTN_BASE} ${tone}`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

function FormatAndViewBar({
  archetypeId,
  viewMode,
  onArchetypeChange,
  onViewModeChange,
}: {
  archetypeId: CanonicalArchetypeId;
  viewMode: HeroCvViewMode;
  onArchetypeChange: (id: CanonicalArchetypeId) => void;
  onViewModeChange: (mode: HeroCvViewMode) => void;
}): ReactElement {
  const onSelect = (event: ChangeEvent<HTMLSelectElement>): void => {
    onArchetypeChange(event.target.value as CanonicalArchetypeId);
  };
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <select
        aria-label="Regional CV format"
        value={archetypeId}
        onChange={onSelect}
        className="min-h-[40px] rounded-lg border border-border bg-surface px-2.5 py-2 text-xs font-medium text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt sm:min-h-[36px] sm:py-1.5"
      >
        {HERO_ARCHETYPES.map((item) => (
          <option key={item.id} value={item.id}>
            {item.label}
          </option>
        ))}
      </select>
      <ViewModeToggle viewMode={viewMode} onViewModeChange={onViewModeChange} />
    </div>
  );
}

function DeskHeaderStrip({ policy }: { policy: CvArchetypePolicy }): ReactElement {
  const paperLabel = policy.paperSize === 'letter' ? 'US Letter' : 'A4';
  const pageTarget =
    policy.maxPages === policy.seniorMaxPages ? `${policy.maxPages}` : `${policy.maxPages}–${policy.seniorMaxPages}`;
  return (
    <div className="mb-2.5 flex items-center justify-between px-1 text-[11px] font-medium text-ink-secondary">
      <span className="inline-flex items-center gap-1.5">
        <FileText className="size-3.5 text-cobalt" aria-hidden="true" />
        <span>{HERO_CV_SAMPLE.fileName}</span>
      </span>
      <span className="tabular-telemetry">
        <bdi dir="ltr">{paperLabel} · {pageTarget} pg</bdi>
      </span>
    </div>
  );
}

function PaperSectionHeading({ title, style }: { title: string; style: HeroPaperThemeStyle }): ReactElement {
  if (!style.sectionAccentBar) return <p className={style.sectionHeadingClass}>{title}</p>;
  return (
    <div className="border-b border-[#CBD5E1] pb-0.5">
      <p className={style.sectionHeadingClass}>{title}</p>
      <div className="mt-0.5 w-16 border-b-2 border-[#1B365D]" aria-hidden="true" />
    </div>
  );
}

function PaperHeader({ style }: { style: HeroPaperThemeStyle }): ReactElement {
  return (
    <header className={`${style.headerBorderClass} ${style.headerAlignClass}`}>
      <p className={style.nameClass}>{HERO_CV_SAMPLE.name}</p>
      <p className={style.titleClass}>{HERO_CV_SAMPLE.title}</p>
      <p className="mt-0.5 text-[8.5px] text-[#4B5563]">
        {HERO_CV_SAMPLE.contactParts.map((part, idx) => (
          <span key={part}>
            {idx > 0 ? style.contactSep : null}
            <bdi dir="ltr">{part}</bdi>
          </span>
        ))}
      </p>
    </header>
  );
}

function TailoredBullet({ item, viewMode }: { item: SampleExperienceRole; viewMode: HeroCvViewMode }): ReactElement {
  if (viewMode === 'original') return <li>{item.originalBullet}</li>;
  return (
    <li>
      {item.tailoredSegments.map((seg: TailoredSegment, index: number) =>
        seg.highlighted ? (
          <span key={`${item.id}-${index}`} className="rounded bg-[#ECFDF5] px-0.5 font-medium text-[#065F46]">
            {seg.text}
          </span>
        ) : (
          <span key={`${item.id}-${index}`}>{seg.text}</span>
        ),
      )}
    </li>
  );
}

function ExperienceMeta({ item, style }: { item: SampleExperienceRole; style: HeroPaperThemeStyle }): ReactElement {
  if (style.singleLineMeta) {
    return (
      <div className="flex items-baseline justify-between gap-2">
        <span className="font-semibold text-[#111827]">{item.role} · {item.company}</span>
        <span className="shrink-0 text-[8px] text-[#4B5563]"><bdi dir="ltr">{item.dates}</bdi></span>
      </div>
    );
  }
  const primaryText = style.companyFirst ? item.company : item.role;
  const primaryEnd = style.companyFirst ? item.location : item.dates;
  const secondaryText = style.companyFirst ? item.role : `${item.company} · ${item.location}`;
  const secondaryEnd = style.companyFirst ? item.dates : null;
  const primaryCls = `${style.companyFirst && style.companyUppercase ? 'uppercase ' : ''}${style.sectionAccentBar ? 'text-[#1B365D]' : 'text-[#111827]'}`;
  return (
    <>
      <div className="flex items-baseline justify-between gap-2 font-semibold">
        <span className={primaryCls}>{primaryText}</span>
        <span className="shrink-0 text-[8.5px] font-normal text-[#4B5563]"><bdi dir="ltr">{primaryEnd}</bdi></span>
      </div>
      <div className="flex items-baseline justify-between gap-2 text-[#374151]">
        <span className={style.roleItalic ? 'italic' : undefined}>{secondaryText}</span>
        {secondaryEnd ? <span className="shrink-0 text-[8.5px] text-[#4B5563]"><bdi dir="ltr">{secondaryEnd}</bdi></span> : null}
      </div>
    </>
  );
}

function ExperienceSection({ style, viewMode }: { style: HeroPaperThemeStyle; viewMode: HeroCvViewMode }): ReactElement {
  return (
    <section className={`${style.sectionGapClass} text-start`}>
      <PaperSectionHeading title="Experience" style={style} />
      {HERO_CV_SAMPLE.roles.map((item) => (
        <div key={item.id} className="mt-1.5">
          <ExperienceMeta item={item} style={style} />
          <ul className={`list-disc ps-3.5 text-[#374151] ${style.bulletGapClass}`}>
            <TailoredBullet item={item} viewMode={viewMode} />
          </ul>
        </div>
      ))}
    </section>
  );
}

function SkillsSection({ style }: { style: HeroPaperThemeStyle }): ReactElement {
  return (
    <section className={`${style.sectionGapClass} text-start`}>
      <PaperSectionHeading title="Technical Skills" style={style} />
      <p className="mt-0.5 text-[#374151]">{HERO_CV_SAMPLE.skills}</p>
    </section>
  );
}

function PaperFooterBar({ viewMode, themeLabel }: { viewMode: HeroCvViewMode; themeLabel: string }): ReactElement {
  const isTailored = viewMode === 'tailored';
  const tone = isTailored ? 'border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]' : 'border-[#E5E7EB] bg-[#F9FAFB] text-[#4B5563]';
  const message = isTailored
    ? `✓ 0 invented skills · 2 metrics preserved · ${themeLabel}`
    : `Base CV · unmodified original bullets · ${themeLabel}`;
  return (
    <footer className={`mt-2.5 rounded border px-2 py-1 text-start text-[8.5px] font-medium ${tone}`}>
      <bdi dir="ltr">{message}</bdi>
    </footer>
  );
}

function PaperBody({
  policy,
  theme,
  viewMode,
}: {
  policy: CvArchetypePolicy;
  theme: CvVisualTheme;
  viewMode: HeroCvViewMode;
}): ReactElement {
  const style = THEME_STYLE_MAP[theme];
  const activeThemeLabel = THEME_OPTIONS.find((opt) => opt.id === theme)?.label ?? 'Classic';
  return (
    <div className={`${style.fontClass} text-[#111827]`}>
      <PaperHeader style={style} />
      {policy.showSummary ? (
        <section className={`${style.sectionGapClass} text-start`}>
          <PaperSectionHeading title={policy.summaryHeading} style={style} />
          <p className="mt-1 text-[#374151]">{HERO_CV_SAMPLE.summary}</p>
        </section>
      ) : null}
      {policy.skillsPosition === 'top' ? <SkillsSection style={style} /> : null}
      <ExperienceSection style={style} viewMode={viewMode} />
      {policy.skillsPosition === 'bottom' ? <SkillsSection style={style} /> : null}
      <section className={`${style.sectionGapClass} text-start`}>
        <PaperSectionHeading title="Education" style={style} />
        <p className="mt-0.5 text-[#374151]">{HERO_CV_SAMPLE.education}</p>
      </section>
      {policy.showReferees ? <p className="mt-1.5 text-start text-[8.5px] text-[#4B5563]">Referees: Available upon request</p> : null}
      <PaperFooterBar viewMode={viewMode} themeLabel={activeThemeLabel} />
    </div>
  );
}

export function HeroPaperMorph({
  archetypeId,
  theme,
  onArchetypeChange,
  onThemeChange,
}: HeroPaperMorphProps): ReactElement {
  const [viewMode, setViewMode] = useState<HeroCvViewMode>('tailored');
  const policy = CV_ARCHETYPES[archetypeId];
  return (
    <div className="flex flex-col gap-2.5">
      <ThemeSelectorBar theme={theme} onThemeChange={onThemeChange} />
      <FormatAndViewBar
        archetypeId={archetypeId}
        viewMode={viewMode}
        onArchetypeChange={onArchetypeChange}
        onViewModeChange={setViewMode}
      />
      <div className="w-full rounded-2xl border border-border-strong bg-surface-sunken p-3 shadow-lg sm:p-4">
        <DeskHeaderStrip policy={policy} />
        <div
          className="w-full overflow-hidden rounded-sm border border-[#E5E7EB] bg-[#FFFFFF] p-4 text-[#111827] paper-sheet-shadow sm:p-5"
          aria-label={`CV paper preview — ${policy.label}`}
        >
          <PaperBody policy={policy} theme={theme} viewMode={viewMode} />
        </div>
      </div>
    </div>
  );
}
