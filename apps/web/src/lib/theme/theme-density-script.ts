'use client';

import { useDensity, type DensityMode } from '@ja/ui';
import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useLayoutEffect, useState } from 'react';

export type { DensityMode };
export type ThemeMode = 'dark' | 'light';
export const THEME_STORAGE_KEY = 'ja_theme';
export const DENSITY_STORAGE_KEY = 'ja_density';

const COOKIE_ATTRS = 'path=/; max-age=31536000; SameSite=Lax';
const isTheme = (v: string | null): v is ThemeMode => v === 'dark' || v === 'light';
const isDensity = (v: string | null): v is DensityMode => v === 'calm' || v === 'command';

interface SyncSpec<T extends string> {
  storageKey: string;
  datasetKey: 'theme' | 'density';
  eventName: string;
  fallback: T;
  isValid: (value: string | null) => value is T;
}

const THEME_SPEC: SyncSpec<ThemeMode> = { storageKey: THEME_STORAGE_KEY, datasetKey: 'theme', eventName: 'ja:theme-change', fallback: 'light', isValid: isTheme };
const DENSITY_SPEC: SyncSpec<DensityMode> = { storageKey: DENSITY_STORAGE_KEY, datasetKey: 'density', eventName: 'ja:density-change', fallback: 'calm', isValid: isDensity };
const useIsoLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

function setDataset<T extends string>(spec: SyncSpec<T>, value: T): void {
  if (typeof document === 'undefined') return;
  if (spec.datasetKey === 'theme') {
    document.documentElement.dataset.themeSwitching = '1';
    document.documentElement.dataset[spec.datasetKey] = value;
    requestAnimationFrame(() => { delete document.documentElement.dataset.themeSwitching; });
    return;
  }
  document.documentElement.dataset[spec.datasetKey] = value;
}

function readCookie(name: string): string | null {
  if (typeof document === 'undefined' || !document.cookie) return null;
  const prefix = `${name}=`;
  const hit = document.cookie.split(';').map((p) => p.trim()).find((p) => p.startsWith(prefix));
  return hit ? hit.slice(prefix.length) : null;
}

function readStored<T extends string>(spec: SyncSpec<T>): T {
  try {
    const ls = typeof window !== 'undefined' ? window.localStorage.getItem(spec.storageKey) : null;
    if (spec.isValid(ls)) return ls;
  } catch { /* Restricted storage fallback to cookie. */ }
  const ck = readCookie(spec.storageKey);
  if (!spec.isValid(ck)) return spec.fallback;
  try { window.localStorage.setItem(spec.storageKey, ck); } catch { /* Ignore */ }
  return ck;
}

function writePref<T extends string>(spec: SyncSpec<T>, next: T): void {
  setDataset(spec, next);
  try { window.localStorage.setItem(spec.storageKey, next); } catch { /* Ignore */ }
  if (typeof document !== 'undefined') document.cookie = `${spec.storageKey}=${next}; ${COOKIE_ATTRS}`;
}

export const applyThemeToDom = (next: ThemeMode): void => writePref(THEME_SPEC, next);
export const applyDensityToDom = (next: DensityMode): void => writePref(DENSITY_SPEC, next);

function useSyncedPref<T extends string>(spec: SyncSpec<T>): [T, (next: T) => void] {
  const [value, setValueState] = useState<T>(spec.fallback);
  useIsoLayoutEffect(() => {
    const initial = readStored(spec);
    setDataset(spec, initial);
    setValueState(initial);
    const onCustom = (e: Event): void => {
      const d = (e as CustomEvent<unknown>).detail;
      if (typeof d === 'string' && spec.isValid(d)) { setDataset(spec, d); setValueState(d); }
    };
    const onStorage = (e: StorageEvent): void => {
      if (e.key !== spec.storageKey && e.key !== null) return;
      const next = spec.isValid(e.newValue) ? e.newValue : spec.fallback;
      setDataset(spec, next);
      setValueState(next);
    };
    window.addEventListener(spec.eventName, onCustom);
    window.addEventListener('storage', onStorage);
    return () => { window.removeEventListener(spec.eventName, onCustom); window.removeEventListener('storage', onStorage); };
  }, [spec]);
  const setValue = useCallback((next: T): void => {
    writePref(spec, next);
    setValueState(next);
    if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent<T>(spec.eventName, { detail: next }));
  }, [spec]);
  return [value, setValue];
}

export function useSyncedTheme(): { theme: ThemeMode; setTheme: (next: ThemeMode) => void; toggleTheme: () => void } {
  const [theme, setTheme] = useSyncedPref(THEME_SPEC);
  return { theme, setTheme, toggleTheme: useCallback(() => setTheme(theme === 'dark' ? 'light' : 'dark'), [setTheme, theme]) };
}

export function useSyncedDensity(): { density: DensityMode; setDensity: (next: DensityMode) => void; toggleDensity: () => void } {
  const [density, setDensity] = useSyncedPref(DENSITY_SPEC);
  return { density, setDensity, toggleDensity: useCallback(() => setDensity(density === 'calm' ? 'command' : 'calm'), [density, setDensity]) };
}

export function ThemeDensitySync(): null {
  const pathname = usePathname();
  const { setDensity } = useDensity();
  useSyncedTheme();
  useSyncedDensity();
  useIsoLayoutEffect(() => {
    setDataset(THEME_SPEC, readStored(THEME_SPEC));
    setDataset(DENSITY_SPEC, readStored(DENSITY_SPEC));
  }, [pathname]);
  useEffect(() => {
    const sync = (e: Event): void => {
      const d = (e as CustomEvent<unknown>).detail;
      if (typeof d === 'string' && isDensity(d)) setDensity(d);
    };
    window.addEventListener(DENSITY_SPEC.eventName, sync);
    return () => window.removeEventListener(DENSITY_SPEC.eventName, sync);
  }, [setDensity]);
  return null;
}
