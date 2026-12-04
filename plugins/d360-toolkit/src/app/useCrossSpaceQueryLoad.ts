import { useCallback, useEffect, useRef } from 'react';
import { DEFAULT_DATASPACE, type SqlTabRecord } from '../shared/types.ts';

export interface PendingCrossSpaceLoad {
  dataspace: string;
  sql: string;
  savedQueryId?: string;
}

export interface UseCrossSpaceQueryLoadParams {
  dataspace: string;
  isSynced: boolean;
  activeTab: SqlTabRecord | undefined;
  onApplySql: (sql: string) => void;
  onSetLinkedSavedQuery: (tabId: string | undefined, savedQueryId: string | null) => void;
  onSwitchDataspace: (nextDs: string, notice?: string) => Promise<boolean | void>;
  onError: (msg: string | null) => void;
}

/**
 * Owns deferred loading of Saved Query / History items across Data Spaces so
 * switching spaces waits for session sync, avoids overwriting stale tabs, and
 * cleanly reports or clears failed switch requests.
 */
export function useCrossSpaceQueryLoad(params: UseCrossSpaceQueryLoadParams) {
  const {
    dataspace,
    isSynced,
    activeTab,
    onApplySql,
    onSetLinkedSavedQuery,
    onSwitchDataspace,
    onError
  } = params;

  const pendingSqlLoadRef = useRef<PendingCrossSpaceLoad | null>(null);
  const onApplySqlRef = useRef(onApplySql);
  onApplySqlRef.current = onApplySql;
  const onSetLinkedRef = useRef(onSetLinkedSavedQuery);
  onSetLinkedRef.current = onSetLinkedSavedQuery;

  // Apply deferred SQL load once session state has synced for the destination space.
  useEffect(() => {
    if (!isSynced) return;
    const pending = pendingSqlLoadRef.current;
    if (!pending || pending.dataspace !== dataspace || !activeTab) return;
    pendingSqlLoadRef.current = null;
    onApplySqlRef.current(pending.sql);
    onSetLinkedRef.current(activeTab.id, pending.savedQueryId ?? null);
  }, [isSynced, dataspace, activeTab]);

  const consumePendingLoadForSpace = useCallback((targetDataspace: string): PendingCrossSpaceLoad | null => {
    const pending = pendingSqlLoadRef.current;
    if (!pending || pending.dataspace !== targetDataspace) return null;
    pendingSqlLoadRef.current = null;
    return pending;
  }, []);

  const loadQueryFromDrawer = useCallback(
    async (sql: string, itemDataspace: string, label: string, savedQueryId?: string) => {
      const targetDs = itemDataspace || DEFAULT_DATASPACE;
      if (targetDs !== dataspace) {
        const pending: PendingCrossSpaceLoad = { dataspace: targetDs, sql, savedQueryId };
        pendingSqlLoadRef.current = pending;
        try {
          const switched = await onSwitchDataspace(targetDs, `Switched Data Space to "${targetDs}" to load ${label}.`);
          if (switched === false && pendingSqlLoadRef.current === pending) {
            pendingSqlLoadRef.current = null;
          }
        } catch (err) {
          if (pendingSqlLoadRef.current === pending) {
            pendingSqlLoadRef.current = null;
          }
          onError(err instanceof Error ? err.message : String(err));
        }
        return;
      }
      onApplySqlRef.current(sql);
      onSetLinkedRef.current(activeTab?.id, savedQueryId ?? null);
    },
    [dataspace, activeTab?.id, onSwitchDataspace, onError]
  );

  return {
    consumePendingLoadForSpace,
    loadQueryFromDrawer
  };
}
