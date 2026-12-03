'use client';

import { useCallback, useState, type ReactElement } from 'react';
import { useQueueShortcuts } from '../../hooks/use-queue-shortcuts';
import type { QueueJob } from './aim-queue';
import { JobDetailPane } from './job-detail-pane';
import { JobListCard } from './job-list-card';
import { CommandKMenu } from './command-k-menu';
import { PasteUrlModal } from './paste-url-modal';
import type { QueueCommand } from './queue-keys';
import { isMainQueueGrade } from './queue-buckets';
import { SkippedJobsDrawer, type SkippedQueueJob } from './skipped-jobs-drawer';

export type SplitPaneShellProps = {
  initialMain: readonly QueueJob[];
  initialSkipped: readonly SkippedQueueJob[];
  disableShortcuts?: boolean;
  onQueueAction?: (jobId: string, command: QueueCommand) => void;
};

export function SplitPaneShell(props: SplitPaneShellProps): ReactElement {
  const { mainJobs, skippedJobs, selectedIndex, setSelectedIndex, selected, rescueJob, moveToSkipped } =
    useSplitPaneState(props.initialMain, props.initialSkipped);
  const [rubricOpen, setRubricOpen] = useState(false);
  const [skippedOpen, setSkippedOpen] = useState(false);
  const [pasteOpen, setPasteOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const handleCommand = useQueueCommandHandler({
    selected, mainCount: mainJobs.length, props, setSelectedIndex, setRubricOpen, setSkippedOpen, moveToSkipped,
  });
  const { onKeyDown } = useQueueShortcuts({ disableShortcuts: props.disableShortcuts ?? false, onCommand: handleCommand });

  return (
    <section aria-label="Aim queue" tabIndex={0} onKeyDown={onKeyDown} className="grid gap-4 lg:grid-cols-[minmax(12rem,18rem)_1fr]">
      <QueueSidebarColumn
        mainJobs={mainJobs}
        selectedIndex={selectedIndex}
        skippedCount={skippedJobs.length}
        shortcutHint="J/K move · A approve · S skip · B block · W skipped · Space rubric"
        onSelectIndex={setSelectedIndex}
        onOpenSkipped={() => setSkippedOpen(true)}
        onOpenPaste={() => setPasteOpen(true)}
      />
      <JobDetailPane job={selected} rubricOpen={rubricOpen} />
      <SkippedJobsDrawer open={skippedOpen} jobs={skippedJobs.filter((j) => !isMainQueueGrade(j.grade))} onClose={() => setSkippedOpen(false)} onRescue={(id) => { rescueJob(id); setSkippedOpen(false); }} />
      <PasteUrlModal open={pasteOpen} onClose={() => setPasteOpen(false)} onImport={() => {}} />
      <CommandKMenu open={paletteOpen} onClose={() => setPaletteOpen(false)} onPasteUrl={() => setPasteOpen(true)} />
    </section>
  );
}

function useSplitPaneState(initialMain: readonly QueueJob[], initialSkipped: readonly SkippedQueueJob[]) {
  const [mainJobs, setMainJobs] = useState<QueueJob[]>(() => [...initialMain]);
  const [skippedJobs, setSkippedJobs] = useState<SkippedQueueJob[]>(() => [...initialSkipped]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const selected = mainJobs[selectedIndex] ?? null;
  const rescueJob = useCallback((jobId: string) => {
    setSkippedJobs((list) => {
      const hit = list.find((item) => item.id === jobId);
      if (!hit) return list;
      setMainJobs((main) => [...main, { ...hit, grade: 'B' }]);
      return list.filter((item) => item.id !== jobId);
    });
  }, []);
  const moveToSkipped = useCallback((job: QueueJob, reason: string, removeOnly = false) => {
    setMainJobs((list) => {
      const next = list.filter((item) => item.id !== job.id);
      if (!removeOnly) setSkippedJobs((drawer) => [...drawer, { ...job, skipReason: reason }]);
      setSelectedIndex((idx) => Math.min(idx, Math.max(0, next.length - 1)));
      return next;
    });
  }, []);
  return { mainJobs, skippedJobs, selectedIndex, setSelectedIndex, selected, rescueJob, moveToSkipped };
}

function useQueueCommandHandler(arg: {
  selected: QueueJob | null;
  mainCount: number;
  props: SplitPaneShellProps;
  setSelectedIndex: React.Dispatch<React.SetStateAction<number>>;
  setRubricOpen: React.Dispatch<React.SetStateAction<boolean>>;
  setSkippedOpen: React.Dispatch<React.SetStateAction<boolean>>;
  moveToSkipped: (job: QueueJob, reason: string, removeOnly?: boolean) => void;
}): (command: QueueCommand) => void {
  const { selected, mainCount, props, setSelectedIndex, setRubricOpen, setSkippedOpen, moveToSkipped } = arg;
  return useCallback(
    (command: QueueCommand) => {
      if (!selected && command !== 'skipped') return;
      if (command === 'next') return setSelectedIndex((idx) => Math.min(mainCount - 1, idx + 1));
      if (command === 'prev') return setSelectedIndex((idx) => Math.max(0, idx - 1));
      if (command === 'rubric') return setRubricOpen((open) => !open);
      if (command === 'skipped') return setSkippedOpen(true);
      if (!selected) return;
      props.onQueueAction?.(selected.id, command);
      if (command === 'approve') moveToSkipped(selected, '', true);
      else if (command === 'skip') moveToSkipped(selected, 'Skipped during triage.');
      else if (command === 'block') moveToSkipped(selected, 'Company blocked for this cycle.');
    },
    [mainCount, moveToSkipped, props, selected, setRubricOpen, setSelectedIndex, setSkippedOpen],
  );
}

function QueueSidebarColumn(props: {
  mainJobs: readonly QueueJob[];
  selectedIndex: number;
  skippedCount: number;
  shortcutHint: string;
  onSelectIndex: (idx: number) => void;
  onOpenSkipped: () => void;
  onOpenPaste: () => void;
}): ReactElement {
  return (
    <div>
      <h1 className="font-serif text-lg font-medium text-ink">Aim queue</h1>
      <p className="mt-1 text-xs text-ink-secondary">{props.shortcutHint}</p>
      <ul className="mt-3 space-y-2" aria-label="Main queue grades A and B">
        {props.mainJobs.map((job, index) => (
          <li key={job.id}>
            <JobListCard job={job} selected={index === props.selectedIndex} onSelect={(id) => { const n = props.mainJobs.findIndex((i) => i.id === id); if (n >= 0) props.onSelectIndex(n); }} />
          </li>
        ))}
      </ul>
      {props.mainJobs.length === 0 ? <p className="mt-2 text-sm text-ink-secondary">No grade A or B roles in queue.</p> : null}
      <button type="button" className="mt-3 text-sm text-cobalt underline" onClick={props.onOpenSkipped}>
        Why we skipped {props.skippedCount} roles
      </button>
      <button type="button" aria-label="Paste URL" className="ms-3 mt-3 text-sm text-ink-secondary underline" onClick={props.onOpenPaste}>
        Paste URL
      </button>
    </div>
  );
}