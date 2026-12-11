import { useCallback, useEffect, useMemo, useRef, useState, type DragEvent, type KeyboardEvent as ReactKeyboardEvent, type RefObject } from 'react';
import { buildCountSql, buildPreviewSql, buildStarterSql, isSystemD360Object } from '../shared/d360-utils.ts';
import {
  DEFAULT_DATASPACE,
  SCHEMA_GROUP_PAGE_SIZE,
  UI_SQL_PAGE_SIZE,
  UI_SQL_PAGE_SIZE_OPTIONS,
  type CatalogLoadProgress,
  type D360ObjectKind,
  type D360ObjectSummary,
  type QueryHistoryRecord,
  type SavedQueryRecord,
  type SchemaCatalog,
  type SchemaMapSqlHandoff,
  type SchemaMapSqlHandoffEdge,
  type SqlExecutionResult,
  type SqlTabRecord
} from '../shared/types.ts';
import type { SearchMatchSummary } from './payload-search.tsx';
import { ResizeHandle } from './ResizeHandle.tsx';
import { SearchInput } from './SearchInput.tsx';
import { SqlEditor } from './SqlEditor.tsx';
import { SqlJoinBuilderDrawer } from './SqlJoinBuilderDrawer.tsx';
import { SqlResultsTable } from './SqlResultsTable.tsx';
import { SqlTabStrip } from './SqlTabStrip.tsx';
import {
  deleteCachedEditorState,
  editorCacheKey,
  sqlWorkbenchStateKey,
  type SqlTabExecutionState,
  type SqlWorkbenchDrawerMode
} from './sqlWorkbenchStateStore.ts';
import { isPaginatableSqlResult, useSqlQueryExecution, useSqlWorkbenchSession } from './useSqlQueryController.ts';
import {
  applyTabOrder,
  clampNumber,
  copyTextToClipboard,
  D360_OBJECT_DRAG_MIME,
  DEFAULT_EDITOR_HEIGHT_PCT,
  DEFAULT_SIDEBAR_WIDTH,
  MAX_EDITOR_HEIGHT_PCT,
  MAX_SIDEBAR_WIDTH,
  MIN_EDITOR_HEIGHT_PCT,
  MIN_SIDEBAR_WIDTH,
  MIN_SPLIT_PANE_PX
} from './ui-utils.ts';
import { useCrossSpaceQueryLoad } from './useCrossSpaceQueryLoad.ts';
import { useLinkedSavedQuery } from './useLinkedSavedQuery.ts';
import { useSqlPageSize } from './useSqlPageSize.ts';
import { useSqlResultsSearch } from './useSqlResultsSearch.ts';

export interface SqlWorkbenchViewProps {
  projectId: string;
  orgKey: string | null;
  dataspace: string;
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
  pageSize?: number;
  onPageSizeChange?: (next: number) => void;
  tabs: SqlTabRecord[];
  savedQueries: SavedQueryRecord[];
  history: QueryHistoryRecord[];
  rpcCall: <T = unknown>(method: string, args?: Record<string, unknown>) => Promise<T>;
  onWorkbenchChanged: () => void;
  pendingHandoff?: SchemaMapSqlHandoff | null;
  onConsumePendingHandoff?: () => void;
  onSwitchDataspace: (nextDs: string, notice?: string) => Promise<boolean | void>;
  onError: (msg: string | null) => void;
}

const FALLBACK_SPLIT_HEIGHT_PX = 500;
const DEFAULT_DRAWER_WIDTH = 300;
const DEFAULT_JOIN_DRAWER_WIDTH = 400;
const MIN_DRAWER_WIDTH = 220;
const MAX_DRAWER_WIDTH = 640;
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

function resolveHandoffTabSpec(
  handoff: SchemaMapSqlHandoff,
  tabCount: number
): { title: string; sql: string } {
  const sql = handoff.sql ?? (handoff.baseObjectName ? buildPreviewSql(handoff.baseObjectName, 50) : '');
  const title =
    handoff.title ||
    (handoff.baseObjectName
      ? handoff.mode === 'join' && handoff.targetObjectName
        ? `${handoff.baseObjectName}_join.sql`
        : `${handoff.baseObjectName}.sql`
      : `Query ${tabCount + 1}.sql`);
  return { title, sql };
}

