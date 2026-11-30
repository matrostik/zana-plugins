// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  DataGraphQueryResult,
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

import appEntry from '../../app.tsx';
import { D360DetachedPlaceholder, D360ProjectTab } from '../app/D360ProjectTab.tsx';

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
    transportMode: 'sf-cli-rest'
  }
];

const SAMPLE_WORKBENCH: ProjectWorkbenchState = {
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
    { id: 'tab-1', projectId: 'proj-1', dataspace: 'default', title: 'Query 1.sql', sql: 'SELECT ssot__Id__c FROM ssot__Individual__dlm', updatedAt: 1000 },
    { id: 'tab-2', projectId: 'proj-1', dataspace: 'default', title: 'Query 2.sql', sql: 'SELECT * FROM Web_Events__dll', updatedAt: 1001 }
  ],
  savedQueries: [{ id: 'sq-1', projectId: 'proj-1', title: 'Top Buyers', sql: 'SELECT 1', dataspace: 'default', createdAt: 1000, updatedAt: 1000 }],
  history: [{ id: 'h-1', projectId: 'proj-1', orgKey: 'd360-prod', dataspace: 'default', sql: 'SELECT 1', status: 'FINISHED', rowCount: 1, latencyMs: 42, executedAt: 1000 }],
  graphPresets: [
    {
      id: 'gp-1',
      projectId: 'proj-1',
      name: 'Maya Preset',
      graphEntityName: 'Unified_Profile_RT',
      dataspace: 'default',
      mode: 'lookup',
      lookupKeys: [{ fieldPath: 'ContactPointEmail__dlm.EmailAddress__c', value: 'maya@example.com' }],
      live: false,
      noCache: true,
      createdAt: 1000
    }
  ]
};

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
      fields: [{ name: 'event_id__c', type: 'TEXT' }]
    }
  ]
};

const SAMPLE_GRAPHS: DataGraphSummary[] = [
  {
    apiName: 'Unified_Profile_RT',
    entityName: 'Unified_Profile_RT',
    label: 'Unified Profile RT',
    type: 'real-time',
    primaryObjectName: 'UnifiedIndividual__dlm',
    dataspace: 'default',
    status: 'Ready',
    lookupCandidates: ['ContactPointEmail__dlm.EmailAddress__c'],
    rootNode: {
      objectName: 'UnifiedIndividual__dlm',
      keyFields: ['ssot__Id__c'],
      fields: ['ssot__Id__c'],
      children: [
        {
          objectName: 'ContactPointEmail__dlm',
          keyFields: ['EmailAddress__c'],
          fields: ['EmailAddress__c'],
          children: []
        }
      ]
    }
  },
  {
    apiName: 'Account_360_Std',
    entityName: 'Account_360_Std',
    label: 'Account 360',
    type: 'standard',
    primaryObjectName: 'UnifiedAccount__dlm',
    dataspace: 'default',
    status: 'Ready',
    lookupCandidates: ['UnifiedAccount__dlm.ssot__Id__c'],
    rootNode: null
  }
];

