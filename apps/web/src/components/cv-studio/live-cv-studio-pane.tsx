'use client';

import { draftCoverAndRecruiterNote, type AtsEvaluation, type PageDensity } from '@ja/core/tailoring';
import {
  DEFAULT_ANSWER_VAULT, upgradeBaseCvToV2,
  type CvArchetypeId, type CvProfileV2, type CvVisualTheme, type PortalJob, type ProfileLoop, type RestitchedCvPacket,
} from '@ja/core/types';
import { Check, Save } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type ReactElement } from 'react';
import { useAutopilot } from '../../lib/autopilot/autopilot-provider';
import { AnswerVaultPanel } from './answer-vault-panel';
import { CoverOutreachPanel } from './cover-outreach-panel';
import { CvFormatExportBar } from './cv-export-toolbar';
import { CvV2SectionEditor } from './cv-v2-section-editor';
import { InlineDiffPanel } from './inline-diff-panel';
import { PaperCvSheet } from './paper-cv-sheet';
import { ParsedFactsPanel } from './parsed-facts-panel';
import {
  applyStudioOverrides, buildCompilerBundle, buildPreviewApplication, computeV2RestitchBundle,
  extractKeywordCoverage, resolveStudioJob, snapshotToStudioEdits, studioEditsToSnapshot,
  type JobStudioEdits, type StudioDerived,
} from './studio-derived';

type StudioTab = 'sheet' | 'edit' | 'facts' | 'cover' | 'vault';
type SheetSubView = 'preview' | 'diff';

export interface AtsXrayContext {
  atsReport: AtsEvaluation; matchedKeywords: string[]; missingKeywords: string[]; archetypeLabel: string;
}
export interface LiveCvStudioPaneProps {
  activeLoop: ProfileLoop; selectedJob: PortalJob | null;
  isGuestPeek?: boolean | undefined; onOpenAtsXray?: ((ctx: AtsXrayContext) => void) | undefined;
}

const STUDIO_TABS: ReadonlyArray<{ id: Exclude<StudioTab, 'sheet'>; label: string }> = [
  { id: 'edit', label: 'Edit Sections' },
  { id: 'facts', label: 'Parsed Facts' },
  { id: 'cover', label: 'Cover Letter & DM' },
  { id: 'vault', label: 'Answer Vault' },
];

function StudioViewTabs(props: {
  isPaper: boolean; isDiff: boolean; tab: StudioTab;
  onSelectPaper: () => void; onSelectDiff: () => void; onSelectTab: (tab: Exclude<StudioTab, 'sheet'>) => void;
}): ReactElement {
  const activeCls = 'bg-cobalt-btn text-ink-on-cobalt hover:bg-cobalt-hover';
  const idleCls = 'text-ink-secondary hover:text-ink';
  const cls = 'shrink-0 whitespace-nowrap rounded-md px-2 py-1 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt';
  return (
    <div className="flex max-w-full flex-nowrap items-center gap-0.5 overflow-x-auto rounded-lg border border-border bg-surface-subtle p-0.5 [scrollbar-width:none]">
      <div className="inline-flex shrink-0 flex-nowrap items-center gap-0.5" role="tablist" aria-label="CV studio views">
        <button type="button" role="tab" aria-selected={props.isPaper} onClick={props.onSelectPaper} className={`${cls} ${props.isPaper ? activeCls : idleCls}`}>Live CV Sheet</button>
        {STUDIO_TABS.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={props.tab === t.id} onClick={() => props.onSelectTab(t.id)} className={`${cls} ${props.tab === t.id ? activeCls : idleCls}`}>{t.label}</button>
        ))}
      </div>
      <button type="button" aria-pressed={props.isDiff} onClick={props.onSelectDiff} className={`${cls} ${props.isDiff ? activeCls : idleCls}`}>Diff &amp; Provenance</button>
    </div>
  );
}

