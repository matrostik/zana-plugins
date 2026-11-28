import type { ZccPluginApi } from '@zana-ai/zcc-plugin-sdk/server';
import {
  assertResolvedRoute,
  buildDataGraphQueryPath,
  formatRowsAsCsv,
  isValidApiVersion,
  normalizeDataGraphResult,
  truncateCellForAgent,
  validateReadOnlySql,
  validateSalesforceIdentifier
} from '../shared/d360-utils.ts';
import {
  AGENT_SQL_DEFAULT_ROWS,
  AGENT_SQL_MAX_ROWS,
  DEFAULT_API_VERSION,
  DEFAULT_DATASPACE,
  UI_SQL_EXPORT_MAX_ROWS,
  UI_SQL_PAGE_SIZE,
  type D360FieldInfo,
  type D360ObjectKind,
  type D360ObjectSummary,
  type DataGraphNode,
  type DataGraphQueryInput,
  type DataGraphQueryResult,
  type DataGraphSummary,
  type DataGraphType,
  type DataSpaceInfo,
  type OrgPrefs,
  type ProjectOrgBinding,
  type ProjectWorkbenchState,
  type SchemaCatalog,
  type SfOrgSummary,
  type SqlColumnInfo,
  type SqlExecutionResult,
  type SqlQueryStatusState,
  type TransportMode
} from '../shared/types.ts';
import type { SfTransport } from './sf-transport.ts';
import type { WorkbenchStore } from './workbench-store.ts';

export type LoggerLike = Pick<ZccPluginApi['log'], 'debug' | 'info' | 'warn' | 'error'>;

export interface ProjectInfo {
  id: string;
  name: string;
  path: string | null;
}

export interface D360ToolkitDeps {
  transport: SfTransport;
  store: WorkbenchStore;
  logger?: LoggerLike;
  defaultApiVersion?: () => string;
  resolveProject?: (projectId: string) => Promise<ProjectInfo | null>;
  sleep?: (ms: number) => Promise<void>;
  now?: () => number;
}

const MAX_UNMAPPED_DMO_PAGES = 15;
const DMO_PAGE_SIZE = 100;
const SQL_POLL_MAX_ATTEMPTS = 40;
const SQL_POLL_INTERVAL_MS = 350;

function inferObjectKind(name: string, entityType?: string): D360ObjectKind {
  const lower = name.toLowerCase();
  const typeLower = (entityType ?? '').toLowerCase();
  if (lower.endsWith('__dlm') || typeLower.includes('datamodel') || typeLower === 'dmo') return 'dmo';
  if (lower.endsWith('__dll') || typeLower.includes('datalake') || typeLower === 'dlo') return 'dlo';
  if (lower.endsWith('__cio') || typeLower.includes('insight') || typeLower === 'ci') return 'ci';
  return 'other';
}

function parseFieldsList(rawFields: unknown): D360FieldInfo[] {
  if (!Array.isArray(rawFields)) return [];
  const out: D360FieldInfo[] = [];
  for (const f of rawFields) {
    if (!f || typeof f !== 'object') continue;
    const rec = f as Record<string, unknown>;
    const name = String(rec.name ?? rec.developerName ?? rec.apiName ?? '').trim();
    if (!name) continue;
    out.push({
      name,
      displayName: typeof rec.displayName === 'string' ? rec.displayName : typeof rec.label === 'string' ? rec.label : undefined,
      type: String(rec.type ?? rec.dataType ?? rec.businessType ?? 'TEXT'),
      isPrimaryKey: Boolean(rec.isPrimaryKey ?? rec.primaryKey),
      isForeignKey: Boolean(rec.isForeignKey ?? rec.foreignKey),
      keyQualifier: typeof rec.keyQualifier === 'string' ? rec.keyQualifier : undefined,
      nullable: typeof rec.nullable === 'boolean' ? rec.nullable : undefined
    });
  }
  return out;
}

function parseMetadataEntities(raw: unknown): D360ObjectSummary[] {
  const list = Array.isArray(raw)
    ? raw
    : Array.isArray((raw as Record<string, unknown>)?.metadata)
      ? ((raw as Record<string, unknown>).metadata as unknown[])
      : [];

  const objects: D360ObjectSummary[] = [];
  for (const item of list) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const name = String(rec.name ?? rec.apiName ?? rec.developerName ?? '').trim();
    if (!name) continue;
    const pkNames = new Set(
      Array.isArray(rec.primaryKeys)
        ? rec.primaryKeys.map((pk) =>
            typeof pk === 'string' ? pk : String((pk as Record<string, unknown>)?.name ?? '')
          )
        : []
    );
    const fields = parseFieldsList(rec.fields).map((f) => ({
      ...f,
      isPrimaryKey: f.isPrimaryKey || pkNames.has(f.name)
    }));
    objects.push({
      name,
      displayName: String(rec.displayName ?? rec.label ?? name),
      kind: inferObjectKind(name, typeof rec.entityType === 'string' ? rec.entityType : undefined),
      category: typeof rec.category === 'string' ? rec.category : undefined,
      mapped: true,
      fields
    });
  }
  return objects;
}

