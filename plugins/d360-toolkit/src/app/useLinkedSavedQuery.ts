import { useCallback, useEffect, useMemo, useRef, useState, type MutableRefObject } from 'react';
import type { SavedQueryRecord, SqlTabRecord } from '../shared/types.ts';
import type { SqlWorkbenchViewState } from './sqlWorkbenchStateStore.ts';
import type { CommittedWorkbenchSession } from './useSqlQueryController.ts';

const SAVED_FEEDBACK_MS = 1600;

type RpcCallFn = <T = unknown>(method: string, args?: Record<string, unknown>) => Promise<T>;
type UpdateSessionFn = (
  updater: Partial<SqlWorkbenchViewState> | ((prev: SqlWorkbenchViewState) => SqlWorkbenchViewState)
) => void;

export interface UseLinkedSavedQueryParams {
  projectId: string;
  dataspace: string;
  workbenchStateKey: string;
  activeTab: SqlTabRecord | undefined;
  currentSql: string;
  spaceSavedQueries: SavedQueryRecord[];
  linkedSavedQueryByTab: Record<string, string>;
  committedRef: MutableRefObject<CommittedWorkbenchSession>;
  effectiveTabsRef: MutableRefObject<SqlTabRecord[]>;
  closingTabs: Set<string>;
  updateSession: UpdateSessionFn;
  rpcCall: RpcCallFn;
  onWorkbenchChanged: () => void;
  onError: (msg: string | null) => void;
}

interface TabLinkOrigin {
  stateKey: string;
  tabId: string | undefined;
  linkedId: string | null;
  linkEpoch: number;
  sql: string;
}

/**
 * Manages per-tab saved-query linking, epoch-guarded async relinking,
 * and save/update/delete handlers for Query Studio.
 */
