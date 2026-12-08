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

function StudioViewTabs(props: {
  isPaper: boolean; isDiff: boolean; tab: StudioTab;
  onSelectPaper: () => void; onSelectDiff: () => void; onSelectTab: (tab: Exclude<StudioTab, 'sheet'>) => void;
}): ReactElement {
  const activeCls = 'bg-cobalt-btn text-ink-on-cobalt hover:bg-cobalt-hover';
  const idleCls = 'text-ink-secondary hover:text-ink';
  const cls = 'whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium transition-colors';
  return (
    <div className="flex flex-wrap items-center gap-1 rounded-lg border border-border bg-surface-subtle p-0.5">
      <div className="inline-flex flex-wrap items-center gap-0.5" role="tablist" aria-label="CV studio views">
        <button type="button" role="tab" aria-selected={props.isPaper} onClick={props.onSelectPaper} className={`${cls} ${props.isPaper ? activeCls : idleCls}`}>Live CV Sheet</button>
        <button type="button" role="tab" aria-selected={props.tab === 'cover'} onClick={() => props.onSelectTab('cover')} className={`${cls} ${props.tab === 'cover' ? activeCls : idleCls}`}>Cover Letter &amp; DM</button>
        <button type="button" role="tab" aria-selected={props.tab === 'vault'} onClick={() => props.onSelectTab('vault')} className={`${cls} ${props.tab === 'vault' ? activeCls : idleCls}`}>Answer Vault</button>
      </div>
      <button type="button" aria-pressed={props.isDiff} onClick={props.onSelectDiff} className={`${cls} ${props.isDiff ? activeCls : idleCls}`}>Diff &amp; Provenance</button>
    </div>
  );
}

function StudioTopBar(props: {
  tab: StudioTab; sheetView: SheetSubView; highlightMatches: boolean; atsScore: number;
  estimatedPages: number; maxPages: number; paperSize: string; onSelectPaper: () => void;
  onSelectDiff: () => void; onSelectTab: (tab: Exclude<StudioTab, 'sheet'>) => void;
  onToggleHighlights: () => void; onOpenAtsXray?: (() => void) | undefined;
}): ReactElement {
  const isPaper = props.tab === 'sheet' && props.sheetView === 'preview';
  return (
    <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-border px-3 py-2">
      <StudioViewTabs isPaper={isPaper} isDiff={props.tab === 'sheet' && props.sheetView === 'diff'} tab={props.tab} onSelectPaper={props.onSelectPaper} onSelectDiff={props.onSelectDiff} onSelectTab={props.onSelectTab} />
      <div className="flex flex-wrap items-center gap-2">
        {isPaper ? (
          <button type="button" aria-pressed={props.highlightMatches} onClick={props.onToggleHighlights} className={`whitespace-nowrap rounded-md border px-2 py-1 text-[11px] font-medium transition-colors ${props.highlightMatches ? 'border-amber/40 bg-amber-tint text-amber' : 'border-border bg-surface text-ink-secondary hover:text-ink'}`}>
            Highlight JD
          </button>
        ) : null}
        <button type="button" onClick={props.onOpenAtsXray} className="tabular-telemetry whitespace-nowrap rounded-full border border-emerald/30 bg-emerald-tint px-2.5 py-0.5 text-[11px] font-semibold text-emerald transition-colors hover:border-cobalt-border hover:text-ink">
          ATS <span className="sr-only">Parse </span>{props.atsScore}/100
        </button>
        <span className="tabular-telemetry whitespace-nowrap text-[11px] text-ink-secondary">
          {props.estimatedPages > props.maxPages
            ? `${props.estimatedPages} pages (${props.maxPages} pg target) · ${props.paperSize.toUpperCase()}`
            : `Page 1 of ${props.estimatedPages} · ${props.paperSize.toUpperCase()}`}
        </span>
      </div>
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
  if (sheetView === 'preview') {
    return (
      <PaperCvSheet
        baseCv={derived.baseCv} packet={derived.packet} archetype={derived.archetype}
        theme={theme} vault={derived.vault} job={derived.effectiveJob}
        highlightMatches={highlightMatches} estimatedPages={derived.atsReport.estimatedPages}
        editedSummary={edits?.summaryOverride} onEditSummary={editsCtrl.editSummary}
        bulletOverrides={edits?.bulletOverrides} onEditBullet={editsCtrl.editBullet}
        hiddenBulletIds={edits?.hiddenBulletIds} onToggleBullet={editsCtrl.toggleBullet}
        onConfirmFactSkill={onConfirmFactSkill}
      />
    );
  }
  return (
    <InlineDiffPanel
      baseCv={derived.baseCv} loop={activeLoop} job={derived.effectiveJob}
      packet={derived.packet} onApplyTailoredPacket={editsCtrl.applyAiPacket} disabled={isGuestPeek}
    />
  );
}

function StudioExportStrip(props: {
  derived: StudioDerived; theme: CvVisualTheme; selectedArchetype: CvArchetypeId;
  isGuestPeek: boolean; onThemeChange: (n: CvVisualTheme) => void;
  onArchetypeChange: (n: CvArchetypeId) => void; onOpenXray?: (() => void) | undefined;
}): ReactElement {
  return (
    <div className="shrink-0 border-b border-border bg-surface-subtle/70 px-3 py-2">
      <CvFormatExportBar
        archetype={props.derived.archetype} atsReport={props.derived.atsReport} theme={props.theme}
        onThemeChange={props.onThemeChange} selectedArchetype={props.selectedArchetype}
        onArchetypeChange={props.onArchetypeChange} compilerInput={props.derived.compilerInput}
        previewApplication={props.derived.previewApplication} baseCv={props.derived.exportBaseCv}
        disabled={props.isGuestPeek} onOpenAtsXray={props.onOpenXray}
      />
    </div>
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
    ? (): void => onOpenAtsXray({ atsReport: derived.atsReport, matchedKeywords: derived.matchedKeywords, missingKeywords: derived.missingKeywords, archetypeLabel: derived.archetype.label })
    : undefined;
  return (
    <div className="flex h-full min-h-0 min-w-0 flex-col">
      <StudioTopBar tab={tab} sheetView={sheetView} highlightMatches={highlightMatches} atsScore={derived.atsReport.score} estimatedPages={derived.atsReport.estimatedPages} maxPages={derived.atsReport.maxPages} paperSize={derived.archetype.paperSize} onSelectPaper={() => { setTab('sheet'); setSheetView('preview'); }} onSelectDiff={() => { setTab('sheet'); setSheetView('diff'); }} onSelectTab={setTab} onToggleHighlights={() => setHighlightMatches((v) => !v)} onOpenAtsXray={openXray} />
      {tab === 'sheet' ? <StudioExportStrip derived={derived} theme={theme} selectedArchetype={selectedArchetype} isGuestPeek={isGuestPeek} onThemeChange={setTheme} onArchetypeChange={setSelectedArchetype} onOpenXray={openXray} /> : null}
      <div className="min-h-0 flex-1 overflow-y-auto bg-surface-sunken p-3 sm:p-4">
        {tab === 'sheet' ? <SheetPasteboard derived={derived} activeLoop={activeLoop} theme={theme} isGuestPeek={isGuestPeek} sheetView={sheetView} highlightMatches={highlightMatches} editsCtrl={editsCtrl} onConfirmFactSkill={confirmSkillIntoBaseCv} /> : null}
        {tab === 'cover' ? <CoverOutreachPanel draft={derived.coverDraft} company={derived.effectiveJob.company} /> : null}
        {tab === 'vault' ? <AnswerVaultPanel /> : null}
      </div>
    </div>
  );
}
