import { useCallback, useRef, type MutableRefObject } from 'react';
import type { SqlTabRecord } from '../shared/types.ts';
import type { SqlWorkbenchViewState } from './sqlWorkbenchStateStore.ts';
import type { CommittedWorkbenchSession } from './useSqlQueryController.ts';

export type UpdateSessionFn = (
  updater: Partial<SqlWorkbenchViewState> | ((prev: SqlWorkbenchViewState) => SqlWorkbenchViewState)
) => void;

export interface TabLinkOrigin {
  stateKey: string;
  tabId: string | undefined;
  linkedId: string | null;
  linkEpoch: number;
  sql: string;
}

export function stripSavedQueryLinks(
  current: Record<string, string> | undefined,
  savedQueryId: string
): Record<string, string> | undefined {
  if (!current) return current;
  let changed = false;
  const next: Record<string, string> = {};
  for (const [tabId, linkedId] of Object.entries(current)) {
    if (linkedId === savedQueryId) {
      changed = true;
    } else {
      next[tabId] = linkedId;
    }
  }
  return changed ? next : current;
}

export function canApplyTabLinkOrigin(
  origin: TabLinkOrigin,
  committed: CommittedWorkbenchSession,
  effectiveTabs: readonly SqlTabRecord[],
  closingTabs: ReadonlySet<string>,
  tabLinkEpochs: ReadonlyMap<string, number>
): boolean {
  const { stateKey, tabId, linkedId, linkEpoch, sql } = origin;
  if (!tabId || closingTabs.has(tabId)) return false;
  if (committed.ownerKey !== stateKey) return false;
  if ((tabLinkEpochs.get(tabId) ?? 0) !== linkEpoch) return false;
  if ((committed.state.linkedSavedQueryByTab?.[tabId] ?? null) !== linkedId) return false;
  const latestSql = committed.state.draftByTab[tabId] ?? effectiveTabs.find((t) => t.id === tabId)?.sql ?? '';
  return latestSql === sql;
}

export interface UseTabSavedQueryLinksParams {
  workbenchStateKey: string;
  activeTabId: string | undefined;
  currentSql: string;
  committedRef: MutableRefObject<CommittedWorkbenchSession>;
  effectiveTabsRef: MutableRefObject<SqlTabRecord[]>;
  closingTabs: Set<string>;
  updateSession: UpdateSessionFn;
}

/**
 * Owns per-tab saved-query link state and epoch-guarded origin snapshots so async
 * saves never relink a tab after unlinking, switching, or editing SQL mid-flight.
 */
export function useTabSavedQueryLinks(params: UseTabSavedQueryLinksParams) {
  const {
    workbenchStateKey,
    activeTabId,
    currentSql,
    committedRef,
    effectiveTabsRef,
    closingTabs,
    updateSession
  } = params;
  const tabLinkEpochRef = useRef(new Map<string, number>());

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
      const committedLinks = committedRef.current.state.linkedSavedQueryByTab;
      if (committedLinks) {
        for (const [tabId, linkedId] of Object.entries(committedLinks)) {
          if (linkedId === savedQueryId) bumpTabLinkEpoch(tabId);
        }
      }
      updateSession((prev) => {
        const nextLinks = stripSavedQueryLinks(prev.linkedSavedQueryByTab, savedQueryId);
        return nextLinks === prev.linkedSavedQueryByTab ? prev : { ...prev, linkedSavedQueryByTab: nextLinks };
      });
    },
    [bumpTabLinkEpoch, committedRef, updateSession]
  );

  const captureTabLinkOrigin = useCallback(
    (): TabLinkOrigin => ({
      stateKey: workbenchStateKey,
      tabId: activeTabId,
      linkedId: activeTabId ? (committedRef.current.state.linkedSavedQueryByTab?.[activeTabId] ?? null) : null,
      linkEpoch: activeTabId ? (tabLinkEpochRef.current.get(activeTabId) ?? 0) : 0,
      sql: currentSql
    }),
    [workbenchStateKey, activeTabId, committedRef, currentSql]
  );

  const canApplyCapturedTabLink = useCallback(
    (origin: TabLinkOrigin): boolean =>
      canApplyTabLinkOrigin(
        origin,
        committedRef.current,
        effectiveTabsRef.current,
        closingTabs,
        tabLinkEpochRef.current
      ),
    [committedRef, effectiveTabsRef, closingTabs]
  );

  return {
    setLinkedSavedQueryForTab,
    unlinkSavedQueryIdEverywhere,
    captureTabLinkOrigin,
    canApplyCapturedTabLink
  };
}
