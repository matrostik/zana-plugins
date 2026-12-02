import type { Compartment, EditorState } from '@codemirror/state';
import type { SqlExecutionResult } from '../shared/types.ts';

export interface SqlTabExecutionState {
  result: SqlExecutionResult | null;
  pageOffset: number;
  running: boolean;
  /** True while `sql.submit` is still in flight and `result.queryId` belongs to a prior run. */
  submitting?: boolean;
  /** Org key that submitted this query, used to ensure resumed polls never target a different org. */
  orgKey?: string;
  /** Data Space that submitted this query. */
  dataspace?: string;
}

/**
 * In-memory session snapshot of Query Studio UI state per `(projectId, orgKey, dataspace)`.
 * Survives switching between Query Studio / Data Graphs / Org & Tools as well as leaving
 * and returning to the D360 Toolkit plugin tab within the same Zana session.
 */
export interface SqlWorkbenchViewState {
  activeTabId: string;
  draftByTab: Record<string, string>;
  tabResults: Record<string, SqlTabExecutionState>;
  drawer: 'none' | 'saved' | 'history';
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
    drawer: 'none',
    showAllSpaces: false
  };
}

export function sqlWorkbenchStateKey(projectId: string, orgKey: string | null, dataspace: string): string {
  return `${projectId}::${orgKey ?? ''}::${dataspace}`;
}

export function editorCacheKey(contextKey: string | undefined, tabId: string): string {
  return contextKey ? `${contextKey}::${tabId}` : tabId;
}

const workbenchStore = new Map<string, SqlWorkbenchViewState>();
const editorStateStore = new Map<string, CachedEditorTabState>();

type TabResultAcceptedListener = (stateKey: string, tabId: string, entry: SqlTabExecutionState) => void;
const tabResultAcceptedListeners = new Set<TabResultAcceptedListener>();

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
  if (workbenchStore.has(key)) {
    workbenchStore.delete(key);
  }
  workbenchStore.set(key, state);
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
  workbenchStore.clear();
  editorStateStore.clear();
}
