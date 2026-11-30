import { useEffect, useMemo, useRef, useState } from 'react';
import { buildStarterSql, isSystemD360Object } from '../shared/d360-utils.ts';
import {
  DEFAULT_DATASPACE,
  SCHEMA_GROUP_PAGE_SIZE,
  UI_SQL_PAGE_SIZE,
  type CatalogLoadProgress,
  type D360ObjectKind,
  type D360ObjectSummary,
  type QueryHistoryRecord,
  type SavedQueryRecord,
  type SchemaCatalog,
  type SqlExecutionResult,
  type SqlTabRecord
} from '../shared/types.ts';
import { SqlResultsTable } from './SqlResultsTable.tsx';
import { ResizeHandle } from './ResizeHandle.tsx';
import { SearchInput } from './SearchInput.tsx';
import { SqlEditor } from './SqlEditor.tsx';
import {
  clampNumber,
  copyTextToClipboard,
  DEFAULT_EDITOR_HEIGHT_PCT,
  DEFAULT_SIDEBAR_WIDTH,
  MAX_EDITOR_HEIGHT_PCT,
  MAX_SIDEBAR_WIDTH,
  MIN_EDITOR_HEIGHT_PCT,
  MIN_SIDEBAR_WIDTH,
  MIN_SPLIT_PANE_PX
} from './ui-utils.ts';

export interface SqlWorkbenchViewProps {
  projectId: string;
  orgKey: string | null;
  dataspace: string;
  dataspaceLabel: string;
  dataspacePrefix?: string;
  apiVersion: string;
  catalog: SchemaCatalog | null;
  catalogLoading: boolean;
  catalogProgress?: CatalogLoadProgress;
  showUnmappedDmos: boolean;
  onToggleUnmappedDmos: (next: boolean) => void;
  showSystemObjects?: boolean;
  onToggleSystemObjects?: (next: boolean) => void;
  onRefreshCatalog: () => void;
  onDescribeObject?: (objectName: string) => Promise<D360ObjectSummary | null | void>;
  schemaSearch?: string;
  onSchemaSearchChange?: (next: string) => void;
  schemaKindFilter?: 'all' | D360ObjectKind;
  onSchemaKindFilterChange?: (next: 'all' | D360ObjectKind) => void;
  expandedSchemaObj?: string | null;
  onExpandedSchemaObjChange?: (next: string | null) => void;
  sidebarWidth?: number;
  onSidebarWidthChange?: (updater: number | ((prev: number) => number)) => void;
  editorHeightPct?: number;
  onEditorHeightPctChange?: (updater: number | ((prev: number) => number)) => void;
  tabs: SqlTabRecord[];
  savedQueries: SavedQueryRecord[];
  history: QueryHistoryRecord[];
  rpcCall: <T = unknown>(method: string, args?: Record<string, unknown>) => Promise<T>;
  onWorkbenchChanged: () => void;
  onSwitchDataspace: (nextDs: string, notice?: string) => Promise<boolean | void>;
  onError: (msg: string | null) => void;
}

const POLL_DELAY_MS = 450;
const FALLBACK_SPLIT_HEIGHT_PX = 500;
const DEFAULT_DRAWER_WIDTH = 300;
const MIN_DRAWER_WIDTH = 220;
const MAX_DRAWER_WIDTH = 520;
const SKELETON_ROW_WIDTHS = ['78%', '64%', '86%', '70%', '58%', '82%'] as const;

