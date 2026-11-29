import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  buildDataGraphQueryPath,
  diffJsonSnapshots,
  type DiffKind
} from '../shared/d360-utils.ts';
import {
  DEFAULT_DATASPACE,
  WATCH_AUTO_PAUSE_MS,
  type D360ObjectSummary,
  type DataGraphHistoryRecord,
  type DataGraphLookupKey,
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
import { buildGraphLookupCatalog, LookupKeyRow } from './LookupKeyCombo.tsx';
import { ResizeHandle } from './ResizeHandle.tsx';
import {
  clampNumber,
  DEFAULT_SIDEBAR_WIDTH,
  MAX_SIDEBAR_WIDTH,
  MIN_SIDEBAR_WIDTH
} from './ui-utils.ts';

export const GRAPH_TYPE_OVERRIDES_STORAGE_KEY = 'd360-toolkit:graph-type-overrides';
const DEFAULT_DRAWER_WIDTH = 300;
const MIN_DRAWER_WIDTH = 220;
const MAX_DRAWER_WIDTH = 520;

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
  initialRecordId?: string | null;
  sidebarWidth?: number;
  onSidebarWidthChange?: (updater: number | ((prev: number) => number)) => void;
  onRefreshGraphs: () => void;
  onSwitchDataspace: (nextDs: string, notice?: string) => Promise<void>;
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

export function DataGraphView(props: DataGraphViewProps) {
  const {
    projectId,
    orgKey,
    isProdOrg,
    dataspace,
    dataspacePrefix,
    apiVersion,
    graphs,
    graphsLoading,
    catalog = null,
    presets,
    history = [],
    initialRecordId,
    onRefreshGraphs,
    onSwitchDataspace,
    rpcCall,
    onWorkbenchChanged,
    onError
  } = props;

  const [localSidebarWidth, setLocalSidebarWidth] = useState(DEFAULT_SIDEBAR_WIDTH);
  const sidebarWidth = props.sidebarWidth ?? localSidebarWidth;
  const setSidebarWidth = props.onSidebarWidthChange ?? setLocalSidebarWidth;
  const [drawerWidth, setDrawerWidth] = useState(DEFAULT_DRAWER_WIDTH);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [showAllSpaceHistory, setShowAllSpaceHistory] = useState(false);
  const workspaceRef = useRef<HTMLDivElement | null>(null);

  const [typeOverrides, setTypeOverrides] = useState<Record<string, DataGraphType>>(() => readGraphTypeOverrides());
  const [typeFilter, setTypeFilter] = useState<'all' | 'real-time' | 'standard'>('all');
  const [selectedName, setSelectedName] = useState<string>('');
  const [mode, setMode] = useState<'lookup' | 'id'>('lookup');
  const [recordId, setRecordId] = useState('');
  const [lookupKeys, setLookupKeys] = useState<DataGraphLookupKey[]>([{ fieldPath: '', value: '' }]);
  const [fieldsProj, setFieldsProj] = useState('');
  const [filtersProj, setFiltersProj] = useState('');
  const [live, setLive] = useState(false);
  const [noCache, setNoCache] = useState(true);
  const [presetName, setPresetName] = useState('');
  const [activePresetId, setActivePresetId] = useState<string | null>(null);
  const [showAllSpacePresets, setShowAllSpacePresets] = useState(false);

  const [fetching, setFetching] = useState(false);
  const [result, setResult] = useState<DataGraphQueryResult | null>(null);
  const [diffMap, setDiffMap] = useState<Map<string, DiffKind>>(new Map());
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const [watching, setWatching] = useState(false);
  const [watchIntervalMs, setWatchIntervalMs] = useState(2000);
  const [watchRemainingSec, setWatchRemainingSec] = useState(WATCH_AUTO_PAUSE_MS / 1000);

  const prevRecordsRef = useRef<unknown>(undefined);
  const watchTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const fetchInFlightRef = useRef(false);
  const executeFetchRef = useRef<((computeDiff: boolean) => Promise<void>) | null>(null);
  const watchDeadlineRef = useRef<number>(0);
  const pendingPresetRef = useRef<DataGraphPresetRecord | null>(null);
  const pendingHistoryRef = useRef<DataGraphHistoryRecord | null>(null);

  const contextKey = `${orgKey ?? ''}::${dataspace}`;
  const activeContextRef = useRef(contextKey);
  activeContextRef.current = contextKey;

  const stopWatch = () => {
    if (watchTimerRef.current) {
      clearInterval(watchTimerRef.current);
      watchTimerRef.current = null;
    }
    setWatching(false);
  };

  const applyPresetValues = (p: DataGraphPresetRecord) => {
    setSelectedName(p.graphEntityName);
    setMode(p.mode);
    setRecordId(p.recordId ?? '');
    setLookupKeys(p.lookupKeys.length > 0 ? p.lookupKeys : [{ fieldPath: '', value: '' }]);
    setFieldsProj(p.fields ?? '');
    setFiltersProj(p.filters ?? '');
    setLive(Boolean(p.live));
    setNoCache(p.noCache !== false);
    setActivePresetId(p.id);
    setPresetName(p.name);
    setStatusNotice(`Loaded preset "${p.name}".`);
  };

  const applyHistoryValues = (h: DataGraphHistoryRecord) => {
    stopWatch();
    setSelectedName(h.graphEntityName);
    setMode(h.mode);
    setRecordId(h.recordId ?? '');
    setLookupKeys(h.lookupKeys.length > 0 ? h.lookupKeys : [{ fieldPath: '', value: '' }]);
    setFieldsProj(h.fields ?? '');
    setFiltersProj(h.filters ?? '');
    setLive(Boolean(h.live));
    setNoCache(h.noCache !== false);
    setActivePresetId(null);
    setPresetName('');
    setStatusNotice(`Loaded history query for "${h.graphEntityName}".`);
  };

  // Stop Live Watch and reset selected graph / payload when switching org or Data Space.
  const prevContextRef = useRef(contextKey);
  useEffect(() => {
    if (prevContextRef.current !== contextKey) {
      prevContextRef.current = contextKey;
      const wasWatching = Boolean(watchTimerRef.current);
      stopWatch();
      fetchInFlightRef.current = false;
      setFetching(false);
      setResult(null);
      setDiffMap(new Map());
      prevRecordsRef.current = undefined;
      if (wasWatching) {
        setStatusNotice(`Live Watch stopped after switching to Data Space "${dataspace}".`);
      } else {
        setStatusNotice(null);
      }
      const pendingPreset = pendingPresetRef.current;
      const pendingHistory = pendingHistoryRef.current;
      if (pendingPreset && (pendingPreset.dataspace || DEFAULT_DATASPACE) === dataspace) {
        pendingPresetRef.current = null;
        applyPresetValues(pendingPreset);
      } else if (pendingHistory && (pendingHistory.dataspace || DEFAULT_DATASPACE) === dataspace) {
        pendingHistoryRef.current = null;
        applyHistoryValues(pendingHistory);
      } else {
        setSelectedName('');
        setActivePresetId(null);
        setLookupKeys([{ fieldPath: '', value: '' }]);
      }
    }
  }, [contextKey, dataspace]);

  const resolvedGraphs = useMemo(
    () =>
      graphs.map((g) => {
        const overrideKey = `${contextKey}::${g.apiName}`;
        const overrideType = typeOverrides[overrideKey];
        return overrideType ? { ...g, type: overrideType } : g;
      }),
    [graphs, contextKey, typeOverrides]
  );

  const realTimeCount = useMemo(
    () => resolvedGraphs.filter((g) => g.type === 'real-time').length,
    [resolvedGraphs]
  );
  const standardCount = resolvedGraphs.length - realTimeCount;

  const spacePresets = useMemo(
    () => presets.filter((p) => (p.dataspace || DEFAULT_DATASPACE) === dataspace),
    [presets, dataspace]
  );

  const visiblePresets = showAllSpacePresets ? presets : spacePresets;

  const spaceHistory = useMemo(
    () => history.filter((h) => (h.dataspace || DEFAULT_DATASPACE) === dataspace),
    [history, dataspace]
  );

  const visibleHistory = showAllSpaceHistory ? history : spaceHistory;

  const filteredGraphs = useMemo(
    () => resolvedGraphs.filter((g) => typeFilter === 'all' || g.type === typeFilter),
    [resolvedGraphs, typeFilter]
  );

  const selectedGraph = useMemo(
    () => resolvedGraphs.find((g) => g.entityName === selectedName) ?? resolvedGraphs[0] ?? null,
    [resolvedGraphs, selectedName]
  );

  const lookupCatalog = useMemo(
    () => buildGraphLookupCatalog(selectedGraph, catalog),
    [selectedGraph, catalog]
  );

  useEffect(() => {
    if (selectedGraph && selectedName !== selectedGraph.entityName) {
      setSelectedName(selectedGraph.entityName);
    }
    if (selectedGraph?.type === 'real-time' && live) {
      setLive(false);
    }
    if (selectedGraph && lookupKeys.length === 1 && !lookupKeys[0].fieldPath && selectedGraph.lookupCandidates[0]) {
      setLookupKeys([{ fieldPath: selectedGraph.lookupCandidates[0], value: lookupKeys[0].value }]);
    }
  }, [selectedGraph]);

  useEffect(() => {
    if (initialRecordId) {
      setMode('id');
      setRecordId(initialRecordId);
    }
  }, [initialRecordId]);

  useEffect(() => {
    return () => {
      if (watchTimerRef.current) clearInterval(watchTimerRef.current);
    };
  }, []);

  const handleMarkGraphType = (graph: DataGraphSummary, nextType: DataGraphType) => {
    const overrideKey = `${contextKey}::${graph.apiName}`;
    setTypeOverrides((prev) => {
      const next = { ...prev, [overrideKey]: nextType };
      writeGraphTypeOverrides(next);
      return next;
    });
    if (nextType === 'real-time' && live) {
      setLive(false);
    }
    setStatusNotice(
      `Marked "${graph.entityName}" as ${nextType === 'real-time' ? 'Real-Time' : 'Standard'}.`
    );
  };

  const handleSidebarDelta = (deltaPx: number) => {
    const containerWidth = workspaceRef.current?.getBoundingClientRect().width ?? 0;
    const dynamicMax = containerWidth > 0 ? Math.min(MAX_SIDEBAR_WIDTH, Math.floor(containerWidth * 0.6)) : MAX_SIDEBAR_WIDTH;
    const upperBound = Math.max(MIN_SIDEBAR_WIDTH, dynamicMax);
    setSidebarWidth((prev) => clampNumber(prev + deltaPx, MIN_SIDEBAR_WIDTH, upperBound));
  };

  const handleDrawerDelta = (deltaPx: number) => {
    const containerWidth = workspaceRef.current?.getBoundingClientRect().width ?? 0;
    const dynamicMax = containerWidth > 0 ? Math.min(MAX_DRAWER_WIDTH, Math.floor(containerWidth * 0.45)) : MAX_DRAWER_WIDTH;
    const upperBound = Math.max(MIN_DRAWER_WIDTH, dynamicMax);
    setDrawerWidth((prev) => clampNumber(prev - deltaPx, MIN_DRAWER_WIDTH, upperBound));
  };

  const previewUrl = useMemo(() => {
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

  const executeFetch = async (computeDiff: boolean) => {
    if (!orgKey || !selectedGraph || fetchInFlightRef.current) return;
    if (
      live &&
      isProdOrg &&
      !computeDiff &&
      !confirmProdAction('live=true bypasses the materialized Data Graph and consumes extra Data 360 credits on a Prod org. Continue?')
    ) {
      return;
    }
    const fetchContext = `${orgKey}::${dataspace}`;
    const shouldRecordHistory = !computeDiff;
    fetchInFlightRef.current = true;
    setFetching(true);
    onError(null);
    try {
      const res = await rpcCall<DataGraphQueryResult>('graphs.query', {
        orgKey,
        projectId,
        recordHistory: shouldRecordHistory,
        graphEntityName: selectedGraph.entityName,
        graphType: selectedGraph.type,
        dataspace,
        mode,
        recordId: mode === 'id' ? recordId : undefined,
        lookupKeys: mode === 'lookup' ? lookupKeys : undefined,
        fields: fieldsProj || undefined,
        filters: filtersProj || undefined,
        live,
        noCache
      });
      if (activeContextRef.current !== fetchContext) return;
      const nextPayload = res.records.length === 1 ? res.records[0] : res.records;
      if (computeDiff && prevRecordsRef.current !== undefined) {
        setDiffMap(diffJsonSnapshots(prevRecordsRef.current, nextPayload));
      } else if (!computeDiff) {
        setDiffMap(new Map());
      }
      prevRecordsRef.current = nextPayload;
      setResult(res);
      if (shouldRecordHistory) {
        onWorkbenchChanged();
      }
    } catch (err) {
      if (activeContextRef.current !== fetchContext) return;
      onError(err instanceof Error ? err.message : String(err));
      stopWatch();
      if (shouldRecordHistory) {
        onWorkbenchChanged();
      }
    } finally {
      if (activeContextRef.current === fetchContext) {
        fetchInFlightRef.current = false;
        setFetching(false);
      }
    }
  };

  useLayoutEffect(() => {
    executeFetchRef.current = executeFetch;
  });

  const toggleWatch = () => {
    if (watching) {
      stopWatch();
      setStatusNotice('Live Watch paused.');
      return;
    }
    if (!orgKey || !selectedGraph) return;
    if (
      live &&
      isProdOrg &&
      !confirmProdAction('live=true bypasses the materialized Data Graph and consumes extra Data 360 credits on every poll in a Prod org. Start Live Watch anyway?')
    ) {
      return;
    }
    watchDeadlineRef.current = Date.now() + WATCH_AUTO_PAUSE_MS;
    setWatchRemainingSec(Math.round(WATCH_AUTO_PAUSE_MS / 1000));
    setWatching(true);
    setStatusNotice(`Watching ${selectedGraph.entityName} in ${dataspace} every ${watchIntervalMs / 1000}s (auto-pauses after 5m).`);

    watchTimerRef.current = setInterval(() => {
      const remaining = Math.max(0, Math.round((watchDeadlineRef.current - Date.now()) / 1000));
      setWatchRemainingSec(remaining);
      if (remaining <= 0) {
        stopWatch();
        setStatusNotice('Live Watch auto-paused after 5 minutes to protect API limits.');
        return;
      }
      void executeFetchRef.current?.(true);
    }, watchIntervalMs);
    void executeFetch(true);
  };

  const handleToggleLive = (checked: boolean) => {
    if (
      checked &&
      watching &&
      isProdOrg &&
      !confirmProdAction('Enabling live=true while Live Watch is active consumes extra Data 360 credits on every poll in a Prod org. Enable anyway?')
    ) {
      return;
    }
    setLive(checked);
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

  const handleSavePreset = async (options?: { overwriteId?: string }) => {
    if (!selectedGraph) return;
    const finalName =
      presetName.trim() || buildSuggestedPresetName(selectedGraph, mode, recordId, lookupKeys);
    try {
      const saved = await rpcCall<DataGraphPresetRecord | null>('graphs.presets.save', {
        ...(options?.overwriteId ? { id: options.overwriteId } : {}),
        projectId,
        name: finalName,
        graphEntityName: selectedGraph.entityName,
        dataspace,
        mode,
        recordId: mode === 'id' ? recordId : undefined,
        lookupKeys,
        fields: fieldsProj || undefined,
        filters: filtersProj || undefined,
        live,
        noCache
      });
      if (saved?.id) {
        setActivePresetId(saved.id);
      }
      if (!options?.overwriteId) {
        setPresetName('');
      }
      setStatusNotice(
        options?.overwriteId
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
      await rpcCall('graphs.presets.delete', {
        projectId,
        presetId: preset.id
      });
      if (activePresetId === preset.id) {
        setActivePresetId(null);
        setPresetName('');
      }
      setStatusNotice(`Deleted preset "${preset.name}".`);
      onWorkbenchChanged();
    } catch (err) {
      onError(err instanceof Error ? err.message : String(err));
    }
  };

  const applyPreset = async (p: DataGraphPresetRecord) => {
    const presetSpace = p.dataspace || DEFAULT_DATASPACE;
    if (presetSpace !== dataspace) {
      pendingPresetRef.current = p;
      pendingHistoryRef.current = null;
      await onSwitchDataspace(
        presetSpace,
        `Switched Data Space to "${presetSpace}" to apply preset "${p.name}".`
      );
      return;
    }
    applyPresetValues(p);
  };

  const handleLoadHistory = async (entry: DataGraphHistoryRecord) => {
    const entrySpace = entry.dataspace || DEFAULT_DATASPACE;
    if (entrySpace !== dataspace) {
      pendingHistoryRef.current = entry;
      pendingPresetRef.current = null;
      await onSwitchDataspace(
        entrySpace,
        `Switched Data Space to "${entrySpace}" to load history query for "${entry.graphEntityName}".`
      );
      return;
    }
    applyHistoryValues(entry);
  };

  return (
    <div className="d360-workspace" ref={workspaceRef}>
      {/* Data Graph Catalog Sidebar */}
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
              onClick={onRefreshGraphs}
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
                onClick={() => setTypeFilter(f)}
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
                onClick={() => {
                  stopWatch();
                  setSelectedName(g.entityName);
                  if (g.entityName !== selectedGraph?.entityName) {
                    setActivePresetId(null);
                    setLookupKeys([{ fieldPath: g.lookupCandidates[0] ?? '', value: '' }]);
                  }
                }}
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
            <GraphNodeTree
              node={selectedGraph.rootNode}
              onPickKey={(fp) => {
                setMode('lookup');
                setLookupKeys((prev) => [{ fieldPath: fp, value: prev[0]?.value ?? '' }, ...prev.slice(1)]);
              }}
            />
          </div>
        )}
      </aside>

      <ResizeHandle
        orientation="vertical"
        ariaLabel="Resize Data Graphs sidebar width"
        valueNow={sidebarWidth}
        valueMin={MIN_SIDEBAR_WIDTH}
        valueMax={MAX_SIDEBAR_WIDTH}
        step={16}
        onDelta={handleSidebarDelta}
        onStep={(delta) => handleSidebarDelta(delta)}
        onReset={() => setSidebarWidth(DEFAULT_SIDEBAR_WIDTH)}
      />

      {/* Builder + Live Watch Viewer */}
      <div className="d360-main">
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
                    onClick={() => handleMarkGraphType(selectedGraph, 'standard')}
                  >
                    Standard
                  </button>
                  <button
                    type="button"
                    aria-label="Mark as Real-Time"
                    aria-pressed={selectedGraph.type === 'real-time'}
                    className={`d360-type-btn ${selectedGraph.type === 'real-time' ? 'active-rt' : ''}`}
                    onClick={() => handleMarkGraphType(selectedGraph, 'real-time')}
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
                onClick={() => setMode('lookup')}
              >
                Lookup Keys
              </button>
              <button
                type="button"
                className={`d360-pill ${mode === 'id' ? 'active' : ''}`}
                onClick={() => setMode('id')}
              >
                Primary Key ID
              </button>
              <button
                type="button"
                className="d360-btn d360-btn-primary"
                disabled={!selectedGraph || !orgKey || fetching}
                onClick={() => void executeFetch(false)}
              >
                {fetching ? 'Fetching…' : 'Fetch Graph'}
              </button>
              <button
                type="button"
                className={`d360-btn ${watching ? 'd360-btn-danger' : 'd360-btn-rt'}`}
                disabled={!selectedGraph || !orgKey}
                onClick={toggleWatch}
              >
                {watching ? '⏸ Pause Watch' : `◉ Live Watch (${watchIntervalMs / 1000}s)`}
              </button>
              <select
                className="d360-input"
                aria-label="Watch polling interval"
                value={watchIntervalMs}
                disabled={watching}
                onChange={(e) => setWatchIntervalMs(Number(e.target.value))}
              >
                <option value={2000}>2s</option>
                <option value={5000}>5s</option>
                <option value={10000}>10s</option>
                <option value={30000}>30s</option>
              </select>
              <button
                type="button"
                className="d360-btn"
                disabled={!selectedGraph || !orgKey}
                onClick={() => void handleRefreshGraph()}
              >
                ↻ Refresh
              </button>
              <button
                type="button"
                className={`d360-btn d360-btn-sm ${historyOpen ? 'd360-btn-primary' : ''}`}
                onClick={() => setHistoryOpen((prev) => !prev)}
              >
                ◷ History ({spaceHistory.length})
              </button>
            </div>
          </div>

          {mode === 'id' ? (
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                className="d360-input"
                style={{ flex: 1, fontFamily: 'var(--d360-mono)' }}
                value={recordId}
                onChange={(e) => setRecordId(e.target.value)}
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
                    setLookupKeys((prev) =>
                      prev.map((x, i) => (i === idx ? { ...x, fieldPath: nextFieldPath } : x))
                    )
                  }
                  onChangeValue={(nextValue) =>
                    setLookupKeys((prev) =>
                      prev.map((x, i) => (i === idx ? { ...x, value: nextValue } : x))
                    )
                  }
                  onRemove={() => setLookupKeys((prev) => prev.filter((_, i) => i !== idx))}
                />
              ))}
              <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                <button
                  type="button"
                  className="d360-btn d360-btn-sm"
                  onClick={() => setLookupKeys((prev) => [...prev, { fieldPath: '', value: '' }])}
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
            setPresetName={setPresetName}
            activePresetId={activePresetId}
            presets={visiblePresets}
            totalPresetCount={presets.length}
            showAllSpaces={showAllSpacePresets}
            onToggleAllSpaces={setShowAllSpacePresets}
            onSavePreset={handleSavePreset}
            onApplyPreset={applyPreset}
            onDeletePreset={handleDeletePreset}
            onClearActivePreset={() => {
              setActivePresetId(null);
              setPresetName('');
            }}
          />

          <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap', fontSize: 11.5 }}>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 5, opacity: selectedGraph?.type === 'real-time' ? 0.5 : 1 }}>
              <input
                type="checkbox"
                checked={live}
                disabled={selectedGraph?.type === 'real-time'}
                onChange={(e) => handleToggleLive(e.target.checked)}
              />
              <span>
                <code>live=true</code>{' '}
                {selectedGraph?.type === 'real-time' ? '(N/A on Real-Time graphs)' : '(higher credit cost)'}
              </span>
            </label>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <input type="checkbox" checked={noCache} onChange={(e) => setNoCache(e.target.checked)} />
              <code>noCache=true</code>
            </label>
            <input
              className="d360-input"
              style={{ flex: 1, minWidth: 160, fontFamily: 'var(--d360-mono)', fontSize: 11 }}
              value={fieldsProj}
              onChange={(e) => setFieldsProj(e.target.value)}
              placeholder="fields=[DMO.field1,DMO.field2]"
            />
            <input
              className="d360-input"
              style={{ flex: 1, minWidth: 160, fontFamily: 'var(--d360-mono)', fontSize: 11 }}
              value={filtersProj}
              onChange={(e) => setFiltersProj(e.target.value)}
              placeholder="filters=[DMO.field >= '2026-01-01']"
            />
          </div>

          {previewUrl && (
            <div style={{ fontFamily: 'var(--d360-mono)', fontSize: 11, opacity: 0.7, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {previewUrl}
            </div>
          )}
        </div>

        <GraphPayloadViewer
          result={result}
          diffMap={diffMap}
          watching={watching}
          watchRemainingSec={watchRemainingSec}
          statusNotice={statusNotice}
        />
      </div>

      {historyOpen && (
        <>
          <ResizeHandle
            orientation="vertical"
            ariaLabel="Resize Data Graph History drawer width"
            valueNow={drawerWidth}
            valueMin={MIN_DRAWER_WIDTH}
            valueMax={MAX_DRAWER_WIDTH}
            step={16}
            onDelta={handleDrawerDelta}
            onStep={(delta) => handleDrawerDelta(delta)}
            onReset={() => setDrawerWidth(DEFAULT_DRAWER_WIDTH)}
          />
          <GraphHistoryDrawer
            width={drawerWidth}
            activeDataspace={dataspace}
            showAllSpaces={showAllSpaceHistory}
            onToggleAllSpaces={setShowAllSpaceHistory}
            history={visibleHistory}
            totalHistoryCount={history.length}
            onClose={() => setHistoryOpen(false)}
            onLoadHistory={handleLoadHistory}
          />
        </>
      )}
    </div>
  );
}
