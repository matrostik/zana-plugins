import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { buildDataGraphQueryPath } from '../shared/d360-utils.ts';
import {
  DEFAULT_DATASPACE,
  type D360ObjectSummary,
  type DataGraphHistoryRecord,
  type DataGraphNode,
  type DataGraphPresetRecord,
  type DataGraphQueryResult,
  type DataGraphSummary,
  type DataGraphType,
  type SchemaCatalog
} from '../shared/types.ts';
import { GraphHistoryDrawer } from './GraphHistoryDrawer.tsx';
import { GraphPayloadViewer } from './GraphPayloadViewer.tsx';
import { buildSuggestedPresetName, GraphPresetsBar } from './GraphPresetsBar.tsx';
import type { GraphViewState } from './graphViewStateStore.ts';
import { buildGraphLookupCatalog, LookupKeyRow, type GraphLookupCatalog } from './LookupKeyCombo.tsx';
import { ResizeHandle } from './ResizeHandle.tsx';
import {
  clampNumber,
  DEFAULT_SIDEBAR_WIDTH,
  MAX_SIDEBAR_WIDTH,
  MIN_SIDEBAR_WIDTH
} from './ui-utils.ts';
import {
  DEFAULT_HISTORY_DRAWER_WIDTH,
  MAX_HISTORY_DRAWER_WIDTH,
  MIN_HISTORY_DRAWER_WIDTH,
  useGraphHistoryController
} from './useGraphHistoryController.ts';
import {
  historyToGraphViewPatch,
  presetToGraphViewPatch,
  useGraphViewSnapshot
} from './useGraphViewSnapshot.ts';

export const GRAPH_TYPE_OVERRIDES_STORAGE_KEY = 'd360-toolkit:graph-type-overrides';

function readGraphTypeOverrides(): Record<string, DataGraphType> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(GRAPH_TYPE_OVERRIDES_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const out: Record<string, DataGraphType> = {};
    for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
      if (v === 'real-time' || v === 'standard') out[k] = v;
    }
    return out;
  } catch {
    return {};
  }
}

function writeGraphTypeOverrides(next: Record<string, DataGraphType>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(GRAPH_TYPE_OVERRIDES_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota or restricted-environment errors.
  }
}

export interface DataGraphViewProps {
  projectId: string;
  orgKey: string | null;
  orgAliases?: readonly string[];
  isProdOrg: boolean;
  dataspace: string;
  dataspacePrefix?: string;
  apiVersion: string;
  graphs: DataGraphSummary[];
  graphsLoading: boolean;
  catalog?: SchemaCatalog | null;
  onDescribeObject?: (objectName: string) => Promise<D360ObjectSummary | null | void>;
  presets: DataGraphPresetRecord[];
  history?: DataGraphHistoryRecord[];
  sidebarWidth?: number;
  onSidebarWidthChange?: (updater: number | ((prev: number) => number)) => void;
  onRefreshGraphs: () => void;
  onSwitchDataspace: (nextDs: string, notice?: string) => Promise<boolean | void>;
  rpcCall: <T = unknown>(method: string, args?: Record<string, unknown>) => Promise<T>;
  onWorkbenchChanged: () => void;
  onError: (msg: string | null) => void;
}

function GraphNodeTree({
  node,
  depth = 0,
  onPickKey
}: {
  node: DataGraphNode;
  depth?: number;
  onPickKey: (fieldPath: string) => void;
}) {
  return (
    <div style={{ paddingLeft: depth > 0 ? 12 : 0, borderLeft: depth > 0 ? '1px dashed var(--d360-border)' : 'none' }}>
      <div style={{ fontFamily: 'var(--d360-mono)', fontSize: 11, padding: '3px 2px', fontWeight: depth === 0 ? 600 : 400 }}>
        {depth === 0 ? '◈' : '↳'} {node.objectName}
      </div>
      {node.keyFields.slice(0, 4).map((kf) => (
        <button
          key={kf}
          type="button"
          className="d360-link-btn"
          style={{ display: 'block', fontSize: 10.5, paddingLeft: 14, marginBottom: 2 }}
          onClick={() => onPickKey(`${node.objectName}.${kf}`)}
        >
          • {kf}
        </button>
      ))}
      {node.children.map((child) => (
        <GraphNodeTree key={child.objectName} node={child} depth={depth + 1} onPickKey={onPickKey} />
      ))}
    </div>
  );
}

