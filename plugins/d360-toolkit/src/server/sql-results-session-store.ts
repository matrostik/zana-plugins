import {
  DEFAULT_DATASPACE,
  UI_SQL_MAX_PAGE_SIZE,
  type SqlExecutionResult,
  type SqlQueryStatusState,
  type SqlSessionResultsByContext,
  type SqlTabExecutionState
} from '../shared/types.ts';

export const MAX_SQL_SESSION_CONTEXTS = 10;
export const MAX_SQL_SESSION_TABS_PER_CONTEXT = 25;

const VALID_SQL_STATUSES = new Set<SqlQueryStatusState>([
  'PENDING',
  'RUNNING',
  'FINISHED',
  'FAILED',
  'CANCELLED'
]);

export function sqlResultContextKey(orgKey: string | null | undefined, dataspace: string | null | undefined): string {
  const cleanOrg = orgKey?.trim() ?? '';
  const cleanDs = dataspace?.trim() || DEFAULT_DATASPACE;
  return `${cleanOrg}::${cleanDs}`;
}

function cloneExecutionResult(result: SqlExecutionResult): SqlExecutionResult {
  return {
    ...result,
    columns: result.columns.map((c) => ({ ...c })),
    rows: result.rows.map((row) => (Array.isArray(row) ? [...row] : [])),
    warnings: [...result.warnings]
  };
}

function cloneExecutionState(entry: SqlTabExecutionState): SqlTabExecutionState {
  return {
    result: entry.result ? cloneExecutionResult(entry.result) : null,
    pageOffset: entry.pageOffset,
    running: entry.running,
    submitting: false,
    paging: false,
    ...(entry.orgKey ? { orgKey: entry.orgKey } : {}),
    ...(entry.dataspace ? { dataspace: entry.dataspace } : {}),
    ...(entry.pageSize ? { pageSize: entry.pageSize } : {})
  };
}

function parseSqlExecutionResult(raw: unknown): SqlExecutionResult | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.queryId !== 'string' || !VALID_SQL_STATUSES.has(r.status as SqlQueryStatusState)) {
    return null;
  }
  const columns = Array.isArray(r.columns)
    ? r.columns
        .filter((c): c is Record<string, unknown> => Boolean(c && typeof c === 'object' && !Array.isArray(c)))
        .map((c) => ({
          name: typeof c.name === 'string' ? c.name : '',
          type: typeof c.type === 'string' ? c.type : '',
          ...(typeof c.nullable === 'boolean' ? { nullable: c.nullable } : {})
        }))
    : [];
  const rows = Array.isArray(r.rows)
    ? r.rows.map((row) => (Array.isArray(row) ? [...row] : []))
    : [];
  const warnings = Array.isArray(r.warnings)
    ? r.warnings.filter((w): w is string => typeof w === 'string')
    : [];
  const progress =
    typeof r.progress === 'number' && Number.isFinite(r.progress)
      ? Math.min(1, Math.max(0, r.progress))
      : undefined;
  const chunkCount =
    typeof r.chunkCount === 'number' && Number.isFinite(r.chunkCount) && r.chunkCount >= 0
      ? Math.floor(r.chunkCount)
      : undefined;
  const expirationTime =
    typeof r.expirationTime === 'string' && r.expirationTime.trim()
      ? r.expirationTime.trim()
      : undefined;
  return {
    queryId: r.queryId,
    status: r.status as SqlQueryStatusState,
    columns,
    rows,
    returnedRowCount: typeof r.returnedRowCount === 'number' && Number.isFinite(r.returnedRowCount)
      ? Math.max(0, Math.floor(r.returnedRowCount))
      : rows.length,
    totalRowCount: typeof r.totalRowCount === 'number' && Number.isFinite(r.totalRowCount)
      ? Math.max(0, Math.floor(r.totalRowCount))
      : null,
    offset: typeof r.offset === 'number' && Number.isFinite(r.offset) ? Math.max(0, Math.floor(r.offset)) : 0,
    hasMore: Boolean(r.hasMore),
    latencyMs: typeof r.latencyMs === 'number' && Number.isFinite(r.latencyMs) ? Math.max(0, r.latencyMs) : 0,
    dataspace: typeof r.dataspace === 'string' && r.dataspace.trim() ? r.dataspace.trim() : DEFAULT_DATASPACE,
    ...(typeof r.dataspacePrefix === 'string' && r.dataspacePrefix ? { dataspacePrefix: r.dataspacePrefix } : {}),
    transportMode: r.transportMode === 'sf-cli-rest' ? 'sf-cli-rest' : 'native-fetch',
    warnings,
    ...(typeof r.error === 'string' ? { error: r.error } : {}),
    ...(progress !== undefined ? { progress } : {}),
    ...(chunkCount !== undefined ? { chunkCount } : {}),
    ...(expirationTime !== undefined ? { expirationTime } : {})
  };
}

