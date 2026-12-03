import { useCallback, useEffect, useState } from 'react';

export type ThemeModePreference = 'auto' | 'light' | 'dark';
export type ResolvedThemeMode = 'light' | 'dark';

export const THEME_MODE_STORAGE_KEY = 'd360-toolkit:theme-mode';

const THEME_ATTR_NAMES = ['data-theme', 'data-color-scheme', 'data-mode', 'data-zcc-theme'] as const;
const LIGHT_CLASS_NAMES = ['light', 'theme-light', 'zcc-light'] as const;
const DARK_CLASS_NAMES = ['dark', 'theme-dark', 'zcc-dark'] as const;
const LIGHT_LUMINANCE_THRESHOLD = 0.5;
const HEX_COLOR_RE = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;
const RGB_COLOR_RE = /^rgba?\(\s*([\d.]+)\s*[,\s]\s*([\d.]+)\s*[,\s]\s*([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/i;

export function parseThemeModePreference(raw: string | null | undefined): ThemeModePreference {
  if (raw === 'light' || raw === 'dark' || raw === 'auto') return raw;
  return 'auto';
}

export function readStoredThemeMode(): ThemeModePreference {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return 'auto';
    return parseThemeModePreference(window.localStorage.getItem(THEME_MODE_STORAGE_KEY));
  } catch {
    return 'auto';
  }
}

export function writeStoredThemeMode(mode: ThemeModePreference): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(THEME_MODE_STORAGE_KEY, mode);
  } catch {
    // Ignore storage write errors in restricted or private contexts.
  }
}

function classifyThemeKeyword(raw: string | null | undefined): ResolvedThemeMode | null {
  if (!raw) return null;
  const val = raw.trim().toLowerCase();
  if (!val || val === 'light dark' || val === 'dark light') return null;
  if (val === 'dark' || val.includes('dark')) return 'dark';
  if (val === 'light' || val.includes('light')) return 'light';
  return null;
}

/**
 * Computes relative perceived luminance in [0, 1] for `#rgb`, `#rrggbb`, `rgb(...)`, or `rgba(...)`.
 * Returns `null` for transparent or unparseable CSS color strings.
 */
