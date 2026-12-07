'use client';

import type { CvArchetypePolicy } from '@ja/core/country';
import { draftCoverAndRecruiterNote, restitchCvForJob, type AtsEvaluation, type CvCompilerInput } from '@ja/core/tailoring';
import type { AnswerVault, AppliedApplication, BaseCvProfile, CvArchetypeId, CvVisualTheme, PortalJob, ProfileLoop, RestitchedCvPacket } from '@ja/core/types';
import { DEFAULT_ANSWER_VAULT } from '@ja/core/types';
import { useMemo, useState, type ReactElement } from 'react';
import { useAutopilot } from '../../lib/autopilot/autopilot-provider';
import { AnswerVaultPanel } from './answer-vault-panel';
import { CoverOutreachPanel } from './cover-outreach-panel';
import { CvFormatExportBar } from './cv-export-toolbar';
import { PaperCvSheet } from './paper-cv-sheet';
import { buildCompilerBundle, buildPreviewApplication, resolveStudioJob, type StudioDerived } from './studio-derived';

type StudioTab = 'sheet' | 'cover' | 'vault';

type StudioSheetViewProps = {
  archetype: CvArchetypePolicy;
  atsReport: AtsEvaluation;
  theme: CvVisualTheme;
  onThemeChange: (next: CvVisualTheme) => void;
  selectedArchetype: CvArchetypeId;
  onArchetypeChange: (next: CvArchetypeId) => void;
  compilerInput: CvCompilerInput;
  previewApplication: AppliedApplication;
  baseCv: BaseCvProfile;
  isGuestPeek: boolean;
  packet: RestitchedCvPacket;
  vault: AnswerVault;
  effectiveJob: PortalJob;
};

type StudioExportShellProps = Omit<StudioSheetViewProps, 'packet' | 'vault' | 'effectiveJob'>;

function StudioTabBar({
  active,
  onChange,
}: {
  active: StudioTab;
  onChange: (tab: StudioTab) => void;
}): ReactElement {
  const item = (id: StudioTab, label: string): ReactElement => (
    <button
      key={id}
      type="button"
      role="tab"
      aria-selected={active === id}
      onClick={() => onChange(id)}
      className={`flex-1 rounded-md px-2 py-1.5 text-xs font-medium transition-colors ${
        active === id
          ? 'bg-cobalt-btn text-ink-on-cobalt hover:bg-cobalt-hover'
          : 'text-ink-secondary hover:text-ink'
      }`}
    >
      {label}
    </button>
  );
  return (
    <div className="inline-flex w-full rounded-lg border border-border bg-surface p-0.5" role="tablist" aria-label="CV studio views">
      {item('sheet', 'Live CV Sheet')}
      {item('cover', 'Cover Letter & DM')}
      {item('vault', 'Answer Vault')}
    </div>
  );
}

function StudioExportShell(props: StudioExportShellProps): ReactElement {
  return (
    <div className="rounded-lg border border-border bg-surface-subtle p-3">
      <CvFormatExportBar
        archetype={props.archetype}
        atsReport={props.atsReport}
        theme={props.theme}
        onThemeChange={props.onThemeChange}
        selectedArchetype={props.selectedArchetype}
        onArchetypeChange={props.onArchetypeChange}
        compilerInput={props.compilerInput}
        previewApplication={props.previewApplication}
        baseCv={props.baseCv}
        disabled={props.isGuestPeek}
      />
    </div>
  );
}

function StudioSheetView({ packet, vault, effectiveJob, ...exportProps }: StudioSheetViewProps): ReactElement {
  return (
    <>
      <StudioExportShell {...exportProps} />
      <div className="rounded-xl border border-border bg-surface-sunken p-3">
        <PaperCvSheet
          baseCv={exportProps.baseCv}
          packet={packet}
          archetype={exportProps.archetype}
          theme={exportProps.theme}
          vault={vault}
          job={effectiveJob}
        />
      </div>
    </>
  );
}