export function SqlWorkbenchView(props: SqlWorkbenchViewProps) {
  const {
    projectId,
    orgKey,
    dataspace,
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
  const [pageSize, setPageSize] = useSqlPageSize(props.pageSize, props.onPageSizeChange);
  const [drawerWidth, setDrawerWidth] = useState(DEFAULT_DRAWER_WIDTH);
  const [joinDrawerWidth, setJoinDrawerWidth] = useState(DEFAULT_JOIN_DRAWER_WIDTH);
  const [pendingJoinTarget, setPendingJoinTarget] = useState<{
    seq: number;
    baseObjectName?: string;
    objectName?: string;
    edge?: SchemaMapSqlHandoffEdge;
  } | null>(null);
  const pendingJoinTargetSeqRef = useRef(0);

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

  const spaceKey = `${projectId}::${dataspace}`;
  const [optimisticTabsBySpace, setOptimisticTabsBySpace] = useState<Record<string, SqlTabRecord[]>>({});
  const [titleByTab, setTitleByTab] = useState<Record<string, string>>({});
  const [optimisticTabOrderBySpace, setOptimisticTabOrderBySpace] = useState<Record<string, string[]>>({});
  const titleByTabRef = useRef(titleByTab);
  titleByTabRef.current = titleByTab;

  const addOptimisticTab = useCallback((targetSpaceKey: string, created: SqlTabRecord | null | undefined) => {
    if (!created?.id) return;
    setOptimisticTabsBySpace((prev) => {
      const existing = prev[targetSpaceKey] ?? [];
      if (existing.some((t) => t.id === created.id)) return prev;
      return { ...prev, [targetSpaceKey]: [...existing, created] };
    });
  }, []);

  const effectiveTabs = useMemo(() => {
    const serverIds = new Set(spaceTabs.map((t) => t.id));
    const pendingTabs = (optimisticTabsBySpace[spaceKey] ?? []).filter((t) => !serverIds.has(t.id));
    const base = pendingTabs.length > 0 ? [...spaceTabs, ...pendingTabs] : spaceTabs;
    const ordered = applyTabOrder(base, optimisticTabOrderBySpace[spaceKey]);
    return ordered.map((t) => (titleByTab[t.id] ? { ...t, title: titleByTab[t.id] } : t));
  }, [spaceTabs, optimisticTabsBySpace, spaceKey, titleByTab, optimisticTabOrderBySpace]);

  // Prune optimistic tabs once server workbench tabs include them.
  useEffect(() => {
    const serverIds = new Set(spaceTabs.map((t) => t.id));
    setOptimisticTabsBySpace((prev) => {
      const pending = prev[spaceKey];
      if (!pending || pending.length === 0) return prev;
      const remaining = pending.filter((t) => !serverIds.has(t.id));
      if (remaining.length === pending.length) return prev;
      const next = { ...prev };
      if (remaining.length > 0) next[spaceKey] = remaining;
      else delete next[spaceKey];
      return next;
    });
  }, [spaceTabs, spaceKey]);
  const effectiveTabsRef = useRef(effectiveTabs);
  effectiveTabsRef.current = effectiveTabs;

  const spaceSavedQueries = useMemo(
    () => savedQueries.filter((q) => (q.dataspace || DEFAULT_DATASPACE) === dataspace),
    [savedQueries, dataspace]
  );

  const spaceHistory = useMemo(
    () => history.filter((h) => (h.dataspace || DEFAULT_DATASPACE) === dataspace),
    [history, dataspace]
  );

  const saveTimers = useRef(new Map<string, { timer: ReturnType<typeof setTimeout>; save: () => void }>()).current;
  const pendingSaves = useRef(new Map<string, Promise<void>>()).current;
  const reorderSeqBySpace = useRef(new Map<string, number>()).current;
  const pendingReorderBySpace = useRef(new Map<string, Promise<void>>()).current;
  const closingTabs = useRef(new Set<string>()).current;
  const ensuringSpaces = useRef(new Set<string>()).current;
  const stopAllPollsRef = useRef<() => void>(() => {});
  const currentSpaceKeyRef = useRef(spaceKey);
  currentSpaceKeyRef.current = spaceKey;
  const isMountedRef = useRef(true);
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const flushPendingSaves = useCallback(() => {
    const entries = Array.from(saveTimers.values());
    saveTimers.clear();
    for (const { timer, save } of entries) {
      clearTimeout(timer);
      save();
    }
  }, [saveTimers]);

  const workbenchStateKey = sqlWorkbenchStateKey(projectId, orgKey, dataspace);
  const { isSynced, session, committedRef, updateSession } = useSqlWorkbenchSession({
    workbenchStateKey,
    fallbackTabId: effectiveTabs[0]?.id ?? '',
    onBeforeContextSwitch: () => {
      flushPendingSaves();
      stopAllPollsRef.current();
    },
    onUnmount: () => {
      flushPendingSaves();
      stopAllPollsRef.current();
    }
  });

  const { activeTabId, draftByTab, tabResults, drawer, showAllSpaces } = session;
  const linkedSavedQueryByTab = session.linkedSavedQueryByTab ?? {};

  const setActiveTabId = useCallback(
    (nextId: string) => {
      updateSession((prev) => (prev.activeTabId === nextId ? prev : { ...prev, activeTabId: nextId }));
    },
    [updateSession]
  );

  const setDraftByTab = useCallback(
    (updater: (prev: Record<string, string>) => Record<string, string>) => {
      updateSession((prev) => {
        const nextDrafts = updater(prev.draftByTab);
        return nextDrafts === prev.draftByTab ? prev : { ...prev, draftByTab: nextDrafts };
      });
    },
    [updateSession]
  );

  const activeTab = effectiveTabs.find((t) => t.id === activeTabId) ?? effectiveTabs[0];
  const currentSql = activeTab ? (draftByTab[activeTab.id] ?? activeTab.sql) : '';

  const {
    saveTitle,
    setSaveTitle,
    linkedSavedQuery,
    hasLinkedSavedChanges,
    updatingSavedQueryIds,
    justUpdatedSavedQueryId,
    setLinkedSavedQueryForTab,
    handleSaveCurrentQuery,
    handleUpdateSavedQuery,
    handleDeleteSavedQuery
  } = useLinkedSavedQuery({
    projectId,
    dataspace,
    workbenchStateKey,
    activeTab,
    currentSql,
    spaceSavedQueries,
    linkedSavedQueryByTab,
    committedRef,
    effectiveTabsRef,
    closingTabs,
    updateSession,
    rpcCall,
    onWorkbenchChanged,
    onError
  });

  const setDrawer = useCallback(
    (nextDrawer: SqlWorkbenchDrawerMode) => {
      updateSession((prev) => (prev.drawer === nextDrawer ? prev : { ...prev, drawer: nextDrawer }));
    },
    [updateSession]
  );

  const setShowAllSpaces = useCallback(
    (nextShow: boolean) => {
      updateSession((prev) => (prev.showAllSpaces === nextShow ? prev : { ...prev, showAllSpaces: nextShow }));
    },
    [updateSession]
  );

  const updateTabResult = useCallback(
    (tabId: string, updater: (prev: SqlTabExecutionState | undefined) => SqlTabExecutionState | null) => {
      updateSession((prev) => {
        const nextEntry = updater(prev.tabResults[tabId]);
        if (nextEntry === null) {
          if (!(tabId in prev.tabResults)) return prev;
          const next = { ...prev.tabResults };
          delete next[tabId];
          return { ...prev, tabResults: next };
        }
        return { ...prev, tabResults: { ...prev.tabResults, [tabId]: nextEntry } };
      });
    },
    [updateSession]
  );

  const queryExec = useSqlQueryExecution({
    workbenchStateKey,
    isSynced,
    projectId,
    orgKey,
    dataspace,
    pageSize,
    tabResults,
    committedRef,
    updateTabResult,
    closingTabs,
    rpcCall,
    onWorkbenchChanged,
    onError
  });
  stopAllPollsRef.current = queryExec.stopAllPolls;

  const [insertRequest, setInsertRequest] = useState<{ seq: number; text: string } | null>(null);
  const [exporting, setExporting] = useState(false);

  // Drag-and-drop state for dragging Schema Explorer objects onto the SQL editor.
  const [draggingObjectName, setDraggingObjectName] = useState<string | null>(null);
  const [editorDropActive, setEditorDropActive] = useState(false);
  const editorDragDepthRef = useRef(0);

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

  // Clear optimistic tab order once server tabs reflect the persisted order.
  useEffect(() => {
    setOptimisticTabOrderBySpace((prev) => {
      const override = prev[spaceKey];
      if (!override) return prev;
      const serverIds = spaceTabs.map((t) => t.id);
      if (override.length === serverIds.length && override.every((id, idx) => id === serverIds[idx])) {
        const next = { ...prev };
        delete next[spaceKey];
        return next;
      }
      return prev;
    });
  }, [spaceTabs, spaceKey]);



  // Only reset activeTabId once restored state has synced and the stored activeTabId no longer exists.
  useEffect(() => {
    if (isSynced && effectiveTabs.length > 0 && !effectiveTabs.some((t) => t.id === activeTabId)) {
      setActiveTabId(effectiveTabs[0].id);
    }
  }, [isSynced, effectiveTabs, activeTabId, setActiveTabId]);



  const activeTabExec = activeTab ? tabResults[activeTab.id] : undefined;
  const running = Boolean(activeTabExec?.running);
  const submitting = Boolean(activeTabExec?.submitting);
  const paging = Boolean(activeTabExec?.paging);
  const result = activeTabExec?.result ?? null;
  const canPaginateResult = isPaginatableSqlResult(result);
  const pageOffset = activeTabExec?.pageOffset ?? 0;
  const resultPageSize = activeTabExec?.pageSize ?? UI_SQL_PAGE_SIZE;
  const displayedPageSize = canPaginateResult ? resultPageSize : pageSize;

  const resultsSearchCtrl = useSqlResultsSearch({ activeTabId: activeTab?.id, result });

  const runningTabIds = useMemo(() => {
    const ids = new Set<string>();
    for (const [tabId, entry] of Object.entries(tabResults)) {
      if (entry.running) ids.add(tabId);
    }
    return ids;
  }, [tabResults]);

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

  const handleReplaceWithGeneratedSql = (sql: string) => {
    setLinkedSavedQueryForTab(activeTab?.id, null);
    handleSqlChange(sql);
  };

  const handleClearQuery = () => {
    if (!activeTab || currentSql.length === 0) return;
    handleSqlChange('');
  };

  const handleRenameTab = async (tab: SqlTabRecord, rawTitle: string) => {
    const trimmed = rawTitle.trim();
    if (!trimmed || trimmed === tab.title || closingTabs.has(tab.id)) return;

    const scheduled = saveTimers.get(tab.id);
    if (scheduled) {
      clearTimeout(scheduled.timer);
      saveTimers.delete(tab.id);
    }

    const latestSql = committedRef.current.state.draftByTab[tab.id] ?? tab.sql;
    const tabDataspace = tab.dataspace || dataspace;

    setTitleByTab((prev) => ({ ...prev, [tab.id]: trimmed }));
    setOptimisticTabsBySpace((prev) => {
      const pending = prev[spaceKey];
      if (!pending || !pending.some((t) => t.id === tab.id)) return prev;
      return { ...prev, [spaceKey]: pending.map((t) => (t.id === tab.id ? { ...t, title: trimmed } : t)) };
    });

    await enqueueTabSave(tab.id, trimmed, latestSql, tabDataspace);
  };

  const handleReorderTabs = (nextTabIds: string[]) => {
    if (nextTabIds.length <= 1) return Promise.resolve();
    const targetSpace = dataspace;
    const targetSpaceKey = `${projectId}::${targetSpace}`;
    const seq = (reorderSeqBySpace.get(targetSpaceKey) ?? 0) + 1;
    reorderSeqBySpace.set(targetSpaceKey, seq);
    setOptimisticTabOrderBySpace((prev) => ({ ...prev, [targetSpaceKey]: nextTabIds }));

    const prevChain = pendingReorderBySpace.get(targetSpaceKey) ?? Promise.resolve();
    const task = prevChain
      .catch(() => {})
      .then(async () => {
        try {
          await rpcCall('workbench.reorderTabs', {
            projectId,
            dataspace: targetSpace,
            tabIds: nextTabIds
          });
          if (reorderSeqBySpace.get(targetSpaceKey) === seq) {
            onWorkbenchChanged();
          }
        } catch (err) {
          if (reorderSeqBySpace.get(targetSpaceKey) === seq) {
            setOptimisticTabOrderBySpace((prev) => {
              if (!prev[targetSpaceKey]) return prev;
              const next = { ...prev };
              delete next[targetSpaceKey];
              return next;
            });
            // Refresh from server so rollback reflects any earlier reorder that already succeeded.
            onWorkbenchChanged();
            onError(err instanceof Error ? err.message : String(err));
          }
        }
      })
      .finally(() => {
        if (pendingReorderBySpace.get(targetSpaceKey) === task) {
          pendingReorderBySpace.delete(targetSpaceKey);
        }
      });
    pendingReorderBySpace.set(targetSpaceKey, task);
    return task;
  };

  const { consumePendingLoadForSpace, loadQueryFromDrawer: handleLoadQueryFromDrawer } = useCrossSpaceQueryLoad({
    dataspace,
    isSynced,
    activeTab,
    onApplySql: handleSqlChange,
    onSetLinkedSavedQuery: setLinkedSavedQueryForTab,
    onSwitchDataspace,
    onError
  });

  const consumedHandoffSeqRef = useRef<number>(0);
  const inFlightHandoffSeqRef = useRef<number | null>(null);
  const failedHandoffSeqRef = useRef<number | null>(null);
  const handoffSavingSpacesRef = useRef<Set<string>>(new Set());
  const [failedHandoff, setFailedHandoff] = useState<SchemaMapSqlHandoff | null>(null);
  const pendingHandoff = props.pendingHandoff ?? null;
  const onConsumePendingHandoff = props.onConsumePendingHandoff;

  // Ensure each visited Data Space has at least one persisted SQL tab with a space-aware starter query.
  useEffect(() => {
    if (spaceTabs.length > 0) {
      ensuringSpaces.delete(spaceKey);
      return;
    }
    if (pendingHandoff || handoffSavingSpacesRef.current.has(spaceKey) || (optimisticTabsBySpace[spaceKey]?.length ?? 0) > 0) return;
    if (!isSynced || !orgKey || (tabs.length === 0 && !catalog)) return;
    if (ensuringSpaces.has(spaceKey)) return;
    ensuringSpaces.add(spaceKey);

    const targetSpaceKey = spaceKey;
    const targetDataspace = dataspace;
    const pendingForSpace = consumePendingLoadForSpace(targetDataspace);
    const starterSql =
      pendingForSpace?.sql ??
      buildStarterSql(targetDataspace, {
        prefix: effectiveDataspacePrefix
      });
    const pendingSavedQueryId = pendingForSpace?.savedQueryId;

    void rpcCall<SqlTabRecord>('workbench.saveTab', {
      projectId,
      title: 'Query 1.sql',
      sql: starterSql,
      dataspace: targetDataspace
    })
      .then((created) => {
        if (!isMountedRef.current) return;
        if (currentSpaceKeyRef.current === targetSpaceKey && created?.id) {
          addOptimisticTab(targetSpaceKey, created);
          setActiveTabId(created.id);
          if (pendingSavedQueryId) {
            setLinkedSavedQueryForTab(created.id, pendingSavedQueryId);
          }
        }
        onWorkbenchChanged();
      })
      .catch((err) => {
        ensuringSpaces.delete(targetSpaceKey);
        if (isMountedRef.current && currentSpaceKeyRef.current === targetSpaceKey) {
          onError(err instanceof Error ? err.message : String(err));
        }
      });
  }, [
    projectId,
    orgKey,
    dataspace,
    spaceKey,
    isSynced,
    effectiveDataspacePrefix,
    catalog,
    tabs.length,
    spaceTabs.length,
    pendingHandoff,
    optimisticTabsBySpace,
    addOptimisticTab,
    consumePendingLoadForSpace,
    rpcCall,
    setActiveTabId,
    setLinkedSavedQueryForTab,
    onWorkbenchChanged,
    onError,
    ensuringSpaces
  ]);

  const insertToken = (text: string) => {
    setInsertRequest((prev) => ({ seq: (prev?.seq ?? 0) + 1, text }));
  };

  const handleSidebarDelta = (deltaPx: number) => {
    const containerWidth = workspaceRef.current?.getBoundingClientRect().width ?? 0;
    const dynamicMax = containerWidth > 0 ? Math.min(MAX_SIDEBAR_WIDTH, Math.floor(containerWidth * 0.6)) : MAX_SIDEBAR_WIDTH;
    const upperBound = Math.max(MIN_SIDEBAR_WIDTH, dynamicMax);
    setSidebarWidth((prev) => clampNumber(prev + deltaPx, MIN_SIDEBAR_WIDTH, upperBound));
  };

  const activeDrawerWidth = drawer === 'join' ? joinDrawerWidth : drawerWidth;

  const handleDrawerDelta = (deltaPx: number) => {
    if (drawer === 'join') {
      setJoinDrawerWidth((prev) => clampNumber(prev - deltaPx, MIN_DRAWER_WIDTH, MAX_DRAWER_WIDTH));
    } else {
      setDrawerWidth((prev) => clampNumber(prev - deltaPx, MIN_DRAWER_WIDTH, MAX_DRAWER_WIDTH));
    }
  };

  const closeDrawer = () => {
    setPendingJoinTarget(null);
    setDrawer('none');
  };

  const toggleDrawer = (target: Exclude<SqlWorkbenchDrawerMode, 'none'>) => {
    if (drawer === target) {
      closeDrawer();
    } else {
      if (drawer === 'join') setPendingJoinTarget(null);
      setDrawer(target);
    }
  };

  const handleJoinObjectFromSchema = (objectName: string) => {
    setDrawer('join');
    pendingJoinTargetSeqRef.current += 1;
    setPendingJoinTarget({ seq: pendingJoinTargetSeqRef.current, objectName });
  };

  const openJoinDrawerForHandoff = useCallback((handoff: SchemaMapSqlHandoff) => {
    setDrawer('join');
    if (handoff.baseObjectName || handoff.targetObjectName) {
      pendingJoinTargetSeqRef.current += 1;
      setPendingJoinTarget({
        seq: pendingJoinTargetSeqRef.current,
        baseObjectName: handoff.baseObjectName,
        objectName: handoff.targetObjectName,
        edge: handoff.edge
      });
    }
  }, []);

  const applyCreatedHandoffTab = useCallback(
    (handoff: SchemaMapSqlHandoff, targetSpaceKey: string, created: SqlTabRecord | undefined, sql: string) => {
      if (!isMountedRef.current) return;
      consumedHandoffSeqRef.current = handoff.seq;
      failedHandoffSeqRef.current = null;
      setFailedHandoff(null);
      onConsumePendingHandoff?.();
      if (currentSpaceKeyRef.current === targetSpaceKey && created?.id) {
        addOptimisticTab(targetSpaceKey, created);
        setDraftByTab((prev) => ({ ...prev, [created.id]: sql }));
        setActiveTabId(created.id);
        if (handoff.mode === 'join') openJoinDrawerForHandoff(handoff);
      }
      onWorkbenchChanged();
    },
    [addOptimisticTab, onConsumePendingHandoff, onWorkbenchChanged, openJoinDrawerForHandoff, setActiveTabId, setDraftByTab]
  );

  const createTabFromHandoff = useCallback(
    async (handoff: SchemaMapSqlHandoff) => {
      const { title, sql } = resolveHandoffTabSpec(handoff, effectiveTabsRef.current.length);
      if (!sql) {
        consumedHandoffSeqRef.current = handoff.seq;
        setFailedHandoff(null);
        onConsumePendingHandoff?.();
        if (handoff.mode === 'join') openJoinDrawerForHandoff(handoff);
        return;
      }
      const targetSpaceKey = spaceKey;
      inFlightHandoffSeqRef.current = handoff.seq;
      handoffSavingSpacesRef.current.add(targetSpaceKey);
      ensuringSpaces.add(targetSpaceKey);
      try {
        const created = await rpcCall<SqlTabRecord>('workbench.saveTab', { projectId, title, sql, dataspace });
        applyCreatedHandoffTab(handoff, targetSpaceKey, created, sql);
      } catch (err) {
        ensuringSpaces.delete(targetSpaceKey);
        failedHandoffSeqRef.current = handoff.seq;
        if (isMountedRef.current) setFailedHandoff(handoff);
        onError(err instanceof Error ? err.message : String(err));
      } finally {
        if (inFlightHandoffSeqRef.current === handoff.seq) inFlightHandoffSeqRef.current = null;
        handoffSavingSpacesRef.current.delete(targetSpaceKey);
      }
    },
    [applyCreatedHandoffTab, dataspace, ensuringSpaces, onConsumePendingHandoff, onError, openJoinDrawerForHandoff, projectId, rpcCall, spaceKey]
  );

  useEffect(() => {
    if (!pendingHandoff || !isSynced) return;
    if (
      consumedHandoffSeqRef.current === pendingHandoff.seq ||
      inFlightHandoffSeqRef.current === pendingHandoff.seq ||
      failedHandoffSeqRef.current === pendingHandoff.seq
    ) {
      return;
    }
    void createTabFromHandoff(pendingHandoff);
  }, [pendingHandoff, isSynced, createTabFromHandoff]);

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

  const handleRunSql = () => queryExec.runSql(activeTab?.id, currentSql);
  const handleCancelSql = () => queryExec.cancelSql(activeTab?.id, result);
  const handleClearResults = () => queryExec.clearTabResult(activeTab?.id, running);
  const handlePage = (nextOffset: number) => queryExec.fetchPage(activeTab?.id, result, nextOffset);

  const handlePageSizeChange = (rawSize: number) => {
    const nextSize = setPageSize(rawSize);
    queryExec.changePageSize(activeTab?.id, nextSize);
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
        prefix: effectiveDataspacePrefix
      });
      const created = await rpcCall<SqlTabRecord>('workbench.saveTab', {
        projectId,
        title: `Query ${effectiveTabs.length + 1}.sql`,
        sql: starterSql,
        dataspace
      });
      if (created?.id) {
        addOptimisticTab(spaceKey, created);
        setActiveTabId(created.id);
      }
      onWorkbenchChanged();
    } catch (err) {
      onError(err instanceof Error ? err.message : String(err));
    }
  };

  const handleCloseTab = async (tabId: string) => {
    if (effectiveTabs.length <= 1 || closingTabs.has(tabId)) return;
    const originStateKey = workbenchStateKey;
    const originOrgKey = orgKey;
    const originDataspace = dataspace;
    closingTabs.add(tabId);

    const scheduled = saveTimers.get(tabId);
    if (scheduled) {
      clearTimeout(scheduled.timer);
      scheduled.save();
    }
    try {
      await pendingSaves.get(tabId);
      await rpcCall('workbench.deleteTab', { projectId, tabId });
      queryExec.cleanupDeletedTab(tabId, {
        stateKey: originStateKey,
        orgKey: originOrgKey,
        dataspace: originDataspace
      });
      if (committedRef.current.ownerKey === originStateKey) {
        setDraftByTab((prev) => {
          if (!(tabId in prev)) return prev;
          const next = { ...prev };
          delete next[tabId];
          return next;
        });
        setLinkedSavedQueryForTab(tabId, null);
      }
      setOptimisticTabsBySpace((prev) => {
        const pending = prev[spaceKey];
        if (!pending || !pending.some((t) => t.id === tabId)) return prev;
        const remaining = pending.filter((t) => t.id !== tabId);
        const next = { ...prev };
        if (remaining.length > 0) next[spaceKey] = remaining;
        else delete next[spaceKey];
        return next;
      });
      deleteCachedEditorState(editorCacheKey(originStateKey, tabId));
      onWorkbenchChanged();
    } catch (err) {
      onError(err instanceof Error ? err.message : String(err));
    } finally {
      closingTabs.delete(tabId);
    }
  };



  const isSchemaObjectDrag = (e: DragEvent): boolean =>
    Boolean(draggingObjectName) || Array.from(e.dataTransfer?.types ?? []).includes(D360_OBJECT_DRAG_MIME);

  const handleEditorDragEnterCapture = (e: DragEvent<HTMLDivElement>) => {
    if (!isSchemaObjectDrag(e)) return;
    e.preventDefault();
    editorDragDepthRef.current += 1;
    setEditorDropActive(true);
  };

  const handleEditorDragOverCapture = (e: DragEvent<HTMLDivElement>) => {
    if (!isSchemaObjectDrag(e)) return;
    e.preventDefault();
    if (e.dataTransfer) {
      e.dataTransfer.dropEffect = 'copy';
    }
    if (!editorDropActive) setEditorDropActive(true);
  };

  const handleEditorDragLeaveCapture = (e: DragEvent<HTMLDivElement>) => {
    if (!isSchemaObjectDrag(e)) return;
    editorDragDepthRef.current = Math.max(0, editorDragDepthRef.current - 1);
    if (editorDragDepthRef.current === 0) {
      setEditorDropActive(false);
    }
  };

  const handleEditorDropCapture = (e: DragEvent<HTMLDivElement>) => {
    if (!isSchemaObjectDrag(e)) return;
    e.preventDefault();
    e.stopPropagation();
    const rawDroppedName = e.dataTransfer?.getData(D360_OBJECT_DRAG_MIME)?.trim() || draggingObjectName || '';
    editorDragDepthRef.current = 0;
    setEditorDropActive(false);
    setDraggingObjectName(null);
    if (!rawDroppedName) return;
    const matchedObject = catalog?.objects.find((obj) => obj.name === rawDroppedName);
    if (matchedObject) {
      handleReplaceWithGeneratedSql(buildPreviewSql(matchedObject.name));
    }
  };

  return (
    <div className="d360-workspace" ref={workspaceRef}>
      <SchemaExplorer
        orgKey={orgKey}
        dataspace={dataspace}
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
        onGenerateSql={handleReplaceWithGeneratedSql}
        onJoinObject={handleJoinObjectFromSchema}
        onObjectDragStart={(name) => setDraggingObjectName(name)}
        onObjectDragEnd={() => {
          editorDragDepthRef.current = 0;
          setEditorDropActive(false);
          setDraggingObjectName(null);
        }}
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
        {failedHandoff && (
          <div className="d360-setup-banner" role="alert">
            <span>Could not save tab from Schema Map handoff.</span>
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                type="button"
                className="d360-btn d360-btn-sm d360-btn-primary"
                onClick={() => {
                  failedHandoffSeqRef.current = null;
                  setFailedHandoff(null);
                  onError(null);
                  void createTabFromHandoff(failedHandoff);
                }}
              >
                Retry
              </button>
              <button
                type="button"
                className="d360-btn d360-btn-sm"
                onClick={() => {
                  consumedHandoffSeqRef.current = failedHandoff.seq;
                  failedHandoffSeqRef.current = null;
                  setFailedHandoff(null);
                  onConsumePendingHandoff?.();
                }}
              >
                Dismiss
              </button>
            </div>
          </div>
        )}
        <SqlTabStrip
          tabs={effectiveTabs}
          activeTabId={activeTab?.id ?? ''}
          runningTabIds={runningTabIds}
          drawer={drawer}
          savedCount={spaceSavedQueries.length}
          historyCount={spaceHistory.length}
          onSelectTab={setActiveTabId}
          onNewTab={() => void handleNewTab()}
          onRenameTab={(tab, nextTitle) => void handleRenameTab(tab, nextTitle)}
          onCloseTab={(id) => void handleCloseTab(id)}
          onReorderTabs={(nextIds) => void handleReorderTabs(nextIds)}
          onToggleDrawer={toggleDrawer}
        />

        <div className="d360-split-vertical" ref={splitContainerRef}>
          <div
            className={`d360-editor-pane${editorDropActive ? ' d360-editor-drop-active' : ''}`}
            data-testid="d360-editor-pane"
            style={{ flex: `0 0 ${editorHeightPct}%`, height: `${editorHeightPct}%` }}
            onDragEnterCapture={handleEditorDragEnterCapture}
            onDragOverCapture={handleEditorDragOverCapture}
            onDragLeaveCapture={handleEditorDragLeaveCapture}
            onDropCapture={handleEditorDropCapture}
          >
            <SqlEditorToolbar
              orgKey={orgKey}
              dataspace={dataspace}
              apiVersion={apiVersion}
              running={running}
              submitting={submitting}
              result={result}
              canClearQuery={Boolean(activeTab && currentSql.length > 0)}
              canSaveSql={Boolean(currentSql.trim())}
              linkedSavedQuery={linkedSavedQuery}
              hasLinkedSavedChanges={hasLinkedSavedChanges}
              updatingSavedQuery={Boolean(linkedSavedQuery && updatingSavedQueryIds.has(linkedSavedQuery.id))}
              justUpdatedSavedQuery={Boolean(linkedSavedQuery && justUpdatedSavedQueryId === linkedSavedQuery.id)}
              onRun={() => void handleRunSql()}
              onCancel={() => void handleCancelSql()}
              joinDrawerOpen={drawer === 'join'}
              onToggleJoinDrawer={() => toggleDrawer('join')}
              onClearQuery={handleClearQuery}
              onSaveLinkedUpdates={() => {
                if (linkedSavedQuery) void handleUpdateSavedQuery(linkedSavedQuery);
              }}
              onUnlinkSavedQuery={() => setLinkedSavedQueryForTab(activeTab?.id, null)}
            />

            <SqlEditor
              contextKey={workbenchStateKey}
              tabId={activeTab?.id}
              value={currentSql}
              onChange={handleSqlChange}
              onRun={() => void handleRunSql()}
              catalog={visibleCatalog}
              onDescribeObject={onDescribeObject}
              insertRequest={insertRequest}
            />

            {editorDropActive && (
              <div className="d360-editor-drop-overlay" data-testid="d360-editor-drop-overlay" aria-hidden="true">
                <div className="d360-editor-drop-badge">
                  Drop to preview <code>{draggingObjectName || 'object'}</code> (LIMIT 50)
                </div>
              </div>
            )}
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
          <div
            className="d360-results-pane"
            data-testid="d360-results-pane"
            onKeyDown={resultsSearchCtrl.handleResultsPaneKeyDown}
          >
            <SqlResultsBar
              result={result}
              canPaginate={canPaginateResult}
              pageOffset={pageOffset}
              pageSize={displayedPageSize}
              running={running}
              submitting={submitting}
              paging={paging}
              exporting={exporting}
              resultsSearch={resultsSearchCtrl.query}
              searchActive={resultsSearchCtrl.searchActive}
              activeMatchIndex={resultsSearchCtrl.activeMatchIndex}
              matchSummary={resultsSearchCtrl.matchSummary}
              searchInputRef={resultsSearchCtrl.inputRef}
              onSearchChange={resultsSearchCtrl.setQuery}
              onSearchKeyDown={resultsSearchCtrl.handleSearchKeyDown}
              onPrevMatch={resultsSearchCtrl.stepPrev}
              onNextMatch={resultsSearchCtrl.stepNext}
              onPageSizeChange={handlePageSizeChange}
              onPrevPage={() => void handlePage(Math.max(0, pageOffset - resultPageSize))}
              onNextPage={() => void handlePage(pageOffset + resultPageSize)}
              onExport={(fmt) => void handleExport(fmt)}
              onClearResults={handleClearResults}
            />

            {result && result.warnings.length > 0 && (
              <div className="d360-prod-strip" data-testid="d360-sql-warnings" role="status">
                ⚠ {result.warnings.join(' · ')}
              </div>
            )}

            <SqlResultsTable
              result={result}
              searchQuery={resultsSearchCtrl.debouncedQuery}
              activeMatchIndex={resultsSearchCtrl.activeMatchIndex}
              onMatchSummaryChange={resultsSearchCtrl.setMatchSummary}
            />
          </div>
        </div>
      </div>

      {drawer !== 'none' && (
        <>
          <ResizeHandle
            orientation="vertical"
            ariaLabel={drawer === 'join' ? 'Resize Join Builder drawer width' : 'Resize Saved and History drawer width'}
            valueNow={activeDrawerWidth}
            valueMin={MIN_DRAWER_WIDTH}
            valueMax={MAX_DRAWER_WIDTH}
            step={16}
            onDelta={handleDrawerDelta}
            onStep={(delta) => handleDrawerDelta(delta)}
            onReset={() =>
              drawer === 'join' ? setJoinDrawerWidth(DEFAULT_JOIN_DRAWER_WIDTH) : setDrawerWidth(DEFAULT_DRAWER_WIDTH)
            }
          />
          {drawer === 'join' ? (
            <SqlJoinBuilderDrawer
              key={`${orgKey ?? ''}::${dataspace}::${activeTab?.id ?? 'default'}`}
              width={joinDrawerWidth}
              orgKey={orgKey}
              dataspace={dataspace}
              catalog={visibleCatalog}
              currentSql={currentSql}
              pendingTarget={pendingJoinTarget}
              onConsumePendingTarget={() => setPendingJoinTarget(null)}
              rpcCall={rpcCall}
              onDescribeObject={onDescribeObject}
              onInsertJoins={handleSqlChange}
              onReplaceQuery={handleReplaceWithGeneratedSql}
              onClose={closeDrawer}
            />
          ) : (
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
              canSaveCurrentSql={Boolean(currentSql.trim())}
              activeTabId={activeTab?.id ?? ''}
              linkedSavedQueryId={linkedSavedQuery?.id ?? null}
              hasLinkedSavedChanges={hasLinkedSavedChanges}
              updatingSavedQueryIds={updatingSavedQueryIds}
              justUpdatedSavedQueryId={justUpdatedSavedQueryId}
              onClose={() => setDrawer('none')}
              handleSaveCurrentQuery={handleSaveCurrentQuery}
              onUpdateSavedQuery={handleUpdateSavedQuery}
              onLoadQuery={handleLoadQueryFromDrawer}
              onDeleteSavedQuery={handleDeleteSavedQuery}
            />
          )}
        </>
      )}
    </div>
  );
}

