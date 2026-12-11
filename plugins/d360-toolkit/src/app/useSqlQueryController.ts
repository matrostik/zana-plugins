import { useCallback, useEffect, useRef, useState, type MutableRefObject } from 'react';
import { SQL_LONG_POLL_DEFAULT_MS, UI_SQL_PAGE_SIZE, type SqlExecutionResult } from '../shared/types.ts';
import {
  activateSqlWorkbenchProject,
  beginProjectSqlSessionSync,
  createDefaultSqlWorkbenchViewState,
  emitTabResultAccepted,
  getActiveSqlWorkbenchProjectId,
  loadSqlWorkbenchState,
  projectIdFromWorkbenchKey,
  recordProjectSqlResultWrite,
  saveSqlWorkbenchState,
  subscribeProjectResultsHydrated,
  subscribeTabResultAccepted,
  type SqlTabExecutionState,
  type SqlWorkbenchViewState
} from './sqlWorkbenchStateStore.ts';

const POLL_DELAY_MS = 450;

type RpcCallFn = <T = unknown>(method: string, args?: Record<string, unknown>) => Promise<T>;
type UpdateTabResultFn = (
  tabId: string,
  updater: (prev: SqlTabExecutionState | undefined) => SqlTabExecutionState | null
) => void;

export function isPaginatableSqlResult(result: SqlExecutionResult | null | undefined): boolean {
  return Boolean(result && result.queryId && result.queryId !== 'sync' && result.status === 'FINISHED');
}

function resolveMergedTotalRowCount(
  prevSame: SqlExecutionResult | null,
  incoming: SqlExecutionResult,
  limit: number | undefined,
  offset: number
): number | null {
  if (incoming.totalRowCount !== null) return incoming.totalRowCount;
  const requiredRows = offset + incoming.returnedRowCount;
  if (
    prevSame &&
    prevSame.status === 'FINISHED' &&
    prevSame.totalRowCount !== null &&
    prevSame.totalRowCount >= requiredRows
  ) {
    return prevSame.totalRowCount;
  }
  if (
    typeof limit === 'number' &&
    limit > 0 &&
    incoming.status === 'FINISHED' &&
    incoming.returnedRowCount < limit &&
    (offset > 0 || incoming.returnedRowCount > 0)
  ) {
    return requiredRows;
  }
  return null;
}

function resolveMergedHasMore(
  incoming: SqlExecutionResult,
  totalRowCount: number | null,
  limit: number | undefined,
  offset: number
): boolean {
  if (totalRowCount !== null) {
    return offset + incoming.returnedRowCount < totalRowCount;
  }
  if (typeof limit === 'number' && limit > 0) {
    return incoming.hasMore && incoming.returnedRowCount >= limit;
  }
  return incoming.hasMore;
}

export function mergeSqlExecutionResult(
  prev: SqlExecutionResult | null | undefined,
  incoming: SqlExecutionResult,
  limit?: number,
  offsetOverride?: number
): SqlExecutionResult {
  const prevSame = prev && prev.queryId === incoming.queryId ? prev : null;
  const offset = typeof offsetOverride === 'number' ? offsetOverride : incoming.offset;
  const columns =
    incoming.columns.length === 0 && prevSame && prevSame.columns.length > 0
      ? prevSame.columns
      : incoming.columns;
  const totalRowCount = resolveMergedTotalRowCount(prevSame, incoming, limit, offset);
  const hasMore = resolveMergedHasMore(incoming, totalRowCount, limit, offset);
  const expirationTime = incoming.expirationTime ?? prevSame?.expirationTime;
  const warnings =
    prevSame && prevSame.warnings.length > 0
      ? incoming.warnings.length > 0
        ? Array.from(new Set([...prevSame.warnings, ...incoming.warnings]))
        : prevSame.warnings
      : incoming.warnings;

  if (
    offset === incoming.offset &&
    columns === incoming.columns &&
    totalRowCount === incoming.totalRowCount &&
    hasMore === incoming.hasMore &&
    expirationTime === incoming.expirationTime &&
    warnings === incoming.warnings
  ) {
    return incoming;
  }
  return {
    ...incoming,
    offset,
    columns,
    totalRowCount,
    hasMore,
    warnings,
    ...(expirationTime !== undefined ? { expirationTime } : {})
  };
}

export function sanitizeTabResultsForUnmount(
  tabResults: Record<string, SqlTabExecutionState>
): Record<string, SqlTabExecutionState> {
  let changed = false;
  const next: Record<string, SqlTabExecutionState> = {};
  for (const [tabId, entry] of Object.entries(tabResults)) {
    if (entry.submitting || entry.paging || (entry.running && !entry.result?.queryId)) {
      next[tabId] = {
        ...entry,
        running: entry.submitting || (entry.running && !entry.result?.queryId) ? false : entry.running,
        submitting: false,
        paging: false
      };
      changed = true;
    } else {
      next[tabId] = entry;
    }
  }
  return changed ? next : tabResults;
}

export interface CommittedWorkbenchSession {
  ownerKey: string;
  state: SqlWorkbenchViewState;
}

function loadCommittedSession(key: string, fallbackTabId = ''): CommittedWorkbenchSession {
  const projectId = projectIdFromWorkbenchKey(key);
  if (projectId) {
    activateSqlWorkbenchProject(projectId);
  }
  const cached = loadSqlWorkbenchState(key);
  if (cached) {
    if (!cached.activeTabId && fallbackTabId) {
      return { ownerKey: key, state: { ...cached, activeTabId: fallbackTabId } };
    }
    return { ownerKey: key, state: cached };
  }
  const initial = createDefaultSqlWorkbenchViewState();
  if (fallbackTabId) initial.activeTabId = fallbackTabId;
  return { ownerKey: key, state: initial };
}

