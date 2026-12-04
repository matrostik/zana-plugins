// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  ProjectWorkbenchState,
  SavedQueryRecord,
  SchemaCatalog,
  SfOrgSummary,
  SqlExecutionResult,
  SqlTabRecord
} from '../shared/types.ts';
import { UI_SQL_PAGE_SIZE_OPTIONS } from '../shared/types.ts';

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
import { resetProjectSessionStore } from '../app/projectSessionStore.ts';
import {
  resetSqlWorkbenchStateStore,
  saveSqlWorkbenchState,
  sqlWorkbenchStateKey
} from '../app/sqlWorkbenchStateStore.ts';
import { SQL_PAGE_SIZE_STORAGE_KEY } from '../app/ui-utils.ts';

function createDeferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.has(key) ? store.get(key)! : null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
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

const SAMPLE_DATASPACES = [
  { name: 'default', label: 'Default', prefix: 'def', status: 'ACTIVE' },
  { name: 'retail', label: 'Retail', prefix: 'ret', status: 'ACTIVE' }
];

const SAMPLE_CATALOG: SchemaCatalog = {
  orgKey: 'd360-prod',
  dataspace: 'default',
  dataspacePrefix: 'def',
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

function makeInitialWorkbench(overrides?: Partial<ProjectWorkbenchState>): ProjectWorkbenchState {
  const defaultTabs: SqlTabRecord[] = [
    {
      id: 'tab-1',
      projectId: 'proj-1',
      dataspace: 'default',
      title: 'Query 1.sql',
      sql: 'SELECT * FROM ssot__Individual__dlm LIMIT 10',
      position: 0,
      updatedAt: 1000
    },
    {
      id: 'tab-2',
      projectId: 'proj-1',
      dataspace: 'default',
      title: 'Query 2.sql',
      sql: 'SELECT 2',
      position: 1,
      updatedAt: 1001
    }
  ];
  const defaultSaved: SavedQueryRecord[] = [
    {
      id: 'sq-1',
      projectId: 'proj-1',
      dataspace: 'default',
      title: 'Individual Sample',
      sql: 'SELECT ssot__Id__c FROM ssot__Individual__dlm LIMIT 20',
      createdAt: 1000,
      updatedAt: 1000
    },
    {
      id: 'sq-2',
      projectId: 'proj-1',
      dataspace: 'default',
      title: 'Events Audit',
      sql: 'SELECT * FROM Web_Events__dll LIMIT 5',
      createdAt: 1001,
      updatedAt: 1001
    },
    {
      id: 'sq-retail',
      projectId: 'proj-1',
      dataspace: 'retail',
      title: 'Retail Orders',
      sql: 'SELECT * FROM ret_Order__dlm LIMIT 5',
      createdAt: 1002,
      updatedAt: 1002
    }
  ];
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
    tabs: defaultTabs,
    savedQueries: defaultSaved,
    history: [],
    graphPresets: [],
    ...overrides
  };
}

function buildSqlResult(overrides: Partial<SqlExecutionResult> = {}): SqlExecutionResult {
  return {
    queryId: 'q-async-1',
    status: 'FINISHED',
    columns: [{ name: 'id', type: 'TEXT' }],
    rows: [['row-1'], ['row-2']],
    returnedRowCount: 2,
    totalRowCount: 600,
    offset: 0,
    hasMore: true,
    latencyMs: 24,
    dataspace: 'default',
    transportMode: 'native-fetch',
    warnings: [],
    ...overrides
  };
}

function buildSqlRowsPage(args?: Record<string, unknown>): SqlExecutionResult {
  const offset = Number(args?.offset ?? 0);
  return buildSqlResult({
    queryId: String(args?.queryId ?? 'q-async-1'),
    rows: [[`row-${offset + 1}`]],
    returnedRowCount: 1,
    offset,
    hasMore: offset + 1 < 600,
    latencyMs: 11
  });
}

function saveTabInState(
  state: ProjectWorkbenchState,
  args?: Record<string, unknown>
): { state: ProjectWorkbenchState; record: SqlTabRecord } {
  const id = (args?.id as string | undefined) ?? `tab-${state.tabs.length + 1}`;
  const existingIdx = state.tabs.findIndex((t) => t.id === id);
  const record: SqlTabRecord = {
    id,
    projectId: 'proj-1',
    dataspace: (args?.dataspace as string) ?? 'default',
    title: (args?.title as string) ?? 'Untitled.sql',
    sql: (args?.sql as string) ?? '',
    position: existingIdx >= 0 ? state.tabs[existingIdx].position : state.tabs.length,
    updatedAt: Date.now()
  };
  const tabs =
    existingIdx >= 0 ? state.tabs.map((t, i) => (i === existingIdx ? record : t)) : [...state.tabs, record];
  return { state: { ...state, tabs }, record };
}

