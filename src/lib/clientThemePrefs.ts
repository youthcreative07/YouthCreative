import type { AutoScrollSpeed, MusicPresetId } from '../types';

export type KintsugiFontId =
  | 'editorial-serif'
  | 'classic-playfair'
  | 'imperial-cinzel'
  | 'poetic-lora';

export interface ClientThemePrefs {
  accentColor?: string;
  fontId?: KintsugiFontId;
  musicPreset?: MusicPresetId;
  enableAutoScroll?: boolean;
  autoScrollSpeed?: AutoScrollSpeed;
  showShareButton?: boolean;
  shareMessageTemplate?: string;
}

const STORAGE_PREFIX = 'yc_client_theme_prefs_';

function getStorageKey(slug: string): string {
  return `${STORAGE_PREFIX}${slug.trim().toLowerCase()}`;
}

export function loadClientThemePrefs(slug?: string): ClientThemePrefs {
  if (typeof window === 'undefined' || !slug?.trim()) return {};
  try {
    const raw = window.localStorage.getItem(getStorageKey(slug));
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') return {};
    return parsed as ClientThemePrefs;
  } catch {
    return {};
  }
}

export function saveClientThemePrefs(slug: string, prefs: ClientThemePrefs): void {
  if (typeof window === 'undefined' || !slug?.trim()) return;
  try {
    const existing = loadClientThemePrefs(slug);
    const merged: ClientThemePrefs = { ...existing, ...prefs };
    window.localStorage.setItem(getStorageKey(slug), JSON.stringify(merged));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

export function clearClientThemePrefs(slug: string): void {
  if (typeof window === 'undefined' || !slug?.trim()) return;
  try {
    window.localStorage.removeItem(getStorageKey(slug));
  } catch {
    // Ignore storage errors
  }
}