function confirmProdAction(message: string): boolean {
  if (typeof window === 'undefined' || typeof window.confirm !== 'function') {
    return true;
  }
  return window.confirm(message);
}

interface GraphCatalogSidebarProps {
  sidebarWidth: number;
  orgKey: string | null;
  dataspace: string;
  dataspacePrefix?: string;
  graphsLoading: boolean;
  resolvedGraphs: DataGraphSummary[];
  filteredGraphs: DataGraphSummary[];
  selectedGraph: DataGraphSummary | null;
  typeFilter: 'all' | 'real-time' | 'standard';
  realTimeCount: number;
  standardCount: number;
  onRefreshGraphs: () => void;
  onTypeFilterChange: (filter: 'all' | 'real-time' | 'standard') => void;
  onSelectGraph: (graph: DataGraphSummary) => void;
  onPickNodeKey: (fieldPath: string) => void;
}

function GraphCatalogSidebar(props: GraphCatalogSidebarProps) {
  const {
    sidebarWidth,
    orgKey,
    dataspace,
    dataspacePrefix,
    graphsLoading,
    resolvedGraphs,
    filteredGraphs,
    selectedGraph,
    typeFilter,
    realTimeCount,
    standardCount
  } = props;

  return (
    <aside
      className="d360-sidebar"
      style={{ width: `${sidebarWidth}px`, flex: `0 0 ${sidebarWidth}px` }}
    >
      <div className="d360-sidebar-head">
        <div className="d360-row-between">
          <span className="d360-section-label">Data Graphs ({resolvedGraphs.length})</span>
          <button
            type="button"
            className="d360-btn d360-btn-sm"
            onClick={props.onRefreshGraphs}
            disabled={!orgKey || graphsLoading}
          >
            {graphsLoading ? 'Loading…' : '↻ Sync'}
          </button>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <span className="d360-badge d360-badge-ds">{dataspace}</span>
          {dataspacePrefix && <span className="d360-badge d360-badge-muted">prefix: {dataspacePrefix}</span>}
          {resolvedGraphs.length > 0 && (
            <span style={{ fontSize: 11, color: 'var(--d360-text-muted)' }}>
              {realTimeCount} Real-Time · {standardCount} Standard
            </span>
          )}
        </div>
        <div className="d360-pills">
          {(['all', 'real-time', 'standard'] as const).map((f) => (
            <button
              key={f}
              type="button"
              className={`d360-pill ${typeFilter === f ? 'active' : ''}`}
              onClick={() => props.onTypeFilterChange(f)}
            >
              {f === 'all' ? 'All' : f === 'real-time' ? 'Real-Time' : 'Standard'}
            </button>
          ))}
        </div>
      </div>

      <div className="d360-scroll">
        {filteredGraphs.length === 0 ? (
          <div className="d360-empty">
            {!orgKey
              ? 'Select an org to load Data Graphs.'
              : `No Data Graphs found in Data Space "${dataspace}".`}
          </div>
        ) : (
          filteredGraphs.map((g) => (
            <div
              key={g.apiName}
              className={`d360-dg-card ${selectedGraph?.entityName === g.entityName ? 'selected' : ''}`}
              onClick={() => props.onSelectGraph(g)}
            >
              <div className="d360-row-between" style={{ gap: 6 }}>
                <strong
                  style={{
                    fontFamily: 'var(--d360-mono)',
                    fontSize: 12,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap'
                  }}
                >
                  {g.entityName}
                </strong>
                {g.type === 'real-time' ? (
                  <span className="d360-badge d360-badge-rt" title="Real-Time Data Graph">
                    <span className="d360-pulse" /> Real-Time
                  </span>
                ) : (
                  <span className="d360-badge d360-badge-std" title="Standard Data Graph">
                    Standard
                  </span>
                )}
              </div>
              <div className="d360-row-between" style={{ fontSize: 11, opacity: 0.7, marginTop: 4 }}>
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {g.primaryObjectName}
                </span>
                <span>{g.dataspace}</span>
              </div>
            </div>
          ))
        )}
      </div>

      {selectedGraph?.rootNode && (
        <div style={{ borderTop: '1px solid var(--d360-border)', padding: '8px 12px', maxHeight: '36%', overflowY: 'auto' }}>
          <div className="d360-section-label" style={{ marginBottom: 6 }}>
            Nested DMO Hierarchy
          </div>
          <GraphNodeTree node={selectedGraph.rootNode} onPickKey={props.onPickNodeKey} />
        </div>
      )}
    </aside>
  );
}

