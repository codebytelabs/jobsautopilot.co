'use client';

import { type FormEvent, useState, type ReactElement } from 'react';

import { requirePlatformAdmin } from '../../api/v1/orgs/metrics';

export default function KillSwitchPage(): ReactElement {
  const [releaseVersion, setReleaseVersion] = useState('remote-config-v1');
  const [disabledAdapter, setDisabledAdapter] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const devRole = typeof process !== 'undefined' ? process.env.NEXT_PUBLIC_JA_DEV_PLATFORM_ROLE : undefined;
  const allowed = requirePlatformAdmin(devRole);

  if (!allowed) {
    return (
      <main>
        <p className="text-sm text-ink-secondary">Platform admin role required to edit kill switches.</p>
      </main>
    );
  }

  return (
    <KillSwitchForm
      releaseVersion={releaseVersion}
      disabledAdapter={disabledAdapter}
      message={message}
      onReleaseChange={setReleaseVersion}
      onAdapterChange={setDisabledAdapter}
      onSubmit={(e) => void submitKillSwitch(e, releaseVersion, disabledAdapter, devRole, setMessage)}
    />
  );
}

async function submitKillSwitch(
  event: FormEvent<HTMLFormElement>,
  releaseVersion: string,
  disabledAdapter: string,
  devRole: string | undefined,
  setMessage: (msg: string | null) => void,
): Promise<void> {
  event.preventDefault();
  setMessage(null);
  const response = await fetch('/api/v1/admin/kill-switch', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-ja-platform-role': devRole ?? '' },
    body: JSON.stringify({ release_version: releaseVersion, disabled_adapter: disabledAdapter }),
  });
  const body = (await response.json()) as { chrome_update_required?: boolean; error?: { message: string } };
  if (!response.ok) {
    setMessage(body.error?.message ?? 'Kill switch update rejected.');
    return;
  }
  setMessage(body.chrome_update_required ? 'Remote config published.' : 'Remote config published without a Chrome Web Store release.');
}

function KillSwitchForm(props: {
  releaseVersion: string;
  disabledAdapter: string;
  message: string | null;
  onReleaseChange: (val: string) => void;
  onAdapterChange: (val: string) => void;
  onSubmit: (e: FormEvent<HTMLFormElement>) => void;
}): ReactElement {
  return (
    <main className="max-w-xl space-y-4">
      <h1 className="text-lg font-medium text-ink">Signed kill switches</h1>
      <p className="text-sm text-ink-secondary">
        Publish a versioned remote config release that disables a named adapter within about sixty seconds. This does not ship a Chrome extension update.
      </p>
      <form className="space-y-4 rounded-md border border-border bg-surface p-4" onSubmit={props.onSubmit}>
        <label className="block text-sm text-ink-secondary">
          Release version label
          <input type="text" required value={props.releaseVersion} onChange={(e) => props.onReleaseChange(e.target.value)} className="mt-1 w-full rounded-md border border-border bg-canvas px-3 py-2 text-sm text-ink" />
        </label>
        <label className="block text-sm text-ink-secondary">
          Disabled adapter name
          <input type="text" required value={props.disabledAdapter} onChange={(e) => props.onAdapterChange(e.target.value)} className="mt-1 w-full rounded-md border border-border bg-canvas px-3 py-2 text-sm text-ink" />
        </label>
        <button type="submit" className="rounded-md bg-cobalt px-4 py-2 text-sm font-medium text-surface hover:opacity-90">Publish kill switch</button>
      </form>
      {props.message ? <p className="text-sm text-ink-secondary">{props.message}</p> : null}
    </main>
  );
}