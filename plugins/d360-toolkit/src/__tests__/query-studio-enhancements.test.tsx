// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildPreviewSql } from '../shared/d360-utils.ts';
import type {
  DataGraphSummary,
  ProjectWorkbenchState,
  SchemaCatalog,
  SfOrgSummary,
  SqlExecutionResult,
  SqlTabRecord
} from '../shared/types.ts';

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
import { SqlWorkbenchView } from '../app/SqlWorkbenchView.tsx';
import { resetGraphViewStateStore } from '../app/graphViewStateStore.ts';
import { loadProjectSession, resetProjectSessionStore } from '../app/projectSessionStore.ts';
import {
  loadSqlWorkbenchState,
  resetSqlWorkbenchStateStore,
  saveSqlWorkbenchState,
  sqlWorkbenchStateKey
} from '../app/sqlWorkbenchStateStore.ts';
import { applyTabOrder, D360_OBJECT_DRAG_MIME, D360_TAB_DRAG_MIME } from '../app/ui-utils.ts';

function createDeferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function createMockDataTransfer(initial: Record<string, string> = {}) {
  const data = new Map<string, string>(Object.entries(initial));
  return {
    effectAllowed: 'all',
    dropEffect: 'none',
    get types() {
      return Array.from(data.keys());
    },
    setData(type: string, value: string) {
      data.set(type, value);
    },
    getData(type: string) {
      return data.get(type) ?? '';
    }
  };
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
    },
    {
      name: 'Web_Events__dll',
      displayName: 'Web Events',
      kind: 'dlo',
      mapped: true,
      fields: [{ name: 'event_id__c', type: 'TEXT', isPrimaryKey: true }]
    }
  ]
};

const SAMPLE_GRAPHS: DataGraphSummary[] = [
  {
    apiName: 'Unified_Profile_RT',
    entityName: 'Unified_Profile_RT',
    label: 'Unified Profile RT',
    type: 'real-time',
    primaryObjectName: 'ssot__Individual__dlm',
    dataspace: 'default',
    status: 'READY',
    lookupCandidates: ['ssot__Id__c'],
    rootNode: null
  }
];

function makeInitialWorkbench(tabs?: SqlTabRecord[]): ProjectWorkbenchState {
  return {
    projectId: 'proj-1',
    projectName: 'Retail D360',
    projectPath: '/repos/retail',
    binding: {
      projectId: 'proj-1',
      orgKey: 'd360-prod',
      dataspace: 'default',
      dataspaceSelected: true
    },
    tabs: tabs ?? [
      { id: 'tab-1', projectId: 'proj-1', dataspace: 'default', title: 'Query 1.sql', sql: 'SELECT 1', position: 0, updatedAt: 1000 },
      { id: 'tab-2', projectId: 'proj-1', dataspace: 'default', title: 'Query 2.sql', sql: 'SELECT 2', position: 1, updatedAt: 1001 },
      { id: 'tab-3', projectId: 'proj-1', dataspace: 'default', title: 'Query 3.sql', sql: 'SELECT 3', position: 2, updatedAt: 1002 }
    ],
    savedQueries: [],
    history: [],
    graphPresets: []
  };
}

