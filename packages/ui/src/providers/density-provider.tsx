'use client';

import {
  createContext,
  type ReactElement,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

export type DensityMode = 'calm' | 'command';

export interface DensityContextValue {
  density: DensityMode;
  setDensity: (mode: DensityMode) => void;
  toggleDensity: () => void;
  singleKeyShortcutsEnabled: boolean;
  setSingleKeyShortcutsEnabled: (enabled: boolean) => void;
  toggleSingleKeyShortcuts: () => void;
}

export interface DensityProviderProps {
  children: ReactNode;
  initialDensity?: DensityMode | undefined;
  initialSingleKeyShortcutsEnabled?: boolean | undefined;
  enableKeyboardToggle?: boolean | undefined;
  storageKeyPrefix?: string | undefined;
  onDensityChange?: ((mode: DensityMode) => void) | undefined;
  onSingleKeyShortcutsChange?: ((enabled: boolean) => void) | undefined;
}

const DensityContext = createContext<DensityContextValue | null>(null);

function isDensityMode(value: string | null): value is DensityMode {
  return value === 'calm' || value === 'command';
}

function readStoredDensity(prefix: string): DensityMode | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(`${prefix}_density`);
    return isDensityMode(raw) ? raw : null;
  } catch {
    return null;
  }
}

function readStoredShortcuts(prefix: string): boolean | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(`${prefix}_single_key_shortcuts`);
    if (raw === 'true') return true;
    if (raw === 'false') return false;
    return null;
  } catch {
    return null;
  }
}

function syncDensityDom(prefix: string, mode: DensityMode): void {
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.density = mode;
    document.cookie = `${prefix}_density=${mode}; path=/; max-age=31536000; SameSite=Lax`;
  }
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(`${prefix}_density`, mode);
    } catch {
      // Ignore storage quota or sandbox errors.
    }
  }
}

function syncShortcutsStorage(prefix: string, enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(`${prefix}_single_key_shortcuts`, String(enabled));
  } catch {
    // Ignore storage quota or sandbox errors.
  }
}

export function isEditableTarget(target: EventTarget | null): boolean {
  if (!target || typeof HTMLElement === 'undefined' || !(target instanceof HTMLElement)) {
    return false;
  }
  const tagName = target.tagName.toLowerCase();
  if (tagName === 'input' || tagName === 'textarea' || tagName === 'select') {
    return true;
  }
  if (target.isContentEditable) return true;
  const editableAttr = target.getAttribute('contenteditable');
  return editableAttr === '' || editableAttr === 'true' || editableAttr === 'plaintext-only';
}

export function shouldIgnoreSingleKeyShortcut(
  event: KeyboardEvent,
  singleKeyShortcutsEnabled: boolean,
): boolean {
  if (!singleKeyShortcutsEnabled) return true;
  if (event.metaKey || event.ctrlKey || event.altKey) return true;
  return isEditableTarget(event.target);
}

function useDensityStorageSync(
  prefix: string,
  density: DensityMode,
  initialDensity: DensityMode | undefined,
  initialShortcuts: boolean | undefined,
  setDensityState: (mode: DensityMode) => void,
  setShortcutsState: (enabled: boolean) => void,
): void {
  useEffect(() => {
    if (initialDensity === undefined) {
      const storedDensity = readStoredDensity(prefix);
      if (storedDensity) setDensityState(storedDensity);
    }
    if (initialShortcuts === undefined) {
      const storedShortcuts = readStoredShortcuts(prefix);
      if (storedShortcuts !== null) setShortcutsState(storedShortcuts);
    }
  }, [initialDensity, initialShortcuts, prefix, setDensityState, setShortcutsState]);

  useEffect(() => {
    syncDensityDom(prefix, density);
  }, [density, prefix]);
}

function useDensityHotkey(enabled: boolean, onToggle: () => void): void {
  useEffect(() => {
    if (!enabled || typeof window === 'undefined') return undefined;
    const handleKeyDown = (event: KeyboardEvent): void => {
      if ((event.metaKey || event.ctrlKey) && !event.altKey && event.key === '.') {
        event.preventDefault();
        onToggle();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [enabled, onToggle]);
}

function useDensityCallbacks(
  storageKeyPrefix: string,
  density: DensityMode,
  shortcutsEnabled: boolean,
  setDensityState: (mode: DensityMode) => void,
  setShortcutsState: (enabled: boolean) => void,
  onDensityChange: ((mode: DensityMode) => void) | undefined,
  onSingleKeyShortcutsChange: ((enabled: boolean) => void) | undefined,
): Omit<DensityContextValue, 'density' | 'singleKeyShortcutsEnabled'> {
  const setDensity = useCallback(
    (mode: DensityMode) => {
      setDensityState(mode);
      syncDensityDom(storageKeyPrefix, mode);
      onDensityChange?.(mode);
    },
    [onDensityChange, setDensityState, storageKeyPrefix],
  );
  const toggleDensity = useCallback(() => {
    setDensity(density === 'calm' ? 'command' : 'calm');
  }, [density, setDensity]);
  const setSingleKeyShortcutsEnabled = useCallback(
    (enabled: boolean) => {
      setShortcutsState(enabled);
      syncShortcutsStorage(storageKeyPrefix, enabled);
      onSingleKeyShortcutsChange?.(enabled);
    },
    [onSingleKeyShortcutsChange, setShortcutsState, storageKeyPrefix],
  );
  const toggleSingleKeyShortcuts = useCallback(() => {
    setSingleKeyShortcutsEnabled(!shortcutsEnabled);
  }, [setSingleKeyShortcutsEnabled, shortcutsEnabled]);
  return useMemo(
    () => ({ setDensity, toggleDensity, setSingleKeyShortcutsEnabled, toggleSingleKeyShortcuts }),
    [setDensity, toggleDensity, setSingleKeyShortcutsEnabled, toggleSingleKeyShortcuts],
  );
}

export function DensityProvider({
  children,
  initialDensity,
  initialSingleKeyShortcutsEnabled,
  enableKeyboardToggle = true,
  storageKeyPrefix = 'ja',
  onDensityChange,
  onSingleKeyShortcutsChange,
}: DensityProviderProps): ReactElement {
  const [density, setDensityState] = useState<DensityMode>(initialDensity ?? 'calm');
  const [shortcutsEnabled, setShortcutsState] = useState<boolean>(
    initialSingleKeyShortcutsEnabled ?? true,
  );
  useDensityStorageSync(
    storageKeyPrefix,
    density,
    initialDensity,
    initialSingleKeyShortcutsEnabled,
    setDensityState,
    setShortcutsState,
  );
  const callbacks = useDensityCallbacks(
    storageKeyPrefix,
    density,
    shortcutsEnabled,
    setDensityState,
    setShortcutsState,
    onDensityChange,
    onSingleKeyShortcutsChange,
  );
  useDensityHotkey(enableKeyboardToggle, callbacks.toggleDensity);
  const value = useMemo<DensityContextValue>(
    () => ({ density, singleKeyShortcutsEnabled: shortcutsEnabled, ...callbacks }),
    [density, shortcutsEnabled, callbacks],
  );
  return <DensityContext.Provider value={value}>{children}</DensityContext.Provider>;
}

export function useDensity(): DensityContextValue {
  const ctx = useContext(DensityContext);
  if (!ctx) {
    throw new Error('useDensity must be used inside a DensityProvider');
  }
  return ctx;
}