export function parseColorLuminance(colorStr: string): number | null {
  const trimmed = colorStr.trim();
  if (!trimmed || trimmed === 'transparent') return null;

  let r: number;
  let g: number;
  let b: number;

  const hexMatch = HEX_COLOR_RE.exec(trimmed);
  if (hexMatch) {
    const hex = hexMatch[1];
    if (hex.length === 3) {
      r = parseInt(hex[0] + hex[0], 16);
      g = parseInt(hex[1] + hex[1], 16);
      b = parseInt(hex[2] + hex[2], 16);
    } else {
      r = parseInt(hex.slice(0, 2), 16);
      g = parseInt(hex.slice(2, 4), 16);
      b = parseInt(hex.slice(4, 6), 16);
    }
  } else {
    const rgbMatch = RGB_COLOR_RE.exec(trimmed);
    if (!rgbMatch) return null;
    if (rgbMatch[4] !== undefined) {
      const alphaRaw = rgbMatch[4];
      const alpha = alphaRaw.endsWith('%') ? parseFloat(alphaRaw) / 100 : parseFloat(alphaRaw);
      if (Number.isFinite(alpha) && alpha <= 0.05) return null;
    }
    r = Number(rgbMatch[1]);
    g = Number(rgbMatch[2]);
    b = Number(rgbMatch[3]);
  }

  if (![r, g, b].every(Number.isFinite)) return null;
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

function detectModeFromElementAttributes(el: Element | null): ResolvedThemeMode | null {
  if (!el) return null;
  for (const attr of THEME_ATTR_NAMES) {
    const detected = classifyThemeKeyword(el.getAttribute(attr));
    if (detected) return detected;
  }
  for (const cls of DARK_CLASS_NAMES) {
    if (el.classList.contains(cls)) return 'dark';
  }
  for (const cls of LIGHT_CLASS_NAMES) {
    if (el.classList.contains(cls)) return 'light';
  }
  return null;
}

function detectModeFromComputedStyles(doc: Document, win: Window): ResolvedThemeMode | null {
  if (typeof win.getComputedStyle !== 'function') return null;
  const targets = [doc.documentElement, doc.body].filter((el): el is HTMLElement => Boolean(el));
  for (const el of targets) {
    const style = win.getComputedStyle(el);
    const scheme = classifyThemeKeyword(style.colorScheme);
    if (scheme) return scheme;
    const varBg = style.getPropertyValue('--bg-base') || style.getPropertyValue('--background-base');
    const varLum = varBg ? parseColorLuminance(varBg) : null;
    if (varLum !== null) return varLum >= LIGHT_LUMINANCE_THRESHOLD ? 'light' : 'dark';
    const bgLum = parseColorLuminance(style.backgroundColor);
    if (bgLum !== null) return bgLum >= LIGHT_LUMINANCE_THRESHOLD ? 'light' : 'dark';
  }
  return null;
}

/**
 * Infers the Zana host application's current light/dark mode from document theme
 * attributes, classes, computed CSS variables/background luminance, or OS media query.
 */
export function detectHostThemeMode(
  doc: Document | undefined = typeof document !== 'undefined' ? document : undefined,
  win: Window | undefined = typeof window !== 'undefined' ? window : undefined
): ResolvedThemeMode {
  if (doc) {
    const fromRoot = detectModeFromElementAttributes(doc.documentElement);
    if (fromRoot) return fromRoot;
    const fromBody = detectModeFromElementAttributes(doc.body);
    if (fromBody) return fromBody;
    if (win) {
      const fromStyle = detectModeFromComputedStyles(doc, win);
      if (fromStyle) return fromStyle;
    }
  }
  if (win && typeof win.matchMedia === 'function') {
    if (win.matchMedia('(prefers-color-scheme: dark)').matches) return 'dark';
  }
  return 'light';
}

export function resolveThemeMode(
  preference: ThemeModePreference,
  hostMode: ResolvedThemeMode
): ResolvedThemeMode {
  return preference === 'auto' ? hostMode : preference;
}

/**
 * Manages D360 Toolkit's Swiss Observatory Light/Dark mode state.
 * Defaults to `'auto'` (following Zana's host theme live via MutationObserver + matchMedia)
 * and persists explicit `'light'` / `'dark'` / `'auto'` user selections to localStorage.
 */
export function useD360ThemeMode(): {
  preference: ThemeModePreference;
  resolvedMode: ResolvedThemeMode;
  setPreference: (next: ThemeModePreference) => void;
} {
  const [preference, setPreferenceState] = useState<ThemeModePreference>(readStoredThemeMode);
  const [hostMode, setHostMode] = useState<ResolvedThemeMode>(() => detectHostThemeMode());

  const setPreference = useCallback((next: ThemeModePreference) => {
    setPreferenceState(next);
    writeStoredThemeMode(next);
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined' || typeof window === 'undefined') return;
    const syncHost = () => setHostMode(detectHostThemeMode(document, window));
    syncHost();

    let observer: MutationObserver | null = null;
    if (typeof MutationObserver !== 'undefined') {
      observer = new MutationObserver(syncHost);
      const observeOpts: MutationObserverInit = {
        attributes: true,
        attributeFilter: ['class', 'style', ...THEME_ATTR_NAMES]
      };
      if (document.documentElement) observer.observe(document.documentElement, observeOpts);
      if (document.body) observer.observe(document.body, observeOpts);
    }

    const mq =
      typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-color-scheme: dark)') : null;
    if (mq) {
      if (typeof mq.addEventListener === 'function') {
        mq.addEventListener('change', syncHost);
      } else if (typeof mq.addListener === 'function') {
        mq.addListener(syncHost);
      }
    }

    return () => {
      observer?.disconnect();
      if (mq) {
        if (typeof mq.removeEventListener === 'function') {
          mq.removeEventListener('change', syncHost);
        } else if (typeof mq.removeListener === 'function') {
          mq.removeListener(syncHost);
        }
      }
    };
  }, []);

  return {
    preference,
    resolvedMode: resolveThemeMode(preference, hostMode),
    setPreference
  };
}
