// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  CatalogSectionResult,
  DataGraphSummary,
  ProjectWorkbenchState,
  SchemaCatalog,
  SfOrgSummary,
  SqlExecutionResult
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
import { resetGraphViewStateStore } from '../app/graphViewStateStore.ts';
import { resetProjectSessionStore } from '../app/projectSessionStore.ts';
import { resetSqlWorkbenchStateStore } from '../app/sqlWorkbenchStateStore.ts';
import { loadCatalogIncremental } from '../app/loadCatalogIncremental.ts';
import { ensureStylesInjected, STYLE_ELEMENT_ID } from '../app/injectStyles.ts';
import { MIN_RESULT_COL_WIDTH } from '../app/SqlResultsTable.tsx';
import {
  DEFAULT_EDITOR_HEIGHT_PCT,
  DEFAULT_SIDEBAR_WIDTH,
  EDITOR_HEIGHT_STORAGE_KEY,
  SIDEBAR_WIDTH_STORAGE_KEY
} from '../app/ui-utils.ts';

function dispatchPointerEvent(
  target: Document | Node | Element | Window,
  type: 'pointerdown' | 'pointermove' | 'pointerup',
  init: { button?: number; clientX?: number; clientY?: number }
): void {
  const evt = new MouseEvent(type, {
    bubbles: true,
    cancelable: true,
    button: init.button ?? 0,
    clientX: init.clientX ?? 0,
    clientY: init.clientY ?? 0
  });
  fireEvent(target, evt);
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

const ORGS: SfOrgSummary[] = [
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
  },
  {
    alias: 'd360-uat',
    username: 'dev@uat.example.com',
    instanceUrl: 'https://acme--uat.sandbox.my.salesforce.com',
    isDefaultUsername: false,
    isScratch: false,
    isSandbox: true,
    isDevHub: false,
    environment: 'sandbox',
    isProd: false,
    apiVersion: 'v65.0',
    defaultDataspace: 'default',
    transportMode: 'native-fetch'
  }
];

const WORKBENCH: ProjectWorkbenchState = {
  projectId: 'proj-1',
  projectName: 'Retail D360',
  projectPath: '/repos/retail',
  binding: {
    projectId: 'proj-1',
    orgKey: 'd360-prod',
    dataspace: 'default',
    dataspaceSelected: true,
    detectedSfDefaultOrg: 'd360-prod'
  },
  tabs: [
    {
      id: 'tab-1',
      projectId: 'proj-1',
      dataspace: 'default',
      title: 'Query 1.sql',
      sql: 'SELECT ssot__Id__c FROM ssot__Individual__dlm',
      updatedAt: 1000
    }
  ],
  savedQueries: [],
  history: [],
  graphPresets: []
};

const CATALOG: SchemaCatalog = {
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
      fields: [{ name: 'event_id__c', type: 'TEXT' }]
    },
    {
      name: 'Customer_LTV__cio',
      displayName: 'Customer LTV',
      kind: 'ci',
      mapped: true,
      fields: [{ name: 'ltv__c', type: 'NUMBER' }]
    }
  ]
};

const GRAPHS: DataGraphSummary[] = [
  {
    apiName: 'Unified_Profile_RT',
    entityName: 'Unified_Profile_RT',
    label: 'Unified Profile RT',
    type: 'real-time',
    primaryObjectName: 'UnifiedIndividual__dlm',
    dataspace: 'default',
    status: 'Ready',
    lookupCandidates: ['ContactPointEmail__dlm.EmailAddress__c'],
    rootNode: null
  }
];

function createDefaultRpcMock() {
  let boundOrg = 'd360-prod';
  let boundDs = 'default';

  return async (method: string, args?: Record<string, unknown>) => {
    switch (method) {
      case 'workbench.load':
        return {
          ...WORKBENCH,
          binding: {
            projectId: 'proj-1',
            orgKey: boundOrg,
            dataspace: boundDs,
            dataspaceSelected: true,
            detectedSfDefaultOrg: 'd360-prod'
          }
        };
      case 'orgs.list':
        return ORGS;
      case 'orgs.bindProject':
        if (typeof args?.orgKey === 'string') boundOrg = args.orgKey;
        if (typeof args?.dataspace === 'string') boundDs = args.dataspace;
        return { projectId: 'proj-1', orgKey: boundOrg, dataspace: boundDs, dataspaceSelected: true };
      case 'dataspaces.list':
        return [
          { name: 'default', label: 'Default', status: 'Active' },
          { name: 'retail', label: 'Retail', prefix: 'ret', status: 'Active' }
        ];
      case 'catalog.getCached':
        return { ...CATALOG, orgKey: String(args?.orgKey ?? boundOrg), dataspace: String(args?.dataspace ?? boundDs) };
      case 'graphs.list':
        return GRAPHS;
      case 'graphs.query':
        return {
          graphEntityName: 'Unified_Profile_RT',
          graphType: 'real-time',
          dataspace: String(args?.dataspace ?? boundDs),
          requestPath: '/services/data/v65.0/ssot/data-graphs/data/Unified_Profile_RT/1',
          records: [{ ssot__Id__c: 'ui_1', score: 88 }],
          rawResponse: {},
          latencyMs: 20,
          byteLength: 256,
          rtLimitBytes: 200 * 1024,
          transportMode: 'native-fetch',
          warnings: []
        };
      default:
        return null;
    }
  };
}

