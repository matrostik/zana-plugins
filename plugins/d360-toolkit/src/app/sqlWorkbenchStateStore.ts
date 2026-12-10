import type { Compartment, EditorState } from '@codemirror/state';
import type { SqlSessionResultsByContext, SqlTabExecutionState } from '../shared/types.ts';

export type { SqlTabExecutionState };

export type SqlWorkbenchDrawerMode = 'none' | 'saved' | 'history' | 'join';

/**
 * In-memory session snapshot of Query Studio UI state per `(projectId, orgKey, dataspace)`.
 * Survives switching between Query Studio / Data Graphs / Org & Tools as well as leaving
 * and returning to the D360 Toolkit plugin tab within the same Zana project session.
 * Query results are cleared whenever the active project changes and backed by server memory
 * so they survive detached/re-docked windows and UI reloads until project switch or app close.
 */
export interface SqlWorkbenchViewState {
  activeTabId: string;
  draftByTab: Record<string, string>;
  tabResults: Record<string, SqlTabExecutionState>;
  linkedSavedQueryByTab?: Record<string, string>;
  drawer: SqlWorkbenchDrawerMode;
  showAllSpaces: boolean;
}

export interface CachedEditorTabState {
  state: EditorState;
  compartment: Compartment;
}

export const MAX_SQL_WORKBENCH_ENTRIES = 10;
export const MAX_CACHED_EDITOR_STATES = 30;

export function createDefaultSqlWorkbenchViewState(): SqlWorkbenchViewState {
  return {
    activeTabId: '',
    draftByTab: {},
    tabResults: {},
    linkedSavedQueryByTab: {},
    drawer: 'none',
    showAllSpaces: false
  };
}

export function sqlWorkbenchStateKey(projectId: string, orgKey: string | null, dataspace: string): string {
  return `${projectId}::${orgKey ?? ''}::${dataspace}`;
}

export function projectIdFromWorkbenchKey(key: string): string {
  const sep = key.indexOf('::');
  return sep >= 0 ? key.slice(0, sep) : key;
}

export function contextKeyFromWorkbenchKey(key: string): string {
  const sep = key.indexOf('::');
  return sep >= 0 ? key.slice(sep + 2) : '';
}

export function editorCacheKey(contextKey: string | undefined, tabId: string): string {
  return contextKey ? `${contextKey}::${tabId}` : tabId;
}

let activeSqlProjectId: string | null = null;
const workbenchStore = new Map<string, SqlWorkbenchViewState>();
const editorStateStore = new Map<string, CachedEditorTabState>();
const localWriteSeqByProject = new Map<string, number>();
const pendingServerSyncsByProject = new Map<string, number>();

type TabResultAcceptedListener = (stateKey: string, tabId: string, entry: SqlTabExecutionState) => void;
const tabResultAcceptedListeners = new Set<TabResultAcceptedListener>();

type ProjectResultsHydratedListener = (projectId: string) => void;
const projectResultsHydratedListeners = new Set<ProjectResultsHydratedListener>();

export function subscribeTabResultAccepted(listener: TabResultAcceptedListener): () => void {
  tabResultAcceptedListeners.add(listener);
  return () => {
    tabResultAcceptedListeners.delete(listener);
  };
}

export function emitTabResultAccepted(stateKey: string, tabId: string, entry: SqlTabExecutionState): void {
  for (const listener of tabResultAcceptedListeners) {
    listener(stateKey, tabId, entry);
  }
}

export function subscribeProjectResultsHydrated(listener: ProjectResultsHydratedListener): () => void {
  projectResultsHydratedListeners.add(listener);
  return () => {
    projectResultsHydratedListeners.delete(listener);
  };
}

function emitProjectResultsHydrated(projectId: string): void {
  for (const listener of projectResultsHydratedListeners) {
    listener(projectId);
  }
}

export function getActiveSqlWorkbenchProjectId(): string | null {
  return activeSqlProjectId;
}

function clearResultsForOtherProjects(keepProjectId: string): void {
  for (const [key, state] of workbenchStore.entries()) {
    if (projectIdFromWorkbenchKey(key) !== keepProjectId && Object.keys(state.tabResults).length > 0) {
      workbenchStore.set(key, { ...state, tabResults: {} });
    }
  }
  for (const projectId of Array.from(localWriteSeqByProject.keys())) {
    if (projectId !== keepProjectId) localWriteSeqByProject.delete(projectId);
  }
  for (const projectId of Array.from(pendingServerSyncsByProject.keys())) {
    if (projectId !== keepProjectId) pendingServerSyncsByProject.delete(projectId);
  }
}

/**
 * Sets the active project for Query Studio results. When switching away from another project,
 * all cached `tabResults` belonging to previous projects are cleared immediately.
 */
export function activateSqlWorkbenchProject(projectId: string): boolean {
  const clean = projectId.trim();
  if (!clean) return false;
  if (activeSqlProjectId !== null && activeSqlProjectId !== clean) {
    clearResultsForOtherProjects(clean);
    activeSqlProjectId = clean;
    return true;
  }
  activeSqlProjectId = clean;
  return false;
}

export function recordProjectSqlResultWrite(projectId: string): number {
  const clean = projectId.trim();
  if (!clean) return 0;
  const next = (localWriteSeqByProject.get(clean) ?? 0) + 1;
  localWriteSeqByProject.set(clean, next);
  return next;
}