function persistDepartingSession(session: CommittedWorkbenchSession): void {
  const activeProjectId = getActiveSqlWorkbenchProjectId();
  const ownerProjectId = projectIdFromWorkbenchKey(session.ownerKey);
  const tabResults =
    activeProjectId !== null && ownerProjectId && ownerProjectId !== activeProjectId
      ? {}
      : sanitizeTabResultsForUnmount(session.state.tabResults);
  saveSqlWorkbenchState(session.ownerKey, {
    ...session.state,
    tabResults
  });
}

function saveAcceptedResultToSessionStore(
  stateKey: string,
  tabId: string,
  entry: SqlTabExecutionState
): void {
  const activeProjectId = getActiveSqlWorkbenchProjectId();
  const stateProjectId = projectIdFromWorkbenchKey(stateKey);
  if (activeProjectId !== null && stateProjectId && stateProjectId !== activeProjectId) {
    return;
  }
  const existing = loadSqlWorkbenchState(stateKey) ?? createDefaultSqlWorkbenchViewState();
  saveSqlWorkbenchState(stateKey, {
    ...existing,
    tabResults: {
      ...existing.tabResults,
      [tabId]: entry
    }
  });
  emitTabResultAccepted(stateKey, tabId, entry);
}

function persistTabResultToServer(
  rpcCall: RpcCallFn,
  projectId: string,
  orgKey: string | null,
  dataspace: string,
  tabId: string,
  entry: SqlTabExecutionState
): void {
  if (!projectId || !entry.result) return;
  const activeProjectId = getActiveSqlWorkbenchProjectId();
  if (activeProjectId !== null && activeProjectId !== projectId) return;
  recordProjectSqlResultWrite(projectId);
  const release = beginProjectSqlSessionSync(projectId);
  const payload: SqlTabExecutionState = { ...entry, submitting: false, paging: false };
  void Promise.resolve(
    rpcCall('sql.session.setTab', {
      projectId,
      orgKey: orgKey ?? undefined,
      dataspace,
      tabId,
      entry: payload
    })
  )
    .catch((err) => {
      console.warn(`[d360-toolkit] Failed to sync SQL result to server session for tabId=${tabId}:`, err);
    })
    .finally(release);
}

function clearTabResultOnServer(
  rpcCall: RpcCallFn,
  projectId: string,
  orgKey: string | null,
  dataspace: string,
  tabId: string
): void {
  if (!projectId) return;
  recordProjectSqlResultWrite(projectId);
  const release = beginProjectSqlSessionSync(projectId);
  void Promise.resolve(
    rpcCall('sql.session.clearTab', {
      projectId,
      orgKey: orgKey ?? undefined,
      dataspace,
      tabId
    })
  )
    .catch((err) => {
      console.warn(`[d360-toolkit] Failed to clear SQL result in server session for tabId=${tabId}:`, err);
    })
    .finally(release);
}

function removeTabResultFromSessionStore(
  stateKey: string,
  tabId: string
): SqlTabExecutionState | undefined {
  const existing = loadSqlWorkbenchState(stateKey);
  if (
    !existing ||
    (!(tabId in existing.tabResults) &&
      !(tabId in existing.draftByTab) &&
      !(existing.linkedSavedQueryByTab && tabId in existing.linkedSavedQueryByTab))
  ) {
    return undefined;
  }
  const removed = existing.tabResults[tabId];
  const nextTabResults = { ...existing.tabResults };
  delete nextTabResults[tabId];
  const nextDrafts = { ...existing.draftByTab };
  delete nextDrafts[tabId];
  const nextLinked = existing.linkedSavedQueryByTab ? { ...existing.linkedSavedQueryByTab } : undefined;
  if (nextLinked) delete nextLinked[tabId];
  saveSqlWorkbenchState(stateKey, {
    ...existing,
    tabResults: nextTabResults,
    draftByTab: nextDrafts,
    ...(nextLinked ? { linkedSavedQueryByTab: nextLinked } : {})
  });
  return removed;
}

function cancelQueryBestEffort(
  rpcCall: RpcCallFn,
  orgKey: string,
  queryId: string,
  dataspace: string
): void {
  void rpcCall('sql.cancel', { orgKey, queryId, dataspace }).catch((err) => {
    console.warn(`[d360-toolkit] Best-effort sql.cancel failed for queryId=${queryId} orgKey=${orgKey}:`, err);
  });
}

function cancelRunningEntryBestEffort(
  rpcCall: RpcCallFn,
  exec: SqlTabExecutionState | undefined,
  fallbackOrg: string | null,
  fallbackDs: string
): void {
  if (
    !exec?.running ||
    exec.submitting ||
    !exec.result?.queryId ||
    (exec.result.status !== 'PENDING' && exec.result.status !== 'RUNNING')
  ) {
    return;
  }
  const cancelOrg = exec.orgKey ?? fallbackOrg;
  if (!cancelOrg) return;
  cancelQueryBestEffort(rpcCall, cancelOrg, exec.result.queryId, exec.result.dataspace || exec.dataspace || fallbackDs);
}