function parseDloList(raw: unknown): D360ObjectSummary[] {
  const rec = (raw ?? {}) as Record<string, unknown>;
  const list = Array.isArray(raw)
    ? raw
    : Array.isArray(rec.dataLakeObjects)
      ? rec.dataLakeObjects
      : Array.isArray(rec.records)
        ? rec.records
        : [];
  const objects: D360ObjectSummary[] = [];
  for (const item of list) {
    if (!item || typeof item !== 'object') continue;
    const dlo = item as Record<string, unknown>;
    const name = String(dlo.name ?? dlo.developerName ?? dlo.apiName ?? '').trim();
    if (!name) continue;
    objects.push({
      name,
      displayName: String(dlo.label ?? dlo.displayName ?? name),
      kind: 'dlo',
      category: typeof dlo.category === 'string' ? dlo.category : undefined,
      mapped: true,
      fields: parseFieldsList(dlo.fields),
      totalRecords: typeof dlo.totalRecords === 'number' ? dlo.totalRecords : undefined
    });
  }
  return objects;
}

function parseCalculatedInsights(raw: unknown): D360ObjectSummary[] {
  const rec = (raw ?? {}) as Record<string, unknown>;
  const list = Array.isArray(raw)
    ? raw
    : Array.isArray(rec.collection)
      ? rec.collection
      : Array.isArray(rec.calculatedInsights)
        ? rec.calculatedInsights
        : Array.isArray(rec.records)
          ? rec.records
          : [];
  const objects: D360ObjectSummary[] = [];
  for (const item of list) {
    if (!item || typeof item !== 'object') continue;
    const ci = item as Record<string, unknown>;
    const name = String(ci.apiName ?? ci.name ?? ci.developerName ?? '').trim();
    if (!name) continue;
    const dims = parseFieldsList(ci.dimensions).map((f) => ({ ...f, type: `${f.type} (DIM)` }));
    const msrs = parseFieldsList(ci.measures).map((f) => ({ ...f, type: `${f.type} (MSR)` }));
    objects.push({
      name,
      displayName: String(ci.displayName ?? ci.label ?? name),
      kind: 'ci',
      category: typeof ci.definitionType === 'string' ? ci.definitionType : 'CalculatedInsight',
      mapped: true,
      fields: [...dims, ...msrs]
    });
  }
  return objects;
}

function parseDmoPage(raw: unknown): D360ObjectSummary[] {
  const rec = (raw ?? {}) as Record<string, unknown>;
  const list = Array.isArray(raw)
    ? raw
    : Array.isArray(rec.dataModelObjects)
      ? rec.dataModelObjects
      : Array.isArray(rec.records)
        ? rec.records
        : [];
  const objects: D360ObjectSummary[] = [];
  for (const item of list) {
    if (!item || typeof item !== 'object') continue;
    const dmo = item as Record<string, unknown>;
    const name = String(dmo.name ?? dmo.apiName ?? dmo.developerName ?? '').trim();
    if (!name) continue;
    objects.push({
      name,
      displayName: String(dmo.label ?? dmo.displayName ?? name),
      kind: 'dmo',
      category: typeof dmo.category === 'string' ? dmo.category : undefined,
      mapped: dmo.isEnabled === true,
      fields: parseFieldsList(dmo.fields)
    });
  }
  return objects;
}

function parseSqlStatusState(rawStatus: unknown): SqlQueryStatusState {
  const text = String(rawStatus ?? '').toUpperCase();
  if (text.includes('FINISH') || text === 'DONE' || text === 'SUCCEEDED' || text === 'COMPLETED') return 'FINISHED';
  if (text.includes('FAIL') || text.includes('ERROR')) return 'FAILED';
  if (text.includes('CANCEL')) return 'CANCELLED';
  if (text.includes('RUN') || text.includes('EXEC')) return 'RUNNING';
  return 'PENDING';
}

function normalizeSqlColumns(rawMeta: unknown): SqlColumnInfo[] {
  if (!Array.isArray(rawMeta)) return [];
  return rawMeta
    .filter((c): c is Record<string, unknown> => Boolean(c && typeof c === 'object'))
    .map((c) => ({
      name: String(c.name ?? c.columnName ?? 'col'),
      type: String(c.type ?? c.dataType ?? 'TEXT'),
      nullable: typeof c.nullable === 'boolean' ? c.nullable : undefined
    }));
}

function normalizeSqlRows(rawData: unknown, columns: readonly SqlColumnInfo[]): unknown[][] {
  if (!Array.isArray(rawData)) return [];
  return rawData.map((row) => {
    if (Array.isArray(row)) return row;
    if (row && typeof row === 'object') {
      const rec = row as Record<string, unknown>;
      if (Array.isArray(rec.rowData)) return rec.rowData;
      return columns.map((col) => rec[col.name] ?? null);
    }
    return [row];
  });
}

