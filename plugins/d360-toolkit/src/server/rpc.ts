import type { ZccPluginApi } from '@zana-ai/zcc-plugin-sdk/server';
import {
  DEFAULT_DATASPACE,
  type CatalogSectionKind,
  type D360ObjectSummary,
  type DataGraphLookupKey,
  type DataGraphQueryInput
} from '../shared/types.ts';
import type { D360Toolkit } from './d360-toolkit.ts';
import {
  sanitizeSqlTabExecutionState,
  sqlResultContextKey,
  type SqlResultsSessionStore
} from './sql-results-session-store.ts';
import { sanitizeSchemaMapPositions, type WorkbenchStore } from './workbench-store.ts';

const VALID_CATALOG_SECTIONS = new Set<CatalogSectionKind>(['dlo', 'ci', 'metadata', 'dmo-page']);

function asRecord(args: unknown): Record<string, unknown> {
  return args && typeof args === 'object' ? (args as Record<string, unknown>) : {};
}

function requireString(obj: Record<string, unknown>, key: string): string {
  const val = obj[key];
  if (typeof val !== 'string' || !val.trim()) {
    throw new Error(`Missing required string parameter "${key}".`);
  }
  return val.trim();
}

function optionalString(obj: Record<string, unknown>, key: string): string | undefined {
  const val = obj[key];
  return typeof val === 'string' && val.trim() ? val.trim() : undefined;
}

function requireCatalogSection(obj: Record<string, unknown>): CatalogSectionKind {
  const val = requireString(obj, 'section') as CatalogSectionKind;
  if (!VALID_CATALOG_SECTIONS.has(val)) {
    throw new Error(`Invalid catalog section "${val}". Expected dlo, ci, metadata, or dmo-page.`);
  }
  return val;
}

function parseLookupKeys(raw: unknown): DataGraphLookupKey[] {
  if (raw === undefined || raw === null) return [];
  if (!Array.isArray(raw)) {
    throw new Error('Invalid lookupKeys: expected an array of { fieldPath, value } objects.');
  }
  return raw.map((entry, idx) => {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
      throw new Error(`Invalid lookupKeys[${idx}]: expected an object with string fieldPath and value.`);
    }
    const rec = entry as Record<string, unknown>;
    if (typeof rec.fieldPath !== 'string' || typeof rec.value !== 'string') {
      throw new Error(`Invalid lookupKeys[${idx}]: fieldPath and value must be strings.`);
    }
    return { fieldPath: rec.fieldPath, value: rec.value };
  });
}

