// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  ProjectWorkbenchState,
  SchemaCatalog,
  SfOrgSummary,
  SqlExecutionResult,
  SqlTabExecutionState,
  SqlTabRecord
} from '../shared/types.ts';
import {
  SqlResultsSessionStore,
  sanitizeSqlTabExecutionState,
  sqlResultContextKey
} from '../server/sql-results-session-store.ts';

const mockRpcCall = vi.fn();
let mockContext: { projectId: string | null; threadId: string | null } = {
  projectId: 'proj-1',
  threadId: null
};

vi.mock('@zana-ai/zcc-plugin-sdk/app', () => ({
  definePluginApp: (setup: unknown) => ({ __zccPluginApp: true, setup }),
  useRpc: () => ({ call: mockRpcCall }),
  useZccContext: () => mockContext
}));

vi.mock('../app/SqlEditor.tsx', () => ({
  SqlEditor: ({
    value,
    onChange,
    onRun
  }: {
    value: string;
    onChange: (v: string) => void;
    onRun: () => void;
  }) => (
    <textarea
      aria-label="SQL Editor"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      onKeyDown={(e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') onRun();
      }}
    />
  )
}));

import { D360ProjectTab } from '../app/D360ProjectTab.tsx';
import { resetGraphViewStateStore } from '../app/graphViewStateStore.ts';
import { resetProjectSessionStore } from '../app/projectSessionStore.ts';
import { resetSqlWorkbenchStateStore } from '../app/sqlWorkbenchStateStore.ts';

function createDeferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

const SAMPLE_ORGS: SfOrgSummary[] = [
  {
    alias: 'd360-prod',
    username: 'ops@prod.example.com',
    instanceUrl: 'https://acme.my.salesforce.com',
    isDefaultUsername: true,
    isScratch: false,
    isSandbox: false,
    isDevHub: false,
    environment: 'prod',
    isProd: true,
    apiVersion: 'v65.0',
    defaultDataspace: 'default',
    transportMode: 'native-fetch'
  }
];

const SAMPLE_CATALOG: SchemaCatalog = {
  orgKey: 'd360-prod',
  dataspace: 'default',
  cachedAt: 1000,
  includesUnmappedDmos: false,
  objects: [
    {
      name: 'ssot__Individual__dlm',
      displayName: 'Individual',
      kind: 'dmo',
      mapped: true,
      fields: [{ name: 'ssot__Id__c', type: 'TEXT', isPrimaryKey: true }]
    }
  ]
};

function makeWorkbench(projectId: string, tabs: SqlTabRecord[]): ProjectWorkbenchState {
  return {
    projectId,
    projectName: projectId === 'proj-2' ? 'Project Two' : 'Project One',
    projectPath: `/repos/${projectId}`,
    binding: {
      projectId,
      orgKey: 'd360-prod',
      dataspace: 'default',
      dataspaceSelected: true
    },
    tabs,
    savedQueries: [],
    history: [],
    graphPresets: []
  };
}

function makeSqlResult(overrides: Partial<SqlExecutionResult> = {}): SqlExecutionResult {
  return {
    queryId: 'q-1',
    status: 'FINISHED',
    columns: [{ name: 'val', type: 'TEXT' }],
    rows: [['row-1']],
    returnedRowCount: 1,
    totalRowCount: 1,
    offset: 0,
    hasMore: false,
    latencyMs: 14,
    dataspace: 'default',
    transportMode: 'native-fetch',
    warnings: [],
    ...overrides
  };
}