function formatAtsTooltip(matchedCount: number, missingCount: number): string {
  const total = matchedCount + missingCount;
  if (total === 0) return 'Structural ATS parse score — click for ATS Parse X-Ray';
  return `${matchedCount}/${total} JD keywords matched · ${missingCount} missing — click for ATS Parse X-Ray`;
}

function StudioTopBar(props: {
  tab: StudioTab; sheetView: SheetSubView; highlightMatches: boolean; atsScore: number;
  matchedKeywordCount: number; missingKeywordCount: number;
  estimatedPages: number; maxPages: number; paperSize: string; onSelectPaper: () => void;
  onSelectDiff: () => void; onSelectTab: (tab: Exclude<StudioTab, 'sheet'>) => void;
  onToggleHighlights: () => void; onOpenAtsXray?: (() => void) | undefined;
}): ReactElement {
  const isPaper = props.tab === 'sheet' && props.sheetView === 'preview';
  const badgeTone = props.atsScore >= 85
    ? 'border-emerald/30 bg-emerald-tint text-emerald'
    : 'border-amber/40 bg-amber-tint text-amber';
  const hasJdKeywords = props.matchedKeywordCount + props.missingKeywordCount > 0;
  const atsLabel = hasJdKeywords ? `ATS ${props.atsScore}/100` : `Format check ${props.atsScore}/100`;
  const atsTitle = formatAtsTooltip(props.matchedKeywordCount, props.missingKeywordCount);
  return (
    <div className="flex min-w-0 shrink-0 flex-wrap items-center justify-between gap-2 border-b border-border px-3 py-2">
      <StudioViewTabs isPaper={isPaper} isDiff={props.tab === 'sheet' && props.sheetView === 'diff'} tab={props.tab} onSelectPaper={props.onSelectPaper} onSelectDiff={props.onSelectDiff} onSelectTab={props.onSelectTab} />
      <div className="flex flex-wrap items-center gap-2">
        {isPaper ? (
          <button type="button" aria-pressed={props.highlightMatches} onClick={props.onToggleHighlights} className={`whitespace-nowrap rounded-md border px-2 py-1 text-[11px] font-medium transition-colors ${props.highlightMatches ? 'border-amber/40 bg-amber-tint text-amber' : 'border-border bg-surface text-ink-secondary hover:text-ink'}`}>
            Highlight JD
          </button>
        ) : null}
        <button type="button" onClick={props.onOpenAtsXray} title={atsTitle} aria-label={`${atsLabel} — ${atsTitle}`} className={`tabular-telemetry whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition-colors hover:border-cobalt-border hover:text-ink ${badgeTone}`}>
          {atsLabel}
        </button>
        <span className="tabular-telemetry whitespace-nowrap text-[11px] text-ink-secondary">
          {props.estimatedPages > props.maxPages ? `${props.estimatedPages} pages (${props.maxPages} pg target) · ${props.paperSize.toUpperCase()}` : `Page 1 of ${props.estimatedPages} · ${props.paperSize.toUpperCase()}`}
        </span>
      </div>
    </div>
  );
}