export function useLinkedSavedQuery(params: UseLinkedSavedQueryParams) {
  const {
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
  } = params;

  const [saveTitle, setSaveTitle] = useState('');
  const [updatingSavedQueryId, setUpdatingSavedQueryId] = useState<string | null>(null);
  const [justUpdatedSavedQueryId, setJustUpdatedSavedQueryId] = useState<string | null>(null);
  const savedFeedbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tabLinkEpochRef = useRef(new Map<string, number>());

  useEffect(() => {
    return () => {
      if (savedFeedbackTimerRef.current) clearTimeout(savedFeedbackTimerRef.current);
    };
  }, []);

  const bumpTabLinkEpoch = useCallback((tabId: string) => {
    tabLinkEpochRef.current.set(tabId, (tabLinkEpochRef.current.get(tabId) ?? 0) + 1);
  }, []);

  const setLinkedSavedQueryForTab = useCallback(
    (tabId: string | undefined, savedQueryId: string | null) => {
      if (!tabId) return;
      bumpTabLinkEpoch(tabId);
      updateSession((prev) => {
        const current = prev.linkedSavedQueryByTab ?? {};
        if (savedQueryId === null) {
          if (!(tabId in current)) return prev;
          const next = { ...current };
          delete next[tabId];
          return { ...prev, linkedSavedQueryByTab: next };
        }
        if (current[tabId] === savedQueryId) return prev;
        return { ...prev, linkedSavedQueryByTab: { ...current, [tabId]: savedQueryId } };
      });
    },
    [bumpTabLinkEpoch, updateSession]
  );

  const unlinkSavedQueryIdEverywhere = useCallback(
    (savedQueryId: string) => {
      updateSession((prev) => {
        const current = prev.linkedSavedQueryByTab;
        if (!current) return prev;
        let changed = false;
        const next: Record<string, string> = {};
        for (const [tabId, linkedId] of Object.entries(current)) {
          if (linkedId === savedQueryId) {
            bumpTabLinkEpoch(tabId);
            changed = true;
          } else {
            next[tabId] = linkedId;
          }
        }
        return changed ? { ...prev, linkedSavedQueryByTab: next } : prev;
      });
    },
    [bumpTabLinkEpoch, updateSession]
  );

  const linkedSavedQueryId = activeTab ? linkedSavedQueryByTab[activeTab.id] : undefined;
  const linkedSavedQuery = useMemo(
    () => (linkedSavedQueryId ? spaceSavedQueries.find((sq) => sq.id === linkedSavedQueryId) ?? null : null),
    [linkedSavedQueryId, spaceSavedQueries]
  );
  const hasLinkedSavedChanges = Boolean(linkedSavedQuery && currentSql !== linkedSavedQuery.sql);

  const flashSavedFeedback = (savedId: string) => {
    if (savedFeedbackTimerRef.current) clearTimeout(savedFeedbackTimerRef.current);
    setJustUpdatedSavedQueryId(savedId);
    savedFeedbackTimerRef.current = setTimeout(() => {
      savedFeedbackTimerRef.current = null;
      setJustUpdatedSavedQueryId((prev) => (prev === savedId ? null : prev));
    }, SAVED_FEEDBACK_MS);
  };

  const captureTabLinkOrigin = (): TabLinkOrigin => {
    const tabId = activeTab?.id;
    return {
      stateKey: workbenchStateKey,
      tabId,
      linkedId: tabId ? (committedRef.current.state.linkedSavedQueryByTab?.[tabId] ?? null) : null,
      linkEpoch: tabId ? (tabLinkEpochRef.current.get(tabId) ?? 0) : 0,
      sql: currentSql
    };
  };

  const canApplyCapturedTabLink = (origin: TabLinkOrigin): boolean => {
    const { stateKey, tabId, linkedId, linkEpoch, sql } = origin;
    if (!tabId || closingTabs.has(tabId)) return false;
    if (committedRef.current.ownerKey !== stateKey) return false;
    if ((tabLinkEpochRef.current.get(tabId) ?? 0) !== linkEpoch) return false;
    if ((committedRef.current.state.linkedSavedQueryByTab?.[tabId] ?? null) !== linkedId) return false;
    const latestSql =
      committedRef.current.state.draftByTab[tabId] ??
      effectiveTabsRef.current.find((t) => t.id === tabId)?.sql ??
      '';
    return latestSql === sql;
  };

  const handleSaveCurrentQuery = async () => {
    if (!currentSql.trim()) return;
    const origin = captureTabLinkOrigin();
    const title = saveTitle.trim() || activeTab?.title || 'Saved Query';
    try {
      const created = await rpcCall<SavedQueryRecord | undefined>('workbench.saveQuery', {
        projectId,
        title,
        sql: origin.sql,
        dataspace
      });
      setSaveTitle('');
      if (created?.id && canApplyCapturedTabLink(origin)) {
        setLinkedSavedQueryForTab(origin.tabId, created.id);
      }
      onWorkbenchChanged();
    } catch (err) {
      onError(err instanceof Error ? err.message : String(err));
    }
  };

  const handleUpdateSavedQuery = async (target: SavedQueryRecord) => {
    if (!currentSql.trim()) return;
    const origin = captureTabLinkOrigin();
    const targetDataspace = target.dataspace.trim() || dataspace;
    setUpdatingSavedQueryId(target.id);
    onError(null);
    try {
      await rpcCall<SavedQueryRecord>('workbench.saveQuery', {
        id: target.id,
        projectId,
        title: target.title,
        sql: origin.sql,
        dataspace: targetDataspace
      });
      if (targetDataspace === dataspace && canApplyCapturedTabLink(origin)) {
        setLinkedSavedQueryForTab(origin.tabId, target.id);
      }
      flashSavedFeedback(target.id);
      onWorkbenchChanged();
    } catch (err) {
      onError(err instanceof Error ? err.message : String(err));
    } finally {
      setUpdatingSavedQueryId((prev) => (prev === target.id ? null : prev));
    }
  };

  const handleDeleteSavedQuery = async (queryId: string) => {
    try {
      await rpcCall('workbench.deleteSavedQuery', { projectId, queryId });
      unlinkSavedQueryIdEverywhere(queryId);
      onWorkbenchChanged();
    } catch (err) {
      onError(err instanceof Error ? err.message : String(err));
    }
  };

  return {
    saveTitle,
    setSaveTitle,
    linkedSavedQuery,
    hasLinkedSavedChanges,
    updatingSavedQueryId,
    justUpdatedSavedQueryId,
    setLinkedSavedQueryForTab,
    handleSaveCurrentQuery,
    handleUpdateSavedQuery,
    handleDeleteSavedQuery
  };
}