function parseSqlResponse(
  raw: unknown,
  fallbackQueryId: string,
  offset: number,
  pageSize: number,
  latencyMs: number,
  dataspace: string,
  transportMode: TransportMode
): SqlExecutionResult {
  const rec = (raw ?? {}) as Record<string, unknown>;
  const statusObj = (rec.status && typeof rec.status === 'object' ? rec.status : {}) as Record<string, unknown>;
  const queryId = String(rec.queryId ?? statusObj.queryId ?? fallbackQueryId);
  const rawCompletion = statusObj.completionStatus ?? rec.completionStatus ?? (Array.isArray(rec.data) ? 'FINISHED' : 'PENDING');
  const status = parseSqlStatusState(rawCompletion);
  const columns = normalizeSqlColumns(rec.metadata ?? rec.columns);
  const rows = normalizeSqlRows(rec.data ?? rec.rows, columns);
  const totalRaw = statusObj.rowCount ?? rec.totalRowCount ?? rec.rowCount;
  const totalRowCount = typeof totalRaw === 'number' && Number.isFinite(totalRaw) ? totalRaw : null;
  const returnedRowCount = rows.length;
  const hasMore =
    totalRowCount !== null
      ? offset + returnedRowCount < totalRowCount
      : returnedRowCount >= pageSize;
  const error =
    typeof statusObj.errorMessage === 'string'
      ? statusObj.errorMessage
      : typeof rec.errorMessage === 'string'
        ? rec.errorMessage
        : undefined;

  return {
    queryId,
    status,
    columns,
    rows,
    returnedRowCount,
    totalRowCount,
    offset,
    hasMore,
    latencyMs,
    dataspace,
    transportMode,
    warnings: [],
    error
  };
}

function detectDataGraphType(rec: Record<string, unknown>): DataGraphType {
  const explicit = String(
    rec.dataGraphType ?? rec.refreshType ?? rec.graphType ?? rec.type ?? ''
  ).toLowerCase();
  if (rec.isRealTime === true || explicit.includes('real') || explicit === 'rt') {
    return 'real-time';
  }
  return 'standard';
}

function parseDataGraphNode(raw: unknown, lookupCandidates: Set<string>): DataGraphNode | null {
  if (!raw || typeof raw !== 'object') return null;
  const rec = raw as Record<string, unknown>;
  const objectName = String(
    rec.developerName ?? rec.objectName ?? rec.apiName ?? rec.name ?? ''
  ).trim();
  if (!objectName) return null;

  const keyFields: string[] = [];
  const fields: string[] = [];
  const rawFields = Array.isArray(rec.fields) ? rec.fields : [];
  for (const f of rawFields) {
    if (typeof f === 'string') {
      fields.push(f);
      continue;
    }
    if (f && typeof f === 'object') {
      const fRec = f as Record<string, unknown>;
      const fName = String(fRec.developerName ?? fRec.name ?? fRec.apiName ?? '').trim();
      if (!fName) continue;
      fields.push(fName);
      if (fRec.isPrimaryKey || fRec.primaryKey || fRec.keyQualifier || /(id|email|phone|source)/i.test(fName)) {
        keyFields.push(fName);
        lookupCandidates.add(`${objectName}.${fName}`);
      }
    }
  }

  const rawChildren = Array.isArray(rec.relatedObjects)
    ? rec.relatedObjects
    : Array.isArray(rec.children)
      ? rec.children
      : Array.isArray(rec.childObjects)
        ? rec.childObjects
        : [];
  const children = rawChildren
    .map((c) => parseDataGraphNode(c, lookupCandidates))
    .filter((n): n is DataGraphNode => n !== null);

  return {
    objectName,
    developerName: typeof rec.developerName === 'string' ? rec.developerName : undefined,
    keyFields,
    fields,
    children
  };
}

function parseDataGraphsMetadata(raw: unknown, fallbackDataspace: string): DataGraphSummary[] {
  const rec = (raw ?? {}) as Record<string, unknown>;
  const list = Array.isArray(raw)
    ? raw
    : Array.isArray(rec.dataGraphMetadata)
      ? rec.dataGraphMetadata
      : Array.isArray(rec.dataGraphs)
        ? rec.dataGraphs
        : Array.isArray(rec.metadata)
          ? rec.metadata
          : [];

  const graphs: DataGraphSummary[] = [];
  for (const item of list) {
    if (!item || typeof item !== 'object') continue;
    const g = item as Record<string, unknown>;
    const apiName = String(g.developerName ?? g.apiName ?? g.dataGraphApiName ?? g.name ?? '').trim();
    if (!apiName) continue;
    const entityName = String(g.dataGraphEntityName ?? g.entityName ?? apiName).trim();
    const lookupCandidates = new Set<string>();
    const rootNode = parseDataGraphNode(g.primaryObject ?? g.rootObject ?? g.object, lookupCandidates);
    const primaryObjectName = String(
      g.primaryObjectName ?? rootNode?.objectName ?? 'Unknown__dlm'
    );
    if (lookupCandidates.size === 0 && primaryObjectName !== 'Unknown__dlm') {
      lookupCandidates.add(`${primaryObjectName}.ssot__Id__c`);
    }

    graphs.push({
      apiName,
      entityName,
      label: String(g.label ?? g.displayName ?? apiName),
      type: detectDataGraphType(g),
      primaryObjectName,
      dataspace: String(g.dataspaceName ?? g.dataspace ?? fallbackDataspace),
      status: String(g.status ?? 'Ready'),
      lastRefreshedAt: typeof g.lastRefreshDate === 'string' ? g.lastRefreshDate : undefined,
      lookupCandidates: Array.from(lookupCandidates),
      rootNode
    });
  }
  return graphs.sort((a, b) => {
    if (a.type !== b.type) return a.type === 'real-time' ? -1 : 1;
    return a.apiName.localeCompare(b.apiName);
  });
}