function saveQueryInState(
  state: ProjectWorkbenchState,
  args?: Record<string, unknown>
): { state: ProjectWorkbenchState; record: SavedQueryRecord } {
  const id = (args?.id as string | undefined) ?? `sq-new-${state.savedQueries.length + 1}`;
  const existing = state.savedQueries.find((q) => q.id === id);
  const now = Date.now();
  const record: SavedQueryRecord = {
    id,
    projectId: 'proj-1',
    dataspace: (args?.dataspace as string) ?? 'default',
    title: (args?.title as string) ?? 'Saved Query',
    sql: (args?.sql as string) ?? '',
    createdAt: existing?.createdAt ?? now,
    updatedAt: now
  };
  const savedQueries = existing
    ? state.savedQueries.map((q) => (q.id === id ? record : q))
    : [record, ...state.savedQueries];
  return { state: { ...state, savedQueries }, record };
}

describe('Query Studio improvements', () => {
  let workbenchState: ProjectWorkbenchState;
  let savedQueryCalls: Array<Record<string, unknown>>;
  let sqlSubmitCalls: Array<Record<string, unknown>>;
  let sqlRowsCalls: Array<Record<string, unknown>>;
  let memoryStorage: Storage;

  function setupDefaultRpc(overrides?: (method: string, args?: Record<string, unknown>) => unknown | undefined) {
    savedQueryCalls = [];
    sqlSubmitCalls = [];
    sqlRowsCalls = [];

    mockRpcCall.mockImplementation(async (method: string, args?: Record<string, unknown>) => {
      const custom = overrides ? await overrides(method, args) : undefined;
      if (custom !== undefined) return custom;

      switch (method) {
        case 'workbench.load':
          return workbenchState;
        case 'orgs.list':
          return SAMPLE_ORGS;
        case 'dataspaces.list':
          return SAMPLE_DATASPACES;
        case 'catalog.getCached':
        case 'catalog.get':
        case 'catalog.saveCache':
          return SAMPLE_CATALOG;
        case 'catalog.loadSection':
          return {
            section: args?.section ?? 'metadata',
            orgKey: 'd360-prod',
            dataspace: 'default',
            objects: SAMPLE_CATALOG.objects
          };
        case 'graphs.list':
          return [];
        case 'workbench.saveTab': {
          const next = saveTabInState(workbenchState, args);
          workbenchState = next.state;
          return next.record;
        }
        case 'workbench.saveQuery': {
          savedQueryCalls.push({ ...(args ?? {}) });
          const next = saveQueryInState(workbenchState, args);
          workbenchState = next.state;
          return next.record;
        }
        case 'workbench.deleteSavedQuery': {
          const queryId = args?.queryId as string;
          workbenchState = {
            ...workbenchState,
            savedQueries: workbenchState.savedQueries.filter((q) => q.id !== queryId)
          };
          return { deleted: true };
        }
        case 'sql.submit':
          sqlSubmitCalls.push({ ...(args ?? {}) });
          return buildSqlResult();
        case 'sql.rows':
          sqlRowsCalls.push({ ...(args ?? {}) });
          return buildSqlRowsPage(args);
        default:
          return null;
      }
    });
  }

  beforeEach(() => {
    mockContext = { projectId: 'proj-1', threadId: null };
    workbenchState = makeInitialWorkbench();
    memoryStorage = createMemoryStorage();
    Object.defineProperty(window, 'localStorage', {
      value: memoryStorage,
      configurable: true,
      writable: true
    });
    resetGraphViewStateStore();
    resetProjectSessionStore();
    resetSqlWorkbenchStateStore();
    setupDefaultRpc();
  });

  afterEach(() => {
    cleanup();
    memoryStorage.clear();
    resetGraphViewStateStore();
    resetProjectSessionStore();
    resetSqlWorkbenchStateStore();
  });

  it('adds a Count button when expanding an object in Schema Explorer that populates a COUNT(*) query', async () => {
    render(<D360ProjectTab />);

    const objRow = await screen.findByText(/▸ ssot__Individual__dlm/);
    fireEvent.click(objRow);

    const countBtn = await screen.findByRole('button', { name: 'Count' });
    expect(screen.getByRole('button', { name: 'Preview 50' })).toBeTruthy();
    fireEvent.click(countBtn);

    const editor = screen.getByLabelText('SQL Editor') as HTMLTextAreaElement;
    expect(editor.value).toBe('SELECT COUNT(*)\nFROM ssot__Individual__dlm');
  });

  it('adds a Clear Query button that clears only the active tab SQL and disables when empty', async () => {
    render(<D360ProjectTab />);

    const editor = (await screen.findByLabelText('SQL Editor')) as HTMLTextAreaElement;
    expect(editor.value).toBe('SELECT * FROM ssot__Individual__dlm LIMIT 10');

    const clearQueryBtn = screen.getByRole('button', { name: 'Clear Query' }) as HTMLButtonElement;
    expect(clearQueryBtn.disabled).toBe(false);

    fireEvent.click(clearQueryBtn);
    expect(editor.value).toBe('');
    expect(clearQueryBtn.disabled).toBe(true);

    fireEvent.click(screen.getByText('Query 2.sql'));
    expect((screen.getByLabelText('SQL Editor') as HTMLTextAreaElement).value).toBe('SELECT 2');
    expect((screen.getByRole('button', { name: 'Clear Query' }) as HTMLButtonElement).disabled).toBe(false);
  });

  it('removes redundant Space labels from Query Studio while keeping the Space selector in the header', async () => {
    render(<D360ProjectTab />);

    await screen.findByText(/▸ ssot__Individual__dlm/);

    expect(screen.getByLabelText('Space')).toBeTruthy();
    expect(screen.queryByText(/Space:\s*default/i)).toBeNull();

    const sidebarHead = screen.getByText('Schema Explorer').closest('.d360-sidebar-head') as HTMLElement;
    expect(within(sidebarHead).queryByText('default')).toBeNull();
  });

  it('supports saving updates to an already saved query via the toolbar link bar and drawer Update buttons', async () => {
    render(<D360ProjectTab />);
    await screen.findByLabelText('SQL Editor');

    fireEvent.click(screen.getByRole('button', { name: /★ Saved/i }));
    const savedCardTitle = await screen.findByText('Individual Sample');
    const savedCard = savedCardTitle.closest('.d360-dg-card') as HTMLElement;
    fireEvent.click(savedCard);

    const editor = screen.getByLabelText('SQL Editor') as HTMLTextAreaElement;
    expect(editor.value).toBe('SELECT ssot__Id__c FROM ssot__Individual__dlm LIMIT 20');

    const linkBar = await screen.findByTestId('d360-linked-saved-query');
    expect(linkBar.textContent).toContain('Individual Sample');
    const saveUpdatesBtn = within(linkBar).getByRole('button', { name: 'Save Updates' }) as HTMLButtonElement;
    expect(saveUpdatesBtn.disabled).toBe(true);

    fireEvent.change(editor, { target: { value: 'SELECT COUNT(*) FROM ssot__Individual__dlm' } });
    expect(saveUpdatesBtn.disabled).toBe(false);
    expect(within(linkBar).getByLabelText('Unsaved changes')).toBeTruthy();
    expect(within(savedCard).getByText('Modified')).toBeTruthy();

    fireEvent.click(saveUpdatesBtn);
    await waitFor(() => {
      expect(savedQueryCalls).toHaveLength(1);
    });
    expect(savedQueryCalls[0]).toMatchObject({
      id: 'sq-1',
      projectId: 'proj-1',
      title: 'Individual Sample',
      dataspace: 'default',
      sql: 'SELECT COUNT(*) FROM ssot__Individual__dlm'
    });

    await waitFor(() => {
      expect(within(savedCard).queryByText('Modified')).toBeNull();
      expect(within(savedCard).getByText('Loaded')).toBeTruthy();
    });

    fireEvent.change(editor, { target: { value: 'SELECT event_id__c FROM Web_Events__dll LIMIT 25' } });
    fireEvent.click(screen.getByRole('button', { name: 'Update Events Audit' }));
    expect(savedQueryCalls).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: 'Cancel update Events Audit' }));
    expect(savedQueryCalls).toHaveLength(1);

    fireEvent.click(screen.getByRole('button', { name: 'Update Events Audit' }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm update Events Audit' }));

    await waitFor(() => {
      expect(savedQueryCalls).toHaveLength(2);
    });
    expect(savedQueryCalls[1]).toMatchObject({
      id: 'sq-2',
      title: 'Events Audit',
      dataspace: 'default',
      sql: 'SELECT event_id__c FROM Web_Events__dll LIMIT 25'
    });

    await waitFor(() => {
      expect(screen.getByTestId('d360-linked-saved-query').textContent).toContain('Events Audit');
    });

    fireEvent.click(screen.getByLabelText(/All spaces/i));
    const retailUpdateBtn = (await screen.findByRole('button', {
      name: 'Update Retail Orders'
    })) as HTMLButtonElement;
    expect(retailUpdateBtn.disabled).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: 'Unlink saved query' }));
    expect(screen.queryByTestId('d360-linked-saved-query')).toBeNull();
  });

  it('does not relink a tab when the user unlinks or loads another saved query while an update is pending', async () => {
    const pendingSave = createDeferred<SavedQueryRecord>();
    setupDefaultRpc((method, args) => {
      if (method === 'workbench.saveQuery') {
        savedQueryCalls.push({ ...(args ?? {}) });
        return pendingSave.promise;
      }
      return undefined;
    });

    render(<D360ProjectTab />);
    await screen.findByLabelText('SQL Editor');

    fireEvent.click(screen.getByRole('button', { name: /★ Saved/i }));
    const sq1Card = (await screen.findByText('Individual Sample')).closest('.d360-dg-card') as HTMLElement;
    fireEvent.click(sq1Card);

    const editor = screen.getByLabelText('SQL Editor') as HTMLTextAreaElement;
    fireEvent.change(editor, { target: { value: 'SELECT COUNT(*) FROM ssot__Individual__dlm' } });

    fireEvent.click(screen.getByRole('button', { name: 'Update Events Audit' }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm update Events Audit' }));
    await waitFor(() => {
      expect(savedQueryCalls).toHaveLength(1);
    });

    fireEvent.click(screen.getByRole('button', { name: 'Unlink saved query' }));
    expect(screen.queryByTestId('d360-linked-saved-query')).toBeNull();

    const next = saveQueryInState(workbenchState, savedQueryCalls[0]);
    workbenchState = next.state;
    pendingSave.resolve(next.record);

    await waitFor(() => {
      expect((screen.getByRole('button', { name: 'Update Events Audit' }) as HTMLButtonElement).disabled).toBe(false);
    });
    expect(screen.queryByTestId('d360-linked-saved-query')).toBeNull();
  });

  it('allows changing Results pagination size, persists to localStorage, re-fetches active results, and steps pages by the chosen size', async () => {
    render(<D360ProjectTab />);
    await screen.findByLabelText('SQL Editor');

    const pageSizeSelect = screen.getByLabelText('Rows per page') as HTMLSelectElement;
    expect(pageSizeSelect.value).toBe('200');
    expect(Array.from(pageSizeSelect.options).map((o) => Number(o.value))).toEqual([...UI_SQL_PAGE_SIZE_OPTIONS]);

    fireEvent.click(screen.getByRole('button', { name: /Run Query/i }));
    await waitFor(() => {
      expect(sqlSubmitCalls).toHaveLength(1);
    });
    expect(sqlSubmitCalls[0]).toMatchObject({ pageSize: 200 });

    fireEvent.change(pageSizeSelect, { target: { value: '500' } });
    expect(memoryStorage.getItem(SQL_PAGE_SIZE_STORAGE_KEY)).toBe('500');

    await waitFor(() => {
      expect(sqlRowsCalls).toHaveLength(1);
      expect(pageSizeSelect.value).toBe('500');
    });
    expect(sqlRowsCalls[0]).toMatchObject({ queryId: 'q-async-1', offset: 0, limit: 500 });

    fireEvent.click(screen.getByRole('button', { name: /Next/i }));
    await waitFor(() => {
      expect(sqlRowsCalls).toHaveLength(2);
    });
    expect(sqlRowsCalls[1]).toMatchObject({ queryId: 'q-async-1', offset: 500, limit: 500 });

    fireEvent.click(screen.getByRole('button', { name: /Run Query/i }));
    await waitFor(() => {
      expect(sqlSubmitCalls).toHaveLength(2);
    });
    expect(sqlSubmitCalls[1]).toMatchObject({ pageSize: 500 });
  });

  it('displays and navigates by each tab fetched pageSize and allows retrying after a failed resize fetch', async () => {
    let failNextRowsFetch = false;
    setupDefaultRpc((method, args) => {
      if (method === 'sql.rows') {
        sqlRowsCalls.push({ ...(args ?? {}) });
        if (failNextRowsFetch) {
          failNextRowsFetch = false;
          return Promise.reject(new Error('Transient rows fetch failure'));
        }
        return buildSqlRowsPage(args);
      }
      return undefined;
    });

    render(<D360ProjectTab />);
    await screen.findByLabelText('SQL Editor');

    const pageSizeSelect = screen.getByLabelText('Rows per page') as HTMLSelectElement;

    // Fetch Tab 1 with 25 rows per page.
    fireEvent.change(pageSizeSelect, { target: { value: '25' } });
    fireEvent.click(screen.getByRole('button', { name: /Run Query/i }));
    await waitFor(() => {
      expect(sqlSubmitCalls).toHaveLength(1);
    });
    expect(sqlSubmitCalls[0]).toMatchObject({ pageSize: 25 });

    // Switch to Tab 2 (no result) and change global preference to 500.
    fireEvent.click(screen.getByText('Query 2.sql'));
    fireEvent.change(pageSizeSelect, { target: { value: '500' } });
    expect(pageSizeSelect.value).toBe('500');
    expect(sqlRowsCalls).toHaveLength(0);

    // Return to Tab 1 -> dropdown shows 25 (matching displayed page), and Next steps by 25.
    fireEvent.click(screen.getByText('Query 1.sql'));
    expect(pageSizeSelect.value).toBe('25');

    fireEvent.click(screen.getByRole('button', { name: /Next/i }));
    await waitFor(() => {
      expect(sqlRowsCalls).toHaveLength(1);
    });
    expect(sqlRowsCalls[0]).toMatchObject({ queryId: 'q-async-1', offset: 25, limit: 25 });

    // Trigger a resize fetch to 100 that fails -> dropdown stays at 25 so user can navigate by 25 or retry 100.
    failNextRowsFetch = true;
    fireEvent.change(pageSizeSelect, { target: { value: '100' } });
    await waitFor(() => {
      expect(sqlRowsCalls).toHaveLength(2);
    });
    expect(sqlRowsCalls[1]).toMatchObject({ queryId: 'q-async-1', offset: 0, limit: 100 });
    expect(await screen.findByText(/Transient rows fetch failure/)).toBeTruthy();
    expect(pageSizeSelect.value).toBe('25');

    // Next still steps from offset 25 by 25 (to 50, limit 25).
    fireEvent.click(screen.getByRole('button', { name: /Next/i }));
    await waitFor(() => {
      expect(sqlRowsCalls).toHaveLength(3);
    });
    expect(sqlRowsCalls[2]).toMatchObject({ queryId: 'q-async-1', offset: 50, limit: 25 });

    // Selecting 100 again now fires onChange and succeeds, updating the dropdown to 100.
    fireEvent.change(pageSizeSelect, { target: { value: '100' } });
    await waitFor(() => {
      expect(sqlRowsCalls).toHaveLength(4);
      expect(pageSizeSelect.value).toBe('100');
    });
    expect(sqlRowsCalls[3]).toMatchObject({ queryId: 'q-async-1', offset: 0, limit: 100 });
  });

  it('waits for target-space session sync before applying cross-space saved query load and clears pending load on failed switch', async () => {
    const retailTabs: SqlTabRecord[] = [
      { id: 'ret-tab-1', projectId: 'proj-1', dataspace: 'retail', title: 'Retail 1.sql', sql: 'SELECT 101', position: 0, updatedAt: 1000 },
      { id: 'ret-tab-2', projectId: 'proj-1', dataspace: 'retail', title: 'Retail 2.sql', sql: 'SELECT 102', position: 1, updatedAt: 1001 }
    ];
    const allTabs = [...workbenchState.tabs, ...retailTabs];
    const allSaved = workbenchState.savedQueries;

    // Seed retail session with ret-tab-2 as its restored active tab.
    saveSqlWorkbenchState(sqlWorkbenchStateKey('proj-1', 'd360-prod', 'retail'), {
      activeTabId: 'ret-tab-2',
      draftByTab: {},
      tabResults: {},
      linkedSavedQueryByTab: {},
      drawer: 'none',
      showAllSpaces: false
    });

    const onSwitchDataspace = vi.fn(async () => false);
    const baseProps = {
      projectId: 'proj-1',
      orgKey: 'd360-prod',
      dataspace: 'default',
      apiVersion: 'v65.0',
      catalog: SAMPLE_CATALOG,
      catalogLoading: false,
      showUnmappedDmos: false,
      onToggleUnmappedDmos: vi.fn(),
      onRefreshCatalog: vi.fn(),
      tabs: allTabs,
      savedQueries: allSaved,
      history: [],
      rpcCall: mockRpcCall as <T = unknown>(method: string, args?: Record<string, unknown>) => Promise<T>,
      onWorkbenchChanged: vi.fn(),
      onSwitchDataspace,
      onError: vi.fn()
    };

    const { rerender } = render(<SqlWorkbenchView {...baseProps} />);

    // Open Saved drawer with All spaces and click Retail Orders while switch fails (returns false).
    fireEvent.click(screen.getByRole('button', { name: /★ Saved/i }));
    fireEvent.click(screen.getByLabelText(/All spaces/i));
    const retailCard = (await screen.findByText('Retail Orders')).closest('.d360-dg-card') as HTMLElement;
    fireEvent.click(retailCard);

    await waitFor(() => {
      expect(onSwitchDataspace).toHaveBeenCalledTimes(1);
    });

    // A later manual switch to retail must NOT apply the stale cancelled pending load.
    rerender(<SqlWorkbenchView {...baseProps} dataspace="retail" />);
    await waitFor(() => {
      expect((screen.getByLabelText('SQL Editor') as HTMLTextAreaElement).value).toBe('SELECT 102');
    });
    expect(screen.queryByTestId('d360-linked-saved-query')).toBeNull();

    // Now switch back to default, let onSwitchDataspace succeed, and verify ret-tab-2 (not ret-tab-1) gets the query.
    rerender(<SqlWorkbenchView {...baseProps} dataspace="default" />);
    onSwitchDataspace.mockResolvedValueOnce(true);
    const retailCardAgain = (await screen.findByText('Retail Orders')).closest('.d360-dg-card') as HTMLElement;
    fireEvent.click(retailCardAgain);
    await waitFor(() => {
      expect(onSwitchDataspace).toHaveBeenCalledTimes(2);
    });

    rerender(<SqlWorkbenchView {...baseProps} dataspace="retail" />);
    await waitFor(() => {
      expect((screen.getByLabelText('SQL Editor') as HTMLTextAreaElement).value).toBe('SELECT * FROM ret_Order__dlm LIMIT 5');
    });
    expect(screen.getByTestId('d360-linked-saved-query').textContent).toContain('Retail Orders');

    // Verify ret-tab-1 was NOT overwritten!
    fireEvent.click(screen.getByText('Retail 1.sql'));
    expect((screen.getByLabelText('SQL Editor') as HTMLTextAreaElement).value).toBe('SELECT 101');
  });

  it('does not trigger sql.rows re-fetch when changing page size with no result or a synchronous queryId', async () => {
    setupDefaultRpc((method, args) => {
      if (method === 'sql.submit') {
        sqlSubmitCalls.push({ ...(args ?? {}) });
        return buildSqlResult({
          queryId: 'sync',
          columns: [{ name: 'c', type: 'INTEGER' }],
          rows: [[42]],
          returnedRowCount: 1,
          totalRowCount: 1,
          hasMore: false,
          latencyMs: 5
        });
      }
      return undefined;
    });

    render(<D360ProjectTab />);
    await screen.findByLabelText('SQL Editor');

    const pageSizeSelect = screen.getByLabelText('Rows per page') as HTMLSelectElement;

    fireEvent.change(pageSizeSelect, { target: { value: '50' } });
    expect(sqlRowsCalls).toHaveLength(0);

    fireEvent.click(screen.getByRole('button', { name: /Run Query/i }));
    await waitFor(() => {
      expect(sqlSubmitCalls).toHaveLength(1);
    });
    expect(sqlSubmitCalls[0]).toMatchObject({ pageSize: 50 });

    fireEvent.change(pageSizeSelect, { target: { value: '100' } });
    expect(sqlRowsCalls).toHaveLength(0);
    expect(pageSizeSelect.value).toBe('100');
  });

  it('tracks concurrent saved-query updates independently by query ID without overwriting pending state', async () => {
    const pendingSq1 = createDeferred<SavedQueryRecord>();
    const pendingSq2 = createDeferred<SavedQueryRecord>();
    setupDefaultRpc((method, args) => {
      if (method === 'workbench.saveQuery') {
        savedQueryCalls.push({ ...(args ?? {}) });
        return args?.id === 'sq-1' ? pendingSq1.promise : pendingSq2.promise;
      }
      return undefined;
    });

    render(<D360ProjectTab />);
    await screen.findByLabelText('SQL Editor');

    fireEvent.click(screen.getByRole('button', { name: /★ Saved/i }));
    const sq1Card = (await screen.findByText('Individual Sample')).closest('.d360-dg-card') as HTMLElement;
    fireEvent.click(sq1Card);
    fireEvent.change(screen.getByLabelText('SQL Editor'), { target: { value: 'SELECT 99' } });

    // Start update on linked sq-1 (immediate 1-click), then confirm update on sq-2 concurrently.
    fireEvent.click(screen.getByRole('button', { name: 'Update Individual Sample' }));
    fireEvent.click(screen.getByRole('button', { name: 'Update Events Audit' }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm update Events Audit' }));

    await waitFor(() => expect(savedQueryCalls).toHaveLength(2));
    expect((screen.getByRole('button', { name: 'Update Individual Sample' }) as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole('button', { name: 'Update Events Audit' }) as HTMLButtonElement).disabled).toBe(true);

    // Resolve sq-2 first; sq-1 must remain disabled until sq-1 also settles.
    const next2 = saveQueryInState(workbenchState, savedQueryCalls[1]);
    workbenchState = next2.state;
    pendingSq2.resolve(next2.record);
    await waitFor(() => {
      expect((screen.getByRole('button', { name: 'Update Events Audit' }) as HTMLButtonElement).disabled).toBe(false);
    });
    expect((screen.getByRole('button', { name: 'Update Individual Sample' }) as HTMLButtonElement).disabled).toBe(true);

    const next1 = saveQueryInState(workbenchState, savedQueryCalls[0]);
    workbenchState = next1.state;
    pendingSq1.resolve(next1.record);
    await waitFor(() => {
      expect((screen.getByRole('button', { name: 'Update Individual Sample' }) as HTMLButtonElement).disabled).toBe(false);
    });
  });

  it('uses historical 200-row fallback for restored results without pageSize even when global preference is 500', async () => {
    memoryStorage.setItem(SQL_PAGE_SIZE_STORAGE_KEY, '500');
    saveSqlWorkbenchState(sqlWorkbenchStateKey('proj-1', 'd360-prod', 'default'), {
      activeTabId: 'tab-1',
      draftByTab: {},
      tabResults: {
        'tab-1': {
          result: buildSqlResult({ queryId: 'q-legacy', totalRowCount: 600, hasMore: true }),
          pageOffset: 0,
          running: false
        }
      },
      linkedSavedQueryByTab: {},
      drawer: 'none',
      showAllSpaces: false
    });

    render(<D360ProjectTab />);
    await screen.findByLabelText('SQL Editor');

    const pageSizeSelect = screen.getByLabelText('Rows per page') as HTMLSelectElement;
    expect(pageSizeSelect.value).toBe('200');

    fireEvent.click(screen.getByRole('button', { name: /Next/i }));
    await waitFor(() => expect(sqlRowsCalls).toHaveLength(1));
    expect(sqlRowsCalls[0]).toMatchObject({ queryId: 'q-legacy', offset: 200, limit: 200 });
  });

  it('handles oversized and undersized inline rows returned on async poll FINISHED without skipping or duplicating rows', async () => {
    const rows200 = Array.from({ length: 200 }, (_, i) => [`r-${i + 1}`]);
    let pollScenario: 'oversized' | 'undersized' = 'oversized';
    setupDefaultRpc((method, args) => {
      if (method === 'sql.submit') {
        sqlSubmitCalls.push({ ...(args ?? {}) });
        return buildSqlResult({
          queryId: pollScenario === 'oversized' ? 'q-poll-25' : 'q-poll-500',
          status: 'RUNNING',
          columns: [],
          rows: [],
          returnedRowCount: 0,
          totalRowCount: null,
          hasMore: false
        });
      }
      if (method === 'sql.status') {
        return buildSqlResult({
          queryId: String(args?.queryId ?? 'q-poll'),
          status: 'FINISHED',
          rows: rows200,
          returnedRowCount: 200,
          totalRowCount: 600,
          hasMore: true
        });
      }
      return undefined;
    });

    render(<D360ProjectTab />);
    await screen.findByLabelText('SQL Editor');
    const pageSizeSelect = screen.getByLabelText('Rows per page') as HTMLSelectElement;

    // Scenario 1: pageSize 25, status returns 200 inline rows -> slice to 25 and Next steps to offset 25.
    fireEvent.change(pageSizeSelect, { target: { value: '25' } });
    fireEvent.click(screen.getByRole('button', { name: /Run Query/i }));
    await waitFor(() => expect(screen.getByTestId('d360-results-pane').textContent).toMatch(/600\s*rows \(showing 1–25\)/));
    expect(sqlRowsCalls).toHaveLength(0);

    fireEvent.click(screen.getByRole('button', { name: /Next/i }));
    await waitFor(() => expect(sqlRowsCalls).toHaveLength(1));
    expect(sqlRowsCalls[0]).toMatchObject({ queryId: 'q-poll-25', offset: 25, limit: 25 });

    // Scenario 2: pageSize 500, status returns 200 inline rows out of 600 -> fetch sql.rows with limit 500.
    pollScenario = 'undersized';
    fireEvent.change(pageSizeSelect, { target: { value: '500' } });
    await waitFor(() => expect(sqlRowsCalls).toHaveLength(2));
    fireEvent.click(screen.getByRole('button', { name: /Run Query/i }));
    await waitFor(() => expect(sqlRowsCalls).toHaveLength(3));
    expect(sqlRowsCalls[2]).toMatchObject({ queryId: 'q-poll-500', offset: 0, limit: 500 });
  });

  it('reports onSwitchDataspace rejection via onError and preserves cross-space starter tab creation during catalog updates', async () => {
    const saveStarterDeferred = createDeferred<SqlTabRecord>();
    const onError = vi.fn();
    const onSwitchDataspace = vi.fn<() => Promise<boolean | void>>(async () => {
      throw new Error('Space switch RPC failed');
    });
    const onWorkbenchChanged = vi.fn();
    const rpc = vi.fn(async (method: string, args?: Record<string, unknown>) => {
      if (method === 'workbench.saveTab') return saveStarterDeferred.promise;
      void args;
      return null;
    });

    const props = {
      projectId: 'proj-1',
      orgKey: 'd360-prod',
      dataspace: 'default',
      apiVersion: 'v65.0',
      catalog: SAMPLE_CATALOG,
      catalogLoading: true,
      showUnmappedDmos: false,
      onToggleUnmappedDmos: vi.fn(),
      onRefreshCatalog: vi.fn(),
      tabs: workbenchState.tabs,
      savedQueries: workbenchState.savedQueries,
      history: [],
      rpcCall: rpc as <T = unknown>(method: string, args?: Record<string, unknown>) => Promise<T>,
      onWorkbenchChanged,
      onSwitchDataspace,
      onError
    };

    const { rerender } = render(<SqlWorkbenchView {...props} />);

    // Clicking Retail Orders while onSwitchDataspace rejects should report through onError (no unhandled rejection).
    fireEvent.click(screen.getByRole('button', { name: /★ Saved/i }));
    fireEvent.click(screen.getByLabelText(/All spaces/i));
    fireEvent.click((await screen.findByText('Retail Orders')).closest('.d360-dg-card') as HTMLElement);
    await waitFor(() => expect(onError).toHaveBeenCalledWith('Space switch RPC failed'));

    // Now allow switch to retail (which has zero persisted tabs).
    onSwitchDataspace.mockResolvedValueOnce(true);
    fireEvent.click((await screen.findByText('Retail Orders')).closest('.d360-dg-card') as HTMLElement);
    await waitFor(() => expect(onSwitchDataspace).toHaveBeenCalledTimes(2));

    rerender(<SqlWorkbenchView {...props} dataspace="retail" />);
    await waitFor(() => expect(rpc).toHaveBeenCalledWith('workbench.saveTab', expect.objectContaining({ dataspace: 'retail' })));

    // Concurrent catalog refresh lands while saveTab is still in flight.
    rerender(<SqlWorkbenchView {...props} dataspace="retail" catalogLoading={false} catalog={{ ...SAMPLE_CATALOG, cachedAt: 2000 }} />);

    const createdStarter: SqlTabRecord = {
      id: 'ret-starter-1',
      projectId: 'proj-1',
      dataspace: 'retail',
      title: 'Query 1.sql',
      sql: 'SELECT * FROM ret_Order__dlm LIMIT 5',
      position: 0,
      updatedAt: 2000
    };
    saveStarterDeferred.resolve(createdStarter);

    await waitFor(() => expect(onWorkbenchChanged).toHaveBeenCalled());
    expect(screen.getByTestId('d360-linked-saved-query').textContent).toContain('Retail Orders');
  });
});