describe('D360 Toolkit frontend', () => {
  beforeEach(() => {
    mockContext = { projectId: 'proj-1', threadId: null };
    mockRpcCall.mockReset();

    let graphFetchCount = 0;
    mockRpcCall.mockImplementation(async (method: string, args?: Record<string, unknown>) => {
      switch (method) {
        case 'workbench.load':
          return SAMPLE_WORKBENCH;
        case 'orgs.list':
          return SAMPLE_ORGS;
        case 'orgs.apiVersions':
          return ['v67.0', 'v66.0', 'v65.0', 'v64.0', 'v63.0'];
        case 'dataspaces.list':
          return [
            { name: 'default', label: 'Default', status: 'Active' },
            { name: 'retail', label: 'Retail', prefix: 'ret', status: 'Active' }
          ];
        case 'catalog.get':
          return SAMPLE_CATALOG;
        case 'graphs.list':
          return SAMPLE_GRAPHS;
        case 'sql.submit':
          return {
            queryId: 'q-1',
            status: 'FINISHED',
            columns: [
              { name: 'ssot__Id__c', type: 'TEXT' },
              { name: 'email', type: 'TEXT' },
              { name: 'nullable_col', type: 'TEXT' }
            ],
            rows: [['ui_0019f', 'maya@example.com', null]],
            returnedRowCount: 1,
            totalRowCount: 250,
            offset: 0,
            hasMore: true,
            latencyMs: 55,
            dataspace: String(args?.dataspace ?? 'default'),
            transportMode: 'native-fetch',
            warnings: []
          } satisfies SqlExecutionResult;
        case 'sql.rows':
          return {
            queryId: 'q-1',
            status: 'FINISHED',
            columns: [
              { name: 'ssot__Id__c', type: 'TEXT' },
              { name: 'email', type: 'TEXT' },
              { name: 'nullable_col', type: 'TEXT' }
            ],
            rows: [['ui_00200', 'alex@example.com', { nested: true }]],
            returnedRowCount: 1,
            totalRowCount: 250,
            offset: Number(args?.offset ?? 200),
            hasMore: false,
            latencyMs: 31,
            dataspace: String(args?.dataspace ?? 'default'),
            transportMode: 'native-fetch',
            warnings: []
          } satisfies SqlExecutionResult;
        case 'sql.export':
          return { content: 'ssot__Id__c,email\nui_0019f,maya@example.com', rowCount: 1, truncated: false };
        case 'sql.cancel':
          return { cancelled: true };
        case 'graphs.query':
          graphFetchCount++;
          return {
            graphEntityName: 'Unified_Profile_RT',
            graphType: 'real-time',
            dataspace: String(args?.dataspace ?? 'default'),
            requestPath: '/services/data/v65.0/ssot/data-graphs/data/Unified_Profile_RT/ui_0019f',
            records: [
              {
                ssot__Id__c: 'ui_0019f',
                score: graphFetchCount === 1 ? 80 : 95,
                events: [{ id: 'ev-1', type: 'view' }]
              }
            ],
            rawResponse: {},
            latencyMs: 32,
            byteLength: 2048,
            rtLimitBytes: 200 * 1024,
            transportMode: 'native-fetch',
            warnings: graphFetchCount === 1 ? [] : ['Sample warning']
          } satisfies DataGraphQueryResult;
        case 'graphs.refresh':
          return { triggered: true, latencyMs: 40 };
        case 'graphs.presets.save':
        case 'workbench.saveTab':
          return {
            id: String(args?.id ?? 'new-1'),
            projectId: 'proj-1',
            dataspace: String(args?.dataspace ?? 'default'),
            title: String(args?.title ?? 'Query 3.sql'),
            sql: String(args?.sql ?? 'SELECT 1'),
            updatedAt: 1002
          };
        case 'workbench.deleteTab':
        case 'workbench.saveQuery':
        case 'workbench.deleteSavedQuery':
        case 'orgs.bindProject':
        case 'orgs.connect':
        case 'orgs.reauthenticate':
        case 'orgs.disconnect':
        case 'orgs.setPrefs':
          return { ok: true };
        default:
          return null;
      }
    });
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('registers projectTab with global:false and NO global navPanel in app.tsx', () => {
    const projectTab = vi.fn();
    const navPanel = vi.fn();
    const commandPaletteAction = vi.fn();

    const setup = (appEntry as unknown as { setup: (app: unknown) => void }).setup;
    setup({ slots: { projectTab, navPanel, commandPaletteAction } });

    expect(projectTab).toHaveBeenCalledTimes(1);
    expect(projectTab.mock.calls[0][0]).toMatchObject({
      id: 'd360-toolkit',
      global: false,
      detachable: true
    });
    expect(navPanel).not.toHaveBeenCalled();

    const action = commandPaletteAction.mock.calls[0][0];
    expect(action.isAvailable({ projectId: null })).toBe(false);
    expect(action.isAvailable({ projectId: 'proj-1' })).toBe(true);
    const toProject = vi.fn();
    action.run({ projectId: 'proj-1', toProject });
    expect(toProject).toHaveBeenCalledWith('proj-1', { tabId: 'd360-toolkit' });
  });

  it('persists edits independently when switching SQL tabs during the debounce', async () => {
    render(<D360ProjectTab />);
    await screen.findByText('Query 2.sql');
    vi.useFakeTimers();
    try {
      fireEvent.change(screen.getByRole('textbox', { name: 'SQL Editor' }), { target: { value: 'SELECT 11' } });
      fireEvent.click(screen.getByText('Query 2.sql'));
      fireEvent.change(screen.getByRole('textbox', { name: 'SQL Editor' }), { target: { value: 'SELECT 22' } });
      await act(async () => { await vi.advanceTimersByTimeAsync(500); });
      expect(mockRpcCall).toHaveBeenCalledWith('workbench.saveTab', expect.objectContaining({ id: 'tab-1', sql: 'SELECT 11', dataspace: 'default' }));
      expect(mockRpcCall).toHaveBeenCalledWith('workbench.saveTab', expect.objectContaining({ id: 'tab-2', sql: 'SELECT 22', dataspace: 'default' }));
    } finally {
      vi.useRealTimers();
    }
  });

  it('uses edited projections on the next idle Live Watch tick', async () => {
    render(<D360ProjectTab />);
    fireEvent.click(await screen.findByRole('button', { name: /Data Graphs/i }));
    await waitFor(() => expect(screen.getAllByText('Unified_Profile_RT').length).toBeGreaterThan(0));
    const fallback = mockRpcCall.getMockImplementation()!;
    let release!: (value: unknown) => void;
    const pending = new Promise((resolve) => { release = resolve; });
    let graphCalls = 0;
    mockRpcCall.mockImplementation((method, args) => {
      if (method === 'graphs.query' && graphCalls++ === 0) return pending;
      return fallback(method, args);
    });
    vi.useFakeTimers();
    try {
      fireEvent.click(screen.getByRole('button', { name: /Live Watch/i }));
      fireEvent.change(screen.getByPlaceholderText(/fields=\[/), { target: { value: 'Profile.name' } });
      await act(async () => { await vi.advanceTimersByTimeAsync(2000); });
      expect(graphCalls).toBe(1);
      await act(async () => { release(await fallback('graphs.query', {})); });
      await act(async () => { await vi.advanceTimersByTimeAsync(2000); });
      expect(graphCalls).toBe(2);
      expect(mockRpcCall).toHaveBeenLastCalledWith('graphs.query', expect.objectContaining({ fields: 'Profile.name' }));
    } finally {
      vi.useRealTimers();
    }
  });

  it.each(['workbench.saveTab', 'workbench.deleteTab', 'workbench.saveQuery', 'workbench.deleteSavedQuery', 'graphs.presets.save'])(
    'shows the error when %s fails',
    async (target) => {
      render(<D360ProjectTab />);
      await screen.findByText('Query 2.sql');
      const fallback = mockRpcCall.getMockImplementation()!;
      mockRpcCall.mockImplementation((method, args) => {
        if (method === target) return Promise.reject(new Error('Write failed'));
        return fallback(method, args);
      });
      if (target === 'workbench.saveTab') {
        fireEvent.click(screen.getByRole('button', { name: '+ Tab' }));
      } else if (target === 'workbench.deleteTab') {
        fireEvent.click(screen.getByRole('button', { name: 'Close Query 2.sql' }));
      } else if (target === 'graphs.presets.save') {
        fireEvent.click(screen.getByRole('button', { name: /Data Graphs/i }));
        await waitFor(() => expect(screen.getAllByText('Unified_Profile_RT').length).toBeGreaterThan(0));
        fireEvent.click(screen.getByRole('button', { name: /Save Preset/ }));
      } else {
        fireEvent.click(screen.getByText(/★ Saved/));
        fireEvent.click(
          screen.getByRole('button', { name: target === 'workbench.saveQuery' ? 'Save' : 'Delete Top Buyers' })
        );
      }
      expect(await screen.findByText('Write failed')).toBeTruthy();
    }
  );

  it('exercises Query Studio schema search, tabs, saved/history drawers, pagination, export, and cell highlight/copy', async () => {
    URL.createObjectURL = vi.fn(() => 'blob:mock');
    URL.revokeObjectURL = vi.fn();
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });

    render(<D360ProjectTab />);

    await waitFor(() => expect(screen.getByText(/Production Org Active/i)).toBeTruthy());
    await waitFor(() => expect(screen.getByText(/▸ ssot__Individual__dlm/)).toBeTruthy());

    // Schema search & filter pills & refresh & unmapped toggle
    fireEvent.click(screen.getByRole('button', { name: 'DLOs' }));
    expect(screen.getByText(/▸ Web_Events__dll/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'All' }));
    fireEvent.change(screen.getByPlaceholderText(/Filter DLOs/i), { target: { value: 'Individual' } });
    fireEvent.click(screen.getByText(/▸ ssot__Individual__dlm/));
    fireEvent.click(screen.getByRole('button', { name: '+ Insert Name' }));
    fireEvent.click(screen.getByRole('button', { name: 'Preview 50' }));
    fireEvent.click(screen.getByText('ssot__Id__c'));
    fireEvent.click(screen.getByLabelText(/Show unmapped DMOs/i));
    await waitFor(() => expect(screen.getByRole('button', { name: '↻ Refresh' })).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: '↻ Refresh' }));

    // Tabs: switch, new tab, close tab
    fireEvent.click(screen.getByText('Query 2.sql'));
    fireEvent.click(screen.getByRole('button', { name: '+ Tab' }));
    await waitFor(() => expect(mockRpcCall).toHaveBeenCalledWith('workbench.saveTab', expect.objectContaining({ dataspace: 'default' })));
    fireEvent.click(screen.getByRole('button', { name: 'Close Query 2.sql' }));
    await waitFor(() => expect(mockRpcCall).toHaveBeenCalledWith('workbench.deleteTab', expect.any(Object)));

    // Saved queries drawer: save + load + delete
    fireEvent.click(screen.getByText(/★ Saved/));
    expect(screen.getByText('Top Buyers')).toBeTruthy();
    fireEvent.change(screen.getByPlaceholderText(/Save in default as/i), { target: { value: 'My Saved SQL' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(mockRpcCall).toHaveBeenCalledWith('workbench.saveQuery', expect.any(Object)));
    fireEvent.click(screen.getByText('Top Buyers'));

    // History drawer
    fireEvent.click(screen.getByText(/◷ History/));
    expect(screen.getByText('42 ms', { exact: false })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));

    // Run SQL, paginate Next & Prev, Export CSV & JSON, then highlight & copy ID cell (no link navigation)
    fireEvent.click(screen.getByRole('button', { name: /Run Query/ }));
    await waitFor(() => expect(screen.getByText('ui_0019f')).toBeTruthy());

    fireEvent.click(screen.getByRole('button', { name: /Next ▶/ }));
    await waitFor(() => expect(screen.getByText('ui_00200')).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: /◀ Prev/ }));
    await waitFor(() => expect(mockRpcCall).toHaveBeenCalledWith('sql.rows', expect.objectContaining({ offset: 0, dataspace: 'default' })));

    fireEvent.click(screen.getByRole('button', { name: 'Export CSV' }));
    await waitFor(() => expect(mockRpcCall).toHaveBeenCalledWith('sql.export', expect.objectContaining({ format: 'csv', dataspace: 'default' })));
    await waitFor(() => expect((screen.getByRole('button', { name: 'Export JSON' }) as HTMLButtonElement).disabled).toBe(false));
    fireEvent.click(screen.getByRole('button', { name: 'Export JSON' }));
    await waitFor(() => expect(mockRpcCall).toHaveBeenCalledWith('sql.export', expect.objectContaining({ format: 'json', dataspace: 'default' })));

    // Click ID cell to highlight (no Data Graphs link) and copy via cell copy button
    const idText = screen.getByText('ui_00200');
    expect(idText.closest('button')).toBeNull();
    const idTd = idText.closest('td')!;
    fireEvent.click(idTd);
    expect(idTd.className).toContain('d360-td-selected');
    expect(screen.getByTestId('d360-results-table')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Copy ssot__Id__c value' }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith('ui_00200'));
  });

  it('exercises Data Graph Explorer lookupKeys, presets, nested hierarchy, Live Watch diff, and Prod refresh', async () => {
    render(<D360ProjectTab />);
    await waitFor(() => expect(screen.getByRole('button', { name: /Data Graphs/i })).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: /Data Graphs/i }));

    await waitFor(() => expect(screen.getAllByText('Unified_Profile_RT').length).toBeGreaterThan(0));

    // Filter pills & Nested DMO Hierarchy key picker
    fireEvent.click(screen.getByRole('button', { name: 'Real-Time' }));
    fireEvent.click(screen.getByRole('button', { name: 'All' }));
    fireEvent.click(screen.getByText(/• EmailAddress__c/));

    // Lookup keys builder: add AND key, fill, save preset, load preset
    fireEvent.click(screen.getByRole('button', { name: '+ AND Key' }));
    const valueInputs = screen.getAllByPlaceholderText('Lookup value...');
    fireEvent.change(valueInputs[0], { target: { value: 'maya@example.com' } });
    fireEvent.change(screen.getByPlaceholderText('Preset name...'), { target: { value: 'Checkout RT' } });
    fireEvent.click(screen.getByRole('button', { name: /Save Preset/ }));
    await waitFor(() => expect(mockRpcCall).toHaveBeenCalledWith('graphs.presets.save', expect.any(Object)));

    const presetSelect = screen.getByLabelText('Load Data Graph preset');
    fireEvent.change(presetSelect, { target: { value: 'gp-1' } });

    // Projections & search
    fireEvent.change(screen.getByPlaceholderText(/fields=\[/), { target: { value: 'UnifiedIndividual__dlm.ssot__Id__c' } });
    fireEvent.change(screen.getByPlaceholderText(/filters=\[/), { target: { value: 'score > 50' } });

    // live=true must be disabled on Real-Time graphs
    expect((screen.getByLabelText(/live=true/i) as HTMLInputElement).disabled).toBe(true);

    // Fetch Graph -> then Live Watch -> Diff Only -> Raw JSON
    fireEvent.click(screen.getByRole('button', { name: 'Fetch Graph' }));
    await waitFor(() => expect(screen.getByText('32 ms')).toBeTruthy());
    expect(screen.getByText('80')).toBeTruthy();

    fireEvent.change(screen.getByPlaceholderText('Search payload...'), { target: { value: 'score' } });
    fireEvent.change(screen.getByPlaceholderText('Search payload...'), { target: { value: '' } });

    fireEvent.click(screen.getByRole('button', { name: /Live Watch/ }));
    await waitFor(() => expect(screen.getByText(/1 live changes/)).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: 'Diff Only' }));
    expect(screen.getByText('changed')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Pause Watch/ }));

    fireEvent.click(screen.getByRole('button', { name: 'Raw JSON' }));
    expect(screen.getByText(/"score": 95/)).toBeTruthy();

    // Switch to Standard graph -> live=true enabled + Refresh prompts confirmation on Prod
    fireEvent.click(screen.getByText('Account_360_Std'));
    const liveCheckbox = screen.getByLabelText(/live=true/i) as HTMLInputElement;
    expect(liveCheckbox.disabled).toBe(false);
    fireEvent.click(liveCheckbox);

    vi.spyOn(window, 'confirm').mockReturnValue(true);
    fireEvent.click(screen.getByRole('button', { name: '↻ Refresh' }));
    await waitFor(() => expect(screen.getByText(/Refresh triggered/)).toBeTruthy());
  });

  it('exercises Project Org & Tools view, lazy Default Data Space loading, detached placeholder, and missing projectId guard', async () => {
    render(<D360ProjectTab />);
    await waitFor(() => expect(screen.getByLabelText('Org')).toBeTruthy());
    await waitFor(() => expect(screen.getByText(/▸ ssot__Individual__dlm/)).toBeTruthy());

    // Switch Org in top context bar
    fireEvent.change(screen.getByLabelText('Org'), { target: { value: 'd360-uat' } });
    await waitFor(() =>
      expect(mockRpcCall).toHaveBeenCalledWith('orgs.bindProject', expect.objectContaining({ orgKey: 'd360-uat' }))
    );

    fireEvent.click(screen.getByRole('button', { name: /Project Org & Tools/ }));
    expect(screen.getByText(/Zero-OAuth-App Auth/)).toBeTruthy();
    expect(screen.getByText('d360_list_dataspaces')).toBeTruthy();
    expect(screen.getByText('d360_query_sql')).toBeTruthy();

    // Active org already has Default Data Space select populated; inactive org loads spaces lazily
    const activeDsSelect = screen.getByLabelText('Default Data Space for d360-prod');
    fireEvent.change(activeDsSelect, { target: { value: 'retail' } });
    await waitFor(() =>
      expect(mockRpcCall).toHaveBeenCalledWith('orgs.setPrefs', expect.objectContaining({ orgKey: 'd360-prod', defaultDataspace: 'retail' }))
    );

    const loadSpacesBtn = screen.getByRole('button', { name: 'Load spaces…' });
    fireEvent.click(loadSpacesBtn);
    await waitFor(() => expect(screen.getByLabelText('Default Data Space for d360-uat')).toBeTruthy());

    // Fill alias + URL and Connect Org, toggle PROD badge, change API version, bind UAT org
    fireEvent.change(screen.getByPlaceholderText(/Org alias/i), { target: { value: 'd360-dev' } });
    fireEvent.change(screen.getByPlaceholderText(/Instance URL/i), { target: { value: 'https://test.salesforce.com' } });
    fireEvent.click(screen.getByRole('button', { name: /Connect Org/ }));
    await waitFor(() => expect(mockRpcCall).toHaveBeenCalledWith('orgs.connect', expect.objectContaining({ alias: 'd360-dev' })));

    fireEvent.click(screen.getByRole('button', { name: 'PROD' }));
    await waitFor(() =>
      expect(mockRpcCall).toHaveBeenCalledWith('orgs.setPrefs', expect.objectContaining({ isProdOverride: false }))
    );

    // API version: unpinned orgs default to the org's latest discovered version, with the last 5 offered.
    const apiSelect = screen.getByLabelText('API version for d360-prod') as HTMLSelectElement;
    await waitFor(() => expect(screen.getAllByText('Latest (v67.0)').length).toBeGreaterThan(0));
    expect(mockRpcCall).toHaveBeenCalledWith('orgs.apiVersions', { orgKey: 'd360-prod' });
    expect(apiSelect.value).toBe('auto');
    expect(Array.from(apiSelect.options).map((o) => o.value)).toEqual([
      'auto',
      'v67.0',
      'v66.0',
      'v65.0',
      'v64.0',
      'v63.0'
    ]);
    fireEvent.change(apiSelect, { target: { value: 'v66.0' } });
    await waitFor(() =>
      expect(mockRpcCall).toHaveBeenCalledWith('orgs.setPrefs', expect.objectContaining({ apiVersion: 'v66.0' }))
    );
    fireEvent.change(apiSelect, { target: { value: 'auto' } });
    await waitFor(() =>
      expect(mockRpcCall).toHaveBeenCalledWith('orgs.setPrefs', expect.objectContaining({ apiVersion: null }))
    );

    fireEvent.click(screen.getByRole('button', { name: 'Use for Project' }));
    fireEvent.click(screen.getByRole('button', { name: /Rescan Orgs/ }));

    cleanup();
    const focusWindow = vi.fn();
    const bringBack = vi.fn();
    render(
      <D360DetachedPlaceholder
        pluginId="d360-toolkit"
        projectId="proj-1"
        focusWindow={focusWindow}
        bringBack={bringBack}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Focus Window' }));
    fireEvent.click(screen.getByRole('button', { name: 'Dock Back Here' }));
    expect(focusWindow).toHaveBeenCalled();
    expect(bringBack).toHaveBeenCalled();

    cleanup();
    mockContext = { projectId: null, threadId: null };
    render(<D360ProjectTab />);
    expect(screen.getByText(/operates at the project level/i)).toBeTruthy();
  });

  it("prevents stale org/dataspace responses from overwriting active metadata and splits dataspace/graph/catalog reloads", async () => {
    const fallback = mockRpcCall.getMockImplementation()!;
    let resolveSlowCatalog!: (v: SchemaCatalog) => void;
    let resolveSlowGraphs!: (v: DataGraphSummary[]) => void;
    let boundOrg = "d360-prod";
    let boundDs: string | null = "retail";

    mockRpcCall.mockImplementation(async (method: string, args?: Record<string, unknown>) => {
      if (method === "workbench.load") {
        return {
          ...SAMPLE_WORKBENCH,
          binding: {
            projectId: "proj-1",
            orgKey: boundOrg,
            dataspace: boundDs,
            dataspaceSelected: Boolean(boundDs),
            detectedSfDefaultOrg: "d360-prod"
          }
        };
      }
      if (method === "orgs.bindProject") {
        boundOrg = String(args?.orgKey ?? "");
        boundDs = typeof args?.dataspace === "string" ? args.dataspace : "default";
        return { projectId: "proj-1", orgKey: boundOrg, dataspace: boundDs, dataspaceSelected: true };
      }
      if (method === "catalog.get" && args?.orgKey === "d360-prod") {
        return new Promise<SchemaCatalog>((resolve) => { resolveSlowCatalog = resolve; });
      }
      if (method === "graphs.list" && args?.orgKey === "d360-prod") {
        return new Promise<DataGraphSummary[]>((resolve) => { resolveSlowGraphs = resolve; });
      }
      if (method === "catalog.get" && args?.orgKey === "d360-uat") {
        return { ...SAMPLE_CATALOG, orgKey: "d360-uat", objects: [{ name: "UAT_Only__dlm", displayName: "UAT Only", kind: "dmo", mapped: true, fields: [] }] };
      }
      return fallback(method, args);
    });

    render(<D360ProjectTab />);
    await waitFor(() => {
      expect(resolveSlowCatalog).toBeTypeOf("function");
      expect(resolveSlowGraphs).toBeTypeOf("function");
    });

    // Switch org from d360-prod -> d360-uat (omits dataspace so server resolves remembered/default space or gate)
    fireEvent.change(screen.getByLabelText("Org"), { target: { value: "d360-uat" } });
    await waitFor(() =>
      expect(mockRpcCall).toHaveBeenCalledWith("orgs.bindProject", { projectId: "proj-1", orgKey: "d360-uat" })
    );
    await waitFor(() => expect(screen.getByText(/▸ UAT_Only__dlm/)).toBeTruthy());

    // Now resolve slow d360-prod responses; they must NOT overwrite d360-uat catalog
    await act(async () => {
      resolveSlowCatalog({
        ...SAMPLE_CATALOG,
        objects: [{ name: "Stale_Prod__dlm", displayName: "Stale Prod", kind: "dmo", mapped: true, fields: [] }]
      });
      resolveSlowGraphs([]);
    });
    expect(screen.queryByText(/Stale_Prod__dlm/)).toBeNull();
    expect(screen.getByText(/▸ UAT_Only__dlm/)).toBeTruthy();

    // Toggling unmapped DMOs only reloads catalog.get (does not re-fetch dataspaces.list or graphs.list)
    const dsCallsBefore = mockRpcCall.mock.calls.filter(([m]) => m === "dataspaces.list").length;
    const graphCallsBefore = mockRpcCall.mock.calls.filter(([m]) => m === "graphs.list").length;
    fireEvent.click(screen.getByLabelText(/Show unmapped DMOs/i));
    await waitFor(() =>
      expect(mockRpcCall).toHaveBeenCalledWith("catalog.get", expect.objectContaining({ includeUnmappedDmos: true }))
    );
    expect(mockRpcCall.mock.calls.filter(([m]) => m === "dataspaces.list").length).toBe(dsCallsBefore);
    expect(mockRpcCall.mock.calls.filter(([m]) => m === "graphs.list").length).toBe(graphCallsBefore);
  });

  it("gates unbound multi-space orgs behind Data Space picker before loading catalog or graphs", async () => {
    const fallback = mockRpcCall.getMockImplementation()!;
    let resolveSpaces!: (v: unknown) => void;
    let selectedSpace: string | null = null;

    mockRpcCall.mockImplementation(async (method: string, args?: Record<string, unknown>) => {
      if (method === "workbench.load") {
        return {
          ...SAMPLE_WORKBENCH,
          binding: {
            projectId: "proj-1",
            orgKey: "d360-prod",
            dataspace: selectedSpace,
            dataspaceSelected: Boolean(selectedSpace),
            detectedSfDefaultOrg: "d360-prod"
          }
        };
      }
      if (method === "dataspaces.list") {
        return new Promise((resolve) => {
          resolveSpaces = resolve;
        });
      }
      if (method === "orgs.bindProject") {
        selectedSpace = typeof args?.dataspace === "string" ? args.dataspace : null;
        return { projectId: "proj-1", orgKey: "d360-prod", dataspace: selectedSpace, dataspaceSelected: Boolean(selectedSpace) };
      }
      if (method === "catalog.get") {
        return { ...SAMPLE_CATALOG, dataspace: String(args?.dataspace ?? "retail"), dataspacePrefix: "ret" };
      }
      return fallback(method, args);
    });

    render(<D360ProjectTab />);
    expect(await screen.findByText(/Step 1 · Data Space Discovery/i)).toBeTruthy();

    await waitFor(() => expect(resolveSpaces).toBeTypeOf("function"));

    // Before dataspaces.list resolves, neither catalog.get nor graphs.list may fire
    expect(mockRpcCall).not.toHaveBeenCalledWith("catalog.get", expect.anything());
    expect(mockRpcCall).not.toHaveBeenCalledWith("graphs.list", expect.anything());

    await act(async () => {
      resolveSpaces([
        { name: "default", label: "Default", status: "Active" },
        { name: "retail", label: "Retail EMEA", prefix: "ret", status: "Active", description: "EMEA retail domain" }
      ]);
    });

    // Multi-space unbound org opens Data Space picker and STILL blocks catalog.get / graphs.list
    expect(await screen.findByText(/Step 1 · Data Space Context Required/i)).toBeTruthy();
    expect(screen.getByText("prefix: ret")).toBeTruthy();
    expect(mockRpcCall).not.toHaveBeenCalledWith("catalog.get", expect.anything());
    expect(mockRpcCall).not.toHaveBeenCalledWith("graphs.list", expect.anything());

    // Clicking the Retail EMEA card selects the space and loads scoped catalog & graphs
    fireEvent.click(screen.getByRole("button", { name: /Retail EMEA/i }));
    await waitFor(() =>
      expect(mockRpcCall).toHaveBeenCalledWith("catalog.get", expect.objectContaining({ orgKey: "d360-prod", dataspace: "retail" }))
    );
    expect(mockRpcCall).toHaveBeenCalledWith("graphs.list", expect.objectContaining({ orgKey: "d360-prod", dataspace: "retail" }));
  });

  it("shows Discovery Error Gate with Retry and explicit unverified escape hatch, and confirms Live Watch with live=true on Prod", async () => {
    const fallback = mockRpcCall.getMockImplementation()!;
    mockRpcCall.mockImplementation(async (method: string, args?: Record<string, unknown>) => {
      if (method === "dataspaces.list") {
        throw new Error("Dataspace permissions missing");
      }
      return fallback(method, args);
    });

    render(<D360ProjectTab />);
    expect(await screen.findByText("Dataspace permissions missing")).toBeTruthy();
    expect(screen.getByText(/Data Space Discovery Failed/i)).toBeTruthy();
    expect(mockRpcCall).not.toHaveBeenCalledWith("catalog.get", expect.anything());
    expect(mockRpcCall).not.toHaveBeenCalledWith("graphs.list", expect.anything());

    // Explicitly continue with default (unverified)
    fireEvent.click(screen.getByRole("button", { name: /Continue with default \(unverified\)/i }));
    expect(await screen.findByText("UNVERIFIED")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /Data Graphs/i }));
    await waitFor(() => expect(screen.getByText("Account_360_Std")).toBeTruthy());
    fireEvent.click(screen.getByText("Account_360_Std"));
    fireEvent.click(screen.getByLabelText(/live=true/i));

    const confirmSpy = vi.spyOn(window, "confirm").mockReturnValueOnce(false).mockReturnValueOnce(true);
    fireEvent.click(screen.getByRole("button", { name: /Live Watch/ }));
    expect(confirmSpy).toHaveBeenCalledTimes(1);
    expect(mockRpcCall).not.toHaveBeenCalledWith("graphs.query", expect.anything());

    fireEvent.click(screen.getByRole("button", { name: /Live Watch/ }));
    expect(confirmSpy).toHaveBeenCalledTimes(2);
    await waitFor(() => expect(mockRpcCall).toHaveBeenCalledWith("graphs.query", expect.objectContaining({ live: true })));
  });

  it("auto-switches Data Space on cross-space Saved Query & Preset click, supports Copy SQL without switching, and stops Live Watch on space switch", async () => {
    const fallback = mockRpcCall.getMockImplementation()!;
    let currentDs = "default";
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });

    mockRpcCall.mockImplementation(async (method: string, args?: Record<string, unknown>) => {
      if (method === "workbench.load") {
        return {
          ...SAMPLE_WORKBENCH,
          binding: { ...SAMPLE_WORKBENCH.binding, dataspace: currentDs },
          tabs: [
            ...SAMPLE_WORKBENCH.tabs,
            { id: "tab-ret", projectId: "proj-1", dataspace: "retail", title: "Retail 1.sql", sql: "SELECT * FROM ret_Order__dlm", updatedAt: 1005 }
          ],
          savedQueries: [
            ...SAMPLE_WORKBENCH.savedQueries,
            { id: "sq-ret", projectId: "proj-1", title: "Retail Orders", sql: "SELECT id FROM ret_Order__dlm", dataspace: "retail", createdAt: 1001, updatedAt: 1001 }
          ],
          graphPresets: [
            ...SAMPLE_WORKBENCH.graphPresets,
            {
              id: "gp-ret",
              projectId: "proj-1",
              name: "Retail Graph Preset",
              graphEntityName: "Account_360_Std",
              dataspace: "retail",
              mode: "lookup",
              lookupKeys: [{ fieldPath: "UnifiedAccount__dlm.ssot__Id__c", value: "acct_1" }],
              live: false,
              noCache: true,
              createdAt: 1002
            }
          ]
        };
      }
      if (method === "orgs.bindProject") {
        if (typeof args?.dataspace === "string") currentDs = args.dataspace;
        return { projectId: "proj-1", orgKey: "d360-prod", dataspace: currentDs, dataspaceSelected: true };
      }
      return fallback(method, args);
    });

    render(<D360ProjectTab />);
    await screen.findByText("Query 1.sql");

    // Saved Queries default-filtered to active space ("default"), so "Retail Orders" is hidden until "All spaces" is checked
    fireEvent.click(screen.getByText(/★ Saved \(1\)/));
    expect(screen.queryByText("Retail Orders")).toBeNull();
    fireEvent.click(screen.getByLabelText(/All spaces \(2\)/i));
    expect(screen.getByText("Retail Orders")).toBeTruthy();

    // Copy SQL copies without switching Data Space
    const copyButtons = screen.getAllByRole("button", { name: "Copy SQL" });
    fireEvent.click(copyButtons[1]);
    expect(writeText).toHaveBeenCalledWith("SELECT id FROM ret_Order__dlm");
    expect(currentDs).toBe("default");

    // Clicking the cross-space Saved Query switches Data Space to "retail" with a notice and loads SQL
    fireEvent.click(screen.getByText("Retail Orders"));
    await waitFor(() => expect(currentDs).toBe("retail"));
    expect(await screen.findByText(/Switched Data Space to "retail"/i)).toBeTruthy();
    await waitFor(() =>
      expect((screen.getByRole("textbox", { name: "SQL Editor" }) as HTMLTextAreaElement).value).toBe(
        "SELECT id FROM ret_Order__dlm"
      )
    );

    // Switch to Data Graphs, start Live Watch, then switch Data Space via topbar -> Live Watch stops & clears payload
    fireEvent.click(screen.getByRole("button", { name: /Data Graphs/i }));
    await waitFor(() => expect(screen.getAllByText("Unified_Profile_RT").length).toBeGreaterThan(0));
    fireEvent.click(screen.getByRole("button", { name: /Live Watch/ }));
    await waitFor(() => expect(screen.getByText(/WATCHING ·/)).toBeTruthy());

    fireEvent.change(screen.getByLabelText("Space"), { target: { value: "default" } });
    await waitFor(() => expect(screen.queryByText(/WATCHING ·/)).toBeNull());
    expect(screen.getByText(/Live Watch stopped after switching to Data Space "default"/i)).toBeTruthy();

    // Enable "All spaces" in Graph Presets and pick cross-space preset -> auto-switches back to "retail"
    fireEvent.click(screen.getByLabelText(/All spaces \(2\)/i));
    fireEvent.change(screen.getByLabelText("Load Data Graph preset"), { target: { value: "gp-ret" } });
    await waitFor(() => expect(currentDs).toBe("retail"));
  });

  it("shows a calm setup banner without failing orgs.list RPC on first open when Salesforce CLI is unavailable, and supports projectId prop", async () => {
    mockContext = { projectId: null, threadId: null };
    const fallback = mockRpcCall.getMockImplementation()!;
    mockRpcCall.mockImplementation(async (method: string, args?: Record<string, unknown>) => {
      if (method === "workbench.load") {
        return {
          ...SAMPLE_WORKBENCH,
          projectId: String(args?.projectId ?? "proj-prop"),
          cliStatus: {
            available: false,
            command: "sf",
            resolvedPath: null,
            error: "Salesforce CLI (\"sf\") was not found on PATH or in standard install locations."
          }
        };
      }
      return fallback(method, args);
    });

    render(<D360ProjectTab projectId="proj-prop" />);
    expect(await screen.findByText(/Salesforce CLI setup required/i)).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(mockRpcCall).toHaveBeenCalledWith("workbench.load", { projectId: "proj-prop" });
    expect(mockRpcCall).not.toHaveBeenCalledWith("orgs.list", expect.anything());
    expect(mockRpcCall).not.toHaveBeenCalledWith("dataspaces.list", expect.anything());
    expect(mockRpcCall).not.toHaveBeenCalledWith("catalog.get", expect.anything());
    expect(mockRpcCall).not.toHaveBeenCalledWith("graphs.list", expect.anything());

    fireEvent.click(screen.getByRole("button", { name: "Org & Tools" }));
    expect(await screen.findByText(/Salesforce CLI is not available/i)).toBeTruthy();

    const recheckBtns = screen.getAllByRole("button", { name: /Re-check CLI/i });
    fireEvent.click(recheckBtns[0]);
    await waitFor(() =>
      expect(mockRpcCall.mock.calls.filter(([m]) => m === "workbench.load").length).toBeGreaterThanOrEqual(2)
    );
  });

  it('supports Production, Sandbox, and Custom Domain presets when connecting a new org', async () => {
    render(<D360ProjectTab />);
    await waitFor(() => expect(screen.getByRole('button', { name: /Project Org & Tools/ })).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: /Project Org & Tools/ }));

    const prodBtn = screen.getByRole('button', { name: 'Production' });
    const sandboxBtn = screen.getByRole('button', { name: 'Sandbox' });
    const customBtn = screen.getByRole('button', { name: 'Custom Domain' });
    const urlInput = screen.getByLabelText('Instance URL') as HTMLInputElement;

    // Defaults to Production
    expect(prodBtn.getAttribute('aria-pressed')).toBe('true');
    expect(urlInput.value).toBe('https://login.salesforce.com');

    // Switch to Sandbox preset
    fireEvent.click(sandboxBtn);
    expect(sandboxBtn.getAttribute('aria-pressed')).toBe('true');
    expect(urlInput.value).toBe('https://test.salesforce.com');
    fireEvent.click(screen.getByRole('button', { name: /Connect Org/ }));
    await waitFor(() =>
      expect(mockRpcCall).toHaveBeenCalledWith(
        'orgs.connect',
        expect.objectContaining({ instanceUrl: 'https://test.salesforce.com' })
      )
    );

    // Switch to Custom Domain: clears standard URL and validates non-empty URL
    fireEvent.click(customBtn);
    expect(customBtn.getAttribute('aria-pressed')).toBe('true');
    expect(urlInput.value).toBe('');
    const callsBefore = mockRpcCall.mock.calls.filter(([m]) => m === 'orgs.connect').length;
    fireEvent.click(screen.getByRole('button', { name: /Connect Org/ }));
    expect(await screen.findByText(/Enter a Custom Domain instance URL/i)).toBeTruthy();
    expect(mockRpcCall.mock.calls.filter(([m]) => m === 'orgs.connect').length).toBe(callsBefore);

    // Bare custom domain hostname is normalized to https://
    fireEvent.change(urlInput, { target: { value: 'acme.my.salesforce.com' } });
    fireEvent.change(screen.getByPlaceholderText(/Org alias/i), { target: { value: 'acme-custom' } });
    fireEvent.click(screen.getByRole('button', { name: /Connect Org/ }));
    await waitFor(() =>
      expect(mockRpcCall).toHaveBeenCalledWith(
        'orgs.connect',
        expect.objectContaining({ alias: 'acme-custom', instanceUrl: 'https://acme.my.salesforce.com' })
      )
    );

    // Resets back to Production after connecting, and typing sandbox URL syncs Sandbox preset
    expect(prodBtn.getAttribute('aria-pressed')).toBe('true');
    fireEvent.change(urlInput, { target: { value: 'https://test.salesforce.com' } });
    expect(sandboxBtn.getAttribute('aria-pressed')).toBe('true');
  });

  it('supports inline confirmation before removing an existing org connection', async () => {
    render(<D360ProjectTab />);
    await waitFor(() => expect(screen.getByRole('button', { name: /Project Org & Tools/ })).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: /Project Org & Tools/ }));

    const removeBtn = await screen.findByRole('button', { name: 'Remove d360-uat' });
    fireEvent.click(removeBtn);

    // Cancel aborts removal without invoking orgs.disconnect
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(mockRpcCall).not.toHaveBeenCalledWith('orgs.disconnect', expect.anything());

    // Confirm triggers orgs.disconnect and rescans orgs
    fireEvent.click(screen.getByRole('button', { name: 'Remove d360-uat' }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm remove d360-uat' }));
    await waitFor(() =>
      expect(mockRpcCall).toHaveBeenCalledWith('orgs.disconnect', {
        orgKey: 'd360-uat',
        projectId: 'proj-1'
      })
    );
  });

  it('supports re-authenticating an org from Project Org & Tools and from a 401 Data Space discovery error', async () => {
    let failDataspacesWith401 = true;
    const baseImpl = mockRpcCall.getMockImplementation()!;
    mockRpcCall.mockImplementation(async (method: string, args?: Record<string, unknown>) => {
      if (method === 'dataspaces.list' && failDataspacesWith401) {
        throw new Error('Session for "d360-uat" is unauthorized (401). Re-authenticate this org (sf org login web).');
      }
      if (method === 'orgs.reauthenticate') {
        failDataspacesWith401 = false;
        return baseImpl('orgs.list', args);
      }
      return baseImpl(method, args);
    });

    render(<D360ProjectTab />);

    // 401 on Data Space discovery surfaces a Re-authenticate button directly in the DataSpaceGate
    const gateReauthBtn = await screen.findByRole('button', { name: 'Re-authenticate' });
    fireEvent.click(gateReauthBtn);

    await waitFor(() =>
      expect(mockRpcCall).toHaveBeenCalledWith('orgs.reauthenticate', {
        orgKey: 'd360-prod',
        alias: 'd360-prod',
        instanceUrl: 'https://acme.my.salesforce.com',
        projectId: 'proj-1'
      })
    );

    // After re-authentication succeeds, Data Spaces reload and Query Studio opens
    await waitFor(() => expect(screen.getByText(/Re-authenticated "d360-prod"/)).toBeTruthy());

    // Org table also exposes a per-org Re-authenticate button
    fireEvent.click(screen.getByRole('button', { name: /Project Org & Tools/ }));
    const rowReauthBtn = await screen.findByRole('button', { name: 'Re-authenticate d360-uat' });
    fireEvent.click(rowReauthBtn);

    await waitFor(() =>
      expect(mockRpcCall).toHaveBeenCalledWith('orgs.reauthenticate', {
        orgKey: 'd360-uat',
        alias: 'd360-uat',
        instanceUrl: 'https://acme--uat.sandbox.my.salesforce.com',
        projectId: 'proj-1'
      })
    );
  });
});