function clampPositiveInt(value: number | undefined, max: number, fallback: number): number {
  const numeric = typeof value === 'number' && Number.isFinite(value) ? value : fallback;
  return Math.min(max, Math.max(1, Math.floor(numeric)));
}

/**
 * Primary deep domain module for D360 Toolkit.
 * Shared by RPC handlers (UI), Read-Only Agent MCP tools, and the `zcc d360` CLI.
 */
export class D360Toolkit {
  private readonly transport: SfTransport;
  private readonly store: WorkbenchStore;
  private readonly logger?: LoggerLike;
  private readonly defaultApiVersion: () => string;
  private readonly resolveProject: (projectId: string) => Promise<ProjectInfo | null>;
  private readonly sleep: (ms: number) => Promise<void>;
  private readonly now: () => number;
  private readonly knownOrgKeys = new Map<string, string[]>();

  constructor(deps: D360ToolkitDeps) {
    this.transport = deps.transport;
    this.store = deps.store;
    this.logger = deps.logger;
    this.defaultApiVersion = deps.defaultApiVersion ?? (() => DEFAULT_API_VERSION);
    this.resolveProject = deps.resolveProject ?? (async () => null);
    this.sleep = deps.sleep ?? ((ms) => new Promise((r) => setTimeout(r, ms)));
    this.now = deps.now ?? (() => Date.now());
  }

  private recordOrgAliases(orgs: readonly SfOrgSummary[]): void {
    for (const org of orgs) {
      const keys = [org.alias, org.username].filter((k): k is string => Boolean(k));
      for (const key of keys) {
        this.knownOrgKeys.set(key, keys);
      }
    }
  }

  private findPrefsInMap(orgKey: string, prefsMap: Map<string, OrgPrefs>): OrgPrefs | undefined {
    const cleanKey = orgKey.trim();
    const direct = prefsMap.get(cleanKey);
    if (direct) return direct;
    const aliases = this.knownOrgKeys.get(cleanKey) ?? [];
    for (const candidate of aliases) {
      const hit = prefsMap.get(candidate);
      if (hit) return hit;
    }
    return undefined;
  }

  private isSameOrg(a: string | null | undefined, b: string | null | undefined): boolean {
    if (!a || !b) return false;
    if (a === b) return true;
    const aliases = this.knownOrgKeys.get(a);
    return Boolean(aliases?.includes(b));
  }

  private async resolveOrgPrefs(orgKey: string, projectPath?: string | null): Promise<OrgPrefs> {
    const cleanKey = orgKey.trim();
    const prefsMap = this.store.listAllOrgPrefs();
    const cached = this.findPrefsInMap(cleanKey, prefsMap);
    if (cached) return cached;

    if (prefsMap.size > 0 && !this.knownOrgKeys.has(cleanKey)) {
      try {
        const discovered = await this.transport.listOrgs(projectPath ?? undefined);
        this.recordOrgAliases(discovered);
        const resolved = this.findPrefsInMap(cleanKey, prefsMap);
        if (resolved) return resolved;
      } catch (err) {
        this.logger?.debug(`Unable to resolve alias/username mapping for ${cleanKey}: ${String(err)}`);
      }
    }

    return {
      orgKey: cleanKey,
      apiVersion: this.defaultApiVersion(),
      defaultDataspace: DEFAULT_DATASPACE,
      isProdOverride: null
    };
  }

  getApiVersion(orgKey: string): string {
    const prefsMap = this.store.listAllOrgPrefs();
    return this.findPrefsInMap(orgKey, prefsMap)?.apiVersion ?? this.defaultApiVersion();
  }

  private async resolveApiVersion(orgKey: string): Promise<string> {
    return (await this.resolveOrgPrefs(orgKey)).apiVersion;
  }

  async resolveOrgForProject(projectId?: string, explicitOrg?: string): Promise<{
    orgKey: string;
    dataspace: string;
    projectPath: string | null;
  }> {
    const project = projectId ? await this.resolveProject(projectId) : null;
    const projectPath = project?.path ?? null;
    const binding = projectId ? this.store.getProjectBinding(projectId) : null;

    const orgKey =
      explicitOrg?.trim() ||
      binding?.orgKey ||
      this.transport.detectProjectDefaultOrg(projectPath) ||
      '';

    if (!orgKey) {
      throw new Error(
        'No Salesforce org selected for this project. Open the D360 Toolkit tab to choose or connect an org.'
      );
    }

    const prefs = await this.resolveOrgPrefs(orgKey, projectPath);
    const matchesBoundOrg = Boolean(
      binding?.orgKey && (!explicitOrg?.trim() || this.isSameOrg(binding.orgKey, orgKey))
    );
    const dataspace = (matchesBoundOrg ? binding?.dataspace : undefined) || prefs.defaultDataspace || DEFAULT_DATASPACE;
    return { orgKey, dataspace, projectPath };
  }

