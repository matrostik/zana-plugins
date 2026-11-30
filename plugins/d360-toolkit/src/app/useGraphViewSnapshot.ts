import { useCallback, useEffect, useRef, useState } from 'react';
import {
  DEFAULT_DATASPACE,
  type DataGraphHistoryRecord,
  type DataGraphPresetRecord,
  type DataGraphSummary
} from '../shared/types.ts';
import {
  createDefaultGraphViewState,
  graphViewStateKey,
  loadGraphViewState,
  saveGraphViewState,
  type GraphViewState
} from './graphViewStateStore.ts';

export function presetToGraphViewPatch(preset: DataGraphPresetRecord): Partial<GraphViewState> {
  return {
    selectedName: preset.graphEntityName,
    mode: preset.mode,
    recordId: preset.recordId ?? '',
    lookupKeys: preset.lookupKeys.length > 0 ? preset.lookupKeys : [{ fieldPath: '', value: '' }],
    fieldsProj: preset.fields ?? '',
    filtersProj: preset.filters ?? '',
    live: Boolean(preset.live),
    noCache: Boolean(preset.noCache),
    activePresetId: preset.id,
    presetName: preset.name
  };
}

export function historyToGraphViewPatch(
  history: DataGraphHistoryRecord,
  matchedGraph: DataGraphSummary
): Partial<GraphViewState> {
  return {
    selectedName: matchedGraph.entityName,
    mode: history.mode,
    recordId: history.recordId ?? '',
    lookupKeys: history.lookupKeys.length > 0 ? history.lookupKeys : [{ fieldPath: '', value: '' }],
    fieldsProj: history.fields ?? '',
    filtersProj: history.filters ?? '',
    live: Boolean(history.live),
    noCache: Boolean(history.noCache),
    activePresetId: null,
    presetName: ''
  };
}

export interface UseGraphViewSnapshotOptions {
  projectId: string;
  contextKey: string;
  dataspace: string;
  onContextSwitch: (notice: string | null) => void;
}

/**
 * Owns context-scoped Data Graph explorer inputs and last result with a single
 * default-state source of truth, restoring and persisting snapshots per
 * `(projectId, orgKey, dataspace)`.
 */
export function useGraphViewSnapshot(options: UseGraphViewSnapshotOptions) {
  const { projectId, contextKey, dataspace, onContextSwitch } = options;
  const stateKey = graphViewStateKey(projectId, contextKey);
  const [viewState, setViewState] = useState<GraphViewState>(
    () => loadGraphViewState(stateKey) ?? createDefaultGraphViewState()
  );

  const pendingPresetRef = useRef<DataGraphPresetRecord | null>(null);
  const stateOwnerKeyRef = useRef(stateKey);
  const prevStateKeyRef = useRef(stateKey);
  const onContextSwitchRef = useRef(onContextSwitch);
  onContextSwitchRef.current = onContextSwitch;

  const patchViewState = useCallback(
    (updater: Partial<GraphViewState> | ((prev: GraphViewState) => GraphViewState)) => {
      setViewState((prev) => (typeof updater === 'function' ? updater(prev) : { ...prev, ...updater }));
    },
    []
  );

  const queuePendingPreset = useCallback((preset: DataGraphPresetRecord | null) => {
    pendingPresetRef.current = preset;
  }, []);

  useEffect(() => {
    if (prevStateKeyRef.current === stateKey) return;
    prevStateKeyRef.current = stateKey;
    const pendingPreset = pendingPresetRef.current;
    pendingPresetRef.current = null;
    if (pendingPreset && (pendingPreset.dataspace || DEFAULT_DATASPACE) === dataspace) {
      setViewState({ ...createDefaultGraphViewState(), ...presetToGraphViewPatch(pendingPreset) });
      onContextSwitchRef.current(`Loaded preset "${pendingPreset.name}".`);
    } else {
      setViewState(loadGraphViewState(stateKey) ?? createDefaultGraphViewState());
      onContextSwitchRef.current(null);
    }
    stateOwnerKeyRef.current = stateKey;
  }, [stateKey, dataspace]);

  useEffect(() => {
    saveGraphViewState(stateOwnerKeyRef.current, viewState);
  }, [viewState]);

  return { viewState, patchViewState, queuePendingPreset };
}
