import { describe, expect, it } from 'vitest';
import createPlugin from '../../server.ts';
import type {
  ProjectWorkbenchState,
  SqlExecutionResult,
  SqlTabExecutionState
} from '../shared/types.ts';
import type { SfTransport } from '../server/sf-transport.ts';
import {
  MAX_SQL_SESSION_CONTEXTS,
  MAX_SQL_SESSION_TABS_PER_CONTEXT,
  SqlResultsSessionStore,
  sanitizeSqlTabExecutionState,
  sqlResultContextKey
} from '../server/sql-results-session-store.ts';
import { createFakeHost } from './fake-host.ts';

function makeResult(overrides: Partial<SqlExecutionResult> = {}): SqlExecutionResult {
  return {
    queryId: 'q-1',
    status: 'FINISHED',
    columns: [{ name: 'id', type: 'TEXT' }],
    rows: [['row-1']],
    returnedRowCount: 1,
    totalRowCount: 1,
    offset: 0,
    hasMore: false,
    latencyMs: 12,
    dataspace: 'default',
    transportMode: 'native-fetch',
    warnings: [],
    ...overrides
  };
}

function makeEntry(overrides: Partial<SqlTabExecutionState> = {}): SqlTabExecutionState {
  return {
    result: makeResult(),
    pageOffset: 0,
    running: false,
    orgKey: 'd360-prod',
    dataspace: 'default',
    ...overrides
  };
}

function makeStubTransport(): SfTransport {
  return {
    async listOrgs() {
      return [];
    },
    async loginOrg() {
      return [];
    },
    async logoutOrg() {
      return [];
    },
    detectProjectDefaultOrg() {
      return null;
    },
    getCliStatus() {
      return { available: true, command: 'sf', resolvedPath: '/usr/bin/sf' };
    },
    clearSessionCache() {},
    async request<T = unknown>() {
      return {
        status: 200,
        latencyMs: 5,
        byteLength: 2,
        transportMode: 'native-fetch' as const,
        data: {} as T
      };
    }
  };
}