function usePerJobEdits(jobId: string, theme: CvVisualTheme, archetype: CvArchetypeId) {
  const { state, saveStudioSnapshot } = useAutopilot();
  const current = useMemo(() => snapshotToStudioEdits(state.studioSnapshotsByJob?.[jobId]), [state.studioSnapshotsByJob, jobId]);
  const patchJob = useCallback((fn: (cur: JobStudioEdits) => JobStudioEdits) => {
    const base = snapshotToStudioEdits(state.studioSnapshotsByJob?.[jobId]);
    saveStudioSnapshot(jobId, studioEditsToSnapshot(jobId, fn(base), theme, archetype));
  }, [jobId, theme, archetype, state.studioSnapshotsByJob, saveStudioSnapshot]);
  const editSummary = useCallback((next: string | null) => patchJob((c) => {
    const rest = { ...c }; if (next === null) delete rest.summaryOverride; else rest.summaryOverride = next; return rest;
  }), [patchJob]);
  const editBullet = useCallback((bulletId: string, next: string | null) => patchJob((c) => {
    const bulletOverrides = { ...c.bulletOverrides }; if (next === null) delete bulletOverrides[bulletId]; else bulletOverrides[bulletId] = next; return { ...c, bulletOverrides };
  }), [patchJob]);
  const toggleBullet = useCallback((bulletId: string) => patchJob((c) => {
    const hiddenBulletIds = new Set(c.hiddenBulletIds); if (hiddenBulletIds.has(bulletId)) hiddenBulletIds.delete(bulletId); else hiddenBulletIds.add(bulletId); return { ...c, hiddenBulletIds };
  }), [patchJob]);
  const setPageDensity = useCallback((pageDensity: PageDensity) => patchJob((c) => ({ ...c, pageDensity })), [patchJob]);
  const applyAiPacket = useCallback((aiPacket: RestitchedCvPacket) => patchJob((c) => ({ ...c, aiPacket })), [patchJob]);
  const snapshot = state.studioSnapshotsByJob?.[jobId];
  return { current, snapshot, pageDensity: current.pageDensity ?? 'auto', editSummary, editBullet, toggleBullet, setPageDensity, applyAiPacket };
}

function useStudioDerived(
  state: ReturnType<typeof useAutopilot>['state'], activeLoop: ProfileLoop, effectiveJob: PortalJob,
  selectedArchetype: CvArchetypeId, theme: CvVisualTheme, edits: JobStudioEdits, pageDensity: PageDensity,
): StudioDerived {
  const baseCv = state.baseCv;
  const vault = state.answerVault ?? DEFAULT_ANSWER_VAULT;
  const { baseline, overlay } = useMemo(() => computeV2RestitchBundle(baseCv, activeLoop, effectiveJob, pageDensity, vault), [baseCv, activeLoop, effectiveJob, pageDensity, vault]);
  const { exportBaseCv, effectivePacket } = useMemo(() => applyStudioOverrides(baseCv, baseline, edits, overlay), [baseCv, baseline, edits, overlay]);
  const { matchedKeywords, missingKeywords } = useMemo(() => extractKeywordCoverage(baseCv, effectivePacket, effectiveJob), [baseCv, effectivePacket, effectiveJob]);
  const { archetype, canonicalDoc, compilerInput, atsReport } = useMemo(
    () => buildCompilerBundle(exportBaseCv, activeLoop, effectivePacket, effectiveJob, selectedArchetype, theme, vault, pageDensity, { matchedKeywords, missingKeywords }, baseCv),
    [exportBaseCv, activeLoop, effectivePacket, effectiveJob, selectedArchetype, theme, vault, pageDensity, matchedKeywords, missingKeywords, baseCv],
  );
  const coverDraft = useMemo(() => draftCoverAndRecruiterNote(exportBaseCv, activeLoop, effectiveJob, effectivePacket), [exportBaseCv, activeLoop, effectiveJob, effectivePacket]);
  const previewApplication = useMemo(() => buildPreviewApplication(activeLoop, effectiveJob, effectivePacket), [activeLoop, effectiveJob, effectivePacket]);
  return {
    baseCv, exportBaseCv, vault, effectiveJob, packet: effectivePacket, overlay, resolvedDensity: overlay.resolvedDensity,
    archetype, canonicalDoc, compilerInput, atsReport, coverDraft, previewApplication, matchedKeywords, missingKeywords,
  };
}