async function fetchFinishedQueryResult(
  rpcCall: RpcCallFn,
  targetOrg: string,
  queryId: string,
  ds: string,
  statusResult: SqlExecutionResult,
  pageSize: number
): Promise<SqlExecutionResult> {
  if (statusResult.status !== 'FINISHED') return statusResult;
  const rows = statusResult.rows;
  if (rows.length > pageSize) {
    const sliced = rows.slice(0, pageSize);
    return {
      ...statusResult,
      rows: sliced,
      returnedRowCount: sliced.length,
      hasMore: statusResult.totalRowCount !== null ? sliced.length < statusResult.totalRowCount : true
    };
  }
  const hasUnfetchedRows =
    rows.length === 0
      ? (statusResult.totalRowCount ?? 1) > 0
      : (statusResult.totalRowCount !== null && rows.length < statusResult.totalRowCount) ||
        statusResult.hasMore ||
        (statusResult.totalRowCount === null && rows.length >= UI_SQL_PAGE_SIZE && pageSize > UI_SQL_PAGE_SIZE);
  if (hasUnfetchedRows) {
    return rpcCall<SqlExecutionResult>('sql.rows', {
      orgKey: targetOrg,
      queryId,
      offset: 0,
      limit: pageSize,
      dataspace: ds
    });
  }
  return statusResult;
}

/**
 * Owns context-scoped Query Studio UI state with an explicit committed `ownerKey` so
 * context switches never persist stale state into the destination context's cache.
 */
export function useSqlWorkbenchSession(params: {
  workbenchStateKey: string;
  fallbackTabId: string;
  onBeforeContextSwitch: () => void;
  onUnmount: () => void;
}) {
  const { workbenchStateKey, fallbackTabId, onBeforeContextSwitch, onUnmount } = params;
  const [committed, setCommitted] = useState<CommittedWorkbenchSession>(() =>
    loadCommittedSession(workbenchStateKey, fallbackTabId)
  );
  const committedRef = useRef(committed);
  committedRef.current = committed;

  const onBeforeContextSwitchRef = useRef(onBeforeContextSwitch);
  onBeforeContextSwitchRef.current = onBeforeContextSwitch;
  const onUnmountRef = useRef(onUnmount);
  onUnmountRef.current = onUnmount;

  useEffect(() => {
    const previous = committedRef.current;
    if (previous.ownerKey === workbenchStateKey) return;
    const nextProjectId = projectIdFromWorkbenchKey(workbenchStateKey);
    if (nextProjectId) {
      activateSqlWorkbenchProject(nextProjectId);
    }
    onBeforeContextSwitchRef.current();
    persistDepartingSession(previous);
    setCommitted(loadCommittedSession(workbenchStateKey));
  }, [workbenchStateKey]);

  useEffect(() => {
    if (committed.ownerKey !== workbenchStateKey) return;
    saveSqlWorkbenchState(committed.ownerKey, committed.state);
  }, [workbenchStateKey, committed]);

  useEffect(() => {
    return subscribeTabResultAccepted((stateKey, tabId, entry) => {
      if (committedRef.current.ownerKey !== stateKey) return;
      setCommitted((prev) => {
        if (prev.ownerKey !== stateKey) return prev;
        return { ...prev, state: { ...prev.state, tabResults: { ...prev.state.tabResults, [tabId]: entry } } };
      });
    });
  }, []);

  useEffect(() => {
    return subscribeProjectResultsHydrated((hydratedProjectId) => {
      const currentOwnerKey = committedRef.current.ownerKey;
      if (projectIdFromWorkbenchKey(currentOwnerKey) !== hydratedProjectId) return;
      const refreshed = loadSqlWorkbenchState(currentOwnerKey);
      setCommitted((prev) => {
        if (prev.ownerKey !== currentOwnerKey) return prev;
        const nextTabResults = refreshed?.tabResults ?? {};
        return { ...prev, state: { ...prev.state, tabResults: nextTabResults } };
      });
    });
  }, []);

  useEffect(() => {
    return () => {
      onUnmountRef.current();
      persistDepartingSession(committedRef.current);
    };
  }, []);

  const updateSession = useCallback(
    (updater: Partial<SqlWorkbenchViewState> | ((prev: SqlWorkbenchViewState) => SqlWorkbenchViewState)) => {
      setCommitted((prev) => {
        const nextState = typeof updater === 'function' ? updater(prev.state) : { ...prev.state, ...updater };
        return nextState === prev.state ? prev : { ...prev, state: nextState };
      });
    },
    []
  );

  return {
    isSynced: committed.ownerKey === workbenchStateKey,
    ownerKey: committed.ownerKey,
    session: committed.state,
    committedRef,
    updateSession
  };
}