describe('D360 Toolkit UX improvements', () => {
  let memoryStorage: Storage;

  beforeEach(() => {
    mockContext = { projectId: 'proj-1', threadId: null };
    resetGraphViewStateStore();
    resetProjectSessionStore();
    resetSqlWorkbenchStateStore();
    mockRpcCall.mockReset();
    mockRpcCall.mockImplementation(createDefaultRpcMock());
    memoryStorage = createMemoryStorage();
    Object.defineProperty(window, 'localStorage', {
      value: memoryStorage,
      configurable: true
    });
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('streams catalog sections incrementally before slow metadata finishes, lazy-describes fields on expand, and saves cache', async () => {
    const fallback = createDefaultRpcMock();
    let resolveMetadata!: (v: CatalogSectionResult) => void;

    mockRpcCall.mockImplementation(async (method: string, args?: Record<string, unknown>) => {
      if (method === 'catalog.getCached') return null;
      if (method === 'catalog.loadSection') {
        if (args?.section === 'dlo') {
          return {
            orgKey: 'd360-prod',
            dataspace: 'default',
            section: 'dlo',
            objects: [{ name: 'Fast_Events__dll', displayName: 'Fast Events', kind: 'dlo', mapped: true, fields: [] }]
          } satisfies CatalogSectionResult;
        }
        if (args?.section === 'ci') {
          return { orgKey: 'd360-prod', dataspace: 'default', section: 'ci', objects: [] } satisfies CatalogSectionResult;
        }
        if (args?.section === 'dmo-page') {
          return {
            orgKey: 'd360-prod',
            dataspace: 'default',
            section: 'dmo-page',
            hasMore: false,
            objects: [{ name: 'Fast_Dmo__dlm', displayName: 'Fast DMO', kind: 'dmo', mapped: false, fields: [] }]
          } satisfies CatalogSectionResult;
        }
        if (args?.section === 'metadata') {
          return new Promise<CatalogSectionResult>((resolve) => {
            resolveMetadata = resolve;
          });
        }
      }
      if (method === 'catalog.describe') {
        return {
          name: 'Fast_Events__dll',
          displayName: 'Fast Events',
          kind: 'dlo',
          mapped: true,
          fields: [{ name: 'lazy_col__c', type: 'TEXT', isPrimaryKey: true }]
        };
      }
      if (method === 'catalog.saveCache') {
        return {
          orgKey: String(args?.orgKey),
          dataspace: String(args?.dataspace),
          cachedAt: 2000,
          includesUnmappedDmos: Boolean(args?.includesUnmappedDmos),
          objects: (args?.objects ?? []) as SchemaCatalog['objects']
        } satisfies SchemaCatalog;
      }
      return fallback(method, args);
    });

    render(<D360ProjectTab />);

    // Fast DLO appears immediately while slow /ssot/metadata is still in flight
    expect(await screen.findByText(/▸ Fast_Events__dll/)).toBeTruthy();
    expect(screen.getByText(/Loading metadata/i)).toBeTruthy();

    // Expanding an object whose fields haven't loaded yet fetches them lazily via catalog.describe
    fireEvent.click(screen.getByText(/▸ Fast_Events__dll/));
    expect(await screen.findByText('lazy_col__c')).toBeTruthy();
    expect(mockRpcCall).toHaveBeenCalledWith(
      'catalog.describe',
      expect.objectContaining({ objectName: 'Fast_Events__dll', dataspace: 'default' })
    );

    await waitFor(() => expect(resolveMetadata).toBeTypeOf('function'));

    // Resolving metadata merges remaining objects and persists to cache
    await act(async () => {
      resolveMetadata({
        orgKey: 'd360-prod',
        dataspace: 'default',
        section: 'metadata',
        objects: [
          {
            name: 'Slow_Meta__dlm',
            displayName: 'Slow Meta',
            kind: 'dmo',
            mapped: true,
            fields: [{ name: 'id__c', type: 'TEXT' }]
          }
        ]
      });
    });

    expect(await screen.findByText(/▸ Slow_Meta__dlm/)).toBeTruthy();
    await waitFor(() => expect(mockRpcCall).toHaveBeenCalledWith('catalog.saveCache', expect.any(Object)));
    expect(screen.queryByText(/Loading metadata/i)).toBeNull();
  });

  it('persists Schema Explorer search across SQL <-> Data Graphs switches and resets on Data Space or Org change', async () => {
    render(<D360ProjectTab />);
    expect(await screen.findByText(/▸ ssot__Individual__dlm/)).toBeTruthy();

    const searchInput = screen.getByPlaceholderText(/Filter DLOs/i) as HTMLInputElement;
    fireEvent.change(searchInput, { target: { value: 'Individual' } });
    fireEvent.click(screen.getByRole('button', { name: 'DMOs' }));
    expect(screen.queryByText(/▸ Web_Events__dll/)).toBeNull();

    // Switch to Data Graphs and back -> search & kind filter must still be active
    fireEvent.click(screen.getByRole('button', { name: /Data Graphs/i }));
    await waitFor(() => expect(screen.getAllByText('Unified_Profile_RT').length).toBeGreaterThan(0));
    fireEvent.click(screen.getByRole('button', { name: /Query Studio/i }));

    const restoredInput = (await screen.findByPlaceholderText(/Filter DLOs/i)) as HTMLInputElement;
    expect(restoredInput.value).toBe('Individual');
    expect(screen.queryByText(/▸ Web_Events__dll/)).toBeNull();
    expect(screen.getByText(/▸ ssot__Individual__dlm/)).toBeTruthy();

    // Switch Data Space -> search & filter reset
    fireEvent.change(screen.getByLabelText('Space'), { target: { value: 'retail' } });
    await waitFor(() => expect((screen.getByPlaceholderText(/Filter DLOs/i) as HTMLInputElement).value).toBe(''));
    expect(await screen.findByText(/▸ Web_Events__dll/)).toBeTruthy();

    // Type again, then switch Org -> search resets
    fireEvent.change(screen.getByPlaceholderText(/Filter DLOs/i), { target: { value: 'Web' } });
    expect((screen.getByPlaceholderText(/Filter DLOs/i) as HTMLInputElement).value).toBe('Web');
    fireEvent.change(screen.getByLabelText('Org'), { target: { value: 'd360-uat' } });
    await waitFor(() => expect((screen.getByPlaceholderText(/Filter DLOs/i) as HTMLInputElement).value).toBe(''));
  });

  it('supports clearing search via inline clear button, Escape key, empty-state button, and Data Graph JSON search', async () => {
    render(<D360ProjectTab />);
    expect(await screen.findByText(/▸ ssot__Individual__dlm/)).toBeTruthy();

    const searchInput = screen.getByPlaceholderText(/Filter DLOs/i) as HTMLInputElement;
    expect(screen.queryByRole('button', { name: 'Clear object search' })).toBeNull();

    // Typing shows inline clear button; clicking it clears and restores focus
    fireEvent.change(searchInput, { target: { value: 'Web' } });
    const clearBtn = screen.getByRole('button', { name: 'Clear object search' });
    fireEvent.click(clearBtn);
    expect(searchInput.value).toBe('');
    expect(document.activeElement).toBe(searchInput);

    // Pressing Escape clears search
    fireEvent.change(searchInput, { target: { value: 'LTV' } });
    fireEvent.keyDown(searchInput, { key: 'Escape' });
    expect(searchInput.value).toBe('');

    // Empty-state button clears both search and kind filter
    fireEvent.click(screen.getByRole('button', { name: 'DLOs' }));
    fireEvent.change(searchInput, { target: { value: 'does_not_exist' } });
    fireEvent.click(screen.getByRole('button', { name: 'Clear search & filter' }));
    expect(searchInput.value).toBe('');
    expect(screen.getByText(/▸ ssot__Individual__dlm/)).toBeTruthy();

    // Data Graph payload search also exposes inline clear button
    fireEvent.click(screen.getByRole('button', { name: /Data Graphs/i }));
    await waitFor(() => expect(screen.getAllByText('Unified_Profile_RT').length).toBeGreaterThan(0));
    fireEvent.click(screen.getByRole('button', { name: 'Fetch Graph' }));
    await waitFor(() => expect(screen.getByPlaceholderText('Search payload...')).toBeTruthy());

    const jsonSearch = screen.getByPlaceholderText('Search payload...') as HTMLInputElement;
    fireEvent.change(jsonSearch, { target: { value: 'score' } });
    fireEvent.click(screen.getByRole('button', { name: 'Clear payload search' }));
    expect(jsonSearch.value).toBe('');
  });

  it('makes red errors selectable and provides a working Copy button on banner, discovery gate, and SQL result errors', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });

    const fallback = createDefaultRpcMock();
    mockRpcCall.mockImplementation(async (method: string, args?: Record<string, unknown>) => {
      if (method === 'sql.submit') {
        return {
          queryId: 'q-err',
          status: 'FAILED',
          columns: [],
          rows: [],
          returnedRowCount: 0,
          totalRowCount: 0,
          offset: 0,
          hasMore: false,
          latencyMs: 12,
          dataspace: 'default',
          transportMode: 'native-fetch',
          error: 'SYNTAX_ERROR: Unexpected token near FROM',
          warnings: []
        } satisfies SqlExecutionResult;
      }
      if (method === 'workbench.saveTab') {
        throw new Error('Failed to persist SQL tab');
      }
      return fallback(method, args);
    });

    render(<D360ProjectTab />);
    expect(await screen.findByText(/▸ ssot__Individual__dlm/)).toBeTruthy();

    // 1. SQL result error box has selectable error text + Copy button
    fireEvent.click(screen.getByRole('button', { name: /Run Query/i }));
    expect(await screen.findByText(/Query error: SYNTAX_ERROR: Unexpected token near FROM/)).toBeTruthy();
    const copyErrBtn = screen.getByRole('button', { name: 'Copy error' });
    fireEvent.click(copyErrBtn);
    await waitFor(() =>
      expect(writeText).toHaveBeenCalledWith('Query error: SYNTAX_ERROR: Unexpected token near FROM')
    );
    await waitFor(() => expect(copyErrBtn.textContent).toBe('Copied'));

    // 2. Top error banner also renders selectable text + Copy button
    fireEvent.click(screen.getByRole('button', { name: '+ Tab' }));
    expect(await screen.findByText('Failed to persist SQL tab')).toBeTruthy();
    const allCopyBtns = screen.getAllByRole('button', { name: 'Copy error' });
    fireEvent.click(allCopyBtns[0]);
    await waitFor(() => expect(writeText).toHaveBeenCalledWith('Failed to persist SQL tab'));

    // 3. Data Space discovery error box renders selectable text + Copy button
    cleanup();
    resetProjectSessionStore();
    mockRpcCall.mockImplementation(async (method: string, args?: Record<string, unknown>) => {
      if (method === 'dataspaces.list') {
        throw new Error('Insufficient Data Cloud permissions');
      }
      return fallback(method, args);
    });

    render(<D360ProjectTab />);
    expect(await screen.findByText('Insufficient Data Cloud permissions')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Copy error' }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith('Insufficient Data Cloud permissions'));
  });

  it('supports resizing the object list sidebar width and SQL editor/results height with drag, keyboard, reset, and persistence', async () => {
    render(<D360ProjectTab />);
    expect(await screen.findByText(/▸ ssot__Individual__dlm/)).toBeTruthy();

    const sidebar = screen.getByTestId('d360-schema-sidebar') as HTMLElement;
    const sidebarHandle = screen.getByRole('separator', { name: 'Resize Schema Explorer width' });
    expect(sidebar.style.width).toBe(`${DEFAULT_SIDEBAR_WIDTH}px`);

    // Drag sidebar handle +80px right via mouse (280 -> 360)
    fireEvent.mouseDown(sidebarHandle, { button: 0, clientX: 280 });
    fireEvent.mouseMove(window, { clientX: 360 });
    fireEvent.mouseUp(window);
    expect(sidebar.style.width).toBe(`${DEFAULT_SIDEBAR_WIDTH + 80}px`);
    expect(memoryStorage.getItem(SIDEBAR_WIDTH_STORAGE_KEY)).toBe(String(DEFAULT_SIDEBAR_WIDTH + 80));

    // ArrowLeft narrows by default step (16px: 360 -> 344)
    fireEvent.keyDown(sidebarHandle, { key: 'ArrowLeft' });
    expect(sidebar.style.width).toBe(`${DEFAULT_SIDEBAR_WIDTH + 64}px`);

    // Shared width carries over to Data Graphs sidebar
    fireEvent.click(screen.getByRole('button', { name: /Data Graphs/i }));
    await waitFor(() => expect(screen.getByRole('separator', { name: 'Resize Data Graphs sidebar width' })).toBeTruthy());
    const graphSidebar = screen.getByRole('complementary') as HTMLElement;
    expect(graphSidebar.style.width).toBe(`${DEFAULT_SIDEBAR_WIDTH + 64}px`);

    // Switch back and double-click resets sidebar width to default
    fireEvent.click(screen.getByRole('button', { name: /Query Studio/i }));
    const sidebarHandleAgain = await screen.findByRole('separator', { name: 'Resize Schema Explorer width' });
    fireEvent.doubleClick(sidebarHandleAgain);
    expect((screen.getByTestId('d360-schema-sidebar') as HTMLElement).style.width).toBe(`${DEFAULT_SIDEBAR_WIDTH}px`);

    // Pointer-event dragging also resizes sidebar and SQL editor/results split
    dispatchPointerEvent(sidebarHandleAgain, 'pointerdown', { button: 0, clientX: 280 });
    dispatchPointerEvent(window, 'pointermove', { clientX: 320 });
    dispatchPointerEvent(window, 'pointerup', { clientX: 320 });
    expect((screen.getByTestId('d360-schema-sidebar') as HTMLElement).style.width).toBe(`${DEFAULT_SIDEBAR_WIDTH + 40}px`);

    // Horizontal resize between SQL editor and results panes
    const editorPane = screen.getByTestId('d360-editor-pane') as HTMLElement;
    const splitContainer = editorPane.parentElement!;
    vi.spyOn(splitContainer, 'getBoundingClientRect').mockReturnValue({
      width: 800,
      height: 500,
      top: 0,
      left: 0,
      bottom: 500,
      right: 800,
      x: 0,
      y: 0,
      toJSON: () => ({})
    });

    const splitHandle = screen.getByRole('separator', { name: 'Resize SQL editor and results panes' });
    expect(editorPane.style.flex).toContain(`${DEFAULT_EDITOR_HEIGHT_PCT}%`);

    // Drag down +50px on 500px container via pointer events = +10% (42% -> 52%)
    dispatchPointerEvent(splitHandle, 'pointerdown', { button: 0, clientY: 210 });
    dispatchPointerEvent(window, 'pointermove', { clientY: 260 });
    dispatchPointerEvent(window, 'pointerup', { clientY: 260 });
    expect(editorPane.style.flex).toContain('52%');
    expect(editorPane.style.height).toBe('52%');
    expect(memoryStorage.getItem(EDITOR_HEIGHT_STORAGE_KEY)).toBe('52');

    // Keyboard ArrowUp shrinks by 5% (52% -> 47%), Home resets to default
    fireEvent.keyDown(splitHandle, { key: 'ArrowUp' });
    expect(editorPane.style.flex).toContain('47%');
    fireEvent.keyDown(splitHandle, { key: 'Home' });
    expect(editorPane.style.flex).toContain(`${DEFAULT_EDITOR_HEIGHT_PCT}%`);

    // Saved/History drawer is also resizable by dragging its left edge handle
    fireEvent.click(screen.getByRole('button', { name: /Saved \(0\)/i }));
    const drawerEl = await screen.findByTestId('d360-sql-drawer');
    expect(drawerEl.style.width).toBe('300px');
    const drawerHandle = screen.getByRole('separator', { name: 'Resize Saved and History drawer width' });
    dispatchPointerEvent(drawerHandle, 'pointerdown', { button: 0, clientX: 600 });
    dispatchPointerEvent(window, 'pointermove', { clientX: 540 });
    dispatchPointerEvent(window, 'pointerup', { clientX: 540 });
    expect(drawerEl.style.width).toBe('360px');
  });

  it('always renders a visible query tab close icon and supports inline tab rename via button or double-click', async () => {
    const fallback = createDefaultRpcMock();
    let tabs = [...WORKBENCH.tabs];

    mockRpcCall.mockImplementation(async (method: string, args?: Record<string, unknown>) => {
      if (method === 'workbench.load') {
        const base = (await fallback(method, args)) as ProjectWorkbenchState;
        return { ...base, tabs };
      }
      if (method === 'workbench.saveTab') {
        const id = typeof args?.id === 'string' ? args.id : `tab-${tabs.length + 1}`;
        const saved = {
          id,
          projectId: 'proj-1',
          dataspace: String(args?.dataspace ?? 'default'),
          title: String(args?.title ?? 'Untitled.sql'),
          sql: String(args?.sql ?? ''),
          updatedAt: Date.now()
        };
        const exists = tabs.some((t) => t.id === id);
        tabs = exists ? tabs.map((t) => (t.id === id ? saved : t)) : [...tabs, saved];
        return saved;
      }
      if (method === 'workbench.deleteTab') {
        tabs = tabs.filter((t) => t.id !== args?.tabId);
        return { ok: true };
      }
      return fallback(method, args);
    });

    render(<D360ProjectTab />);
    expect(await screen.findByText('Query 1.sql')).toBeTruthy();

    // Close icon is visible even on a single tab, with disabled state until a second tab exists
    const singleCloseBtn = screen.getByRole('button', { name: 'Close Query 1.sql' }) as HTMLButtonElement;
    expect(singleCloseBtn.disabled).toBe(true);
    expect(singleCloseBtn.querySelector('svg')).toBeTruthy();

    // Edit SQL draft, then rename via pencil icon button -> preserves latest SQL draft
    const sqlInput = screen.getByLabelText('SQL Editor') as HTMLTextAreaElement;
    fireEvent.change(sqlInput, { target: { value: 'SELECT 1 FROM ssot__Individual__dlm' } });

    fireEvent.click(screen.getByRole('button', { name: 'Rename Query 1.sql' }));
    const renameInput = screen.getByLabelText('Rename query tab') as HTMLInputElement;
    expect(renameInput.value).toBe('Query 1.sql');

    fireEvent.change(renameInput, { target: { value: 'Active Customers.sql' } });
    fireEvent.keyDown(renameInput, { key: 'Enter' });

    expect(await screen.findByText('Active Customers.sql')).toBeTruthy();
    await waitFor(() =>
      expect(mockRpcCall).toHaveBeenCalledWith(
        'workbench.saveTab',
        expect.objectContaining({
          id: 'tab-1',
          title: 'Active Customers.sql',
          sql: 'SELECT 1 FROM ssot__Individual__dlm'
        })
      )
    );

    // Double-click title opens rename; Escape cancels without calling workbench.saveTab again
    const saveCallsBeforeEsc = mockRpcCall.mock.calls.filter(([m]) => m === 'workbench.saveTab').length;
    fireEvent.doubleClick(screen.getByText('Active Customers.sql'));
    const escInput = screen.getByLabelText('Rename query tab') as HTMLInputElement;
    fireEvent.change(escInput, { target: { value: 'Should Not Save.sql' } });
    fireEvent.keyDown(escInput, { key: 'Escape' });

    expect(screen.getByText('Active Customers.sql')).toBeTruthy();
    expect(mockRpcCall.mock.calls.filter(([m]) => m === 'workbench.saveTab').length).toBe(saveCallsBeforeEsc);

    // Adding a second tab enables close buttons and clicking Close deletes that tab
    fireEvent.click(screen.getByRole('button', { name: '+ Tab' }));
    expect(await screen.findByText('Query 2.sql')).toBeTruthy();

    const closeTab2Btn = screen.getByRole('button', { name: 'Close Query 2.sql' }) as HTMLButtonElement;
    expect(closeTab2Btn.disabled).toBe(false);
    fireEvent.click(closeTab2Btn);

    await waitFor(() =>
      expect(mockRpcCall).toHaveBeenCalledWith('workbench.deleteTab', {
        projectId: 'proj-1',
        tabId: 'tab-2'
      })
    );
  });

  it('replaces stale injected plugin CSS when ensureStylesInjected runs after a plugin reload', () => {
    document.getElementById(STYLE_ELEMENT_ID)?.remove();

    const stale = document.createElement('style');
    stale.id = STYLE_ELEMENT_ID;
    stale.textContent = '.d360-editor-pane { height: 220px; }';
    document.head.appendChild(stale);

    const latestCss = readFileSync(resolve(process.cwd(), 'styles.css'), 'utf8');
    ensureStylesInjected(latestCss);

    const synced = document.getElementById(STYLE_ELEMENT_ID);
    expect(synced).toBe(stale);
    expect(synced?.textContent).toContain('.d360-resizer-v');
    expect(synced?.textContent).toContain('.d360-resizer-h');
    expect(synced?.textContent).toContain('.cm-cursor');
    stale.remove();
  });

  it('supports resizing query result table columns by dragging, keyboard, and double-click auto-fit while preserving widths across pagination', async () => {
    const fallback = createDefaultRpcMock();
    const longDescription = "A".repeat(60);
    const page1: SqlExecutionResult = {
      queryId: 'q-resize-1',
      status: 'FINISHED',
      columns: [
        { name: 'ssot__Id__c', type: 'TEXT' },
        { name: 'description__c', type: 'TEXT' }
      ],
      rows: [['ind_001', longDescription]],
      returnedRowCount: 1,
      totalRowCount: 2,
      offset: 0,
      hasMore: true,
      latencyMs: 18,
      dataspace: 'default',
      transportMode: 'native-fetch',
      warnings: []
    };
    const page2: SqlExecutionResult = {
      ...page1,
      rows: [['ind_002', 'Short second page value']],
      offset: 100,
      hasMore: false
    };

    mockRpcCall.mockImplementation(async (method: string, args?: Record<string, unknown>) => {
      if (method === 'sql.submit') return page1;
      if (method === 'sql.rows') return page2;
      return fallback(method, args);
    });

    render(<D360ProjectTab />);
    expect(await screen.findByText(/▸ ssot__Individual__dlm/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Run Query/i }));
    const table = (await screen.findByTestId('d360-results-table')) as HTMLTableElement;
    const cols = () => Array.from(table.querySelectorAll("colgroup col")) as HTMLTableColElement[];

    const initialCol0 = parseInt(cols()[0].style.width, 10);
    const initialCol1 = parseInt(cols()[1].style.width, 10);
    expect(initialCol0).toBeGreaterThanOrEqual(MIN_RESULT_COL_WIDTH);
    expect(initialCol1).toBeGreaterThanOrEqual(MIN_RESULT_COL_WIDTH);

    // Drag first column wider by +140px via pointer events -> only col 0 widens, col 1 stays unchanged
    const col0Handle = screen.getByRole('separator', { name: 'Resize column ssot__Id__c' });
    dispatchPointerEvent(col0Handle, 'pointerdown', { button: 0, clientX: 150 });
    dispatchPointerEvent(window, 'pointermove', { clientX: 290 });
    dispatchPointerEvent(window, 'pointerup', { clientX: 290 });
    expect(cols()[0].style.width).toBe(`${initialCol0 + 140}px`);
    expect(cols()[1].style.width).toBe(`${initialCol1}px`);
    expect(table.style.width).toBe(`${initialCol0 + 140 + initialCol1}px`);

    // Keyboard ArrowLeft shrinks by 16px
    fireEvent.keyDown(col0Handle, { key: 'ArrowLeft' });
    expect(cols()[0].style.width).toBe(`${initialCol0 + 124}px`);

    // Dragging below minimum clamps cleanly at MIN_RESULT_COL_WIDTH
    dispatchPointerEvent(col0Handle, 'pointerdown', { button: 0, clientX: 500 });
    dispatchPointerEvent(window, 'pointermove', { clientX: 10 });
    dispatchPointerEvent(window, 'pointerup', { clientX: 10 });
    expect(cols()[0].style.width).toBe(`${MIN_RESULT_COL_WIDTH}px`);

    // Double-clicking second column handle auto-fits to the 60-char content (> 300px old cap)
    const col1Handle = screen.getByRole('separator', { name: 'Resize column description__c' });
    fireEvent.doubleClick(col1Handle);
    const autoFittedCol1 = parseInt(cols()[1].style.width, 10);
    expect(autoFittedCol1).toBeGreaterThan(320);

    // Paginating to next page preserves user-resized column widths
    fireEvent.click(screen.getByRole('button', { name: /Next/i }));
    expect(await screen.findByText('ind_002')).toBeTruthy();
    expect(cols()[0].style.width).toBe(`${MIN_RESULT_COL_WIDTH}px`);
    expect(cols()[1].style.width).toBe(`${autoFittedCol1}px`);
  });

  it('skips complete-catalog cache persistence and surfaces a partial warning when a catalog section fails', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const fallback = createDefaultRpcMock();

    mockRpcCall.mockImplementation(async (method: string, args?: Record<string, unknown>) => {
      if (method === 'catalog.getCached') return null;
      if (method === 'catalog.loadSection') {
        if (args?.section === 'dlo') {
          return {
            orgKey: 'd360-prod',
            dataspace: 'default',
            section: 'dlo',
            objects: [{ name: 'Fast_Events__dll', displayName: 'Fast Events', kind: 'dlo', mapped: true, fields: [] }]
          } satisfies CatalogSectionResult;
        }
        if (args?.section === 'metadata') {
          throw new Error('Metadata timeout');
        }
        return { orgKey: 'd360-prod', dataspace: 'default', section: args?.section, objects: [], hasMore: false };
      }
      return fallback(method, args);
    });

    render(<D360ProjectTab />);

    expect(await screen.findByText(/▸ Fast_Events__dll/)).toBeTruthy();
    expect(await screen.findByText(/Partial catalog: failed to load metadata/i)).toBeTruthy();
    expect(mockRpcCall).not.toHaveBeenCalledWith('catalog.saveCache', expect.any(Object));
    expect(warnSpy).toHaveBeenCalledWith(
      expect.stringContaining('section "metadata" failed for org="d360-prod" dataspace="default"'),
      expect.any(Error)
    );
  });

  it('reconciles unattributed DLO candidates against metadata before persisting the incremental catalog cache', async () => {
    const fallback = createDefaultRpcMock();
    let savedObjects: SchemaCatalog['objects'] = [];

    mockRpcCall.mockImplementation(async (method: string, args?: Record<string, unknown>) => {
      if (method === 'catalog.getCached') return null;
      if (method === 'catalog.loadSection') {
        if (args?.section === 'dlo') {
          return {
            orgKey: 'd360-prod',
            dataspace: 'default',
            section: 'dlo',
            objects: [],
            unattributedObjects: [
              {
                name: 'Meta_Matched_Dlo__dll',
                displayName: 'Meta Matched DLO',
                kind: 'dlo',
                mapped: true,
                totalRecords: 555,
                fields: [{ name: 'id__c', type: 'TEXT' }]
              },
              {
                name: 'Unrelated_Dlo__dll',
                displayName: 'Unrelated DLO',
                kind: 'dlo',
                mapped: true,
                fields: []
              }
            ]
          } satisfies CatalogSectionResult;
        }
        if (args?.section === 'metadata') {
          return {
            orgKey: 'd360-prod',
            dataspace: 'default',
            section: 'metadata',
            objects: [
              {
                name: 'Meta_Matched_Dlo__dll',
                displayName: 'Meta_Matched_Dlo__dll',
                kind: 'dlo',
                mapped: true,
                fields: []
              }
            ]
          } satisfies CatalogSectionResult;
        }
        return { orgKey: 'd360-prod', dataspace: 'default', section: args?.section, objects: [], hasMore: false };
      }
      if (method === 'catalog.saveCache') {
        savedObjects = (args?.objects ?? []) as SchemaCatalog['objects'];
        return {
          orgKey: String(args?.orgKey),
          dataspace: String(args?.dataspace),
          cachedAt: 2000,
          includesUnmappedDmos: Boolean(args?.includesUnmappedDmos),
          objects: savedObjects
        } satisfies SchemaCatalog;
      }
      return fallback(method, args);
    });

    render(<D360ProjectTab />);

    await waitFor(() => expect(mockRpcCall).toHaveBeenCalledWith('catalog.saveCache', expect.any(Object)));
    expect(savedObjects.map((o) => o.name)).toEqual(['Meta_Matched_Dlo__dll']);
    expect(savedObjects[0].totalRecords).toBe(555);
    expect(savedObjects[0].fields).toEqual([{ name: 'id__c', type: 'TEXT' }]);
  });

  it('allows clearing an explicit org default Data Space back to Ask on multi-space org', async () => {
    const fallback = createDefaultRpcMock();
    mockRpcCall.mockImplementation(async (method: string, args?: Record<string, unknown>) => {
      if (method === 'orgs.list') {
        return ORGS.map((o) =>
          o.alias === 'd360-prod' ? { ...o, defaultDataspace: 'retail', hasExplicitDefaultDataspace: true } : o
        );
      }
      if (method === 'orgs.setPrefs') return {};
      return fallback(method, args);
    });

    render(<D360ProjectTab />);
    expect(await screen.findByText(/▸ ssot__Individual__dlm/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Project Org & Tools/i }));
    const select = (await screen.findByLabelText('Default Data Space for d360-prod')) as HTMLSelectElement;
    expect(select.value).toBe('retail');

    fireEvent.change(select, { target: { value: '' } });
    await waitFor(() =>
      expect(mockRpcCall).toHaveBeenCalledWith('orgs.setPrefs', {
        orgKey: 'd360-prod',
        defaultDataspace: null
      })
    );
  });

  it('renders Query Studio and Data Graphs nav titles cleanly without the RT badge', async () => {
    render(<D360ProjectTab />);
    expect(await screen.findByText(/▸ ssot__Individual__dlm/)).toBeTruthy();

    expect(screen.getByRole('button', { name: 'Query Studio' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: /SQL Workbench/i })).toBeNull();

    const dataGraphsBtn = screen.getByRole('button', { name: 'Data Graphs' });
    expect(dataGraphsBtn.textContent?.trim()).toBe('Data Graphs');
    expect(dataGraphsBtn.querySelector('.d360-badge-rt')).toBeNull();
  });

  it('shows spinner and skeleton loading animations in Schema Explorer while objects and fields are loading', async () => {
    const fallback = createDefaultRpcMock();
    let resolveDlo!: (v: CatalogSectionResult) => void;
    let resolveMetadata!: (v: CatalogSectionResult) => void;
    let resolveDescribe!: (v: unknown) => void;

    mockRpcCall.mockImplementation(async (method: string, args?: Record<string, unknown>) => {
      if (method === 'catalog.getCached') return null;
      if (method === 'catalog.loadSection') {
        if (args?.section === 'dlo') {
          return new Promise<CatalogSectionResult>((resolve) => {
            resolveDlo = resolve;
          });
        }
        if (args?.section === 'metadata') {
          return new Promise<CatalogSectionResult>((resolve) => {
            resolveMetadata = resolve;
          });
        }
        return { orgKey: 'd360-prod', dataspace: 'default', section: args?.section, objects: [], hasMore: false };
      }
      if (method === 'catalog.describe') {
        return new Promise((resolve) => {
          resolveDescribe = resolve;
        });
      }
      if (method === 'catalog.saveCache') {
        return {
          orgKey: String(args?.orgKey),
          dataspace: String(args?.dataspace),
          cachedAt: 2000,
          includesUnmappedDmos: Boolean(args?.includesUnmappedDmos),
          objects: (args?.objects ?? []) as SchemaCatalog['objects']
        } satisfies SchemaCatalog;
      }
      return fallback(method, args);
    });

    render(<D360ProjectTab />);

    // Initial load: spinner + shimmer skeleton rows visible before any object arrives
    const loadingBox = await screen.findByTestId('d360-schema-loading');
    expect(loadingBox.querySelector('.d360-spinner')).toBeTruthy();
    expect(loadingBox.querySelectorAll('.d360-skeleton-row').length).toBeGreaterThanOrEqual(4);

    // Once DLO arrives while metadata is still pending, incremental progress strip shows spinner
    await waitFor(() => expect(resolveDlo).toBeTypeOf('function'));
    await act(async () => {
      resolveDlo({
        orgKey: 'd360-prod',
        dataspace: 'default',
        section: 'dlo',
        objects: [{ name: 'Stream_Events__dll', displayName: 'Stream Events', kind: 'dlo', mapped: true, fields: [] }]
      });
    });

    expect(await screen.findByText(/▸ Stream_Events__dll/)).toBeTruthy();
    expect(screen.queryByTestId('d360-schema-loading')).toBeNull();
    const progressStrip = screen.getByText(/Loading metadata/i).closest('.d360-progress-strip');
    expect(progressStrip?.querySelector('.d360-spinner')).toBeTruthy();

    // Expanding object with unloaded fields shows inline field-loading spinner until describe resolves
    fireEvent.click(screen.getByText(/▸ Stream_Events__dll/));
    const fieldsLoading = await screen.findByText(/Loading fields…/i);
    expect(fieldsLoading.closest('.d360-inline-loading')?.querySelector('.d360-spinner')).toBeTruthy();

    await waitFor(() => expect(resolveDescribe).toBeTypeOf('function'));
    await act(async () => {
      resolveDescribe({
        name: 'Stream_Events__dll',
        displayName: 'Stream Events',
        kind: 'dlo',
        mapped: true,
        fields: [{ name: 'event_key__c', type: 'TEXT', isPrimaryKey: true }]
      });
    });
    expect(await screen.findByText('event_key__c')).toBeTruthy();

    await waitFor(() => expect(resolveMetadata).toBeTypeOf('function'));
    await act(async () => {
      resolveMetadata({ orgKey: 'd360-prod', dataspace: 'default', section: 'metadata', objects: [] });
    });
    await waitFor(() => expect(screen.queryByText(/Loading metadata/i)).toBeNull());
  });

  it('renders SQL result values as selectable text with highlight and copy (no ID navigation links)', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });

    const fallback = createDefaultRpcMock();
    mockRpcCall.mockImplementation(async (method: string, args?: Record<string, unknown>) => {
      if (method === 'sql.submit') {
        return {
          queryId: 'q-copy-1',
          status: 'FINISHED',
          columns: [
            { name: 'ssot__Id__c', type: 'TEXT' },
            { name: 'email__c', type: 'TEXT' }
          ],
          rows: [['ui_00999', 'alex@example.com']],
          returnedRowCount: 1,
          totalRowCount: 1,
          offset: 0,
          hasMore: false,
          latencyMs: 14,
          dataspace: 'default',
          transportMode: 'native-fetch',
          warnings: []
        } satisfies SqlExecutionResult;
      }
      return fallback(method, args);
    });

    render(<D360ProjectTab />);
    expect(await screen.findByText(/▸ ssot__Individual__dlm/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Run Query/i }));
    const table = await screen.findByTestId('d360-results-table');
    expect(table.querySelector('.d360-link-btn')).toBeNull();

    // Clicking an ID cell highlights it without navigating to Data Graphs
    const idText = screen.getByText('ui_00999');
    expect(idText.closest('button')).toBeNull();
    const idCell = idText.closest('td')!;
    fireEvent.click(idCell);
    expect(idCell.className).toContain('d360-td-selected');
    expect(screen.getByTestId('d360-results-table')).toBeTruthy();

    // Clicking the cell copy button writes the value to clipboard and toggles copied feedback
    const copyIdBtn = screen.getByRole('button', { name: 'Copy ssot__Id__c value' });
    fireEvent.click(copyIdBtn);
    await waitFor(() => expect(writeText).toHaveBeenCalledWith('ui_00999'));
    await waitFor(() => expect(copyIdBtn.getAttribute('data-copied')).toBe('true'));

    // Pressing Ctrl+C on a selected cell copies its full text when no native selection exists
    const emailCell = screen.getByText('alex@example.com').closest('td')!;
    fireEvent.click(emailCell);
    expect(emailCell.className).toContain('d360-td-selected');
    fireEvent.keyDown(emailCell, { key: 'c', ctrlKey: true });
    await waitFor(() => expect(writeText).toHaveBeenCalledWith('alex@example.com'));
  });

  it('uses roving tabindex with arrow navigation, copies empty string for null cells, and ignores unrelated page selection on Ctrl+C', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });

    const fallback = createDefaultRpcMock();
    mockRpcCall.mockImplementation(async (method: string, args?: Record<string, unknown>) => {
      if (method === 'sql.submit') {
        return {
          queryId: 'q-a11y-1',
          status: 'FINISHED',
          columns: [
            { name: 'id', type: 'TEXT' },
            { name: 'note', type: 'TEXT' }
          ],
          rows: [
            ['r1', null],
            ['r2', 'hello']
          ],
          returnedRowCount: 2,
          totalRowCount: 2,
          offset: 0,
          hasMore: false,
          latencyMs: 8,
          dataspace: 'default',
          transportMode: 'native-fetch',
          warnings: []
        } satisfies SqlExecutionResult;
      }
      return fallback(method, args);
    });

    render(<D360ProjectTab />);
    expect(await screen.findByText(/▸ ssot__Individual__dlm/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Run Query/i }));

    const table = await screen.findByTestId('d360-results-table');
    const cells = Array.from(table.querySelectorAll('tbody td')) as HTMLTableCellElement[];
    expect(cells).toHaveLength(4);
    // Roving tabindex: only cell (0,0) has tabIndex=0 initially
    expect(cells.map((c) => c.tabIndex)).toEqual([0, -1, -1, -1]);

    // ArrowRight moves selection and roving tab stop to (0,1) — the null cell
    fireEvent.keyDown(cells[0], { key: 'ArrowRight' });
    expect(cells.map((c) => c.tabIndex)).toEqual([-1, 0, -1, -1]);
    expect(cells[1].textContent).toContain('null');

    // Copying a null cell copies empty string "", NOT literal "null"
    fireEvent.keyDown(cells[1], { key: 'c', ctrlKey: true });
    await waitFor(() => expect(writeText).toHaveBeenCalledWith(''));
    writeText.mockClear();

    // Unrelated text selected outside the cell must NOT hijack Ctrl+C on the focused cell
    const outsideNode = document.createElement('span');
    outsideNode.textContent = 'unrelated outside selection';
    document.body.appendChild(outsideNode);
    const getSelectionSpy = vi.spyOn(window, 'getSelection').mockReturnValue({
      isCollapsed: false,
      anchorNode: outsideNode.firstChild,
      focusNode: outsideNode.firstChild,
      toString: () => 'unrelated outside selection'
    } as unknown as Selection);

    fireEvent.keyDown(cells[1], { key: 'ArrowDown' });
    expect(cells.map((c) => c.tabIndex)).toEqual([-1, -1, -1, 0]);
    fireEvent.keyDown(cells[3], { key: 'c', ctrlKey: true });
    await waitFor(() => expect(writeText).toHaveBeenCalledWith('hello'));

    getSelectionSpy.mockRestore();
    outsideNode.remove();
  });

  it('defers orgs.apiVersions discovery for inactive orgs until their picker is focused', async () => {
    const fallback = createDefaultRpcMock();
    mockRpcCall.mockImplementation(async (method: string, args?: Record<string, unknown>) => fallback(method, args));

    render(<D360ProjectTab />);
    expect(await screen.findByText(/▸ ssot__Individual__dlm/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Project Org & Tools/ }));
    await waitFor(() => expect(screen.getByLabelText('API version for d360-prod')).toBeTruthy());

    // Active org (d360-prod) discovers on mount; inactive org (d360-uat) does NOT fan out on mount
    await waitFor(() => expect(mockRpcCall).toHaveBeenCalledWith('orgs.apiVersions', { orgKey: 'd360-prod' }));
    expect(mockRpcCall).not.toHaveBeenCalledWith('orgs.apiVersions', { orgKey: 'd360-uat' });

    // Focusing inactive org's picker triggers lazy discovery
    fireEvent.focus(screen.getByLabelText('API version for d360-uat'));
    await waitFor(() => expect(mockRpcCall).toHaveBeenCalledWith('orgs.apiVersions', { orgKey: 'd360-uat' }));
  });

  it('skips dmo-page on default cold catalog load so loading clears and caches once metadata, DLOs, and CIs finish', async () => {
    const fallback = createDefaultRpcMock();
    const requestedSections: string[] = [];

    mockRpcCall.mockImplementation(async (method: string, args?: Record<string, unknown>) => {
      if (method === 'catalog.getCached') return null;
      if (method === 'catalog.loadSection') {
        const section = String(args?.section ?? '');
        requestedSections.push(section);
        if (section === 'metadata') {
          return {
            orgKey: 'd360-prod',
            dataspace: 'default',
            section: 'metadata',
            objects: [
              {
                name: 'ssot__Individual__dlm',
                displayName: 'Individual',
                kind: 'dmo',
                mapped: true,
                fields: [{ name: 'ssot__Id__c', type: 'TEXT', isPrimaryKey: true }]
              }
            ]
          } satisfies CatalogSectionResult;
        }
        return { orgKey: 'd360-prod', dataspace: 'default', section, objects: [], hasMore: false };
      }
      if (method === 'catalog.saveCache') {
        return {
          orgKey: String(args?.orgKey),
          dataspace: String(args?.dataspace),
          cachedAt: 2000,
          includesUnmappedDmos: Boolean(args?.includesUnmappedDmos),
          objects: (args?.objects ?? []) as SchemaCatalog['objects']
        } satisfies SchemaCatalog;
      }
      return fallback(method, args);
    });

    render(<D360ProjectTab />);

    expect(await screen.findByText(/▸ ssot__Individual__dlm/)).toBeTruthy();
    await waitFor(() => expect(mockRpcCall).toHaveBeenCalledWith('catalog.saveCache', expect.any(Object)));
    expect(requestedSections).not.toContain('dmo-page');
    expect(requestedSections.sort()).toEqual(['ci', 'dlo', 'metadata']);
    expect(screen.queryByText(/Loading DMOs/i)).toBeNull();
    expect(screen.getByRole('button', { name: /Refresh$/i })).toBeTruthy();
  });

  it('shows loading rings during initial workbench load and Data Space discovery', async () => {
    const fallback = createDefaultRpcMock();
    let resolveWorkbench!: (value: unknown) => void;
    let resolveDataspaces!: (value: unknown) => void;

    mockRpcCall.mockImplementation(async (method: string, args?: Record<string, unknown>) => {
      if (method === 'workbench.load') {
        return new Promise((resolve) => {
          resolveWorkbench = resolve;
        });
      }
      if (method === 'dataspaces.list') {
        return new Promise((resolve) => {
          resolveDataspaces = resolve;
        });
      }
      return fallback(method, args);
    });

    render(<D360ProjectTab />);

    // Initial workbench hydration shows a spinner instead of flashing an empty state
    const wbLoading = await screen.findByTestId('d360-workbench-loading');
    expect(wbLoading.querySelector('.d360-spinner')).toBeTruthy();

    await waitFor(() => expect(resolveWorkbench).toBeTypeOf('function'));
    await act(async () => {
      resolveWorkbench(await fallback('workbench.load', { projectId: 'proj-1' }));
    });

    // Data Space discovery gate and toolbar Space control both display a loading ring
    const dsLoading = await screen.findByTestId('d360-dataspace-loading');
    expect(dsLoading.querySelector('.d360-spinner')).toBeTruthy();
    const refreshSpacesBtn = screen.getByRole('button', { name: 'Refresh Data Spaces' });
    expect(refreshSpacesBtn.querySelector('.d360-spinner')).toBeTruthy();

    await waitFor(() => expect(resolveDataspaces).toBeTypeOf('function'));
    await act(async () => {
      resolveDataspaces(await fallback('dataspaces.list', { orgKey: 'd360-prod' }));
    });

    expect(await screen.findByText(/▸ ssot__Individual__dlm/)).toBeTruthy();
    expect(screen.queryByTestId('d360-dataspace-loading')).toBeNull();
    expect(screen.getByRole('button', { name: 'Refresh Data Spaces' }).querySelector('.d360-spinner')).toBeNull();
  });

  it('unblocks UI after grace window when DLO hangs and CI fails, marks partial, and skips cache persistence', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    let rejectLateDlo!: (err: Error) => void;
    const updates: Array<{
      count: number;
      loading: boolean;
      pendingLabels: string[];
      partial?: boolean;
      failedLabels?: string[];
    }> = [];
    let savedToCache = false;

    const rpcCall = vi.fn(async (method: string, args?: Record<string, unknown>) => {
      if (method === 'catalog.getCached') return null;
      if (method === 'catalog.loadSection') {
        if (args?.section === 'dlo') {
          return new Promise<CatalogSectionResult>((_resolve, reject) => {
            rejectLateDlo = reject;
          });
        }
        if (args?.section === 'ci') {
          throw new Error('400 Bad Request: batchSize exceeds maximum');
        }
        if (args?.section === 'metadata') {
          return {
            orgKey: 'd360-prod',
            dataspace: 'US1_Market',
            section: 'metadata',
            objects: [
              { name: 'US1_Individual__dlm', displayName: 'Individual', kind: 'dmo', mapped: true, fields: [] },
              { name: 'US1_Events__dll', displayName: 'Events', kind: 'dlo', mapped: true, fields: [] }
            ]
          } satisfies CatalogSectionResult;
        }
        return { orgKey: 'd360-prod', dataspace: 'US1_Market', section: args?.section, objects: [] };
      }
      if (method === 'catalog.saveCache') {
        savedToCache = true;
        return {
          orgKey: String(args?.orgKey),
          dataspace: String(args?.dataspace),
          cachedAt: 2000,
          includesUnmappedDmos: Boolean(args?.includesUnmappedDmos),
          objects: (args?.objects ?? []) as SchemaCatalog['objects']
        } satisfies SchemaCatalog;
      }
      return null;
    });

    await loadCatalogIncremental({
      orgKey: 'd360-prod',
      dataspace: 'US1_Market',
      refresh: false,
      includeUnmappedDmos: false,
      dloGraceMs: 25,
      rpcCall: rpcCall as never,
      isCurrent: () => true,
      onUpdate: (catalog, progress) => {
        updates.push({
          count: catalog.objects.length,
          loading: progress.loading,
          pendingLabels: progress.pendingLabels,
          partial: progress.partial,
          failedLabels: progress.failedLabels
        });
      }
    });

    expect(savedToCache).toBe(false);
    const last = updates[updates.length - 1];
    expect(last).toEqual({
      count: 2,
      loading: false,
      pendingLabels: [],
      partial: true,
      failedLabels: ['CIs', 'DLOs']
    });

    // Late DLO rejection after grace window must not emit stale updates or throw
    const updateCountBeforeLateReject = updates.length;
    rejectLateDlo(new Error('late timeout'));
    await Promise.resolve();
    expect(updates.length).toBe(updateCountBeforeLateReject);
    warnSpy.mockRestore();
  });

  it('reconciles resolved unattributed DLOs even when CI hangs past the grace window', async () => {
    const catalogs: SchemaCatalog[] = [];
    const progresses: Array<{ loading: boolean; partial?: boolean; failedLabels?: string[] }> = [];
    let savedToCache = false;

    const rpcCall = vi.fn(async (method: string, args?: Record<string, unknown>) => {
      if (method === 'catalog.getCached') return null;
      if (method === 'catalog.loadSection') {
        if (args?.section === 'dlo') {
          return {
            orgKey: 'd360-prod',
            dataspace: 'US1_Market',
            section: 'dlo',
            objects: [],
            unattributedObjects: [
              {
                name: 'US1_Orders__dll',
                displayName: 'Orders DLO (enriched)',
                kind: 'dlo',
                mapped: true,
                fields: [{ name: 'order_id__c', type: 'TEXT' }]
              }
            ]
          } satisfies CatalogSectionResult;
        }
        if (args?.section === 'ci') {
          return new Promise<CatalogSectionResult>(() => {});
        }
        if (args?.section === 'metadata') {
          return {
            orgKey: 'd360-prod',
            dataspace: 'US1_Market',
            section: 'metadata',
            objects: [
              { name: 'US1_Orders__dll', displayName: 'Orders', kind: 'dmo', mapped: true, fields: [] }
            ]
          } satisfies CatalogSectionResult;
        }
        return { orgKey: 'd360-prod', dataspace: 'US1_Market', section: args?.section, objects: [] };
      }
      if (method === 'catalog.saveCache') {
        savedToCache = true;
        return null;
      }
      return null;
    });

    await loadCatalogIncremental({
      orgKey: 'd360-prod',
      dataspace: 'US1_Market',
      refresh: false,
      includeUnmappedDmos: false,
      dloGraceMs: 25,
      rpcCall: rpcCall as never,
      isCurrent: () => true,
      onUpdate: (catalog, progress) => {
        catalogs.push(catalog);
        progresses.push({
          loading: progress.loading,
          partial: progress.partial,
          failedLabels: progress.failedLabels
        });
      }
    });

    expect(savedToCache).toBe(false);
    expect(progresses.at(-1)).toEqual({ loading: false, partial: true, failedLabels: ['CIs'] });
    const orders = catalogs.at(-1)?.objects.find((o) => o.name === 'US1_Orders__dll');
    expect(orders?.kind).toBe('dlo');
    expect(orders?.fields).toEqual([{ name: 'order_id__c', type: 'TEXT' }]);
  });

