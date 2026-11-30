// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DataGraphView, GRAPH_TYPE_OVERRIDES_STORAGE_KEY } from '../app/DataGraphView.tsx';
import { GraphPayloadViewer } from '../app/GraphPayloadViewer.tsx';
import {
  createDefaultGraphViewState,
  loadGraphViewState,
  MAX_GRAPH_VIEW_STATE_ENTRIES,
  resetGraphViewStateStore,
  saveGraphViewState
} from '../app/graphViewStateStore.ts';
import { decodeEmbeddedJsonPayload, decodeHtmlEntities, formatJsonPayload } from '../shared/json-payload-utils.ts';
import {
  RT_PAYLOAD_LIMIT_BYTES,
  type DataGraphHistoryRecord,
  type DataGraphPresetRecord,
  type DataGraphQueryResult,
  type DataGraphSummary,
  type SchemaCatalog
} from '../shared/types.ts';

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

function makeSampleGraphs(): DataGraphSummary[] {
  return [
    {
      apiName: 'Unified_Profile_RT',
      entityName: 'Unified_Profile_RT',
      label: 'Unified Profile RT',
      type: 'real-time',
      dataspace: 'default',
      primaryObjectName: 'UnifiedIndividual__dlm',
      status: 'READY',
      lookupCandidates: [
        'UnifiedIndividual__dlm.ssot__Id__c',
        'ContactPointEmail__dlm.EmailAddress__c'
      ],
      rootNode: {
        objectName: 'UnifiedIndividual__dlm',
        keyFields: ['ssot__Id__c'],
        fields: ['ssot__Id__c', 'FirstName__c', 'LastName__c'],
        children: [
          {
            objectName: 'ContactPointEmail__dlm',
            keyFields: ['EmailAddress__c'],
            fields: ['EmailAddress__c', 'PartyId__c'],
            children: []
          },
          {
            objectName: 'AttachedEmptyChild__dlm',
            keyFields: [],
            fields: [],
            children: []
          }
        ]
      }
    },
    {
      apiName: 'Account_360_Std',
      entityName: 'Account_360_Std',
      label: 'Account 360 Std',
      type: 'standard',
      dataspace: 'default',
      primaryObjectName: 'ssot__Account__dlm',
      status: 'READY',
      lookupCandidates: ['ssot__Account__dlm.ssot__Id__c'],
      rootNode: {
        objectName: 'ssot__Account__dlm',
        keyFields: ['ssot__Id__c'],
        fields: ['ssot__Id__c', 'ssot__Name__c'],
        children: []
      }
    }
  ];
}

function makeSampleCatalog(): SchemaCatalog {
  return {
    orgKey: 'd360-dev',
    dataspace: 'default',
    cachedAt: Date.now(),
    includesUnmappedDmos: false,
    objects: [
      {
        name: 'UnifiedIndividual__dlm',
        displayName: 'Unified Individual',
        kind: 'dmo',
        mapped: true,
        fields: [
          { name: 'ssot__Id__c', displayName: 'Individual Id', type: 'TEXT', isPrimaryKey: true },
          { name: 'LoyaltyTier__c', type: 'TEXT' },
          { name: 'UnselectedCatalogField__c', type: 'TEXT' }
        ]
      },
      {
        name: 'SalesOrder__dlm',
        displayName: 'Sales Order',
        kind: 'dmo',
        mapped: true,
        fields: [
          { name: 'OrderId__c', type: 'TEXT', isPrimaryKey: true },
          { name: 'TotalAmount__c', type: 'NUMBER' }
        ]
      },
      {
        name: 'UnattachedOther__dlm',
        displayName: 'Unattached Other',
        kind: 'dmo',
        mapped: true,
        fields: [{ name: 'Id__c', type: 'TEXT' }]
      }
    ]
  };
}

function makeSamplePresets(): DataGraphPresetRecord[] {
  return [
    {
      id: 'preset-1',
      projectId: 'proj-1',
      name: 'VIP Lookup',
      graphEntityName: 'Unified_Profile_RT',
      dataspace: 'default',
      mode: 'lookup',
      lookupKeys: [{ fieldPath: 'ContactPointEmail__dlm.EmailAddress__c', value: 'vip@example.com' }],
      live: false,
      noCache: true,
      createdAt: 1744243200000
    }
  ];
}

function makeQueryResult(
  overrides: Partial<DataGraphQueryResult> & Pick<DataGraphQueryResult, 'graphEntityName' | 'records'>
): DataGraphQueryResult {
  return {
    graphType: 'real-time',
    dataspace: 'default',
    requestPath: `/services/data/v66.0/ssot/data-graphs/data/${overrides.graphEntityName}`,
    rawResponse: overrides.records,
    latencyMs: 25,
    byteLength: 120,
    rtLimitBytes: RT_PAYLOAD_LIMIT_BYTES,
    transportMode: 'native-fetch',
    warnings: [],
    ...overrides
  };
}

describe('json-payload-utils', () => {
  it('decodes direct, double-encoded, HTML-entity, URL-encoded, and escaped JSON blobs recursively', () => {
    const rawPayload = {
      id: 'ui_100',
      plainText: 'hello world',
      json_blob__c: '{"tier":"Platinum","nested":"{\\"points\\":420}"}',
      html_blob__c: '{&quot;channel&quot;:&quot;web&quot;,&quot;active&quot;:true}',
      url_blob__c: '%7B%22region%22%3A%22EMEA%22%7D',
      escaped_blob__c: '{\\"flag\\":true}'
    };

    const decoded = decodeEmbeddedJsonPayload(rawPayload);
    expect(decoded.decodedCount).toBe(5);
    expect(decoded.value).toEqual({
      id: 'ui_100',
      plainText: 'hello world',
      json_blob__c: { tier: 'Platinum', nested: { points: 420 } },
      html_blob__c: { channel: 'web', active: true },
      url_blob__c: { region: 'EMEA' },
      escaped_blob__c: { flag: true }
    });
  });

  it('decodes HTML entities and formats JSON in beautify (2sp/4sp) and compact modes', () => {
    expect(decodeHtmlEntities('{&quot;a&quot;:&lt;1&gt;&amp;&#39;x&#39;}')).toBe('{"a":<1>&\'x\'}');
    const obj = { a: 1, b: [true] };
    expect(formatJsonPayload(obj, 'compact')).toBe('{"a":1,"b":[true]}');
    expect(formatJsonPayload(obj, 'beautify', 2)).toContain('\n  "a": 1');
    expect(formatJsonPayload(obj, 'beautify', 4)).toContain('\n    "a": 1');
  });

  it('retains an own __proto__ JSON property when sibling embedded JSON is decoded', () => {
    const parsed = JSON.parse('{"__proto__":{"role":"admin"},"blob":"{\\"ok\\":true}"}');
    const decoded = decodeEmbeddedJsonPayload(parsed);
    expect(decoded.decodedCount).toBe(1);
    const out = decoded.value as Record<string, unknown>;
    expect(Object.prototype.hasOwnProperty.call(out, '__proto__')).toBe(true);
    expect(out.blob).toEqual({ ok: true });
    expect(formatJsonPayload(out, 'compact')).toBe('{"__proto__":{"role":"admin"},"blob":{"ok":true}}');
  });
});