function usePollingBookkeeping(
  workbenchStateKey: string,
  committedRef: MutableRefObject<CommittedWorkbenchSession>
) {
  const pollTimers = useRef(new Map<string, ReturnType<typeof setTimeout>>()).current;
  const runSeqByTab = useRef(new Map<string, number>()).current;
  const tabEpochByContext = useRef(new Map<string, number>()).current;
  const deletedTabKeys = useRef(new Set<string>()).current;
  const cancellingTabs = useRef(new Set<string>()).current;
  const activeStateKeyRef = useRef(workbenchStateKey);
  activeStateKeyRef.current = workbenchStateKey;
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const nextRunSeq = useCallback(
    (tabId: string): number => {
      const next = (runSeqByTab.get(tabId) ?? 0) + 1;
      runSeqByTab.set(tabId, next);
      return next;
    },
    [runSeqByTab]
  );

  const nextTabEpoch = useCallback(
    (contextTabKey: string): number => {
      const next = (tabEpochByContext.get(contextTabKey) ?? 0) + 1;
      tabEpochByContext.set(contextTabKey, next);
      return next;
    },
    [tabEpochByContext]
  );

  const getTabEpoch = useCallback(
    (contextTabKey: string): number => tabEpochByContext.get(contextTabKey) ?? 0,
    [tabEpochByContext]
  );

  const clearTabPollTimer = useCallback(
    (tabId: string) => {
      const timer = pollTimers.get(tabId);
      if (timer !== undefined) {
        clearTimeout(timer);
        pollTimers.delete(tabId);
      }
    },
    [pollTimers]
  );

  const stopAllPolls = useCallback(() => {
    for (const timer of pollTimers.values()) clearTimeout(timer);
    pollTimers.clear();
    for (const [tabId, seq] of runSeqByTab.entries()) runSeqByTab.set(tabId, seq + 1);
  }, [pollTimers, runSeqByTab]);

  const isContextActive = useCallback(
    (expectedStateKey: string): boolean =>
      isMountedRef.current &&
      activeStateKeyRef.current === expectedStateKey &&
      committedRef.current.ownerKey === expectedStateKey,
    [committedRef]
  );

  const isRunCurrent = useCallback(
    (tabId: string, expectedStateKey: string, runSeq: number): boolean =>
      isContextActive(expectedStateKey) && runSeqByTab.get(tabId) === runSeq,
    [isContextActive, runSeqByTab]
  );

  return {
    pollTimers,
    deletedTabKeys,
    cancellingTabs,
    nextRunSeq,
    nextTabEpoch,
    getTabEpoch,
    clearTabPollTimer,
    stopAllPolls,
    isContextActive,
    isRunCurrent
  };
}

async function executePollStatusStep(params: {
  projectId: string;
  contextDataspace: string;
  tabId: string;
  targetOrg: string;
  queryId: string;
  ds: string;
  pageSize: number;
  expectedStateKey: string;
  runSeq: number;
  committedRef: MutableRefObject<CommittedWorkbenchSession>;
  rpcCall: RpcCallFn;
  isRunCurrent: (tabId: string, expectedStateKey: string, runSeq: number) => boolean;
  updateTabResult: UpdateTabResultFn;
  schedulePoll: (tabId: string, targetOrg: string, queryId: string, ds: string, expectedStateKey: string, runSeq: number) => void;
  pollTimers: Map<string, ReturnType<typeof setTimeout>>;
  onWorkbenchChanged: () => void;
  onError: (msg: string | null) => void;
}): Promise<void> {
  const {
    projectId, contextDataspace, tabId, targetOrg, queryId, ds, pageSize, expectedStateKey, runSeq,
    committedRef, rpcCall, isRunCurrent, updateTabResult, schedulePoll, pollTimers, onWorkbenchChanged, onError
  } = params;
  try {
    const prev = committedRef.current.state.tabResults[tabId];
    const fetchLimit = prev?.pageSize ?? (prev?.result ? UI_SQL_PAGE_SIZE : pageSize);
    const st = await rpcCall<SqlExecutionResult>('sql.status', {
      orgKey: targetOrg,
      queryId,
      dataspace: ds,
      pageSize: fetchLimit,
      waitTimeMs: SQL_LONG_POLL_DEFAULT_MS
    });
    if (!isRunCurrent(tabId, expectedStateKey, runSeq)) return;
    const latestPrev = committedRef.current.state.tabResults[tabId];
    if (st.status === 'PENDING' || st.status === 'RUNNING') {
      const mergedResult = mergeSqlExecutionResult(latestPrev?.result, st);
      const nextEntry: SqlTabExecutionState = {
        result: mergedResult,
        pageOffset: latestPrev?.pageOffset ?? 0,
        running: true,
        orgKey: targetOrg,
        dataspace: ds,
        pageSize: latestPrev?.pageSize ?? fetchLimit
      };
      updateTabResult(tabId, () => nextEntry);
      if (
        latestPrev?.result?.status !== mergedResult.status ||
        (latestPrev?.result?.columns.length ?? 0) !== mergedResult.columns.length
      ) {
        persistTabResultToServer(rpcCall, projectId, targetOrg, contextDataspace, tabId, nextEntry);
      }
      schedulePoll(tabId, targetOrg, queryId, ds, expectedStateKey, runSeq);
      return;
    }
    const effectiveLimit = latestPrev?.pageSize ?? fetchLimit;
    const finalResult = await fetchFinishedQueryResult(rpcCall, targetOrg, queryId, ds, st, effectiveLimit);
    if (!isRunCurrent(tabId, expectedStateKey, runSeq)) return;
    const postFetchPrev = committedRef.current.state.tabResults[tabId];
    const baseResult =
      finalResult !== st ? mergeSqlExecutionResult(postFetchPrev?.result, st) : postFetchPrev?.result;
    const finalEntry: SqlTabExecutionState = {
      result: mergeSqlExecutionResult(baseResult, finalResult, finalResult !== st ? effectiveLimit : undefined),
      pageOffset: finalResult !== st ? 0 : (postFetchPrev?.pageOffset ?? 0),
      running: false,
      paging: false,
      orgKey: targetOrg,
      dataspace: ds,
      pageSize: effectiveLimit
    };
    updateTabResult(tabId, () => finalEntry);
    persistTabResultToServer(rpcCall, projectId, targetOrg, contextDataspace, tabId, finalEntry);
    pollTimers.delete(tabId);
    onWorkbenchChanged();
  } catch (err) {
    if (!isRunCurrent(tabId, expectedStateKey, runSeq)) return;
    pollTimers.delete(tabId);
    const prev = committedRef.current.state.tabResults[tabId];
    const stopped = prev ? { ...prev, running: false } : null;
    updateTabResult(tabId, () => stopped);
    if (stopped?.result) {
      persistTabResultToServer(rpcCall, projectId, targetOrg, contextDataspace, tabId, stopped);
    }
    onError(err instanceof Error ? err.message : String(err));
  }
}