function SheetPasteboard({ derived, activeLoop, theme, isGuestPeek, sheetView, highlightMatches, editsCtrl, onConfirmFactSkill }: {
  derived: StudioDerived; activeLoop: ProfileLoop; theme: CvVisualTheme; isGuestPeek: boolean;
  sheetView: SheetSubView; highlightMatches: boolean; editsCtrl: ReturnType<typeof usePerJobEdits>; onConfirmFactSkill: (skill: string) => void;
}): ReactElement {
  if (sheetView === 'preview') {
    return (
      <PaperCvSheet
        baseCv={derived.baseCv} packet={derived.packet} archetype={derived.archetype} theme={theme} vault={derived.vault}
        job={derived.effectiveJob} highlightMatches={highlightMatches} estimatedPages={derived.atsReport.estimatedPages}
        pageDensity={editsCtrl.pageDensity} editedSummary={editsCtrl.current.summaryOverride} onEditSummary={editsCtrl.editSummary}
        bulletOverrides={editsCtrl.current.bulletOverrides} onEditBullet={editsCtrl.editBullet}
        hiddenBulletIds={editsCtrl.current.hiddenBulletIds} onToggleBullet={editsCtrl.toggleBullet} onConfirmFactSkill={onConfirmFactSkill}
      />
    );
  }
  return <InlineDiffPanel baseCv={derived.baseCv} loop={activeLoop} job={derived.effectiveJob} packet={derived.packet} onApplyTailoredPacket={editsCtrl.applyAiPacket} disabled={isGuestPeek} />;
}

function StudioSectionsEditorTab({ baseCv, onSaveV2 }: {
  baseCv: ReturnType<typeof useAutopilot>['state']['baseCv']; onSaveV2: (v2: CvProfileV2) => void;
}): ReactElement {
  const [draftV2, setDraftV2] = useState<CvProfileV2>(() => upgradeBaseCvToV2(baseCv));
  const [saved, setSaved] = useState(false);
  useEffect(() => { setDraftV2(upgradeBaseCvToV2(baseCv)); }, [baseCv]);
  const handleSave = (): void => { onSaveV2(draftV2); setSaved(true); window.setTimeout(() => setSaved(false), 2000); };
  return (
    <div className="space-y-3 rounded-xl border border-border bg-surface p-4">
      <CvV2SectionEditor
        v2={draftV2}
        onChange={(next) => { setDraftV2(next); setSaved(false); }}
        headerAction={
          <button type="button" onClick={handleSave} className="inline-flex items-center gap-1.5 rounded-md bg-cobalt-btn px-3 py-1.5 text-xs font-semibold text-ink-on-cobalt transition-colors hover:bg-cobalt-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt">
            {saved ? <Check className="size-3.5" aria-hidden="true" /> : <Save className="size-3.5" aria-hidden="true" />}
            <span>{saved ? 'Saved to Master Profile' : 'Save to Master Profile'}</span>
          </button>
        }
      />
    </div>
  );
}

function computePageDisplay(derived: StudioDerived, tab: StudioTab): { estimated: number; maxPages: number } {
  const maxPages = derived.resolvedDensity === '1_page_compact' ? 1
    : derived.resolvedDensity === '2_page_balanced' ? 2
    : Math.max(derived.atsReport.maxPages, derived.atsReport.estimatedPages);
  return { estimated: tab === 'cover' ? 1 : Math.min(derived.atsReport.estimatedPages, maxPages), maxPages };
}