/**
 * Validates and normalizes an incoming `SqlTabExecutionState` before storing it in server memory.
 * Never retains transient `submitting: true` or running flags without a server-accepted `queryId`.
 */
export function sanitizeSqlTabExecutionState(raw: unknown): SqlTabExecutionState | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const rec = raw as Record<string, unknown>;
  const result = rec.result === null || rec.result === undefined ? null : parseSqlExecutionResult(rec.result);
  if (rec.result !== null && rec.result !== undefined && !result) {
    return null;
  }
  if (!result) return null;
  const pageOffset =
    typeof rec.pageOffset === 'number' && Number.isFinite(rec.pageOffset)
      ? Math.max(0, Math.floor(rec.pageOffset))
      : 0;
  const isInProgressStatus = result.status === 'PENDING' || result.status === 'RUNNING';
  const running = Boolean(rec.running) && !rec.submitting && Boolean(result.queryId) && isInProgressStatus;
  const orgKey = typeof rec.orgKey === 'string' && rec.orgKey.trim() ? rec.orgKey.trim() : undefined;
  const dataspace = typeof rec.dataspace === 'string' && rec.dataspace.trim() ? rec.dataspace.trim() : undefined;
  const pageSize =
    typeof rec.pageSize === 'number' && Number.isFinite(rec.pageSize) && rec.pageSize >= 1
      ? Math.min(UI_SQL_MAX_PAGE_SIZE, Math.floor(rec.pageSize))
      : undefined;
  return {
    result,
    pageOffset,
    running,
    submitting: false,
    paging: false,
    ...(orgKey ? { orgKey } : {}),
    ...(dataspace ? { dataspace } : {}),
    ...(pageSize ? { pageSize } : {})
  };
}

/**
 * Ephemeral, strictly in-memory store for Query Studio tab results on the plugin server.
 *
 * Lifecycle invariants:
 * - Never persisted to disk/SQLite; automatically dropped when Zana closes or disposes the plugin.
 * - Survives tab/view switches, detached/re-docked windows, and UI reloads within the same project.
 * - Scoped to a single active project: switching to a different project immediately clears all
 *   stored results from the previous project, and stale writes from a departed project are ignored.
 */
export class SqlResultsSessionStore {
  private activeProjectId: string | null = null;
  private readonly contexts = new Map<string, Map<string, SqlTabExecutionState>>();

  getActiveProjectId(): string | null {
    return this.activeProjectId;
  }

  /**
   * Marks `projectId` as the active project. When switching from a different project,
   * all results from the previous project are cleared immediately.
   */
  activateProject(projectId: string): boolean {
    const clean = projectId.trim();
    if (!clean) return false;
    if (this.activeProjectId !== null && this.activeProjectId !== clean) {
      this.contexts.clear();
      this.activeProjectId = clean;
      return true;
    }
    this.activeProjectId = clean;
    return false;
  }

  getProjectSnapshot(projectId: string): SqlSessionResultsByContext {
    this.activateProject(projectId);
    const snapshot: SqlSessionResultsByContext = {};
    for (const [contextKey, tabMap] of this.contexts.entries()) {
      if (tabMap.size === 0) continue;
      const tabs: Record<string, SqlTabExecutionState> = {};
      for (const [tabId, entry] of tabMap.entries()) {
        tabs[tabId] = cloneExecutionState(entry);
      }
      snapshot[contextKey] = tabs;
    }
    return snapshot;
  }

