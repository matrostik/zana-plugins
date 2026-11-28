import { useEffect, useMemo, useRef, useState } from 'react';
import {
  UI_SQL_PAGE_SIZE,
  type D360ObjectKind,
  type D360ObjectSummary,
  type QueryHistoryRecord,
  type SavedQueryRecord,
  type SchemaCatalog,
  type SqlExecutionResult,
  type SqlTabRecord
} from '../shared/types.ts';
import { SqlEditor } from './SqlEditor.tsx';

export interface SqlWorkbenchViewProps {
  projectId: string;
  orgKey: string | null;
  dataspace: string;
  apiVersion: string;
  catalog: SchemaCatalog | null;
  catalogLoading: boolean;
  showUnmappedDmos: boolean;
  onToggleUnmappedDmos: (next: boolean) => void;
  onRefreshCatalog: () => void;
  tabs: SqlTabRecord[];
  savedQueries: SavedQueryRecord[];
  history: QueryHistoryRecord[];
  rpcCall: <T = unknown>(method: string, args?: Record<string, unknown>) => Promise<T>;
  onWorkbenchChanged: () => void;
  onInspectIdInGraph: (recordId: string) => void;
  onError: (msg: string | null) => void;
}

const POLL_DELAY_MS = 450;
const ID_COLUMN_HINT = /(^id$|_id__c$|individualid|ssot__id__c)/i;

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
    apiVersion,
    catalog,
    catalogLoading,
    showUnmappedDmos,
    onToggleUnmappedDmos,
    onRefreshCatalog,
    tabs,
    savedQueries,
    history,
    rpcCall,
    onWorkbenchChanged,
    onInspectIdInGraph,
    onError
  } = props;

  const [activeTabId, setActiveTabId] = useState<string>(tabs[0]?.id ?? '');
  const [draftByTab, setDraftByTab] = useState<Record<string, string>>({});
  const [insertRequest, setInsertRequest] = useState<{ seq: number; text: string } | null>(null);
  const [drawer, setDrawer] = useState<'none' | 'saved' | 'history'>('none');
  const [saveTitle, setSaveTitle] = useState('');

  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<SqlExecutionResult | null>(null);
  const [pageOffset, setPageOffset] = useState(0);
  const [exporting, setExporting] = useState(false);

  const pollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const saveTimers = useRef(new Map<string, { timer: ReturnType<typeof setTimeout>; save: () => void }>()).current;
  const pendingSaves = useRef(new Map<string, Promise<void>>()).current;
  const closingTabs = useRef(new Set<string>()).current;

  useEffect(() => {
    if (!tabs.some((t) => t.id === activeTabId) && tabs[0]) {
      setActiveTabId(tabs[0].id);
    }
  }, [tabs, activeTabId]);

  useEffect(() => {
    return () => {
      if (pollTimerRef.current) clearTimeout(pollTimerRef.current);
      for (const { timer } of saveTimers.values()) clearTimeout(timer);
      saveTimers.clear();
    };
  }, [saveTimers]);

  const activeTab = tabs.find((t) => t.id === activeTabId) ?? tabs[0];
  const currentSql = activeTab ? (draftByTab[activeTab.id] ?? activeTab.sql) : '';

  const handleSqlChange = (nextSql: string) => {
    if (!activeTab || closingTabs.has(activeTab.id)) return;
    const { id, title } = activeTab;
    setDraftByTab((prev) => ({ ...prev, [id]: nextSql }));
    clearTimeout(saveTimers.get(id)?.timer);
    const saveDraft = () => {
      saveTimers.delete(id);
      // Serialize saves for the same tab so the newest edit is written last.
      const save = (pendingSaves.get(id) ?? Promise.resolve())
        .then(() => rpcCall('workbench.saveTab', { id, projectId, title, sql: nextSql }))
        .then(() => onWorkbenchChanged())
        .catch((err) => onError(err instanceof Error ? err.message : String(err)))
        .finally(() => {
          if (pendingSaves.get(id) === save) pendingSaves.delete(id);
        });
      pendingSaves.set(id, save);
    };
    saveTimers.set(id, { timer: setTimeout(saveDraft, 500), save: saveDraft });
  };

  const insertToken = (text: string) => {
    setInsertRequest((prev) => ({ seq: (prev?.seq ?? 0) + 1, text }));
  };

  const pollQueryStatus = async (targetOrg: string, queryId: string, ds: string) => {
    try {
      const st = await rpcCall<SqlExecutionResult>('sql.status', {
        orgKey: targetOrg,
        queryId,
        dataspace: ds
      });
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
        setResult(page);
      } else {
        setResult(st);
      }
      setRunning(false);
      onWorkbenchChanged();
    } catch (err) {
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
      setResult(res);
      if (res.status === 'PENDING' || res.status === 'RUNNING') {
        pollTimerRef.current = setTimeout(() => void pollQueryStatus(orgKey, res.queryId, dataspace), POLL_DELAY_MS);
      } else {
        setRunning(false);
        onWorkbenchChanged();
      }
    } catch (err) {
      setRunning(false);
      onError(err instanceof Error ? err.message : String(err));
    }
  };

  const handleCancelSql = async () => {
    if (!orgKey || !result?.queryId) return;
    if (pollTimerRef.current) clearTimeout(pollTimerRef.current);
    try {
      await rpcCall('sql.cancel', { orgKey, queryId: result.queryId, dataspace });
      setResult((prev) => (prev ? { ...prev, status: 'CANCELLED' } : prev));
    } catch (err) {
      onError(err instanceof Error ? err.message : String(err));
    } finally {
      setRunning(false);
    }
  };

  const handlePage = async (nextOffset: number) => {
    if (!orgKey || !result?.queryId || nextOffset < 0) return;
    onError(null);
    try {
      const page = await rpcCall<SqlExecutionResult>('sql.rows', {
        orgKey,
        queryId: result.queryId,
        offset: nextOffset,
        limit: UI_SQL_PAGE_SIZE,
        dataspace
      });
      setPageOffset(nextOffset);
      setResult(page);
    } catch (err) {
      onError(err instanceof Error ? err.message : String(err));
    }
  };

  const handleExport = async (format: 'csv' | 'json') => {
    if (!orgKey || !result?.queryId) return;
    setExporting(true);
    onError(null);
    try {
      const exported = await rpcCall<{ content: string; rowCount: number; truncated: boolean }>('sql.export', {
        orgKey,
        queryId: result.queryId,
        dataspace,
        format
      });
      triggerTextDownload(
        `d360-query-${Date.now()}.${format}`,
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
      const created = await rpcCall<SqlTabRecord>('workbench.saveTab', {
        projectId,
        title: `Query ${tabs.length + 1}.sql`,
        sql: `SELECT * FROM ssot__Individual__dlm LIMIT 50`
      });
      setActiveTabId(created.id);
      onWorkbenchChanged();
    } catch (err) {
      onError(err instanceof Error ? err.message : String(err));
    }
  };

  const handleCloseTab = async (tabId: string) => {
    if (tabs.length <= 1 || closingTabs.has(tabId)) return;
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
    <div className="d360-workspace">
      <SchemaExplorer
        orgKey={orgKey}
        catalog={catalog}
        catalogLoading={catalogLoading}
        showUnmappedDmos={showUnmappedDmos}
        onToggleUnmappedDmos={onToggleUnmappedDmos}
        onRefreshCatalog={onRefreshCatalog}
        insertToken={insertToken}
        handleSqlChange={handleSqlChange}
      />

      {/* Main Editor + Results */}
      <div className="d360-main">
        <div className="d360-tab-strip">
          <div className="d360-doc-tabs">
            {tabs.map((tab) => (
              <div
                key={tab.id}
                className={`d360-doc-tab ${tab.id === activeTab?.id ? 'active' : ''}`}
                onClick={() => setActiveTabId(tab.id)}
              >
                <span>{tab.title}</span>
                {tabs.length > 1 && (
                  <button
                    className="d360-btn d360-btn-sm"
                    style={{ padding: '0 4px', border: 'none', background: 'transparent' }}
                    onClick={(e) => {
                      e.stopPropagation();
                      void handleCloseTab(tab.id);
                    }}
                    aria-label={`Close ${tab.title}`}
                  >
                    ×
                  </button>
                )}
              </div>
            ))}
            <button className="d360-btn d360-btn-sm" onClick={() => void handleNewTab()}>
              + Tab
            </button>
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              className={`d360-btn d360-btn-sm ${drawer === 'saved' ? 'd360-btn-primary' : ''}`}
              onClick={() => setDrawer(drawer === 'saved' ? 'none' : 'saved')}
            >
              ★ Saved ({savedQueries.length})
            </button>
            <button
              className={`d360-btn d360-btn-sm ${drawer === 'history' ? 'd360-btn-primary' : ''}`}
              onClick={() => setDrawer(drawer === 'history' ? 'none' : 'history')}
            >
              ◷ History ({history.length})
            </button>
          </div>
        </div>

        <div className="d360-editor-pane">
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
              <code style={{ opacity: 0.7 }}>POST /services/data/{apiVersion}/ssot/query-sql</code>
            </div>
          </div>

          <SqlEditor
            tabId={activeTab?.id}
            value={currentSql}
            onChange={handleSqlChange}
            onRun={() => void handleRunSql()}
            catalog={catalog}
            insertRequest={insertRequest}
          />
        </div>

        {/* Paginated Results */}
        <div className="d360-results-pane">
          <div className="d360-results-bar">
            <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
              {result ? (
                <>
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
                <span style={{ opacity: 0.7 }}>Run a Data 360 SQL query to inspect results.</span>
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

          <SqlResultsTable result={result} onInspectIdInGraph={onInspectIdInGraph} />
        </div>
      </div>

      {drawer !== 'none' && (
        <SqlQueryDrawer
          drawer={drawer}
          savedQueries={savedQueries}
          history={history}
          saveTitle={saveTitle}
          setSaveTitle={setSaveTitle}
          onClose={() => setDrawer('none')}
          handleSaveCurrentQuery={handleSaveCurrentQuery}
          handleSqlChange={handleSqlChange}
          onDeleteSavedQuery={handleDeleteSavedQuery}
        />
      )}
    </div>
  );
}

function SchemaExplorer({ orgKey, catalog, catalogLoading, showUnmappedDmos, onToggleUnmappedDmos, onRefreshCatalog, insertToken, handleSqlChange }: {
  orgKey: string | null;
  catalog: SchemaCatalog | null;
  catalogLoading: boolean;
  showUnmappedDmos: boolean;
  onToggleUnmappedDmos: (next: boolean) => void;
  onRefreshCatalog: () => void;
  insertToken: (text: string) => void;
  handleSqlChange: (sql: string) => void;
}) {
  const [schemaSearch, setSchemaSearch] = useState('');
  const [kindFilter, setKindFilter] = useState<'all' | D360ObjectKind>('all');
  const [expandedObj, setExpandedObj] = useState<string | null>(null);

  const filteredObjects = useMemo(() => {
    const objs = catalog?.objects ?? [];
    const q = schemaSearch.trim().toLowerCase();
    return objs.filter((o) => {
      if (kindFilter !== 'all' && o.kind !== kindFilter) return false;
      if (!showUnmappedDmos && !o.mapped) return false;
      if (!q) return true;
      return (
        o.name.toLowerCase().includes(q) ||
        o.displayName.toLowerCase().includes(q) ||
        o.fields.some((f) => f.name.toLowerCase().includes(q))
      );
    });
  }, [catalog, schemaSearch, kindFilter, showUnmappedDmos]);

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

  return (
    <aside className="d360-sidebar">
      <div className="d360-sidebar-head">
        <div className="d360-row-between">
          <span className="d360-section-label">Schema Explorer</span>
          <button
            className="d360-btn d360-btn-sm"
            onClick={onRefreshCatalog}
            disabled={!orgKey || catalogLoading}
          >
            {catalogLoading ? 'Loading…' : '↻ Refresh'}
          </button>
        </div>
        <input
          className="d360-input"
          value={schemaSearch}
          onChange={(e) => setSchemaSearch(e.target.value)}
          placeholder="Filter DLOs, DMOs, CIs, fields..."
        />
        <div className="d360-pills">
          {(['all', 'dmo', 'dlo', 'ci'] as const).map((k) => (
            <button
              key={k}
              className={`d360-pill ${kindFilter === k ? 'active' : ''}`}
              onClick={() => setKindFilter(k)}
            >
              {k === 'all' ? 'All' : k.toUpperCase() + 's'}
            </button>
          ))}
        </div>
      </div>

      <div className="d360-scroll">
        {!orgKey ? (
          <div className="d360-empty">Select an org above to browse Data 360 schemas.</div>
        ) : groupedObjects.length === 0 ? (
          <div className="d360-empty">{catalogLoading ? 'Loading metadata…' : 'No matching objects.'}</div>
        ) : (
          groupedObjects.map((group) => (
            <div key={group.kind}>
              <div className="d360-group-head">
                <span>{group.label}</span>
                <span>{group.items.length}</span>
              </div>
              {group.items.map((obj) => {
                const isOpen = expandedObj === obj.name;
                return (
                  <div key={obj.name}>
                    <div
                      className={`d360-schema-row ${isOpen ? 'selected' : ''}`}
                      onClick={() => setExpandedObj(isOpen ? null : obj.name)}
                      onDoubleClick={() => insertToken(obj.name)}
                      title="Click to inspect fields · Double-click to insert into SQL"
                    >
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {isOpen ? '▾' : '▸'} {obj.name}
                      </span>
                      <span className="d360-badge d360-badge-muted">
                        {obj.mapped ? `${obj.fields.length}f` : 'unmapped'}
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
                        {obj.fields.map((f) => (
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
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ))
        )}
      </div>

      <div className="d360-sidebar-foot">
        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 5, cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={showUnmappedDmos}
            onChange={(e) => onToggleUnmappedDmos(e.target.checked)}
            disabled={!orgKey}
          />
          <span>Show unmapped DMOs</span>
        </label>
        <span>{catalog ? `${catalog.objects.length} obj` : 'Not cached'}</span>
      </div>
    </aside>
  );
}

function SqlResultsTable({ result, onInspectIdInGraph }: {
  result: SqlExecutionResult | null;
  onInspectIdInGraph: (id: string) => void;
}) {
  return (
    <div className="d360-table-wrap">
      {!result || result.columns.length === 0 ? (
        <div className="d360-empty">
          {result?.error ? `Query error: ${result.error}` : 'No rows to display yet.'}
        </div>
      ) : (
        <table className="d360-table">
          <thead>
            <tr>
              {result.columns.map((col) => (
                <th key={col.name}>
                  {col.name}{' '}
                  <span style={{ fontWeight: 400, opacity: 0.6 }}>{col.type}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {result.rows.map((row, rowIdx) => (
              <tr key={rowIdx}>
                {result.columns.map((col, colIdx) => {
                  const cell = row[colIdx];
                  if (cell === null || cell === undefined) {
                    return (
                      <td key={col.name} style={{ opacity: 0.5, fontStyle: 'italic' }}>
                        null
                      </td>
                    );
                  }
                  const text = typeof cell === 'object' ? JSON.stringify(cell) : String(cell);
                  const isIdCol = ID_COLUMN_HINT.test(col.name) && text.length > 0 && text.length <= 128;
                  return (
                    <td key={col.name}>
                      {isIdCol ? (
                        <button
                          className="d360-link-btn"
                          title="Inspect this ID in Data Graph Explorer"
                          onClick={() => onInspectIdInGraph(text)}
                        >
                          {text}
                        </button>
                      ) : (
                        text
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

function SqlQueryDrawer({ drawer, savedQueries, history, saveTitle, setSaveTitle, onClose, handleSaveCurrentQuery, handleSqlChange, onDeleteSavedQuery }: {
  drawer: 'saved' | 'history';
  savedQueries: SavedQueryRecord[];
  history: QueryHistoryRecord[];
  saveTitle: string;
  setSaveTitle: (title: string) => void;
  onClose: () => void;
  handleSaveCurrentQuery: () => Promise<void>;
  handleSqlChange: (sql: string) => void;
  onDeleteSavedQuery: (id: string) => Promise<void>;
}) {
  return (
    <aside className="d360-drawer">
      <div className="d360-sidebar-head">
        <div className="d360-row-between">
          <span className="d360-section-label">
            {drawer === 'saved' ? 'Saved Queries' : 'Query History'}
          </span>
          <button className="d360-btn d360-btn-sm" onClick={onClose}>
            Close
          </button>
        </div>
        {drawer === 'saved' && (
          <div style={{ display: 'flex', gap: 6 }}>
            <input
              className="d360-input"
              style={{ flex: 1 }}
              value={saveTitle}
              onChange={(e) => setSaveTitle(e.target.value)}
              placeholder="Save current query as..."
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
            <div className="d360-empty">No saved queries for this project yet.</div>
          ) : (
            savedQueries.map((sq) => (
              <div key={sq.id} className="d360-dg-card" onClick={() => handleSqlChange(sq.sql)}>
                <div className="d360-row-between">
                  <strong>{sq.title}</strong>
                  <button
                    className="d360-btn d360-btn-sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      void onDeleteSavedQuery(sq.id);
                    }}
                  >
                    ×
                  </button>
                </div>
                <div style={{ fontSize: 11, opacity: 0.7, marginTop: 4, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {sq.sql}
                </div>
              </div>
            ))
          )
        ) : history.length === 0 ? (
          <div className="d360-empty">No query runs recorded yet.</div>
        ) : (
          history.map((h) => (
            <div key={h.id} className="d360-dg-card" onClick={() => handleSqlChange(h.sql)}>
              <div className="d360-row-between">
                <span className={`d360-badge ${h.status === 'FINISHED' ? 'd360-badge-rt' : 'd360-badge-danger'}`}>
                  {h.status}
                </span>
                <span style={{ fontSize: 11, opacity: 0.7 }}>
                  {h.rowCount} rows · {h.latencyMs} ms
                </span>
              </div>
              <div style={{ fontSize: 11, fontFamily: 'var(--d360-mono)', marginTop: 4, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {h.sql}
              </div>
            </div>
          ))
        )}
      </div>
    </aside>
  );
}