it("applies the enrichment grace window even when metadata succeeds with zero objects", async () => {
    const progresses: Array<{ loading: boolean; partial?: boolean; failedLabels?: string[]; loadedCount: number }> = [];
    let savedToCache = false;

    const rpcCall = vi.fn(async (method: string, args?: Record<string, unknown>) => {
      if (method === "catalog.getCached") return null;
      if (method === "catalog.loadSection") {
        if (args?.section === "dlo") {
          return new Promise<CatalogSectionResult>(() => {});
        }
        return {
          orgKey: "d360-prod",
          dataspace: "Empty_Space",
          section: (args?.section as CatalogSectionResult["section"]) ?? "metadata",
          objects: []
        } satisfies CatalogSectionResult;
      }
      if (method === "catalog.saveCache") {
        savedToCache = true;
        return null;
      }
      return null;
    });

    await loadCatalogIncremental({
      orgKey: "d360-prod",
      dataspace: "Empty_Space",
      refresh: false,
      includeUnmappedDmos: false,
      dloGraceMs: 25,
      rpcCall: rpcCall as never,
      isCurrent: () => true,
      onUpdate: (_catalog, progress) => {
        progresses.push({
          loading: progress.loading,
          partial: progress.partial,
          failedLabels: progress.failedLabels,
          loadedCount: progress.loadedCount
        });
      }
    });

    expect(savedToCache).toBe(false);
    expect(progresses.at(-1)).toEqual({
      loading: false,
      partial: true,
      failedLabels: ["DLOs"],
      loadedCount: 0
    });
  });

  it("starts the enrichment grace window when metadata succeeds without waiting for unmapped DMO streaming", async () => {
    let resolveDmo!: (res: CatalogSectionResult) => void;
    let resolveDlo!: (res: CatalogSectionResult) => void;
    const progresses: Array<{ loading: boolean; partial?: boolean; failedLabels?: string[] }> = [];

    const rpcCall = vi.fn(async (method: string, args?: Record<string, unknown>) => {
      if (method === "catalog.getCached") return null;
      if (method === "catalog.loadSection") {
        if (args?.section === "metadata") {
          return {
            orgKey: "d360-prod",
            dataspace: "US1_Market",
            section: "metadata",
            objects: [{ name: "US1_Individual__dlm", displayName: "Individual", kind: "dmo", mapped: true, fields: [] }]
          } satisfies CatalogSectionResult;
        }
        if (args?.section === "dmo-page") {
          return new Promise<CatalogSectionResult>((resolve) => {
            resolveDmo = resolve;
          });
        }
        if (args?.section === "dlo") {
          return new Promise<CatalogSectionResult>((resolve) => {
            resolveDlo = resolve;
          });
        }
        return { orgKey: "d360-prod", dataspace: "US1_Market", section: args?.section, objects: [] };
      }
      if (method === "catalog.saveCache") {
        return {
          orgKey: String(args?.orgKey),
          dataspace: String(args?.dataspace),
          cachedAt: 2000,
          includesUnmappedDmos: Boolean(args?.includesUnmappedDmos),
          objects: (args?.objects ?? []) as SchemaCatalog["objects"]
        } satisfies SchemaCatalog;
      }
      return null;
    });

    const loadPromise = loadCatalogIncremental({
      orgKey: "d360-prod",
      dataspace: "US1_Market",
      refresh: false,
      includeUnmappedDmos: true,
      dloGraceMs: 25,
      rpcCall: rpcCall as never,
      isCurrent: () => true,
      onUpdate: (_catalog, progress) => {
        progresses.push({
          loading: progress.loading,
          partial: progress.partial,
          failedLabels: progress.failedLabels
        });
      }
    });

    // Wait longer than dloGraceMs while DMO page is still in flight, then settle DLO before DMO finishes
    await new Promise((r) => setTimeout(r, 40));
    resolveDlo({
      orgKey: "d360-prod",
      dataspace: "US1_Market",
      section: "dlo",
      objects: [{ name: "US1_Events__dll", displayName: "Events", kind: "dlo", mapped: true, fields: [] }]
    });
    await Promise.resolve();
    resolveDmo({
      orgKey: "d360-prod",
      dataspace: "US1_Market",
      section: "dmo-page",
      hasMore: false,
      objects: [{ name: "US1_Unmapped__dlm", displayName: "Unmapped", kind: "dmo", mapped: false, fields: [] }]
    });

    await loadPromise;
    expect(progresses.at(-1)).toEqual({ loading: false, partial: false, failedLabels: [] });
  });

  it("merges and caches late-arriving DLO payloads after the grace window so subsequent visits hit SQLite cache", async () => {
    let resolveLateDlo!: (res: CatalogSectionResult) => void;
    const catalogs: SchemaCatalog[] = [];
    const progresses: Array<{ loading: boolean; partial?: boolean; failedLabels?: string[] }> = [];
    let savedObjects: SchemaCatalog["objects"] | null = null;

    const rpcCall = vi.fn(async (method: string, args?: Record<string, unknown>) => {
      if (method === "catalog.getCached") return null;
      if (method === "catalog.loadSection") {
        if (args?.section === "dlo") {
          return new Promise<CatalogSectionResult>((resolve) => {
            resolveLateDlo = resolve;
          });
        }
        if (args?.section === "metadata") {
          return {
            orgKey: "d360-prod",
            dataspace: "US1_Market",
            section: "metadata",
            objects: [
              { name: "US1_Events__dll", displayName: "Events", kind: "dmo", mapped: true, fields: [] }
            ]
          } satisfies CatalogSectionResult;
        }
        return { orgKey: "d360-prod", dataspace: "US1_Market", section: args?.section, objects: [] };
      }
      if (method === "catalog.saveCache") {
        savedObjects = (args?.objects ?? []) as SchemaCatalog["objects"];
        return {
          orgKey: String(args?.orgKey),
          dataspace: String(args?.dataspace),
          cachedAt: 3000,
          includesUnmappedDmos: Boolean(args?.includesUnmappedDmos),
          objects: savedObjects
        } satisfies SchemaCatalog;
      }
      return null;
    });

    await loadCatalogIncremental({
      orgKey: "d360-prod",
      dataspace: "US1_Market",
      refresh: false,
      includeUnmappedDmos: false,
      dloGraceMs: 25,
      rpcCall: rpcCall as never,
      isCurrent: () => true,
      onUpdate: (catalog, progress) => {
        catalogs.push(catalog);
        progresses.push({
          loading: progress.loading,
          partial: progress.partial,
          failedLabels: progress.failedLabels
        });
      }
    });

    // Initially unblocks as partial without caching
    expect(savedObjects).toBeNull();
    expect(progresses.at(-1)).toEqual({ loading: false, partial: true, failedLabels: ["DLOs"] });

    // Late DLO arrives within the server timeout: reconciles unattributed DLO, caches full catalog, clears partial flag
    resolveLateDlo({
      orgKey: "d360-prod",
      dataspace: "US1_Market",
      section: "dlo",
      objects: [{ name: "US1_Direct__dll", displayName: "Direct DLO", kind: "dlo", mapped: true, fields: [] }],
      unattributedObjects: [
        {
          name: "US1_Events__dll",
          displayName: "Events Enriched",
          kind: "dlo",
          mapped: true,
          fields: [{ name: "event_id__c", type: "TEXT" }]
        }
      ]
    });

    await waitFor(() => expect(savedObjects).not.toBeNull());
    expect(progresses.at(-1)).toEqual({ loading: false, partial: false, failedLabels: [] });
    const latestObjects = catalogs.at(-1)?.objects ?? [];
    expect(latestObjects.map((o) => o.name).sort()).toEqual(["US1_Direct__dll", "US1_Events__dll"]);
    const events = latestObjects.find((o) => o.name === "US1_Events__dll");
    expect(events?.kind).toBe("dlo");
    expect(events?.fields).toEqual([{ name: "event_id__c", type: "TEXT" }]);
  });
});
