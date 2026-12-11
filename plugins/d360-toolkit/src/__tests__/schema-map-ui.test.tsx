// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  D360ObjectSummary,
  D360RelationshipInfo,
  DataGraphSummary,
  ProjectWorkbenchState,
  SchemaCatalog,
  SfOrgSummary,
  SqlTabRecord
} from '../shared/types.ts';

const mockRpcCall = vi.fn();
let mockContext: { projectId: string | null; threadId: string | null } = {
  projectId: 'proj-sm-ui',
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
    onChange
  }: {
    value: string;
    onChange: (v: string) => void;
    onRun?: () => void;
  }) => (
    <textarea
      aria-label="SQL Editor"
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  )
}));

import { D360ProjectTab } from '../app/D360ProjectTab.tsx';
import { resetGraphViewStateStore } from '../app/graphViewStateStore.ts';
import { resetProjectSessionStore } from '../app/projectSessionStore.ts';
import { resetSchemaMapStateStore } from '../app/schema-map/schemaMapStateStore.ts';
import { SchemaMapMinimap } from '../app/schema-map/SchemaMapMinimap.tsx';
import { SchemaMapView } from '../app/schema-map/SchemaMapView.tsx';
import { resetSqlWorkbenchStateStore } from '../app/sqlWorkbenchStateStore.ts';