function useResumePendingPolls(params: {
  isSynced: boolean;
  workbenchStateKey: string;
  orgKey: string | null;
  dataspace: string;
  tabResults: Record<string, SqlTabExecutionState>;
  pollTimers: Map<string, ReturnType<typeof setTimeout>>;
  cancellingTabs: Set<string>;
  nextRunSeq: (tabId: string) => number;
  schedulePoll: (
    tabId: string,
    targetOrg: string,
    queryId: string,
    ds: string,
    expectedStateKey: string,
    runSeq: number
  ) => void;
}) {
  const { isSynced, workbenchStateKey, orgKey, dataspace, tabResults, pollTimers, cancellingTabs, nextRunSeq, schedulePoll } =
    params;

  useEffect(() => {
    if (!isSynced || !orgKey) return;
    for (const [tabId, entry] of Object.entries(tabResults)) {
      if (
        entry.running &&
        !entry.submitting &&
        entry.result?.queryId &&
        (entry.result.status === 'PENDING' || entry.result.status === 'RUNNING') &&
        !pollTimers.has(tabId) &&
        !cancellingTabs.has(tabId)
      ) {
        const boundOrg: string = entry.orgKey ?? orgKey;
        if (boundOrg !== orgKey) continue;
        const boundDs = entry.result.dataspace || entry.dataspace || dataspace;
        schedulePoll(tabId, boundOrg, entry.result.queryId, boundDs, workbenchStateKey, nextRunSeq(tabId));
      }
    }
  }, [isSynced, workbenchStateKey, orgKey, dataspace, tabResults, pollTimers, cancellingTabs, nextRunSeq, schedulePoll]);
}

interface SqlPollingEngineParams {
  workbenchStateKey: string;
  isSynced: boolean;
  projectId: string;
  orgKey: string | null;
  dataspace: string;
  pageSizeRef: MutableRefObject<number>;
  tabResults: Record<string, SqlTabExecutionState>;
  committedRef: MutableRefObject<CommittedWorkbenchSession>;
  updateTabResult: UpdateTabResultFn;
  rpcCall: RpcCallFn;
  onWorkbenchChanged: () => void;
  onError: (msg: string | null) => void;
}

/**
 * Coordinates timer bookkeeping, poll-step execution, and automatic poll
 * resumption after restored context state commits.
 */
function useSqlPollingEngine(params: SqlPollingEngineParams) {
  const {
    workbenchStateKey, isSynced, projectId, orgKey, dataspace, pageSizeRef, tabResults,
    committedRef, updateTabResult, rpcCall, onWorkbenchChanged, onError
  } = params;

  const state = usePollingBookkeeping(workbenchStateKey, committedRef);
  const pollStatusRef = useRef<
    (tabId: string, targetOrg: string, queryId: string, ds: string, expectedStateKey: string, runSeq: number) => Promise<void>
  >(async () => {});

  const schedulePoll = useCallback(
    (tabId: string, targetOrg: string, queryId: string, ds: string, expectedStateKey: string, runSeq: number) => {
      state.clearTabPollTimer(tabId);
      state.pollTimers.set(
        tabId,
        setTimeout(() => void pollStatusRef.current(tabId, targetOrg, queryId, ds, expectedStateKey, runSeq), POLL_DELAY_MS)
      );
    },
    [state.clearTabPollTimer, state.pollTimers]
  );

  pollStatusRef.current = (tabId, targetOrg, queryId, ds, expectedStateKey, runSeq) =>
    executePollStatusStep({
      projectId,
      contextDataspace: dataspace,
      tabId,
      targetOrg,
      queryId,
      ds,
      pageSize: pageSizeRef.current,
      expectedStateKey,
      runSeq,
      committedRef,
      rpcCall,
      isRunCurrent: state.isRunCurrent,
      updateTabResult,
      schedulePoll,
      pollTimers: state.pollTimers,
      onWorkbenchChanged,
      onError
    });

  useResumePendingPolls({
    isSynced,
    workbenchStateKey,
    orgKey,
    dataspace,
    tabResults,
    pollTimers: state.pollTimers,
    cancellingTabs: state.cancellingTabs,
    nextRunSeq: state.nextRunSeq,
    schedulePoll
  });

  return { ...state, schedulePoll };
}

type PollingEngine = ReturnType<typeof useSqlPollingEngine>;

