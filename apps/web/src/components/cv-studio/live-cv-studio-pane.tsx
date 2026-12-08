'use client';

import { draftCoverAndRecruiterNote, restitchCvForJob, type AtsEvaluation } from '@ja/core/tailoring';
import type { CvArchetypeId, CvVisualTheme, PortalJob, ProfileLoop, RestitchedCvPacket } from '@ja/core/types';
import { DEFAULT_ANSWER_VAULT } from '@ja/core/types';
import { useCallback, useMemo, useState, type ReactElement } from 'react';
import { useAutopilot } from '../../lib/autopilot/autopilot-provider';
import { AnswerVaultPanel } from './answer-vault-panel';
import { CoverOutreachPanel } from './cover-outreach-panel';
import { CvFormatExportBar } from './cv-export-toolbar';
import { InlineDiffPanel } from './inline-diff-panel';
import { PaperCvSheet } from './paper-cv-sheet';
import {
  applyStudioOverrides, buildCompilerBundle, buildPreviewApplication,
  extractKeywordCoverage, resolveStudioJob, type JobStudioEdits, type StudioDerived,
} from './studio-derived';

type StudioTab = 'sheet' | 'cover' | 'vault';
type SheetSubView = 'preview' | 'diff';

export interface AtsXrayContext {
  atsReport: AtsEvaluation;
  matchedKeywords: string[];
  missingKeywords: string[];
  archetypeLabel: string;
}

export interface LiveCvStudioPaneProps {
  activeLoop: ProfileLoop;
  selectedJob: PortalJob | null;
  isGuestPeek?: boolean | undefined;
  onOpenAtsXray?: ((ctx: AtsXrayContext) => void) | undefined;
}

function StudioTabBar({ active, onChange }: { active: StudioTab; onChange: (tab: StudioTab) => void }): ReactElement {
  const item = (id: StudioTab, label: string): ReactElement => (
    <button
      key={id} type="button" role="tab" aria-selected={active === id} onClick={() => onChange(id)}
      className={`min-w-0 flex-1 truncate rounded-md px-1.5 py-1.5 text-xs font-medium transition-colors ${active === id ? 'bg-cobalt-btn text-ink-on-cobalt hover:bg-cobalt-hover' : 'text-ink-secondary hover:text-ink'}`}
    >
      {label}
    </button>
  );
  return (
    <div className="flex w-full min-w-0 rounded-lg border border-border bg-surface p-0.5" role="tablist" aria-label="CV studio views">
      {item('sheet', 'Live CV Sheet')}
      {item('cover', 'Cover Letter & DM')}
      {item('vault', 'Answer Vault')}
    </div>
  );
}

function SheetSubToggle({ active, onChange }: { active: SheetSubView; onChange: (v: SheetSubView) => void }): ReactElement {
  const btn = (id: SheetSubView, label: string): ReactElement => (
    <button
      key={id} type="button" aria-pressed={active === id} onClick={() => onChange(id)}
      className={`min-w-0 flex-1 truncate rounded-md px-2 py-1 text-xs font-medium transition-colors ${active === id ? 'bg-cobalt-btn text-ink-on-cobalt hover:bg-cobalt-hover' : 'text-ink-secondary hover:text-ink'}`}
    >
      {label}
    </button>
  );
  return (
    <div className="flex w-full min-w-0 rounded-lg border border-border bg-surface p-0.5" role="group" aria-label="Paper preview or diff">
      {btn('preview', 'Paper Preview')}
      {btn('diff', 'Diff & Provenance')}
    </div>
  );
}

function usePerJobEdits(jobId: string) {
  const [editsByJob, setEditsByJob] = useState<Record<string, JobStudioEdits>>({});
  const patchJob = useCallback((fn: (cur: JobStudioEdits) => JobStudioEdits) => {
    setEditsByJob((prev) => ({ ...prev, [jobId]: fn(prev[jobId] ?? { bulletOverrides: {}, hiddenBulletIds: new Set<string>() }) }));
  }, [jobId]);
  const editSummary = useCallback((next: string | null) => patchJob((c) => {
    const rest = { ...c };
    if (next === null) delete rest.summaryOverride;
    else rest.summaryOverride = next;
    return rest;
  }), [patchJob]);
  const editBullet = useCallback((bulletId: string, next: string | null) => patchJob((c) => {
    const bulletOverrides = { ...c.bulletOverrides };
    if (next === null) delete bulletOverrides[bulletId];
    else bulletOverrides[bulletId] = next;
    return { ...c, bulletOverrides };
  }), [patchJob]);
  const toggleBullet = useCallback((bulletId: string) => patchJob((c) => {
    const hiddenBulletIds = new Set(c.hiddenBulletIds);
    if (hiddenBulletIds.has(bulletId)) hiddenBulletIds.delete(bulletId);
    else hiddenBulletIds.add(bulletId);
    return { ...c, hiddenBulletIds };
  }), [patchJob]);
  const applyAiPacket = useCallback((aiPacket: RestitchedCvPacket) => patchJob((c) => ({ ...c, aiPacket })), [patchJob]);
  return { current: editsByJob[jobId], editSummary, editBullet, toggleBullet, applyAiPacket };
}