  async getProjectWorkbench(projectId: string): Promise<ProjectWorkbenchState> {
    const project = await this.resolveProject(projectId);
    const projectPath = project?.path ?? null;
    const detectedSfDefaultOrg = this.transport.detectProjectDefaultOrg(projectPath);
    const savedBinding = this.store.getProjectBinding(projectId);
    const effectiveOrgKey = savedBinding.orgKey ?? detectedSfDefaultOrg;
    let effectiveDataspace = savedBinding.dataspace;
    if (!savedBinding.orgKey && effectiveOrgKey) {
      const prefs = await this.resolveOrgPrefs(effectiveOrgKey, projectPath);
      effectiveDataspace = prefs.defaultDataspace || DEFAULT_DATASPACE;
    }
    const binding: ProjectOrgBinding = {
      projectId: savedBinding.projectId,
      orgKey: effectiveOrgKey,
      dataspace: effectiveDataspace,
      detectedSfDefaultOrg
    };

    return {
      projectId,
      projectName: project?.name ?? projectId,
      projectPath,
      binding,
      tabs: this.store.listTabs(projectId),
      savedQueries: this.store.listSavedQueries(projectId),
      history: this.store.listHistory(projectId),
      graphPresets: this.store.listGraphPresets(projectId),
      cliStatus: this.transport.getCliStatus?.()
    };
  }

  async listOrgs(projectId?: string): Promise<SfOrgSummary[]> {
    const project = projectId ? await this.resolveProject(projectId) : null;
    const rawOrgs = await this.transport.listOrgs(project?.path ?? undefined);
    this.recordOrgAliases(rawOrgs);
    const prefsMap = this.store.listAllOrgPrefs();

    return rawOrgs.map((org) => {
      const key = org.alias ?? org.username;
      const prefs = this.findPrefsInMap(key, prefsMap) ?? this.findPrefsInMap(org.username, prefsMap);
      if (!prefs) return org;
      return {
        ...org,
        apiVersion: prefs.apiVersion,
        defaultDataspace: prefs.defaultDataspace,
        isProd: prefs.isProdOverride !== null ? prefs.isProdOverride : org.isProd
      };
    });
  }

  async connectOrg(input: { alias?: string; instanceUrl?: string; projectId?: string }): Promise<SfOrgSummary[]> {
    const project = input.projectId ? await this.resolveProject(input.projectId) : null;
    await this.transport.loginOrg({
      alias: input.alias,
      instanceUrl: input.instanceUrl,
      cwd: project?.path ?? undefined
    });
    return this.listOrgs(input.projectId);
  }

  async disconnectOrg(input: { orgKey: string; projectId?: string }): Promise<SfOrgSummary[]> {
    const orgKey = input.orgKey.trim();
    if (!orgKey) {
      throw new Error('Target Salesforce org is required.');
    }
    const project = input.projectId ? await this.resolveProject(input.projectId) : null;
    const relatedKeys = this.knownOrgKeys.get(orgKey) ?? [orgKey];
    await this.transport.logoutOrg({
      orgKey,
      cwd: project?.path ?? undefined
    });
    this.store.clearOrgConnectionData(relatedKeys);
    for (const k of relatedKeys) {
      this.knownOrgKeys.delete(k);
    }
    return this.listOrgs(input.projectId);
  }

  setOrgPrefs(input: {
    orgKey: string;
    apiVersion?: string;
    defaultDataspace?: string;
    isProdOverride?: boolean | null;
  }): OrgPrefs {
    const cleanKey = input.orgKey.trim();
    const prefsMap = this.store.listAllOrgPrefs();
    const existing = this.findPrefsInMap(cleanKey, prefsMap) ?? this.store.getOrgPrefs(cleanKey, this.defaultApiVersion());
    const apiVersion = input.apiVersion?.trim() || existing.apiVersion;
    if (!isValidApiVersion(apiVersion)) {
      throw new Error(`Invalid Salesforce API version "${apiVersion}". Expected format like "v65.0".`);
    }
    return this.store.saveOrgPrefs({
      orgKey: existing.orgKey || cleanKey,
      apiVersion,
      defaultDataspace: input.defaultDataspace?.trim() || existing.defaultDataspace,
      isProdOverride: input.isProdOverride !== undefined ? input.isProdOverride : existing.isProdOverride
    });
  }

  bindProjectOrg(input: { projectId: string; orgKey: string | null; dataspace?: string }): ProjectOrgBinding {
    return this.store.saveProjectBinding({
      projectId: input.projectId,
      orgKey: input.orgKey?.trim() || null,
      dataspace: input.dataspace?.trim() || DEFAULT_DATASPACE
    });
  }

  async listDataSpaces(orgKey: string): Promise<DataSpaceInfo[]> {
    const version = await this.resolveApiVersion(orgKey);
    try {
      const res = await this.transport.request<Record<string, unknown>>(orgKey, {
        method: 'GET',
        path: `/services/data/${version}/ssot/data-spaces`
      });
      const list = Array.isArray(res.data)
        ? res.data
        : Array.isArray(res.data?.dataSpaces)
          ? res.data.dataSpaces
          : Array.isArray(res.data?.records)
            ? res.data.records
            : [];

      const spaces: DataSpaceInfo[] = [];
      for (const item of list) {
        if (!item || typeof item !== 'object') continue;
        const rec = item as Record<string, unknown>;
        const name = String(rec.name ?? rec.apiName ?? rec.developerName ?? '').trim();
        if (!name) continue;
        spaces.push({
          name,
          label: String(rec.label ?? rec.displayName ?? name),
          prefix: typeof rec.prefix === 'string' ? rec.prefix : undefined,
          status: typeof rec.status === 'string' ? rec.status : undefined
        });
      }
      return spaces.length > 0 ? spaces : [{ name: DEFAULT_DATASPACE, label: 'Default' }];
    } catch (err) {
      this.logger?.warn(`Failed to list data spaces for ${orgKey}; falling back to default: ${String(err)}`);
      return [{ name: DEFAULT_DATASPACE, label: 'Default' }];
    }
  }