describe('Query Studio enhancements', () => {
  let workbenchState: ProjectWorkbenchState;
  let rpcCounts: Record<string, number>;

  function setupDefaultRpc(overrides?: (method: string, args?: Record<string, unknown>) => unknown | undefined) {
    rpcCounts = {};
    mockRpcCall.mockImplementation(async (method: string, args?: Record<string, unknown>) => {
      rpcCounts[method] = (rpcCounts[method] ?? 0) + 1;
      const custom = overrides ? await overrides(method, args) : undefined;
      if (custom !== undefined) return custom;

      switch (method) {
        case 'workbench.load':
          return workbenchState;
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
          return SAMPLE_GRAPHS;
        case 'workbench.saveTab': {
          const id = (args?.id as string | undefined) ?? `tab-${workbenchState.tabs.length + 1}`;
          const existingIdx = workbenchState.tabs.findIndex((t) => t.id === id);
          const updated: SqlTabRecord = {
            id,
            projectId: 'proj-1',
            dataspace: (args?.dataspace as string) ?? 'default',
            title: (args?.title as string) ?? 'Untitled.sql',
            sql: (args?.sql as string) ?? '',
            position: existingIdx >= 0 ? workbenchState.tabs[existingIdx].position : workbenchState.tabs.length,
            updatedAt: Date.now()
          };
          if (existingIdx >= 0) {
            workbenchState = {
              ...workbenchState,
              tabs: workbenchState.tabs.map((t, i) => (i === existingIdx ? updated : t))
            };
          } else {
            workbenchState = {
              ...workbenchState,
              tabs: [...workbenchState.tabs, updated]
            };
          }
          return updated;
        }
        case 'workbench.reorderTabs': {
          const tabIds = (args?.tabIds as string[]) ?? [];
          const byId = new Map(workbenchState.tabs.map((t) => [t.id, t]));
          const ordered: SqlTabRecord[] = [];
          tabIds.forEach((id, position) => {
            const t = byId.get(id);
            if (t) ordered.push({ ...t, position });
          });
          workbenchState = { ...workbenchState, tabs: ordered };
          return ordered;
        }
        case 'workbench.deleteTab': {
          const tabId = args?.tabId as string;
          workbenchState = {
            ...workbenchState,
            tabs: workbenchState.tabs.filter((t) => t.id !== tabId)
          };
          return { deleted: true };
        }
        case 'sql.cancel':
          return { cancelled: true };
        default:
          return null;
      }
    });
  }

  beforeEach(() => {
    mockContext = { projectId: 'proj-1', threadId: null };
    workbenchState = makeInitialWorkbench();
    resetGraphViewStateStore();
    resetProjectSessionStore();
    resetSqlWorkbenchStateStore();
    setupDefaultRpc();
  });

  afterEach(() => {
    vi.useRealTimers();
    cleanup();
    resetGraphViewStateStore();
    resetProjectSessionStore();
    resetSqlWorkbenchStateStore();
  });

  it('keeps SQL results per tab and clears only the active tab results plus error banner', async () => {
    setupDefaultRpc((method, args) => {
      if (method === 'sql.submit') {
        const sql = String(args?.sql ?? '');
        if (sql.includes('SELECT 1')) {
          return {
            queryId: 'q-tab-1',
            status: 'FINISHED',
            columns: [{ name: 'val', type: 'TEXT' }],
            rows: [['row-from-tab-1']],
            returnedRowCount: 1,
            totalRowCount: 1,
            offset: 0,
            hasMore: false,
            latencyMs: 12,
            dataspace: 'default',
            transportMode: 'native-fetch',
            warnings: []
          } satisfies SqlExecutionResult;
        }
        return {
          queryId: 'q-tab-2',
          status: 'FINISHED',
          columns: [{ name: 'val', type: 'TEXT' }],
          rows: [['row-from-tab-2']],
          returnedRowCount: 1,
          totalRowCount: 1,
          offset: 0,
          hasMore: false,
          latencyMs: 19,
          dataspace: 'default',
          transportMode: 'native-fetch',
          warnings: []
        } satisfies SqlExecutionResult;
      }
      return undefined;
    });

    render(<D360ProjectTab />);
    expect(await screen.findByText(/▸ Individual/)).toBeTruthy();

    const clearBtn = screen.getByRole('button', { name: 'Clear' }) as HTMLButtonElement;
    expect(clearBtn.disabled).toBe(true);

    // Run query in Tab 1.
    fireEvent.click(screen.getByRole('button', { name: /Run Query/i }));
    expect(await screen.findByText('row-from-tab-1')).toBeTruthy();
    expect(clearBtn.disabled).toBe(false);

    // Switch to Tab 2: results panel should be empty for Tab 2.
    fireEvent.click(screen.getByText('Query 2.sql'));
    expect(screen.queryByText('row-from-tab-1')).toBeNull();
    expect((screen.getByRole('button', { name: 'Clear' }) as HTMLButtonElement).disabled).toBe(true);

    // Run query in Tab 2.
    fireEvent.click(screen.getByRole('button', { name: /Run Query/i }));
    expect(await screen.findByText('row-from-tab-2')).toBeTruthy();

    // Switch back to Tab 1 and click Clear: Tab 1 results clear while SQL stays intact and Tab 2 results survive.
    fireEvent.click(screen.getByText('Query 1.sql'));
    expect(await screen.findByText('row-from-tab-1')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(screen.queryByText('row-from-tab-1')).toBeNull();
    expect(screen.queryByText('FINISHED')).toBeNull();
    expect((screen.getByLabelText('SQL Editor') as HTMLTextAreaElement).value).toBe('SELECT 1');

    // Tab 2 still has its results.
    fireEvent.click(screen.getByText('Query 2.sql'));
    expect(screen.getByText('row-from-tab-2')).toBeTruthy();
  });

  it('tracks running queries per tab across tab switches and disables Clear while running', async () => {
    let statusCalls = 0;
    setupDefaultRpc((method, args) => {
      if (method === 'sql.submit') {
        const sql = String(args?.sql ?? '');
        if (sql.includes('SELECT 1')) {
          return {
            queryId: 'q-slow-1',
            status: 'RUNNING',
            columns: [],
            rows: [],
            returnedRowCount: 0,
            totalRowCount: null,
            offset: 0,
            hasMore: false,
            latencyMs: 5,
            dataspace: 'default',
            transportMode: 'native-fetch',
            warnings: []
          } satisfies SqlExecutionResult;
        }
        return {
          queryId: 'q-fast-2',
          status: 'FINISHED',
          columns: [{ name: 'c', type: 'TEXT' }],
          rows: [['fast-tab-2-result']],
          returnedRowCount: 1,
          totalRowCount: 1,
          offset: 0,
          hasMore: false,
          latencyMs: 8,
          dataspace: 'default',
          transportMode: 'native-fetch',
          warnings: []
        } satisfies SqlExecutionResult;
      }
      if (method === 'sql.status' && args?.queryId === 'q-slow-1') {
        statusCalls += 1;
        return {
          queryId: 'q-slow-1',
          status: 'FINISHED',
          columns: [{ name: 'c', type: 'TEXT' }],
          rows: [['slow-tab-1-done']],
          returnedRowCount: 1,
          totalRowCount: 1,
          offset: 0,
          hasMore: false,
          latencyMs: 500,
          dataspace: 'default',
          transportMode: 'native-fetch',
          warnings: []
        } satisfies SqlExecutionResult;
      }
      return undefined;
    });

    render(<D360ProjectTab />);
    expect(await screen.findByText(/▸ Individual/)).toBeTruthy();

    // Start slow query on Tab 1.
    fireEvent.click(screen.getByRole('button', { name: /Run Query/i }));
    await waitFor(() => expect(screen.getByLabelText('Query running in Query 1.sql')).toBeTruthy());
    expect((screen.getByRole('button', { name: 'Clear' }) as HTMLButtonElement).disabled).toBe(true);

    // Switch to Tab 2 while Tab 1 is still polling and run Tab 2 independently.
    fireEvent.click(screen.getByText('Query 2.sql'));
    expect(screen.getByLabelText('Query running in Query 1.sql')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Run Query/i }));
    expect(await screen.findByText('fast-tab-2-result')).toBeTruthy();

    // Wait for Tab 1's background poll to finish while we're on Tab 2.
    await waitFor(() => expect(statusCalls).toBeGreaterThanOrEqual(1), { timeout: 2000 });
    await waitFor(() => expect(screen.queryByLabelText('Query running in Query 1.sql')).toBeNull());

    // Switch back to Tab 1 to see its finished result.
    fireEvent.click(screen.getByText('Query 1.sql'));
    expect(screen.getByText('slow-tab-1-done')).toBeTruthy();
  });

  it('reorders query tabs via drag-and-drop and Alt+Arrow keys while disabling drag during rename', async () => {
    render(<D360ProjectTab />);
    expect(await screen.findByText('Query 1.sql')).toBeTruthy();

    const getTabTitles = () =>
      screen.getAllByRole('tab').map((el) => el.querySelector('.d360-doc-tab-title')?.textContent);

    expect(getTabTitles()).toEqual(['Query 1.sql', 'Query 2.sql', 'Query 3.sql']);

    // Drag Query 3.sql before Query 1.sql.
    const tab3 = screen.getByRole('tab', { name: /Query 3\.sql/i });
    const tab1 = screen.getByRole('tab', { name: /Query 1\.sql/i });
    const dt = createMockDataTransfer();

    fireEvent.dragStart(tab3, { dataTransfer: dt });
    expect(dt.getData(D360_TAB_DRAG_MIME)).toBe('tab-3');
    fireEvent.dragOver(tab1, { dataTransfer: dt, clientX: 0 });
    fireEvent.drop(tab1, { dataTransfer: dt, clientX: 0 });

    await waitFor(() => expect(getTabTitles()).toEqual(['Query 3.sql', 'Query 1.sql', 'Query 2.sql']));
    expect(mockRpcCall).toHaveBeenCalledWith('workbench.reorderTabs', {
      projectId: 'proj-1',
      dataspace: 'default',
      tabIds: ['tab-3', 'tab-1', 'tab-2']
    });

    // Keyboard reorder: Alt+ArrowRight moves Query 3.sql right by 1 slot.
    const movedTab3 = screen.getByRole('tab', { name: /Query 3\.sql/i });
    fireEvent.keyDown(movedTab3, { key: 'ArrowRight', altKey: true });

    await waitFor(() => expect(getTabTitles()).toEqual(['Query 1.sql', 'Query 3.sql', 'Query 2.sql']));
    expect(mockRpcCall).toHaveBeenCalledWith('workbench.reorderTabs', {
      projectId: 'proj-1',
      dataspace: 'default',
      tabIds: ['tab-1', 'tab-3', 'tab-2']
    });

    // While renaming a tab, dragging is disabled so text selection works normally.
    fireEvent.click(screen.getByRole('button', { name: 'Rename Query 1.sql' }));
    const renameTabEl = screen.getByLabelText('Rename query tab').closest('[role="tab"]') as HTMLElement;
    expect(renameTabEl.getAttribute('draggable')).toBe('false');
  });

  it('restores Query Studio data and plugin bootstrap state instantly on plugin revisit without reloading metadata', async () => {
    setupDefaultRpc((method) => {
      if (method === 'sql.submit') {
        return {
          queryId: 'q-persist-1',
          status: 'FINISHED',
          columns: [{ name: 'id', type: 'TEXT' }],
          rows: [['cached-result-row']],
          returnedRowCount: 1,
          totalRowCount: 1,
          offset: 0,
          hasMore: false,
          latencyMs: 15,
          dataspace: 'default',
          transportMode: 'native-fetch',
          warnings: []
        } satisfies SqlExecutionResult;
      }
      return undefined;
    });

    const firstMount = render(<D360ProjectTab />);
    expect(await screen.findByText(/▸ Individual/)).toBeTruthy();

    // Switch to Tab 2, type a draft, run it, filter Schema Explorer, open Saved drawer.
    fireEvent.click(screen.getByText('Query 2.sql'));
    fireEvent.change(screen.getByLabelText('SQL Editor'), { target: { value: 'SELECT 222' } });
    fireEvent.click(screen.getByRole('button', { name: /Run Query/i }));
    expect(await screen.findByText('cached-result-row')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Filter schema objects'), { target: { value: 'Web_Events' } });
    fireEvent.click(screen.getByRole('button', { name: /Saved \(/i }));
    expect(screen.getByTestId('d360-sql-drawer')).toBeTruthy();

    // Unmount D360ProjectTab (simulating switching to another Zana tab/plugin).
    firstMount.unmount();

    const callsBeforeRevisit = { ...rpcCounts };

    // Remount D360ProjectTab: everything must appear synchronously with ZERO loading gates.
    const secondMount = render(<D360ProjectTab />);
    expect(screen.queryByTestId('d360-workbench-loading')).toBeNull();
    expect(screen.queryByTestId('d360-dataspace-loading')).toBeNull();
    expect(screen.getByText('cached-result-row')).toBeTruthy();
    expect((screen.getByLabelText('SQL Editor') as HTMLTextAreaElement).value).toBe('SELECT 222');
    expect((screen.getByLabelText('Filter schema objects') as HTMLInputElement).value).toBe('Web_Events');
    expect(screen.getByTestId('d360-sql-drawer')).toBeTruthy();

    // Silent workbench sync plus background orgs & Data Space revalidation run, while catalog/graphs stay cached.
    await waitFor(() => expect(rpcCounts['workbench.load']).toBe((callsBeforeRevisit['workbench.load'] ?? 0) + 1));
    await waitFor(() => expect(rpcCounts['orgs.list']).toBe((callsBeforeRevisit['orgs.list'] ?? 0) + 1));
    await waitFor(() => expect(rpcCounts['dataspaces.list']).toBe((callsBeforeRevisit['dataspaces.list'] ?? 0) + 1));
    expect(rpcCounts['catalog.getCached']).toBe(callsBeforeRevisit['catalog.getCached']);
    expect(rpcCounts['graphs.list']).toBe(callsBeforeRevisit['graphs.list']);

    // Manual Refresh still forces a fresh catalog load.
    fireEvent.click(screen.getByRole('button', { name: '↻ Refresh' }));
    await waitFor(() =>
      expect(
        (rpcCounts['catalog.loadSection'] ?? 0) + (rpcCounts['catalog.get'] ?? 0)
      ).toBeGreaterThan((callsBeforeRevisit['catalog.loadSection'] ?? 0) + (callsBeforeRevisit['catalog.get'] ?? 0))
    );

    // Switching to Data Graphs and revisiting restores the Data Graphs view without refetching graphs.list.
    fireEvent.click(screen.getByRole('button', { name: 'Data Graphs' }));
    expect(await screen.findByText('Data Graphs (1)')).toBeTruthy();
    expect(screen.getAllByText(/Unified_Profile_RT/i).length).toBeGreaterThan(0);
    secondMount.unmount();

    const graphsCallsBefore = rpcCounts['graphs.list'];
    render(<D360ProjectTab />);
    expect(screen.getByText('Data Graphs (1)')).toBeTruthy();
    expect(screen.getAllByText(/Unified_Profile_RT/i).length).toBeGreaterThan(0);
    await act(async () => {
      await Promise.resolve();
    });
    expect(rpcCounts['graphs.list']).toBe(graphsCallsBefore);
  });

  it('generates Preview 50 SQL without auto-running when dragging an object from Schema Explorer into the SQL editor', async () => {
    render(<D360ProjectTab />);
    expect(await screen.findByText(/▸ Individual/)).toBeTruthy();

    const objectRow = screen.getByText(/▸ Individual/).closest('.d360-schema-row') as HTMLElement;
    const editorPane = screen.getByTestId('d360-editor-pane');
    expect(objectRow.getAttribute('draggable')).toBe('true');

    const dt = createMockDataTransfer();
    fireEvent.dragStart(objectRow, { dataTransfer: dt });
    expect(dt.getData(D360_OBJECT_DRAG_MIME)).toBe('ssot__Individual__dlm');

    fireEvent.dragEnter(editorPane, { dataTransfer: dt });
    fireEvent.dragOver(editorPane, { dataTransfer: dt });
    expect(screen.getByTestId('d360-editor-drop-overlay').textContent).toContain(
      'Drop to preview ssot__Individual__dlm (LIMIT 50)'
    );

    fireEvent.drop(editorPane, { dataTransfer: dt });
    expect(screen.queryByTestId('d360-editor-drop-overlay')).toBeNull();
    expect((screen.getByLabelText('SQL Editor') as HTMLTextAreaElement).value).toBe(
      buildPreviewSql('ssot__Individual__dlm')
    );
    expect(rpcCounts['sql.submit'] ?? 0).toBe(0);

    // Dragging a tab over the editor pane must NOT activate the object preview overlay.
    const tabDt = createMockDataTransfer({ [D360_TAB_DRAG_MIME]: 'tab-1' });
    fireEvent.dragEnter(editorPane, { dataTransfer: tabDt });
    fireEvent.dragOver(editorPane, { dataTransfer: tabDt });
    expect(screen.queryByTestId('d360-editor-drop-overlay')).toBeNull();
  });

  it('keeps SQL table column headers visible when an async query finishes with 0 rows and omits metadata on status poll', async () => {
    setupDefaultRpc((method, args) => {
      if (method === 'sql.submit') {
        return {
          queryId: 'q-empty-1',
          status: 'RUNNING',
          columns: [
            { name: 'ssot__Id__c', type: 'VARCHAR' },
            { name: 'ssot__FirstName__c', type: 'VARCHAR' }
          ],
          rows: [],
          returnedRowCount: 0,
          totalRowCount: null,
          offset: 0,
          hasMore: false,
          latencyMs: 14,
          dataspace: 'default',
          transportMode: 'native-fetch',
          warnings: []
        } satisfies SqlExecutionResult;
      }
      if (method === 'sql.status' && args?.queryId === 'q-empty-1') {
        return {
          queryId: 'q-empty-1',
          status: 'FINISHED',
          columns: [],
          rows: [],
          returnedRowCount: 0,
          totalRowCount: 0,
          offset: 0,
          hasMore: false,
          latencyMs: 22,
          dataspace: 'default',
          transportMode: 'native-fetch',
          warnings: []
        } satisfies SqlExecutionResult;
      }
      return undefined;
    });

    render(<D360ProjectTab />);
    expect(await screen.findByText(/▸ Individual/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Run Query/i }));
    // Headers appear immediately during RUNNING and must stay visible after FINISHED (0 rows).
    expect(await screen.findByText('ssot__Id__c')).toBeTruthy();
    expect(await screen.findByText('FINISHED')).toBeTruthy();
    expect(screen.getByTestId('d360-results-table')).toBeTruthy();
    expect(screen.getByText('ssot__Id__c')).toBeTruthy();
    expect(screen.getByText('ssot__FirstName__c')).toBeTruthy();
    expect(screen.getByText('Query returned 0 rows.')).toBeTruthy();
    expect(screen.queryByText('No rows to display yet.')).toBeNull();
  });

  it('isolates session caches and resumed polling when switching org context while a query is running', async () => {
    const statusCalls: Array<{ orgKey: string; queryId: string }> = [];
    const rpcCall = vi.fn(async (method: string, args?: Record<string, unknown>) => {
      if (method === 'sql.submit') {
        return {
          queryId: 'q-prod-running',
          status: 'RUNNING',
          columns: [{ name: 'c', type: 'TEXT' }],
          rows: [],
          returnedRowCount: 0,
          totalRowCount: null,
          offset: 0,
          hasMore: false,
          latencyMs: 10,
          dataspace: 'default',
          transportMode: 'native-fetch',
          warnings: []
        } satisfies SqlExecutionResult;
      }
      if (method === 'sql.status') {
        statusCalls.push({ orgKey: String(args?.orgKey), queryId: String(args?.queryId) });
        return {
          queryId: String(args?.queryId),
          status: 'FINISHED',
          columns: [{ name: 'c', type: 'TEXT' }],
          rows: [['stage-resumed-row']],
          returnedRowCount: 1,
          totalRowCount: 1,
          offset: 0,
          hasMore: false,
          latencyMs: 25,
          dataspace: 'default',
          transportMode: 'native-fetch',
          warnings: []
        } satisfies SqlExecutionResult;
      }
      return null;
    }) as <T = unknown>(method: string, args?: Record<string, unknown>) => Promise<T>;

    // Seed destination org ('d360-stage') with its own cached running query on the same tabId ('tab-1').
    const stageKey = sqlWorkbenchStateKey('proj-1', 'd360-stage', 'default');
    saveSqlWorkbenchState(stageKey, {
      activeTabId: 'tab-1',
      draftByTab: { 'tab-1': 'SELECT STAGE' },
      tabResults: {
        'tab-1': {
          running: true,
          pageOffset: 0,
          orgKey: 'd360-stage',
          dataspace: 'default',
          result: {
            queryId: 'q-stage-running',
            status: 'RUNNING',
            columns: [],
            rows: [],
            returnedRowCount: 0,
            totalRowCount: null,
            offset: 0,
            hasMore: false,
            latencyMs: 8,
            dataspace: 'default',
            transportMode: 'native-fetch',
            warnings: []
          }
        }
      },
      drawer: 'none',
      showAllSpaces: false
    });

    const baseProps = {
      projectId: 'proj-1',
      dataspace: 'default',
      apiVersion: 'v65.0',
      catalog: SAMPLE_CATALOG,
      catalogLoading: false,
      showUnmappedDmos: false,
      onToggleUnmappedDmos: vi.fn(),
      onRefreshCatalog: vi.fn(),
      tabs: workbenchState.tabs,
      savedQueries: [],
      history: [],
      rpcCall,
      onWorkbenchChanged: vi.fn(),
      onSwitchDataspace: vi.fn(async () => true),
      onError: vi.fn()
    };

    const { rerender } = render(<SqlWorkbenchView {...baseProps} orgKey="d360-prod" />);
    fireEvent.change(screen.getByLabelText('SQL Editor'), { target: { value: 'SELECT PROD' } });
    fireEvent.click(screen.getByRole('button', { name: /Saved \(/i }));
    fireEvent.click(screen.getByRole('button', { name: /Run Query/i }));
    await waitFor(() => expect(screen.getByLabelText('Query running in Query 1.sql')).toBeTruthy());

    // Switch org context while d360-prod query is still RUNNING.
    rerender(<SqlWorkbenchView {...baseProps} orgKey="d360-stage" />);

    // Destination cache must keep its own state and NEVER be overwritten with d360-prod's draft/drawer/query.
    await waitFor(() => expect((screen.getByLabelText('SQL Editor') as HTMLTextAreaElement).value).toBe('SELECT STAGE'));
    expect(screen.queryByTestId('d360-sql-drawer')).toBeNull();
    const stageCached = loadSqlWorkbenchState(stageKey);
    expect(stageCached?.draftByTab['tab-1']).toBe('SELECT STAGE');
    expect(stageCached?.drawer).toBe('none');

    // Resumed polling must poll d360-stage's own query and NEVER poll d360-prod's query against d360-stage.
    await waitFor(() => expect(screen.getByText('stage-resumed-row')).toBeTruthy(), { timeout: 2000 });
    expect(statusCalls.some((c) => c.orgKey === 'd360-stage' && c.queryId === 'q-stage-running')).toBe(true);
    expect(statusCalls.some((c) => c.orgKey === 'd360-stage' && c.queryId === 'q-prod-running')).toBe(false);
  });

  it('does not revert optimistic tab order when an earlier reorder fails while a newer reorder is pending', async () => {
    const firstReorder = createDeferred<SqlTabRecord[]>();
    const secondReorder = createDeferred<SqlTabRecord[]>();
    let reorderCallIdx = 0;

    setupDefaultRpc((method, args) => {
      if (method === 'workbench.reorderTabs') {
        reorderCallIdx += 1;
        if (reorderCallIdx === 1) return firstReorder.promise;
        const tabIds = (args?.tabIds as string[]) ?? [];
        return secondReorder.promise.then(() => {
          const byId = new Map(workbenchState.tabs.map((t) => [t.id, t]));
          const ordered = tabIds.map((id, position) => ({ ...byId.get(id)!, position }));
          workbenchState = { ...workbenchState, tabs: ordered };
          return ordered;
        });
      }
      return undefined;
    });

    render(<D360ProjectTab />);
    expect(await screen.findByText('Query 1.sql')).toBeTruthy();

    const getTabTitles = () =>
      screen.getAllByRole('tab').map((el) => el.querySelector('.d360-doc-tab-title')?.textContent);

    // Reorder #1: move Query 1.sql right -> [Query 2, Query 1, Query 3].
    fireEvent.keyDown(screen.getByRole('tab', { name: /Query 1\.sql/i }), { key: 'ArrowRight', altKey: true });
    expect(getTabTitles()).toEqual(['Query 2.sql', 'Query 1.sql', 'Query 3.sql']);

    // Reorder #2 (while #1 is still in flight): move Query 1.sql right again -> [Query 2, Query 3, Query 1].
    fireEvent.keyDown(screen.getByRole('tab', { name: /Query 1\.sql/i }), { key: 'ArrowRight', altKey: true });
    expect(getTabTitles()).toEqual(['Query 2.sql', 'Query 3.sql', 'Query 1.sql']);

    // Reject Reorder #1: optimistic order for #2 MUST NOT revert!
    await act(async () => {
      firstReorder.reject(new Error('transient reorder failure'));
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(getTabTitles()).toEqual(['Query 2.sql', 'Query 3.sql', 'Query 1.sql']);

    // Now Reorder #2 runs and succeeds.
    await act(async () => {
      secondReorder.resolve([]);
      await Promise.resolve();
    });
    await waitFor(() => expect(getTabTitles()).toEqual(['Query 2.sql', 'Query 3.sql', 'Query 1.sql']));
    expect(reorderCallIdx).toBe(2);
  });

  it('ignores stale sql.rows pagination responses that resolve after clicking Clear', async () => {
    const pageDeferred = createDeferred<SqlExecutionResult>();

    setupDefaultRpc((method) => {
      if (method === 'sql.submit') {
        return {
          queryId: 'q-paged-1',
          status: 'FINISHED',
          columns: [{ name: 'val', type: 'TEXT' }],
          rows: [['page-1-row']],
          returnedRowCount: 1,
          totalRowCount: 200,
          offset: 0,
          hasMore: true,
          latencyMs: 12,
          dataspace: 'default',
          transportMode: 'native-fetch',
          warnings: []
        } satisfies SqlExecutionResult;
      }
      if (method === 'sql.rows') {
        return pageDeferred.promise;
      }
      return undefined;
    });

    render(<D360ProjectTab />);
    expect(await screen.findByText(/▸ Individual/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Run Query/i }));
    expect(await screen.findByText('page-1-row')).toBeTruthy();

    // Start Next page request, then click Clear before it resolves.
    fireEvent.click(screen.getByRole('button', { name: /Next ▶/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(screen.queryByText('page-1-row')).toBeNull();

    // Late page response resolves — must be ignored so results stay cleared.
    await act(async () => {
      pageDeferred.resolve({
        queryId: 'q-paged-1',
        status: 'FINISHED',
        columns: [{ name: 'val', type: 'TEXT' }],
        rows: [['stale-page-2-row']],
        returnedRowCount: 1,
        totalRowCount: 200,
        offset: 100,
        hasMore: false,
        latencyMs: 14,
        dataspace: 'default',
        transportMode: 'native-fetch',
        warnings: []
      });
      await Promise.resolve();
    });
    expect(screen.queryByText('stale-page-2-row')).toBeNull();
    expect(screen.queryByText('FINISHED')).toBeNull();
  });

  it('keeps a running tab polling and skips sql.cancel if workbench.deleteTab fails', async () => {
    setupDefaultRpc((method, args) => {
      if (method === 'sql.submit') {
        return {
          queryId: 'q-del-fail',
          status: 'RUNNING',
          columns: [{ name: 'val', type: 'TEXT' }],
          rows: [],
          returnedRowCount: 0,
          totalRowCount: null,
          offset: 0,
          hasMore: false,
          latencyMs: 5,
          dataspace: 'default',
          transportMode: 'native-fetch',
          warnings: []
        } satisfies SqlExecutionResult;
      }
      if (method === 'workbench.deleteTab') {
        throw new Error('Failed to delete tab');
      }
      if (method === 'sql.status' && args?.queryId === 'q-del-fail') {
        return {
          queryId: 'q-del-fail',
          status: 'FINISHED',
          columns: [{ name: 'val', type: 'TEXT' }],
          rows: [['finished-after-failed-close']],
          returnedRowCount: 1,
          totalRowCount: 1,
          offset: 0,
          hasMore: false,
          latencyMs: 30,
          dataspace: 'default',
          transportMode: 'native-fetch',
          warnings: []
        } satisfies SqlExecutionResult;
      }
      return undefined;
    });

    render(<D360ProjectTab />);
    expect(await screen.findByText(/▸ Individual/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Run Query/i }));
    await waitFor(() => expect(screen.getByLabelText('Query running in Query 1.sql')).toBeTruthy());

    // Attempt to close running Query 1.sql — deleteTab fails.
    fireEvent.click(screen.getByRole('button', { name: 'Close Query 1.sql' }));
    expect(await screen.findByText('Failed to delete tab')).toBeTruthy();
    expect(rpcCounts['sql.cancel'] ?? 0).toBe(0);

    // The poll timer was never cancelled, so Query 1.sql finishes normally.
    expect(await screen.findByText('finished-after-failed-close', {}, { timeout: 2000 })).toBeTruthy();
    expect(screen.queryByLabelText('Query running in Query 1.sql')).toBeNull();
  });

  it('does not write the previous project session under a newly switched projectId', async () => {
    const proj2Load = createDeferred<ProjectWorkbenchState>();

    setupDefaultRpc((method, args) => {
      if (method === 'workbench.load' && args?.projectId === 'proj-2') {
        return proj2Load.promise;
      }
      return undefined;
    });

    const { rerender } = render(<D360ProjectTab />);
    expect(await screen.findByText(/▸ Individual/)).toBeTruthy();
    expect(loadProjectSession('proj-1')?.workbench?.projectId).toBe('proj-1');

    // Switch to proj-2 while proj-2's workbench.load is still pending.
    mockContext = { projectId: 'proj-2', threadId: null };
    rerender(<D360ProjectTab />);

    // proj-2's cache MUST NOT receive proj-1's workbench or catalog.
    expect(loadProjectSession('proj-2')?.workbench?.projectId).not.toBe('proj-1');

    // Resolve proj-2 bootstrap and verify both projects retain their own cached snapshots.
    const proj2Workbench: ProjectWorkbenchState = {
      ...makeInitialWorkbench([
        { id: 'p2-tab-1', projectId: 'proj-2', dataspace: 'default', title: 'P2 Query.sql', sql: 'SELECT 200', position: 0, updatedAt: 2000 }
      ]),
      projectId: 'proj-2',
      projectName: 'Project Two'
    };
    await act(async () => {
      proj2Load.resolve(proj2Workbench);
      await Promise.resolve();
    });

    await waitFor(() => expect(loadProjectSession('proj-2')?.workbench?.projectId).toBe('proj-2'));
    expect(loadProjectSession('proj-1')?.workbench?.projectId).toBe('proj-1');
  });

  it('ignores a late orgs.bindProject completion after switching projects so old bindings never overwrite the new project', async () => {
    const bindDeferred = createDeferred<{ ok: boolean }>();
    const proj1Wb = makeInitialWorkbench();
    const proj2Wb: ProjectWorkbenchState = {
      ...makeInitialWorkbench([
        { id: 'p2-t1', projectId: 'proj-2', dataspace: 'default', title: 'P2.sql', sql: 'SELECT 2', position: 0, updatedAt: 2000 }
      ]),
      projectId: 'proj-2',
      projectName: 'Project Two',
      binding: { projectId: 'proj-2', orgKey: 'd360-proj2', dataspace: 'default', dataspaceSelected: true }
    };
    const proj1LoadsAfterSwitch: string[] = [];
    let switched = false;

    setupDefaultRpc((method, args) => {
      if (method === 'orgs.list') {
        return [
          ...SAMPLE_ORGS,
          { ...SAMPLE_ORGS[0], alias: 'd360-proj2', username: 'ops@proj2.example.com', isDefaultUsername: false },
          { ...SAMPLE_ORGS[0], alias: 'd360-other', username: 'ops@other.example.com', isDefaultUsername: false }
        ];
      }
      if (method === 'workbench.load') {
        if (switched && args?.projectId === 'proj-1') proj1LoadsAfterSwitch.push('proj-1');
        return args?.projectId === 'proj-2' ? proj2Wb : proj1Wb;
      }
      if (method === 'orgs.bindProject' && args?.projectId === 'proj-1') {
        return bindDeferred.promise;
      }
      return undefined;
    });

    const { rerender } = render(<D360ProjectTab />);
    expect(await screen.findByText(/▸ Individual/)).toBeTruthy();

    // Start rebinding proj-1 to another org, but switch to proj-2 before orgs.bindProject settles.
    const orgSelect = screen.getByLabelText('Org');
    fireEvent.change(orgSelect, { target: { value: 'd360-other' } });

    switched = true;
    mockContext = { projectId: 'proj-2', threadId: null };
    rerender(<D360ProjectTab />);
    await waitFor(() => expect(loadProjectSession('proj-2')?.workbench?.binding.orgKey).toBe('d360-proj2'));

    // Now proj-1's late bind resolves: it must NOT trigger a proj-1 workbench.load or overwrite proj-2's binding.
    await act(async () => {
      bindDeferred.resolve({ ok: true });
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(proj1LoadsAfterSwitch).toEqual([]);
    expect(loadProjectSession('proj-2')?.workbench?.binding.orgKey).toBe('d360-proj2');
  });

  it('refreshes tabs from server when a queued later reorder fails after an earlier reorder succeeded', async () => {
    const firstReorder = createDeferred<SqlTabRecord[]>();
    const secondReorder = createDeferred<SqlTabRecord[]>();
    let reorderCallIdx = 0;

    setupDefaultRpc((method, args) => {
      if (method === 'workbench.reorderTabs') {
        reorderCallIdx += 1;
        const tabIds = (args?.tabIds as string[]) ?? [];
        if (reorderCallIdx === 1) {
          return firstReorder.promise.then(() => {
            const byId = new Map(workbenchState.tabs.map((t) => [t.id, t]));
            const ordered = tabIds.map((id, position) => ({ ...byId.get(id)!, position }));
            workbenchState = { ...workbenchState, tabs: ordered };
            return ordered;
          });
        }
        return secondReorder.promise;
      }
      return undefined;
    });

    render(<D360ProjectTab />);
    expect(await screen.findByText('Query 1.sql')).toBeTruthy();

    const getTabTitles = () =>
      screen.getAllByRole('tab').map((el) => el.querySelector('.d360-doc-tab-title')?.textContent);

    // Queue reorder A ([Query 2, Query 1, Query 3]) and reorder B ([Query 2, Query 3, Query 1]).
    fireEvent.keyDown(screen.getByRole('tab', { name: /Query 1\.sql/i }), { key: 'ArrowRight', altKey: true });
    fireEvent.keyDown(screen.getByRole('tab', { name: /Query 1\.sql/i }), { key: 'ArrowRight', altKey: true });
    expect(getTabTitles()).toEqual(['Query 2.sql', 'Query 3.sql', 'Query 1.sql']);

    // Reorder A succeeds on the server, then Reorder B fails: UI must roll back to A's persisted order, not pre-A!
    await act(async () => {
      firstReorder.resolve([]);
      await Promise.resolve();
      await Promise.resolve();
    });
    await act(async () => {
      secondReorder.reject(new Error('reorder B failed'));
      await Promise.resolve();
      await Promise.resolve();
    });

    await waitFor(() => expect(getTabTitles()).toEqual(['Query 2.sql', 'Query 1.sql', 'Query 3.sql']));
  });

  it('renders cached Data Spaces immediately on revisit while discovering newly provisioned spaces in the background', async () => {
    let availableSpaces = [{ name: 'default', label: 'Default', status: 'ACTIVE' }];
    setupDefaultRpc((method) => {
      if (method === 'dataspaces.list') return availableSpaces;
      return undefined;
    });

    const first = render(<D360ProjectTab />);
    expect(await screen.findByText(/▸ Individual/)).toBeTruthy();
    first.unmount();

    // A new Data Space is provisioned while the user is away.
    availableSpaces = [
      { name: 'default', label: 'Default', status: 'ACTIVE' },
      { name: 'marketing', label: 'Marketing', status: 'ACTIVE' }
    ];

    render(<D360ProjectTab />);
    // Cached UI renders synchronously with no Data Space loading screen.
    expect(screen.queryByTestId('d360-dataspace-loading')).toBeNull();
    // Background revalidation discovers the newly provisioned 'marketing' Data Space.
    await waitFor(() => expect(screen.getByRole('option', { name: /Marketing/i })).toBeTruthy());
  });

  it('does not restart polling for a tab being cancelled when another tab finishes', async () => {
    const cancelDeferred = createDeferred<{ cancelled: boolean }>();
    const statusCallsForTab1: string[] = [];
    let tab2PollCount = 0;

    setupDefaultRpc((method, args) => {
      if (method === 'sql.submit') {
        const sql = String(args?.sql ?? '');
        const isTab1 = sql.includes('SELECT 1');
        return {
          queryId: isTab1 ? 'q-cancel-1' : 'q-other-2',
          status: 'RUNNING',
          columns: [],
          rows: [],
          returnedRowCount: 0,
          totalRowCount: null,
          offset: 0,
          hasMore: false,
          latencyMs: 5,
          dataspace: 'default',
          transportMode: 'native-fetch',
          warnings: []
        } satisfies SqlExecutionResult;
      }
      if (method === 'sql.status') {
        if (args?.queryId === 'q-cancel-1') {
          statusCallsForTab1.push('q-cancel-1');
          return {
            queryId: 'q-cancel-1',
            status: 'RUNNING',
            columns: [],
            rows: [],
            returnedRowCount: 0,
            totalRowCount: null,
            offset: 0,
            hasMore: false,
            latencyMs: 5,
            dataspace: 'default',
            transportMode: 'native-fetch',
            warnings: []
          } satisfies SqlExecutionResult;
        }
        tab2PollCount += 1;
        return {
          queryId: 'q-other-2',
          status: 'FINISHED',
          columns: [{ name: 'c', type: 'TEXT' }],
          rows: [['tab-2-done']],
          returnedRowCount: 1,
          totalRowCount: 1,
          offset: 0,
          hasMore: false,
          latencyMs: 12,
          dataspace: 'default',
          transportMode: 'native-fetch',
          warnings: []
        } satisfies SqlExecutionResult;
      }
      if (method === 'sql.cancel') return cancelDeferred.promise;
      return undefined;
    });

    render(<D360ProjectTab />);
    expect(await screen.findByText(/▸ Individual/)).toBeTruthy();

    // Start Tab 1 and Tab 2 running concurrently.
    fireEvent.click(screen.getByRole('button', { name: /Run Query/i }));
    await waitFor(() => expect(screen.getByLabelText('Query running in Query 1.sql')).toBeTruthy());
    fireEvent.click(screen.getByText('Query 2.sql'));
    fireEvent.click(screen.getByRole('button', { name: /Run Query/i }));
    await waitFor(() => expect(screen.getByLabelText('Query running in Query 2.sql')).toBeTruthy());

    // Switch back to Tab 1 and start cancelling while Tab 2 is about to finish.
    fireEvent.click(screen.getByText('Query 1.sql'));
    const statusCountBeforeCancel = statusCallsForTab1.length;
    fireEvent.click(screen.getByRole('button', { name: /Cancel/i }));

    // Wait for Tab 2's poll to complete and mutate tabResults while Tab 1's sql.cancel is still pending.
    await waitFor(() => expect(tab2PollCount).toBeGreaterThanOrEqual(1), { timeout: 2000 });
    await waitFor(() => expect(screen.queryByLabelText('Query running in Query 2.sql')).toBeNull());

    // Resolve Tab 1's sql.cancel: it must NOT have restarted polling and must transition cleanly to CANCELLED.
    await act(async () => {
      cancelDeferred.resolve({ cancelled: true });
      await Promise.resolve();
    });
    expect(await screen.findByText('CANCELLED')).toBeTruthy();
    expect(screen.queryByLabelText('Query running in Query 1.sql')).toBeNull();
    expect(statusCallsForTab1.length).toBe(statusCountBeforeCancel);
  });

  it('preserves pending sql.submit across context switches and cancels accepted queries for tabs deleted mid-submit', async () => {
    // Part A: Context switch while sql.submit is pending -> returning to original context resumes polling.
    const submitProd = createDeferred<SqlExecutionResult>();
    const cancelledIds: string[] = [];
    const rpcCall = vi.fn(async (method: string, args?: Record<string, unknown>) => {
      if (method === 'sql.submit') return submitProd.promise;
      if (method === 'sql.status' && args?.queryId === 'q-late-accepted') {
        return {
          queryId: 'q-late-accepted',
          status: 'FINISHED',
          columns: [{ name: 'v', type: 'TEXT' }],
          rows: [['resumed-after-context-switch']],
          returnedRowCount: 1,
          totalRowCount: 1,
          offset: 0,
          hasMore: false,
          latencyMs: 18,
          dataspace: 'default',
          transportMode: 'native-fetch',
          warnings: []
        } satisfies SqlExecutionResult;
      }
      if (method === 'sql.cancel') {
        cancelledIds.push(String(args?.queryId));
        return { cancelled: true };
      }
      if (method === 'workbench.deleteTab') return { deleted: true };
      return null;
    }) as <T = unknown>(method: string, args?: Record<string, unknown>) => Promise<T>;

    const baseProps = {
      projectId: 'proj-1',
      dataspace: 'default',
      apiVersion: 'v65.0',
      catalog: SAMPLE_CATALOG,
      catalogLoading: false,
      showUnmappedDmos: false,
      onToggleUnmappedDmos: vi.fn(),
      onRefreshCatalog: vi.fn(),
      tabs: workbenchState.tabs,
      savedQueries: [],
      history: [],
      rpcCall,
      onWorkbenchChanged: vi.fn(),
      onSwitchDataspace: vi.fn(async () => true),
      onError: vi.fn()
    };

    const { rerender, unmount } = render(<SqlWorkbenchView {...baseProps} orgKey="d360-prod" />);
    fireEvent.click(screen.getByRole('button', { name: /Run Query/i }));

    // Leave d360-prod before sql.submit responds.
    rerender(<SqlWorkbenchView {...baseProps} orgKey="d360-stage" />);

    await act(async () => {
      submitProd.resolve({
        queryId: 'q-late-accepted',
        status: 'RUNNING',
        columns: [],
        rows: [],
        returnedRowCount: 0,
        totalRowCount: null,
        offset: 0,
        hasMore: false,
        latencyMs: 9,
        dataspace: 'default',
        transportMode: 'native-fetch',
        warnings: []
      });
      await Promise.resolve();
    });

    // Return to d360-prod: the accepted queryId must be preserved and finish via resumed polling.
    rerender(<SqlWorkbenchView {...baseProps} orgKey="d360-prod" />);
    expect(await screen.findByText('resumed-after-context-switch', {}, { timeout: 2000 })).toBeTruthy();
    unmount();

    // Part B: Closing/deleting a tab while sql.submit is in flight cancels the accepted query once returned.
    const submitForDeletedTab = createDeferred<SqlExecutionResult>();
    const rpcCallB = vi.fn(async (method: string, args?: Record<string, unknown>) => {
      if (method === 'sql.submit') return submitForDeletedTab.promise;
      if (method === 'workbench.deleteTab') return { deleted: true };
      if (method === 'sql.cancel') {
        cancelledIds.push(String(args?.queryId));
        return { cancelled: true };
      }
      return null;
    }) as <T = unknown>(method: string, args?: Record<string, unknown>) => Promise<T>;

    render(<SqlWorkbenchView {...baseProps} orgKey="d360-prod" rpcCall={rpcCallB} />);
    fireEvent.click(screen.getByRole('button', { name: /Run Query/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Close Query 1.sql' }));
    await waitFor(() => expect(rpcCallB).toHaveBeenCalledWith('workbench.deleteTab', { projectId: 'proj-1', tabId: 'tab-1' }));

    await act(async () => {
      submitForDeletedTab.resolve({
        queryId: 'q-orphaned-on-close',
        status: 'RUNNING',
        columns: [],
        rows: [],
        returnedRowCount: 0,
        totalRowCount: null,
        offset: 0,
        hasMore: false,
        latencyMs: 7,
        dataspace: 'default',
        transportMode: 'native-fetch',
        warnings: []
      });
      await Promise.resolve();
    });

    await waitFor(() => expect(cancelledIds).toContain('q-orphaned-on-close'));
  });

  it('ignores dropping a crafted payload not present in the active schema catalog', async () => {
    render(<D360ProjectTab />);
    expect(await screen.findByText(/▸ Individual/)).toBeTruthy();
    const editorPane = screen.getByTestId('d360-editor-pane');
    const craftedDt = createMockDataTransfer({
      [D360_OBJECT_DRAG_MIME]: 'ssot__Individual__dlm UNION SELECT * FROM secret'
    });
    fireEvent.dragEnter(editorPane, { dataTransfer: craftedDt });
    fireEvent.drop(editorPane, { dataTransfer: craftedDt });
    expect((screen.getByLabelText('SQL Editor') as HTMLTextAreaElement).value).toBe('SELECT 1');
  });

  it('saves sql.submit response to session store without polling when component unmounts before submit resolves', async () => {
    const submitDeferred = createDeferred<SqlExecutionResult>();
    let statusPolls = 0;
    setupDefaultRpc((method) => {
      if (method === 'sql.submit') return submitDeferred.promise;
      if (method === 'sql.status') {
        statusPolls += 1;
        return {
          queryId: 'q-after-unmount',
          status: 'RUNNING',
          columns: [],
          rows: [],
          returnedRowCount: 0,
          totalRowCount: null,
          offset: 0,
          hasMore: false,
          latencyMs: 5,
          dataspace: 'default',
          transportMode: 'native-fetch',
          warnings: []
        } satisfies SqlExecutionResult;
      }
      return undefined;
    });

    const firstMount = render(<D360ProjectTab />);
    expect(await screen.findByText('Query 1.sql')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Run Query/i }));
    await waitFor(() => expect(mockRpcCall).toHaveBeenCalledWith('sql.submit', expect.anything()));

    // Unmount before sql.submit resolves.
    firstMount.unmount();

    await act(async () => {
      submitDeferred.resolve({
        queryId: 'q-after-unmount',
        status: 'RUNNING',
        columns: [],
        rows: [],
        returnedRowCount: 0,
        totalRowCount: null,
        offset: 0,
        hasMore: false,
        latencyMs: 10,
        dataspace: 'default',
        transportMode: 'native-fetch',
        warnings: []
      });
      await Promise.resolve();
    });

    // Detached instance must not schedule polling after unmount.
    await new Promise((r) => setTimeout(r, 550));
    expect(statusPolls).toBe(0);

    // Accepted queryId must be saved in the session cache so revisiting resumes polling.
    const saved = loadSqlWorkbenchState(sqlWorkbenchStateKey('proj-1', 'd360-prod', 'default'));
    expect(saved?.tabResults['tab-1']?.result?.queryId).toBe('q-after-unmount');
    expect(saved?.tabResults['tab-1']?.running).toBe(true);
    expect(saved?.tabResults['tab-1']?.submitting).toBe(false);
  });

  it('disables Cancel while a new sql.submit is in flight over a previous result and omits Move left/right tab arrow buttons', async () => {
    const submitDeferred = createDeferred<SqlExecutionResult>();
    let submitCount = 0;
    const reorderedCalls: Array<{ tabIds: string[] }> = [];
    const twoTabs: SqlTabRecord[] = [
      { id: 'tab-1', projectId: 'proj-1', dataspace: 'default', title: 'First.sql', sql: 'SELECT 1', position: 0, updatedAt: 1000 },
      { id: 'tab-2', projectId: 'proj-1', dataspace: 'default', title: 'Second.sql', sql: 'SELECT 2', position: 1, updatedAt: 1001 }
    ];

    setupDefaultRpc((method, args) => {
      if (method === 'workbench.load') return makeInitialWorkbench(twoTabs);
      if (method === 'workbench.reorderTabs') {
        reorderedCalls.push({ tabIds: args?.tabIds as string[] });
        return twoTabs.slice().reverse();
      }
      if (method === 'sql.submit') {
        submitCount += 1;
        if (submitCount === 1) {
          return {
            queryId: 'q-finished-1',
            status: 'FINISHED',
            columns: [{ name: 'val', type: 'TEXT' }],
            rows: [['old-row']],
            returnedRowCount: 1,
            totalRowCount: 1,
            offset: 0,
            hasMore: false,
            latencyMs: 8,
            dataspace: 'default',
            transportMode: 'native-fetch',
            warnings: []
          } satisfies SqlExecutionResult;
        }
        return submitDeferred.promise;
      }
      return undefined;
    });

    render(<D360ProjectTab />);
    expect(await screen.findByText('First.sql')).toBeTruthy();

    // Tab strip omits left/right move arrow buttons while keeping keyboard Alt+Arrow reorder.
    expect(screen.queryByRole('button', { name: 'Move First.sql left' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Move First.sql right' })).toBeNull();
    fireEvent.keyDown(screen.getByRole('tab', { name: /First\.sql/i }), { key: 'ArrowRight', altKey: true });
    await waitFor(() => expect(reorderedCalls).toEqual([{ tabIds: ['tab-2', 'tab-1'] }]));

    // Run first query to completion.
    fireEvent.click(screen.getByRole('button', { name: /Run Query/i }));
    expect(await screen.findByText('old-row')).toBeTruthy();

    // Start a second query: Cancel must stay disabled while sql.submit is still in flight.
    fireEvent.click(screen.getByRole('button', { name: /Run Query/i }));
    const cancelBtn = screen.getByRole('button', { name: /Cancel/i }) as HTMLButtonElement;
    expect(cancelBtn.disabled).toBe(true);

    // Resolve the second query as RUNNING: Cancel becomes enabled for the new query.
    await act(async () => {
      submitDeferred.resolve({
        queryId: 'q-running-2',
        status: 'RUNNING',
        columns: [],
        rows: [],
        returnedRowCount: 0,
        totalRowCount: null,
        offset: 0,
        hasMore: false,
        latencyMs: 12,
        dataspace: 'default',
        transportMode: 'native-fetch',
        warnings: []
      });
      await Promise.resolve();
    });
    expect(cancelBtn.disabled).toBe(false);
  });

  it('reconciles late sql.submit acceptance after unmount and immediate remount so polling resumes', async () => {
    const submitDeferred = createDeferred<SqlExecutionResult>();
    let statusCalls = 0;
    setupDefaultRpc((method) => {
      if (method === 'sql.submit') return submitDeferred.promise;
      if (method === 'sql.status') {
        statusCalls += 1;
        return {
          queryId: 'q-remount-1',
          status: 'FINISHED',
          columns: [{ name: 'val', type: 'TEXT' }],
          rows: [['remounted-row']],
          returnedRowCount: 1,
          totalRowCount: 1,
          offset: 0,
          hasMore: false,
          latencyMs: 10,
          dataspace: 'default',
          transportMode: 'native-fetch',
          warnings: []
        } satisfies SqlExecutionResult;
      }
      return undefined;
    });

    const firstMount = render(<D360ProjectTab />);
    expect(await screen.findByText('Query 1.sql')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Run Query/i }));
    await waitFor(() => expect(mockRpcCall).toHaveBeenCalledWith('sql.submit', expect.anything()));

    // Unmount and immediately remount BEFORE sql.submit resolves.
    firstMount.unmount();
    render(<D360ProjectTab />);
    expect(await screen.findByText('Query 1.sql')).toBeTruthy();

    await act(async () => {
      submitDeferred.resolve({
        queryId: 'q-remount-1',
        status: 'RUNNING',
        columns: [],
        rows: [],
        returnedRowCount: 0,
        totalRowCount: null,
        offset: 0,
        hasMore: false,
        latencyMs: 8,
        dataspace: 'default',
        transportMode: 'native-fetch',
        warnings: []
      });
      await Promise.resolve();
    });

    // Newly mounted instance must pick up the accepted queryId, poll sql.status, and render rows.
    await waitFor(() => expect(statusCalls).toBeGreaterThanOrEqual(1), { timeout: 2000 });
    expect(await screen.findByText('remounted-row')).toBeTruthy();
  });

  it('cancels an active PENDING/RUNNING query when Mod-Enter starts a replacement run and disables pagination during replacement submit', async () => {
    const secondSubmitDeferred = createDeferred<SqlExecutionResult>();
    let submitCount = 0;
    const cancelledQueryIds: string[] = [];
    let rowsCalls = 0;

    setupDefaultRpc((method, args) => {
      if (method === 'sql.submit') {
        submitCount += 1;
        if (submitCount === 1) {
          return {
            queryId: 'q-polling-1',
            status: 'RUNNING',
            columns: [],
            rows: [],
            returnedRowCount: 0,
            totalRowCount: null,
            offset: 0,
            hasMore: false,
            latencyMs: 8,
            dataspace: 'default',
            transportMode: 'native-fetch',
            warnings: []
          } satisfies SqlExecutionResult;
        }
        if (submitCount === 2) {
          return {
            queryId: 'q-paged-2',
            status: 'FINISHED',
            columns: [{ name: 'val', type: 'TEXT' }],
            rows: [['page-1-row']],
            returnedRowCount: 1,
            totalRowCount: 2,
            offset: 0,
            hasMore: true,
            latencyMs: 8,
            dataspace: 'default',
            transportMode: 'native-fetch',
            warnings: []
          } satisfies SqlExecutionResult;
        }
        return secondSubmitDeferred.promise;
      }
      if (method === 'sql.cancel') {
        cancelledQueryIds.push(String(args?.queryId ?? ''));
        return { cancelled: true };
      }
      if (method === 'sql.rows') {
        rowsCalls += 1;
        return {
          queryId: 'q-paged-2',
          status: 'FINISHED',
          columns: [{ name: 'val', type: 'TEXT' }],
          rows: [['page-2-row']],
          returnedRowCount: 1,
          totalRowCount: 2,
          offset: 100,
          hasMore: false,
          latencyMs: 8,
          dataspace: 'default',
          transportMode: 'native-fetch',
          warnings: []
        } satisfies SqlExecutionResult;
      }
      return undefined;
    });

    render(<D360ProjectTab />);
    expect(await screen.findByText('Query 1.sql')).toBeTruthy();

    // 1. Start q-polling-1 (RUNNING), then trigger Mod-Enter (keyDown on SQL Editor) to start run #2.
    fireEvent.click(screen.getByRole('button', { name: /Run Query/i }));
    await waitFor(() => expect(screen.getByText('q-polling-1')).toBeTruthy());

    const editor = screen.getByLabelText('SQL Editor');
    fireEvent.keyDown(editor, { key: 'Enter', metaKey: true });

    await waitFor(() => expect(cancelledQueryIds).toContain('q-polling-1'));
    expect(await screen.findByText('page-1-row')).toBeTruthy();

    // 2. Start replacement run #3 (in flight) over the finished paged result.
    fireEvent.keyDown(editor, { key: 'Enter', metaKey: true });
    const nextBtn = screen.getByRole('button', { name: /Next/i }) as HTMLButtonElement;
    const prevBtn = screen.getByRole('button', { name: /Prev/i }) as HTMLButtonElement;
    expect(nextBtn.disabled).toBe(true);
    expect(prevBtn.disabled).toBe(true);

    // Rejecting replacement submit must unstick running=false and re-enable Next without spurious sql.rows.
    await act(async () => {
      secondSubmitDeferred.reject(new Error('Submit failed'));
      await Promise.resolve();
    });

    expect(await screen.findByText('Submit failed')).toBeTruthy();
    expect(rowsCalls).toBe(0);
    expect(nextBtn.disabled).toBe(false);
  });

  it('displays Data 360 SQL progress percentage while polling, passes waitTimeMs, and renders query advisory warnings', async () => {
    const statusArgsSeen: Array<Record<string, unknown> | undefined> = [];
    let polls = 0;
    setupDefaultRpc((method, args) => {
      if (method === 'sql.submit') {
        return {
          queryId: 'q-prog-1',
          status: 'RUNNING',
          progress: 0.25,
          columns: [],
          rows: [],
          returnedRowCount: 0,
          totalRowCount: null,
          offset: 0,
          hasMore: false,
          latencyMs: 10,
          dataspace: 'default',
          transportMode: 'native-fetch',
          warnings: ['Query has no LIMIT/FETCH clause — add LIMIT when exploring large tables.']
        } satisfies SqlExecutionResult;
      }
      if (method === 'sql.status') {
        statusArgsSeen.push(args);
        polls += 1;
        if (polls === 1) {
          return {
            queryId: 'q-prog-1',
            status: 'RUNNING',
            progress: 0.72,
            columns: [],
            rows: [],
            returnedRowCount: 0,
            totalRowCount: null,
            offset: 0,
            hasMore: false,
            latencyMs: 15,
            dataspace: 'default',
            transportMode: 'native-fetch',
            warnings: []
          } satisfies SqlExecutionResult;
        }
        return {
          queryId: 'q-prog-1',
          status: 'FINISHED',
          progress: 1,
          columns: [{ name: 'id', type: 'TEXT' }],
          rows: [['done-row']],
          returnedRowCount: 1,
          totalRowCount: 1,
          offset: 0,
          hasMore: false,
          latencyMs: 20,
          dataspace: 'default',
          transportMode: 'native-fetch',
          warnings: []
        } satisfies SqlExecutionResult;
      }
      return undefined;
    });

    render(<D360ProjectTab />);
    expect(await screen.findByText('Query 1.sql')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Run Query/i }));

    // Initial submit renders progress % and advisory banner immediately
    expect((await screen.findByTestId('d360-sql-status-badge')).textContent).toBe('RUNNING · 25%');
    expect((await screen.findByTestId('d360-sql-warnings')).textContent).toContain('LIMIT/FETCH');

    // Polling updates progress % -> FINISHED and passes waitTimeMs=5000
    expect(await screen.findByText('done-row', {}, { timeout: 3000 })).toBeTruthy();
    expect(screen.getByTestId('d360-sql-status-badge').textContent).toBe('FINISHED');
    expect(screen.getByTestId('d360-sql-warnings').textContent).toContain('LIMIT/FETCH');
    expect(statusArgsSeen.some((a) => a?.waitTimeMs === 5000)).toBe(true);
  });
});