function useStudioDerived(
  state: ReturnType<typeof useAutopilot>['state'],
  activeLoop: ProfileLoop,
  selectedJob: PortalJob | null,
  selectedArchetype: CvArchetypeId,
  theme: CvVisualTheme,
): StudioDerived {
  const baseCv = state.baseCv;
  const vault = state.answerVault ?? DEFAULT_ANSWER_VAULT;
  const effectiveJob = useMemo(
    () => resolveStudioJob(state.jobs, activeLoop, selectedJob),
    [state.jobs, activeLoop, selectedJob],
  );
  const packet = useMemo(
    () => restitchCvForJob(baseCv, activeLoop, effectiveJob),
    [baseCv, activeLoop, effectiveJob],
  );
  const { archetype, compilerInput, atsReport } = useMemo(
    () => buildCompilerBundle(baseCv, activeLoop, packet, effectiveJob, selectedArchetype, theme, vault),
    [effectiveJob.countryCode, selectedArchetype, baseCv, activeLoop, packet, theme, vault],
  );
  const { coverDraft, previewApplication } = useMemo(
    () => ({
      coverDraft: draftCoverAndRecruiterNote(baseCv, activeLoop, effectiveJob, packet),
      previewApplication: buildPreviewApplication(activeLoop, effectiveJob, packet),
    }),
    [baseCv, activeLoop, effectiveJob, packet],
  );
  return {
    baseCv,
    vault,
    effectiveJob,
    packet,
    archetype,
    compilerInput,
    atsReport,
    coverDraft,
    previewApplication,
  };
}

function renderStudioTab(
  tab: StudioTab,
  derived: ReturnType<typeof useStudioDerived>,
  theme: CvVisualTheme,
  onThemeChange: (next: CvVisualTheme) => void,
  selectedArchetype: CvArchetypeId,
  onArchetypeChange: (next: CvArchetypeId) => void,
  isGuestPeek: boolean,
): ReactElement | null {
  if (tab === 'sheet') {
    return (
      <StudioSheetView
        archetype={derived.archetype}
        atsReport={derived.atsReport}
        theme={theme}
        onThemeChange={onThemeChange}
        selectedArchetype={selectedArchetype}
        onArchetypeChange={onArchetypeChange}
        compilerInput={derived.compilerInput}
        previewApplication={derived.previewApplication}
        baseCv={derived.baseCv}
        isGuestPeek={isGuestPeek}
        packet={derived.packet}
        vault={derived.vault}
        effectiveJob={derived.effectiveJob}
      />
    );
  }
  if (tab === 'cover') {
    return <CoverOutreachPanel draft={derived.coverDraft} company={derived.effectiveJob.company} />;
  }
  if (tab === 'vault') {
    return <AnswerVaultPanel />;
  }
  return null;
}

export interface LiveCvStudioPaneProps {
  activeLoop: ProfileLoop;
  selectedJob: PortalJob | null;
  isGuestPeek?: boolean;
}

export function LiveCvStudioPane({
  activeLoop,
  selectedJob,
  isGuestPeek = false,
}: LiveCvStudioPaneProps): ReactElement {
  const { state } = useAutopilot();
  const [tab, setTab] = useState<StudioTab>('sheet');
  const [selectedArchetype, setSelectedArchetype] = useState<CvArchetypeId>(
    state.settings.preferredArchetype ?? 'auto',
  );
  const [theme, setTheme] = useState<CvVisualTheme>(
    state.settings.preferredVisualTheme ?? 'classic_engineering',
  );
  const derived = useStudioDerived(state, activeLoop, selectedJob, selectedArchetype, theme);
  return (
    <div className="flex h-full min-w-0 flex-col gap-3 p-3">
      <StudioTabBar active={tab} onChange={setTab} />
      {renderStudioTab(tab, derived, theme, setTheme, selectedArchetype, setSelectedArchetype, isGuestPeek)}
    </div>
  );
}