  getContextResults(
    projectId: string,
    orgKey: string | null | undefined,
    dataspace: string | null | undefined
  ): Record<string, SqlTabExecutionState> {
    this.activateProject(projectId);
    const contextKey = sqlResultContextKey(orgKey, dataspace);
    const tabMap = this.contexts.get(contextKey);
    if (!tabMap || tabMap.size === 0) return {};
    // Refresh context LRU recency.
    this.contexts.delete(contextKey);
    this.contexts.set(contextKey, tabMap);
    const tabs: Record<string, SqlTabExecutionState> = {};
    for (const [tabId, entry] of tabMap.entries()) {
      tabs[tabId] = cloneExecutionState(entry);
    }
    return tabs;
  }

  setTabResult(params: {
    projectId: string;
    orgKey?: string | null;
    dataspace?: string | null;
    tabId: string;
    entry: SqlTabExecutionState;
  }): boolean {
    const cleanProject = params.projectId.trim();
    const cleanTabId = params.tabId.trim();
    if (!cleanProject || !cleanTabId) return false;
    if (this.activeProjectId === null) {
      this.activeProjectId = cleanProject;
    } else if (this.activeProjectId !== cleanProject) {
      // Ignore stale in-flight writes from a previously active project.
      return false;
    }

    const sanitized = sanitizeSqlTabExecutionState(params.entry);
    if (!sanitized) return false;

    const contextKey = sqlResultContextKey(params.orgKey, params.dataspace);
    let tabMap = this.contexts.get(contextKey);
    if (tabMap) {
      this.contexts.delete(contextKey);
    } else {
      tabMap = new Map<string, SqlTabExecutionState>();
    }
    this.contexts.set(contextKey, tabMap);

    if (tabMap.has(cleanTabId)) {
      tabMap.delete(cleanTabId);
    }
    tabMap.set(cleanTabId, sanitized);

    while (tabMap.size > MAX_SQL_SESSION_TABS_PER_CONTEXT) {
      const oldestTab = tabMap.keys().next().value;
      if (oldestTab === undefined) break;
      tabMap.delete(oldestTab);
    }
    while (this.contexts.size > MAX_SQL_SESSION_CONTEXTS) {
      const oldestContext = this.contexts.keys().next().value;
      if (oldestContext === undefined) break;
      this.contexts.delete(oldestContext);
    }
    return true;
  }

  clearTabResult(params: {
    projectId: string;
    orgKey?: string | null;
    dataspace?: string | null;
    tabId: string;
  }): boolean {
    const cleanProject = params.projectId.trim();
    const cleanTabId = params.tabId.trim();
    if (!cleanProject || !cleanTabId || this.activeProjectId !== cleanProject) {
      return false;
    }

    if (params.orgKey !== undefined || params.dataspace !== undefined) {
      const contextKey = sqlResultContextKey(params.orgKey, params.dataspace);
      const tabMap = this.contexts.get(contextKey);
      if (!tabMap) return false;
      const deleted = tabMap.delete(cleanTabId);
      if (tabMap.size === 0) {
        this.contexts.delete(contextKey);
      }
      return deleted;
    }

    let deletedAny = false;
    for (const [contextKey, tabMap] of this.contexts.entries()) {
      if (tabMap.delete(cleanTabId)) {
        deletedAny = true;
        if (tabMap.size === 0) {
          this.contexts.delete(contextKey);
        }
      }
    }
    return deletedAny;
  }

  deleteTabAcrossProject(projectId: string, tabId: string): boolean {
    return this.clearTabResult({ projectId, tabId });
  }

  clearProject(projectId?: string): void {
    const clean = projectId?.trim();
    if (clean && this.activeProjectId !== clean) return;
    this.contexts.clear();
  }

  clearAll(): void {
    this.activeProjectId = null;
    this.contexts.clear();
  }
}
