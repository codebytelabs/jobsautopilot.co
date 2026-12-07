'use client';

import { type FormEvent, useState, type ReactElement } from 'react';

export default function KillSwitchPage(): ReactElement {
  const [releaseVersion, setReleaseVersion] = useState('remote-config-v1');
  const [disabledAdapter, setDisabledAdapter] = useState('');
  const [globalKillSwitch, setGlobalKillSwitch] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  return (
    <KillSwitchForm
      releaseVersion={releaseVersion}
      disabledAdapter={disabledAdapter}
      globalKillSwitch={globalKillSwitch}
      message={message}
      onReleaseChange={setReleaseVersion}
      onAdapterChange={setDisabledAdapter}
      onGlobalChange={setGlobalKillSwitch}
      onSubmit={(e) =>
        void submitKillSwitch(e, releaseVersion, disabledAdapter, globalKillSwitch, setMessage)
      }
    />
  );
}

async function submitKillSwitch(
  event: FormEvent<HTMLFormElement>,
  releaseVersion: string,
  disabledAdapter: string,
  globalKillSwitch: boolean,
  setMessage: (msg: string | null) => void,
): Promise<void> {
  event.preventDefault();
  setMessage(null);
  const response = await fetch('/api/v1/admin/kill-switch', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    credentials: 'same-origin',
    body: JSON.stringify({
      release_version: releaseVersion,
      ...(disabledAdapter.trim() ? { disabled_adapter: disabledAdapter.trim() } : {}),
      global_kill_switch: globalKillSwitch,
    }),
  });
  const body = (await response.json()) as {
    chrome_update_required?: boolean;
    error?: { message: string };
  };
  if (!response.ok) {
    setMessage(body.error?.message ?? 'Kill switch update rejected.');
    return;
  }
  setMessage(
    body.chrome_update_required
      ? 'Remote config published.'
      : 'Remote config published without a Chrome Web Store release.',
  );
}

interface KillSwitchFormProps {
  releaseVersion: string;
  disabledAdapter: string;
  globalKillSwitch: boolean;
  message: string | null;
  onReleaseChange: (val: string) => void;
  onAdapterChange: (val: string) => void;
  onGlobalChange: (val: boolean) => void;
  onSubmit: (e: FormEvent<HTMLFormElement>) => void;
}

function KillSwitchFields(props: KillSwitchFormProps): ReactElement {
  return (
    <form className="space-y-4 rounded-md border border-border bg-surface p-4" onSubmit={props.onSubmit}>
      <label className="block text-sm text-ink-secondary">
        Release version label
        <input
          type="text"
          required
          value={props.releaseVersion}
          onChange={(e) => props.onReleaseChange(e.target.value)}
          className="mt-1 w-full rounded-md border border-border bg-canvas px-3 py-2 text-sm text-ink"
        />
      </label>
      <label className="block text-sm text-ink-secondary">
        Disabled adapter name
        <input
          type="text"
          required={!props.globalKillSwitch}
          value={props.disabledAdapter}
          onChange={(e) => props.onAdapterChange(e.target.value)}
          className="mt-1 w-full rounded-md border border-border bg-canvas px-3 py-2 text-sm text-ink"
        />
      </label>
      <label className="flex items-center gap-2 text-sm text-ink-secondary">
        <input
          type="checkbox"
          checked={props.globalKillSwitch}
          onChange={(e) => props.onGlobalChange(e.target.checked)}
          className="rounded border-border"
        />
        Enable global kill switch across all extension adapters
      </label>
      <button type="submit" className="rounded-md bg-cobalt-btn px-4 py-2 text-sm font-medium text-ink-on-cobalt transition-colors hover:bg-cobalt-hover">
        Publish kill switch
      </button>
    </form>
  );
}

function KillSwitchForm(props: KillSwitchFormProps): ReactElement {
  return (
    <main className="max-w-xl space-y-4">
      <h1 className="text-lg font-medium text-ink">Signed kill switches</h1>
      <p className="text-sm text-ink-secondary">
        Publish a versioned remote config release using your verified platform admin session.
      </p>
      <KillSwitchFields {...props} />
      {props.message ? <p className="text-sm text-ink-secondary">{props.message}</p> : null}
    </main>
  );
}