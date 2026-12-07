export interface ExtensionRuntimeState {
  globalKillSwitch: boolean;
  disabledAdapters: string[];
  releaseVersion: string;
  updatedAt: string | null;
}

export interface RecordKillSwitchInput {
  releaseVersion: string;
  disabledAdapter?: string | undefined;
  globalKillSwitch?: boolean | undefined;
}

function initialRuntimeState(): ExtensionRuntimeState {
  return {
    globalKillSwitch: false,
    disabledAdapters: [],
    releaseVersion: 'remote-config-v1',
    updatedAt: null,
  };
}

let runtimeState: ExtensionRuntimeState = initialRuntimeState();

export function getExtensionRuntimeState(): ExtensionRuntimeState {
  return {
    ...runtimeState,
    disabledAdapters: [...runtimeState.disabledAdapters],
  };
}

export function recordKillSwitch(input: RecordKillSwitchInput): ExtensionRuntimeState {
  const nextDisabled = new Set(runtimeState.disabledAdapters);
  const adapter = input.disabledAdapter?.trim();
  if (adapter && adapter !== '*') {
    nextDisabled.add(adapter);
  }
  const nextGlobal =
    typeof input.globalKillSwitch === 'boolean'
      ? input.globalKillSwitch
      : adapter === '*'
        ? true
        : runtimeState.globalKillSwitch;

  runtimeState = {
    globalKillSwitch: nextGlobal,
    disabledAdapters: [...nextDisabled],
    releaseVersion: input.releaseVersion.trim(),
    updatedAt: new Date().toISOString(),
  };
  return getExtensionRuntimeState();
}

export function resetExtensionRuntimeStateForTests(): void {
  runtimeState = initialRuntimeState();
}
