import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import {
  DEFAULT_DATASPACE,
  type DataGraphHistoryRecord,
  type DataGraphSummary
} from '../shared/types.ts';
import { clampNumber } from './ui-utils.ts';

export const DEFAULT_HISTORY_DRAWER_WIDTH = 300;
export const MIN_HISTORY_DRAWER_WIDTH = 220;
export const MAX_HISTORY_DRAWER_WIDTH = 520;

interface PendingHistoryReplay {
  entry: DataGraphHistoryRecord;
  targetDataspace: string;
}

export interface UseGraphHistoryControllerParams {
  orgKey: string | null;
  orgAliases?: readonly string[];
  dataspace: string;
  contextKey: string;
  graphsLoading: boolean;
  resolvedGraphs: readonly DataGraphSummary[];
  history: readonly DataGraphHistoryRecord[];
  workspaceRef: RefObject<HTMLDivElement | null>;
  onSwitchDataspace: (nextDs: string, notice?: string) => Promise<boolean | void>;
  onApplyMatchedHistory: (entry: DataGraphHistoryRecord, matchedGraph: DataGraphSummary) => void;
  onBeforeCrossSpaceSwitch?: () => void;
  onError: (msg: string | null) => void;
}

function buildOrgIdentitySet(orgKey: string | null, orgAliases?: readonly string[]): Set<string> {
  const keys = new Set<string>();
  if (orgKey?.trim()) keys.add(orgKey.trim());
  for (const alias of orgAliases ?? []) {
    if (alias?.trim()) keys.add(alias.trim());
  }
  return keys;
}

export function isHistoryForActiveOrg(
  entry: Pick<DataGraphHistoryRecord, 'orgKey'>,
  activeOrgKeys: ReadonlySet<string>
): boolean {
  if (activeOrgKeys.size === 0) return false;
  return activeOrgKeys.has(entry.orgKey.trim());
}

/**
 * Owns Data Graph History drawer sizing, org-scoped filtering, and safe cross-space replay.
 */