export function LiveCvStudioPane({ activeLoop, selectedJob, isGuestPeek = false, onOpenAtsXray }: LiveCvStudioPaneProps): ReactElement {
  const { state, confirmSkillIntoBaseCv, updateBaseCvV2, saveStudioSnapshot } = useAutopilot();
  const [tab, setTab] = useState<StudioTab>('sheet');
  const [sheetView, setSheetView] = useState<SheetSubView>('preview');
  const [highlightMatches, setHighlightMatches] = useState(false);
  const [localArchetype, setLocalArchetype] = useState<CvArchetypeId>(state.settings.preferredArchetype ?? 'auto');
  const [localTheme, setLocalTheme] = useState<CvVisualTheme>(state.settings.preferredVisualTheme ?? 'classic_engineering');
  const effectiveJob = useMemo(() => resolveStudioJob(state.jobs, activeLoop, selectedJob), [state.jobs, activeLoop, selectedJob]);
  const snap = state.studioSnapshotsByJob?.[effectiveJob.id];
  const selectedArchetype = snap?.archetype ?? localArchetype;
  const theme = snap?.visualTheme ?? localTheme;
  const editsCtrl = usePerJobEdits(effectiveJob.id, theme, selectedArchetype);
  const onThemeChange = (next: CvVisualTheme): void => { setLocalTheme(next); saveStudioSnapshot(effectiveJob.id, studioEditsToSnapshot(effectiveJob.id, editsCtrl.current, next, selectedArchetype)); };
  const onArchetypeChange = (next: CvArchetypeId): void => { setLocalArchetype(next); saveStudioSnapshot(effectiveJob.id, studioEditsToSnapshot(effectiveJob.id, editsCtrl.current, theme, next)); };
  const derived = useStudioDerived(state, activeLoop, effectiveJob, selectedArchetype, theme, editsCtrl.current, editsCtrl.pageDensity);
  const pageDisplay = computePageDisplay(derived, tab);
  const openXray = onOpenAtsXray
    ? (): void => onOpenAtsXray({ atsReport: derived.atsReport, matchedKeywords: derived.matchedKeywords, missingKeywords: derived.missingKeywords, archetypeLabel: derived.archetype.label })
    : undefined;
  return (
    <div className="flex h-full min-h-0 min-w-0 flex-col">
      <StudioTopBar tab={tab} sheetView={sheetView} highlightMatches={highlightMatches} atsScore={derived.atsReport.score} matchedKeywordCount={derived.matchedKeywords.length} missingKeywordCount={derived.missingKeywords.length} estimatedPages={pageDisplay.estimated} maxPages={pageDisplay.maxPages} paperSize={derived.archetype.paperSize} onSelectPaper={() => { setTab('sheet'); setSheetView('preview'); }} onSelectDiff={() => { setTab('sheet'); setSheetView('diff'); }} onSelectTab={setTab} onToggleHighlights={() => setHighlightMatches((v) => !v)} onOpenAtsXray={openXray} />
      {tab === 'sheet' ? (
        <div className="shrink-0 border-b border-border bg-surface-subtle/70 px-3 py-2">
          <CvFormatExportBar archetype={derived.archetype} atsReport={derived.atsReport} theme={theme} onThemeChange={onThemeChange} selectedArchetype={selectedArchetype} onArchetypeChange={onArchetypeChange} pageDensity={editsCtrl.pageDensity} onPageDensityChange={editsCtrl.setPageDensity} canonicalDoc={derived.canonicalDoc} compilerInput={derived.compilerInput} previewApplication={derived.previewApplication} baseCv={derived.exportBaseCv} disabled={isGuestPeek} onOpenAtsXray={openXray} />
        </div>
      ) : null}
      <div className="min-h-0 flex-1 overflow-y-auto bg-surface-sunken p-3 sm:p-4">
        {tab === 'sheet' ? <SheetPasteboard derived={derived} activeLoop={activeLoop} theme={theme} isGuestPeek={isGuestPeek} sheetView={sheetView} highlightMatches={highlightMatches} editsCtrl={editsCtrl} onConfirmFactSkill={confirmSkillIntoBaseCv} /> : null}
        {tab === 'edit' ? <StudioSectionsEditorTab baseCv={state.baseCv} onSaveV2={updateBaseCvV2} /> : null}
        {tab === 'facts' ? <ParsedFactsPanel baseCv={state.baseCv} onUpdateV2={updateBaseCvV2} onEditSections={() => setTab('edit')} /> : null}
        {tab === 'cover' ? <CoverOutreachPanel draft={derived.coverDraft} company={derived.effectiveJob.company} theme={theme} paperSize={derived.archetype.paperSize} roleTitle={derived.effectiveJob.title} /> : null}
        {tab === 'vault' ? <AnswerVaultPanel /> : null}
      </div>
    </div>
  );
}
