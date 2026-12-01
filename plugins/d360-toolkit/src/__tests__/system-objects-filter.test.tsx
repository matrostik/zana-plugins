// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ProjectOrgView } from '../app/ProjectOrgView.tsx';
import { SqlWorkbenchView } from '../app/SqlWorkbenchView.tsx';
import { resetSqlWorkbenchStateStore } from '../app/sqlWorkbenchStateStore.ts';
import { SHOW_SYSTEM_OBJECTS_STORAGE_KEY, readStoredBoolean, writeStoredBoolean } from '../app/ui-utils.ts';
import { isSystemD360Object } from '../shared/d360-utils.ts';
import type { SchemaCatalog, SqlTabRecord } from '../shared/types.ts';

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

function makeCatalogWithSystemObjects(): SchemaCatalog {
  return {
    orgKey: 'd360-dev',
    dataspace: 'default',
    cachedAt: Date.now(),
    includesUnmappedDmos: false,
    objects: [
      {
        name: 'Dg_Unified_Profile_FRAGMENT__dlm',
        displayName: 'DG Fragment',
        kind: 'dmo',
        mapped: true,
        fields: [{ name: 'ssot__Id__c', type: 'TEXT' }]
      },
      {
        name: 'ssotIndividualIr1_FRAGMENT15__dlm',
        displayName: 'Individual Fragment 15',
        kind: 'dmo',
        mapped: true,
        fields: [{ name: 'ssot__Id__c', type: 'TEXT' }]
      },
      {
        name: 'Profile_DG_VALUE__dlm',
        displayName: 'Profile DG Value',
        kind: 'dmo',
        mapped: true,
        fields: [{ name: 'json_blob__c', type: 'TEXT' }]
      },
      {
        name: 'ssot__Individual__dlm',
        displayName: 'Individual',
        kind: 'dmo',
        mapped: true,
        fields: [{ name: 'ssot__Id__c', type: 'TEXT', isPrimaryKey: true }]
      }
    ]
  };
}

describe('isSystemD360Object', () => {
  it('identifies Data Cloud system and Data Graph backing DMOs while keeping business DMOs visible', () => {
    expect(isSystemD360Object('Dg_UnifiedProfile_FRAGMENT__dlm')).toBe(true);
    expect(isSystemD360Object('dg_custom_graph_id__dlm')).toBe(true);
    expect(isSystemD360Object('ssotIndividualIr1_FRAGMENT15__dlm')).toBe(true);
    expect(isSystemD360Object('Individual_DG_VALUE__dlm')).toBe(true);
    expect(isSystemD360Object('Individual_DG_ID__dlm')).toBe(true);
    expect(isSystemD360Object('DataGraphStateTable__dlm')).toBe(true);
    expect(isSystemD360Object({ name: 'InternalArtifact__dlm', category: 'System' })).toBe(true);

    // Regular business DMOs/DLOs
    expect(isSystemD360Object('ssot__Individual__dlm')).toBe(false);
    expect(isSystemD360Object('UnifiedIndividual__dlm')).toBe(false);
    expect(isSystemD360Object('Customer_Id__dlm')).toBe(false);

    // Respects custom Data Space prefix 'dg' for normal objects, while still catching fragments
    expect(isSystemD360Object('dg_Individual__dlm', 'dg')).toBe(false);
    expect(isSystemD360Object('dg_Individual_FRAGMENT__dlm', 'dg')).toBe(true);
  });
});