function useStudioDerived(
  state: ReturnType<typeof useAutopilot>['state'],
  activeLoop: ProfileLoop,
  effectiveJob: PortalJob,
  selectedArchetype: CvArchetypeId,
  theme: CvVisualTheme,
  edits: JobStudioEdits | undefined,
): StudioDerived {
  const baseCv = state.baseCv;
  const vault = state.answerVault ?? DEFAULT_ANSWER_VAULT;
  const baseline = useMemo(() => restitchCvForJob(baseCv, activeLoop, effectiveJob), [baseCv, activeLoop, effectiveJob]);
  const { exportBaseCv, effectivePacket } = useMemo(
    () => applyStudioOverrides(baseCv, baseline, edits),
    [baseCv, baseline, edits],
  );
  const { archetype, compilerInput, atsReport } = useMemo(
    () => buildCompilerBundle(exportBaseCv, activeLoop, effectivePacket, effectiveJob, selectedArchetype, theme, vault),
    [exportBaseCv, activeLoop, effectivePacket, effectiveJob, selectedArchetype, theme, vault],
  );
  const coverDraft = useMemo(
    () => draftCoverAndRecruiterNote(exportBaseCv, activeLoop, effectiveJob, effectivePacket),
    [exportBaseCv, activeLoop, effectiveJob, effectivePacket],
  );
  const previewApplication = useMemo(
    () => buildPreviewApplication(activeLoop, effectiveJob, effectivePacket),
    [activeLoop, effectiveJob, effectivePacket],
  );
  const { matchedKeywords, missingKeywords } = useMemo(
    () => extractKeywordCoverage(exportBaseCv, effectivePacket, effectiveJob),
    [exportBaseCv, effectivePacket, effectiveJob],
  );
  return {
    baseCv, exportBaseCv, vault, effectiveJob, packet: effectivePacket, archetype,
    compilerInput, atsReport, coverDraft, previewApplication, matchedKeywords, missingKeywords,
  };
}

function SheetPasteboard({
  derived, activeLoop, theme, isGuestPeek, sheetView, highlightMatches, editsCtrl, onConfirmFactSkill,
}: {
  derived: StudioDerived; activeLoop: ProfileLoop; theme: CvVisualTheme; isGuestPeek: boolean;
  sheetView: SheetSubView; highlightMatches: boolean; editsCtrl: ReturnType<typeof usePerJobEdits>;
  onConfirmFactSkill: (skill: string) => void;
}): ReactElement {
  const edits = editsCtrl.current;
  return (
    <div className="rounded-xl border border-border bg-surface-sunken p-3">
      {sheetView === 'preview' ? (
        <PaperCvSheet
          baseCv={derived.baseCv} packet={derived.packet} archetype={derived.archetype}
          theme={theme} vault={derived.vault} job={derived.effectiveJob}
          highlightMatches={highlightMatches} estimatedPages={derived.atsReport.estimatedPages}
          editedSummary={edits?.summaryOverride} onEditSummary={editsCtrl.editSummary}
          bulletOverrides={edits?.bulletOverrides} onEditBullet={editsCtrl.editBullet}
          hiddenBulletIds={edits?.hiddenBulletIds} onToggleBullet={editsCtrl.toggleBullet}
          onConfirmFactSkill={onConfirmFactSkill}
        />
      ) : (
        <InlineDiffPanel
          baseCv={derived.baseCv} loop={activeLoop} job={derived.effectiveJob}
          packet={derived.packet} onApplyTailoredPacket={editsCtrl.applyAiPacket} disabled={isGuestPeek}
        />
      )}
    </div>
  );
}