export function useGraphHistoryController({
  orgKey,
  orgAliases,
  dataspace,
  contextKey,
  graphsLoading,
  resolvedGraphs,
  history,
  workspaceRef,
  onSwitchDataspace,
  onApplyMatchedHistory,
  onBeforeCrossSpaceSwitch,
  onError
}: UseGraphHistoryControllerParams) {
  const [drawerWidth, setDrawerWidth] = useState(DEFAULT_HISTORY_DRAWER_WIDTH);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [showAllSpaceHistory, setShowAllSpaceHistory] = useState(false);
  const [pendingReplay, setPendingReplay] = useState<PendingHistoryReplay | null>(null);
  const prevContextRef = useRef(contextKey);

  const activeOrgKeys = useMemo(
    () => buildOrgIdentitySet(orgKey, orgAliases),
    [orgKey, orgAliases]
  );

  // Filter project history strictly to the active org using canonical org identity.
  const orgHistory = useMemo(
    () => history.filter((h) => isHistoryForActiveOrg(h, activeOrgKeys)),
    [history, activeOrgKeys]
  );

  const spaceHistory = useMemo(
    () => orgHistory.filter((h) => (h.dataspace || DEFAULT_DATASPACE) === dataspace),
    [orgHistory, dataspace]
  );

  const visibleHistory = showAllSpaceHistory ? orgHistory : spaceHistory;

  const tryApplyHistory = useCallback(
    (entry: DataGraphHistoryRecord): boolean => {
      if (!isHistoryForActiveOrg(entry, activeOrgKeys)) {
        onError(`Cannot load history from another org ("${entry.orgKey}") into the active org.`);
        return false;
      }
      const matched = resolvedGraphs.find((g) => g.entityName === entry.graphEntityName);
      if (!matched) {
        onError(
          `Data Graph "${entry.graphEntityName}" is not available in Data Space "${dataspace}".`
        );
        return false;
      }
      onError(null);
      onApplyMatchedHistory(entry, matched);
      return true;
    },
    [activeOrgKeys, resolvedGraphs, dataspace, onApplyMatchedHistory, onError]
  );

  // Clear pending replay if context changes to an unrelated Data Space or different org.
  useEffect(() => {
    if (prevContextRef.current === contextKey) return;
    prevContextRef.current = contextKey;
    setPendingReplay((prev) => {
      if (!prev) return null;
      const matchesSpace = prev.targetDataspace === dataspace;
      const matchesOrg = isHistoryForActiveOrg(prev.entry, activeOrgKeys);
      return matchesSpace && matchesOrg ? prev : null;
    });
  }, [contextKey, dataspace, activeOrgKeys]);

  // Apply pending replay once destination space matches and its catalog has finished loading.
  useEffect(() => {
    if (!pendingReplay) return;
    if (pendingReplay.targetDataspace !== dataspace) return;
    if (!isHistoryForActiveOrg(pendingReplay.entry, activeOrgKeys)) {
      setPendingReplay(null);
      return;
    }
    if (graphsLoading) return;

    const entry = pendingReplay.entry;
    setPendingReplay(null);
    tryApplyHistory(entry);
  }, [pendingReplay, dataspace, activeOrgKeys, graphsLoading, tryApplyHistory]);

  const handleLoadHistory = useCallback(
    async (entry: DataGraphHistoryRecord) => {
      if (!isHistoryForActiveOrg(entry, activeOrgKeys)) {
        onError(`Cannot load history from another org ("${entry.orgKey}") into the active org.`);
        return;
      }
      const entrySpace = entry.dataspace || DEFAULT_DATASPACE;
      if (entrySpace !== dataspace) {
        onBeforeCrossSpaceSwitch?.();
        setPendingReplay({ entry, targetDataspace: entrySpace });
        try {
          const switched = await onSwitchDataspace(
            entrySpace,
            `Switched Data Space to "${entrySpace}" to load history query for "${entry.graphEntityName}".`
          );
          if (switched === false) {
            setPendingReplay(null);
          }
        } catch (err) {
          setPendingReplay(null);
          onError(err instanceof Error ? err.message : String(err));
        }
        return;
      }
      if (graphsLoading) {
        setPendingReplay({ entry, targetDataspace: entrySpace });
        return;
      }
      tryApplyHistory(entry);
    },
    [
      activeOrgKeys,
      dataspace,
      graphsLoading,
      onBeforeCrossSpaceSwitch,
      onSwitchDataspace,
      onError,
      tryApplyHistory
    ]
  );

  const handleDrawerDelta = useCallback(
    (deltaPx: number) => {
      const containerWidth = workspaceRef.current?.getBoundingClientRect().width ?? 0;
      const dynamicMax =
        containerWidth > 0
          ? Math.min(MAX_HISTORY_DRAWER_WIDTH, Math.floor(containerWidth * 0.55))
          : MAX_HISTORY_DRAWER_WIDTH;
      const upperBound = Math.max(MIN_HISTORY_DRAWER_WIDTH, dynamicMax);
      // Dragging left edge left (negative delta) widens the right-hand drawer.
      setDrawerWidth((prev) => clampNumber(prev - deltaPx, MIN_HISTORY_DRAWER_WIDTH, upperBound));
    },
    [workspaceRef]
  );

  const clearPendingReplay = useCallback(() => {
    setPendingReplay(null);
  }, []);

  return {
    drawerWidth,
    setDrawerWidth,
    historyOpen,
    setHistoryOpen,
    showAllSpaceHistory,
    setShowAllSpaceHistory,
    orgHistoryCount: orgHistory.length,
    spaceHistoryCount: spaceHistory.length,
    visibleHistory,
    handleLoadHistory,
    handleDrawerDelta,
    clearPendingReplay
  };
}