interface LinkedSavedQueryBarProps {
  savedQuery: SavedQueryRecord;
  canSaveSql: boolean;
  hasChanges: boolean;
  updating: boolean;
  justUpdated: boolean;
  onSaveUpdates: () => void;
  onUnlink: () => void;
}

function LinkedSavedQueryBar({
  savedQuery,
  canSaveSql,
  hasChanges,
  updating,
  justUpdated,
  onSaveUpdates,
  onUnlink
}: LinkedSavedQueryBarProps) {
  return (
    <div className="d360-saved-link-bar" data-testid="d360-linked-saved-query">
      <span className="d360-saved-link-label" title={`Linked saved query: ${savedQuery.title}`}>
        ★ {savedQuery.title}
        {hasChanges && (
          <span className="d360-modified-dot" title="Unsaved changes" aria-label="Unsaved changes" />
        )}
      </span>
      <button
        type="button"
        className={`d360-btn d360-btn-sm ${hasChanges ? 'd360-btn-primary' : ''}`}
        disabled={!canSaveSql || !hasChanges || updating}
        onClick={onSaveUpdates}
        title={`Save updates to "${savedQuery.title}"`}
      >
        {updating ? 'Saving…' : justUpdated ? 'Saved ✓' : 'Save Updates'}
      </button>
      <button
        type="button"
        className="d360-doc-tab-btn"
        aria-label="Unlink saved query"
        title="Detach tab from saved query"
        onClick={onUnlink}
      >
        ×
      </button>
    </div>
  );
}