describe('DataGraphView UX improvements', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', createMemoryStorage());
    resetGraphViewStateStore();
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('allows marking a Data Graph as Standard or Real-Time and persists the override', async () => {
    const rpcCall = vi.fn().mockResolvedValue(
      makeQueryResult({
        graphEntityName: 'Account_360_Std',
        graphType: 'real-time',
        records: [{ id: 'acc_1' }],
        latencyMs: 18,
        byteLength: 42
      })
    );

    render(
      <DataGraphView
        projectId="proj-1"
        orgKey="d360-dev"
        isProdOrg={false}
        dataspace="default"
        apiVersion="v66.0"
        graphs={makeSampleGraphs()}
        graphsLoading={false}
        catalog={makeSampleCatalog()}
        presets={[]}
        onRefreshGraphs={vi.fn()}
        onSwitchDataspace={vi.fn().mockResolvedValue(undefined)}
        rpcCall={rpcCall}
        onWorkbenchChanged={vi.fn()}
        onError={vi.fn()}
      />
    );

    // Sidebar displays summary counts and explicit Real-Time / Standard labels
    expect(screen.getByText('1 Real-Time · 1 Standard')).toBeTruthy();

    fireEvent.click(screen.getByText('Account_360_Std'));
    const liveCheckbox = screen.getByLabelText(/live=true/i) as HTMLInputElement;
    expect(liveCheckbox.disabled).toBe(false);

    // Mark Account_360_Std as Real-Time
    fireEvent.click(screen.getByRole('button', { name: 'Mark as Real-Time' }));
    expect(screen.getByText('2 Real-Time · 0 Standard')).toBeTruthy();
    expect(liveCheckbox.disabled).toBe(false);
    expect(screen.getByText(/Marked "Account_360_Std" as Real-Time/)).toBeTruthy();

    // Persisted to localStorage
    const savedRaw = window.localStorage.getItem(GRAPH_TYPE_OVERRIDES_STORAGE_KEY);
    expect(savedRaw).toContain('"d360-dev::default::Account_360_Std":"real-time"');

    // Fetch uses overridden graphType='real-time'
    fireEvent.change(screen.getByPlaceholderText('Lookup value...'), { target: { value: 'acc_1' } });
    fireEvent.click(screen.getByRole('button', { name: 'Fetch Graph' }));
    await waitFor(() =>
      expect(rpcCall).toHaveBeenCalledWith(
        'graphs.query',
        expect.objectContaining({ graphEntityName: 'Account_360_Std', graphType: 'real-time' })
      )
    );

    // Mark back as Standard -> live=true re-enabled
    fireEvent.click(screen.getByRole('button', { name: 'Mark as Standard' }));
    expect(liveCheckbox.disabled).toBe(false);
    expect(screen.getByText('1 Real-Time · 1 Standard')).toBeTruthy();
  });

  it('pre-loads ONLY objects attached to the Data Graph and ONLY fields selected on that Data Graph', async () => {
    const rpcCall = vi.fn().mockResolvedValue(
      makeQueryResult({
        graphEntityName: 'Unified_Profile_RT',
        records: [{ id: 'ui_1' }],
        latencyMs: 22,
        byteLength: 28
      })
    );
    const onDescribeObject = vi.fn().mockResolvedValue(null);

    render(
      <DataGraphView
        projectId="proj-1"
        orgKey="d360-dev"
        isProdOrg={false}
        dataspace="default"
        apiVersion="v66.0"
        graphs={makeSampleGraphs()}
        graphsLoading={false}
        catalog={makeSampleCatalog()}
        onDescribeObject={onDescribeObject}
        presets={[]}
        onRefreshGraphs={vi.fn()}
        onSwitchDataspace={vi.fn().mockResolvedValue(undefined)}
        rpcCall={rpcCall}
        onWorkbenchChanged={vi.fn()}
        onError={vi.fn()}
      />
    );

    const objectCombo = screen.getByRole('combobox', { name: 'Lookup object' }) as HTMLInputElement;
    const fieldCombo = screen.getByRole('combobox', { name: 'Lookup field' }) as HTMLInputElement;

    // Pre-populated from first lookupCandidate of Unified_Profile_RT
    expect(objectCombo.value).toBe('UnifiedIndividual__dlm');
    expect(fieldCombo.value).toBe('ssot__Id__c');

    // Open Object combo -> lists ONLY objects attached to Unified_Profile_RT, NOT unattached catalog objects
    fireEvent.focus(objectCombo);
    expect(screen.getByRole('option', { name: /UnifiedIndividual__dlm/ })).toBeTruthy();
    expect(screen.getByRole('option', { name: /ContactPointEmail__dlm/ })).toBeTruthy();
    expect(screen.getByRole('option', { name: /AttachedEmptyChild__dlm/ })).toBeTruthy();
    expect(screen.queryByRole('option', { name: /SalesOrder__dlm/ })).toBeNull();
    expect(screen.queryByRole('option', { name: /UnattachedOther__dlm/ })).toBeNull();

    // Open Field combo -> lists ONLY fields selected on UnifiedIndividual__dlm in this Data Graph,
    // enriched with catalog metadata (Individual Id / TEXT), NEVER unselected catalog fields!
    fireEvent.focus(fieldCombo);
    expect(screen.getByRole('option', { name: /ssot__Id__c.*Individual Id.*KEY · TEXT/ })).toBeTruthy();
    expect(screen.getByRole('option', { name: /FirstName__c/ })).toBeTruthy();
    expect(screen.getByRole('option', { name: /LastName__c/ })).toBeTruthy();
    expect(screen.queryByRole('option', { name: /LoyaltyTier__c/ })).toBeNull();
    expect(screen.queryByRole('option', { name: /UnselectedCatalogField__c/ })).toBeNull();

    // Select attached ContactPointEmail__dlm -> field resets and Field combo populates with its selected fields
    fireEvent.focus(objectCombo);
    fireEvent.mouseDown(screen.getByRole('option', { name: /ContactPointEmail__dlm/ }));
    expect(objectCombo.value).toBe('ContactPointEmail__dlm');
    expect(fieldCombo.value).toBe('');

    fireEvent.focus(fieldCombo);
    expect(screen.getByRole('option', { name: /EmailAddress__c/ })).toBeTruthy();
    expect(screen.getByRole('option', { name: /PartyId__c/ })).toBeTruthy();

    // Select EmailAddress__c and run Fetch Graph
    fireEvent.mouseDown(screen.getByRole('option', { name: /EmailAddress__c/ }));
    expect(fieldCombo.value).toBe('EmailAddress__c');

    fireEvent.change(screen.getByPlaceholderText('Lookup value...'), { target: { value: 'maya@example.com' } });
    fireEvent.click(screen.getByRole('button', { name: 'Fetch Graph' }));
    await waitFor(() =>
      expect(rpcCall).toHaveBeenCalledWith(
        'graphs.query',
        expect.objectContaining({
          lookupKeys: [{ fieldPath: 'ContactPointEmail__dlm.EmailAddress__c', value: 'maya@example.com' }]
        })
      )
    );

    // Selecting an attached object with 0 selected graph fields does NOT pull full DMO schema via describe
    fireEvent.focus(objectCombo);
    fireEvent.mouseDown(screen.getByRole('option', { name: /AttachedEmptyChild__dlm/ }));
    fireEvent.focus(fieldCombo);
    expect(screen.getByText('No fields selected for this object in the Data Graph')).toBeTruthy();
    expect(onDescribeObject).not.toHaveBeenCalled();

    // Switching to Account_360_Std resets lookup to its attached object and lists only Account DMO
    fireEvent.click(screen.getByText('Account_360_Std'));
    expect(objectCombo.value).toBe('ssot__Account__dlm');
    expect(fieldCombo.value).toBe('ssot__Id__c');
    fireEvent.focus(objectCombo);
    expect(screen.getByRole('option', { name: /ssot__Account__dlm/ })).toBeTruthy();
    expect(screen.queryByRole('option', { name: /UnifiedIndividual__dlm/ })).toBeNull();
  });

  it('auto-decodes embedded JSON by default on Beautify, allows toggling Decode off, formats 2sp/4sp, compacts, and copies JSON', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText }
    });

    const rpcCall = vi.fn().mockResolvedValue(
      makeQueryResult({
        graphEntityName: 'Unified_Profile_RT',
        records: [
          {
            id: 'ui_42',
            json_blob__c: '{"segment":"VIP","score":98}'
          }
        ],
        latencyMs: 25,
        byteLength: 140
      })
    );

    render(
      <DataGraphView
        projectId="proj-1"
        orgKey="d360-dev"
        isProdOrg={false}
        dataspace="default"
        apiVersion="v66.0"
        graphs={makeSampleGraphs()}
        graphsLoading={false}
        catalog={makeSampleCatalog()}
        presets={[]}
        onRefreshGraphs={vi.fn()}
        onSwitchDataspace={vi.fn().mockResolvedValue(undefined)}
        rpcCall={rpcCall}
        onWorkbenchChanged={vi.fn()}
        onError={vi.fn()}
      />
    );

    fireEvent.change(screen.getByPlaceholderText('Lookup value...'), { target: { value: 'ui_42' } });
    fireEvent.click(screen.getByRole('button', { name: 'Fetch Graph' }));
    await waitFor(() => expect(screen.getByText('25 ms')).toBeTruthy());

    // Initially in Tree view, Decode is not yet enabled
    expect(screen.getByRole('button', { name: 'Decode (1)' })).toBeTruthy();

    // Clicking Beautify automatically enables Decode by default and renders decoded, highlighted JSON
    fireEvent.click(screen.getByRole('button', { name: 'Beautify' }));
    expect(screen.getByRole('button', { name: 'Decoded (1)' })).toBeTruthy();
    const rawPre = screen.getByTestId('d360-raw-json');
    expect(rawPre.querySelector('.d360-json-key')).toBeTruthy();
    expect(rawPre.textContent).toContain('\n  "json_blob__c": {\n    "segment": "VIP"');

    // User can still manually toggle Decoded off to inspect the raw stringified blob
    fireEvent.click(screen.getByRole('button', { name: 'Decoded (1)' }));
    expect(screen.getByRole('button', { name: 'Decode (1)' })).toBeTruthy();
    expect(screen.getByTestId('d360-raw-json').textContent).toContain('"json_blob__c": "{\\"segment\\":\\"VIP\\",\\"score\\":98}"');

    // Re-enable Decode and verify decoded keys also appear in JSON Tree
    fireEvent.click(screen.getByRole('button', { name: 'Decode (1)' }));
    expect(screen.getByRole('button', { name: 'Decoded (1)' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'JSON Tree' }));
    expect(screen.getByText('segment')).toBeTruthy();
    expect(screen.getByText('"VIP"')).toBeTruthy();

    // Switch back to Beautify and toggle indentation to 4sp
    fireEvent.click(screen.getByRole('button', { name: 'Beautify' }));
    fireEvent.click(screen.getByRole('button', { name: '2sp' }));
    expect(screen.getByRole('button', { name: '4sp' })).toBeTruthy();
    expect(screen.getByTestId('d360-raw-json').textContent).toContain('\n    "json_blob__c": {\n        "segment": "VIP"');

    // Compact renders single-line JSON
    fireEvent.click(screen.getByRole('button', { name: 'Compact' }));
    expect(screen.getByTestId('d360-raw-json').textContent).toBe(
      '{"id":"ui_42","json_blob__c":{"segment":"VIP","score":98}}'
    );

    // Copy JSON copies the active formatted JSON
    fireEvent.click(screen.getByRole('button', { name: 'Copy JSON result' }));
    await waitFor(() =>
      expect(writeText).toHaveBeenCalledWith('{"id":"ui_42","json_blob__c":{"segment":"VIP","score":98}}')
    );
    expect(screen.getByText('Copied')).toBeTruthy();
  });

  it('keeps presets in the combobox without pills, and reveals Update & Delete once a preset is selected', async () => {
    const rpcCall = vi.fn().mockImplementation(async (method: string, args?: Record<string, unknown>) => {
      if (method === 'graphs.presets.save') {
        return {
          id: (args?.id as string) || 'preset-new',
          projectId: 'proj-1',
          name: String(args?.name ?? ''),
          graphEntityName: String(args?.graphEntityName ?? ''),
          dataspace: String(args?.dataspace ?? 'default'),
          mode: (args?.mode as 'lookup' | 'id') ?? 'lookup',
          lookupKeys: (args?.lookupKeys as DataGraphPresetRecord['lookupKeys']) ?? [],
          createdAt: Date.now()
        };
      }
      if (method === 'graphs.presets.delete') {
        return { deleted: true };
      }
      return {};
    });
    const onWorkbenchChanged = vi.fn();

    render(
      <DataGraphView
        projectId="proj-1"
        orgKey="d360-dev"
        isProdOrg={false}
        dataspace="default"
        apiVersion="v66.0"
        graphs={makeSampleGraphs()}
        graphsLoading={false}
        catalog={makeSampleCatalog()}
        presets={makeSamplePresets()}
        onRefreshGraphs={vi.fn()}
        onSwitchDataspace={vi.fn().mockResolvedValue(undefined)}
        rpcCall={rpcCall}
        onWorkbenchChanged={onWorkbenchChanged}
        onError={vi.fn()}
      />
    );

    // Preset pill strip is not rendered; presets live in the combobox and Delete is hidden until selected
    expect(screen.queryByLabelText('Saved Data Graph presets')).toBeNull();
    expect(screen.queryByRole('button', { name: /Delete preset/i })).toBeNull();

    // 1. Auto-suggested name when clicking Save Preset with blank input
    fireEvent.change(screen.getByPlaceholderText('Lookup value...'), { target: { value: 'alice@example.com' } });
    fireEvent.click(screen.getByRole('button', { name: /Save Preset/ }));
    await waitFor(() =>
      expect(rpcCall).toHaveBeenCalledWith(
        'graphs.presets.save',
        expect.objectContaining({
          projectId: 'proj-1',
          name: 'Unified_Profile_RT · ssot__Id__c=alice@example.com'
        })
      )
    );

    // 2. Press Enter in Preset name input to save quickly
    const presetInput = screen.getByLabelText('Preset name') as HTMLInputElement;
    fireEvent.change(presetInput, { target: { value: 'Quick Enter Preset' } });
    fireEvent.keyDown(presetInput, { key: 'Enter' });
    await waitFor(() =>
      expect(rpcCall).toHaveBeenCalledWith(
        'graphs.presets.save',
        expect.objectContaining({ name: 'Quick Enter Preset' }
        )
      )
    );

    // 3. Select existing preset from combobox -> Update and Delete buttons appear
    const presetSelect = screen.getByLabelText('Load Data Graph preset') as HTMLSelectElement;
    fireEvent.change(presetSelect, { target: { value: 'preset-1' } });
    const updateBtn = screen.getByRole('button', { name: 'Update “VIP Lookup”' });
    fireEvent.click(updateBtn);
    await waitFor(() =>
      expect(rpcCall).toHaveBeenCalledWith(
        'graphs.presets.save',
        expect.objectContaining({ id: 'preset-1', name: 'VIP Lookup' })
      )
    );

    // 4. Presets bar remains available in Primary Key ID mode
    fireEvent.click(screen.getByRole('button', { name: 'Primary Key ID' }));
    expect(screen.getByTestId('d360-preset-bar')).toBeTruthy();

    // 5. Delete selected preset via the Delete button
    fireEvent.click(screen.getByRole('button', { name: 'Delete preset VIP Lookup' }));
    await waitFor(() =>
      expect(rpcCall).toHaveBeenCalledWith('graphs.presets.delete', {
        projectId: 'proj-1',
        presetId: 'preset-1'
      })
    );
    expect(screen.getByText('Deleted preset "VIP Lookup".')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Delete preset/i })).toBeNull();
    expect(onWorkbenchChanged).toHaveBeenCalled();
  });

  it('shows Copy failed instead of Copied when clipboard copy fails', async () => {
    const writeText = vi.fn().mockRejectedValue(new Error('Clipboard blocked'));
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText }
    });
    Object.defineProperty(document, 'execCommand', {
      configurable: true,
      value: vi.fn(() => false)
    });

    const queryResult = makeQueryResult({
      graphEntityName: 'Unified_Profile_RT',
      records: [
        {
          id: 'ui_1',
          unchanged: { deep: 'same' },
          profile: {
            items: [{ score: 25, label: 'same' }]
          }
        }
      ],
      latencyMs: 12,
      byteLength: 100
    });

    render(
      <GraphPayloadViewer
        result={queryResult}
        statusNotice={null}
      />
    );

    // Failed clipboard copy must not show Copied
    fireEvent.click(screen.getByRole('button', { name: 'Copy JSON result' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Copy JSON result' }).textContent).toBe('Copy failed'));
    expect(screen.queryByText('Copied')).toBeNull();
  });

  it('expands and collapses JSON tree nodes individually and all at once, ignoring collapse while searching', () => {
    const queryResult = makeQueryResult({
      graphEntityName: 'Unified_Profile_RT',
      records: [{ profile: { items: [{ score: 25 }], name: 'Ann' }, tier: 'gold' }]
    });

    render(
      <GraphPayloadViewer
        result={queryResult}
        statusNotice={null}
      />
    );

    // Expanded by default
    expect(screen.getByText('score')).toBeTruthy();

    // Collapse a single node: its descendants disappear, siblings stay
    fireEvent.click(screen.getByRole('button', { name: 'Collapse profile' }));
    expect(screen.queryByText('items')).toBeNull();
    expect(screen.queryByText('score')).toBeNull();
    expect(screen.getByText('tier')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Expand profile' }).getAttribute('aria-expanded')).toBe('false');

    // Expand all restores everything
    fireEvent.click(screen.getByRole('button', { name: 'Expand all' }));
    expect(screen.getByText('score')).toBeTruthy();

    // Collapse all leaves only top-level lines
    fireEvent.click(screen.getByRole('button', { name: 'Collapse all' }));
    expect(screen.getByText('profile')).toBeTruthy();
    expect(screen.queryByText('items')).toBeNull();
    expect(screen.queryByText('score')).toBeNull();

    // Searching shows matches even inside collapsed branches
    fireEvent.change(screen.getByLabelText('Search Data Graph payload'), { target: { value: 'score' } });
    expect(screen.getByText('score')).toBeTruthy();
  });

  it('opens the resizable Data Graph History drawer, supports All spaces, Copy Path without switching, cross-space reload, and records manual Fetch Graph', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText }
    });

    const sampleHistory: DataGraphHistoryRecord[] = [
      {
        id: 'dgh-1',
        projectId: 'proj-1',
        orgKey: 'd360-dev',
        dataspace: 'default',
        graphEntityName: 'Account_360_Std',
        graphType: 'standard',
        mode: 'id',
        recordId: 'acct_999',
        lookupKeys: [],
        fields: 'ssot__Account__dlm.ssot__Name__c',
        live: true,
        noCache: true,
        requestPath: '/services/data/v66.0/ssot/data-graphs/data/Account_360_Std/acct_999?dataspace=default',
        status: 'FINISHED',
        recordCount: 1,
        latencyMs: 42,
        byteLength: 1536,
        executedAt: 1744243200000
      },
      {
        id: 'dgh-2',
        projectId: 'proj-1',
        orgKey: 'd360-dev',
        dataspace: 'retail',
        graphEntityName: 'Unified_Profile_RT',
        graphType: 'real-time',
        mode: 'lookup',
        lookupKeys: [{ fieldPath: 'ContactPointEmail__dlm.EmailAddress__c', value: 'retail@example.com' }],
        live: false,
        noCache: true,
        requestPath: '/services/data/v66.0/ssot/data-graphs/data/Unified_Profile_RT?dataspace=retail',
        status: 'FAILED',
        recordCount: 0,
        latencyMs: 0,
        byteLength: 0,
        executedAt: 1744243100000,
        error: 'Record not found'
      }
    ];

    const rpcCall = vi.fn().mockResolvedValue(
      makeQueryResult({
        graphEntityName: 'Unified_Profile_RT',
        records: [{ ssot__Id__c: 'ui_1' }]
      })
    );
    const onSwitchDataspace = vi.fn().mockResolvedValue(undefined);
    const onWorkbenchChanged = vi.fn();

    render(
      <DataGraphView
        projectId="proj-1"
        orgKey="d360-dev"
        isProdOrg={false}
        dataspace="default"
        apiVersion="v66.0"
        graphs={makeSampleGraphs()}
        graphsLoading={false}
        catalog={makeSampleCatalog()}
        presets={[]}
        history={sampleHistory}
        onRefreshGraphs={vi.fn()}
        onSwitchDataspace={onSwitchDataspace}
        rpcCall={rpcCall}
        onWorkbenchChanged={onWorkbenchChanged}
        onError={vi.fn()}
      />
    );

    // History button displays space-scoped count (1 in "default"), drawer starts closed
    expect(screen.queryByTestId('d360-graph-history-drawer')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /◷ History \(1\)/ }));

    const drawer = screen.getByTestId('d360-graph-history-drawer');
    expect(drawer.style.width).toBe('300px');
    expect(screen.getByText('ID: acct_999')).toBeTruthy();
    expect(screen.queryByText('Record not found')).toBeNull();

    // Resizable drawer handle works with keyboard ArrowLeft (+16px wider)
    const resizeHandle = screen.getByRole('separator', { name: 'Resize Data Graph History drawer width' });
    fireEvent.keyDown(resizeHandle, { key: 'ArrowLeft' });
    expect(drawer.style.width).toBe('316px');

    // Enabling "All spaces (2)" reveals cross-space entry; Copy Path does NOT switch space
    fireEvent.click(screen.getByLabelText(/All spaces \(2\)/i));
    expect(screen.getByText('Record not found')).toBeTruthy();

    const copyButtons = screen.getAllByRole('button', { name: 'Copy Path' });
    fireEvent.click(copyButtons[1]);
    await waitFor(() =>
      expect(writeText).toHaveBeenCalledWith(
        '/services/data/v66.0/ssot/data-graphs/data/Unified_Profile_RT?dataspace=retail'
      )
    );
    expect(onSwitchDataspace).not.toHaveBeenCalled();

    // Clicking same-space history entry loads its graph, mode, recordId, and fields
    fireEvent.click(screen.getByText('ID: acct_999'));
    expect((screen.getByPlaceholderText(/Primary DMO Record ID/i) as HTMLInputElement).value).toBe('acct_999');
    expect((screen.getByPlaceholderText(/fields=\[/) as HTMLInputElement).value).toBe('ssot__Account__dlm.ssot__Name__c');
    expect(screen.getByText('Loaded history query for "Account_360_Std".')).toBeTruthy();

    // Manual Fetch Graph passes projectId + recordHistory=true and refreshes workbench
    fireEvent.click(screen.getByRole('button', { name: 'Fetch Graph' }));
    await waitFor(() =>
      expect(rpcCall).toHaveBeenCalledWith(
        'graphs.query',
        expect.objectContaining({
          projectId: 'proj-1',
          recordHistory: true,
          graphEntityName: 'Account_360_Std',
          mode: 'id',
          recordId: 'acct_999'
        })
      )
    );
    expect(onWorkbenchChanged).toHaveBeenCalled();

    // Clicking cross-space history entry triggers onSwitchDataspace
    fireEvent.click(screen.getByText('Record not found'));
    await waitFor(() =>
      expect(onSwitchDataspace).toHaveBeenCalledWith(
        'retail',
        'Switched Data Space to "retail" to load history query for "Unified_Profile_RT".'
      )
    );

    // Close button closes the drawer
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByTestId('d360-graph-history-drawer')).toBeNull();
  });

  it('scopes history to the active org, restores graphType, rejects unavailable graphs, clears failed switches, and reports copy failure', async () => {
    const writeText = vi.fn().mockRejectedValue(new Error('Clipboard denied'));
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText }
    });

    const history: DataGraphHistoryRecord[] = [
      {
        id: 'dgh-other-org',
        projectId: 'proj-1',
        orgKey: 'd360-prod-other',
        dataspace: 'default',
        graphEntityName: 'Account_360_Std',
        graphType: 'standard',
        mode: 'id',
        recordId: 'secret_other_org_id',
        lookupKeys: [],
        requestPath: '/services/data/v66.0/ssot/data-graphs/data/Account_360_Std/secret_other_org_id?dataspace=default',
        status: 'FINISHED',
        recordCount: 1,
        latencyMs: 12,
        byteLength: 256,
        executedAt: 1744243300000
      },
      {
        id: 'dgh-alias-match',
        projectId: 'proj-1',
        orgKey: 'dev@example.com',
        dataspace: 'default',
        graphEntityName: 'Account_360_Std',
        graphType: 'real-time',
        mode: 'id',
        recordId: 'acct_rt_override',
        lookupKeys: [],
        requestPath: '/services/data/v66.0/ssot/data-graphs/data/Account_360_Std/acct_rt_override?dataspace=default',
        status: 'FINISHED',
        recordCount: 1,
        latencyMs: 15,
        byteLength: 512,
        executedAt: 1744243200000
      },
      {
        id: 'dgh-missing-graph',
        projectId: 'proj-1',
        orgKey: 'd360-dev',
        dataspace: 'default',
        graphEntityName: 'Deleted_Graph_Old',
        graphType: 'standard',
        mode: 'id',
        recordId: 'old_id_999',
        lookupKeys: [],
        requestPath: '/services/data/v66.0/ssot/data-graphs/data/Deleted_Graph_Old/old_id_999?dataspace=default',
        status: 'FINISHED',
        recordCount: 1,
        latencyMs: 18,
        byteLength: 256,
        executedAt: 1744243100000
      },
      {
        id: 'dgh-cross-space',
        projectId: 'proj-1',
        orgKey: 'd360-dev',
        dataspace: 'retail',
        graphEntityName: 'Unified_Profile_RT',
        graphType: 'real-time',
        mode: 'id',
        recordId: 'retail_id_77',
        lookupKeys: [],
        requestPath: '/services/data/v66.0/ssot/data-graphs/data/Unified_Profile_RT/retail_id_77?dataspace=retail',
        status: 'FINISHED',
        recordCount: 1,
        latencyMs: 20,
        byteLength: 256,
        executedAt: 1744243000000
      }
    ];

    const onError = vi.fn();
    const onSwitchDataspace = vi.fn().mockResolvedValue(false);
    const { rerender } = render(
      <DataGraphView
        projectId="proj-1"
        orgKey="d360-dev"
        orgAliases={['d360-dev', 'dev@example.com']}
        isProdOrg={false}
        dataspace="default"
        apiVersion="v66.0"
        graphs={makeSampleGraphs()}
        graphsLoading={false}
        catalog={makeSampleCatalog()}
        presets={[]}
        history={history}
        onRefreshGraphs={vi.fn()}
        onSwitchDataspace={onSwitchDataspace}
        rpcCall={vi.fn()}
        onWorkbenchChanged={vi.fn()}
        onError={onError}
      />
    );

    // Only active-org entries count (2 in default, 3 total across spaces — other org excluded)
    fireEvent.click(screen.getByRole('button', { name: /◷ History \(2\)/ }));
    expect(screen.queryByText(/secret_other_org_id/)).toBeNull();
    expect(screen.getByLabelText(/All spaces \(3\)/i)).toBeTruthy();

    // Copy Path reports failure instead of "Copied" when clipboard fails
    const copyBtns = screen.getAllByRole('button', { name: 'Copy Path' });
    fireEvent.click(copyBtns[0]);
    await waitFor(() => expect(screen.getByRole('button', { name: 'Copy failed' })).toBeTruthy());

    // Entries load via native <button> (keyboard accessible), restoring recorded graphType
    const loadAliasBtn = screen.getByRole('button', { name: 'Load Account_360_Std' });
    fireEvent.click(loadAliasBtn);
    expect((screen.getByPlaceholderText(/Primary DMO Record ID/i) as HTMLInputElement).value).toBe('acct_rt_override');
    expect(screen.getByRole('button', { name: 'Mark as Real-Time' }).getAttribute('aria-pressed')).toBe('true');

    // Unavailable graph shows error and does NOT overwrite the builder
    const loadMissingBtn = screen.getByRole('button', { name: 'Load Deleted_Graph_Old' });
    fireEvent.click(loadMissingBtn);
    expect(onError).toHaveBeenCalledWith(
      'Data Graph "Deleted_Graph_Old" is not available in Data Space "default".'
    );
    expect((screen.getByPlaceholderText(/Primary DMO Record ID/i) as HTMLInputElement).value).toBe('acct_rt_override');

    // Failed cross-space switch clears pending replay so a later visit to "retail" does NOT apply it
    fireEvent.click(screen.getByLabelText(/All spaces \(3\)/i));
    fireEvent.click(screen.getByRole('button', { name: /Switch to "retail" and load Unified_Profile_RT/ }));
    await waitFor(() => expect(onSwitchDataspace).toHaveBeenCalled());

    rerender(
      <DataGraphView
        projectId="proj-1"
        orgKey="d360-dev"
        orgAliases={['d360-dev', 'dev@example.com']}
        isProdOrg={false}
        dataspace="retail"
        apiVersion="v66.0"
        graphs={makeSampleGraphs().map((g) => ({ ...g, dataspace: 'retail' }))}
        graphsLoading={false}
        catalog={makeSampleCatalog()}
        presets={[]}
        history={history}
        onRefreshGraphs={vi.fn()}
        onSwitchDataspace={onSwitchDataspace}
        rpcCall={vi.fn()}
        onWorkbenchChanged={vi.fn()}
        onError={onError}
      />
    );
    expect(screen.queryByDisplayValue('retail_id_77')).toBeNull();
  });

  it('defaults noCache to false so Data Graph queries do not bypass the real-time cache unless opted in', async () => {
    const rpcCall = vi.fn().mockResolvedValue(
      makeQueryResult({
        graphEntityName: 'Unified_Profile_RT',
        records: [{ ssot__Id__c: 'ui_1' }]
      })
    );

    render(
      <DataGraphView
        projectId="proj-1"
        orgKey="d360-dev"
        isProdOrg={false}
        dataspace="default"
        apiVersion="v68.0"
        graphs={makeSampleGraphs()}
        graphsLoading={false}
        catalog={makeSampleCatalog()}
        presets={[]}
        onRefreshGraphs={vi.fn()}
        onSwitchDataspace={vi.fn()}
        rpcCall={rpcCall}
        onWorkbenchChanged={vi.fn()}
        onError={vi.fn()}
      />
    );

    const noCacheCheckbox = screen.getByLabelText(/noCache=true/i) as HTMLInputElement;
    expect(noCacheCheckbox.checked).toBe(false);
    expect(screen.queryByText(/noCache=true/i, { selector: 'div' })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Fetch Graph' }));
    await waitFor(() => expect(rpcCall).toHaveBeenCalled());
    expect(rpcCall).toHaveBeenCalledWith(
      'graphs.query',
      expect.objectContaining({
        graphEntityName: 'Unified_Profile_RT',
        noCache: false
      })
    );
  });

  it('restores the last-used inputs and result after the view is unmounted and re-opened', async () => {
    const rpcCall = vi.fn().mockResolvedValue(
      makeQueryResult({
        graphEntityName: 'Account_360_Std',
        graphType: 'standard',
        records: [{ id: 'acc_remembered' }]
      })
    );
    const renderView = (projectId = 'proj-1', dataspace = 'default') => (
      <DataGraphView
        projectId={projectId}
        orgKey="d360-dev"
        isProdOrg={false}
        dataspace={dataspace}
        apiVersion="v66.0"
        graphs={makeSampleGraphs()}
        graphsLoading={false}
        catalog={makeSampleCatalog()}
        presets={[]}
        onRefreshGraphs={vi.fn()}
        onSwitchDataspace={vi.fn().mockResolvedValue(undefined)}
        rpcCall={rpcCall}
        onWorkbenchChanged={vi.fn()}
        onError={vi.fn()}
      />
    );

    const first = render(renderView());
    fireEvent.click(screen.getByText('Account_360_Std'));
    fireEvent.change(screen.getByPlaceholderText(/^fields=/), { target: { value: 'fields=[Account.Id]' } });
    fireEvent.click(screen.getByRole('button', { name: 'Fetch Graph' }));
    await waitFor(() => expect(screen.getAllByText(/acc_remembered/).length).toBeGreaterThan(0));
    first.unmount();

    // Re-opening the view for the same project/org/Data Space restores everything.
    const second = render(renderView());
    expect((screen.getByPlaceholderText(/^fields=/) as HTMLInputElement).value).toBe('fields=[Account.Id]');
    expect(screen.getAllByText(/acc_remembered/).length).toBeGreaterThan(0);
    expect(rpcCall).toHaveBeenCalledTimes(1);
    second.unmount();

    // A different project starts clean.
    render(renderView('proj-2'));
    expect((screen.getByPlaceholderText(/^fields=/) as HTMLInputElement).value).toBe('');
    expect(screen.queryByText(/acc_remembered/)).toBeNull();
  });

  it('resets all explorer fields and isolates snapshots when projectId changes on a mounted DataGraphView', async () => {
    const rpcCall = vi.fn().mockResolvedValue(
      makeQueryResult({
        graphEntityName: 'Account_360_Std',
        records: [{ id: 'acc_proj_1' }]
      })
    );

    const graphs = makeSampleGraphs();
    const makeProps = (projectId: string) => (
      <DataGraphView
        projectId={projectId}
        orgKey="d360-uat"
        orgAliases={[]}
        isProdOrg={false}
        apiVersion="v65.0"
        dataspace="default"
        graphs={graphs}
        graphsLoading={false}
        presets={[]}
        onRefreshGraphs={vi.fn()}
        onSwitchDataspace={vi.fn().mockResolvedValue(undefined)}
        rpcCall={rpcCall}
        onWorkbenchChanged={vi.fn()}
        onError={vi.fn()}
      />
    );

    const view = render(makeProps('proj-1'));
    fireEvent.click(screen.getByText('Account_360_Std'));
    fireEvent.change(screen.getByPlaceholderText(/^fields=/), { target: { value: 'fields=[Account.Id]' } });
    fireEvent.change(screen.getByPlaceholderText(/^filters=/), { target: { value: 'filters=[Account.Active=true]' } });
    fireEvent.click(screen.getByLabelText(/live=true/i));
    fireEvent.click(screen.getByLabelText(/noCache=true/i));
    fireEvent.click(screen.getByRole('button', { name: 'Fetch Graph' }));
    await waitFor(() => expect(screen.getAllByText(/acc_proj_1/).length).toBeGreaterThan(0));

    // Switch projectId while staying mounted on the same org and Data Space
    view.rerender(makeProps('proj-2'));
    expect((screen.getByPlaceholderText(/^fields=/) as HTMLInputElement).value).toBe('');
    expect((screen.getByPlaceholderText(/^filters=/) as HTMLInputElement).value).toBe('');
    expect((screen.getByLabelText(/live=true/i) as HTMLInputElement).checked).toBe(false);
    expect((screen.getByLabelText(/noCache=true/i) as HTMLInputElement).checked).toBe(false);
    expect(screen.queryByText(/acc_proj_1/)).toBeNull();

    // Edit proj-2 and switch back to proj-1 -> proj-1 snapshot is intact and restored
    fireEvent.change(screen.getByPlaceholderText(/^fields=/), { target: { value: 'fields=[Proj2.Name]' } });
    view.rerender(makeProps('proj-1'));
    expect((screen.getByPlaceholderText(/^fields=/) as HTMLInputElement).value).toBe('fields=[Account.Id]');
    expect((screen.getByPlaceholderText(/^filters=/) as HTMLInputElement).value).toBe('filters=[Account.Active=true]');
    expect((screen.getByLabelText(/live=true/i) as HTMLInputElement).checked).toBe(true);
    expect((screen.getByLabelText(/noCache=true/i) as HTMLInputElement).checked).toBe(true);
    expect(screen.getAllByText(/acc_proj_1/).length).toBeGreaterThan(0);

    // Switch back to proj-2 -> proj-2 snapshot was saved under proj-2's key
    view.rerender(makeProps('proj-2'));
    expect((screen.getByPlaceholderText(/^fields=/) as HTMLInputElement).value).toBe('fields=[Proj2.Name]');
  });

  it('caps graphViewStateStore with LRU eviction', () => {
    for (let i = 0; i < MAX_GRAPH_VIEW_STATE_ENTRIES; i += 1) {
      saveGraphViewState(`key-${i}`, { ...createDefaultGraphViewState(), fieldsProj: `f-${i}` });
    }
    // Touch key-0 so key-1 becomes the least recently used entry
    expect(loadGraphViewState('key-0')?.fieldsProj).toBe('f-0');

    saveGraphViewState('key-overflow', { ...createDefaultGraphViewState(), fieldsProj: 'f-overflow' });
    expect(loadGraphViewState('key-0')?.fieldsProj).toBe('f-0');
    expect(loadGraphViewState('key-1')).toBeUndefined();
    expect(loadGraphViewState('key-overflow')?.fieldsProj).toBe('f-overflow');
  });

it("uses unique request tokens so a stale fetch from context A cannot overwrite a newer fetch after switching A -> B -> A", async () => {
    const resolvers: Array<(res: DataGraphQueryResult) => void> = [];
    const rpcCall = vi.fn().mockImplementation(
      () =>
        new Promise<DataGraphQueryResult>((resolve) => {
          resolvers.push(resolve);
        })
    );

    const makeProps = (dataspace: string) => (
      <DataGraphView
        projectId="proj-race"
        orgKey="d360-dev"
        isProdOrg={false}
        dataspace={dataspace}
        apiVersion="v66.0"
        graphs={makeSampleGraphs().map((g) => ({ ...g, dataspace }))}
        graphsLoading={false}
        catalog={makeSampleCatalog()}
        presets={[]}
        onRefreshGraphs={vi.fn()}
        onSwitchDataspace={vi.fn().mockResolvedValue(undefined)}
        rpcCall={rpcCall}
        onWorkbenchChanged={vi.fn()}
        onError={vi.fn()}
      />
    );

    const view = render(makeProps("default"));
    // Start fetch #1 in context A ("default")
    fireEvent.click(screen.getByRole("button", { name: "Fetch Graph" }));
    expect(resolvers).toHaveLength(1);
    expect(screen.getByRole("button", { name: "Fetching…" })).toBeTruthy();

    // Switch A -> B -> A and start fetch #2 in context A
    view.rerender(makeProps("retail"));
    view.rerender(makeProps("default"));
    fireEvent.click(screen.getByRole("button", { name: "Fetch Graph" }));
    expect(resolvers).toHaveLength(2);
    expect(screen.getByRole("button", { name: "Fetching…" })).toBeTruthy();

    // Stale fetch #1 resolves first: must be ignored and must NOT clear fetch #2 loading state or overwrite cache
    resolvers[0](
      makeQueryResult({
        graphEntityName: "Unified_Profile_RT",
        dataspace: "default",
        records: [{ id: "stale_result_1" }]
      })
    );
    await Promise.resolve();
    expect(screen.queryByText(/stale_result_1/)).toBeNull();
    expect(screen.getByRole("button", { name: "Fetching…" })).toBeTruthy();
    expect(loadGraphViewState("proj-race::d360-dev::default")?.result).toBeNull();

    // Newer fetch #2 resolves: updates UI, clears loading state, and persists under context A
    resolvers[1](
      makeQueryResult({
        graphEntityName: "Unified_Profile_RT",
        dataspace: "default",
        records: [{ id: "fresh_result_2" }]
      })
    );
    await waitFor(() => expect(screen.getAllByText(/fresh_result_2/).length).toBeGreaterThan(0));
    expect(screen.getByRole("button", { name: "Fetch Graph" })).toBeTruthy();
    expect(loadGraphViewState("proj-race::d360-dev::default")?.result?.records).toEqual([{ id: "fresh_result_2" }]);
  });

  it("keeps collapse state independent for colliding literal dot keys and nested keys in GraphPayloadViewer", () => {
    const queryResult = makeQueryResult({
      graphEntityName: "Unified_Profile_RT",
      records: [
        {
          "a.b": { literalLeaf: "from_literal" },
          a: { b: { nestedLeaf: "from_nested" } }
        }
      ]
    });

    render(<GraphPayloadViewer result={queryResult} statusNotice={null} />);

    expect(screen.getByText("literalLeaf")).toBeTruthy();
    expect(screen.getByText("nestedLeaf")).toBeTruthy();

    // Both branches share display path "a.b" but must toggle independently
    const collapseButtons = screen.getAllByRole("button", { name: "Collapse a.b" });
    expect(collapseButtons).toHaveLength(2);

    // Collapsing literal "a.b" hides literalLeaf without affecting nested a -> b
    fireEvent.click(collapseButtons[0]);
    expect(screen.queryByText("literalLeaf")).toBeNull();
    expect(screen.getByText("nestedLeaf")).toBeTruthy();

    // Expanding literal "a.b" and collapsing nested a -> b hides only nestedLeaf
    fireEvent.click(screen.getByRole("button", { name: "Expand a.b" }));
    expect(screen.getByText("literalLeaf")).toBeTruthy();
    fireEvent.click(screen.getAllByRole("button", { name: "Collapse a.b" })[1]);
    expect(screen.getByText("literalLeaf")).toBeTruthy();
    expect(screen.queryByText("nestedLeaf")).toBeNull();
  });

  it("clears Data Graph JSON result, resets payload search, and persists cleared state across remounts", async () => {
    const rpcCall = vi.fn().mockResolvedValue(
      makeQueryResult({
        graphEntityName: "Unified_Profile_RT",
        dataspace: "default",
        records: [{ id: "clear_me_123", email: "clear@example.com" }],
        warnings: ["Sample warning"]
      })
    );

    const renderView = () => (
      <DataGraphView
        projectId="proj-clear"
        orgKey="d360-dev"
        isProdOrg={false}
        dataspace="default"
        apiVersion="v66.0"
        graphs={makeSampleGraphs()}
        graphsLoading={false}
        catalog={makeSampleCatalog()}
        presets={[]}
        onRefreshGraphs={vi.fn()}
        onSwitchDataspace={vi.fn().mockResolvedValue(undefined)}
        rpcCall={rpcCall}
        onWorkbenchChanged={vi.fn()}
        onError={vi.fn()}
      />
    );

    const view = render(renderView());
    const clearBtn = screen.getByRole("button", { name: "Clear JSON result" }) as HTMLButtonElement;
    expect(clearBtn.disabled).toBe(true);

    fireEvent.click(screen.getByRole("button", { name: "Fetch Graph" }));
    await waitFor(() => expect(screen.getAllByText(/clear_me_123/).length).toBeGreaterThan(0));
    expect(clearBtn.disabled).toBe(false);
    expect(screen.getByText("Sample warning")).toBeTruthy();

    const searchInput = screen.getByLabelText("Search Data Graph payload") as HTMLInputElement;
    fireEvent.change(searchInput, { target: { value: "clear_me" } });
    expect(searchInput.value).toBe("clear_me");

    fireEvent.click(clearBtn);
    expect(screen.queryByText(/clear_me_123/)).toBeNull();
    expect(screen.queryByText("Sample warning")).toBeNull();
    expect(searchInput.value).toBe("");
    expect(clearBtn.disabled).toBe(true);
    expect(loadGraphViewState("proj-clear::d360-dev::default")?.result).toBeNull();

    // Remounting should stay cleared
    view.unmount();
    render(renderView());
    expect(screen.queryByText(/clear_me_123/)).toBeNull();
    expect((screen.getByRole("button", { name: "Clear JSON result" }) as HTMLButtonElement).disabled).toBe(true);
  });
});
