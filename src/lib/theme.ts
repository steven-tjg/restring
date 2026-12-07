import type { Theme } from './types';

const STORAGE_KEY = 'restring:theme';
const LIGHT_BG = '#f6f7fa';
const DARK_BG = '#0d111a';

export function getStoredTheme(): Theme {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === 'light' || raw === 'dark' || raw === 'system') return raw;
  } catch {
    // Storage unavailable (private mode, etc.).
  }
  return 'system';
}

function resolveDark(theme: Theme): boolean {
  if (theme === 'dark') return true;
  if (theme === 'light') return false;
  return typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches;
}

function updateMetaThemeColor(theme: Theme): void {
  if (typeof document === 'undefined') return;
  const metas = document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]');
  if (theme === 'system') {
    metas.forEach((m) => {
      if (m.media.includes('dark')) m.content = DARK_BG;
      else m.content = LIGHT_BG;
    });
  } else {
    const color = resolveDark(theme) ? DARK_BG : LIGHT_BG;
    metas.forEach((m) => {
      m.content = color;
    });
  }
}

export function applyTheme(theme: Theme): void {
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // Ignore storage quota / disabled storage.
  }
  if (typeof document !== 'undefined') {
    if (theme === 'system') delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = theme;
  }
  updateMetaThemeColor(theme);
}

let listening = false;
export function initTheme(): void {
  applyTheme(getStoredTheme());
  if (listening || typeof window === 'undefined') return;
  listening = true;
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    if (getStoredTheme() === 'system') updateMetaThemeColor('system');
  });
}