interface SqlEditorToolbarProps {
  orgKey: string | null;
  dataspace: string;
  apiVersion: string;
  running: boolean;
  submitting: boolean;
  result: SqlExecutionResult | null;
  canClearQuery: boolean;
  canSaveSql: boolean;
  linkedSavedQuery: SavedQueryRecord | null;
  hasLinkedSavedChanges: boolean;
  updatingSavedQuery: boolean;
  justUpdatedSavedQuery: boolean;
  joinDrawerOpen: boolean;
  onToggleJoinDrawer: () => void;
  onRun: () => void;
  onCancel: () => void;
  onClearQuery: () => void;
  onSaveLinkedUpdates: () => void;
  onUnlinkSavedQuery: () => void;
}

function SqlEditorToolbar(props: SqlEditorToolbarProps) {
  const { orgKey, dataspace, apiVersion, running, submitting, result, linkedSavedQuery } = props;
  const statusClass =
    result?.status === 'FINISHED'
      ? 'd360-badge-rt'
      : result?.status === 'FAILED'
        ? 'd360-badge-danger'
        : 'd360-badge-prod';
  const statusProgressPct =
    result &&
    (result.status === 'PENDING' || result.status === 'RUNNING') &&
    typeof result.progress === 'number' &&
    Number.isFinite(result.progress)
      ? Math.round(Math.min(1, Math.max(0, result.progress)) * 100)
      : null;
  return (
    <div className="d360-editor-toolbar">
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <button type="button" className="d360-btn d360-btn-primary" onClick={props.onRun} disabled={running || !orgKey}>
          ▶ {running ? 'Running…' : 'Run Query'}
        </button>
        <button
          type="button"
          className="d360-btn d360-btn-danger"
          onClick={props.onCancel}
          disabled={!running || submitting || !result?.queryId}
        >
          ■ Cancel
        </button>
        <button
          type="button"
          className="d360-btn"
          onClick={props.onClearQuery}
          disabled={!props.canClearQuery}
          title="Clear SQL query in this tab"
        >
          Clear Query
        </button>
        <button
          type="button"
          className={`d360-btn${props.joinDrawerOpen ? ' d360-btn-primary' : ''}`}
          onClick={props.onToggleJoinDrawer}
          title="Build multi-table Data 360 SQL JOIN clauses"
        >
          + Join Table
        </button>
        {linkedSavedQuery && (
          <LinkedSavedQueryBar
            savedQuery={linkedSavedQuery}
            canSaveSql={props.canSaveSql}
            hasChanges={props.hasLinkedSavedChanges}
            updating={props.updatingSavedQuery}
            justUpdated={props.justUpdatedSavedQuery}
            onSaveUpdates={props.onSaveLinkedUpdates}
            onUnlink={props.onUnlinkSavedQuery}
          />
        )}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 11.5 }}>
        {result && (
          <span className={`d360-badge ${statusClass}`} data-testid="d360-sql-status-badge">
            {statusProgressPct !== null ? `${result.status} · ${statusProgressPct}%` : result.status}
          </span>
        )}
        <code style={{ opacity: 0.7 }}>
          POST /services/data/{apiVersion}/ssot/query-sql?dataspace={dataspace}
        </code>
      </div>
    </div>
  );
}