describe('System objects visibility setting in Schema Explorer & Project Org settings', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', createMemoryStorage());
  });

  afterEach(() => {
    cleanup();
    resetSqlWorkbenchStateStore();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('hides system objects by default in Schema Explorer and reveals them when toggled on', async () => {
    const tab: SqlTabRecord = {
      id: 'tab-1',
      projectId: 'proj-1',
      dataspace: 'default',
      title: 'Query 1.sql',
      sql: 'SELECT * FROM ssot__Individual__dlm LIMIT 50',
      updatedAt: Date.now()
    };

    render(
      <SqlWorkbenchView
        projectId="proj-1"
        orgKey="d360-dev"
        dataspace="default"
        dataspaceLabel="Default"
        apiVersion="v66.0"
        catalog={makeCatalogWithSystemObjects()}
        catalogLoading={false}
        showUnmappedDmos={false}
        onToggleUnmappedDmos={vi.fn()}
        onRefreshCatalog={vi.fn()}
        tabs={[tab]}
        savedQueries={[]}
        history={[]}
        rpcCall={vi.fn().mockResolvedValue({})}
        onWorkbenchChanged={vi.fn()}
        onSwitchDataspace={vi.fn().mockResolvedValue(undefined)}
        onError={vi.fn()}
      />
    );

    const sidebar = within(screen.getByTestId('d360-schema-sidebar'));

    // Business DMO is visible; system objects are hidden by default
    expect(sidebar.getByText(/ssot__Individual__dlm/)).toBeTruthy();
    expect(sidebar.queryByText(/Dg_Unified_Profile_FRAGMENT__dlm/)).toBeNull();
    expect(sidebar.queryByText(/ssotIndividualIr1_FRAGMENT15__dlm/)).toBeNull();
    expect(sidebar.queryByText(/Profile_DG_VALUE__dlm/)).toBeNull();
    expect(sidebar.getByText('Show system objects (3 hidden)')).toBeTruthy();
    expect(sidebar.getByText('1 obj')).toBeTruthy();

    // Toggle "Show system objects" ON
    const sysCheckbox = sidebar.getByLabelText(/Show system objects/i) as HTMLInputElement;
    expect(sysCheckbox.checked).toBe(false);
    fireEvent.click(sysCheckbox);

    await waitFor(() => expect(sidebar.getByText(/Dg_Unified_Profile_FRAGMENT__dlm/)).toBeTruthy());
    expect(sidebar.getByText(/ssotIndividualIr1_FRAGMENT15__dlm/)).toBeTruthy();
    expect(sidebar.getByText(/Profile_DG_VALUE__dlm/)).toBeTruthy();
    expect(sidebar.getByText('4 obj')).toBeTruthy();
    expect(sidebar.getAllByText('sys')).toHaveLength(3);
  });

  it('exposes the Show system objects toggle in ProjectOrgView and persists boolean setting', () => {
    const onToggleSystemObjects = vi.fn();
    render(
      <ProjectOrgView
        projectId="proj-1"
        projectName="Demo Project"
        projectPath="/repo/demo"
        binding={null}
        activeOrgKey="d360-dev"
        activeDataspace="default"
        activeOrgDataspaces={[]}
        orgs={[]}
        orgsLoading={false}
        showSystemObjects={false}
        onToggleSystemObjects={onToggleSystemObjects}
        showUnmappedDmos={false}
        onToggleUnmappedDmos={vi.fn()}
        onRescanOrgs={vi.fn()}
        onBindOrg={vi.fn()}
        rpcCall={vi.fn().mockResolvedValue({})}
        onError={vi.fn()}
      />
    );

    expect(screen.getByText('Catalog & Display Settings')).toBeTruthy();
    const settingCheckbox = screen.getByLabelText(/Show system objects/i) as HTMLInputElement;
    expect(settingCheckbox.checked).toBe(false);
    fireEvent.click(settingCheckbox);
    expect(onToggleSystemObjects).toHaveBeenCalledWith(true);

    // Storage helpers persist true/false cleanly
    expect(readStoredBoolean(SHOW_SYSTEM_OBJECTS_STORAGE_KEY, false)).toBe(false);
    writeStoredBoolean(SHOW_SYSTEM_OBJECTS_STORAGE_KEY, true);
    expect(readStoredBoolean(SHOW_SYSTEM_OBJECTS_STORAGE_KEY, false)).toBe(true);
  });
});