function handleSubmittedSqlResult(params: {
  res: SqlExecutionResult;
  runProjectId: string;
  targetTabId: string;
  runStateKey: string;
  contextTabKey: string;
  submitOrg: string;
  submitDs: string;
  submitPageSize: number;
  submitEpoch: number;
  runSeq: number;
  engine: PollingEngine;
  rpcCall: RpcCallFn;
  updateTabResult: UpdateTabResultFn;
  onWorkbenchChanged: () => void;
}) {
  const {
    res, runProjectId, targetTabId, runStateKey, contextTabKey, submitOrg, submitDs,
    submitPageSize, submitEpoch, runSeq, engine, rpcCall, updateTabResult, onWorkbenchChanged
  } = params;
  const isPending = res.status === 'PENDING' || res.status === 'RUNNING';
  const boundDs = res.dataspace || submitDs;

  const activeProjectId = getActiveSqlWorkbenchProjectId();
  const projectSwitched = activeProjectId !== null && activeProjectId !== runProjectId;
  if (
    projectSwitched ||
    engine.deletedTabKeys.has(contextTabKey) ||
    engine.getTabEpoch(contextTabKey) !== submitEpoch
  ) {
    if (res.queryId && isPending) cancelQueryBestEffort(rpcCall, submitOrg, res.queryId, boundDs);
    return;
  }

  const nextEntry: SqlTabExecutionState = {
    result: res,
    pageOffset: 0,
    running: isPending,
    submitting: false,
    orgKey: submitOrg,
    dataspace: boundDs,
    pageSize: submitPageSize
  };
  persistTabResultToServer(rpcCall, runProjectId, submitOrg, submitDs, targetTabId, nextEntry);

  if (!engine.isContextActive(runStateKey)) {
    saveAcceptedResultToSessionStore(runStateKey, targetTabId, nextEntry);
    return;
  }
  const activeSeq = engine.isRunCurrent(targetTabId, runStateKey, runSeq)
    ? runSeq
    : engine.nextRunSeq(targetTabId);
  updateTabResult(targetTabId, () => nextEntry);
  if (isPending) {
    engine.schedulePoll(targetTabId, submitOrg, res.queryId, boundDs, runStateKey, activeSeq);
  } else {
    onWorkbenchChanged();
  }
}

export interface DeletedTabOrigin {
  stateKey: string;
  orgKey: string | null;
  dataspace: string;
}

export interface UseSqlQueryExecutionParams {
  workbenchStateKey: string;
  isSynced: boolean;
  projectId: string;
  orgKey: string | null;
  dataspace: string;
  pageSize?: number;
  tabResults: Record<string, SqlTabExecutionState>;
  committedRef: MutableRefObject<CommittedWorkbenchSession>;
  updateTabResult: UpdateTabResultFn;
  closingTabs: Set<string>;
  rpcCall: RpcCallFn;
  onWorkbenchChanged: () => void;
  onError: (msg: string | null) => void;
}

function useSqlRunAction(
  params: UseSqlQueryExecutionParams,
  engine: PollingEngine,
  pageSizeRef: MutableRefObject<number>
) {
  const {
    workbenchStateKey, projectId, orgKey, dataspace, committedRef,
    updateTabResult, closingTabs, rpcCall, onWorkbenchChanged, onError
  } = params;

  return useCallback(
    async (targetTabId: string | undefined, sql: string) => {
      if (!orgKey) {
        onError('Select or connect a Salesforce org before running SQL.');
        return;
      }
      if (!targetTabId || closingTabs.has(targetTabId)) return;
      const runProjectId = projectId;
      const runStateKey = workbenchStateKey;
      const submitOrg = orgKey;
      const submitDs = dataspace;
      const submitPageSize = pageSizeRef.current;
      const contextTabKey = `${runStateKey}::${targetTabId}`;

      cancelRunningEntryBestEffort(rpcCall, committedRef.current.state.tabResults[targetTabId], submitOrg, submitDs);
      engine.deletedTabKeys.delete(contextTabKey);
      engine.clearTabPollTimer(targetTabId);
      const submitEpoch = engine.nextTabEpoch(contextTabKey);
      const runSeq = engine.nextRunSeq(targetTabId);

      recordProjectSqlResultWrite(runProjectId);
      const releaseSubmitSync = beginProjectSqlSessionSync(runProjectId);
      onError(null);
      updateTabResult(targetTabId, (prev) => ({
        result: prev?.result ?? null,
        pageOffset: prev?.pageOffset ?? 0,
        running: true,
        submitting: true,
        orgKey: submitOrg,
        dataspace: submitDs,
        ...(prev?.pageSize ? { pageSize: prev.pageSize } : {})
      }));

      try {
        const res = await rpcCall<SqlExecutionResult>('sql.submit', {
          orgKey: submitOrg, dataspace: submitDs, sql, pageSize: submitPageSize, projectId: runProjectId
        });
        handleSubmittedSqlResult({
          res, runProjectId, targetTabId, runStateKey, contextTabKey, submitOrg, submitDs,
          submitPageSize, submitEpoch, runSeq, engine, rpcCall, updateTabResult, onWorkbenchChanged
        });
      } catch (err) {
        if (!engine.isRunCurrent(targetTabId, runStateKey, runSeq)) return;
        updateTabResult(targetTabId, (prev) => (prev ? { ...prev, running: false, submitting: false } : null));
        onError(err instanceof Error ? err.message : String(err));
      } finally {
        releaseSubmitSync();
      }
    },
    [orgKey, dataspace, projectId, workbenchStateKey, closingTabs, committedRef, engine, pageSizeRef, onError, updateTabResult, rpcCall, onWorkbenchChanged]
  );
}