interface SqlResultsPaginationProps {
  canPaginate: boolean;
  hasMore: boolean;
  pageOffset: number;
  pageSize: number;
  busy: boolean;
  onPageSizeChange: (nextSize: number) => void;
  onPrevPage: () => void;
  onNextPage: () => void;
}

function SqlResultsPagination({
  canPaginate,
  hasMore,
  pageOffset,
  pageSize,
  busy,
  onPageSizeChange,
  onPrevPage,
  onNextPage
}: SqlResultsPaginationProps) {
  return (
    <>
      <select
        className="d360-page-size-select"
        aria-label="Rows per page"
        title="Rows per page"
        value={pageSize}
        disabled={busy}
        onChange={(e) => onPageSizeChange(Number(e.target.value))}
      >
        {UI_SQL_PAGE_SIZE_OPTIONS.map((size) => (
          <option key={size} value={size}>
            {size} / page
          </option>
        ))}
      </select>
      <button type="button" className="d360-btn d360-btn-sm" disabled={!canPaginate || busy || pageOffset === 0} onClick={onPrevPage}>
        ◀ Prev
      </button>
      <button type="button" className="d360-btn d360-btn-sm" disabled={!canPaginate || busy || !hasMore} onClick={onNextPage}>
        Next ▶
      </button>
    </>
  );
}