function registerOrgRpcHandlers(zcc: ZccPluginApi, toolkit: D360Toolkit): void {
  zcc.rpc.method('workbench.load', async (args) => {
    const p = asRecord(args);
    return toolkit.getProjectWorkbench(requireString(p, 'projectId'));
  });

  zcc.rpc.method('orgs.list', async (args) => {
    const p = asRecord(args);
    return toolkit.listOrgs(optionalString(p, 'projectId'));
  });

  zcc.rpc.method('orgs.connect', async (args) => {
    const p = asRecord(args);
    return toolkit.connectOrg({
      alias: optionalString(p, 'alias'),
      instanceUrl: optionalString(p, 'instanceUrl'),
      projectId: optionalString(p, 'projectId')
    });
  });

  zcc.rpc.method('orgs.disconnect', async (args) => {
    const p = asRecord(args);
    return toolkit.disconnectOrg({
      orgKey: requireString(p, 'orgKey'),
      projectId: optionalString(p, 'projectId')
    });
  });

  zcc.rpc.method('orgs.setPrefs', (args) => {
    const p = asRecord(args);
    const hasDefaultDataspaceKey = Object.prototype.hasOwnProperty.call(p, 'defaultDataspace');
    const defaultDataspace = hasDefaultDataspaceKey
      ? p.defaultDataspace === null
        ? null
        : typeof p.defaultDataspace === 'string'
          ? p.defaultDataspace.trim() || null
          : undefined
      : undefined;
    return toolkit.setOrgPrefs({
      orgKey: requireString(p, 'orgKey'),
      // null unpins the version so the org's latest supported version is used.
      apiVersion: p.apiVersion === null ? null : optionalString(p, 'apiVersion'),
      defaultDataspace,
      isProdOverride: typeof p.isProdOverride === 'boolean' || p.isProdOverride === null
        ? (p.isProdOverride as boolean | null)
        : undefined
    });
  });

  zcc.rpc.method('orgs.apiVersions', async (args) => {
    const p = asRecord(args);
    return toolkit.listApiVersions(requireString(p, 'orgKey'), { refresh: Boolean(p.refresh) });
  });

  zcc.rpc.method('orgs.refreshCredentials', async (args) => {
    const p = asRecord(args);
    return toolkit.refreshOrgCredentials({
      orgKey: requireString(p, 'orgKey'),
      projectId: optionalString(p, 'projectId'),
      // UI callers opt in to the browser fallback; default to silent-only.
      allowInteractive: p.allowInteractive === true,
      forceInteractive: p.forceInteractive === true
    });
  });

  zcc.rpc.method('orgs.confirmCredentialIdentity', async (args) => {
    const p = asRecord(args);
    return toolkit.confirmCredentialIdentity({
      orgKey: requireString(p, 'orgKey'),
      confirmationId: requireString(p, 'confirmationId'),
      projectId: optionalString(p, 'projectId')
    });
  });

  zcc.rpc.method('orgs.dismissCredentialIdentity', (args) => {
    const p = asRecord(args);
    return toolkit.dismissCredentialIdentity({
      orgKey: requireString(p, 'orgKey'),
      confirmationId: requireString(p, 'confirmationId')
    });
  });

  zcc.rpc.method('orgs.bindProject', (args) => {
    const p = asRecord(args);
    const hasExplicitDataspaceKey = Object.prototype.hasOwnProperty.call(p, 'dataspace');
    return toolkit.bindProjectOrg({
      projectId: requireString(p, 'projectId'),
      orgKey: optionalString(p, 'orgKey') ?? null,
      dataspace: hasExplicitDataspaceKey ? (optionalString(p, 'dataspace') ?? null) : undefined
    });
  });

  zcc.rpc.method('dataspaces.list', async (args) => {
    const p = asRecord(args);
    return toolkit.listDataSpaces(requireString(p, 'orgKey'), { refresh: Boolean(p.refresh) });
  });

  zcc.rpc.method('catalog.getCached', (args) => {
    const p = asRecord(args);
    return toolkit.getCachedCatalog(requireString(p, 'orgKey'), optionalString(p, 'dataspace'));
  });

  zcc.rpc.method('catalog.loadSection', async (args) => {
    const p = asRecord(args);
    return toolkit.loadCatalogSection(requireString(p, 'orgKey'), optionalString(p, 'dataspace'), {
      section: requireCatalogSection(p),
      offset: typeof p.offset === 'number' ? p.offset : undefined,
      limit: typeof p.limit === 'number' ? p.limit : undefined
    });
  });

  zcc.rpc.method('catalog.saveCache', (args) => {
    const p = asRecord(args);
    if (!Array.isArray(p.objects)) {
      throw new Error('Invalid objects: expected an array of D360ObjectSummary.');
    }
    return toolkit.saveCatalogCache({
      orgKey: requireString(p, 'orgKey'),
      dataspace: optionalString(p, 'dataspace'),
      dataspacePrefix: optionalString(p, 'dataspacePrefix'),
      includesUnmappedDmos: Boolean(p.includesUnmappedDmos),
      objects: p.objects as D360ObjectSummary[]
    });
  });

  zcc.rpc.method('catalog.get', async (args) => {
    const p = asRecord(args);
    return toolkit.getCatalog(requireString(p, 'orgKey'), optionalString(p, 'dataspace'), {
      refresh: Boolean(p.refresh),
      includeUnmappedDmos: Boolean(p.includeUnmappedDmos)
    });
  });

  zcc.rpc.method('catalog.describe', async (args) => {
    const p = asRecord(args);
    return toolkit.describeObject(
      requireString(p, 'orgKey'),
      optionalString(p, 'dataspace') ?? DEFAULT_DATASPACE,
      requireString(p, 'objectName')
    );
  });

  zcc.rpc.method('catalog.relationships', async (args) => {
    const p = asRecord(args);
    return toolkit.getObjectRelationships(
      requireString(p, 'orgKey'),
      optionalString(p, 'dataspace') ?? DEFAULT_DATASPACE,
      requireString(p, 'objectName'),
      {
        includeInactive: Boolean(p.includeInactive),
        persistToCache: Boolean(p.persistToCache)
      }
    );
  });

  zcc.rpc.method('catalog.syncAllRelationships', async (args) => {
    const p = asRecord(args);
    return toolkit.syncAllDmoRelationships(
      requireString(p, 'orgKey'),
      optionalString(p, 'dataspace') ?? DEFAULT_DATASPACE,
      { concurrency: typeof p.concurrency === 'number' ? p.concurrency : undefined }
    );
  });
}