describe('SqlResultsSessionStore', () => {
  it('stores and clones tab results per (orgKey, dataspace) within the active project', () => {
    const store = new SqlResultsSessionStore();
    const original = makeEntry({ result: makeResult({ rows: [['alpha']] }) });

    expect(
      store.setTabResult({
        projectId: 'proj-1',
        orgKey: 'd360-prod',
        dataspace: 'default',
        tabId: 'tab-1',
        entry: original
      })
    ).toBe(true);
    expect(
      store.setTabResult({
        projectId: 'proj-1',
        orgKey: 'd360-prod',
        dataspace: 'marketing',
        tabId: 'tab-2',
        entry: makeEntry({
          dataspace: 'marketing',
          result: makeResult({ queryId: 'q-mkt', dataspace: 'marketing', rows: [['beta']] })
        })
      })
    ).toBe(true);

    // External mutation must not corrupt stored results.
    original.result!.rows[0][0] = 'mutated';

    const defaultCtx = store.getContextResults('proj-1', 'd360-prod', 'default');
    expect(defaultCtx['tab-1']?.result?.rows).toEqual([['alpha']]);

    const snapshot = store.getProjectSnapshot('proj-1');
    expect(Object.keys(snapshot).sort()).toEqual([
      sqlResultContextKey('d360-prod', 'default'),
      sqlResultContextKey('d360-prod', 'marketing')
    ]);
    expect(snapshot['d360-prod::marketing']?.['tab-2']?.result?.rows).toEqual([['beta']]);
  });

  it('clears all stored results when switching projects and ignores stale writes from departed projects', () => {
    const store = new SqlResultsSessionStore();
    store.setTabResult({
      projectId: 'proj-1',
      orgKey: 'd360-prod',
      dataspace: 'default',
      tabId: 'tab-1',
      entry: makeEntry()
    });
    expect(store.getActiveProjectId()).toBe('proj-1');

    // Switching active project wipes proj-1 results immediately.
    expect(store.activateProject('proj-2')).toBe(true);
    expect(store.getActiveProjectId()).toBe('proj-2');
    expect(store.getProjectSnapshot('proj-2')).toEqual({});

    // A late in-flight write from proj-1 must be ignored and must not switch activeProjectId back.
    expect(
      store.setTabResult({
        projectId: 'proj-1',
        orgKey: 'd360-prod',
        dataspace: 'default',
        tabId: 'tab-late',
        entry: makeEntry({ result: makeResult({ queryId: 'q-late' }) })
      })
    ).toBe(false);
    expect(store.getActiveProjectId()).toBe('proj-2');

    // Switching back to proj-1 starts empty.
    expect(store.getProjectSnapshot('proj-1')).toEqual({});
  });

  it('sanitizes transient submitting flags, validates inputs, and enforces LRU caps', () => {
    expect(sanitizeSqlTabExecutionState(null)).toBeNull();
    expect(sanitizeSqlTabExecutionState({ result: null, pageOffset: 0, running: true })).toBeNull();
    expect(
      sanitizeSqlTabExecutionState({ result: { queryId: 'q', status: 'BOGUS' }, pageOffset: 0, running: false })
    ).toBeNull();

    const submittingEntry = sanitizeSqlTabExecutionState(
      makeEntry({
        running: true,
        submitting: true,
        result: makeResult({ status: 'RUNNING', queryId: 'q-run' })
      })
    );
    expect(submittingEntry?.submitting).toBe(false);
    expect(submittingEntry?.running).toBe(false);

    const activeRunning = sanitizeSqlTabExecutionState(
      makeEntry({
        running: true,
        submitting: false,
        result: makeResult({
          status: 'RUNNING',
          queryId: 'q-run',
          progress: 0.65,
          chunkCount: 3,
          expirationTime: '2026-12-11T20:00:00Z'
        })
      })
    );
    expect(activeRunning?.running).toBe(true);
    expect(activeRunning?.result?.progress).toBe(0.65);
    expect(activeRunning?.result?.chunkCount).toBe(3);
    expect(activeRunning?.result?.expirationTime).toBe('2026-12-11T20:00:00Z');

    const store = new SqlResultsSessionStore();
    for (let i = 0; i < MAX_SQL_SESSION_TABS_PER_CONTEXT + 3; i++) {
      store.setTabResult({
        projectId: 'proj-1',
        orgKey: 'org-0',
        dataspace: 'default',
        tabId: `tab-${i}`,
        entry: makeEntry({ result: makeResult({ queryId: `q-${i}` }) })
      });
    }
    const ctxResults = store.getContextResults('proj-1', 'org-0', 'default');
    expect(Object.keys(ctxResults).length).toBe(MAX_SQL_SESSION_TABS_PER_CONTEXT);
    expect(ctxResults['tab-0']).toBeUndefined();
    expect(ctxResults[`tab-${MAX_SQL_SESSION_TABS_PER_CONTEXT + 2}`]).toBeDefined();

    for (let c = 0; c < MAX_SQL_SESSION_CONTEXTS + 2; c++) {
      store.setTabResult({
        projectId: 'proj-1',
        orgKey: `org-${c}`,
        dataspace: 'default',
        tabId: 'tab-a',
        entry: makeEntry({ orgKey: `org-${c}` })
      });
    }
    expect(Object.keys(store.getProjectSnapshot('proj-1')).length).toBe(MAX_SQL_SESSION_CONTEXTS);
  });

  it('integrates with plugin RPC handlers, clears on project switch / deleteTab, and drops on dispose', async () => {
    const host = createFakeHost({
      projects: [
        { id: 'proj-1', name: 'Project One', path: '/tmp/p1' },
        { id: 'proj-2', name: 'Project Two', path: '/tmp/p2' }
      ]
    });
    const { sqlResultsSession } = await createPlugin(host.zcc, { transport: makeStubTransport() });

    // Initial workbench load activates proj-1 with empty session results.
    const wb1 = await host.callRpc<ProjectWorkbenchState>('workbench.load', { projectId: 'proj-1' });
    expect(wb1.sqlSessionResults).toEqual({});

    // Save two SQL tabs in SQLite and record session results in server memory.
    const tab1 = await host.callRpc<{ id: string }>('workbench.saveTab', {
      projectId: 'proj-1',
      dataspace: 'default',
      title: 'Q1.sql',
      sql: 'SELECT 1'
    });
    const tab2 = await host.callRpc<{ id: string }>('workbench.saveTab', {
      projectId: 'proj-1',
      dataspace: 'default',
      title: 'Q2.sql',
      sql: 'SELECT 2'
    });

    await host.callRpc('sql.session.setTab', {
      projectId: 'proj-1',
      orgKey: 'd360-prod',
      dataspace: 'default',
      tabId: tab1.id,
      entry: makeEntry({ result: makeResult({ queryId: 'q-tab-1', rows: [['r1']] }) })
    });
    await host.callRpc('sql.session.setTab', {
      projectId: 'proj-1',
      orgKey: 'd360-prod',
      dataspace: 'default',
      tabId: tab2.id,
      entry: makeEntry({ result: makeResult({ queryId: 'q-tab-2', rows: [['r2']] }) })
    });

    // workbench.load & sql.session.get both return the stored in-memory results.
    const reloaded = await host.callRpc<ProjectWorkbenchState>('workbench.load', { projectId: 'proj-1' });
    expect(reloaded.sqlSessionResults?.['d360-prod::default']?.[tab1.id]?.result?.rows).toEqual([['r1']]);
    expect(reloaded.sqlSessionResults?.['d360-prod::default']?.[tab2.id]?.result?.rows).toEqual([['r2']]);

    const fetched = await host.callRpc<{ tabResults: Record<string, SqlTabExecutionState> }>('sql.session.get', {
      projectId: 'proj-1',
      orgKey: 'd360-prod',
      dataspace: 'default'
    });
    expect(Object.keys(fetched.tabResults).sort()).toEqual([tab1.id, tab2.id].sort());

    // Deleting a tab removes its result from server memory.
    await host.callRpc('workbench.deleteTab', { projectId: 'proj-1', tabId: tab2.id });
    const afterDelete = await host.callRpc<ProjectWorkbenchState>('workbench.load', { projectId: 'proj-1' });
    expect(afterDelete.sqlSessionResults?.['d360-prod::default']?.[tab2.id]).toBeUndefined();
    expect(afterDelete.sqlSessionResults?.['d360-prod::default']?.[tab1.id]?.result?.rows).toEqual([['r1']]);

    // Explicit clearTab clears the remaining tab.
    await host.callRpc('sql.session.clearTab', {
      projectId: 'proj-1',
      orgKey: 'd360-prod',
      dataspace: 'default',
      tabId: tab1.id
    });
    expect(
      (await host.callRpc<ProjectWorkbenchState>('workbench.load', { projectId: 'proj-1' })).sqlSessionResults
    ).toEqual({});

    // Re-populate proj-1, then switch to proj-2 via workbench.load -> proj-1 results must be cleared!
    await host.callRpc('sql.session.setTab', {
      projectId: 'proj-1',
      orgKey: 'd360-prod',
      dataspace: 'default',
      tabId: tab1.id,
      entry: makeEntry({ result: makeResult({ queryId: 'q-before-switch', rows: [['gone-after-switch']] }) })
    });
    const wb2 = await host.callRpc<ProjectWorkbenchState>('workbench.load', { projectId: 'proj-2' });
    expect(wb2.sqlSessionResults).toEqual({});
    const wb1Again = await host.callRpc<ProjectWorkbenchState>('workbench.load', { projectId: 'proj-1' });
    expect(wb1Again.sqlSessionResults).toEqual({});

    // Re-populate proj-1 and simulate app close via host.dispose() -> all results dropped.
    await host.callRpc('sql.session.setTab', {
      projectId: 'proj-1',
      orgKey: 'd360-prod',
      dataspace: 'default',
      tabId: tab1.id,
      entry: makeEntry()
    });
    expect(sqlResultsSession.getActiveProjectId()).toBe('proj-1');
    await host.dispose();
    expect(sqlResultsSession.getActiveProjectId()).toBeNull();
    expect(
      (await host.callRpc<ProjectWorkbenchState>('workbench.load', { projectId: 'proj-1' })).sqlSessionResults
    ).toEqual({});

    // Rejects invalid sql.session.setTab entry.
    await expect(
      host.callRpc('sql.session.setTab', {
        projectId: 'proj-1',
        orgKey: 'd360-prod',
        dataspace: 'default',
        tabId: tab1.id,
        entry: { result: null, pageOffset: 0, running: false }
      })
    ).rejects.toThrow(/Invalid entry/);
  });
});