interface SqlResultsBarProps {
  result: SqlExecutionResult | null;
  canPaginate: boolean;
  pageOffset: number;
  pageSize: number;
  running: boolean;
  submitting: boolean;
  paging: boolean;
  exporting: boolean;
  resultsSearch: string;
  searchActive: boolean;
  activeMatchIndex: number;
  matchSummary: SearchMatchSummary;
  searchInputRef: RefObject<HTMLInputElement | null>;
  onSearchChange: (value: string) => void;
  onSearchKeyDown: (e: ReactKeyboardEvent<HTMLInputElement>) => void;
  onPrevMatch: () => void;
  onNextMatch: () => void;
  onPageSizeChange: (nextSize: number) => void;
  onPrevPage: () => void;
  onNextPage: () => void;
  onExport: (format: 'csv' | 'json') => void;
  onClearResults: () => void;
}

function SqlResultsSearchControls({
  resultsSearch,
  searchActive,
  activeMatchIndex,
  matchSummary,
  searchInputRef,
  onSearchChange,
  onSearchKeyDown,
  onPrevMatch,
  onNextMatch
}: Pick<
  SqlResultsBarProps,
  | 'resultsSearch'
  | 'searchActive'
  | 'activeMatchIndex'
  | 'matchSummary'
  | 'searchInputRef'
  | 'onSearchChange'
  | 'onSearchKeyDown'
  | 'onPrevMatch'
  | 'onNextMatch'
>) {
  const countLabel =
    matchSummary.totalMatches === 0
      ? '0 / 0'
      : `${activeMatchIndex + 1} / ${matchSummary.totalMatches}${matchSummary.truncated ? '+' : ''}`;
  return (
    <div className="d360-search-nav" data-testid="d360-results-search">
      <SearchInput
        value={resultsSearch}
        onChange={onSearchChange}
        onKeyDown={onSearchKeyDown}
        inputRef={searchInputRef}
        placeholder="Search results..."
        ariaLabel="Search query results"
        clearAriaLabel="Clear results search"
        style={{ width: 168 }}
      />
      {searchActive && (
        <div className="d360-search-nav-controls" data-testid="d360-results-search-nav">
          <span className="d360-search-count" aria-live="polite" data-testid="d360-results-search-count">
            {countLabel}
          </span>
          <button
            type="button"
            className="d360-pill d360-search-nav-btn"
            disabled={matchSummary.totalMatches === 0}
            aria-label="Previous match"
            title="Previous match (Shift+Enter)"
            onClick={onPrevMatch}
          >
            ↑
          </button>
          <button
            type="button"
            className="d360-pill d360-search-nav-btn"
            disabled={matchSummary.totalMatches === 0}
            aria-label="Next match"
            title="Next match (Enter)"
            onClick={onNextMatch}
          >
            ↓
          </button>
        </div>
      )}
    </div>
  );
}

