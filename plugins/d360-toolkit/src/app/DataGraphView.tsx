import { useEffect, useLayoutEffect, useMemo, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import {
  buildDataGraphQueryPath,
  diffJsonSnapshots,
  type DiffKind
} from '../shared/d360-utils.ts';
import {
  RT_PAYLOAD_LIMIT_BYTES,
  WATCH_AUTO_PAUSE_MS,
  type DataGraphLookupKey,
  type DataGraphNode,
  type DataGraphPresetRecord,
  type DataGraphQueryResult,
  type DataGraphSummary
} from '../shared/types.ts';

export interface DataGraphViewProps {
  projectId: string;
  orgKey: string | null;
  isProdOrg: boolean;
  dataspace: string;
  apiVersion: string;
  graphs: DataGraphSummary[];
  graphsLoading: boolean;
  presets: DataGraphPresetRecord[];
  initialRecordId?: string | null;
  onRefreshGraphs: () => void;
  rpcCall: <T = unknown>(method: string, args?: Record<string, unknown>) => Promise<T>;
  onWorkbenchChanged: () => void;
  onError: (msg: string | null) => void;
}

interface FlatJsonLine {
  depth: number;
  key: string;
  path: string;
  value: unknown;
  isBranch: boolean;
  diff?: DiffKind;
}

function flattenPayloadForView(
  payload: unknown,
  diffs: Map<string, DiffKind>,
  diffOnly: boolean,
  search: string
): FlatJsonLine[] {
  const lines: FlatJsonLine[] = [];
  const q = search.trim().toLowerCase();

  const hasDescendantDiff = (prefix: string): boolean => {
    for (const k of diffs.keys()) {
      if (k.startsWith(`${prefix}.`) || k.startsWith(`${prefix}[`)) return true;
    }
    return false;
  };

  function walk(node: unknown, path: string, depth: number): void {
    if (Array.isArray(node)) {
      node.forEach((item, idx) => {
        const p = `${path}[${idx}]`;
        const diff = diffs.get(p);
        const isBranch = item !== null && typeof item === 'object';
        if (!diffOnly || diff || hasDescendantDiff(p)) {
          if (!q || p.toLowerCase().includes(q) || (!isBranch && String(item).toLowerCase().includes(q)) || isBranch) {
            lines.push({ depth, key: `[${idx}]`, path: p, value: isBranch ? '{…}' : item, isBranch, diff });
          }
        }
        if (isBranch) walk(item, p, depth + 1);
      });
      return;
    }
    if (node && typeof node === 'object') {
      for (const [k, v] of Object.entries(node as Record<string, unknown>)) {
        const p = path ? `${path}.${k}` : k;
        const diff = diffs.get(p);
        const isBranch = v !== null && typeof v === 'object';
        if (diffOnly && !diff && !hasDescendantDiff(p)) continue;
        if (q && !isBranch && !p.toLowerCase().includes(q) && !String(v).toLowerCase().includes(q)) continue;
        lines.push({
          depth,
          key: k,
          path: p,
          value: isBranch ? (Array.isArray(v) ? `[${v.length} items]` : '{…}') : v,
          isBranch,
          diff
        });
        if (isBranch) walk(v, p, depth + 1);
      }
    }
  }

  walk(payload, '', 0);
  return lines;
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
    apiVersion,
    graphs,
    graphsLoading,
    presets,
    initialRecordId,
    onRefreshGraphs,
    rpcCall,
    onWorkbenchChanged,
    onError
  } = props;

  const [typeFilter, setTypeFilter] = useState<'all' | 'real-time' | 'standard'>('all');
  const [selectedName, setSelectedName] = useState<string>('');
  const [mode, setMode] = useState<'lookup' | 'id'>('lookup');
  const [recordId, setRecordId] = useState('');
  const [lookupKeys, setLookupKeys] = useState<DataGraphLookupKey[]>([
    { fieldPath: '', value: '' }
  ]);
  const [fieldsProj, setFieldsProj] = useState('');
  const [filtersProj, setFiltersProj] = useState('');
  const [live, setLive] = useState(false);
  const [noCache, setNoCache] = useState(true);
  const [presetName, setPresetName] = useState('');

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

  const filteredGraphs = useMemo(
    () => graphs.filter((g) => typeFilter === 'all' || g.type === typeFilter),
    [graphs, typeFilter]
  );

  const selectedGraph = useMemo(
    () => graphs.find((g) => g.entityName === selectedName) ?? graphs[0] ?? null,
    [graphs, selectedName]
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
    fetchInFlightRef.current = true;
    setFetching(true);
    onError(null);
    try {
      const res = await rpcCall<DataGraphQueryResult>('graphs.query', {
        orgKey,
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
      const nextPayload = res.records.length === 1 ? res.records[0] : res.records;
      if (computeDiff && prevRecordsRef.current !== undefined) {
        setDiffMap(diffJsonSnapshots(prevRecordsRef.current, nextPayload));
      } else if (!computeDiff) {
        setDiffMap(new Map());
      }
      prevRecordsRef.current = nextPayload;
      setResult(res);
    } catch (err) {
      onError(err instanceof Error ? err.message : String(err));
      stopWatch();
    } finally {
      fetchInFlightRef.current = false;
      setFetching(false);
    }
  };

  useLayoutEffect(() => {
    executeFetchRef.current = executeFetch;
  });

  const stopWatch = () => {
    if (watchTimerRef.current) {
      clearInterval(watchTimerRef.current);
      watchTimerRef.current = null;
    }
    setWatching(false);
  };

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
    setStatusNotice(`Watching every ${watchIntervalMs / 1000}s (auto-pauses after 5m).`);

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

  const handleSavePreset = async () => {
    if (!selectedGraph) return;
    try {
      await rpcCall('graphs.presets.save', {
        projectId,
        name: presetName.trim() || `${selectedGraph.entityName} lookup`,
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
      setPresetName('');
      setStatusNotice('Saved Data Graph lookup preset.');
      onWorkbenchChanged();
    } catch (err) {
      onError(err instanceof Error ? err.message : String(err));
    }
  };

  const applyPreset = (p: DataGraphPresetRecord) => {
    setSelectedName(p.graphEntityName);
    setMode(p.mode);
    setRecordId(p.recordId ?? '');
    setLookupKeys(p.lookupKeys.length > 0 ? p.lookupKeys : [{ fieldPath: '', value: '' }]);
    setFieldsProj(p.fields ?? '');
    setFiltersProj(p.filters ?? '');
    setLive(Boolean(p.live));
    setNoCache(p.noCache !== false);
  };

  return (
    <div className="d360-workspace">
      {/* Data Graph Catalog Sidebar */}
      <aside className="d360-sidebar">
        <div className="d360-sidebar-head">
          <div className="d360-row-between">
            <span className="d360-section-label">Data Graphs ({graphs.length})</span>
            <button className="d360-btn d360-btn-sm" onClick={onRefreshGraphs} disabled={!orgKey || graphsLoading}>
              {graphsLoading ? 'Loading…' : '↻ Sync'}
            </button>
          </div>
          <div className="d360-pills">
            {(['all', 'real-time', 'standard'] as const).map((f) => (
              <button
                key={f}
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
              {!orgKey ? 'Select an org to load Data Graphs.' : 'No Data Graphs found in this dataspace.'}
            </div>
          ) : (
            filteredGraphs.map((g) => (
              <div
                key={g.apiName}
                className={`d360-dg-card ${selectedGraph?.entityName === g.entityName ? 'selected' : ''}`}
                onClick={() => {
                  stopWatch();
                  setSelectedName(g.entityName);
                }}
              >
                <div className="d360-row-between">
                  <strong style={{ fontFamily: 'var(--d360-mono)', fontSize: 12 }}>{g.entityName}</strong>
                  {g.type === 'real-time' ? (
                    <span className="d360-badge d360-badge-rt">
                      <span className="d360-pulse" /> RT
                    </span>
                  ) : (
                    <span className="d360-badge d360-badge-std">STD</span>
                  )}
                </div>
                <div className="d360-row-between" style={{ fontSize: 11, opacity: 0.7, marginTop: 4 }}>
                  <span>{g.primaryObjectName}</span>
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

      {/* Builder + Live Watch Viewer */}
      <div className="d360-main">
        <div className="d360-dg-builder">
          <div className="d360-row-between" style={{ flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <strong style={{ fontFamily: 'var(--d360-mono)', fontSize: 14 }}>
                {selectedGraph?.entityName ?? 'No Data Graph Selected'}
              </strong>
              {selectedGraph && (
                <span className={`d360-badge ${selectedGraph.type === 'real-time' ? 'd360-badge-rt' : 'd360-badge-std'}`}>
                  {selectedGraph.type === 'real-time' ? 'REAL-TIME' : 'STANDARD'}
                </span>
              )}
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
              <button
                className={`d360-pill ${mode === 'lookup' ? 'active' : ''}`}
                onClick={() => setMode('lookup')}
              >
                Lookup Keys
              </button>
              <button
                className={`d360-pill ${mode === 'id' ? 'active' : ''}`}
                onClick={() => setMode('id')}
              >
                Primary Key ID
              </button>
              <button
                className="d360-btn d360-btn-primary"
                disabled={!selectedGraph || !orgKey || fetching}
                onClick={() => void executeFetch(false)}
              >
                {fetching ? 'Fetching…' : 'Fetch Graph'}
              </button>
              <button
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
                className="d360-btn"
                disabled={!selectedGraph || !orgKey}
                onClick={() => void handleRefreshGraph()}
              >
                ↻ Refresh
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
            <GraphLookupForm
              lookupKeys={lookupKeys}
              setLookupKeys={setLookupKeys}
              selectedGraph={selectedGraph}
              presetName={presetName}
              setPresetName={setPresetName}
              handleSavePreset={handleSavePreset}
              presets={presets}
              applyPreset={applyPreset}
            />
          )}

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

        <GraphPayload
          result={result}
          diffMap={diffMap}
          watching={watching}
          watchRemainingSec={watchRemainingSec}
          statusNotice={statusNotice}
        />
      </div>
    </div>
  );
}

function GraphLookupForm({ lookupKeys, setLookupKeys, selectedGraph, presetName, setPresetName, handleSavePreset, presets, applyPreset }: {
  lookupKeys: DataGraphLookupKey[];
  setLookupKeys: Dispatch<SetStateAction<DataGraphLookupKey[]>>;
  selectedGraph: DataGraphSummary | null;
  presetName: string;
  setPresetName: (name: string) => void;
  handleSavePreset: () => Promise<void>;
  presets: DataGraphPresetRecord[];
  applyPreset: (preset: DataGraphPresetRecord) => void;
}) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      {lookupKeys.map((lk, idx) => (
        <div key={idx} style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          <input
            className="d360-input"
            list="d360-lookup-candidates"
            style={{ width: 320, fontFamily: 'var(--d360-mono)' }}
            value={lk.fieldPath}
            onChange={(e) =>
              setLookupKeys((prev) => prev.map((x, i) => (i === idx ? { ...x, fieldPath: e.target.value } : x)))
            }
            placeholder="DMO__dlm.field__c"
          />
          <span>=</span>
          <input
            className="d360-input"
            style={{ flex: 1, fontFamily: 'var(--d360-mono)' }}
            value={lk.value}
            onChange={(e) =>
              setLookupKeys((prev) => prev.map((x, i) => (i === idx ? { ...x, value: e.target.value } : x)))
            }
            placeholder="Lookup value..."
          />
          {lookupKeys.length > 1 && (
            <button
              className="d360-btn d360-btn-sm"
              onClick={() => setLookupKeys((prev) => prev.filter((_, i) => i !== idx))}
            >
              ×
            </button>
          )}
        </div>
      ))}
      <datalist id="d360-lookup-candidates">
        {(selectedGraph?.lookupCandidates ?? []).map((c) => (
          <option key={c} value={c} />
        ))}
      </datalist>
      <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
        <button
          className="d360-btn d360-btn-sm"
          onClick={() => setLookupKeys((prev) => [...prev, { fieldPath: '', value: '' }])}
        >
          + AND Key
        </button>
        <input
          className="d360-input"
          style={{ width: 180 }}
          value={presetName}
          onChange={(e) => setPresetName(e.target.value)}
          placeholder="Preset name..."
        />
        <button className="d360-btn d360-btn-sm" onClick={() => void handleSavePreset()} disabled={!selectedGraph}>
          ★ Save Preset
        </button>
        {presets.length > 0 && (
          <select
            className="d360-input"
            defaultValue=""
            onChange={(e) => {
              const found = presets.find((p) => p.id === e.target.value);
              if (found) applyPreset(found);
            }}
          >
            <option value="">Load Preset ({presets.length})…</option>
            {presets.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        )}
      </div>
    </div>
  );
}

function GraphPayload({ result, diffMap, watching, watchRemainingSec, statusNotice }: {
  result: DataGraphQueryResult | null;
  diffMap: Map<string, DiffKind>;
  watching: boolean;
  watchRemainingSec: number;
  statusNotice: string | null;
}) {
  const [payloadView, setPayloadView] = useState<'tree' | 'diff' | 'raw'>('tree');
  const [jsonSearch, setJsonSearch] = useState('');

  const activePayload = result ? (result.records.length === 1 ? result.records[0] : result.records) : null;
  const flatLines = useMemo(
    () => (activePayload !== null ? flattenPayloadForView(activePayload, diffMap, payloadView === 'diff', jsonSearch) : []),
    [activePayload, diffMap, payloadView, jsonSearch]
  );

  const sizeKb = result ? (result.byteLength / 1024).toFixed(1) : '0.0';
  const sizePct = result ? Math.min(100, (result.byteLength / RT_PAYLOAD_LIMIT_BYTES) * 100) : 0;

  return (
    <>
      <div className="d360-telemetry">
        <div style={{ display: 'flex', gap: 14, alignItems: 'center', flexWrap: 'wrap' }}>
          <span>
            Latency: <strong>{result ? `${result.latencyMs} ms` : '—'}</strong>
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            Payload: <strong>{sizeKb} KB / 200 KB RT</strong>
            <span className="d360-meter">
              <span className="d360-meter-fill" style={{ width: `${sizePct}%` }} />
            </span>
          </span>
          {watching && (
            <span className="d360-badge d360-badge-rt">
              WATCHING · auto-pause {Math.floor(watchRemainingSec / 60)}:
              {String(watchRemainingSec % 60).padStart(2, '0')}
            </span>
          )}
          {diffMap.size > 0 && (
            <span className="d360-badge d360-badge-prod">{diffMap.size} live changes</span>
          )}
          {statusNotice && <span style={{ opacity: 0.8 }}>{statusNotice}</span>}
        </div>

        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          <input
            className="d360-input"
            style={{ width: 170 }}
            value={jsonSearch}
            onChange={(e) => setJsonSearch(e.target.value)}
            placeholder="Search payload..."
          />
          {(['tree', 'diff', 'raw'] as const).map((v) => (
            <button
              key={v}
              className={`d360-pill ${payloadView === v ? 'active' : ''}`}
              onClick={() => setPayloadView(v)}
            >
              {v === 'tree' ? 'JSON Tree' : v === 'diff' ? 'Diff Only' : 'Raw JSON'}
            </button>
          ))}
        </div>
      </div>

      {result && result.warnings.length > 0 && (
        <div className="d360-prod-strip">
          <span>{result.warnings.join(' · ')}</span>
        </div>
      )}

      <div className="d360-payload">
        {!result ? (
          <div className="d360-empty">
            Enter a lookup key or Primary Key ID and click <strong>Fetch Graph</strong> (or{' '}
            <strong>Live Watch</strong> for Real-Time streaming inspection).
          </div>
        ) : payloadView === 'raw' ? (
          <pre style={{ margin: 0, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
            {JSON.stringify(activePayload, null, 2)}
          </pre>
        ) : flatLines.length === 0 ? (
          <div className="d360-empty">
            {payloadView === 'diff'
              ? 'No changes detected yet between polls.'
              : 'No payload fields matched your filter.'}
          </div>
        ) : (
          flatLines.map((line) => (
            <div
              key={line.path}
              className={`d360-json-line ${line.diff ?? ''}`}
              style={{ paddingLeft: line.depth * 16 + 6 }}
            >
              <span style={{ color: 'var(--d360-accent)' }}>{line.key}</span>
              <span style={{ opacity: 0.6 }}>:</span>
              <span>{line.isBranch ? String(line.value) : JSON.stringify(line.value)}</span>
              {line.diff && (
                <span className={`d360-badge ${line.diff === 'added' ? 'd360-badge-rt' : 'd360-badge-prod'}`}>
                  {line.diff}
                </span>
              )}
            </div>
          ))
        )}
      </div>
    </>
  );
}