  async getCatalog(
    orgKey: string,
    dataspace = DEFAULT_DATASPACE,
    options: { refresh?: boolean; includeUnmappedDmos?: boolean } = {}
  ): Promise<SchemaCatalog> {
    const ds = dataspace.trim() || DEFAULT_DATASPACE;
    const includeUnmapped = Boolean(options.includeUnmappedDmos);

    if (!options.refresh) {
      const cached = this.store.getCachedCatalog(orgKey, ds);
      if (cached && (!includeUnmapped || cached.includesUnmappedDmos)) {
        return cached;
      }
    }

    const version = await this.resolveApiVersion(orgKey);
    const dsParam = encodeURIComponent(ds);

    const [metaRes, dloRes, ciRes] = await Promise.allSettled([
      this.transport.request(orgKey, {
        method: 'GET',
        path: `/services/data/${version}/ssot/metadata?dataspace=${dsParam}`
      }),
      this.transport.request(orgKey, {
        method: 'GET',
        path: `/services/data/${version}/ssot/data-lake-objects?dataspace=${dsParam}`
      }),
      this.transport.request(orgKey, {
        method: 'GET',
        path: `/services/data/${version}/ssot/calculated-insights?dataspace=${dsParam}&batchSize=300`
      })
    ]);

    const byName = new Map<string, D360ObjectSummary>();
    const mergeObject = (obj: D360ObjectSummary) => {
      const existing = byName.get(obj.name);
      if (!existing) {
        byName.set(obj.name, obj);
        return;
      }
      byName.set(obj.name, {
        ...existing,
        ...obj,
        mapped: existing.mapped || obj.mapped,
        fields: obj.fields.length >= existing.fields.length ? obj.fields : existing.fields,
        totalRecords: obj.totalRecords ?? existing.totalRecords
      });
    };

    if (metaRes.status === 'fulfilled') parseMetadataEntities(metaRes.value.data).forEach(mergeObject);
    if (dloRes.status === 'fulfilled') parseDloList(dloRes.value.data).forEach(mergeObject);
    if (ciRes.status === 'fulfilled') parseCalculatedInsights(ciRes.value.data).forEach(mergeObject);

    if (includeUnmapped) {
      await this.loadUnmappedDmos(orgKey, version, dsParam, mergeObject);
    }

    if (byName.size === 0 && metaRes.status === 'rejected') {
      throw metaRes.reason;
    }

    const catalog: SchemaCatalog = {
      orgKey,
      dataspace: ds,
      cachedAt: this.now(),
      includesUnmappedDmos: includeUnmapped,
      objects: Array.from(byName.values()).sort((a, b) => a.name.localeCompare(b.name))
    };
    this.store.saveCachedCatalog(catalog);
    return catalog;
  }

  private async loadUnmappedDmos(
    orgKey: string,
    version: string,
    dsParam: string,
    mergeObject: (obj: D360ObjectSummary) => void
  ): Promise<void> {
    for (let page = 0; page < MAX_UNMAPPED_DMO_PAGES; page++) {
      const offset = page * DMO_PAGE_SIZE;
      const res = await this.transport.request(orgKey, {
        method: 'GET',
        path: `/services/data/${version}/ssot/data-model-objects?dataspace=${dsParam}&limit=${DMO_PAGE_SIZE}&offset=${offset}`
      });
      const batch = parseDmoPage(res.data);
      batch.forEach(mergeObject);
      if (batch.length < DMO_PAGE_SIZE) break;
    }
  }

  async describeObject(
    orgKey: string,
    dataspace: string,
    objectName: string
  ): Promise<D360ObjectSummary> {
    const cleanName = validateSalesforceIdentifier(objectName, 'Object name');
    const ds = dataspace.trim() || DEFAULT_DATASPACE;

    const cached = this.store.getCachedCatalog(orgKey, ds);
    const fromCache = cached?.objects.find((o) => o.name.toLowerCase() === cleanName.toLowerCase());
    if (fromCache && fromCache.fields.length > 0) {
      return fromCache;
    }

    const version = await this.resolveApiVersion(orgKey);
    const kind = inferObjectKind(cleanName);
    const encoded = encodeURIComponent(cleanName);
    const endpoint =
      kind === 'dlo'
        ? `/services/data/${version}/ssot/data-lake-objects/${encoded}`
        : kind === 'ci'
          ? `/services/data/${version}/ssot/calculated-insights/${encoded}`
          : `/services/data/${version}/ssot/data-model-objects/${encoded}`;

    const res = await this.transport.request<Record<string, unknown>>(orgKey, {
      method: 'GET',
      path: endpoint
    });
    const rec = (res.data ?? {}) as Record<string, unknown>;
    const fields =
      kind === 'ci'
        ? [
            ...parseFieldsList(rec.dimensions).map((f) => ({ ...f, type: `${f.type} (DIM)` })),
            ...parseFieldsList(rec.measures).map((f) => ({ ...f, type: `${f.type} (MSR)` }))
          ]
        : parseFieldsList(rec.fields);

    return {
      name: String(rec.name ?? rec.apiName ?? cleanName),
      displayName: String(rec.label ?? rec.displayName ?? cleanName),
      kind,
      category: typeof rec.category === 'string' ? rec.category : fromCache?.category,
      mapped: fromCache?.mapped ?? true,
      fields
    };
  }

