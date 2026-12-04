import { useCallback, useEffect, useMemo, useRef, useState, type MutableRefObject } from 'react';
import type { SavedQueryRecord, SqlTabRecord } from '../shared/types.ts';
import type { CommittedWorkbenchSession } from './useSqlQueryController.ts';
import { useTabSavedQueryLinks, type UpdateSessionFn } from './useTabSavedQueryLinks.ts';

const SAVED_FEEDBACK_MS = 1600;

type RpcCallFn = <T = unknown>(method: string, args?: Record<string, unknown>) => Promise<T>;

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

function useTransientIdFlag(durationMs: number): [string | null, (id: string) => void] {
  const [flaggedId, setFlaggedId] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const flashId = useCallback(
    (id: string) => {
      if (timerRef.current) clearTimeout(timerRef.current);
      setFlaggedId(id);
      timerRef.current = setTimeout(() => {
        timerRef.current = null;
        setFlaggedId((prev) => (prev === id ? null : prev));
      }, durationMs);
    },
    [durationMs]
  );

  return [flaggedId, flashId];
}

function useUpdatingIdSet() {
  const [updatingSavedQueryIds, setUpdatingSavedQueryIds] = useState<ReadonlySet<string>>(() => new Set());
  const updatingIdsRef = useRef(new Set<string>());

  const beginUpdate = useCallback((id: string): boolean => {
    if (updatingIdsRef.current.has(id)) return false;
    updatingIdsRef.current.add(id);
    setUpdatingSavedQueryIds(new Set(updatingIdsRef.current));
    return true;
  }, []);

  const finishUpdate = useCallback((id: string) => {
    if (!updatingIdsRef.current.delete(id)) return;
    setUpdatingSavedQueryIds(new Set(updatingIdsRef.current));
  }, []);

  return { updatingSavedQueryIds, beginUpdate, finishUpdate };
}

/**
 * Manages per-tab saved-query linking and save/update/delete RPC actions for Query Studio.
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
  const { updatingSavedQueryIds, beginUpdate, finishUpdate } = useUpdatingIdSet();
  const [justUpdatedSavedQueryId, flashSavedFeedback] = useTransientIdFlag(SAVED_FEEDBACK_MS);

  const {
    setLinkedSavedQueryForTab,
    unlinkSavedQueryIdEverywhere,
    captureTabLinkOrigin,
    canApplyCapturedTabLink
  } = useTabSavedQueryLinks({
    workbenchStateKey,
    activeTabId: activeTab?.id,
    currentSql,
    committedRef,
    effectiveTabsRef,
    closingTabs,
    updateSession
  });

  const linkedSavedQueryId = activeTab ? linkedSavedQueryByTab[activeTab.id] : undefined;
  const linkedSavedQuery = useMemo(
    () => (linkedSavedQueryId ? spaceSavedQueries.find((sq) => sq.id === linkedSavedQueryId) ?? null : null),
    [linkedSavedQueryId, spaceSavedQueries]
  );
  const hasLinkedSavedChanges = Boolean(linkedSavedQuery && currentSql !== linkedSavedQuery.sql);

  const handleSaveCurrentQuery = async () => {
    if (!currentSql.trim()) return;
    const origin = captureTabLinkOrigin();
    const title = saveTitle.trim() || activeTab?.title || 'Saved Query';
    try {
      const created = await rpcCall<SavedQueryRecord | undefined>('workbench.saveQuery', {
        projectId, title, sql: origin.sql, dataspace
      });
      setSaveTitle('');
      if (created?.id && canApplyCapturedTabLink(origin)) setLinkedSavedQueryForTab(origin.tabId, created.id);
      onWorkbenchChanged();
    } catch (err) {
      onError(err instanceof Error ? err.message : String(err));
    }
  };

  const handleUpdateSavedQuery = async (target: SavedQueryRecord) => {
    if (!currentSql.trim() || !beginUpdate(target.id)) return;
    const origin = captureTabLinkOrigin();
    const targetDataspace = target.dataspace.trim() || dataspace;
    onError(null);
    try {
      await rpcCall<SavedQueryRecord>('workbench.saveQuery', {
        id: target.id, projectId, title: target.title, sql: origin.sql, dataspace: targetDataspace
      });
      if (targetDataspace === dataspace && canApplyCapturedTabLink(origin)) {
        setLinkedSavedQueryForTab(origin.tabId, target.id);
      }
      flashSavedFeedback(target.id);
      onWorkbenchChanged();
    } catch (err) {
      onError(err instanceof Error ? err.message : String(err));
    } finally {
      finishUpdate(target.id);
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
    updatingSavedQueryIds,
    justUpdatedSavedQueryId,
    setLinkedSavedQueryForTab,
    handleSaveCurrentQuery,
    handleUpdateSavedQuery,
    handleDeleteSavedQuery
  };
}
