export type StudioTabId = 'studio' | 'history';

const SWITCH_TAB_EVENT = 'zcc:draft-studio:switch-studio-tab';
const OPEN_SETTINGS_EVENT = 'zcc:draft-studio:open-studio-settings';

let pendingTab: StudioTabId | null = null;
let pendingSettingsOpen = false;

/**
 * Requests that the next mounted or already-mounted Draft Studio instance switch to `tab`.
 * Used by Home and Command Palette shortcuts where host navigation may not accept a subPath.
 */
export function requestPendingStudioTab(tab: StudioTabId): void {
  pendingTab = tab;
  pendingSettingsOpen = false;
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    try {
      window.dispatchEvent(new CustomEvent(SWITCH_TAB_EVENT, { detail: { tab } }));
    } catch {
      // Ignore in environments without CustomEvent
    }
  }
}

/** Consumes any pending tab target queued before Draft Studio mounted. */
export function consumePendingStudioTab(): StudioTabId | null {
  const next = pendingTab;
  pendingTab = null;
  return next;
}

/** Subscribes a mounted Draft Studio instance to cross-surface tab switch requests. */
export function subscribeStudioTabRequests(listener: (tab: StudioTabId) => void): () => void {
  if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') {
    return () => undefined;
  }
  const handler = (event: Event) => {
    const detail = (event as CustomEvent<{ tab?: StudioTabId }>).detail;
    if (detail?.tab === 'studio' || detail?.tab === 'history') {
      pendingTab = null;
      listener(detail.tab);
    }
  };
  window.addEventListener(SWITCH_TAB_EVENT, handler);
  return () => window.removeEventListener(SWITCH_TAB_EVENT, handler);
}

/**
 * Requests that the next mounted or already-mounted Draft Studio instance open Settings.
 */
export function requestPendingStudioSettings(): void {
  pendingSettingsOpen = true;
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    try {
      window.dispatchEvent(new CustomEvent(OPEN_SETTINGS_EVENT));
    } catch {
      // Ignore in environments without CustomEvent
    }
  }
}

/** Consumes any pending Settings navigation queued before Draft Studio mounted. */
export function consumePendingStudioSettings(): boolean {
  const next = pendingSettingsOpen;
  pendingSettingsOpen = false;
  return next;
}

/** Subscribes a mounted Draft Studio instance to cross-surface "Open Settings" requests. */
export function subscribeStudioSettingsRequests(listener: () => void): () => void {
  if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') {
    return () => undefined;
  }
  const handler = () => {
    pendingSettingsOpen = false;
    listener();
  };
  window.addEventListener(OPEN_SETTINGS_EVENT, handler);
  return () => window.removeEventListener(OPEN_SETTINGS_EVENT, handler);
}