interface GraphQueryBuilderProps {
  orgKey: string | null;
  dataspace: string;
  selectedGraph: DataGraphSummary | null;
  viewState: GraphViewState;
  fetching: boolean;
  previewUrl: string;
  lookupCatalog: GraphLookupCatalog;
  visiblePresets: DataGraphPresetRecord[];
  totalPresetCount: number;
  showAllSpacePresets: boolean;
  historyOpen: boolean;
  spaceHistoryCount: number;
  onPatchViewState: (updater: Partial<GraphViewState> | ((prev: GraphViewState) => GraphViewState)) => void;
  onMarkGraphType: (graph: DataGraphSummary, nextType: DataGraphType) => void;
  onFetch: () => void;
  onRefreshGraph: () => void;
  onToggleHistory: () => void;
  onToggleAllSpacePresets: (showAll: boolean) => void;
  onSavePreset: (options?: { overwriteId?: string }) => Promise<void>;
  onApplyPreset: (preset: DataGraphPresetRecord) => Promise<void>;
  onDeletePreset: (preset: DataGraphPresetRecord) => Promise<void>;
}

function GraphQueryBuilder(props: GraphQueryBuilderProps) {
  const { orgKey, dataspace, selectedGraph, viewState, fetching, previewUrl, lookupCatalog } = props;
  const { mode, recordId, lookupKeys, fieldsProj, filtersProj, live, noCache, presetName, activePresetId } = viewState;

  return (
    <div className="d360-dg-builder">
      <div className="d360-row-between" style={{ flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <strong style={{ fontFamily: 'var(--d360-mono)', fontSize: 14 }}>
            {selectedGraph?.entityName ?? 'No Data Graph Selected'}
          </strong>
          {selectedGraph && (
            <div
              className="d360-type-toggle"
              role="group"
              aria-label="Data Graph type"
              title="Mark this Data Graph as Standard or Real-Time"
            >
              <button
                type="button"
                aria-label="Mark as Standard"
                aria-pressed={selectedGraph.type === 'standard'}
                className={`d360-type-btn ${selectedGraph.type === 'standard' ? 'active-std' : ''}`}
                onClick={() => props.onMarkGraphType(selectedGraph, 'standard')}
              >
                Standard
              </button>
              <button
                type="button"
                aria-label="Mark as Real-Time"
                aria-pressed={selectedGraph.type === 'real-time'}
                className={`d360-type-btn ${selectedGraph.type === 'real-time' ? 'active-rt' : ''}`}
                onClick={() => props.onMarkGraphType(selectedGraph, 'real-time')}
              >
                <span className="d360-pulse" /> Real-Time
              </button>
            </div>
          )}
          <span className="d360-badge d360-badge-ds">Space: {dataspace}</span>
        </div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
          <button
            type="button"
            className={`d360-pill ${mode === 'lookup' ? 'active' : ''}`}
            onClick={() => props.onPatchViewState({ mode: 'lookup' })}
          >
            Lookup Keys
          </button>
          <button
            type="button"
            className={`d360-pill ${mode === 'id' ? 'active' : ''}`}
            onClick={() => props.onPatchViewState({ mode: 'id' })}
          >
            Primary Key ID
          </button>
          <button
            type="button"
            className="d360-btn d360-btn-primary"
            disabled={!selectedGraph || !orgKey || fetching}
            onClick={props.onFetch}
          >
            {fetching ? 'Fetching…' : 'Fetch Graph'}
          </button>
          <button
            type="button"
            className="d360-btn"
            disabled={!selectedGraph || !orgKey}
            onClick={props.onRefreshGraph}
          >
            ↻ Refresh
          </button>
          <button
            type="button"
            className={`d360-btn d360-btn-sm ${props.historyOpen ? 'd360-btn-primary' : ''}`}
            onClick={props.onToggleHistory}
          >
            ◷ History ({props.spaceHistoryCount})
          </button>
        </div>
      </div>

      {mode === 'id' ? (
        <div style={{ display: 'flex', gap: 8 }}>
          <input
            className="d360-input"
            style={{ flex: 1, fontFamily: 'var(--d360-mono)' }}
            value={recordId}
            onChange={(e) => props.onPatchViewState({ recordId: e.target.value })}
            placeholder="Primary DMO Record ID (e.g. ui_0019fA82c1)"
          />
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {lookupKeys.map((lk, idx) => (
            <LookupKeyRow
              key={idx}
              index={idx}
              fieldPath={lk.fieldPath}
              value={lk.value}
              lookupCatalog={lookupCatalog}
              canRemove={lookupKeys.length > 1}
              onChangeFieldPath={(nextFieldPath) =>
                props.onPatchViewState((prev) => ({
                  ...prev,
                  lookupKeys: prev.lookupKeys.map((x, i) => (i === idx ? { ...x, fieldPath: nextFieldPath } : x))
                }))
              }
              onChangeValue={(nextValue) =>
                props.onPatchViewState((prev) => ({
                  ...prev,
                  lookupKeys: prev.lookupKeys.map((x, i) => (i === idx ? { ...x, value: nextValue } : x))
                }))
              }
              onRemove={() =>
                props.onPatchViewState((prev) => ({
                  ...prev,
                  lookupKeys: prev.lookupKeys.filter((_, i) => i !== idx)
                }))
              }
            />
          ))}
          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            <button
              type="button"
              className="d360-btn d360-btn-sm"
              onClick={() =>
                props.onPatchViewState((prev) => ({
                  ...prev,
                  lookupKeys: [...prev.lookupKeys, { fieldPath: '', value: '' }]
                }))
              }
            >
              + AND Key
            </button>
          </div>
        </div>
      )}

      <GraphPresetsBar
        selectedGraph={selectedGraph}
        dataspace={dataspace}
        mode={mode}
        recordId={recordId}
        lookupKeys={lookupKeys}
        presetName={presetName}
        setPresetName={(name) => props.onPatchViewState({ presetName: name })}
        activePresetId={activePresetId}
        presets={props.visiblePresets}
        totalPresetCount={props.totalPresetCount}
        showAllSpaces={props.showAllSpacePresets}
        onToggleAllSpaces={props.onToggleAllSpacePresets}
        onSavePreset={props.onSavePreset}
        onApplyPreset={props.onApplyPreset}
        onDeletePreset={props.onDeletePreset}
        onClearActivePreset={() => props.onPatchViewState({ activePresetId: null, presetName: '' })}
      />

      <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap', fontSize: 11.5 }}>
        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
          <input
            type="checkbox"
            checked={live}
            onChange={(e) => props.onPatchViewState({ live: e.target.checked })}
          />
          <span>
            <code>live=true</code> (higher credit cost)
          </span>
        </label>
        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
          <input
            type="checkbox"
            checked={noCache}
            onChange={(e) => props.onPatchViewState({ noCache: e.target.checked })}
          />
          <code>noCache=true</code>
        </label>
        <input
          className="d360-input"
          style={{ flex: 1, minWidth: 160, fontFamily: 'var(--d360-mono)', fontSize: 11 }}
          value={fieldsProj}
          onChange={(e) => props.onPatchViewState({ fieldsProj: e.target.value })}
          placeholder="fields=[DMO.field1,DMO.field2]"
        />
        <input
          className="d360-input"
          style={{ flex: 1, minWidth: 160, fontFamily: 'var(--d360-mono)', fontSize: 11 }}
          value={filtersProj}
          onChange={(e) => props.onPatchViewState({ filtersProj: e.target.value })}
          placeholder="filters=[DMO.field >= '2026-01-01']"
        />
      </div>

      {previewUrl && (
        <div style={{ fontFamily: 'var(--d360-mono)', fontSize: 11, opacity: 0.7, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {previewUrl}
        </div>
      )}
    </div>
  );
}

function useGraphQueryPreview(
  selectedGraph: DataGraphSummary | null,
  apiVersion: string,
  dataspace: string,
  viewState: GraphViewState
): string {
  const { mode, recordId, lookupKeys, fieldsProj, filtersProj, live, noCache } = viewState;
  return useMemo(() => {
    if (!selectedGraph) return '';
    try {
      return (
        'GET ' +
        buildDataGraphQueryPath(apiVersion, {
          graphEntityName: selectedGraph.entityName,
          graphType: selectedGraph.type,
          dataspace,
          mode,
          recordId: recordId || '<id>',
          lookupKeys:
            mode === 'lookup'
              ? lookupKeys.map((k) => ({
                  fieldPath: k.fieldPath || selectedGraph.lookupCandidates[0] || 'DMO__dlm.field__c',
                  value: k.value || '<value>'
                }))
              : undefined,
          fields: fieldsProj,
          filters: filtersProj,
          live,
          noCache
        }).path
      );
    } catch {
      return '';
    }
  }, [selectedGraph, apiVersion, dataspace, mode, recordId, lookupKeys, fieldsProj, filtersProj, live, noCache]);
}

function useDataGraphActions(options: {
  projectId: string;
  orgKey: string | null;
  isProdOrg: boolean;
  dataspace: string;
  selectedGraph: DataGraphSummary | null;
  viewState: GraphViewState;
  patchViewState: (updater: Partial<GraphViewState> | ((prev: GraphViewState) => GraphViewState)) => void;
  queuePendingPreset: (preset: DataGraphPresetRecord | null) => void;
  clearPendingHistoryReplay: () => void;
  setStatusNotice: (notice: string | null) => void;
  onSwitchDataspace: (nextDs: string, notice?: string) => Promise<boolean | void>;
  rpcCall: <T = unknown>(method: string, args?: Record<string, unknown>) => Promise<T>;
  onWorkbenchChanged: () => void;
  onError: (msg: string | null) => void;
}) {
  const {
    projectId,
    orgKey,
    isProdOrg,
    dataspace,
    selectedGraph,
    viewState,
    patchViewState,
    queuePendingPreset,
    clearPendingHistoryReplay,
    setStatusNotice,
    onSwitchDataspace,
    rpcCall,
    onWorkbenchChanged,
    onError
  } = options;

  const [fetching, setFetching] = useState(false);
  const fetchInFlightRef = useRef(false);
  const activeFetchTokenRef = useRef(0);

  useEffect(() => {
    return () => {
      activeFetchTokenRef.current += 1;
    };
  }, []);

  const invalidateInFlightFetch = useCallback(() => {
    activeFetchTokenRef.current += 1;
    fetchInFlightRef.current = false;
    setFetching(false);
  }, []);

  const executeFetch = async () => {
    if (!orgKey || !selectedGraph || fetchInFlightRef.current) return;
    if (
      viewState.live &&
      isProdOrg &&
      !confirmProdAction('live=true bypasses the materialized Data Graph and consumes extra Data 360 credits on a Prod org. Continue?')
    ) {
      return;
    }
    const requestToken = ++activeFetchTokenRef.current;
    fetchInFlightRef.current = true;
    setFetching(true);
    onError(null);
    try {
      const res = await rpcCall<DataGraphQueryResult>('graphs.query', {
        orgKey,
        projectId,
        recordHistory: true,
        graphEntityName: selectedGraph.entityName,
        graphType: selectedGraph.type,
        dataspace,
        mode: viewState.mode,
        recordId: viewState.mode === 'id' ? viewState.recordId : undefined,
        lookupKeys: viewState.mode === 'lookup' ? viewState.lookupKeys : undefined,
        fields: viewState.fieldsProj || undefined,
        filters: viewState.filtersProj || undefined,
        live: viewState.live,
        noCache: viewState.noCache
      });
      if (activeFetchTokenRef.current !== requestToken) return;
      patchViewState({ result: res });
      onWorkbenchChanged();
    } catch (err) {
      if (activeFetchTokenRef.current !== requestToken) return;
      onError(err instanceof Error ? err.message : String(err));
      onWorkbenchChanged();
    } finally {
      if (activeFetchTokenRef.current === requestToken) {
        fetchInFlightRef.current = false;
        setFetching(false);
      }
    }
  };

  const handleRefreshGraph = async () => {
    if (!orgKey || !selectedGraph) return;
    if (
      isProdOrg &&
      !confirmProdAction(`Trigger Data Graph refresh for "${selectedGraph.apiName}" on Production org "${orgKey}"?`)
    ) {
      return;
    }
    try {
      const res = await rpcCall<{ triggered: true; latencyMs: number }>('graphs.refresh', {
        orgKey,
        graphApiName: selectedGraph.apiName
      });
      setStatusNotice(`Refresh triggered for ${selectedGraph.apiName} (${res.latencyMs} ms).`);
    } catch (err) {
      onError(err instanceof Error ? err.message : String(err));
    }
  };

  const handleSavePreset = async (saveOpts?: { overwriteId?: string }) => {
    if (!selectedGraph) return;
    const finalName =
      viewState.presetName.trim() ||
      buildSuggestedPresetName(selectedGraph, viewState.mode, viewState.recordId, viewState.lookupKeys);
    try {
      const saved = await rpcCall<DataGraphPresetRecord | null>('graphs.presets.save', {
        ...(saveOpts?.overwriteId ? { id: saveOpts.overwriteId } : {}),
        projectId,
        name: finalName,
        graphEntityName: selectedGraph.entityName,
        dataspace,
        mode: viewState.mode,
        recordId: viewState.mode === 'id' ? viewState.recordId : undefined,
        lookupKeys: viewState.lookupKeys,
        fields: viewState.fieldsProj || undefined,
        filters: viewState.filtersProj || undefined,
        live: viewState.live,
        noCache: viewState.noCache
      });
      patchViewState((prev) => ({
        ...prev,
        ...(saved?.id ? { activePresetId: saved.id } : {}),
        ...(!saveOpts?.overwriteId ? { presetName: '' } : {})
      }));
      setStatusNotice(
        saveOpts?.overwriteId
          ? `Updated preset "${finalName}" in "${dataspace}".`
          : `Saved preset "${finalName}" in "${dataspace}".`
      );
      onWorkbenchChanged();
    } catch (err) {
      onError(err instanceof Error ? err.message : String(err));
    }
  };

  const handleDeletePreset = async (preset: DataGraphPresetRecord) => {
    try {
      await rpcCall('graphs.presets.delete', { projectId, presetId: preset.id });
      if (viewState.activePresetId === preset.id) {
        patchViewState({ activePresetId: null, presetName: '' });
      }
      setStatusNotice(`Deleted preset "${preset.name}".`);
      onWorkbenchChanged();
    } catch (err) {
      onError(err instanceof Error ? err.message : String(err));
    }
  };

  const applyPreset = async (preset: DataGraphPresetRecord) => {
    const presetSpace = preset.dataspace || DEFAULT_DATASPACE;
    if (presetSpace !== dataspace) {
      queuePendingPreset(preset);
      clearPendingHistoryReplay();
      const switched = await onSwitchDataspace(
        presetSpace,
        `Switched Data Space to "${presetSpace}" to apply preset "${preset.name}".`
      );
      if (switched === false) queuePendingPreset(null);
      return;
    }
    patchViewState(presetToGraphViewPatch(preset));
    setStatusNotice(`Loaded preset "${preset.name}".`);
  };

  return {
    fetching,
    invalidateInFlightFetch,
    executeFetch,
    handleRefreshGraph,
    handleSavePreset,
    handleDeletePreset,
    applyPreset
  };
}

export function DataGraphView(props: DataGraphViewProps) {
  const {
    projectId,
    orgKey,
    orgAliases,
    isProdOrg,
    dataspace,
    dataspacePrefix,
    apiVersion,
    graphs,
    graphsLoading,
    catalog = null,
    presets,
    history = [],
    onRefreshGraphs,
    onSwitchDataspace,
    rpcCall,
    onWorkbenchChanged,
    onError
  } = props;

  const [localSidebarWidth, setLocalSidebarWidth] = useState(DEFAULT_SIDEBAR_WIDTH);
  const sidebarWidth = props.sidebarWidth ?? localSidebarWidth;
  const setSidebarWidth = props.onSidebarWidthChange ?? setLocalSidebarWidth;
  const workspaceRef = useRef<HTMLDivElement | null>(null);
  const contextKey = `${orgKey ?? ''}::${dataspace}`;

  const [typeOverrides, setTypeOverrides] = useState<Record<string, DataGraphType>>(() => readGraphTypeOverrides());
  const [showAllSpacePresets, setShowAllSpacePresets] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const invalidateFetchRef = useRef<() => void>(() => {});
  const { viewState, patchViewState, queuePendingPreset } = useGraphViewSnapshot({
    projectId,
    contextKey,
    dataspace,
    onContextSwitch: (notice) => {
      invalidateFetchRef.current();
      setStatusNotice(notice);
    }
  });

  const resolvedGraphs = useMemo(
    () =>
      graphs.map((g) => {
        const overrideType = typeOverrides[`${contextKey}::${g.apiName}`];
        return overrideType ? { ...g, type: overrideType } : g;
      }),
    [graphs, contextKey, typeOverrides]
  );

  const applyMatchedHistoryValues = useCallback(
    (h: DataGraphHistoryRecord, matchedGraph: DataGraphSummary) => {
      if (matchedGraph.type !== h.graphType) {
        const overrideKey = `${contextKey}::${matchedGraph.apiName}`;
        setTypeOverrides((prev) => {
          const next = { ...prev, [overrideKey]: h.graphType };
          writeGraphTypeOverrides(next);
          return next;
        });
      }
      patchViewState(historyToGraphViewPatch(h, matchedGraph));
      setStatusNotice(`Loaded history query for "${matchedGraph.entityName}".`);
    },
    [contextKey, patchViewState]
  );

  const clearPendingPreset = useCallback(() => queuePendingPreset(null), [queuePendingPreset]);
  const historyController = useGraphHistoryController({
    orgKey,
    orgAliases,
    dataspace,
    contextKey,
    graphsLoading,
    resolvedGraphs,
    history,
    workspaceRef,
    onSwitchDataspace,
    onApplyMatchedHistory: applyMatchedHistoryValues,
    onBeforeCrossSpaceSwitch: clearPendingPreset,
    onError
  });

  const realTimeCount = useMemo(
    () => resolvedGraphs.filter((g) => g.type === 'real-time').length,
    [resolvedGraphs]
  );
  const filteredGraphs = useMemo(
    () => resolvedGraphs.filter((g) => viewState.typeFilter === 'all' || g.type === viewState.typeFilter),
    [resolvedGraphs, viewState.typeFilter]
  );
  const selectedGraph = useMemo(
    () => resolvedGraphs.find((g) => g.entityName === viewState.selectedName) ?? resolvedGraphs[0] ?? null,
    [resolvedGraphs, viewState.selectedName]
  );
  const lookupCatalog = useMemo(() => buildGraphLookupCatalog(selectedGraph, catalog), [selectedGraph, catalog]);
  const spacePresets = useMemo(
    () => presets.filter((p) => (p.dataspace || DEFAULT_DATASPACE) === dataspace),
    [presets, dataspace]
  );

  useEffect(() => {
    if (!selectedGraph) return;
    patchViewState((prev) => {
      let next = prev;
      if (prev.selectedName !== selectedGraph.entityName) {
        next = { ...next, selectedName: selectedGraph.entityName };
      }
      if (prev.lookupKeys.length === 1 && !prev.lookupKeys[0].fieldPath && selectedGraph.lookupCandidates[0]) {
        next = {
          ...next,
          lookupKeys: [{ fieldPath: selectedGraph.lookupCandidates[0], value: prev.lookupKeys[0].value }]
        };
      }
      return next;
    });
  }, [selectedGraph, patchViewState]);

  const actions = useDataGraphActions({
    projectId,
    orgKey,
    isProdOrg,
    dataspace,
    selectedGraph,
    viewState,
    patchViewState,
    queuePendingPreset,
    clearPendingHistoryReplay: historyController.clearPendingReplay,
    setStatusNotice,
    onSwitchDataspace,
    rpcCall,
    onWorkbenchChanged,
    onError
  });
  invalidateFetchRef.current = actions.invalidateInFlightFetch;

  const previewUrl = useGraphQueryPreview(selectedGraph, apiVersion, dataspace, viewState);

  const handleMarkGraphType = (graph: DataGraphSummary, nextType: DataGraphType) => {
    const overrideKey = `${contextKey}::${graph.apiName}`;
    setTypeOverrides((prev) => {
      const next = { ...prev, [overrideKey]: nextType };
      writeGraphTypeOverrides(next);
      return next;
    });
    setStatusNotice(`Marked "${graph.entityName}" as ${nextType === 'real-time' ? 'Real-Time' : 'Standard'}.`);
  };

  const handleSidebarDelta = (deltaPx: number) => {
    const containerWidth = workspaceRef.current?.getBoundingClientRect().width ?? 0;
    const dynamicMax = containerWidth > 0 ? Math.min(MAX_SIDEBAR_WIDTH, Math.floor(containerWidth * 0.6)) : MAX_SIDEBAR_WIDTH;
    setSidebarWidth((prev) => clampNumber(prev + deltaPx, MIN_SIDEBAR_WIDTH, Math.max(MIN_SIDEBAR_WIDTH, dynamicMax)));
  };

  return (
    <div className="d360-workspace" ref={workspaceRef}>
      <GraphCatalogSidebar
        sidebarWidth={sidebarWidth}
        orgKey={orgKey}
        dataspace={dataspace}
        dataspacePrefix={dataspacePrefix}
        graphsLoading={graphsLoading}
        resolvedGraphs={resolvedGraphs}
        filteredGraphs={filteredGraphs}
        selectedGraph={selectedGraph}
        typeFilter={viewState.typeFilter}
        realTimeCount={realTimeCount}
        standardCount={resolvedGraphs.length - realTimeCount}
        onRefreshGraphs={onRefreshGraphs}
        onTypeFilterChange={(typeFilter) => patchViewState({ typeFilter })}
        onSelectGraph={(g) =>
          patchViewState((prev) =>
            g.entityName !== selectedGraph?.entityName
              ? {
                  ...prev,
                  selectedName: g.entityName,
                  activePresetId: null,
                  lookupKeys: [{ fieldPath: g.lookupCandidates[0] ?? '', value: '' }]
                }
              : { ...prev, selectedName: g.entityName }
          )
        }
        onPickNodeKey={(fp) =>
          patchViewState((prev) => ({
            ...prev,
            mode: 'lookup',
            lookupKeys: [{ fieldPath: fp, value: prev.lookupKeys[0]?.value ?? '' }, ...prev.lookupKeys.slice(1)]
          }))
        }
      />

      <ResizeHandle
        orientation="vertical"
        ariaLabel="Resize Data Graphs sidebar width"
        valueNow={sidebarWidth}
        valueMin={MIN_SIDEBAR_WIDTH}
        valueMax={MAX_SIDEBAR_WIDTH}
        step={16}
        onDelta={handleSidebarDelta}
        onStep={handleSidebarDelta}
        onReset={() => setSidebarWidth(DEFAULT_SIDEBAR_WIDTH)}
      />

      <div className="d360-main">
        <GraphQueryBuilder
          orgKey={orgKey}
          dataspace={dataspace}
          selectedGraph={selectedGraph}
          viewState={viewState}
          fetching={actions.fetching}
          previewUrl={previewUrl}
          lookupCatalog={lookupCatalog}
          visiblePresets={showAllSpacePresets ? presets : spacePresets}
          totalPresetCount={presets.length}
          showAllSpacePresets={showAllSpacePresets}
          historyOpen={historyController.historyOpen}
          spaceHistoryCount={historyController.spaceHistoryCount}
          onPatchViewState={patchViewState}
          onMarkGraphType={handleMarkGraphType}
          onFetch={() => void actions.executeFetch()}
          onRefreshGraph={() => void actions.handleRefreshGraph()}
          onToggleHistory={() => historyController.setHistoryOpen((prev) => !prev)}
          onToggleAllSpacePresets={setShowAllSpacePresets}
          onSavePreset={actions.handleSavePreset}
          onApplyPreset={actions.applyPreset}
          onDeletePreset={actions.handleDeletePreset}
        />

        <GraphPayloadViewer
          result={viewState.result}
          statusNotice={statusNotice}
          onClear={() => patchViewState({ result: null })}
        />
      </div>

      {historyController.historyOpen && (
        <>
          <ResizeHandle
            orientation="vertical"
            ariaLabel="Resize Data Graph History drawer width"
            valueNow={historyController.drawerWidth}
            valueMin={MIN_HISTORY_DRAWER_WIDTH}
            valueMax={MAX_HISTORY_DRAWER_WIDTH}
            step={16}
            onDelta={historyController.handleDrawerDelta}
            onStep={historyController.handleDrawerDelta}
            onReset={() => historyController.setDrawerWidth(DEFAULT_HISTORY_DRAWER_WIDTH)}
          />
          <GraphHistoryDrawer
            width={historyController.drawerWidth}
            activeDataspace={dataspace}
            showAllSpaces={historyController.showAllSpaceHistory}
            onToggleAllSpaces={historyController.setShowAllSpaceHistory}
            history={historyController.visibleHistory}
            totalHistoryCount={historyController.orgHistoryCount}
            onClose={() => historyController.setHistoryOpen(false)}
            onLoadHistory={historyController.handleLoadHistory}
          />
        </>
      )}
    </div>
  );
}