function useSqlCancelAction(params: UseSqlQueryExecutionParams, engine: PollingEngine) {
  const { projectId, orgKey, dataspace, workbenchStateKey, committedRef, rpcCall, updateTabResult, onError } = params;

  return useCallback(
    async (targetTabId: string | undefined, result: SqlExecutionResult | null) => {
      if (!orgKey || !targetTabId || !result?.queryId) return;
      if (committedRef.current.state.tabResults[targetTabId]?.submitting) return;
      const expectedStateKey = workbenchStateKey;
      engine.cancellingTabs.add(targetTabId);
      engine.clearTabPollTimer(targetTabId);
      engine.nextTabEpoch(`${expectedStateKey}::${targetTabId}`);
      const cancelSeq = engine.nextRunSeq(targetTabId);
      recordProjectSqlResultWrite(projectId);
      const releaseCancelSync = beginProjectSqlSessionSync(projectId);
      try {
        await rpcCall('sql.cancel', { orgKey, queryId: result.queryId, dataspace: result.dataspace || dataspace });
        if (!engine.isRunCurrent(targetTabId, expectedStateKey, cancelSeq)) return;
        const prev = committedRef.current.state.tabResults[targetTabId];
        const nextEntry: SqlTabExecutionState = prev?.result
          ? { ...prev, result: { ...prev.result, status: 'CANCELLED' }, running: false }
          : { result: null, pageOffset: 0, running: false };
        updateTabResult(targetTabId, () => nextEntry);
        if (nextEntry.result) {
          persistTabResultToServer(rpcCall, projectId, orgKey, dataspace, targetTabId, nextEntry);
        } else {
          clearTabResultOnServer(rpcCall, projectId, orgKey, dataspace, targetTabId);
        }
      } catch (err) {
        if (!engine.isRunCurrent(targetTabId, expectedStateKey, cancelSeq)) return;
        const prev = committedRef.current.state.tabResults[targetTabId];
        const stopped = prev ? { ...prev, running: false } : null;
        updateTabResult(targetTabId, () => stopped);
        if (stopped?.result) {
          persistTabResultToServer(rpcCall, projectId, orgKey, dataspace, targetTabId, stopped);
        }
        onError(err instanceof Error ? err.message : String(err));
      } finally {
        engine.cancellingTabs.delete(targetTabId);
        releaseCancelSync();
      }
    },
    [projectId, orgKey, dataspace, workbenchStateKey, committedRef, engine, rpcCall, updateTabResult, onError]
  );
}

function buildPagedTabEntry(params: {
  latestExec: SqlTabExecutionState;
  latestResult: SqlExecutionResult;
  page: SqlExecutionResult;
  nextOffset: number;
  limit: number;
  orgKey: string;
  pinnedDataspace: string;
}): SqlTabExecutionState {
  const { latestExec, latestResult, page, nextOffset, limit, orgKey, pinnedDataspace } = params;
  // If Next steps past the end and returns 0 rows, clamp totalRowCount to nextOffset and
  // mark hasMore: false instead of blanking out the currently displayed page.
  if (nextOffset > 0 && page.rows.length === 0 && latestResult.rows.length > 0) {
    return {
      ...latestExec,
      result: {
        ...latestResult,
        totalRowCount: Math.min(latestResult.totalRowCount ?? nextOffset, nextOffset),
        hasMore: false
      },
      paging: false
    };
  }
  return {
    result: mergeSqlExecutionResult(latestResult, page, limit, nextOffset),
    pageOffset: nextOffset,
    running: latestExec.running ?? false,
    paging: false,
    orgKey: latestExec.orgKey ?? orgKey,
    dataspace: latestExec.dataspace ?? pinnedDataspace,
    pageSize: limit
  };
}

function useSqlPageAction(
  params: UseSqlQueryExecutionParams,
  engine: PollingEngine
) {
  const { projectId, orgKey, dataspace, workbenchStateKey, closingTabs, committedRef, rpcCall, updateTabResult, onError } = params;

  return useCallback(
    async (
      targetTabId: string | undefined,
      result: SqlExecutionResult | null,
      nextOffset: number,
      limitOverride?: number
    ) => {
      if (!orgKey || !targetTabId || !result?.queryId || nextOffset < 0 || closingTabs.has(targetTabId)) return;
      const currentExec = committedRef.current.state.tabResults[targetTabId];
      if (currentExec?.running || currentExec?.submitting || currentExec?.paging) return;
      const pinnedDataspace = result.dataspace || dataspace;
      const expectedQueryId = result.queryId;
      const expectedStateKey = workbenchStateKey;
      const limit = limitOverride ?? currentExec?.pageSize ?? UI_SQL_PAGE_SIZE;
      const pageSeq = engine.nextRunSeq(targetTabId);
      recordProjectSqlResultWrite(projectId);
      const releasePageSync = beginProjectSqlSessionSync(projectId);
      onError(null);
      updateTabResult(targetTabId, (prev) => (prev ? { ...prev, paging: true } : null));
      try {
        const page = await rpcCall<SqlExecutionResult>('sql.rows', {
          orgKey, queryId: expectedQueryId, offset: nextOffset, limit, dataspace: pinnedDataspace
        });
        if (!engine.isRunCurrent(targetTabId, expectedStateKey, pageSeq)) return;
        const latestExec = committedRef.current.state.tabResults[targetTabId];
        const latestResult = latestExec?.result;
        if (!latestResult || latestResult.queryId !== expectedQueryId) {
          updateTabResult(targetTabId, (prev) => (prev ? { ...prev, paging: false } : null));
          return;
        }
        const nextEntry = buildPagedTabEntry({
          latestExec, latestResult, page, nextOffset, limit, orgKey, pinnedDataspace
        });
        updateTabResult(targetTabId, () => nextEntry);
        persistTabResultToServer(rpcCall, projectId, orgKey, dataspace, targetTabId, nextEntry);
      } catch (err) {
        if (!engine.isRunCurrent(targetTabId, expectedStateKey, pageSeq)) return;
        updateTabResult(targetTabId, (prev) => (prev ? { ...prev, paging: false } : null));
        onError(err instanceof Error ? err.message : String(err));
      } finally {
        releasePageSync();
      }
    },
    [projectId, orgKey, dataspace, workbenchStateKey, closingTabs, engine, onError, rpcCall, committedRef, updateTabResult]
  );
}