function registerSchemaMapRpcHandlers(zcc: ZccPluginApi, store: WorkbenchStore): void {
  zcc.rpc.method('schemaMap.getLayout', (args) => {
    const p = asRecord(args);
    return store.getSchemaMapLayout(
      requireString(p, 'projectId'),
      requireString(p, 'orgKey'),
      optionalString(p, 'dataspace') ?? DEFAULT_DATASPACE
    );
  });

  zcc.rpc.method('schemaMap.saveLayout', (args) => {
    const p = asRecord(args);
    if (!p.positions || typeof p.positions !== 'object' || Array.isArray(p.positions)) {
      throw new Error('Invalid positions: expected a map of objectName to { x, y }.');
    }
    return store.saveSchemaMapLayout({
      projectId: requireString(p, 'projectId'),
      orgKey: requireString(p, 'orgKey'),
      dataspace: optionalString(p, 'dataspace') ?? DEFAULT_DATASPACE,
      positions: sanitizeSchemaMapPositions(p.positions)
    });
  });

  zcc.rpc.method('schemaMap.resetLayout', (args) => {
    const p = asRecord(args);
    store.deleteSchemaMapLayout(
      requireString(p, 'projectId'),
      requireString(p, 'orgKey'),
      optionalString(p, 'dataspace') ?? DEFAULT_DATASPACE
    );
    return { reset: true };
  });
}

function registerSqlRpcHandlers(zcc: ZccPluginApi, toolkit: D360Toolkit): void {
  zcc.rpc.method('sql.submit', async (args) => {
    const p = asRecord(args);
    return toolkit.submitSql({
      orgKey: requireString(p, 'orgKey'),
      dataspace: optionalString(p, 'dataspace'),
      sql: requireString(p, 'sql'),
      pageSize: typeof p.pageSize === 'number' ? p.pageSize : undefined,
      projectId: optionalString(p, 'projectId'),
      caller: 'ui'
    });
  });

  zcc.rpc.method('sql.status', async (args) => {
    const p = asRecord(args);
    return toolkit.getSqlStatus(
      requireString(p, 'orgKey'),
      requireString(p, 'queryId'),
      optionalString(p, 'dataspace'),
      typeof p.pageSize === 'number' ? p.pageSize : undefined,
      {
        waitTimeMs: typeof p.waitTimeMs === 'number' ? p.waitTimeMs : undefined,
        caller: 'ui'
      }
    );
  });

  zcc.rpc.method('sql.rows', async (args) => {
    const p = asRecord(args);
    return toolkit.getSqlRows(requireString(p, 'orgKey'), requireString(p, 'queryId'), {
      offset: typeof p.offset === 'number' ? p.offset : 0,
      limit: typeof p.limit === 'number' ? p.limit : undefined,
      dataspace: optionalString(p, 'dataspace'),
      omitSchema: typeof p.omitSchema === 'boolean' ? p.omitSchema : undefined,
      caller: 'ui'
    });
  });

  zcc.rpc.method('sql.cancel', async (args) => {
    const p = asRecord(args);
    return toolkit.cancelSql(
      requireString(p, 'orgKey'),
      requireString(p, 'queryId'),
      optionalString(p, 'dataspace'),
      { caller: 'ui' }
    );
  });

  zcc.rpc.method('sql.export', async (args) => {
    const p = asRecord(args);
    const format = p.format === 'json' ? 'json' : 'csv';
    return toolkit.exportSqlRows({
      orgKey: requireString(p, 'orgKey'),
      queryId: requireString(p, 'queryId'),
      dataspace: optionalString(p, 'dataspace'),
      format,
      maxRows: typeof p.maxRows === 'number' ? p.maxRows : undefined
    });
  });
}

