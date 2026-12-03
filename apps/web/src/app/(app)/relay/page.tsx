'use client';

import { useMemo, useState, type ReactElement } from 'react';
import { DesktopRelayQr } from '../../../components/apply-relay/desktop-relay-qr';
import { EmailApplyComposer } from '../../../components/apply-relay/email-apply-composer';
import {
  MobileTriageDeck,
  type RelayTriageJob,
} from '../../../components/apply-relay/mobile-triage-deck';
import { RelaySessionBanner } from '../../../components/apply-relay/relay-session-banner';
import { GuidedCopyKit } from '../../../components/copy-kit/guided-copy-kit';

const DEMO_JOBS: readonly RelayTriageJob[] = [
  {
    id: '550e8400-e29b-41d4-a716-446655440001',
    title: 'Platform engineer',
    company: 'HarbourGrid',
    countryPack: 'sg_apac',
    applyTier: 0,
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440002',
    title: 'Backend engineer',
    company: 'Ledgerline',
    countryPack: 'us',
    applyTier: 3,
    recruiterEmail: 'talent@ledgerline.example',
  },
];

const COPY_FIELDS = [
  { label: 'Full name', value: 'A. Candidate' },
  { label: 'Notice period', value: '30 days' },
  { label: 'Expected salary', value: 'SGD 9,500' },
] as const;

export default function RelayPage(): ReactElement {
  const [approved, setApproved] = useState<string[]>([]);
  const [sessionPath, setSessionPath] = useState<string | null>(null);
  const [expiresAt, setExpiresAt] = useState<Date | null>(null);
  const focusJob = useMemo(() => selectFocusJob(DEMO_JOBS, approved), [approved]);
  return (
    <div className="mx-auto max-w-lg space-y-4 font-serif text-ink">
      <header className="border-b border-border pb-3">
        <h1 className="text-2xl font-medium">Apply relay</h1>
        <p className="mt-1 text-sm text-ink-secondary">
          Triage on mobile, finish apply on desktop. Submit stays with you.
        </p>
      </header>
      {sessionPath ? <RelaySessionBanner status="active" /> : null}
      <MobileTriageDeck
        jobs={DEMO_JOBS}
        onApprove={(id) => register(id, 'approve', approved, setApproved, setSessionPath, setExpiresAt)}
        onSkip={(id) => register(id, 'skip', approved, setApproved, setSessionPath, setExpiresAt)}
      />
      {focusJob?.applyTier === 0 ? <RelayCopyKit countryPack={focusJob.countryPack} /> : null}
      {focusJob?.applyTier === 3 && focusJob.recruiterEmail ? (
        <RelayEmailApply focusJob={focusJob} />
      ) : null}
      {sessionPath && expiresAt ? (
        <DesktopRelayQr relayPath={sessionPath} expiresAt={expiresAt} />
      ) : null}
      {approved.length > 0 ? (
        <p className="text-sm text-ink-secondary">Approved for desktop: {approved.length}</p>
      ) : null}
    </div>
  );
}

function RelayCopyKit({ countryPack }: { countryPack: string }): ReactElement {
  return (
    <GuidedCopyKit
      countryPack={countryPack}
      applyUrl="https://www.mycareersfuture.gov.sg/job/platform-engineer"
      pdfLabel="Download tailored PDF"
      fields={COPY_FIELDS}
    />
  );
}

function RelayEmailApply({ focusJob }: { focusJob: RelayTriageJob }): ReactElement {
  return (
    <EmailApplyComposer
      pdfLink="https://track.jobsautopilot.co/tailored.pdf"
      draft={{
        to: focusJob.recruiterEmail ?? '',
        subject: `Application — ${focusJob.title}`,
        body: 'Hello,\n\nPlease find my tailored CV linked below.\n\nThank you,\nA. Candidate',
        replyTo: 'relay@jobsautopilot.co',
        bccTrack: 'uid_token@track.jobsautopilot.co',
      }}
    />
  );
}

function selectFocusJob(jobs: readonly RelayTriageJob[], approved: string[]): RelayTriageJob | null {
  const pending = jobs.find((job) => !approved.includes(job.id));
  return pending ?? jobs[0] ?? null;
}

function register(
  id: string,
  action: 'approve' | 'skip',
  approved: string[],
  setApproved: (value: string[]) => void,
  setSessionPath: (value: string | null) => void,
  setExpiresAt: (value: Date | null) => void,
): void {
  if (action === 'approve' && !approved.includes(id)) {
    const next = [...approved, id];
    setApproved(next);
    setSessionPath(`/relay/demo-${next.length}`);
    setExpiresAt(new Date(Date.now() + 15 * 60 * 1000));
  }
}