describe('Query Studio server-memory session persistence', () => {
  let serverSession: SqlResultsSessionStore;
  let workbenches: Record<string, ProjectWorkbenchState>;

  function setupSessionBackedRpc(
    overrides?: (method: string, args?: Record<string, unknown>) => unknown | undefined
  ) {
    mockRpcCall.mockImplementation(async (method: string, args?: Record<string, unknown>) => {
      const custom = overrides ? await overrides(method, args) : undefined;
      if (custom !== undefined) return custom;

      switch (method) {
        case 'workbench.load': {
          const projectId = String(args?.projectId ?? 'proj-1');
          const wb = workbenches[projectId] ?? workbenches['proj-1'];
          return {
            ...wb,
            sqlSessionResults: serverSession.getProjectSnapshot(projectId)
          } satisfies ProjectWorkbenchState;
        }
        case 'sql.session.get': {
          const projectId = String(args?.projectId ?? 'proj-1');
          const orgKey = typeof args?.orgKey === 'string' ? args.orgKey : null;
          const dataspace = typeof args?.dataspace === 'string' ? args.dataspace : undefined;
          const resultsByContext = serverSession.getProjectSnapshot(projectId);
          return {
            projectId,
            resultsByContext,
            tabResults: dataspace ? (resultsByContext[sqlResultContextKey(orgKey, dataspace)] ?? {}) : {}
          };
        }
        case 'sql.session.setTab': {
          const entry = sanitizeSqlTabExecutionState(args?.entry);
          if (!entry) throw new Error('Invalid entry');
          const saved = serverSession.setTabResult({
            projectId: String(args?.projectId ?? ''),
            orgKey: typeof args?.orgKey === 'string' ? args.orgKey : null,
            dataspace: typeof args?.dataspace === 'string' ? args.dataspace : 'default',
            tabId: String(args?.tabId ?? ''),
            entry
          });
          return { saved };
        }
        case 'sql.session.clearTab': {
          const cleared = serverSession.clearTabResult({
            projectId: String(args?.projectId ?? ''),
            orgKey: typeof args?.orgKey === 'string' ? args.orgKey : null,
            dataspace: typeof args?.dataspace === 'string' ? args.dataspace : 'default',
            tabId: String(args?.tabId ?? '')
          });
          return { cleared };
        }
        case 'workbench.deleteTab': {
          const projectId = String(args?.projectId ?? 'proj-1');
          const tabId = String(args?.tabId ?? '');
          const wb = workbenches[projectId];
          if (wb) {
            workbenches[projectId] = { ...wb, tabs: wb.tabs.filter((t) => t.id !== tabId) };
          }
          serverSession.deleteTabAcrossProject(projectId, tabId);
          return { deleted: true };
        }
        case 'orgs.list':
          return SAMPLE_ORGS;
        case 'dataspaces.list':
          return [{ name: 'default', label: 'Default', status: 'ACTIVE' }];
        case 'catalog.getCached':
        case 'catalog.get':
          return SAMPLE_CATALOG;
        case 'catalog.loadSection':
          return {
            section: args?.section ?? 'metadata',
            orgKey: 'd360-prod',
            dataspace: 'default',
            objects: SAMPLE_CATALOG.objects
          };
        case 'catalog.saveCache':
          return SAMPLE_CATALOG;
        case 'graphs.list':
          return [];
        case 'sql.cancel':
          return { cancelled: true };
        default:
          return null;
      }
    });
  }

  beforeEach(() => {
    mockContext = { projectId: 'proj-1', threadId: null };
    serverSession = new SqlResultsSessionStore();
    workbenches = {
      'proj-1': makeWorkbench('proj-1', [
        { id: 'tab-1', projectId: 'proj-1', dataspace: 'default', title: 'Query 1.sql', sql: 'SELECT 1', position: 0, updatedAt: 1000 },
        { id: 'tab-2', projectId: 'proj-1', dataspace: 'default', title: 'Query 2.sql', sql: 'SELECT 2', position: 1, updatedAt: 1001 }
      ]),
      'proj-2': makeWorkbench('proj-2', [
        { id: 'p2-tab-1', projectId: 'proj-2', dataspace: 'default', title: 'P2 Query.sql', sql: 'SELECT 200', position: 0, updatedAt: 2000 }
      ])
    };
    resetGraphViewStateStore();
    resetProjectSessionStore();
    resetSqlWorkbenchStateStore();
    setupSessionBackedRpc();
  });

  afterEach(() => {
    cleanup();
    resetGraphViewStateStore();
    resetProjectSessionStore();
    resetSqlWorkbenchStateStore();
  });

  it('keeps Query Studio results (and page offset) across full UI reload / detached window mount', async () => {
    setupSessionBackedRpc((method, args) => {
      if (method === 'sql.submit') {
        const sql = String(args?.sql ?? '');
        if (sql.includes('SELECT 1')) {
          return makeSqlResult({
            queryId: 'q-p1',
            rows: [['tab1-page1-row']],
            returnedRowCount: 1,
            totalRowCount: 400,
            offset: 0,
            hasMore: true
          });
        }
        return makeSqlResult({
          queryId: 'q-p2',
          rows: [['tab2-result-row']]
        });
      }
      if (method === 'sql.rows' && args?.queryId === 'q-p1') {
        return makeSqlResult({
          queryId: 'q-p1',
          rows: [['tab1-page2-row']],
          returnedRowCount: 1,
          totalRowCount: 400,
          offset: 200,
          hasMore: false
        });
      }
      return undefined;
    });

    const first = render(<D360ProjectTab />);
    expect(await screen.findByText(/▸ ssot__Individual__dlm/)).toBeTruthy();

    // Run Tab 1 and advance to page 2.
    fireEvent.click(screen.getByRole('button', { name: /Run Query/i }));
    expect(await screen.findByText('tab1-page1-row')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Next ▶/i }));
    expect(await screen.findByText('tab1-page2-row')).toBeTruthy();

    // Switch to Tab 2 and run a second query.
    fireEvent.click(screen.getByText('Query 2.sql'));
    fireEvent.click(screen.getByRole('button', { name: /Run Query/i }));
    expect(await screen.findByText('tab2-result-row')).toBeTruthy();

    // Wait for async server sync calls to settle.
    await waitFor(() => {
      const snap = serverSession.getProjectSnapshot('proj-1');
      expect(snap['d360-prod::default']?.['tab-1']?.pageOffset).toBe(200);
      expect(snap['d360-prod::default']?.['tab-2']?.result?.rows).toEqual([['tab2-result-row']]);
    });

    // Simulate a full UI reload or opening a detached window: wipe ALL frontend JS stores!
    first.unmount();
    resetProjectSessionStore();
    resetSqlWorkbenchStateStore();
    resetGraphViewStateStore();

    render(<D360ProjectTab />);
    // Tab 1 restores page 2 from server memory automatically.
    expect(await screen.findByText('tab1-page2-row')).toBeTruthy();
    expect(screen.getByText(/201–201/)).toBeTruthy();

    // Tab 2 also restores its result from server memory.
    fireEvent.click(screen.getByText('Query 2.sql'));
    expect(screen.getByText('tab2-result-row')).toBeTruthy();
  });

  it('reconciles updated results and clears from server memory when re-docking into a cached main window', async () => {
    setupSessionBackedRpc((method) => {
      if (method === 'sql.submit') {
        return makeSqlResult({ queryId: 'q-orig', rows: [['original-docked-row']] });
      }
      return undefined;
    });

    const mainWindow = render(<D360ProjectTab />);
    expect(await screen.findByText(/▸ ssot__Individual__dlm/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Run Query/i }));
    expect(await screen.findByText('original-docked-row')).toBeTruthy();

    // Unmount main window (keeping its frontend cache intact as happens when detaching).
    mainWindow.unmount();

    // While detached, another window runs a newer query on Tab 1 in server memory.
    serverSession.setTabResult({
      projectId: 'proj-1',
      orgKey: 'd360-prod',
      dataspace: 'default',
      tabId: 'tab-1',
      entry: {
        result: makeSqlResult({ queryId: 'q-detached', rows: [['fresh-from-detached-window']] }),
        pageOffset: 0,
        running: false,
        orgKey: 'd360-prod',
        dataspace: 'default'
      } satisfies SqlTabExecutionState
    });

    // Dock back in main window: cached UI mounts immediately and reconciles live with server memory.
    render(<D360ProjectTab />);
    expect(await screen.findByText('fresh-from-detached-window')).toBeTruthy();
    expect(screen.queryByText('original-docked-row')).toBeNull();
  });

  it('clears Query Studio results on project switch so returning to the previous project starts clean', async () => {
    setupSessionBackedRpc((method) => {
      if (method === 'sql.submit') {
        return makeSqlResult({ queryId: 'q-proj1', rows: [['proj-1-secret-row']] });
      }
      return undefined;
    });

    const { rerender } = render(<D360ProjectTab />);
    expect(await screen.findByText(/▸ ssot__Individual__dlm/)).toBeTruthy();

    // Run a query in proj-1.
    fireEvent.click(screen.getByRole('button', { name: /Run Query/i }));
    expect(await screen.findByText('proj-1-secret-row')).toBeTruthy();

    // Switch to proj-2.
    mockContext = { projectId: 'proj-2', threadId: null };
    rerender(<D360ProjectTab />);
    expect(await screen.findByText('P2 Query.sql')).toBeTruthy();
    expect(screen.queryByText('proj-1-secret-row')).toBeNull();

    // Switch back to proj-1: previous results must have been cleared on project switch.
    mockContext = { projectId: 'proj-1', threadId: null };
    rerender(<D360ProjectTab />);
    expect(await screen.findByText('Query 1.sql')).toBeTruthy();
    expect(screen.queryByText('proj-1-secret-row')).toBeNull();
    expect(screen.getByText('No rows to display yet.')).toBeTruthy();
  });

  it('resumes polling an in-progress RUNNING query restored from server memory after UI reload', async () => {
    let statusPolls = 0;
    setupSessionBackedRpc((method, args) => {
      if (method === 'sql.submit') {
        return makeSqlResult({
          queryId: 'q-async-reload',
          status: 'RUNNING',
          columns: [],
          rows: [],
          returnedRowCount: 0,
          totalRowCount: null
        });
      }
      if (method === 'sql.status' && args?.queryId === 'q-async-reload') {
        statusPolls += 1;
        return makeSqlResult({
          queryId: 'q-async-reload',
          status: 'FINISHED',
          rows: [['resumed-after-reload-row']]
        });
      }
      return undefined;
    });

    const first = render(<D360ProjectTab />);
    expect(await screen.findByText(/▸ ssot__Individual__dlm/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Run Query/i }));
    await waitFor(() => expect(screen.getByLabelText('Query running in Query 1.sql')).toBeTruthy());

    // Reload immediately before the first poll fires!
    first.unmount();
    resetProjectSessionStore();
    resetSqlWorkbenchStateStore();

    render(<D360ProjectTab />);
    expect(await screen.findByText('resumed-after-reload-row', {}, { timeout: 2000 })).toBeTruthy();
    expect(statusPolls).toBeGreaterThanOrEqual(1);
  });

  it('drops results on app close and does not resurrect explicitly cleared results after reload', async () => {
    setupSessionBackedRpc((method) => {
      if (method === 'sql.submit') {
        return makeSqlResult({ queryId: 'q-clear', rows: [['ephemeral-row']] });
      }
      return undefined;
    });

    // Part A: Explicit Clear removes result from server memory so reload stays cleared.
    const first = render(<D360ProjectTab />);
    expect(await screen.findByText(/▸ ssot__Individual__dlm/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Run Query/i }));
    expect(await screen.findByText('ephemeral-row')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(screen.queryByText('ephemeral-row')).toBeNull();
    await waitFor(() => expect(serverSession.getProjectSnapshot('proj-1')).toEqual({}));

    first.unmount();
    resetProjectSessionStore();
    resetSqlWorkbenchStateStore();

    const second = render(<D360ProjectTab />);
    expect(await screen.findByText(/▸ ssot__Individual__dlm/)).toBeTruthy();
    expect(screen.queryByText('ephemeral-row')).toBeNull();

    // Part B: Re-run, then simulate app close (clearAll + empty frontend stores) -> fresh start.
    fireEvent.click(screen.getByRole('button', { name: /Run Query/i }));
    expect(await screen.findByText('ephemeral-row')).toBeTruthy();
    await waitFor(() =>
      expect(serverSession.getProjectSnapshot('proj-1')['d360-prod::default']?.['tab-1']).toBeDefined()
    );

    second.unmount();
    resetProjectSessionStore();
    resetSqlWorkbenchStateStore();
    serverSession.clearAll();

    render(<D360ProjectTab />);
    expect(await screen.findByText(/▸ ssot__Individual__dlm/)).toBeTruthy();
    expect(screen.queryByText('ephemeral-row')).toBeNull();
  });

  it('cancels and discards an in-flight sql.submit if the user switches projects before submit resolves', async () => {
    const submitDeferred = createDeferred<SqlExecutionResult>();
    const cancelledIds: string[] = [];

    setupSessionBackedRpc((method, args) => {
      if (method === 'sql.submit') return submitDeferred.promise;
      if (method === 'sql.cancel') {
        cancelledIds.push(String(args?.queryId));
        return { cancelled: true };
      }
      return undefined;
    });

    const { rerender } = render(<D360ProjectTab />);
    expect(await screen.findByText(/▸ ssot__Individual__dlm/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Run Query/i }));

    // Switch to proj-2 while proj-1's sql.submit is still in flight.
    mockContext = { projectId: 'proj-2', threadId: null };
    rerender(<D360ProjectTab />);
    expect(await screen.findByText('P2 Query.sql')).toBeTruthy();

    // Late sql.submit resolves for proj-1: must cancel the remote query and store nothing.
    await act(async () => {
      submitDeferred.resolve(
        makeSqlResult({
          queryId: 'q-orphaned-project-switch',
          status: 'RUNNING',
          columns: [],
          rows: [],
          returnedRowCount: 0,
          totalRowCount: null
        })
      );
      await Promise.resolve();
    });

    await waitFor(() => expect(cancelledIds).toContain('q-orphaned-project-switch'));
    expect(serverSession.getProjectSnapshot('proj-2')).toEqual({});
    expect(serverSession.getProjectSnapshot('proj-1')).toEqual({});
  });
});