function StudioSheetView(props: {
  derived: StudioDerived; activeLoop: ProfileLoop; theme: CvVisualTheme;
  onThemeChange: (next: CvVisualTheme) => void; selectedArchetype: CvArchetypeId;
  onArchetypeChange: (next: CvArchetypeId) => void; isGuestPeek: boolean;
  sheetView: SheetSubView; onSheetViewChange: (v: SheetSubView) => void;
  highlightMatches: boolean; onToggleHighlights: () => void;
  editsCtrl: ReturnType<typeof usePerJobEdits>; onConfirmFactSkill: (skill: string) => void;
  onOpenAtsXray?: (() => void) | undefined;
}): ReactElement {
  const { derived } = props;
  return (
    <>
      <div className="rounded-lg border border-border bg-surface-subtle p-3">
        <CvFormatExportBar
          archetype={derived.archetype} atsReport={derived.atsReport} theme={props.theme}
          onThemeChange={props.onThemeChange} selectedArchetype={props.selectedArchetype}
          onArchetypeChange={props.onArchetypeChange} compilerInput={derived.compilerInput}
          previewApplication={derived.previewApplication} baseCv={derived.exportBaseCv}
          disabled={props.isGuestPeek} onOpenAtsXray={props.onOpenAtsXray}
        />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <div className="min-w-0 flex-1"><SheetSubToggle active={props.sheetView} onChange={props.onSheetViewChange} /></div>
        {props.sheetView === 'preview' ? (
          <button type="button" aria-pressed={props.highlightMatches} onClick={props.onToggleHighlights} className={`shrink-0 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors ${props.highlightMatches ? 'border-amber/40 bg-amber-tint text-amber' : 'border-border bg-surface text-ink-secondary hover:text-ink'}`}>
            Highlight JD Matches
          </button>
        ) : null}
      </div>
      <SheetPasteboard
        derived={derived} activeLoop={props.activeLoop} theme={props.theme}
        isGuestPeek={props.isGuestPeek} sheetView={props.sheetView} highlightMatches={props.highlightMatches}
        editsCtrl={props.editsCtrl} onConfirmFactSkill={props.onConfirmFactSkill}
      />
    </>
  );
}

export function LiveCvStudioPane({
  activeLoop, selectedJob, isGuestPeek = false, onOpenAtsXray,
}: LiveCvStudioPaneProps): ReactElement {
  const { state, confirmSkillIntoBaseCv } = useAutopilot();
  const [tab, setTab] = useState<StudioTab>('sheet');
  const [sheetView, setSheetView] = useState<SheetSubView>('preview');
  const [highlightMatches, setHighlightMatches] = useState(false);
  const [selectedArchetype, setSelectedArchetype] = useState<CvArchetypeId>(state.settings.preferredArchetype ?? 'auto');
  const [theme, setTheme] = useState<CvVisualTheme>(state.settings.preferredVisualTheme ?? 'classic_engineering');
  const effectiveJob = useMemo(() => resolveStudioJob(state.jobs, activeLoop, selectedJob), [state.jobs, activeLoop, selectedJob]);
  const editsCtrl = usePerJobEdits(effectiveJob.id);
  const derived = useStudioDerived(state, activeLoop, effectiveJob, selectedArchetype, theme, editsCtrl.current);
  const openXray = onOpenAtsXray
    ? (): void => onOpenAtsXray({
        atsReport: derived.atsReport, matchedKeywords: derived.matchedKeywords,
        missingKeywords: derived.missingKeywords, archetypeLabel: derived.archetype.label,
      })
    : undefined;
  return (
    <div className="flex h-full min-w-0 flex-col gap-3 p-3">
      <StudioTabBar active={tab} onChange={setTab} />
      {tab === 'sheet' ? (
        <StudioSheetView
          derived={derived} activeLoop={activeLoop} theme={theme} onThemeChange={setTheme}
          selectedArchetype={selectedArchetype} onArchetypeChange={setSelectedArchetype}
          isGuestPeek={isGuestPeek} sheetView={sheetView} onSheetViewChange={setSheetView}
          highlightMatches={highlightMatches} onToggleHighlights={() => setHighlightMatches((v) => !v)}
          editsCtrl={editsCtrl} onConfirmFactSkill={confirmSkillIntoBaseCv} onOpenAtsXray={openXray}
        />
      ) : null}
      {tab === 'cover' ? <CoverOutreachPanel draft={derived.coverDraft} company={derived.effectiveJob.company} /> : null}
      {tab === 'vault' ? <AnswerVaultPanel /> : null}
    </div>
  );
}