function registerSqlSessionRpcHandlers(zcc: ZccPluginApi, sessionStore: SqlResultsSessionStore): void {
  zcc.rpc.method('sql.session.get', (args) => {
    const p = asRecord(args);
    const projectId = requireString(p, 'projectId');
    const orgKey = optionalString(p, 'orgKey') ?? null;
    const dataspace = optionalString(p, 'dataspace');
    const resultsByContext = sessionStore.getProjectSnapshot(projectId);
    const tabResults = dataspace ? (resultsByContext[sqlResultContextKey(orgKey, dataspace)] ?? {}) : {};
    return { projectId, resultsByContext, tabResults };
  });

  zcc.rpc.method('sql.session.setTab', (args) => {
    const p = asRecord(args);
    const entry = sanitizeSqlTabExecutionState(p.entry);
    if (!entry) {
      throw new Error('Invalid entry: expected a SqlTabExecutionState with a valid SQL result.');
    }
    const saved = sessionStore.setTabResult({
      projectId: requireString(p, 'projectId'),
      orgKey: optionalString(p, 'orgKey') ?? null,
      dataspace: optionalString(p, 'dataspace') ?? DEFAULT_DATASPACE,
      tabId: requireString(p, 'tabId'),
      entry
    });
    return { saved };
  });

  zcc.rpc.method('sql.session.clearTab', (args) => {
    const p = asRecord(args);
    const hasContext = Object.prototype.hasOwnProperty.call(p, 'orgKey') || Object.prototype.hasOwnProperty.call(p, 'dataspace');
    const cleared = sessionStore.clearTabResult({
      projectId: requireString(p, 'projectId'),
      ...(hasContext
        ? {
            orgKey: optionalString(p, 'orgKey') ?? null,
            dataspace: optionalString(p, 'dataspace') ?? DEFAULT_DATASPACE
          }
        : {}),
      tabId: requireString(p, 'tabId')
    });
    return { cleared };
  });

  zcc.rpc.method('sql.session.clearProject', (args) => {
    const p = asRecord(args);
    sessionStore.clearProject(optionalString(p, 'projectId'));
    return { cleared: true };
  });
}

function registerWorkbenchRpcHandlers(
  zcc: ZccPluginApi,
  store: WorkbenchStore,
  sessionStore: SqlResultsSessionStore
): void {
  zcc.rpc.method('workbench.saveTab', (args) => {
    const p = asRecord(args);
    return store.saveTab({
      id: optionalString(p, 'id'),
      projectId: requireString(p, 'projectId'),
      dataspace: optionalString(p, 'dataspace'),
      title: optionalString(p, 'title') ?? 'Untitled.sql',
      sql: typeof p.sql === 'string' ? p.sql : ''
    });
  });

  zcc.rpc.method('workbench.deleteTab', (args) => {
    const p = asRecord(args);
    const projectId = requireString(p, 'projectId');
    const tabId = requireString(p, 'tabId');
    store.deleteTab(projectId, tabId);
    sessionStore.deleteTabAcrossProject(projectId, tabId);
    return { deleted: true };
  });

  zcc.rpc.method('workbench.reorderTabs', (args) => {
    const p = asRecord(args);
    if (!Array.isArray(p.tabIds)) {
      throw new Error('Invalid tabIds: expected an array of tab ID strings.');
    }
    const tabIds = p.tabIds.map((entry, idx) => {
      if (typeof entry !== 'string' || !entry.trim()) {
        throw new Error(`Invalid tabIds[${idx}]: expected a non-empty string.`);
      }
      return entry.trim();
    });
    return store.reorderTabs(
      requireString(p, 'projectId'),
      optionalString(p, 'dataspace') ?? DEFAULT_DATASPACE,
      tabIds
    );
  });

  zcc.rpc.method('workbench.saveQuery', (args) => {
    const p = asRecord(args);
    return store.saveQuery({
      id: optionalString(p, 'id'),
      projectId: requireString(p, 'projectId'),
      title: requireString(p, 'title'),
      sql: requireString(p, 'sql'),
      dataspace: optionalString(p, 'dataspace')
    });
  });

  zcc.rpc.method('workbench.deleteSavedQuery', (args) => {
    const p = asRecord(args);
    store.deleteSavedQuery(requireString(p, 'projectId'), requireString(p, 'queryId'));
    return { deleted: true };
  });

  zcc.rpc.method('workbench.history', (args) => {
    const p = asRecord(args);
    return store.listHistory(
      requireString(p, 'projectId'),
      typeof p.limit === 'number' && Number.isFinite(p.limit) ? p.limit : 50
    );
  });
}