const SAMPLE_ORGS: SfOrgSummary[] = [
  {
    alias: 'd360-dev',
    username: 'dev@d360.example.com',
    instanceUrl: 'https://d360.my.salesforce.com',
    isDefaultUsername: true,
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

function makeUiCatalog(): SchemaCatalog {
  const individual: D360ObjectSummary = {
    name: 'ssot__Individual__dlm',
    displayName: 'Individual',
    kind: 'dmo',
    category: 'Profile',
    mapped: true,
    fields: [
      {
        name: 'ssot__Id__c',
        displayName: 'Individual Id',
        type: 'TEXT',
        isPrimaryKey: true,
        keyQualifier: 'KQ_Id__c'
      },
      { name: 'KQ_Id__c', type: 'TEXT' },
      { name: 'ssot__FirstName__c', displayName: 'First Name', type: 'TEXT' }
    ],
    relationships: [
      {
        name: 'Rel_Email_Individual',
        fromObject: 'ssot__ContactPointEmail__dlm',
        fromField: 'ssot__PartyId__c',
        toObject: 'ssot__Individual__dlm',
        toField: 'ssot__Id__c',
        cardinality: 'NTOONE',
        status: 'ACTIVE'
      }
    ]
  };

  const email: D360ObjectSummary = {
    name: 'ssot__ContactPointEmail__dlm',
    displayName: 'Contact Point Email',
    kind: 'dmo',
    category: 'Profile',
    mapped: true,
    fields: [
      { name: 'ssot__Id__c', type: 'TEXT', isPrimaryKey: true },
      { name: 'ssot__PartyId__c', type: 'TEXT', isForeignKey: true, keyQualifier: 'KQ_PartyId__c' },
      { name: 'KQ_PartyId__c', type: 'TEXT' },
      { name: 'ssot__EmailAddress__c', type: 'TEXT' }
    ]
  };

  const isolatedDmo: D360ObjectSummary = {
    name: 'ssot__Standalone__dlm',
    displayName: 'Standalone DMO',
    kind: 'dmo',
    category: 'Other',
    mapped: true,
    fields: [{ name: 'ssot__Id__c', type: 'TEXT', isPrimaryKey: true }]
  };

  const rawDlo: D360ObjectSummary = {
    name: 'CRM_Contact__dll',
    displayName: 'CRM Contact',
    kind: 'dlo',
    mapped: true,
    fields: [{ name: 'Id__c', type: 'TEXT', isPrimaryKey: true }]
  };

  return {
    orgKey: 'd360-dev',
    dataspace: 'default',
    dataspacePrefix: 'ds1_',
    cachedAt: 1700000000000,
    includesUnmappedDmos: false,
    objects: [individual, email, isolatedDmo, rawDlo]
  };
}

const SAMPLE_GRAPHS: DataGraphSummary[] = [
  {
    apiName: 'Unified_Profile_RT',
    entityName: 'Unified_Profile_RT',
    label: 'Unified Profile RT',
    type: 'real-time',
    status: 'Ready',
    lookupCandidates: ['ssot__Individual__dlm.ssot__Id__c'],
    dataspace: 'default',
    primaryObjectName: 'ssot__Individual__dlm',
    rootNode: {
      objectName: 'ssot__Individual__dlm',
      keyFields: ['ssot__Id__c'],
      fields: ['ssot__Id__c'],
      children: [
        {
          objectName: 'ssot__ContactPointEmail__dlm',
          keyFields: ['ssot__EmailAddress__c'],
          fields: ['ssot__Id__c', 'ssot__EmailAddress__c'],
          children: []
        }
      ]
    }
  }
];

const MULTI_GRAPHS: DataGraphSummary[] = [
  {
    apiName: 'Account_Summary_STD',
    entityName: 'Account_Summary_STD',
    label: 'Account Summary STD',
    type: 'standard',
    status: 'Ready',
    lookupCandidates: ['ssot__Account__dlm.ssot__Id__c'],
    dataspace: 'default',
    primaryObjectName: 'ssot__Account__dlm',
    rootNode: {
      objectName: 'ssot__Account__dlm',
      keyFields: ['ssot__Id__c'],
      fields: ['ssot__Id__c'],
      children: []
    }
  },
  ...SAMPLE_GRAPHS,
  {
    apiName: 'Marketing_Profile_STD',
    entityName: 'Marketing_Profile_STD',
    label: 'Marketing Profile STD',
    type: 'standard',
    status: 'Ready',
    lookupCandidates: ['ssot__Individual__dlm.ssot__Id__c'],
    dataspace: 'default',
    primaryObjectName: 'ssot__Individual__dlm',
    rootNode: {
      objectName: 'ssot__Individual__dlm',
      keyFields: ['ssot__Id__c'],
      fields: ['ssot__Id__c'],
      children: []
    }
  }
];

describe('SchemaMapView UI', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetSchemaMapStateStore();
    Object.defineProperty(window, 'innerWidth', { writable: true, configurable: true, value: 1400 });
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: vi.fn().mockResolvedValue(undefined) }
    });
    if (typeof window.PointerEvent === 'undefined') {
      class FakePointerEvent extends MouseEvent {
        pointerId: number;
        constructor(type: string, init: MouseEventInit & { pointerId?: number } = {}) {
          super(type, init);
          this.pointerId = init.pointerId ?? 1;
        }
      }
      (window as unknown as { PointerEvent: typeof FakePointerEvent }).PointerEvent = FakePointerEvent;
    }
    URL.createObjectURL = vi.fn(() => 'blob:mock-url');
    URL.revokeObjectURL = vi.fn();
    HTMLAnchorElement.prototype.click = vi.fn();
  });

  afterEach(() => {
    cleanup();
  });

  it('starts canvas-first, supports floating navigator/inspector, lazy hydration, sync all, drag persistence, reset, card detail modes, and export', async () => {
    const hydratedRels: D360RelationshipInfo[] = [
      {
        name: 'Rel_Email_Individual',
        fromObject: 'ssot__ContactPointEmail__dlm',
        fromField: 'ssot__PartyId__c',
        toObject: 'ssot__Individual__dlm',
        toField: 'ssot__Id__c',
        cardinality: 'NTOONE',
        status: 'ACTIVE'
      }
    ];
    const catalog = makeUiCatalog();

    const rpc = vi.fn(async (method: string) => {
      if (method === 'schemaMap.getLayout') return null;
      if (method === 'catalog.relationships') return hydratedRels;
      if (method === 'catalog.syncAllRelationships') {
        return {
          orgKey: 'd360-dev',
          dataspace: 'default',
          totalDmos: 3,
          syncedDmos: 3,
          failedDmos: 0,
          totalRelationships: 1,
          objects: catalog.objects
        };
      }
      if (method === 'schemaMap.saveLayout') return { positions: {} };
      if (method === 'schemaMap.resetLayout') return { ok: true };
      return null;
    });

    const onMergeCatalogRelationships = vi.fn();
    const onReplaceCatalogObjects = vi.fn();
    const onOpenSqlInWorkbench = vi.fn();
    const onOpenJoinBuilder = vi.fn();
    const onOpenDataGraphs = vi.fn();
    const onError = vi.fn();

    render(
      <SchemaMapView
        projectId="proj-sm-ui"
        orgKey="d360-dev"
        dataspace="default"
        dataspacePrefix="ds1_"
        resolvedThemeMode="light"
        catalog={catalog}
        catalogLoading={false}
        graphs={SAMPLE_GRAPHS}
        showUnmappedDmos={false}
        onToggleUnmappedDmos={vi.fn()}
        showSystemObjects={false}
        onToggleSystemObjects={vi.fn()}
        onRefreshCatalog={vi.fn()}
        onMergeCatalogRelationships={onMergeCatalogRelationships}
        onReplaceCatalogObjects={onReplaceCatalogObjects}
        rpcCall={rpc as <T = unknown>(method: string, args?: Record<string, unknown>) => Promise<T>}
        onOpenSqlInWorkbench={onOpenSqlInWorkbench}
        onOpenJoinBuilder={onOpenJoinBuilder}
        onOpenDataGraphs={onOpenDataGraphs}
        onError={onError}
      />
    );

    // Loads layout on mount
    await waitFor(() => {
      expect(rpc).toHaveBeenCalledWith('schemaMap.getLayout', {
        projectId: 'proj-sm-ui',
        orgKey: 'd360-dev',
        dataspace: 'default'
      });
    });

    // Canvas-first: navigator rail and inspector start closed to maximize visible area
    expect(screen.queryByLabelText('Schema Map Navigator')).toBeNull();
    expect(screen.queryByTestId('d360-sm-inspector')).toBeNull();

    // Connected cards rendered on canvas
    const individualCard = await screen.findByTestId('d360-sm-node-ssot__Individual__dlm');
    expect(individualCard).toBeTruthy();
    expect(screen.getByTestId('d360-sm-node-ssot__ContactPointEmail__dlm')).toBeTruthy();

    // Open floating Navigator drawer -> inspect Unconnected Tray & Data Graph Highlight -> close
    fireEvent.click(screen.getByRole('button', { name: 'Open navigator rail' }));
    expect(screen.getByLabelText('Schema Map Navigator')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Unconnected Tray/i }));
    expect(screen.getByText('Standalone DMO')).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Data Graph Highlight'), {
      target: { value: 'Unified_Profile_RT' }
    });
    expect(individualCard.className).toContain('in-graph');

    fireEvent.click(screen.getAllByRole('button', { name: 'Collapse navigator rail' })[0]);
    expect(screen.queryByLabelText('Schema Map Navigator')).toBeNull();

    // Click Individual card -> opens floating Inspector + triggers lazy hydration + spotlight pill
    fireEvent.click(individualCard);
    await waitFor(() => {
      expect(screen.getByTestId('d360-sm-inspector')).toBeTruthy();
      expect(rpc).toHaveBeenCalledWith('catalog.relationships', {
        orgKey: 'd360-dev',
        dataspace: 'default',
        objectName: 'ssot__Individual__dlm',
        includeInactive: true,
        persistToCache: true
      });
    });
    expect(onMergeCatalogRelationships).toHaveBeenCalledWith('ssot__Individual__dlm', hydratedRels);

    // Focus depth controls visible while selected
    fireEvent.click(screen.getByRole('button', { name: '2-Hop' }));
    fireEvent.click(screen.getByRole('button', { name: '1-Hop' }));

    // Inspector handoff buttons all share the same secondary styling (no accent / primary class)
    const previewBtn = screen.getByRole('button', { name: 'Preview SQL' });
    const joinBtn = screen.getByRole('button', { name: 'Join Builder' });
    const graphsBtn = screen.getByRole('button', { name: /Graphs \(1\)/i });
    expect(previewBtn.className).not.toContain('d360-btn-primary');
    expect(joinBtn.className).not.toContain('d360-btn-primary');
    expect(graphsBtn.className).not.toContain('d360-btn-primary');
    expect(previewBtn.className).toBe(joinBtn.className);
    expect(joinBtn.className).toBe(graphsBtn.className);

    // Inspector handoff callbacks pass structured details
    fireEvent.click(previewBtn);
    expect(onOpenSqlInWorkbench).toHaveBeenCalledWith(
      expect.stringContaining('ssot__Individual__dlm'),
      'ssot__Individual__dlm.sql'
    );

    fireEvent.click(joinBtn);
    expect(onOpenJoinBuilder).toHaveBeenCalledWith(
      'ssot__Individual__dlm',
      'ssot__ContactPointEmail__dlm',
      expect.objectContaining({
        fromObject: 'ssot__ContactPointEmail__dlm',
        fromField: 'ssot__PartyId__c',
        toObject: 'ssot__Individual__dlm',
        toField: 'ssot__Id__c'
      })
    );

    fireEvent.click(graphsBtn);
    expect(onOpenDataGraphs).toHaveBeenCalledWith('Unified_Profile_RT', 'ssot__Individual__dlm');

    // Switch Inspector tabs: Relations -> SQL Join
    fireEvent.click(screen.getByRole('tab', { name: /Relations/i }));
    expect(screen.getByText(/Incoming \(1\)/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: 'SQL Join' }));
    expect(screen.getByText(/LEFT JOIN/i)).toBeTruthy();
    const openInSqlBtn = screen.getByRole('button', { name: 'Open in Query Studio' });
    expect(openInSqlBtn.className).not.toContain('d360-btn-primary');
    fireEvent.click(openInSqlBtn);
    expect(onOpenSqlInWorkbench).toHaveBeenCalledTimes(2);

    // Sync All Relations
    fireEvent.click(screen.getByRole('button', { name: /Sync All Relations/i }));
    await waitFor(() => {
      expect(rpc).toHaveBeenCalledWith('catalog.syncAllRelationships', {
        orgKey: 'd360-dev',
        dataspace: 'default'
      });
      expect(screen.getByText(/Synced 3\/3 DMOs/i)).toBeTruthy();
    });
    expect(onReplaceCatalogObjects).toHaveBeenCalled();

    // Drag card to reposition -> saves manual layout -> Reset Auto-Layout via overflow menu clears it
    const canvas = screen.getByTestId('d360-sm-canvas');
    const dragHead = individualCard.querySelector('.d360-sm-card-head')!;
    fireEvent.pointerDown(dragHead, { button: 0, pointerId: 1, clientX: 100, clientY: 100 });
    fireEvent.pointerMove(canvas, { pointerId: 1, clientX: 180, clientY: 160 });
    fireEvent.pointerUp(canvas, { pointerId: 1, clientX: 180, clientY: 160 });

    await waitFor(() => {
      expect(rpc).toHaveBeenCalledWith(
        'schemaMap.saveLayout',
        expect.objectContaining({
          projectId: 'proj-sm-ui',
          orgKey: 'd360-dev',
          dataspace: 'default'
        })
      );
    });

    fireEvent.click(screen.getByRole('button', { name: 'More Schema Map actions' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Reset Auto-Layout' }));
    await waitFor(() => {
      expect(rpc).toHaveBeenCalledWith('schemaMap.resetLayout', {
        projectId: 'proj-sm-ui',
        orgKey: 'd360-dev',
        dataspace: 'default'
      });
    });

    // Explicit card detail modes (Compact / Keys / Fields), zoom controls, and Export menu actions
    fireEvent.click(screen.getByRole('button', { name: 'Keys' }));
    fireEvent.click(screen.getByRole('button', { name: 'Fields' }));
    fireEvent.click(screen.getByRole('button', { name: 'Compact' }));
    fireEvent.click(screen.getByTitle('Zoom in'));
    fireEvent.click(screen.getByTitle('Zoom out'));
    fireEvent.click(screen.getByRole('button', { name: 'Fit' }));

    fireEvent.click(screen.getByRole('button', { name: 'More Schema Map actions' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Export SVG' }));
    fireEvent.click(screen.getByRole('button', { name: 'More Schema Map actions' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Export HTML' }));
    expect(URL.createObjectURL).toHaveBeenCalledTimes(2);
    expect(onError).not.toHaveBeenCalledWith(expect.any(String));
  });

  it('shows a graph picker menu when multiple Data Graphs include the selected object', async () => {
    const catalog = makeUiCatalog();
    const onOpenDataGraphs = vi.fn();
    const rpc = vi.fn(async (method: string) => {
      if (method === 'schemaMap.getLayout') return null;
      if (method === 'catalog.relationships') return [];
      return null;
    });

    render(
      <SchemaMapView
        projectId="proj-sm-ui"
        orgKey="d360-dev"
        dataspace="default"
        resolvedThemeMode="light"
        catalog={catalog}
        catalogLoading={false}
        graphs={MULTI_GRAPHS}
        showUnmappedDmos={false}
        onToggleUnmappedDmos={vi.fn()}
        showSystemObjects={false}
        onToggleSystemObjects={vi.fn()}
        onRefreshCatalog={vi.fn()}
        onMergeCatalogRelationships={vi.fn()}
        onReplaceCatalogObjects={vi.fn()}
        rpcCall={rpc as <T = unknown>(method: string, args?: Record<string, unknown>) => Promise<T>}
        onOpenSqlInWorkbench={vi.fn()}
        onOpenJoinBuilder={vi.fn()}
        onOpenDataGraphs={onOpenDataGraphs}
        onError={vi.fn()}
      />
    );

    const card = await screen.findByTestId('d360-sm-node-ssot__Individual__dlm');
    fireEvent.click(card);

    const multiGraphsBtn = await screen.findByRole('button', { name: /Graphs \(2\)/i });
    expect(multiGraphsBtn.className).not.toContain('d360-btn-primary');
    fireEvent.click(multiGraphsBtn);

    const menuItem = await screen.findByRole('menuitem', { name: /Marketing Profile STD/i });
    fireEvent.click(menuItem);
    expect(onOpenDataGraphs).toHaveBeenCalledWith('Marketing_Profile_STD', 'ssot__Individual__dlm');
  });

  it('exercises rail filters, legend filtering, zero-jump wheel zoom, double-click focus, and toggleable minimap with keyboard panning', async () => {
    const catalog = makeUiCatalog();
    const onToggleUnmapped = vi.fn();
    const onToggleSystem = vi.fn();
    const rpc = vi.fn(async (method: string) => {
      if (method === 'schemaMap.getLayout') return null;
      if (method === 'catalog.relationships') return catalog.objects[0].relationships ?? [];
      return null;
    });

    render(
      <SchemaMapView
        projectId="proj-sm-ui"
        orgKey="d360-dev"
        dataspace="default"
        dataspacePrefix="ds1_"
        resolvedThemeMode="dark"
        catalog={catalog}
        catalogLoading={false}
        graphs={SAMPLE_GRAPHS}
        showUnmappedDmos={false}
        onToggleUnmappedDmos={onToggleUnmapped}
        showSystemObjects={false}
        onToggleSystemObjects={onToggleSystem}
        onRefreshCatalog={vi.fn()}
        onMergeCatalogRelationships={vi.fn()}
        onReplaceCatalogObjects={vi.fn()}
        rpcCall={rpc as <T = unknown>(method: string, args?: Record<string, unknown>) => Promise<T>}
        onOpenSqlInWorkbench={vi.fn()}
        onOpenJoinBuilder={vi.fn()}
        onOpenDataGraphs={vi.fn()}
        onError={vi.fn()}
      />
    );

    const card = await screen.findByTestId('d360-sm-node-ssot__Individual__dlm');

    // Wheel zoom smoothly adjusts zoom without changing card coordinates (zero-jump)
    const canvas = screen.getByTestId('d360-sm-canvas');
    const leftBeforeWheel = card.style.left;
    const topBeforeWheel = card.style.top;
    fireEvent.wheel(canvas, { deltaY: -120, clientX: 200, clientY: 200 });
    fireEvent.wheel(canvas, { deltaY: 120, clientX: 200, clientY: 200 });
    expect(card.style.left).toBe(leftBeforeWheel);
    expect(card.style.top).toBe(topBeforeWheel);

    // Interactive category legend hides & restores Profile category
    const profileLegendBtn = screen.getByTitle('Hide Profile DMOs');
    fireEvent.click(profileLegendBtn);
    expect(screen.queryByTestId('d360-sm-node-ssot__Individual__dlm')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Show All Categories' }));
    await screen.findByTestId('d360-sm-node-ssot__Individual__dlm');

    // Open floating Navigator drawer and toggle rail filter chips & checkboxes (DLOs excluded, CIs kept)
    fireEvent.click(screen.getByRole('button', { name: 'Open navigator rail' }));
    expect(screen.queryByRole('button', { name: 'DLOs' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'CIs' }));
    fireEvent.click(screen.getByRole('button', { name: 'Unmapped' }));
    expect(onToggleUnmapped).toHaveBeenCalledWith(true);

    fireEvent.click(screen.getByLabelText(/Inferred UnifiedLink/i));
    fireEvent.click(screen.getByLabelText(/Hide unconnected/i));
    fireEvent.click(screen.getByLabelText(/Inactive relations/i));
    fireEvent.click(screen.getByLabelText(/System objects/i));
    expect(onToggleSystem).toHaveBeenCalledWith(true);

    // Search via toolbar quick search & rail search
    const quickSearch = screen.getByLabelText('Quick search Schema Map');
    fireEvent.change(quickSearch, { target: { value: 'Individual' } });
    fireEvent.change(quickSearch, { target: { value: '' } });

    // Collapse & expand cluster group header in tree rail
    const profileGroupBtn = screen.getByRole('button', { name: /Profile DMOs/i });
    fireEvent.click(profileGroupBtn);
    fireEvent.click(profileGroupBtn);

    // Double-click node to zoom + force re-hydrate + open inspector
    const cardAgain = screen.getByTestId('d360-sm-node-ssot__Individual__dlm');
    fireEvent.doubleClick(cardAgain);
    await screen.findByTestId('d360-sm-inspector');

    // Copy API name, manual ↻ Relations refresh, Copy SQL, Close inspector
    fireEvent.click(screen.getByTitle('Copy API name'));
    fireEvent.click(screen.getByRole('button', { name: /↻ Relations/i }));
    fireEvent.click(screen.getByRole('tab', { name: 'SQL Join' }));
    fireEvent.click(screen.getByRole('button', { name: 'Copy SQL' }));
    fireEvent.click(screen.getByRole('button', { name: 'Close inspector' }));
    expect(screen.queryByTestId('d360-sm-inspector')).toBeNull();

    // Background pan & toggleable minimap click + keyboard navigation
    const liveCanvas = screen.getByTestId('d360-sm-canvas');
    fireEvent.pointerDown(liveCanvas, { button: 0, pointerId: 2, clientX: 100, clientY: 100 });
    fireEvent.pointerMove(liveCanvas, { pointerId: 2, clientX: 140, clientY: 130 });
    fireEvent.pointerUp(liveCanvas, { pointerId: 2, clientX: 140, clientY: 130 });

    // Dragging starting on an edge pans the canvas instead of blocking; clicking an edge selects it
    const stage = liveCanvas.querySelector('.d360-sm-stage') as HTMLDivElement;
    const edgeHit = liveCanvas.querySelector('.d360-sm-edge-hit')!;
    const transformBeforeEdgeDrag = stage.style.transform;
    fireEvent.pointerDown(edgeHit, { button: 0, pointerId: 3, clientX: 200, clientY: 200 });
    fireEvent.pointerMove(liveCanvas, { pointerId: 3, clientX: 260, clientY: 250 });
    fireEvent.pointerUp(liveCanvas, { pointerId: 3, clientX: 260, clientY: 250 });
    expect(stage.style.transform).not.toBe(transformBeforeEdgeDrag);
    expect(screen.queryByTestId('d360-sm-inspector')).toBeNull();

    fireEvent.pointerDown(edgeHit, { button: 0, pointerId: 4, clientX: 200, clientY: 200 });
    fireEvent.pointerUp(liveCanvas, { pointerId: 4, clientX: 200, clientY: 200 });
    expect(await screen.findByTestId('d360-sm-inspector')).toBeTruthy();

    expect(screen.queryByLabelText('Schema Map minimap')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Map' }));
    const minimapSvg = screen.getByRole('button', { name: /Minimap viewport control/i });
    fireEvent.click(minimapSvg, { clientX: 40, clientY: 30 });

    const transformBeforeKeyPan = stage.style.transform;
    fireEvent.keyDown(minimapSvg, { key: 'ArrowRight' });
    expect(stage.style.transform).not.toBe(transformBeforeKeyPan);
    const transformAfterRight = stage.style.transform;
    fireEvent.keyDown(minimapSvg, { key: 'Home' });
    expect(stage.style.transform).not.toBe(transformAfterRight);
  });

  it('renders empty state when org is unselected', () => {
    render(
      <SchemaMapView
        projectId="proj-sm-ui"
        orgKey={null}
        dataspace="default"
        resolvedThemeMode="dark"
        catalog={null}
        catalogLoading={false}
        graphs={[]}
        showUnmappedDmos={false}
        onToggleUnmappedDmos={vi.fn()}
        showSystemObjects={false}
        onToggleSystemObjects={vi.fn()}
        onRefreshCatalog={vi.fn()}
        onMergeCatalogRelationships={vi.fn()}
        onReplaceCatalogObjects={vi.fn()}
        rpcCall={vi.fn()}
        onOpenSqlInWorkbench={vi.fn()}
        onOpenJoinBuilder={vi.fn()}
        onOpenDataGraphs={vi.fn()}
        onError={vi.fn()}
      />
    );
    expect(screen.getByTestId('d360-sm-empty-org')).toBeTruthy();
  });
});

describe('D360ProjectTab Schema Map tab integration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetProjectSessionStore();
    resetSqlWorkbenchStateStore();
    resetGraphViewStateStore();
    resetSchemaMapStateStore();
    mockContext = { projectId: 'proj-sm-ui', threadId: null };
    Object.defineProperty(window, 'innerWidth', { writable: true, configurable: true, value: 1400 });
  });

  afterEach(() => {
    cleanup();
  });

  it('prefills Preview SQL, Join Builder, SQL Join, and Data Graphs even when Query Studio already has existing tabs, and preserves Schema Map selection on return', async () => {
    const catalog = makeUiCatalog();
    let tabCounter = 1;
    const savedTabs: SqlTabRecord[] = [
      {
        id: 'tab-existing-1',
        projectId: 'proj-sm-ui',
        title: 'Query 1.sql',
        sql: '-- Existing query\nSELECT 1',
        dataspace: 'default',
        updatedAt: 1700000000000
      }
    ];

    const makeWorkbench = (): ProjectWorkbenchState => ({
      projectId: 'proj-sm-ui',
      projectName: 'Schema Map UI',
      projectPath: '/repos/sm-ui',
      tabs: [...savedTabs],
      binding: {
        projectId: 'proj-sm-ui',
        orgKey: 'd360-dev',
        dataspace: 'default',
        dataspaceSelected: true,
        dataspaceByOrg: { 'd360-dev': 'default' }
      },
      savedQueries: [],
      history: [],
      graphPresets: []
    });

    mockRpcCall.mockImplementation(async (method: string, args?: Record<string, unknown>) => {
      if (method === 'orgs.list') return SAMPLE_ORGS;
      if (method === 'workbench.load') return makeWorkbench();
      if (method === 'dataspaces.list') {
        return [{ name: 'default', label: 'Default', prefix: 'ds1_', status: 'ACTIVE' }];
      }
      if (method === 'catalog.getCached') return catalog;
      if (method === 'catalog.get') return catalog;
      if (method === 'graphs.list') return MULTI_GRAPHS;
      if (method === 'schemaMap.getLayout') return null;
      if (method === 'catalog.relationships') return catalog.objects[0].relationships ?? [];
      if (method === 'workbench.saveTab') {
        const p = args ?? {};
        const created: SqlTabRecord = {
          id: typeof p.id === 'string' && p.id ? p.id : `tab-handoff-${++tabCounter}`,
          projectId: 'proj-sm-ui',
          title: String(p.title ?? 'Query.sql'),
          sql: String(p.sql ?? ''),
          dataspace: String(p.dataspace ?? 'default'),
          updatedAt: Date.now()
        };
        const existingIdx = savedTabs.findIndex((t) => t.id === created.id);
        if (existingIdx >= 0) savedTabs[existingIdx] = created;
        else savedTabs.push(created);
        return created;
      }
      return null;
    });

    render(<D360ProjectTab />);

    // Wait for Query Studio existing tab to load first
    await waitFor(() => {
      const editor = screen.getByLabelText('SQL Editor') as HTMLTextAreaElement;
      expect(editor.value).toContain('-- Existing query');
    });

    // Switch to Schema Map, change card detail to Keys, select Contact Point Email, switch to 2-Hop + Relations tab
    fireEvent.click(screen.getByRole('button', { name: /Schema Map/i }));
    fireEvent.click(await screen.findByRole('button', { name: 'Keys' }));
    const emailCard = await screen.findByTestId('d360-sm-node-ssot__ContactPointEmail__dlm');
    fireEvent.click(emailCard);
    await screen.findByTestId('d360-sm-inspector');
    fireEvent.click(screen.getByRole('button', { name: '2-Hop' }));
    fireEvent.click(screen.getByRole('tab', { name: /Relations/i }));

    // 1. Click Preview SQL -> creates & activates a new tab with Contact Point Email preview SQL (NOT reverting to Query 1.sql)
    fireEvent.click(screen.getByRole('button', { name: 'Preview SQL' }));
    await waitFor(() => {
      const editor = screen.getByLabelText('SQL Editor') as HTMLTextAreaElement;
      expect(editor.value).toContain('FROM ssot__ContactPointEmail__dlm');
      expect(editor.value).toContain('LIMIT 50');
    });

    // 7. Return to Schema Map -> last selection, Inspector open + Relations tab, 2-Hop, and Keys detail are ALL preserved!
    fireEvent.click(screen.getByRole('button', { name: /Schema Map/i }));
    const restoredInspector = await screen.findByTestId('d360-sm-inspector');
    expect(restoredInspector.textContent).toContain('ssot__ContactPointEmail__dlm');
    expect(screen.getByRole('tab', { name: /Relations/i }).getAttribute('aria-selected')).toBe('true');
    expect(screen.getByRole('button', { name: '2-Hop' }).getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByRole('button', { name: 'Keys' }).getAttribute('aria-pressed')).toBe('true');

    // 3. Click Join Builder -> creates & activates new tab AND opens Join Builder drawer with Base + Joined table prefilled!
    fireEvent.click(screen.getByRole('button', { name: 'Join Builder' }));
    await waitFor(() => {
      const editor = screen.getByLabelText('SQL Editor') as HTMLTextAreaElement;
      expect(editor.value).toContain('FROM ssot__ContactPointEmail__dlm');
      const joinDrawer = screen.getByTestId('d360-join-builder-drawer');
      expect(joinDrawer).toBeTruthy();
      const baseSelect = screen.getByLabelText('Base FROM table') as HTMLSelectElement;
      expect(baseSelect.value).toBe('ssot__ContactPointEmail__dlm');
      const joinStep = screen.getByTestId('d360-join-step-0');
      expect(joinStep.textContent).toContain('ssot__Individual__dlm');
      expect(screen.getByTestId('d360-join-sql-preview').textContent).toContain('LEFT JOIN ssot__Individual__dlm');
    });

    // 4. Return to Schema Map (still selected!) -> SQL Join tab -> Open in Query Studio prefills the full JOIN query
    fireEvent.click(screen.getByRole('button', { name: /Schema Map/i }));
    await screen.findByTestId('d360-sm-inspector');
    fireEvent.click(screen.getByRole('tab', { name: 'SQL Join' }));
    fireEvent.click(screen.getByRole('button', { name: 'Open in Query Studio' }));
    await waitFor(() => {
      const editor = screen.getByLabelText('SQL Editor') as HTMLTextAreaElement;
      expect(editor.value).toContain('LEFT JOIN ssot__Individual__dlm');
      expect(editor.value).toContain('ssot__PartyId__c');
    });

    // 2. Return to Schema Map -> click Graphs (1) for Contact Point Email -> selects Unified_Profile_RT (NOT Account_Summary_STD!) and prefills lookup key
    fireEvent.click(screen.getByRole('button', { name: /Schema Map/i }));
    await screen.findByTestId('d360-sm-inspector');
    fireEvent.click(screen.getByRole('button', { name: /Graphs \(1\)/i }));
    await waitFor(() => {
      expect(screen.getByText(/Opened "Unified_Profile_RT" for ssot__ContactPointEmail__dlm/i)).toBeTruthy();
      const objectInput = screen.getByLabelText('Lookup object') as HTMLInputElement;
      const fieldInput = screen.getByLabelText('Lookup field') as HTMLInputElement;
      expect(objectInput.value).toBe('ssot__ContactPointEmail__dlm');
      expect(fieldInput.value).toBe('ssot__EmailAddress__c');
    });
  });

  it('does not race a starter Query 1.sql tab against a delayed Schema Map SQL handoff in an empty Data Space', async () => {
    const catalog = makeUiCatalog();
    const savedTabs: SqlTabRecord[] = [];
    const saveTabTitles: string[] = [];
    let resolveDelayedHandoffSave: ((tab: SqlTabRecord) => void) | null = null;
    let tabCounter = 0;
    let currentDataspace = 'default';

    // Start in default space, then switch to empty_ds while on Schema Map so Query Studio has 0 tabs for empty_ds
    const makeWorkbench = (): ProjectWorkbenchState => ({
      projectId: 'proj-sm-ui',
      projectName: 'Schema Map UI',
      projectPath: '/repos/sm-ui',
      tabs: [...savedTabs],
      binding: {
        projectId: 'proj-sm-ui',
        orgKey: 'd360-dev',
        dataspace: currentDataspace,
        dataspaceSelected: true,
        dataspaceByOrg: { 'd360-dev': currentDataspace }
      },
      savedQueries: [],
      history: [],
      graphPresets: []
    });

    mockRpcCall.mockImplementation(async (method: string, args?: Record<string, unknown>) => {
      if (method === 'orgs.list') return SAMPLE_ORGS;
      if (method === 'workbench.load') return makeWorkbench();
      if (method === 'dataspaces.list') {
        return [
          { name: 'default', label: 'Default', prefix: 'ds1_', status: 'ACTIVE' },
          { name: 'empty_ds', label: 'Empty Space', prefix: 'ds2_', status: 'ACTIVE' }
        ];
      }
      if (method === 'orgs.bindProject') {
        currentDataspace = String(args?.dataspace ?? 'default');
        return {
          projectId: 'proj-sm-ui',
          orgKey: 'd360-dev',
          dataspace: currentDataspace,
          dataspaceSelected: true,
          dataspaceByOrg: { 'd360-dev': currentDataspace }
        };
      }
      if (method === 'catalog.getCached' || method === 'catalog.get') {
        return { ...catalog, dataspace: String(args?.dataspace ?? 'default') };
      }
      if (method === 'graphs.list') return SAMPLE_GRAPHS;
      if (method === 'schemaMap.getLayout') return null;
      if (method === 'catalog.relationships') return catalog.objects[0].relationships ?? [];
      if (method === 'workbench.saveTab') {
        const p = args ?? {};
        const title = String(p.title ?? 'Query.sql');
        saveTabTitles.push(title);
        const created: SqlTabRecord = {
          id: typeof p.id === 'string' && p.id ? p.id : `tab-${++tabCounter}`,
          projectId: 'proj-sm-ui',
          title,
          sql: String(p.sql ?? ''),
          dataspace: String(p.dataspace ?? 'default'),
          updatedAt: Date.now()
        };
        if (created.dataspace === 'empty_ds' && title !== 'Query 1.sql') {
          return new Promise<SqlTabRecord>((resolve) => {
            resolveDelayedHandoffSave = (resolvedTab) => {
              savedTabs.push(resolvedTab);
              resolve(resolvedTab);
            };
          });
        }
        savedTabs.push(created);
        return created;
      }
      return null;
    });

    render(<D360ProjectTab />);

    // Switch to Schema Map, then switch Data Space to empty_ds (so SqlWorkbench has 0 tabs for empty_ds)
    fireEvent.click(await screen.findByRole('button', { name: /Schema Map/i }));
    const dsSelect = await screen.findByLabelText('Space');
    await waitFor(() => {
      expect(dsSelect.querySelector('option[value="empty_ds"]')).not.toBeNull();
    });
    fireEvent.change(dsSelect, { target: { value: 'empty_ds' } });
    await screen.findByText(/ds2_/i);

    const emailCard = await screen.findByTestId('d360-sm-node-ssot__ContactPointEmail__dlm');
    fireEvent.click(emailCard);
    await screen.findByTestId('d360-sm-inspector');

    // Trigger Preview SQL handoff into empty_ds while workbench.saveTab is delayed
    fireEvent.click(screen.getByRole('button', { name: 'Preview SQL' }));

    await waitFor(() => {
      expect(resolveDelayedHandoffSave).not.toBeNull();
    });

    // Give React effects a chance to flush while saveTab is still in flight
    await new Promise((r) => setTimeout(r, 30));

    // Only the handoff tab save should have fired for empty_ds — NO competing Query 1.sql starter tab
    const emptyDsSaves = mockRpcCall.mock.calls.filter(
      ([method, args]) => method === 'workbench.saveTab' && (args as Record<string, unknown>)?.dataspace === 'empty_ds'
    );
    expect(emptyDsSaves).toHaveLength(1);
    expect((emptyDsSaves[0][1] as Record<string, unknown>).title).toBe('ssot__ContactPointEmail__dlm.sql');

    // Resolve the delayed handoff save and verify the handed-off SQL is active in the editor
    resolveDelayedHandoffSave!({
      id: 'tab-delayed-handoff',
      projectId: 'proj-sm-ui',
      title: 'ssot__ContactPointEmail__dlm.sql',
      sql: 'SELECT *\nFROM ssot__ContactPointEmail__dlm\nLIMIT 50;',
      dataspace: 'empty_ds',
      updatedAt: Date.now()
    });

    await waitFor(() => {
      const editor = screen.getByLabelText('SQL Editor') as HTMLTextAreaElement;
      expect(editor.value).toContain('FROM ssot__ContactPointEmail__dlm');
    });
    expect(saveTabTitles.filter((t) => t === 'ssot__ContactPointEmail__dlm.sql')).toHaveLength(1);
  });

  it('maps negative world coordinates accurately in SchemaMapMinimap click and keyboard navigation', () => {
    const jumps: Array<[number, number]> = [];
    const layout = {
      clusters: [{ id: 'profile' as const, label: 'Profile', x: -200, y: -120, width: 320, height: 220 }],
      nodes: new Map([['n1', { id: 'n1', x: -180, y: -80, width: 220, height: 100, clusterId: 'profile' as const }]]),
      edges: [],
      bounds: { width: 400, height: 300 }
    };
    render(
      <SchemaMapMinimap
        layout={layout}
        viewport={{ x: 0, y: 0, zoom: 1 }}
        containerSize={{ width: 200, height: 120 }}
        selectedNodeId={null}
        onJumpToPoint={(wx, wy) => jumps.push([wx, wy])}
      />
    );
    const svg = screen.getByRole('button', { name: /Minimap viewport control/i });
    fireEvent.keyDown(svg, { key: 'ArrowLeft' });
    expect(jumps[0][0]).toBeGreaterThanOrEqual(-200);
    expect(jumps[0][0]).toBeLessThan(100);
    fireEvent.keyDown(svg, { key: 'Home' });
    // Center of [-200..400] x [-120..300] is (100, 90)
    expect(jumps[1]).toEqual([100, 90]);
  });

  it('retains failed Schema Map handoffs and lets users retry workbench.saveTab without repeating the Schema Map action', async () => {
    const savedTabs: SqlTabRecord[] = [];
    let failHandoffOnce = true;
    mockRpcCall.mockImplementation(async (method: string, args?: Record<string, unknown>) => {
      if (method === 'orgs.list') return SAMPLE_ORGS;
      if (method === 'workbench.load') {
        return {
          projectId: 'proj-sm-ui',
          projectName: 'Schema Map UI',
          projectPath: '/repos/sm-ui',
          binding: {
            projectId: 'proj-sm-ui',
            orgKey: 'd360-dev',
            dataspace: 'default',
            dataspaceSelected: true,
            dataspaceByOrg: { 'd360-dev': 'default' }
          },
          tabs: savedTabs.length > 0 ? savedTabs : [{ id: 'tab-init', projectId: 'proj-sm-ui', title: 'Query 1.sql', sql: 'SELECT 1', dataspace: 'default', updatedAt: 1 }],
          savedQueries: [],
          history: [],
          graphPresets: []
        } satisfies ProjectWorkbenchState;
      }
      if (method === 'dataspaces.list') return [{ name: 'default', label: 'Default', status: 'Active' }];
      if (method === 'catalog.getCached') return makeUiCatalog();
      if (method === 'graphs.list') return [];
      if (method === 'schemaMap.getLayout') return null;
      if (method === 'workbench.saveTab') {
        const p = args ?? {};
        if (String(p.title ?? '') === 'ssot__ContactPointEmail__dlm.sql' && failHandoffOnce) {
          failHandoffOnce = false;
          throw new Error('SQLite busy during handoff');
        }
        const created: SqlTabRecord = {
          id: 'tab-retried',
          projectId: 'proj-sm-ui',
          title: String(p.title ?? 'Query.sql'),
          sql: String(p.sql ?? ''),
          dataspace: 'default',
          updatedAt: Date.now()
        };
        savedTabs.push(created);
        return created;
      }
      return null;
    });

    render(<D360ProjectTab />);
    fireEvent.click(await screen.findByRole('button', { name: /Schema Map/i }));
    fireEvent.click(await screen.findByTestId('d360-sm-node-ssot__ContactPointEmail__dlm'));
    await screen.findByTestId('d360-sm-inspector');
    fireEvent.click(screen.getByRole('button', { name: 'Preview SQL' }));

    // Failure keeps Retry banner visible and avoids infinite loop
    const retryBtn = await screen.findByRole('button', { name: 'Retry' });
    expect(screen.getByText(/Could not save tab from Schema Map handoff/i)).toBeTruthy();
    fireEvent.click(retryBtn);

    await waitFor(() => {
      const editor = screen.getByLabelText('SQL Editor') as HTMLTextAreaElement;
      expect(editor.value).toContain('FROM ssot__ContactPointEmail__dlm');
    });
    expect(screen.queryByRole('button', { name: 'Retry' })).toBeNull();
  });
});