function useSqlDeleteCleanupAction(params: UseSqlQueryExecutionParams, engine: PollingEngine) {
  const { projectId, workbenchStateKey, orgKey, dataspace, committedRef, rpcCall, updateTabResult } = params;

  return useCallback(
    (tabId: string, origin?: DeletedTabOrigin) => {
      const originStateKey = origin?.stateKey ?? workbenchStateKey;
      const originOrgKey = origin ? origin.orgKey : orgKey;
      const originDataspace = origin?.dataspace ?? dataspace;
      const contextTabKey = `${originStateKey}::${tabId}`;

      recordProjectSqlResultWrite(projectId);
      engine.deletedTabKeys.add(contextTabKey);
      engine.nextTabEpoch(contextTabKey);

      if (engine.isContextActive(originStateKey)) {
        engine.clearTabPollTimer(tabId);
        engine.nextRunSeq(tabId);
        cancelRunningEntryBestEffort(rpcCall, committedRef.current.state.tabResults[tabId], originOrgKey, originDataspace);
        updateTabResult(tabId, () => null);
        return;
      }

      const removedExec = removeTabResultFromSessionStore(originStateKey, tabId);
      cancelRunningEntryBestEffort(rpcCall, removedExec, originOrgKey, originDataspace);
    },
    [projectId, workbenchStateKey, orgKey, dataspace, engine, committedRef, rpcCall, updateTabResult]
  );
}

/**
 * Coordinates user SQL actions (run, cancel, clear, paginate, delete cleanup) atop
 * `useSqlPollingEngine`, preserving accepted query IDs across context switches,
 * syncing tab results to server memory, and clearing results on project switches.
 */
export function useSqlQueryExecution(params: UseSqlQueryExecutionParams) {
  const { projectId, orgKey, dataspace, workbenchStateKey, rpcCall, updateTabResult, onError } = params;
  const pageSizeRef = useRef<number>(params.pageSize ?? UI_SQL_PAGE_SIZE);
  pageSizeRef.current = params.pageSize ?? UI_SQL_PAGE_SIZE;

  const engine = useSqlPollingEngine({ ...params, pageSizeRef });

  const runSql = useSqlRunAction(params, engine, pageSizeRef);
  const cancelSql = useSqlCancelAction(params, engine);
  const fetchPage = useSqlPageAction(params, engine);
  const cleanupDeletedTab = useSqlDeleteCleanupAction(params, engine);

  const setTabPageSize = useCallback(
    (targetTabId: string | undefined, nextSize: number) => {
      if (!targetTabId || params.closingTabs.has(targetTabId)) return;
      const currentExec = params.committedRef.current.state.tabResults[targetTabId];
      if (!currentExec || currentExec.running || currentExec.submitting || currentExec.paging) return;
      if (currentExec.pageSize === nextSize) return;
      const nextEntry: SqlTabExecutionState = {
        ...currentExec,
        pageSize: nextSize,
        paging: false
      };
      updateTabResult(targetTabId, (prev) => (prev ? { ...prev, pageSize: nextSize, paging: false } : null));
      if (nextEntry.result) {
        persistTabResultToServer(rpcCall, projectId, orgKey, dataspace, targetTabId, nextEntry);
      }
    },
    [projectId, orgKey, dataspace, params.closingTabs, params.committedRef, rpcCall, updateTabResult]
  );

  const changePageSize = useCallback(
    (targetTabId: string | undefined, nextSize: number) => {
      if (!targetTabId || params.closingTabs.has(targetTabId)) return;
      const currentExec = params.committedRef.current.state.tabResults[targetTabId];
      const currentResult = currentExec?.result;
      if (!currentExec || !currentResult || currentExec.running || currentExec.submitting || currentExec.paging) {
        return;
      }
      if (!isPaginatableSqlResult(currentResult)) {
        setTabPageSize(targetTabId, nextSize);
        return;
      }
      const currentPageSize = currentExec.pageSize ?? UI_SQL_PAGE_SIZE;
      if (currentPageSize === nextSize) return;
      const loadedRowCount = currentResult.totalRowCount ?? currentResult.returnedRowCount;
      if ((currentExec.pageOffset ?? 0) === 0 && !currentResult.hasMore && nextSize >= loadedRowCount) {
        setTabPageSize(targetTabId, nextSize);
        return;
      }
      void fetchPage(targetTabId, currentResult, 0, nextSize);
    },
    [params.closingTabs, params.committedRef, setTabPageSize, fetchPage]
  );

  const clearTabResult = useCallback(
    (targetTabId: string | undefined, running: boolean) => {
      if (!targetTabId || running) return;
      engine.clearTabPollTimer(targetTabId);
      engine.nextTabEpoch(`${workbenchStateKey}::${targetTabId}`);
      engine.nextRunSeq(targetTabId);
      updateTabResult(targetTabId, () => null);
      clearTabResultOnServer(rpcCall, projectId, orgKey, dataspace, targetTabId);
      onError(null);
    },
    [projectId, orgKey, dataspace, workbenchStateKey, rpcCall, engine, updateTabResult, onError]
  );

  return {
    stopAllPolls: engine.stopAllPolls,
    runSql,
    cancelSql,
    clearTabResult,
    fetchPage,
    setTabPageSize,
    changePageSize,
    cleanupDeletedTab
  };
}
