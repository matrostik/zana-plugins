import { UI_SQL_PAGE_SIZE, UI_SQL_PAGE_SIZE_OPTIONS } from '../shared/types.ts';

export const SIDEBAR_WIDTH_STORAGE_KEY = 'd360-toolkit:layout:sidebar-width';
export const EDITOR_HEIGHT_STORAGE_KEY = 'd360-toolkit:layout:editor-height-pct';
export const SHOW_SYSTEM_OBJECTS_STORAGE_KEY = 'd360-toolkit:show-system-objects';
export const SQL_PAGE_SIZE_STORAGE_KEY = 'd360-toolkit:sql-page-size';
export const D360_OBJECT_DRAG_MIME = 'application/x-d360-object';
export const D360_TAB_DRAG_MIME = 'application/x-d360-tab';
export const DEFAULT_SIDEBAR_WIDTH = 280;
export const MIN_SIDEBAR_WIDTH = 200;
export const MAX_SIDEBAR_WIDTH = 600;
export const DEFAULT_EDITOR_HEIGHT_PCT = 42;
export const MIN_EDITOR_HEIGHT_PCT = 15;
export const MAX_EDITOR_HEIGHT_PCT = 85;
export const MIN_SPLIT_PANE_PX = 120;

export function normalizeSqlPageSize(value: number): number {
  return (UI_SQL_PAGE_SIZE_OPTIONS as readonly number[]).includes(value) ? value : UI_SQL_PAGE_SIZE;
}

export function readStoredSqlPageSize(): number {
  if (typeof window === 'undefined') return UI_SQL_PAGE_SIZE;
  try {
    const raw = window.localStorage?.getItem(SQL_PAGE_SIZE_STORAGE_KEY);
    if (!raw) return UI_SQL_PAGE_SIZE;
    const parsed = Number(raw);
    return Number.isFinite(parsed) ? normalizeSqlPageSize(parsed) : UI_SQL_PAGE_SIZE;
  } catch {
    return UI_SQL_PAGE_SIZE;
  }
}

export function writeStoredSqlPageSize(value: number): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage?.setItem(SQL_PAGE_SIZE_STORAGE_KEY, String(value));
  } catch {
    // Ignore storage quota or private-mode restrictions.
  }
}

export function applyTabOrder<T extends { id: string }>(
  tabs: readonly T[],
  orderedIds?: readonly string[]
): T[] {
  if (!orderedIds || orderedIds.length === 0 || tabs.length <= 1) {
    return [...tabs];
  }
  const byId = new Map(tabs.map((t) => [t.id, t]));
  const result: T[] = [];
  const seen = new Set<string>();
  for (const id of orderedIds) {
    const match = byId.get(id);
    if (match && !seen.has(id)) {
      seen.add(id);
      result.push(match);
    }
  }
  for (const tab of tabs) {
    if (!seen.has(tab.id)) {
      result.push(tab);
    }
  }
  return result;
}

export function reorderTabIds(
  ids: readonly string[],
  draggedId: string,
  targetId: string,
  placement: 'before' | 'after'
): string[] | null {
  if (!draggedId || !targetId || draggedId === targetId) return null;
  const fromIdx = ids.indexOf(draggedId);
  const targetIdx = ids.indexOf(targetId);
  if (fromIdx === -1 || targetIdx === -1) return null;
  const remaining = ids.filter((id) => id !== draggedId);
  const nextTargetIdx = remaining.indexOf(targetId);
  const insertIdx = placement === 'after' ? nextTargetIdx + 1 : nextTargetIdx;
  remaining.splice(insertIdx, 0, draggedId);
  if (remaining.every((id, idx) => id === ids[idx])) return null;
  return remaining;
}

export function moveTabIdByOffset(ids: readonly string[], tabId: string, offset: -1 | 1): string[] | null {
  const fromIdx = ids.indexOf(tabId);
  if (fromIdx === -1) return null;
  const toIdx = fromIdx + offset;
  if (toIdx < 0 || toIdx >= ids.length) return null;
  const next = [...ids];
  const [moved] = next.splice(fromIdx, 1);
  next.splice(toIdx, 0, moved);
  return next;
}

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
