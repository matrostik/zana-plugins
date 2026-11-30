export const SIDEBAR_WIDTH_STORAGE_KEY = 'd360-toolkit:layout:sidebar-width';
export const EDITOR_HEIGHT_STORAGE_KEY = 'd360-toolkit:layout:editor-height-pct';
export const SHOW_SYSTEM_OBJECTS_STORAGE_KEY = 'd360-toolkit:show-system-objects';
export const DEFAULT_SIDEBAR_WIDTH = 280;
export const MIN_SIDEBAR_WIDTH = 200;
export const MAX_SIDEBAR_WIDTH = 600;
export const DEFAULT_EDITOR_HEIGHT_PCT = 42;
export const MIN_EDITOR_HEIGHT_PCT = 15;
export const MAX_EDITOR_HEIGHT_PCT = 85;
export const MIN_SPLIT_PANE_PX = 120;

export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to execCommand fallback for restricted webviews.
    }
  }
  if (typeof document === 'undefined' || typeof document.execCommand !== 'function') {
    return false;
  }
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  textarea.style.pointerEvents = 'none';
  document.body.appendChild(textarea);
  textarea.select();
  try {
    return document.execCommand('copy');
  } catch {
    return false;
  } finally {
    document.body.removeChild(textarea);
  }
}

export function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function readStoredNumber(key: string, fallback: number, min: number, max: number): number {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage?.getItem(key);
    if (!raw) return fallback;
    const parsed = Number(raw);
    if (!Number.isFinite(parsed)) return fallback;
    return clampNumber(parsed, min, max);
  } catch {
    return fallback;
  }
}

export function writeStoredNumber(key: string, value: number): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage?.setItem(key, String(Math.round(value * 10) / 10));
  } catch {
    // Ignore storage quota or private-mode restrictions.
  }
}

export function readStoredBoolean(key: string, fallback: boolean): boolean {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage?.getItem(key);
    if (raw === 'true') return true;
    if (raw === 'false') return false;
    return fallback;
  } catch {
    return fallback;
  }
}

export function writeStoredBoolean(key: string, value: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage?.setItem(key, value ? 'true' : 'false');
  } catch {
    // Ignore storage quota or private-mode restrictions.
  }
}

export function isUnauthorizedSessionError(message: string | null | undefined): boolean {
  if (!message) return false;
  return /unauthorized\s*\(401\)|INVALID_SESSION_ID|RefreshTokenAuthError|Session expired or invalid/i.test(message);
}