function SqlResultsBar(props: SqlResultsBarProps) {
  const { result, canPaginate, pageOffset, pageSize, running, submitting, paging, exporting } = props;
  const exportDisabled = !result || exporting || result.status !== 'FINISHED';
  const hasSearchableTable = Boolean(result && !result.error && result.columns.length > 0);
  return (
    <div className="d360-results-bar">
      <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
        {result ? (
          <>
            <span>
              <strong>{result.totalRowCount ?? result.returnedRowCount}</strong> rows (showing{' '}
              {result.returnedRowCount > 0 ? pageOffset + 1 : 0}–{pageOffset + result.returnedRowCount})
            </span>
            <span>·</span>
            <span><strong>{result.latencyMs} ms</strong></span>
            <span>·</span>
            <code>{result.queryId}</code>
          </>
        ) : (
          <span style={{ opacity: 0.7 }}>Run a Data 360 SQL query to inspect results.</span>
        )}
      </div>
      <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
        {hasSearchableTable && (
          <SqlResultsSearchControls
            resultsSearch={props.resultsSearch}
            searchActive={props.searchActive}
            activeMatchIndex={props.activeMatchIndex}
            matchSummary={props.matchSummary}
            searchInputRef={props.searchInputRef}
            onSearchChange={props.onSearchChange}
            onSearchKeyDown={props.onSearchKeyDown}
            onPrevMatch={props.onPrevMatch}
            onNextMatch={props.onNextMatch}
          />
        )}
        <SqlResultsPagination
          canPaginate={canPaginate}
          hasMore={Boolean(result?.hasMore)}
          pageOffset={pageOffset}
          pageSize={pageSize}
          busy={running || submitting || paging}
          onPageSizeChange={props.onPageSizeChange}
          onPrevPage={props.onPrevPage}
          onNextPage={props.onNextPage}
        />
        <button type="button" className="d360-btn d360-btn-sm" disabled={exportDisabled} onClick={() => props.onExport('csv')}>
          Export CSV
        </button>
        <button type="button" className="d360-btn d360-btn-sm" disabled={exportDisabled} onClick={() => props.onExport('json')}>
          Export JSON
        </button>
        <button
          type="button"
          className="d360-btn d360-btn-sm"
          disabled={!result || running}
          onClick={props.onClearResults}
          title="Clear SQL results for this tab"
        >
          Clear
        </button>
      </div>
    </div>
  );
}

interface IndexedCatalogObject {
  obj: D360ObjectSummary;
  label: string;
  isSystem: boolean;
  nameLower: string;
  displayNameLower: string;
  fieldsLower: string[];
}

const API_COPY_FEEDBACK_MS = 1400;
const API_COPY_ERROR_FEEDBACK_MS = 3000;
const SCHEMA_LABEL_COLLATOR = new Intl.Collator(undefined, { sensitivity: 'base' });
const SCHEMA_API_COLLATOR = new Intl.Collator();

function getObjectLabel(obj: D360ObjectSummary): string {
  return obj.displayName?.trim() || obj.name;
}

function SchemaApiNameBar({ apiName }: { apiName: string }) {
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'failed'>('idle');
  const copyApiTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setCopyStatus('idle');
    if (copyApiTimerRef.current) {
      clearTimeout(copyApiTimerRef.current);
      copyApiTimerRef.current = null;
    }
  }, [apiName]);

  useEffect(() => {
    return () => {
      if (copyApiTimerRef.current) clearTimeout(copyApiTimerRef.current);
    };
  }, []);

  const handleCopyApiName = async () => {
    const ok = await copyTextToClipboard(apiName);
    setCopyStatus(ok ? 'copied' : 'failed');
    if (copyApiTimerRef.current) clearTimeout(copyApiTimerRef.current);
    copyApiTimerRef.current = setTimeout(() => {
      copyApiTimerRef.current = null;
      setCopyStatus('idle');
    }, ok ? API_COPY_FEEDBACK_MS : API_COPY_ERROR_FEEDBACK_MS);
  };

  const buttonTitle =
    copyStatus === 'copied'
      ? 'Copied!'
      : copyStatus === 'failed'
        ? 'Copy failed — select API name to copy'
        : `Copy ${apiName}`;

  return (
    <div className="d360-schema-api-wrap">
      <div className="d360-schema-api-bar" data-testid="d360-schema-api-name">
        <span className="d360-schema-api-label">API</span>
        <code className="d360-schema-api-value" title={apiName}>
          {apiName}
        </code>
        <button
          type="button"
          className={`d360-schema-api-copy${copyStatus !== 'idle' ? ` ${copyStatus}` : ''}`}
          aria-label={`Copy API name ${apiName}`}
          title={buttonTitle}
          onClick={() => void handleCopyApiName()}
        >
          {copyStatus === 'copied' ? '✓' : copyStatus === 'failed' ? 'Failed' : 'Copy'}
        </button>
      </div>
      {copyStatus === 'failed' && (
        <div className="d360-schema-api-feedback" role="status" aria-live="polite">
          Copy failed — select the API name above to copy manually.
        </div>
      )}
    </div>
  );
}