export function getProjectSqlResultWriteSeq(projectId: string): number {
  const clean = projectId.trim();
  return clean ? (localWriteSeqByProject.get(clean) ?? 0) : 0;
}

export function beginProjectSqlSessionSync(projectId: string): () => void {
  const clean = projectId.trim();
  if (!clean) return () => {};
  pendingServerSyncsByProject.set(clean, (pendingServerSyncsByProject.get(clean) ?? 0) + 1);
  let released = false;
  return () => {
    if (released) return;
    released = true;
    const current = pendingServerSyncsByProject.get(clean) ?? 0;
    if (current <= 1) {
      pendingServerSyncsByProject.delete(clean);
    } else {
      pendingServerSyncsByProject.set(clean, current - 1);
    }
  };
}

export function hasPendingProjectSqlSessionSync(projectId: string): boolean {
  const clean = projectId.trim();
  return clean ? (pendingServerSyncsByProject.get(clean) ?? 0) > 0 : false;
}

function mergeHydratedTabResults(
  localTabs: Record<string, SqlTabExecutionState>,
  serverTabs: Record<string, SqlTabExecutionState>
): Record<string, SqlTabExecutionState> {
  const merged: Record<string, SqlTabExecutionState> = { ...serverTabs };
  for (const [tabId, localEntry] of Object.entries(localTabs)) {
    if (localEntry.submitting) {
      merged[tabId] = localEntry;
    }
  }
  return merged;
}

/**
 * Reconciles cached Query Studio `tabResults` for `projectId` from the server's in-memory session snapshot.
 * Preserves local non-result UI state (activeTabId, drafts, drawer, showAllSpaces) and any in-flight local submits.
 */
export function hydrateProjectSqlResultsFromServer(
  projectId: string,
  resultsByContext: SqlSessionResultsByContext
): void {
  const clean = projectId.trim();
  if (!clean) return;
  if (activeSqlProjectId !== null && activeSqlProjectId !== clean) return;

  const touchedContexts = new Set<string>();
  for (const [key, state] of Array.from(workbenchStore.entries())) {
    if (projectIdFromWorkbenchKey(key) !== clean) continue;
    const ctxKey = contextKeyFromWorkbenchKey(key);
    touchedContexts.add(ctxKey);
    const serverTabs = resultsByContext[ctxKey] ?? {};
    saveSqlWorkbenchState(key, {
      ...state,
      tabResults: mergeHydratedTabResults(state.tabResults, serverTabs)
    });
  }

  for (const [ctxKey, serverTabs] of Object.entries(resultsByContext)) {
    if (touchedContexts.has(ctxKey) || Object.keys(serverTabs).length === 0) continue;
    const initial = createDefaultSqlWorkbenchViewState();
    initial.tabResults = { ...serverTabs };
    saveSqlWorkbenchState(`${clean}::${ctxKey}`, initial);
  }

  emitProjectResultsHydrated(clean);
}

export function loadSqlWorkbenchState(key: string): SqlWorkbenchViewState | undefined {
  if (!key) return undefined;
  const existing = workbenchStore.get(key);
  if (existing !== undefined) {
    workbenchStore.delete(key);
    workbenchStore.set(key, existing);
  }
  return existing;
}

export function saveSqlWorkbenchState(key: string, state: SqlWorkbenchViewState): void {
  if (!key) return;
  const keyProjectId = projectIdFromWorkbenchKey(key);
  const sanitized =
    activeSqlProjectId !== null &&
    keyProjectId &&
    keyProjectId !== activeSqlProjectId &&
    Object.keys(state.tabResults).length > 0
      ? { ...state, tabResults: {} }
      : state;
  if (workbenchStore.has(key)) {
    workbenchStore.delete(key);
  }
  workbenchStore.set(key, sanitized);
  while (workbenchStore.size > MAX_SQL_WORKBENCH_ENTRIES) {
    const oldestKey = workbenchStore.keys().next().value;
    if (oldestKey === undefined) break;
    workbenchStore.delete(oldestKey);
  }
}

export function loadCachedEditorState(key: string): CachedEditorTabState | undefined {
  if (!key) return undefined;
  const existing = editorStateStore.get(key);
  if (existing !== undefined) {
    editorStateStore.delete(key);
    editorStateStore.set(key, existing);
  }
  return existing;
}

export function saveCachedEditorState(key: string, entry: CachedEditorTabState): void {
  if (!key) return;
  if (editorStateStore.has(key)) {
    editorStateStore.delete(key);
  }
  editorStateStore.set(key, entry);
  while (editorStateStore.size > MAX_CACHED_EDITOR_STATES) {
    const oldestKey = editorStateStore.keys().next().value;
    if (oldestKey === undefined) break;
    editorStateStore.delete(oldestKey);
  }
}

export function deleteCachedEditorState(key: string): void {
  if (!key) return;
  editorStateStore.delete(key);
}

export function resetSqlWorkbenchStateStore(): void {
  activeSqlProjectId = null;
  workbenchStore.clear();
  editorStateStore.clear();
  localWriteSeqByProject.clear();
  pendingServerSyncsByProject.clear();
}
