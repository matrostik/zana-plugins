import type { DataGraphLookupKey, DataGraphQueryResult } from '../shared/types.ts';

/**
 * Snapshot of the Data Graph explorer inputs and last result.
 *
 * Lives in module memory so it survives DataGraphView unmounts (switching to
 * Query Studio, another project tab, ...) and is dropped on app reload / Zana
 * restart.
 */
export interface GraphViewState {
  typeFilter: 'all' | 'real-time' | 'standard';
  selectedName: string;
  mode: 'lookup' | 'id';
  recordId: string;
  lookupKeys: DataGraphLookupKey[];
  fieldsProj: string;
  filtersProj: string;
  live: boolean;
  noCache: boolean;
  presetName: string;
  activePresetId: string | null;
  result: DataGraphQueryResult | null;
}

export const MAX_GRAPH_VIEW_STATE_ENTRIES = 10;

export function createDefaultGraphViewState(): GraphViewState {
  return {
    typeFilter: 'all',
    selectedName: '',
    mode: 'lookup',
    recordId: '',
    lookupKeys: [{ fieldPath: '', value: '' }],
    fieldsProj: '',
    filtersProj: '',
    live: false,
    noCache: false,
    presetName: '',
    activePresetId: null,
    result: null
  };
}

const store = new Map<string, GraphViewState>();

export function graphViewStateKey(projectId: string, contextKey: string): string {
  return `${projectId}::${contextKey}`;
}

export function loadGraphViewState(key: string): GraphViewState | undefined {
  const existing = store.get(key);
  if (existing !== undefined) {
    // Refresh recency for LRU eviction.
    store.delete(key);
    store.set(key, existing);
  }
  return existing;
}

export function saveGraphViewState(key: string, state: GraphViewState): void {
  if (store.has(key)) {
    store.delete(key);
  }
  store.set(key, state);
  while (store.size > MAX_GRAPH_VIEW_STATE_ENTRIES) {
    const oldestKey = store.keys().next().value;
    if (oldestKey === undefined) break;
    store.delete(oldestKey);
  }
}

export function resetGraphViewStateStore(): void {
  store.clear();
}