function SchemaExplorer({
  orgKey,
  dataspace,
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
  onGenerateSql,
  onJoinObject,
  onObjectDragStart,
  onObjectDragEnd
}: {
  orgKey: string | null;
  dataspace: string;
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
  onGenerateSql: (sql: string) => void;
  onJoinObject: (objectName: string) => void;
  onObjectDragStart: (objectName: string) => void;
  onObjectDragEnd: () => void;
}) {
  const [groupLimits, setGroupLimits] = useState<Partial<Record<D360ObjectKind, number>>>({});
  const [describingObj, setDescribingObj] = useState<string | null>(null);

  useEffect(() => {
    setGroupLimits({});
  }, [orgKey, dataspace, schemaSearch, kindFilter]);

  // Compute display labels and sort once when the catalog updates so keystroke filtering stays O(N).
  const indexedObjects = useMemo<IndexedCatalogObject[]>(() => {
    const objs = catalog?.objects ?? [];
    const entries = objs.map((obj) => ({
      obj,
      label: getObjectLabel(obj),
      isSystem: isSystemD360Object(obj, dataspacePrefix),
      nameLower: obj.name.toLowerCase(),
      displayNameLower: obj.displayName.toLowerCase(),
      fieldsLower: obj.fields.map((f) => f.name.toLowerCase())
    }));
    entries.sort((a, b) => {
      const labelDiff = SCHEMA_LABEL_COLLATOR.compare(a.label, b.label);
      return labelDiff !== 0 ? labelDiff : SCHEMA_API_COLLATOR.compare(a.obj.name, b.obj.name);
    });
    return entries;
  }, [catalog, dataspacePrefix]);

  const hiddenSystemCount = useMemo(
    () => (showSystemObjects ? 0 : indexedObjects.filter((e) => e.isSystem).length),
    [indexedObjects, showSystemObjects]
  );

  const visibleCatalogCount = indexedObjects.length - hiddenSystemCount;

  const filteredObjects = useMemo(() => {
    const q = schemaSearch.trim().toLowerCase();
    const out: IndexedCatalogObject[] = [];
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
      out.push(entry);
    }
    return out;
  }, [indexedObjects, schemaSearch, kindFilter, showUnmappedDmos, showSystemObjects]);

  const groupedObjects = useMemo(() => {
    const groups: Array<{ kind: D360ObjectKind; label: string; items: IndexedCatalogObject[] }> = [
      { kind: 'dmo', label: 'Data Model Objects (DMOs)', items: [] },
      { kind: 'dlo', label: 'Data Lake Objects (DLOs)', items: [] },
      { kind: 'ci', label: 'Calculated Insights (CIs)', items: [] },
      { kind: 'other', label: 'Other Objects', items: [] }
    ];
    for (const entry of filteredObjects) {
      const bucket = groups.find((g) => g.kind === entry.obj.kind) ?? groups[3];
      bucket.items.push(entry);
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
                {visibleItems.map(({ obj, label, isSystem }) => {
                  const isOpen = expandedObj === obj.name;
                  const rowTitle =
                    label !== obj.name
                      ? `${label} (${obj.name}) · Click to inspect fields · Drag into SQL editor for Preview 50`
                      : `${obj.name} · Click to inspect fields · Drag into SQL editor for Preview 50`;
                  return (
                    <div key={obj.name}>
                      <button
                        type="button"
                        className={`d360-schema-row ${isOpen ? 'selected' : ''}`}
                        draggable
                        aria-expanded={isOpen}
                        data-object-name={obj.name}
                        onClick={() => handleToggleExpand(obj)}
                        onDragStart={(e) => {
                          if (e.dataTransfer) {
                            e.dataTransfer.effectAllowed = 'copy';
                            e.dataTransfer.setData(D360_OBJECT_DRAG_MIME, obj.name);
                          }
                          onObjectDragStart(obj.name);
                        }}
                        onDragEnd={() => onObjectDragEnd()}
                        title={rowTitle}
                      >
                        <span className="d360-schema-row-label">
                          {isOpen ? '▾' : '▸'} {label}
                        </span>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
                          {isSystem && (
                            <span className="d360-badge d360-badge-muted" title="System-generated Data Cloud object">
                              sys
                            </span>
                          )}
                          <span className="d360-badge d360-badge-muted">
                            {obj.mapped ? `${obj.fields.length}f` : 'unmapped'}
                          </span>
                        </span>
                      </button>
                      {isOpen && (
                        <div className="d360-fields">
                          <SchemaApiNameBar apiName={obj.name} />
                          <div style={{ marginBottom: 4, display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                            <button
                              type="button"
                              className="d360-btn d360-btn-sm"
                              onClick={() => insertToken(obj.name)}
                            >
                              + Insert Name
                            </button>
                            <button
                              type="button"
                              className="d360-btn d360-btn-sm"
                              onClick={() => onGenerateSql(buildPreviewSql(obj.name))}
                            >
                              Preview 50
                            </button>
                            <button
                              type="button"
                              className="d360-btn d360-btn-sm"
                              title={`Insert SELECT COUNT(*) query for ${obj.name}`}
                              onClick={() => onGenerateSql(buildCountSql(obj.name))}
                            >
                              Count
                            </button>
                            <button
                              type="button"
                              className="d360-btn d360-btn-sm"
                              title={`Open Join Builder with ${obj.name}`}
                              onClick={() => onJoinObject(obj.name)}
                            >
                              + Join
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
                                title={
                                  f.displayName && f.displayName !== f.name
                                    ? `${f.displayName} (${f.name}) · Click to insert field`
                                    : 'Click to insert field'
                                }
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
  activeTabId,
  showAllSpaces,
  onToggleAllSpaces,
  savedQueries,
  totalSavedCount,
  history,
  totalHistoryCount,
  saveTitle,
  setSaveTitle,
  canSaveCurrentSql,
  linkedSavedQueryId,
  hasLinkedSavedChanges,
  updatingSavedQueryIds,
  justUpdatedSavedQueryId,
  onClose,
  handleSaveCurrentQuery,
  onUpdateSavedQuery,
  onLoadQuery,
  onDeleteSavedQuery
}: {
  drawer: 'saved' | 'history';
  width: number;
  activeDataspace: string;
  activeTabId: string;
  showAllSpaces: boolean;
  onToggleAllSpaces: (next: boolean) => void;
  savedQueries: SavedQueryRecord[];
  totalSavedCount: number;
  history: QueryHistoryRecord[];
  totalHistoryCount: number;
  saveTitle: string;
  setSaveTitle: (title: string) => void;
  canSaveCurrentSql: boolean;
  linkedSavedQueryId: string | null;
  hasLinkedSavedChanges: boolean;
  updatingSavedQueryIds: ReadonlySet<string>;
  justUpdatedSavedQueryId: string | null;
  onClose: () => void;
  handleSaveCurrentQuery: () => Promise<void>;
  onUpdateSavedQuery: (sq: SavedQueryRecord) => Promise<void>;
  onLoadQuery: (sql: string, itemDataspace: string, label: string, savedQueryId?: string) => Promise<void>;
  onDeleteSavedQuery: (id: string) => Promise<void>;
}) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmingUpdateId, setConfirmingUpdateId] = useState<string | null>(null);

  useEffect(() => {
    setConfirmingUpdateId(null);
  }, [drawer, activeDataspace, activeTabId, linkedSavedQueryId]);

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
            <button
              type="button"
              className="d360-btn d360-btn-primary d360-btn-sm"
              disabled={!canSaveCurrentSql}
              onClick={() => void handleSaveCurrentQuery()}
            >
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
              const isLinked = sq.id === linkedSavedQueryId && !isOtherSpace;
              const isUpdating = updatingSavedQueryIds.has(sq.id);
              const isJustUpdated = justUpdatedSavedQueryId === sq.id;
              const isConfirmingUpdate = confirmingUpdateId === sq.id && !isLinked;
              return (
                <div
                  key={sq.id}
                  className={`d360-dg-card${isLinked ? ' selected' : ''}`}
                  title={isOtherSpace ? `Click to switch to "${sqSpace}" and load query` : 'Click to load query'}
                  onClick={() => void onLoadQuery(sq.sql, sqSpace, `"${sq.title}"`, sq.id)}
                >
                  <div className="d360-row-between">
                    <strong style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {sq.title}
                    </strong>
                    <div style={{ display: 'inline-flex', gap: 4, alignItems: 'center', flexShrink: 0 }}>
                      {isConfirmingUpdate ? (
                        <>
                          <button
                            type="button"
                            className="d360-btn d360-btn-primary d360-btn-sm"
                            aria-label={`Confirm update ${sq.title}`}
                            title={`Overwrite "${sq.title}" with current editor SQL`}
                            disabled={!canSaveCurrentSql || isOtherSpace || isUpdating}
                            onClick={(e) => {
                              e.stopPropagation();
                              setConfirmingUpdateId(null);
                              void onUpdateSavedQuery(sq);
                            }}
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            className="d360-btn d360-btn-sm"
                            aria-label={`Cancel update ${sq.title}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              setConfirmingUpdateId(null);
                            }}
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          className={`d360-btn d360-btn-sm${isLinked && hasLinkedSavedChanges ? ' d360-btn-primary' : ''}`}
                          aria-label={`Update ${sq.title}`}
                          title={
                            isOtherSpace
                              ? `Switch to "${sqSpace}" to update this saved query`
                              : isLinked
                                ? 'Save current editor SQL into this saved query'
                                : `Overwrite "${sq.title}" with current editor SQL (requires confirmation)`
                          }
                          disabled={!canSaveCurrentSql || isOtherSpace || isUpdating}
                          onClick={(e) => {
                            e.stopPropagation();
                            if (isLinked) {
                              void onUpdateSavedQuery(sq);
                            } else {
                              setConfirmingUpdateId(sq.id);
                            }
                          }}
                        >
                          {isUpdating ? 'Saving…' : isJustUpdated ? 'Updated' : 'Update'}
                        </button>
                      )}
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
                  <div style={{ display: 'flex', gap: 6, alignItems: 'center', marginTop: 4, flexWrap: 'wrap' }}>
                    <span className={`d360-badge ${isOtherSpace ? 'd360-badge-prod' : 'd360-badge-ds'}`}>
                      {sqSpace}
                    </span>
                    {isLinked && (
                      <span className={`d360-badge ${hasLinkedSavedChanges ? 'd360-badge-prod' : 'd360-badge-rt'}`}>
                        {hasLinkedSavedChanges ? 'Modified' : 'Loaded'}
                      </span>
                    )}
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