  async submitSql(params: {
    orgKey: string;
    dataspace?: string;
    sql: string;
    pageSize?: number;
    projectId?: string;
  }): Promise<SqlExecutionResult> {
    const validation = validateReadOnlySql(params.sql);
    if (!validation.ok) {
      throw new Error(validation.error);
    }
    const ds = params.dataspace?.trim() || DEFAULT_DATASPACE;
    const version = await this.resolveApiVersion(params.orgKey);
    const pageSize = clampPositiveInt(params.pageSize, UI_SQL_PAGE_SIZE, UI_SQL_PAGE_SIZE);

    let result: SqlExecutionResult;
    try {
      const res = await this.transport.request(params.orgKey, {
        method: 'POST',
        path: `/services/data/${version}/ssot/query-sql?dataspace=${encodeURIComponent(ds)}`,
        body: { sql: validation.normalizedSql, rowLimit: pageSize }
      });
      result = parseSqlResponse(
        res.data,
        'sync',
        0,
        pageSize,
        res.latencyMs,
        ds,
        res.transportMode
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      if (params.projectId) {
        this.store.recordHistory({
          projectId: params.projectId,
          orgKey: params.orgKey,
          dataspace: ds,
          sql: validation.normalizedSql,
          status: 'FAILED',
          rowCount: 0,
          latencyMs: 0,
          error: message
        });
      }
      throw err;
    }

    if (params.projectId) {
      this.store.recordHistory({
        projectId: params.projectId,
        orgKey: params.orgKey,
        dataspace: ds,
        sql: validation.normalizedSql,
        status: result.status,
        rowCount: result.totalRowCount ?? result.returnedRowCount,
        latencyMs: result.latencyMs,
        error: result.error
      }, result.queryId === 'sync' ? undefined : result.queryId);
    }
    return result;
  }

  async getSqlStatus(orgKey: string, queryId: string, dataspace = DEFAULT_DATASPACE): Promise<SqlExecutionResult> {
    const version = await this.resolveApiVersion(orgKey);
    const res = await this.transport.request(orgKey, {
      method: 'GET',
      path: `/services/data/${version}/ssot/query-sql/${encodeURIComponent(queryId)}?dataspace=${encodeURIComponent(dataspace)}`
    });
    const result = parseSqlResponse(
      res.data,
      queryId,
      0,
      UI_SQL_PAGE_SIZE,
      res.latencyMs,
      dataspace,
      res.transportMode
    );
    if (result.status !== 'PENDING' && result.status !== 'RUNNING') {
      this.store.finishQueryHistory(orgKey, dataspace, queryId, result);
    }
    return result;
  }

  async getSqlRows(
    orgKey: string,
    queryId: string,
    options: { offset?: number; limit?: number; dataspace?: string } = {}
  ): Promise<SqlExecutionResult> {
    const version = await this.resolveApiVersion(orgKey);
    const ds = options.dataspace?.trim() || DEFAULT_DATASPACE;
    const rawOffset = typeof options.offset === 'number' && Number.isFinite(options.offset) ? options.offset : 0;
    const offset = Math.max(0, Math.floor(rawOffset));
    const limit = clampPositiveInt(options.limit, UI_SQL_PAGE_SIZE, UI_SQL_PAGE_SIZE);

    const res = await this.transport.request(orgKey, {
      method: 'GET',
      path: `/services/data/${version}/ssot/query-sql/${encodeURIComponent(queryId)}/rows?dataspace=${encodeURIComponent(ds)}&offset=${offset}&rowLimit=${limit}`
    });
    return parseSqlResponse(res.data, queryId, offset, limit, res.latencyMs, ds, res.transportMode);
  }

  async cancelSql(orgKey: string, queryId: string, dataspace = DEFAULT_DATASPACE): Promise<{ cancelled: true }> {
    const version = await this.resolveApiVersion(orgKey);
    const response = await this.transport.request(orgKey, {
      method: 'DELETE',
      path: `/services/data/${version}/ssot/query-sql/${encodeURIComponent(queryId)}?dataspace=${encodeURIComponent(dataspace)}`
    });
    this.store.finishQueryHistory(orgKey, dataspace, queryId, {
      status: 'CANCELLED',
      totalRowCount: null,
      returnedRowCount: 0,
      latencyMs: response.latencyMs
    });
    return { cancelled: true };
  }

  /**
   * Poll an async query to completion; enforces caller row/cell caps for MCP agents & CLI.
   */
  async executeSqlToCompletion(params: {
    orgKey: string;
    dataspace?: string;
    sql: string;
    caller: 'ui' | 'agent' | 'cli';
    maxRows?: number;
    projectId?: string;
  }): Promise<SqlExecutionResult> {
    const ds = params.dataspace?.trim() || DEFAULT_DATASPACE;
    const limit =
      params.caller === 'agent'
        ? clampPositiveInt(params.maxRows, AGENT_SQL_MAX_ROWS, AGENT_SQL_DEFAULT_ROWS)
        : clampPositiveInt(params.maxRows, UI_SQL_PAGE_SIZE, UI_SQL_PAGE_SIZE);

    const start = this.now();
    let result = await this.submitSql({
      orgKey: params.orgKey,
      dataspace: ds,
      sql: params.sql,
      pageSize: limit,
      projectId: params.projectId
    });

    let attempts = 0;
    while ((result.status === 'PENDING' || result.status === 'RUNNING') && attempts < SQL_POLL_MAX_ATTEMPTS) {
      attempts++;
      await this.sleep(SQL_POLL_INTERVAL_MS);
      result = await this.getSqlStatus(params.orgKey, result.queryId, ds);
    }

    if (result.status === 'FINISHED' && result.rows.length === 0 && (result.totalRowCount ?? 1) > 0 && result.queryId !== 'sync') {
      result = await this.getSqlRows(params.orgKey, result.queryId, { offset: 0, limit, dataspace: ds });
    }

    const trimmedRows = result.rows.slice(0, limit);
    const finalRows =
      params.caller === 'agent'
        ? trimmedRows.map((row) => row.map((cell) => truncateCellForAgent(cell)))
        : trimmedRows;

    const warnings = [...result.warnings];
    if (result.totalRowCount !== null && result.totalRowCount > finalRows.length) {
      warnings.push(`Showing ${finalRows.length} of ${result.totalRowCount} rows (caller cap: ${limit}).`);
    }

    return {
      ...result,
      rows: finalRows,
      returnedRowCount: finalRows.length,
      latencyMs: Math.max(result.latencyMs, this.now() - start),
      warnings
    };
  }

  async exportSqlRows(params: {
    orgKey: string;
    queryId: string;
    dataspace?: string;
    format: 'csv' | 'json';
    maxRows?: number;
  }): Promise<{ content: string; rowCount: number; truncated: boolean }> {
    const cap = clampPositiveInt(params.maxRows, UI_SQL_EXPORT_MAX_ROWS, UI_SQL_EXPORT_MAX_ROWS);
    const ds = params.dataspace?.trim() || DEFAULT_DATASPACE;
    const allRows: unknown[][] = [];
    let columns: SqlColumnInfo[] = [];
    let offset = 0;
    let truncated = false;

    while (allRows.length < cap) {
      const remaining = cap - allRows.length;
      const page = await this.getSqlRows(params.orgKey, params.queryId, {
        offset,
        limit: Math.min(UI_SQL_PAGE_SIZE, remaining),
        dataspace: ds
      });
      if (columns.length === 0) columns = page.columns;
      allRows.push(...page.rows);
      offset += page.rows.length;
      if (!page.hasMore || page.rows.length === 0) break;
      if (allRows.length >= cap) {
        truncated = true;
        break;
      }
    }

    const content =
      params.format === 'csv'
        ? formatRowsAsCsv(columns, allRows)
        : JSON.stringify(
            allRows.map((row) => {
              const obj: Record<string, unknown> = {};
              columns.forEach((c, idx) => {
                obj[c.name] = row[idx] ?? null;
              });
              return obj;
            }),
            null,
            2
          );
    return { content, rowCount: allRows.length, truncated };
  }

  async listDataGraphs(orgKey: string, dataspace = DEFAULT_DATASPACE): Promise<DataGraphSummary[]> {
    const version = await this.resolveApiVersion(orgKey);
    const ds = dataspace.trim() || DEFAULT_DATASPACE;
    const res = await this.transport.request(orgKey, {
      method: 'GET',
      path: `/services/data/${version}/ssot/data-graphs/metadata?dataspace=${encodeURIComponent(ds)}`
    });
    return parseDataGraphsMetadata(res.data, ds);
  }

  async queryDataGraph(orgKey: string, input: DataGraphQueryInput): Promise<DataGraphQueryResult> {
    const version = await this.resolveApiVersion(orgKey);
    const dataspace = (input.dataspace || DEFAULT_DATASPACE).trim() || DEFAULT_DATASPACE;
    const graphType: DataGraphType = input.graphType ?? 'standard';
    const built = buildDataGraphQueryPath(version, { ...input, dataspace, graphType });

    const res = await this.transport.request(orgKey, {
      method: 'GET',
      path: built.path
    });

    return normalizeDataGraphResult({
      graphEntityName: input.graphEntityName.trim(),
      graphType,
      dataspace,
      requestPath: built.path,
      rawResponse: res.data,
      latencyMs: res.latencyMs,
      byteLength: res.byteLength,
      transportMode: res.transportMode,
      warnings: built.warnings
    });
  }

  /**
   * Trigger a Standard Data Graph refresh. Intentionally exposed only to UI/CLI (never MCP agents).
   */
  async refreshDataGraph(orgKey: string, graphApiName: string): Promise<{ triggered: true; latencyMs: number }> {
    const cleanName = validateSalesforceIdentifier(graphApiName, 'Data Graph API name');
    const version = await this.resolveApiVersion(orgKey);
    const prefix = `/services/data/${version}/ssot/data-graphs/`;
    const path = `${prefix}${encodeURIComponent(cleanName)}/actions/refresh`;
    assertResolvedRoute(path, prefix, 3);
    const res = await this.transport.request(orgKey, {
      method: 'POST',
      path,
      body: {}
    });
    return { triggered: true, latencyMs: res.latencyMs };
  }
}
