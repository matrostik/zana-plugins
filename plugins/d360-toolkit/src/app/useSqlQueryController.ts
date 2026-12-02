import { useCallback, useEffect, useRef, useState, type MutableRefObject } from 'react';
import { UI_SQL_PAGE_SIZE, type SqlExecutionResult } from '../shared/types.ts';
import {
  createDefaultSqlWorkbenchViewState,
  emitTabResultAccepted,
  loadSqlWorkbenchState,
  saveSqlWorkbenchState,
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

export function mergeSqlExecutionResult(
  prev: SqlExecutionResult | null | undefined,
  incoming: SqlExecutionResult
): SqlExecutionResult {
  if (incoming.columns.length === 0 && prev && prev.queryId === incoming.queryId && prev.columns.length > 0) {
    return { ...incoming, columns: prev.columns };
  }
  return incoming;
}

export function sanitizeTabResultsForUnmount(
  tabResults: Record<string, SqlTabExecutionState>
): Record<string, SqlTabExecutionState> {
  let changed = false;
  const next: Record<string, SqlTabExecutionState> = {};
  for (const [tabId, entry] of Object.entries(tabResults)) {
    if (entry.submitting || (entry.running && !entry.result?.queryId)) {
      next[tabId] = { ...entry, running: false, submitting: false };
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
  const cached = loadSqlWorkbenchState(key);
  if (cached) {
    return { ownerKey: key, state: cached };
  }
  const initial = createDefaultSqlWorkbenchViewState();
  if (fallbackTabId) initial.activeTabId = fallbackTabId;
  return { ownerKey: key, state: initial };
}

function persistDepartingSession(session: CommittedWorkbenchSession): void {
  saveSqlWorkbenchState(session.ownerKey, {
    ...session.state,
    tabResults: sanitizeTabResultsForUnmount(session.state.tabResults)
  });
}

function saveAcceptedResultToSessionStore(
  stateKey: string,
  tabId: string,
  entry: SqlTabExecutionState
): void {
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

function removeTabResultFromSessionStore(
  stateKey: string,
  tabId: string
): SqlTabExecutionState | undefined {
  const existing = loadSqlWorkbenchState(stateKey);
  if (!existing || (!(tabId in existing.tabResults) && !(tabId in existing.draftByTab))) {
    return undefined;
  }
  const removed = existing.tabResults[tabId];
  const nextTabResults = { ...existing.tabResults };
  delete nextTabResults[tabId];
  const nextDrafts = { ...existing.draftByTab };
  delete nextDrafts[tabId];
  saveSqlWorkbenchState(stateKey, {
    ...existing,
    tabResults: nextTabResults,
    draftByTab: nextDrafts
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
  statusResult: SqlExecutionResult
): Promise<SqlExecutionResult> {
  if (statusResult.status === 'FINISHED' && statusResult.rows.length === 0 && (statusResult.totalRowCount ?? 1) > 0) {
    return rpcCall<SqlExecutionResult>('sql.rows', {
      orgKey: targetOrg,
      queryId,
      offset: 0,
      limit: UI_SQL_PAGE_SIZE,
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
  tabId: string;
  targetOrg: string;
  queryId: string;
  ds: string;
  expectedStateKey: string;
  runSeq: number;
  rpcCall: RpcCallFn;
  isRunCurrent: (tabId: string, expectedStateKey: string, runSeq: number) => boolean;
  updateTabResult: UpdateTabResultFn;
  schedulePoll: (tabId: string, targetOrg: string, queryId: string, ds: string, expectedStateKey: string, runSeq: number) => void;
  pollTimers: Map<string, ReturnType<typeof setTimeout>>;
  onWorkbenchChanged: () => void;
  onError: (msg: string | null) => void;
}): Promise<void> {
  const {
    tabId, targetOrg, queryId, ds, expectedStateKey, runSeq,
    rpcCall, isRunCurrent, updateTabResult, schedulePoll, pollTimers, onWorkbenchChanged, onError
  } = params;
  try {
    const st = await rpcCall<SqlExecutionResult>('sql.status', { orgKey: targetOrg, queryId, dataspace: ds });
    if (!isRunCurrent(tabId, expectedStateKey, runSeq)) return;
    if (st.status === 'PENDING' || st.status === 'RUNNING') {
      updateTabResult(tabId, (prev) => ({
        result: mergeSqlExecutionResult(prev?.result, st),
        pageOffset: prev?.pageOffset ?? 0,
        running: true,
        orgKey: targetOrg,
        dataspace: ds
      }));
      schedulePoll(tabId, targetOrg, queryId, ds, expectedStateKey, runSeq);
      return;
    }
    const finalResult = await fetchFinishedQueryResult(rpcCall, targetOrg, queryId, ds, st);
    if (!isRunCurrent(tabId, expectedStateKey, runSeq)) return;
    updateTabResult(tabId, (prev) => ({
      result: mergeSqlExecutionResult(prev?.result, finalResult),
      pageOffset: finalResult !== st ? 0 : (prev?.pageOffset ?? 0),
      running: false,
      orgKey: targetOrg,
      dataspace: ds
    }));
    pollTimers.delete(tabId);
    onWorkbenchChanged();
  } catch (err) {
    if (!isRunCurrent(tabId, expectedStateKey, runSeq)) return;
    pollTimers.delete(tabId);
    updateTabResult(tabId, (prev) => (prev ? { ...prev, running: false } : null));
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
  orgKey: string | null;
  dataspace: string;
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
    workbenchStateKey, isSynced, orgKey, dataspace, tabResults,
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
      tabId,
      targetOrg,
      queryId,
      ds,
      expectedStateKey,
      runSeq,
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
  targetTabId: string;
  runStateKey: string;
  contextTabKey: string;
  submitOrg: string;
  submitDs: string;
  submitEpoch: number;
  runSeq: number;
  engine: PollingEngine;
  rpcCall: RpcCallFn;
  updateTabResult: UpdateTabResultFn;
  onWorkbenchChanged: () => void;
}) {
  const {
    res, targetTabId, runStateKey, contextTabKey, submitOrg, submitDs,
    submitEpoch, runSeq, engine, rpcCall, updateTabResult, onWorkbenchChanged
  } = params;
  const isPending = res.status === 'PENDING' || res.status === 'RUNNING';
  const boundDs = res.dataspace || submitDs;

  if (engine.deletedTabKeys.has(contextTabKey) || engine.getTabEpoch(contextTabKey) !== submitEpoch) {
    if (res.queryId && isPending) cancelQueryBestEffort(rpcCall, submitOrg, res.queryId, boundDs);
    return;
  }

  const nextEntry: SqlTabExecutionState = {
    result: res,
    pageOffset: 0,
    running: isPending,
    submitting: false,
    orgKey: submitOrg,
    dataspace: boundDs
  };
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
  tabResults: Record<string, SqlTabExecutionState>;
  committedRef: MutableRefObject<CommittedWorkbenchSession>;
  updateTabResult: UpdateTabResultFn;
  closingTabs: Set<string>;
  rpcCall: RpcCallFn;
  onWorkbenchChanged: () => void;
  onError: (msg: string | null) => void;
}

function useSqlRunAction(params: UseSqlQueryExecutionParams, engine: PollingEngine) {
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
      const runStateKey = workbenchStateKey;
      const submitOrg = orgKey;
      const submitDs = dataspace;
      const contextTabKey = `${runStateKey}::${targetTabId}`;

      cancelRunningEntryBestEffort(rpcCall, committedRef.current.state.tabResults[targetTabId], submitOrg, submitDs);
      engine.deletedTabKeys.delete(contextTabKey);
      engine.clearTabPollTimer(targetTabId);
      const submitEpoch = engine.nextTabEpoch(contextTabKey);
      const runSeq = engine.nextRunSeq(targetTabId);

      onError(null);
      updateTabResult(targetTabId, (prev) => ({
        result: prev?.result ?? null,
        pageOffset: 0,
        running: true,
        submitting: true,
        orgKey: submitOrg,
        dataspace: submitDs
      }));

      try {
        const res = await rpcCall<SqlExecutionResult>('sql.submit', {
          orgKey: submitOrg, dataspace: submitDs, sql, pageSize: UI_SQL_PAGE_SIZE, projectId
        });
        handleSubmittedSqlResult({
          res, targetTabId, runStateKey, contextTabKey, submitOrg, submitDs,
          submitEpoch, runSeq, engine, rpcCall, updateTabResult, onWorkbenchChanged
        });
      } catch (err) {
        if (!engine.isRunCurrent(targetTabId, runStateKey, runSeq)) return;
        updateTabResult(targetTabId, (prev) => (prev ? { ...prev, running: false, submitting: false } : null));
        onError(err instanceof Error ? err.message : String(err));
      }
    },
    [orgKey, dataspace, projectId, workbenchStateKey, closingTabs, committedRef, engine, onError, updateTabResult, rpcCall, onWorkbenchChanged]
  );
}

function useSqlCancelAction(params: UseSqlQueryExecutionParams, engine: PollingEngine) {
  const { orgKey, dataspace, workbenchStateKey, committedRef, rpcCall, updateTabResult, onError } = params;

  return useCallback(
    async (targetTabId: string | undefined, result: SqlExecutionResult | null) => {
      if (!orgKey || !targetTabId || !result?.queryId) return;
      if (committedRef.current.state.tabResults[targetTabId]?.submitting) return;
      const expectedStateKey = workbenchStateKey;
      engine.cancellingTabs.add(targetTabId);
      engine.clearTabPollTimer(targetTabId);
      engine.nextTabEpoch(`${expectedStateKey}::${targetTabId}`);
      const cancelSeq = engine.nextRunSeq(targetTabId);
      try {
        await rpcCall('sql.cancel', { orgKey, queryId: result.queryId, dataspace: result.dataspace || dataspace });
        if (!engine.isRunCurrent(targetTabId, expectedStateKey, cancelSeq)) return;
        updateTabResult(targetTabId, (prev) =>
          prev?.result
            ? { ...prev, result: { ...prev.result, status: 'CANCELLED' }, running: false }
            : { result: null, pageOffset: 0, running: false }
        );
      } catch (err) {
        if (!engine.isRunCurrent(targetTabId, expectedStateKey, cancelSeq)) return;
        updateTabResult(targetTabId, (prev) => (prev ? { ...prev, running: false } : null));
        onError(err instanceof Error ? err.message : String(err));
      } finally {
        engine.cancellingTabs.delete(targetTabId);
      }
    },
    [orgKey, dataspace, workbenchStateKey, committedRef, engine, rpcCall, updateTabResult, onError]
  );
}

function useSqlPageAction(params: UseSqlQueryExecutionParams, engine: PollingEngine) {
  const { orgKey, dataspace, workbenchStateKey, closingTabs, committedRef, rpcCall, updateTabResult, onError } = params;

  return useCallback(
    async (targetTabId: string | undefined, result: SqlExecutionResult | null, nextOffset: number) => {
      if (!orgKey || !targetTabId || !result?.queryId || nextOffset < 0 || closingTabs.has(targetTabId)) return;
      const currentExec = committedRef.current.state.tabResults[targetTabId];
      if (currentExec?.running || currentExec?.submitting) return;
      const pinnedDataspace = result.dataspace || dataspace;
      const expectedQueryId = result.queryId;
      const expectedStateKey = workbenchStateKey;
      const pageSeq = engine.nextRunSeq(targetTabId);
      onError(null);
      try {
        const page = await rpcCall<SqlExecutionResult>('sql.rows', {
          orgKey, queryId: expectedQueryId, offset: nextOffset, limit: UI_SQL_PAGE_SIZE, dataspace: pinnedDataspace
        });
        if (!engine.isRunCurrent(targetTabId, expectedStateKey, pageSeq)) return;
        const latestResult = committedRef.current.state.tabResults[targetTabId]?.result;
        if (!latestResult || latestResult.queryId !== expectedQueryId) return;
        updateTabResult(targetTabId, (prev) => ({
          result: mergeSqlExecutionResult(prev?.result, page),
          pageOffset: nextOffset,
          running: prev?.running ?? false,
          orgKey: prev?.orgKey ?? orgKey,
          dataspace: prev?.dataspace ?? pinnedDataspace
        }));
      } catch (err) {
        if (!engine.isRunCurrent(targetTabId, expectedStateKey, pageSeq)) return;
        onError(err instanceof Error ? err.message : String(err));
      }
    },
    [orgKey, dataspace, workbenchStateKey, closingTabs, engine, onError, rpcCall, committedRef, updateTabResult]
  );
}

function useSqlDeleteCleanupAction(params: UseSqlQueryExecutionParams, engine: PollingEngine) {
  const { workbenchStateKey, orgKey, dataspace, committedRef, rpcCall, updateTabResult } = params;

  return useCallback(
    (tabId: string, origin?: DeletedTabOrigin) => {
      const originStateKey = origin?.stateKey ?? workbenchStateKey;
      const originOrgKey = origin ? origin.orgKey : orgKey;
      const originDataspace = origin?.dataspace ?? dataspace;
      const contextTabKey = `${originStateKey}::${tabId}`;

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
    [workbenchStateKey, orgKey, dataspace, engine, committedRef, rpcCall, updateTabResult]
  );
}

/**
 * Coordinates user SQL actions (run, cancel, clear, paginate, delete cleanup) atop
 * `useSqlPollingEngine`, preserving accepted query IDs across context switches and
 * cancelling accepted queries whose tabs were deleted while submission was in flight.
 */
export function useSqlQueryExecution(params: UseSqlQueryExecutionParams) {
  const { workbenchStateKey, updateTabResult, onError } = params;
  const engine = useSqlPollingEngine(params);

  const runSql = useSqlRunAction(params, engine);
  const cancelSql = useSqlCancelAction(params, engine);
  const fetchPage = useSqlPageAction(params, engine);
  const cleanupDeletedTab = useSqlDeleteCleanupAction(params, engine);

  const clearTabResult = useCallback(
    (targetTabId: string | undefined, running: boolean) => {
      if (!targetTabId || running) return;
      engine.clearTabPollTimer(targetTabId);
      engine.nextTabEpoch(`${workbenchStateKey}::${targetTabId}`);
      engine.nextRunSeq(targetTabId);
      updateTabResult(targetTabId, () => null);
      onError(null);
    },
    [workbenchStateKey, engine, updateTabResult, onError]
  );

  return {
    stopAllPolls: engine.stopAllPolls,
    runSql,
    cancelSql,
    clearTabResult,
    fetchPage,
    cleanupDeletedTab
  };
}