function triggerTextDownload(filename: string, content: string, mime: string): void {
  if (typeof document === 'undefined' || typeof URL === 'undefined') return;
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function SqlWorkbenchView(props: SqlWorkbenchViewProps) {
  const {
    projectId,
    orgKey,
    dataspace,
    dataspaceLabel,
    dataspacePrefix,
    apiVersion,
    catalog,
    catalogLoading,
    catalogProgress,
    showUnmappedDmos,
    onToggleUnmappedDmos,
    onRefreshCatalog,
    onDescribeObject,
    tabs,
    savedQueries,
    history,
    rpcCall,
    onWorkbenchChanged,
    onSwitchDataspace,
    onError
  } = props;

  // Allow controlled lifted state from D360ProjectTab while retaining local fallbacks for standalone usage.
  const [localSchemaSearch, setLocalSchemaSearch] = useState('');
  const [localKindFilter, setLocalKindFilter] = useState<'all' | D360ObjectKind>('all');
  const [localShowSystemObjects, setLocalShowSystemObjects] = useState(false);
  const [localExpandedObj, setLocalExpandedObj] = useState<string | null>(null);
  const [localSidebarWidth, setLocalSidebarWidth] = useState(DEFAULT_SIDEBAR_WIDTH);
  const [localEditorHeightPct, setLocalEditorHeightPct] = useState(DEFAULT_EDITOR_HEIGHT_PCT);
  const [drawerWidth, setDrawerWidth] = useState(DEFAULT_DRAWER_WIDTH);

  const showSystemObjects = props.showSystemObjects ?? localShowSystemObjects;
  const setShowSystemObjects = props.onToggleSystemObjects ?? setLocalShowSystemObjects;
  const effectiveDataspacePrefix = dataspacePrefix ?? catalog?.dataspacePrefix;
  const visibleCatalog = useMemo<SchemaCatalog | null>(() => {
    if (!catalog || showSystemObjects) return catalog;
    return {
      ...catalog,
      objects: catalog.objects.filter((obj) => !isSystemD360Object(obj, effectiveDataspacePrefix))
    };
  }, [catalog, showSystemObjects, effectiveDataspacePrefix]);

  const schemaSearch = props.schemaSearch ?? localSchemaSearch;
  const setSchemaSearch = props.onSchemaSearchChange ?? setLocalSchemaSearch;
  const kindFilter = props.schemaKindFilter ?? localKindFilter;
  const setKindFilter = props.onSchemaKindFilterChange ?? setLocalKindFilter;
  const expandedObj = props.expandedSchemaObj !== undefined ? props.expandedSchemaObj : localExpandedObj;
  const setExpandedObj = props.onExpandedSchemaObjChange ?? setLocalExpandedObj;
  const sidebarWidth = props.sidebarWidth ?? localSidebarWidth;
  const setSidebarWidth = props.onSidebarWidthChange ?? setLocalSidebarWidth;
  const editorHeightPct = props.editorHeightPct ?? localEditorHeightPct;
  const setEditorHeightPct = props.onEditorHeightPctChange ?? setLocalEditorHeightPct;

  const workspaceRef = useRef<HTMLDivElement | null>(null);
  const splitContainerRef = useRef<HTMLDivElement | null>(null);

  const spaceTabs = useMemo(
    () => tabs.filter((t) => (t.dataspace || DEFAULT_DATASPACE) === dataspace),
    [tabs, dataspace]
  );

  const [localStarterTabs, setLocalStarterTabs] = useState<Record<string, SqlTabRecord>>({});
  const [titleByTab, setTitleByTab] = useState<Record<string, string>>({});
  const titleByTabRef = useRef(titleByTab);
  titleByTabRef.current = titleByTab;

  const effectiveTabs = useMemo(() => {
    const base = spaceTabs.length > 0 ? spaceTabs : localStarterTabs[dataspace] ? [localStarterTabs[dataspace]] : [];
    return base.map((t) => (titleByTab[t.id] ? { ...t, title: titleByTab[t.id] } : t));
  }, [spaceTabs, localStarterTabs, dataspace, titleByTab]);

  const spaceSavedQueries = useMemo(
    () => savedQueries.filter((q) => (q.dataspace || DEFAULT_DATASPACE) === dataspace),
    [savedQueries, dataspace]
  );

  const spaceHistory = useMemo(
    () => history.filter((h) => (h.dataspace || DEFAULT_DATASPACE) === dataspace),
    [history, dataspace]
  );

  const [activeTabId, setActiveTabId] = useState<string>(effectiveTabs[0]?.id ?? '');
  const [draftByTab, setDraftByTab] = useState<Record<string, string>>({});
  const draftByTabRef = useRef(draftByTab);
  draftByTabRef.current = draftByTab;
  const [insertRequest, setInsertRequest] = useState<{ seq: number; text: string } | null>(null);
  const [drawer, setDrawer] = useState<'none' | 'saved' | 'history'>('none');
  const [showAllSpaces, setShowAllSpaces] = useState(false);
  const [saveTitle, setSaveTitle] = useState('');

  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<SqlExecutionResult | null>(null);
  const [pageOffset, setPageOffset] = useState(0);
  const [exporting, setExporting] = useState(false);

  const pollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const saveTimers = useRef(new Map<string, { timer: ReturnType<typeof setTimeout>; save: () => void }>()).current;
  const pendingSaves = useRef(new Map<string, Promise<void>>()).current;
  const closingTabs = useRef(new Set<string>()).current;
  const ensuringSpaces = useRef(new Set<string>()).current;
  const pendingSqlLoadRef = useRef<{ dataspace: string; sql: string } | null>(null);

  const contextKey = `${orgKey ?? ''}::${dataspace}`;
  const activeContextRef = useRef(contextKey);
  activeContextRef.current = contextKey;

  // Reset active SQL results and polling whenever org or Data Space changes.
  const prevContextRef = useRef(contextKey);
  useEffect(() => {
    if (prevContextRef.current !== contextKey) {
      prevContextRef.current = contextKey;
      if (pollTimerRef.current) {
        clearTimeout(pollTimerRef.current);
        pollTimerRef.current = null;
      }
      setRunning(false);
      setResult(null);
      setPageOffset(0);
    }
  }, [contextKey]);

  // Clear optimistic title overrides once the server workbench catches up.
  useEffect(() => {
    setTitleByTab((prev) => {
      let changed = false;
      const next = { ...prev };
      for (const tab of spaceTabs) {
        if (next[tab.id] && next[tab.id] === tab.title) {
          delete next[tab.id];
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, [spaceTabs]);

  // Ensure each visited Data Space has at least one persisted SQL tab with a space-aware starter query.
  useEffect(() => {
    const spaceKey = `${projectId}::${dataspace}`;
    if (spaceTabs.length > 0) {
      ensuringSpaces.delete(spaceKey);
      setLocalStarterTabs((prev) => {
        if (!prev[dataspace]) return prev;
        const next = { ...prev };
        delete next[dataspace];
        return next;
      });
      return;
    }
    if (!orgKey || (tabs.length === 0 && !catalog)) return;
    if (ensuringSpaces.has(spaceKey)) return;
    ensuringSpaces.add(spaceKey);

    const pendingForSpace = pendingSqlLoadRef.current?.dataspace === dataspace ? pendingSqlLoadRef.current.sql : null;
    const starterSql =
      pendingForSpace ??
      buildStarterSql(dataspace, {
        prefix: effectiveDataspacePrefix,
        sampleObjectName: visibleCatalog?.objects[0]?.name ?? catalog?.objects[0]?.name
      });
    if (pendingForSpace) {
      pendingSqlLoadRef.current = null;
    }

    let cancelled = false;
    void rpcCall<SqlTabRecord>('workbench.saveTab', {
      projectId,
      title: 'Query 1.sql',
      sql: starterSql,
      dataspace
    })
      .then((created) => {
        if (cancelled) return;
        setLocalStarterTabs((prev) => ({ ...prev, [dataspace]: created }));
        setActiveTabId(created.id);
        onWorkbenchChanged();
      })
      .catch((err) => {
        ensuringSpaces.delete(spaceKey);
        if (!cancelled) {
          onError(err instanceof Error ? err.message : String(err));
        }
      });

    return () => {
      cancelled = true;
    };
  }, [projectId, orgKey, dataspace, dataspacePrefix, catalog, tabs.length, spaceTabs.length, rpcCall, onWorkbenchChanged, onError, ensuringSpaces]);

  useEffect(() => {
    if (!effectiveTabs.some((t) => t.id === activeTabId)) {
      setActiveTabId(effectiveTabs[0]?.id ?? '');
    }
  }, [effectiveTabs, activeTabId]);

  useEffect(() => {
    return () => {
      if (pollTimerRef.current) clearTimeout(pollTimerRef.current);
      for (const { timer } of saveTimers.values()) clearTimeout(timer);
      saveTimers.clear();
    };
  }, [saveTimers]);

  const activeTab = effectiveTabs.find((t) => t.id === activeTabId) ?? effectiveTabs[0];
  const currentSql = activeTab ? (draftByTab[activeTab.id] ?? activeTab.sql) : '';

  const enqueueTabSave = (id: string, title: string, sql: string, tabDataspace: string) => {
    const save = (pendingSaves.get(id) ?? Promise.resolve())
      .then(() =>
        rpcCall('workbench.saveTab', {
          id,
          projectId,
          title,
          sql,
          dataspace: tabDataspace
        })
      )
      .then(() => onWorkbenchChanged())
      .catch((err) => onError(err instanceof Error ? err.message : String(err)))
      .finally(() => {
        if (pendingSaves.get(id) === save) pendingSaves.delete(id);
      });
    pendingSaves.set(id, save);
    return save;
  };

  const handleSqlChange = (nextSql: string) => {
    if (!activeTab || closingTabs.has(activeTab.id)) return;
    const { id } = activeTab;
    const fallbackTitle = activeTab.title;
    const tabDataspace = activeTab.dataspace || dataspace;
    setDraftByTab((prev) => ({ ...prev, [id]: nextSql }));
    clearTimeout(saveTimers.get(id)?.timer);
    const saveDraft = () => {
      saveTimers.delete(id);
      const latestTitle = titleByTabRef.current[id] ?? fallbackTitle;
      void enqueueTabSave(id, latestTitle, nextSql, tabDataspace);
    };
    saveTimers.set(id, { timer: setTimeout(saveDraft, 500), save: saveDraft });
  };

  const handleRenameTab = async (tab: SqlTabRecord, rawTitle: string) => {
    const trimmed = rawTitle.trim();
    if (!trimmed || trimmed === tab.title || closingTabs.has(tab.id)) return;

    const scheduled = saveTimers.get(tab.id);
    if (scheduled) {
      clearTimeout(scheduled.timer);
      saveTimers.delete(tab.id);
    }

    const latestSql = draftByTabRef.current[tab.id] ?? tab.sql;
    const tabDataspace = tab.dataspace || dataspace;

    setTitleByTab((prev) => ({ ...prev, [tab.id]: trimmed }));
    setLocalStarterTabs((prev) =>
      prev[dataspace]?.id === tab.id ? { ...prev, [dataspace]: { ...prev[dataspace], title: trimmed } } : prev
    );

    await enqueueTabSave(tab.id, trimmed, latestSql, tabDataspace);
  };

  // Apply deferred SQL load after a cross-space Saved Query / History switch finishes landing on the target space.
  useEffect(() => {
    const pending = pendingSqlLoadRef.current;
    if (!pending || pending.dataspace !== dataspace || !activeTab) return;
    pendingSqlLoadRef.current = null;
    handleSqlChange(pending.sql);
  }, [dataspace, activeTab]);

  const handleLoadQueryFromDrawer = async (sql: string, itemDataspace: string, label: string) => {
    const targetDs = itemDataspace || DEFAULT_DATASPACE;
    if (targetDs !== dataspace) {
      pendingSqlLoadRef.current = { dataspace: targetDs, sql };
      await onSwitchDataspace(targetDs, `Switched Data Space to "${targetDs}" to load ${label}.`);
      return;
    }
    handleSqlChange(sql);
  };

  const insertToken = (text: string) => {
    setInsertRequest((prev) => ({ seq: (prev?.seq ?? 0) + 1, text }));
  };

  const handleSidebarDelta = (deltaPx: number) => {
    const containerWidth = workspaceRef.current?.getBoundingClientRect().width ?? 0;
    const dynamicMax = containerWidth > 0 ? Math.min(MAX_SIDEBAR_WIDTH, Math.floor(containerWidth * 0.6)) : MAX_SIDEBAR_WIDTH;
    const upperBound = Math.max(MIN_SIDEBAR_WIDTH, dynamicMax);
    setSidebarWidth((prev) => clampNumber(prev + deltaPx, MIN_SIDEBAR_WIDTH, upperBound));
  };

  const handleDrawerDelta = (deltaPx: number) => {
    setDrawerWidth((prev) => clampNumber(prev - deltaPx, MIN_DRAWER_WIDTH, MAX_DRAWER_WIDTH));
  };

  const handleEditorDelta = (deltaPx: number) => {
    const measuredHeight = splitContainerRef.current?.getBoundingClientRect().height ?? 0;
    const totalHeight = measuredHeight > 0 ? measuredHeight : FALLBACK_SPLIT_HEIGHT_PX;
    const deltaPct = (deltaPx / totalHeight) * 100;
    const minPct = measuredHeight > MIN_SPLIT_PANE_PX * 2
      ? Math.max(MIN_EDITOR_HEIGHT_PCT, (MIN_SPLIT_PANE_PX / totalHeight) * 100)
      : MIN_EDITOR_HEIGHT_PCT;
    const maxPct = measuredHeight > MIN_SPLIT_PANE_PX * 2
      ? Math.min(MAX_EDITOR_HEIGHT_PCT, 100 - (MIN_SPLIT_PANE_PX / totalHeight) * 100)
      : MAX_EDITOR_HEIGHT_PCT;
    setEditorHeightPct((prev) => clampNumber(prev + deltaPct, minPct, maxPct));
  };

  const pollQueryStatus = async (targetOrg: string, queryId: string, ds: string) => {
    const expectedContext = `${targetOrg}::${ds}`;
    try {
      const st = await rpcCall<SqlExecutionResult>('sql.status', {
        orgKey: targetOrg,
        queryId,
        dataspace: ds
      });
      if (activeContextRef.current !== expectedContext) return;
      if (st.status === 'PENDING' || st.status === 'RUNNING') {
        setResult(st);
        pollTimerRef.current = setTimeout(() => void pollQueryStatus(targetOrg, queryId, ds), POLL_DELAY_MS);
        return;
      }
      if (st.status === 'FINISHED' && st.rows.length === 0 && (st.totalRowCount ?? 1) > 0) {
        const page = await rpcCall<SqlExecutionResult>('sql.rows', {
          orgKey: targetOrg,
          queryId,
          offset: 0,
          limit: UI_SQL_PAGE_SIZE,
          dataspace: ds
        });
        if (activeContextRef.current !== expectedContext) return;
        setResult(page);
      } else {
        setResult(st);
      }
      setRunning(false);
      onWorkbenchChanged();
    } catch (err) {
      if (activeContextRef.current !== expectedContext) return;
      setRunning(false);
      onError(err instanceof Error ? err.message : String(err));
    }
  };

  const handleRunSql = async () => {
    if (!orgKey) {
      onError('Select or connect a Salesforce org before running SQL.');
      return;
    }
    if (pollTimerRef.current) clearTimeout(pollTimerRef.current);
    const runContext = `${orgKey}::${dataspace}`;
    onError(null);
    setRunning(true);
    setPageOffset(0);
    try {
      const res = await rpcCall<SqlExecutionResult>('sql.submit', {
        orgKey,
        dataspace,
        sql: currentSql,
        pageSize: UI_SQL_PAGE_SIZE,
        projectId
      });
      if (activeContextRef.current !== runContext) return;
      setResult(res);
      if (res.status === 'PENDING' || res.status === 'RUNNING') {
        pollTimerRef.current = setTimeout(() => void pollQueryStatus(orgKey, res.queryId, res.dataspace || dataspace), POLL_DELAY_MS);
      } else {
        setRunning(false);
        onWorkbenchChanged();
      }
    } catch (err) {
      if (activeContextRef.current !== runContext) return;
      setRunning(false);
      onError(err instanceof Error ? err.message : String(err));
    }
  };

  const handleCancelSql = async () => {
    if (!orgKey || !result?.queryId) return;
    if (pollTimerRef.current) clearTimeout(pollTimerRef.current);
    const pinnedDataspace = result.dataspace || dataspace;
    try {
      await rpcCall('sql.cancel', { orgKey, queryId: result.queryId, dataspace: pinnedDataspace });
      setResult((prev) => (prev ? { ...prev, status: 'CANCELLED' } : prev));
    } catch (err) {
      onError(err instanceof Error ? err.message : String(err));
    } finally {
      setRunning(false);
    }
  };

  const handlePage = async (nextOffset: number) => {
    if (!orgKey || !result?.queryId || nextOffset < 0) return;
    const pinnedDataspace = result.dataspace || dataspace;
    onError(null);
    try {
      const page = await rpcCall<SqlExecutionResult>('sql.rows', {
        orgKey,
        queryId: result.queryId,
        offset: nextOffset,
        limit: UI_SQL_PAGE_SIZE,
        dataspace: pinnedDataspace
      });
      setPageOffset(nextOffset);
      setResult(page);
    } catch (err) {
      onError(err instanceof Error ? err.message : String(err));
    }
  };

  const handleExport = async (format: 'csv' | 'json') => {
    if (!orgKey || !result?.queryId) return;
    const pinnedDataspace = result.dataspace || dataspace;
    setExporting(true);
    onError(null);
    try {
      const exported = await rpcCall<{ content: string; rowCount: number; truncated: boolean }>('sql.export', {
        orgKey,
        queryId: result.queryId,
        dataspace: pinnedDataspace,
        format
      });
      triggerTextDownload(
        `d360-${pinnedDataspace}-query-${Date.now()}.${format}`,
        exported.content,
        format === 'csv' ? 'text/csv;charset=utf-8' : 'application/json;charset=utf-8'
      );
    } catch (err) {
      onError(err instanceof Error ? err.message : String(err));
    } finally {
      setExporting(false);
    }
  };

  const handleNewTab = async () => {
    try {
      const starterSql = buildStarterSql(dataspace, {
        prefix: effectiveDataspacePrefix,
        sampleObjectName: visibleCatalog?.objects[0]?.name ?? catalog?.objects[0]?.name
      });
      const created = await rpcCall<SqlTabRecord>('workbench.saveTab', {
        projectId,
        title: `Query ${effectiveTabs.length + 1}.sql`,
        sql: starterSql,
        dataspace
      });
      setActiveTabId(created.id);
      onWorkbenchChanged();
    } catch (err) {
      onError(err instanceof Error ? err.message : String(err));
    }
  };

  const handleCloseTab = async (tabId: string) => {
    if (effectiveTabs.length <= 1 || closingTabs.has(tabId)) return;
    closingTabs.add(tabId);
    const scheduled = saveTimers.get(tabId);
    if (scheduled) {
      clearTimeout(scheduled.timer);
      scheduled.save();
    }
    try {
      await pendingSaves.get(tabId);
      await rpcCall('workbench.deleteTab', { projectId, tabId });
      onWorkbenchChanged();
    } catch (err) {
      onError(err instanceof Error ? err.message : String(err));
    } finally {
      closingTabs.delete(tabId);
    }
  };

  const handleSaveCurrentQuery = async () => {
    const title = saveTitle.trim() || activeTab?.title || 'Saved Query';
    try {
      await rpcCall('workbench.saveQuery', {
        projectId,
        title,
        sql: currentSql,
        dataspace
      });
      setSaveTitle('');
      onWorkbenchChanged();
    } catch (err) {
      onError(err instanceof Error ? err.message : String(err));
    }
  };

  const handleDeleteSavedQuery = async (queryId: string) => {
    try {
      await rpcCall('workbench.deleteSavedQuery', { projectId, queryId });
      onWorkbenchChanged();
    } catch (err) {
      onError(err instanceof Error ? err.message : String(err));
    }
  };

  return (
    <div className="d360-workspace" ref={workspaceRef}>
      <SchemaExplorer
        orgKey={orgKey}
        dataspace={dataspace}
        dataspaceLabel={dataspaceLabel}
        dataspacePrefix={dataspacePrefix ?? catalog?.dataspacePrefix}
        catalog={catalog}
        catalogLoading={catalogLoading}
        catalogProgress={catalogProgress}
        showUnmappedDmos={showUnmappedDmos}
        onToggleUnmappedDmos={onToggleUnmappedDmos}
        showSystemObjects={showSystemObjects}
        onToggleSystemObjects={setShowSystemObjects}
        onRefreshCatalog={onRefreshCatalog}
        onDescribeObject={onDescribeObject}
        schemaSearch={schemaSearch}
        onSchemaSearchChange={setSchemaSearch}
        kindFilter={kindFilter}
        onKindFilterChange={setKindFilter}
        expandedObj={expandedObj}
        onExpandedObjChange={setExpandedObj}
        sidebarWidth={sidebarWidth}
        insertToken={insertToken}
        handleSqlChange={handleSqlChange}
      />

      <ResizeHandle
        orientation="vertical"
        ariaLabel="Resize Schema Explorer width"
        valueNow={sidebarWidth}
        valueMin={MIN_SIDEBAR_WIDTH}
        valueMax={MAX_SIDEBAR_WIDTH}
        step={16}
        onDelta={handleSidebarDelta}
        onStep={(delta) => handleSidebarDelta(delta)}
        onReset={() => setSidebarWidth(DEFAULT_SIDEBAR_WIDTH)}
      />

      {/* Main Editor + Results */}
      <div className="d360-main">
        <SqlTabStrip
          tabs={effectiveTabs}
          activeTabId={activeTab?.id ?? ''}
          drawer={drawer}
          savedCount={spaceSavedQueries.length}
          historyCount={spaceHistory.length}
          onSelectTab={setActiveTabId}
          onNewTab={() => void handleNewTab()}
          onRenameTab={(tab, nextTitle) => void handleRenameTab(tab, nextTitle)}
          onCloseTab={(id) => void handleCloseTab(id)}
          onToggleDrawer={(target) => setDrawer(drawer === target ? 'none' : target)}
        />

        <div className="d360-split-vertical" ref={splitContainerRef}>
          <div
            className="d360-editor-pane"
            data-testid="d360-editor-pane"
            style={{ flex: `0 0 ${editorHeightPct}%`, height: `${editorHeightPct}%` }}
          >
            <div className="d360-editor-toolbar">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <button
                  className="d360-btn d360-btn-primary"
                  onClick={() => void handleRunSql()}
                  disabled={running || !orgKey}
                >
                  ▶ {running ? 'Running…' : 'Run Query'}
                </button>
                <button
                  className="d360-btn d360-btn-danger"
                  onClick={() => void handleCancelSql()}
                  disabled={!running || !result?.queryId}
                >
                  ■ Cancel
                </button>
                <span className="d360-badge d360-badge-ds" title={`Active Data Space: ${dataspaceLabel}`}>
                  Space: {dataspace}
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 11.5 }}>
                {result && (
                  <span
                    className={`d360-badge ${
                      result.status === 'FINISHED'
                        ? 'd360-badge-rt'
                        : result.status === 'FAILED'
                          ? 'd360-badge-danger'
                          : 'd360-badge-prod'
                    }`}
                  >
                    {result.status}
                  </span>
                )}
                <code style={{ opacity: 0.7 }}>
                  POST /services/data/{apiVersion}/ssot/query-sql?dataspace={dataspace}
                </code>
              </div>
            </div>

            <SqlEditor
              tabId={activeTab?.id}
              value={currentSql}
              onChange={handleSqlChange}
              onRun={() => void handleRunSql()}
              catalog={visibleCatalog}
              onDescribeObject={onDescribeObject}
              insertRequest={insertRequest}
            />
          </div>

          <ResizeHandle
            orientation="horizontal"
            ariaLabel="Resize SQL editor and results panes"
            valueNow={editorHeightPct}
            valueMin={MIN_EDITOR_HEIGHT_PCT}
            valueMax={MAX_EDITOR_HEIGHT_PCT}
            step={5}
            onDelta={handleEditorDelta}
            onStep={(deltaPct) =>
              setEditorHeightPct((prev) => clampNumber(prev + deltaPct, MIN_EDITOR_HEIGHT_PCT, MAX_EDITOR_HEIGHT_PCT))
            }
            onReset={() => setEditorHeightPct(DEFAULT_EDITOR_HEIGHT_PCT)}
          />

          {/* Paginated Results */}
          <div className="d360-results-pane" data-testid="d360-results-pane">
            <div className="d360-results-bar">
              <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                {result ? (
                  <>
                    <span className="d360-badge d360-badge-ds">Space: {result.dataspace || dataspace}</span>
                    <span>
                      <strong>{result.totalRowCount ?? result.returnedRowCount}</strong> rows (showing{' '}
                      {result.returnedRowCount > 0 ? pageOffset + 1 : 0}–{pageOffset + result.returnedRowCount})
                    </span>
                    <span>·</span>
                    <span>
                      <strong>{result.latencyMs} ms</strong>
                    </span>
                    <span>·</span>
                    <code>{result.queryId}</code>
                  </>
                ) : (
                  <span style={{ opacity: 0.7 }}>
                    Run a Data 360 SQL query in <code>{dataspace}</code> to inspect results.
                  </span>
                )}
              </div>
              <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                <button
                  className="d360-btn d360-btn-sm"
                  disabled={!result || pageOffset === 0}
                  onClick={() => void handlePage(Math.max(0, pageOffset - UI_SQL_PAGE_SIZE))}
                >
                  ◀ Prev
                </button>
                <button
                  className="d360-btn d360-btn-sm"
                  disabled={!result || !result.hasMore}
                  onClick={() => void handlePage(pageOffset + UI_SQL_PAGE_SIZE)}
                >
                  Next ▶
                </button>
                <button
                  className="d360-btn d360-btn-sm"
                  disabled={!result || exporting || result.status !== 'FINISHED'}
                  onClick={() => void handleExport('csv')}
                >
                  Export CSV
                </button>
                <button
                  className="d360-btn d360-btn-sm"
                  disabled={!result || exporting || result.status !== 'FINISHED'}
                  onClick={() => void handleExport('json')}
                >
                  Export JSON
                </button>
              </div>
            </div>

            <SqlResultsTable result={result} />
          </div>
        </div>
      </div>

      {drawer !== 'none' && (
        <>
          <ResizeHandle
            orientation="vertical"
            ariaLabel="Resize Saved and History drawer width"
            valueNow={drawerWidth}
            valueMin={MIN_DRAWER_WIDTH}
            valueMax={MAX_DRAWER_WIDTH}
            step={16}
            onDelta={handleDrawerDelta}
            onStep={(delta) => handleDrawerDelta(delta)}
            onReset={() => setDrawerWidth(DEFAULT_DRAWER_WIDTH)}
          />
          <SqlQueryDrawer
            drawer={drawer}
            width={drawerWidth}
            activeDataspace={dataspace}
            showAllSpaces={showAllSpaces}
            onToggleAllSpaces={setShowAllSpaces}
            savedQueries={showAllSpaces ? savedQueries : spaceSavedQueries}
            totalSavedCount={savedQueries.length}
            history={showAllSpaces ? history : spaceHistory}
            totalHistoryCount={history.length}
            saveTitle={saveTitle}
            setSaveTitle={setSaveTitle}
            onClose={() => setDrawer('none')}
            handleSaveCurrentQuery={handleSaveCurrentQuery}
            onLoadQuery={handleLoadQueryFromDrawer}
            onDeleteSavedQuery={handleDeleteSavedQuery}
          />
        </>
      )}
    </div>
  );
}

function SqlTabStrip({
  tabs,
  activeTabId,
  drawer,
  savedCount,
  historyCount,
  onSelectTab,
  onNewTab,
  onRenameTab,
  onCloseTab,
  onToggleDrawer
}: {
  tabs: SqlTabRecord[];
  activeTabId: string;
  drawer: 'none' | 'saved' | 'history';
  savedCount: number;
  historyCount: number;
  onSelectTab: (id: string) => void;
  onNewTab: () => void;
  onRenameTab: (tab: SqlTabRecord, nextTitle: string) => void;
  onCloseTab: (id: string) => void;
  onToggleDrawer: (target: 'saved' | 'history') => void;
}) {
  const [renamingTabId, setRenamingTabId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const renameInputRef = useRef<HTMLInputElement | null>(null);
  const cancelledRenameRef = useRef(false);

  useEffect(() => {
    if (renamingTabId && renameInputRef.current) {
      renameInputRef.current.focus();
      renameInputRef.current.select();
    }
  }, [renamingTabId]);

  const startRename = (tab: SqlTabRecord) => {
    cancelledRenameRef.current = false;
    setRenamingTabId(tab.id);
    setRenameDraft(tab.title);
  };

  const commitRename = (tab: SqlTabRecord) => {
    if (cancelledRenameRef.current) {
      cancelledRenameRef.current = false;
      setRenamingTabId(null);
      return;
    }
    const next = renameDraft.trim();
    setRenamingTabId(null);
    if (next && next !== tab.title) {
      onRenameTab(tab, next);
    }
  };

  const canClose = tabs.length > 1;

  return (
    <div className="d360-tab-strip">
      <div className="d360-doc-tabs">
        {tabs.map((tab) => {
          const isActive = tab.id === activeTabId;
          const isRenaming = renamingTabId === tab.id;
          return (
            <div
              key={tab.id}
              className={`d360-doc-tab ${isActive ? 'active' : ''}`}
              onClick={() => onSelectTab(tab.id)}
            >
              {isRenaming ? (
                <input
                  ref={renameInputRef}
                  className="d360-doc-tab-input"
                  aria-label="Rename query tab"
                  value={renameDraft}
                  onClick={(e) => e.stopPropagation()}
                  onChange={(e) => setRenameDraft(e.target.value)}
                  onBlur={() => commitRename(tab)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      commitRename(tab);
                    } else if (e.key === 'Escape') {
                      e.preventDefault();
                      cancelledRenameRef.current = true;
                      setRenamingTabId(null);
                    }
                  }}
                />
              ) : (
                <span
                  className="d360-doc-tab-title"
                  title={`${tab.title} (double-click to rename)`}
                  onDoubleClick={(e) => {
                    e.stopPropagation();
                    startRename(tab);
                  }}
                >
                  {tab.title}
                </span>
              )}

              {!isRenaming && (
                <span className="d360-doc-tab-actions">
                  <button
                    type="button"
                    className="d360-doc-tab-btn"
                    aria-label={`Rename ${tab.title}`}
                    title={`Rename ${tab.title}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      startRename(tab);
                    }}
                  >
                    <svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                      <path
                        d="M11.5 2.5L13.5 4.5L5.5 12.5L2.5 13.5L3.5 10.5L11.5 2.5Z"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </button>
                  <button
                    type="button"
                    className="d360-doc-tab-btn d360-doc-tab-close"
                    disabled={!canClose}
                    aria-label={`Close ${tab.title}`}
                    title={canClose ? `Close ${tab.title}` : 'At least one query tab must remain open'}
                    onClick={(e) => {
                      e.stopPropagation();
                      onCloseTab(tab.id);
                    }}
                  >
                    <svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                      <path
                        d="M4 4L12 12M12 4L4 12"
                        stroke="currentColor"
                        strokeWidth="1.75"
                        strokeLinecap="round"
                      />
                    </svg>
                  </button>
                </span>
              )}
            </div>
          );
        })}
        <button type="button" className="d360-btn d360-btn-sm" onClick={onNewTab}>
          + Tab
        </button>
      </div>
      <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
        <button
          type="button"
          className={`d360-btn d360-btn-sm ${drawer === 'saved' ? 'd360-btn-primary' : ''}`}
          onClick={() => onToggleDrawer('saved')}
        >
          ★ Saved ({savedCount})
        </button>
        <button
          type="button"
          className={`d360-btn d360-btn-sm ${drawer === 'history' ? 'd360-btn-primary' : ''}`}
          onClick={() => onToggleDrawer('history')}
        >
          ◷ History ({historyCount})
        </button>
      </div>
    </div>
  );
}

interface IndexedCatalogObject {
  obj: D360ObjectSummary;
  nameLower: string;
  displayNameLower: string;
  fieldsLower: string[];
}

function SchemaExplorer({
  orgKey,
  dataspace,
  dataspaceLabel,
  dataspacePrefix,
  catalog,
  catalogLoading,
  catalogProgress,
  showUnmappedDmos,
  onToggleUnmappedDmos,
  showSystemObjects,
  onToggleSystemObjects,
  onRefreshCatalog,
  onDescribeObject,
  schemaSearch,
  onSchemaSearchChange,
  kindFilter,
  onKindFilterChange,
  expandedObj,
  onExpandedObjChange,
  sidebarWidth,
  insertToken,
  handleSqlChange
}: {
  orgKey: string | null;
  dataspace: string;
  dataspaceLabel: string;
  dataspacePrefix?: string;
  catalog: SchemaCatalog | null;
  catalogLoading: boolean;
  catalogProgress?: CatalogLoadProgress;
  showUnmappedDmos: boolean;
  onToggleUnmappedDmos: (next: boolean) => void;
  showSystemObjects: boolean;
  onToggleSystemObjects: (next: boolean) => void;
  onRefreshCatalog: () => void;
  onDescribeObject?: (objectName: string) => Promise<D360ObjectSummary | null | void>;
  schemaSearch: string;
  onSchemaSearchChange: (next: string) => void;
  kindFilter: 'all' | D360ObjectKind;
  onKindFilterChange: (next: 'all' | D360ObjectKind) => void;
  expandedObj: string | null;
  onExpandedObjChange: (next: string | null) => void;
  sidebarWidth: number;
  insertToken: (text: string) => void;
  handleSqlChange: (sql: string) => void;
}) {
  const [groupLimits, setGroupLimits] = useState<Partial<Record<D360ObjectKind, number>>>({});
  const [describingObj, setDescribingObj] = useState<string | null>(null);

  useEffect(() => {
    setGroupLimits({});
  }, [orgKey, dataspace, schemaSearch, kindFilter]);

  const indexedObjects = useMemo<Array<IndexedCatalogObject & { isSystem: boolean }>>(() => {
    const objs = catalog?.objects ?? [];
    return objs.map((obj) => ({
      obj,
      isSystem: isSystemD360Object(obj, dataspacePrefix),
      nameLower: obj.name.toLowerCase(),
      displayNameLower: obj.displayName.toLowerCase(),
      fieldsLower: obj.fields.map((f) => f.name.toLowerCase())
    }));
  }, [catalog, dataspacePrefix]);

  const hiddenSystemCount = useMemo(
    () => (showSystemObjects ? 0 : indexedObjects.filter((e) => e.isSystem).length),
    [indexedObjects, showSystemObjects]
  );

  const visibleCatalogCount = indexedObjects.length - hiddenSystemCount;

  const filteredObjects = useMemo(() => {
    const q = schemaSearch.trim().toLowerCase();
    const out: D360ObjectSummary[] = [];
    for (const entry of indexedObjects) {
      const { obj } = entry;
      if (!showSystemObjects && entry.isSystem) continue;
      if (kindFilter !== 'all' && obj.kind !== kindFilter) continue;
      if (!showUnmappedDmos && !obj.mapped) continue;
      if (
        q &&
        !entry.nameLower.includes(q) &&
        !entry.displayNameLower.includes(q) &&
        !entry.fieldsLower.some((f) => f.includes(q))
      ) {
        continue;
      }
      out.push(obj);
    }
    return out;
  }, [indexedObjects, schemaSearch, kindFilter, showUnmappedDmos, showSystemObjects]);

  const groupedObjects = useMemo(() => {
    const groups: Array<{ kind: D360ObjectKind; label: string; items: D360ObjectSummary[] }> = [
      { kind: 'dmo', label: 'Data Model Objects (DMOs)', items: [] },
      { kind: 'dlo', label: 'Data Lake Objects (DLOs)', items: [] },
      { kind: 'ci', label: 'Calculated Insights (CIs)', items: [] },
      { kind: 'other', label: 'Other Objects', items: [] }
    ];
    for (const obj of filteredObjects) {
      const bucket = groups.find((g) => g.kind === obj.kind) ?? groups[3];
      bucket.items.push(obj);
    }
    return groups.filter((g) => g.items.length > 0);
  }, [filteredObjects]);

  const handleToggleExpand = (obj: D360ObjectSummary) => {
    const nextOpen = expandedObj === obj.name ? null : obj.name;
    onExpandedObjChange(nextOpen);
    if (nextOpen && obj.fields.length === 0 && onDescribeObject) {
      setDescribingObj(obj.name);
      void onDescribeObject(obj.name).finally(() => {
        setDescribingObj((prev) => (prev === obj.name ? null : prev));
      });
    }
  };

  const hasActiveFilter = schemaSearch.trim().length > 0 || kindFilter !== 'all';
  const showIncrementalBar = Boolean(
    catalogLoading && catalog && catalog.objects.length > 0 && (catalogProgress?.pendingLabels.length ?? 0) > 0
  );
  const showPartialWarning = Boolean(
    !catalogLoading && catalogProgress?.partial && (catalogProgress.failedLabels?.length ?? 0) > 0
  );

  return (
    <aside
      className="d360-sidebar"
      data-testid="d360-schema-sidebar"
      style={{ width: `${sidebarWidth}px`, flex: `0 0 ${sidebarWidth}px` }}
    >
      <div className="d360-sidebar-head">
        <div className="d360-row-between">
          <span className="d360-section-label">Schema Explorer</span>
          <button
            className="d360-btn d360-btn-sm"
            onClick={onRefreshCatalog}
            disabled={!orgKey || catalogLoading}
          >
            {catalogLoading ? (
              <>
                <span className="d360-spinner" aria-hidden="true" />
                Loading…
              </>
            ) : (
              '↻ Refresh'
            )}
          </button>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <span className="d360-badge d360-badge-ds" title={`Scoped to Data Space: ${dataspaceLabel}`}>
            {dataspace}
          </span>
          {dataspacePrefix && (
            <span className="d360-badge d360-badge-muted">prefix: {dataspacePrefix}</span>
          )}
        </div>
        <SearchInput
          value={schemaSearch}
          onChange={onSchemaSearchChange}
          placeholder="Filter DLOs, DMOs, CIs, fields..."
          ariaLabel="Filter schema objects"
          clearAriaLabel="Clear object search"
        />
        <div className="d360-pills">
          {(['all', 'dmo', 'dlo', 'ci'] as const).map((k) => (
            <button
              key={k}
              className={`d360-pill ${kindFilter === k ? 'active' : ''}`}
              onClick={() => onKindFilterChange(k)}
            >
              {k === 'all' ? 'All' : k.toUpperCase() + 's'}
            </button>
          ))}
        </div>
        {showIncrementalBar && (
          <div className="d360-progress-strip" role="status">
            <span className="d360-spinner" aria-hidden="true" />
            <span>
              Loading {catalogProgress!.pendingLabels.join(', ')}… ({catalog!.objects.length} loaded)
            </span>
          </div>
        )}
        {showPartialWarning && (
          <div className="d360-progress-strip" role="status">
            Partial catalog: failed to load {catalogProgress!.failedLabels!.join(', ')}. Refresh to retry.
          </div>
        )}
      </div>

      <div className="d360-scroll">
        {!orgKey ? (
          <div className="d360-empty">Select an org above to browse Data 360 schemas.</div>
        ) : groupedObjects.length === 0 ? (
          catalogLoading ? (
            <div className="d360-schema-loading" role="status" data-testid="d360-schema-loading">
              <div className="d360-schema-loading-head">
                <span className="d360-spinner" aria-hidden="true" />
                <span>Loading metadata for {dataspace}…</span>
              </div>
              <div className="d360-skeleton-group-head" aria-hidden="true" />
              <div className="d360-skeleton-list" aria-hidden="true">
                {SKELETON_ROW_WIDTHS.map((width, idx) => (
                  <div key={idx} className="d360-skeleton-row">
                    <span className="d360-skeleton-bar" style={{ width }} />
                    <span className="d360-skeleton-pill" />
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="d360-empty">
              <div>No matching objects in {dataspace}.</div>
              {hasActiveFilter && (
                <button
                  type="button"
                  className="d360-btn d360-btn-sm"
                  style={{ marginTop: 8 }}
                  onClick={() => {
                    onSchemaSearchChange('');
                    onKindFilterChange('all');
                  }}
                >
                  Clear search &amp; filter
                </button>
              )}
            </div>
          )
        ) : (
          groupedObjects.map((group) => {
            const visibleLimit = groupLimits[group.kind] ?? SCHEMA_GROUP_PAGE_SIZE;
            const visibleItems = group.items.slice(0, visibleLimit);
            const remaining = group.items.length - visibleItems.length;
            return (
              <div key={group.kind}>
                <div className="d360-group-head">
                  <span>{group.label}</span>
                  <span>{group.items.length}</span>
                </div>
                {visibleItems.map((obj) => {
                  const isOpen = expandedObj === obj.name;
                  return (
                    <div key={obj.name}>
                      <div
                        className={`d360-schema-row ${isOpen ? 'selected' : ''}`}
                        onClick={() => handleToggleExpand(obj)}
                        onDoubleClick={() => insertToken(obj.name)}
                        title="Click to inspect fields · Double-click to insert into SQL"
                      >
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {isOpen ? '▾' : '▸'} {obj.name}
                        </span>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
                          {isSystemD360Object(obj, dataspacePrefix) && (
                            <span className="d360-badge d360-badge-muted" title="System-generated Data Cloud object">
                              sys
                            </span>
                          )}
                          <span className="d360-badge d360-badge-muted">
                            {obj.mapped ? `${obj.fields.length}f` : 'unmapped'}
                          </span>
                        </span>
                      </div>
                      {isOpen && (
                        <div className="d360-fields">
                          <div style={{ marginBottom: 4, display: 'flex', gap: 4 }}>
                            <button
                              className="d360-btn d360-btn-sm"
                              onClick={() => insertToken(obj.name)}
                            >
                              + Insert Name
                            </button>
                            <button
                              className="d360-btn d360-btn-sm"
                              onClick={() => handleSqlChange(`SELECT *\nFROM ${obj.name}\nLIMIT 50`)}
                            >
                              Preview 50
                            </button>
                          </div>
                          {obj.fields.length === 0 && describingObj === obj.name ? (
                            <div className="d360-inline-loading" role="status">
                              <span className="d360-spinner" aria-hidden="true" />
                              <span>Loading fields…</span>
                            </div>
                          ) : (
                            obj.fields.map((f) => (
                              <div
                                key={f.name}
                                className="d360-field-row"
                                onClick={() => insertToken(f.name)}
                                title="Click to insert field"
                              >
                                <span>{f.name}</span>
                                <span style={{ fontSize: 10, opacity: 0.7 }}>
                                  {f.type}
                                  {f.isPrimaryKey ? ' · PK' : ''}
                                </span>
                              </div>
                            ))
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
                {remaining > 0 && (
                  <div className="d360-load-more-row">
                    <button
                      type="button"
                      className="d360-btn d360-btn-sm"
                      onClick={() =>
                        setGroupLimits((prev) => ({
                          ...prev,
                          [group.kind]: visibleLimit + SCHEMA_GROUP_PAGE_SIZE
                        }))
                      }
                    >
                      Show {Math.min(remaining, SCHEMA_GROUP_PAGE_SIZE)} more ({remaining} left)
                    </button>
                    <button
                      type="button"
                      className="d360-btn d360-btn-sm"
                      onClick={() =>
                        setGroupLimits((prev) => ({
                          ...prev,
                          [group.kind]: group.items.length
                        }))
                      }
                    >
                      Show all
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      <div className="d360-sidebar-foot">
        <div className="d360-sidebar-toggles">
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 5, cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={showUnmappedDmos}
              onChange={(e) => onToggleUnmappedDmos(e.target.checked)}
              disabled={!orgKey}
            />
            <span>Show unmapped DMOs</span>
          </label>
          <label
            style={{ display: 'inline-flex', alignItems: 'center', gap: 5, cursor: 'pointer' }}
            title="Include Data Cloud system-generated objects (dg_*, Data Graph fragment/value/ID DMOs)"
          >
            <input
              type="checkbox"
              checked={showSystemObjects}
              onChange={(e) => onToggleSystemObjects(e.target.checked)}
            />
            <span>
              Show system objects{hiddenSystemCount > 0 ? ` (${hiddenSystemCount} hidden)` : ''}
            </span>
          </label>
        </div>
        <span>
          {catalog
            ? `${visibleCatalogCount} obj${catalogLoading ? '…' : ''}`
            : catalogLoading
              ? 'Loading…'
              : 'Not cached'}
        </span>
      </div>
    </aside>
  );
}

function SqlQueryDrawer({
  drawer,
  width,
  activeDataspace,
  showAllSpaces,
  onToggleAllSpaces,
  savedQueries,
  totalSavedCount,
  history,
  totalHistoryCount,
  saveTitle,
  setSaveTitle,
  onClose,
  handleSaveCurrentQuery,
  onLoadQuery,
  onDeleteSavedQuery
}: {
  drawer: 'saved' | 'history';
  width: number;
  activeDataspace: string;
  showAllSpaces: boolean;
  onToggleAllSpaces: (next: boolean) => void;
  savedQueries: SavedQueryRecord[];
  totalSavedCount: number;
  history: QueryHistoryRecord[];
  totalHistoryCount: number;
  saveTitle: string;
  setSaveTitle: (title: string) => void;
  onClose: () => void;
  handleSaveCurrentQuery: () => Promise<void>;
  onLoadQuery: (sql: string, itemDataspace: string, label: string) => Promise<void>;
  onDeleteSavedQuery: (id: string) => Promise<void>;
}) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopySql = async (id: string, sql: string) => {
    await copyTextToClipboard(sql);
    setCopiedId(id);
    setTimeout(() => {
      setCopiedId((prev) => (prev === id ? null : prev));
    }, 1500);
  };

  return (
    <aside
      className="d360-drawer"
      data-testid="d360-sql-drawer"
      style={{ width: `${width}px`, flex: `0 0 ${width}px` }}
    >
      <div className="d360-sidebar-head">
        <div className="d360-row-between">
          <span className="d360-section-label">
            {drawer === 'saved' ? 'Saved Queries' : 'Query History'}
          </span>
          <button className="d360-btn d360-btn-sm" onClick={onClose}>
            Close
          </button>
        </div>
        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 11.5, cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={showAllSpaces}
            onChange={(e) => onToggleAllSpaces(e.target.checked)}
          />
          <span>
            All spaces ({drawer === 'saved' ? totalSavedCount : totalHistoryCount})
          </span>
        </label>
        {drawer === 'saved' && (
          <div style={{ display: 'flex', gap: 6 }}>
            <input
              className="d360-input"
              style={{ flex: 1 }}
              value={saveTitle}
              onChange={(e) => setSaveTitle(e.target.value)}
              placeholder={`Save in ${activeDataspace} as...`}
            />
            <button className="d360-btn d360-btn-primary d360-btn-sm" onClick={() => void handleSaveCurrentQuery()}>
              Save
            </button>
          </div>
        )}
      </div>
      <div className="d360-scroll">
        {drawer === 'saved' ? (
          savedQueries.length === 0 ? (
            <div className="d360-empty">
              {showAllSpaces
                ? 'No saved queries for this project yet.'
                : `No saved queries in Data Space "${activeDataspace}".`}
            </div>
          ) : (
            savedQueries.map((sq) => {
              const sqSpace = sq.dataspace || DEFAULT_DATASPACE;
              const isOtherSpace = sqSpace !== activeDataspace;
              return (
                <div
                  key={sq.id}
                  className="d360-dg-card"
                  title={isOtherSpace ? `Click to switch to "${sqSpace}" and load query` : 'Click to load query'}
                  onClick={() => void onLoadQuery(sq.sql, sqSpace, `"${sq.title}"`)}
                >
                  <div className="d360-row-between">
                    <strong>{sq.title}</strong>
                    <div style={{ display: 'inline-flex', gap: 4, alignItems: 'center' }}>
                      <button
                        type="button"
                        className="d360-btn d360-btn-sm"
                        title="Copy SQL without switching Data Space"
                        onClick={(e) => {
                          e.stopPropagation();
                          void handleCopySql(sq.id, sq.sql);
                        }}
                      >
                        {copiedId === sq.id ? 'Copied' : 'Copy SQL'}
                      </button>
                      <button
                        type="button"
                        className="d360-btn d360-btn-sm"
                        aria-label={`Delete ${sq.title}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          void onDeleteSavedQuery(sq.id);
                        }}
                      >
                        ×
                      </button>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 6, alignItems: 'center', marginTop: 4 }}>
                    <span className={`d360-badge ${isOtherSpace ? 'd360-badge-prod' : 'd360-badge-ds'}`}>
                      {sqSpace}
                    </span>
                    {isOtherSpace && (
                      <span style={{ fontSize: 10.5, opacity: 0.7 }}>switches space on click</span>
                    )}
                  </div>
                  <div
                    style={{
                      fontSize: 11,
                      opacity: 0.7,
                      marginTop: 4,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap'
                    }}
                  >
                    {sq.sql}
                  </div>
                </div>
              );
            })
          )
        ) : history.length === 0 ? (
          <div className="d360-empty">
            {showAllSpaces
              ? 'No query runs recorded yet.'
              : `No query runs recorded in Data Space "${activeDataspace}".`}
          </div>
        ) : (
          history.map((h) => {
            const hSpace = h.dataspace || DEFAULT_DATASPACE;
            const isOtherSpace = hSpace !== activeDataspace;
            return (
              <div
                key={h.id}
                className="d360-dg-card"
                title={isOtherSpace ? `Click to switch to "${hSpace}" and load SQL` : 'Click to load SQL'}
                onClick={() => void onLoadQuery(h.sql, hSpace, 'history query')}
              >
                <div className="d360-row-between">
                  <div style={{ display: 'inline-flex', gap: 4, alignItems: 'center' }}>
                    <span className={`d360-badge ${h.status === 'FINISHED' ? 'd360-badge-rt' : 'd360-badge-danger'}`}>
                      {h.status}
                    </span>
                    <span className={`d360-badge ${isOtherSpace ? 'd360-badge-prod' : 'd360-badge-ds'}`}>
                      {hSpace}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="d360-btn d360-btn-sm"
                    title="Copy SQL without switching Data Space"
                    onClick={(e) => {
                      e.stopPropagation();
                      void handleCopySql(h.id, h.sql);
                    }}
                  >
                    {copiedId === h.id ? 'Copied' : 'Copy SQL'}
                  </button>
                </div>
                <div style={{ fontSize: 11, opacity: 0.7, marginTop: 4 }}>
                  {h.rowCount} rows · {h.latencyMs} ms
                </div>
                <div
                  style={{
                    fontSize: 11,
                    fontFamily: 'var(--d360-mono)',
                    marginTop: 4,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap'
                  }}
                >
                  {h.sql}
                </div>
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
}