function registerGraphRpcHandlers(zcc: ZccPluginApi, toolkit: D360Toolkit, store: WorkbenchStore): void {
  zcc.rpc.method('graphs.list', async (args) => {
    const p = asRecord(args);
    return toolkit.listDataGraphs(requireString(p, 'orgKey'), optionalString(p, 'dataspace'));
  });

  zcc.rpc.method('graphs.query', async (args) => {
    const p = asRecord(args);
    const input: DataGraphQueryInput = {
      graphEntityName: requireString(p, 'graphEntityName'),
      graphType: p.graphType === 'real-time' ? 'real-time' : 'standard',
      dataspace: optionalString(p, 'dataspace'),
      mode: p.mode === 'id' ? 'id' : 'lookup',
      recordId: optionalString(p, 'recordId'),
      lookupKeys: p.lookupKeys !== undefined ? parseLookupKeys(p.lookupKeys) : undefined,
      fields: optionalString(p, 'fields'),
      filters: optionalString(p, 'filters'),
      live: Boolean(p.live),
      noCache: Boolean(p.noCache)
    };
    return toolkit.queryDataGraph(requireString(p, 'orgKey'), input, {
      projectId: optionalString(p, 'projectId'),
      recordHistory: p.recordHistory !== false
    });
  });

  zcc.rpc.method('graphs.history', (args) => {
    const p = asRecord(args);
    return store.listGraphHistory(
      requireString(p, 'projectId'),
      typeof p.limit === 'number' && Number.isFinite(p.limit) ? p.limit : 50
    );
  });

  zcc.rpc.method('graphs.refresh', async (args) => {
    const p = asRecord(args);
    return toolkit.refreshDataGraph(requireString(p, 'orgKey'), requireString(p, 'graphApiName'));
  });

  zcc.rpc.method('graphs.presets.save', (args) => {
    const p = asRecord(args);
    return store.saveGraphPreset({
      id: optionalString(p, 'id'),
      projectId: requireString(p, 'projectId'),
      name: requireString(p, 'name'),
      graphEntityName: requireString(p, 'graphEntityName'),
      dataspace: optionalString(p, 'dataspace') ?? DEFAULT_DATASPACE,
      mode: p.mode === 'id' ? 'id' : 'lookup',
      recordId: optionalString(p, 'recordId'),
      lookupKeys: p.lookupKeys !== undefined ? parseLookupKeys(p.lookupKeys) : [],
      fields: optionalString(p, 'fields'),
      filters: optionalString(p, 'filters'),
      live: Boolean(p.live),
      noCache: Boolean(p.noCache)
    });
  });

  zcc.rpc.method('graphs.presets.delete', (args) => {
    const p = asRecord(args);
    store.deleteGraphPreset(requireString(p, 'projectId'), requireString(p, 'presetId'));
    return { deleted: true };
  });
}

export function registerRpcHandlers(
  zcc: ZccPluginApi,
  toolkit: D360Toolkit,
  store: WorkbenchStore,
  sessionStore: SqlResultsSessionStore = toolkit.getSqlResultsSession()
): void {
  registerOrgRpcHandlers(zcc, toolkit);
  registerSchemaMapRpcHandlers(zcc, store);
  registerSqlRpcHandlers(zcc, toolkit);
  registerSqlSessionRpcHandlers(zcc, sessionStore);
  registerWorkbenchRpcHandlers(zcc, store, sessionStore);
  registerGraphRpcHandlers(zcc, toolkit, store);
}
