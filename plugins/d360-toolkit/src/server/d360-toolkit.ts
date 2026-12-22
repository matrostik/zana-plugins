import { randomUUID } from 'node:crypto';
import type { ZccPluginApi } from '@zana-ai/zcc-plugin-sdk/server';
import {
  analyzeData360SqlAdvisories,
  assertResolvedRoute,
  buildCredentialHoldMessage,
  buildDataGraphQueryPath,
  dedupeRelationships,
  isInactiveRelationship,
  formatRowsAsCsv,
  isValidApiVersion,
  mergeCatalogObjects,
  normalizeDataGraphResult,
  parseApiVersionMajor,
  parseApiVersionsResponse,
  truncateCellForAgent,
  validateReadOnlySql,
  validateSalesforceIdentifier
} from '../shared/d360-utils.ts';
import {
  AGENT_SQL_DEFAULT_ROWS,
  AGENT_SQL_MAX_ROWS,
  API_VERSIONS_CACHE_TTL_MS,
  DATASPACE_CACHE_TTL_MS,
  DEFAULT_API_VERSION,
  DEFAULT_DATASPACE,
  DMO_PAGE_SIZE,
  MAX_DATASPACE_MEMBER_PAGES,
  MAX_DATASPACE_PAGES,
  MAX_HISTORY_ENTRIES,
  MAX_UNMAPPED_DMO_PAGES,
  SQL_ADAPTIVE_TIMEOUT_DEFAULT_SEC,
  SQL_ADAPTIVE_TIMEOUT_MAX_SEC,
  SQL_AGENT_EXEC_DEADLINE_MS,
  SQL_CLI_EXEC_DEADLINE_MS,
  SQL_LONG_POLL_DEFAULT_MS,
  SQL_LONG_POLL_MAX_MS,
  UI_SQL_EXPORT_MAX_ROWS,
  UI_SQL_MAX_PAGE_SIZE,
  UI_SQL_PAGE_SIZE,
  type CatalogSectionKind,
  type CatalogSectionResult,
  type D360FieldInfo,
  type D360ObjectKind,
  type D360ObjectSummary,
  type D360RelationshipInfo,
  type DataGraphHistoryStatus,
  type DataGraphLookupKey,
  type DataGraphNode,
  type DataGraphQueryInput,
  type DataGraphQueryResult,
  type DataGraphSummary,
  type DataGraphType,
  type DataSpaceInfo,
  type OrgIdentity,
  type OrgPrefs,
  type ProjectRef,
  type ProjectOrgBinding,
  type ProjectWorkbenchState,
  type RefreshCredentialsResult,
  type ConfirmCredentialIdentityResult,
  type DismissCredentialIdentityResult,
  type ResolvedDataspaceContext,
  type SchemaCatalog,
  type SchemaGraphSummaryResult,
  type SchemaMapSyncSummary,
  type SfOrgSummary,
  type SqlColumnInfo,
  type SqlExecutionResult,
  type SqlQueryStatusState,
  type TransportMode
} from '../shared/types.ts';
import {
  SalesforceApiError,
  isSalesforceAuthError,
  type ConnectRequest,
  type ConnectResponse,
  type SfTransport
} from './sf-transport.ts';
import { paginateSsotPages } from './ssot-pagination.ts';
import { SqlResultsSessionStore } from './sql-results-session-store.ts';
import {
  buildSchemaGraphSummary,
  runBoundedConcurrency,
  type SchemaGraphSummaryOptions
} from './schema-graph-service.ts';
import type { CredentialHold, WorkbenchStore } from './workbench-store.ts';

const MAX_SQL_QUERY_META_CACHE_ENTRIES = 50;

type SqlCallerKind = 'ui' | 'agent' | 'cli';

function resolveWorkloadName(caller?: SqlCallerKind): string {
  if (caller === 'agent') return 'zana-d360-agent';
  if (caller === 'cli') return 'zana-d360-cli';
  return 'zana-d360-studio';
}

interface CachedSqlQueryMeta {
  columns?: SqlColumnInfo[];
  totalRowCount?: number;
  expirationTime?: string;
}

export type LoggerLike = Pick<ZccPluginApi['log'], 'debug' | 'info' | 'warn' | 'error'>;

export interface ProjectInfo {
  id: string;
  name: string;
  path: string | null;
}

/** How long a browser login with a different identity waits for "Keep new login". */
const PENDING_LOGIN_TTL_MS = 15 * 60 * 1000;
/** Parallel per-project lookups when the host has no bulk project listing. */
const PROJECT_NAME_LOOKUP_CONCURRENCY = 4;
/** `sf alias list` results are reused this long so org listings don't spawn it on every call. */
const CLI_ALIAS_CACHE_TTL_MS = 30 * 1000;

/** A browser login that authenticated a different identity, awaiting the user's explicit choice. */
interface PendingLogin {
  confirmationId: string;
  /** Project the refresh was started from; only that project may confirm it. */
  projectId: string | null;
  expected: OrgIdentity | null;
  actual: OrgIdentity;
  createdAt: number;
}

/** State captured before a browser login, compared against its result. */
interface RefreshSnapshot {
  expected: OrgIdentity | null;
  hold: CredentialHold | null;
  orgsBefore: SfOrgSummary[];
  instanceUrl?: string;
}

interface BrowserLogin {
  actual: OrgIdentity;
  orgs: SfOrgSummary[];
}

export interface D360ToolkitDeps {
  transport: SfTransport;
  store: WorkbenchStore;
  sqlResultsSession?: SqlResultsSessionStore;
  logger?: LoggerLike;
  defaultApiVersion?: () => string;
  retainGraphHistoryValues?: () => boolean;
  resolveProject?: (projectId: string) => Promise<ProjectInfo | null>;
  /** Bulk project listing (one host call) used to name the projects sharing an org. */
  listProjects?: () => Promise<ProjectInfo[]>;
  sleep?: (ms: number) => Promise<void>;
  now?: () => number;
  dataspaceCacheTtlMs?: number;
  apiVersionsWarmupTimeoutMs?: number;
}

export class DataspaceSelectionRequiredError extends Error {
  readonly orgKey: string;
  readonly availableDataspaces: DataSpaceInfo[];

  constructor(orgKey: string, availableDataspaces: DataSpaceInfo[]) {
    const formatted = availableDataspaces
      .map((ds) => `${ds.name}${ds.prefix ? ` (prefix: ${ds.prefix})` : ''}`)
      .join(', ');
    super(
      `Data Space selection is required for org "${orgKey}". Available Data Spaces: ${formatted}. ` +
        `Pass an explicit "dataspace" parameter or select a Data Space in D360 Toolkit first.`
    );
    this.name = 'DataspaceSelectionRequiredError';
    this.orgKey = orgKey;
    this.availableDataspaces = availableDataspaces;
  }
}

const SQL_MIN_POLL_CADENCE_MS = 1000;
const SQL_POLL_SAFETY_EXTRA_ATTEMPTS = 10;
const API_VERSIONS_WARMUP_TIMEOUT_MS = 1500;
const CATALOG_SECTION_TIMEOUT_MS = 30_000;
const CATALOG_DLO_TIMEOUT_MS = 15_000;
const DATASPACE_MEMBER_PAGE_TIMEOUT_MS = 15_000;
const DATASPACE_MEMBER_BUDGET_MS = 20_000;
const REDACTED_TOKEN = '<REDACTED>';

function redactGraphRequestPath(
  requestPath: string,
  mode: 'id' | 'lookup',
  lookupKeys: readonly DataGraphLookupKey[]
): string {
  const qIdx = requestPath.indexOf('?');
  let basePath = qIdx >= 0 ? requestPath.slice(0, qIdx) : requestPath;
  const queryPart = qIdx >= 0 ? requestPath.slice(qIdx + 1) : '';

  if (mode === 'id') {
    const lastSlash = basePath.lastIndexOf('/');
    if (lastSlash >= 0) {
      basePath = `${basePath.slice(0, lastSlash + 1)}${REDACTED_TOKEN}`;
    }
  }

  if (!queryPart) return basePath;
  const params = new URLSearchParams(queryPart);
  if (params.has('lookupKeys')) {
    const redactedPairs = lookupKeys
      .map((k) => k.fieldPath.trim())
      .filter(Boolean)
      .map((fp) => `${fp}=${REDACTED_TOKEN}`);
    params.set('lookupKeys', redactedPairs.length > 0 ? `[${redactedPairs.join(',')}]` : REDACTED_TOKEN);
  }
  if (params.has('filters')) {
    params.set('filters', REDACTED_TOKEN);
  }
  return `${basePath}?${params.toString()}`;
}

function redactGraphError(
  error: string | undefined,
  sensitiveValues: readonly (string | undefined)[]
): string | undefined {
  if (!error) return undefined;
  const tokens = new Set<string>();
  for (const raw of sensitiveValues) {
    const trimmed = raw?.trim();
    if (!trimmed) continue;
    tokens.add(trimmed);
    const encoded = encodeURIComponent(trimmed);
    if (encoded !== trimmed) tokens.add(encoded);
  }
  let sanitized = error;
  for (const token of Array.from(tokens).sort((a, b) => b.length - a.length)) {
    sanitized = sanitized.split(token).join(REDACTED_TOKEN);
  }
  return sanitized;
}

function sameName(a: string | undefined | null, b: string | undefined | null): boolean {
  if (!a || !b) return false;
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}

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

function extractRecordDataSpaces(rec: Record<string, unknown>): string[] | null {
  const names = new Set<string>();
  const arrayCandidates = [rec.dataSpaceInfo, rec.dataspaceInfo, rec.dataSpaces, rec.dataspaces];
  let sawSpaceField = false;

  for (const candidate of arrayCandidates) {
    if (!Array.isArray(candidate)) continue;
    sawSpaceField = true;
    for (const entry of candidate) {
      if (typeof entry === 'string' && entry.trim()) {
        names.add(entry.trim());
      } else if (entry && typeof entry === 'object') {
        const e = entry as Record<string, unknown>;
        const val = String(e.name ?? e.dataSpaceName ?? e.dataspaceName ?? e.apiName ?? '').trim();
        if (val) names.add(val);
      }
    }
  }

  const singleCandidates = [rec.dataSpaceName, rec.dataspaceName, rec.dataSpace, rec.dataspace];
  for (const candidate of singleCandidates) {
    if (typeof candidate === 'string' && candidate.trim()) {
      sawSpaceField = true;
      names.add(candidate.trim());
    }
  }

  return sawSpaceField ? Array.from(names) : null;
}

function matchesDataSpaceList(spaces: readonly string[] | null, targetDataspace: string): boolean | null {
  if (spaces === null) return null;
  return spaces.some((s) => sameName(s, targetDataspace));
}

function parseDataSpacesResponse(raw: unknown): DataSpaceInfo[] {
  const rec = (raw ?? {}) as Record<string, unknown>;
  const list = Array.isArray(raw)
    ? raw
    : Array.isArray(rec.dataSpaces)
      ? rec.dataSpaces
      : Array.isArray(rec.records)
        ? rec.records
        : [];

  const spaces: DataSpaceInfo[] = [];
  const seen = new Set<string>();
  for (const item of list) {
    if (!item || typeof item !== 'object') continue;
    const entry = item as Record<string, unknown>;
    const name = String(entry.name ?? entry.apiName ?? entry.developerName ?? '').trim();
    if (!name || seen.has(name.toLowerCase())) continue;
    seen.add(name.toLowerCase());
    const prefix = typeof entry.prefix === 'string' && entry.prefix.trim() ? entry.prefix.trim() : undefined;
    spaces.push({
      ...(typeof entry.id === 'string' && entry.id.trim() ? { id: entry.id.trim() } : {}),
      name,
      label: String(entry.label ?? entry.displayName ?? name),
      ...(prefix ? { prefix } : {}),
      ...(typeof entry.status === 'string' && entry.status.trim() ? { status: entry.status.trim() } : {}),
      ...(typeof entry.description === 'string' && entry.description.trim()
        ? { description: entry.description.trim() }
        : {})
    });
  }
  return spaces;
}

function parseDataSpaceMemberNames(raw: unknown): Set<string> | null {
  if (!raw || typeof raw !== 'object') return null;
  const rec = raw as Record<string, unknown>;
  const list = Array.isArray(raw)
    ? raw
    : Array.isArray(rec.members)
      ? rec.members
      : Array.isArray(rec.dataSpaceMembers)
        ? rec.dataSpaceMembers
        : Array.isArray(rec.records)
          ? rec.records
          : null;
  if (!list) return null;
  const names = new Set<string>();
  for (const item of list) {
    if (typeof item === 'string' && item.trim()) {
      names.add(item.trim().toLowerCase());
    } else if (item && typeof item === 'object') {
      const m = item as Record<string, unknown>;
      const name = String(m.name ?? m.memberName ?? m.developerName ?? m.apiName ?? '').trim();
      if (name) names.add(name.toLowerCase());
    }
  }
  return names;
}

function extractObjectOrFieldName(raw: unknown): string {
  if (typeof raw === 'string') return raw.trim();
  if (raw && typeof raw === 'object') {
    const rec = raw as Record<string, unknown>;
    return String(rec.name ?? rec.apiName ?? rec.developerName ?? '').trim();
  }
  return '';
}

function parseRelationshipList(
  rawList: unknown,
  fallbackFromObject?: string,
  options: { includeInactive?: boolean } = {}
): D360RelationshipInfo[] {
  if (!Array.isArray(rawList)) return [];
  const parsed: D360RelationshipInfo[] = [];
  for (const item of rawList) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const status = typeof rec.status === 'string' && rec.status.trim() ? rec.status.trim() : undefined;
    if (!options.includeInactive && status && status.toUpperCase() === 'INACTIVE') continue;
    const fromObject = extractObjectOrFieldName(rec.fromEntity ?? rec.sourceObject ?? rec.fromObject) || (fallbackFromObject ?? '');
    const fromField = extractObjectOrFieldName(rec.fromEntityAttribute ?? rec.sourceField ?? rec.fromField);
    const toObject = extractObjectOrFieldName(rec.toEntity ?? rec.targetObject ?? rec.toObject);
    const toField = extractObjectOrFieldName(rec.toEntityAttribute ?? rec.targetField ?? rec.toField);
    if (!fromObject || !fromField || !toObject || !toField) continue;
    const name = typeof rec.name === 'string' && rec.name.trim() ? rec.name.trim() : undefined;
    const cardinality = typeof rec.cardinality === 'string' && rec.cardinality.trim() ? rec.cardinality.trim().toUpperCase() : undefined;
    parsed.push({
      ...(name ? { name } : {}),
      fromObject,
      fromField,
      toObject,
      toField,
      ...(cardinality ? { cardinality } : {}),
      ...(status ? { status } : {})
    });
  }
  return dedupeRelationships(parsed) ?? [];
}

function parseDmoRelationshipsResponse(
  raw: unknown,
  options: { includeInactive?: boolean } = {}
): D360RelationshipInfo[] {
  if (!raw || typeof raw !== 'object') return [];
  const rec = raw as Record<string, unknown>;
  const list = Array.isArray(raw)
    ? raw
    : Array.isArray(rec.relationships)
      ? rec.relationships
      : Array.isArray(rec.records)
        ? rec.records
        : [];
  return parseRelationshipList(list, undefined, options);
}

function parseMetadataEntities(raw: unknown, dataspace?: string): D360ObjectSummary[] {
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
    const explicitSpaces = extractRecordDataSpaces(rec);
    const relationships = parseRelationshipList(rec.relationships, name);
    objects.push({
      name,
      displayName: String(rec.displayName ?? rec.label ?? name),
      kind: inferObjectKind(name, typeof rec.entityType === 'string' ? rec.entityType : undefined),
      category: typeof rec.category === 'string' ? rec.category : undefined,
      mapped: true,
      fields,
      ...(relationships.length > 0 ? { relationships } : {}),
      dataSpaces: explicitSpaces ?? (dataspace ? [dataspace] : undefined)
    });
  }
  return objects;
}

interface ParsedObjectWithSpaces {
  summary: D360ObjectSummary;
  declaredSpaces: string[] | null;
}

function parseDloList(raw: unknown): ParsedObjectWithSpaces[] {
  const rec = (raw ?? {}) as Record<string, unknown>;
  const list = Array.isArray(raw)
    ? raw
    : Array.isArray(rec.dataLakeObjects)
      ? rec.dataLakeObjects
      : Array.isArray(rec.records)
        ? rec.records
        : [];
  const objects: ParsedObjectWithSpaces[] = [];
  for (const item of list) {
    if (!item || typeof item !== 'object') continue;
    const dlo = item as Record<string, unknown>;
    const name = String(dlo.name ?? dlo.developerName ?? dlo.apiName ?? '').trim();
    if (!name) continue;
    const declaredSpaces = extractRecordDataSpaces(dlo);
    objects.push({
      declaredSpaces,
      summary: {
        name,
        displayName: String(dlo.label ?? dlo.displayName ?? name),
        kind: 'dlo',
        category: typeof dlo.category === 'string' ? dlo.category : undefined,
        mapped: true,
        fields: parseFieldsList(dlo.fields),
        totalRecords: typeof dlo.totalRecords === 'number' ? dlo.totalRecords : undefined,
        ...(declaredSpaces ? { dataSpaces: declaredSpaces } : {})
      }
    });
  }
  return objects;
}

function parseCalculatedInsights(raw: unknown): ParsedObjectWithSpaces[] {
  const rec = (raw ?? {}) as Record<string, unknown>;
  const collectionObj =
    rec.collection && typeof rec.collection === 'object' && !Array.isArray(rec.collection)
      ? (rec.collection as Record<string, unknown>)
      : null;
  const list = Array.isArray(raw)
    ? raw
    : Array.isArray(rec.collection)
      ? rec.collection
      : Array.isArray(collectionObj?.items)
        ? collectionObj.items
        : Array.isArray(rec.calculatedInsights)
          ? rec.calculatedInsights
          : Array.isArray(rec.records)
            ? rec.records
            : [];
  const objects: ParsedObjectWithSpaces[] = [];
  for (const item of list) {
    if (!item || typeof item !== 'object') continue;
    const ci = item as Record<string, unknown>;
    const name = String(ci.apiName ?? ci.name ?? ci.developerName ?? '').trim();
    if (!name) continue;
    const dims = parseFieldsList(ci.dimensions).map((f) => ({ ...f, type: `${f.type} (DIM)` }));
    const msrs = parseFieldsList(ci.measures).map((f) => ({ ...f, type: `${f.type} (MSR)` }));
    const declaredSpaces = extractRecordDataSpaces(ci);
    objects.push({
      declaredSpaces,
      summary: {
        name,
        displayName: String(ci.displayName ?? ci.label ?? name),
        kind: 'ci',
        category: typeof ci.definitionType === 'string' ? ci.definitionType : 'CalculatedInsight',
        mapped: true,
        fields: [...dims, ...msrs],
        ...(declaredSpaces ? { dataSpaces: declaredSpaces } : {})
      }
    });
  }
  return objects;
}

function parseDmoPage(raw: unknown): ParsedObjectWithSpaces[] {
  const rec = (raw ?? {}) as Record<string, unknown>;
  const list = Array.isArray(raw)
    ? raw
    : Array.isArray(rec.dataModelObjects)
      ? rec.dataModelObjects
      : Array.isArray(rec.records)
        ? rec.records
        : [];
  const objects: ParsedObjectWithSpaces[] = [];
  for (const item of list) {
    if (!item || typeof item !== 'object') continue;
    const dmo = item as Record<string, unknown>;
    const name = String(dmo.name ?? dmo.apiName ?? dmo.developerName ?? '').trim();
    if (!name) continue;
    const declaredSpaces = extractRecordDataSpaces(dmo);
    objects.push({
      declaredSpaces,
      summary: {
        name,
        displayName: String(dmo.label ?? dmo.displayName ?? name),
        kind: 'dmo',
        category: typeof dmo.category === 'string' ? dmo.category : undefined,
        mapped: dmo.isEnabled === true,
        fields: parseFieldsList(dmo.fields),
        ...(declaredSpaces ? { dataSpaces: declaredSpaces } : {})
      }
    });
  }
  return objects;
}

function matchesUnattributedDmoByPrefix(
  objectName: string,
  targetDataspace: string,
  activePrefix: string | undefined,
  otherPrefixes: readonly string[]
): boolean {
  const lower = objectName.toLowerCase();
  if (sameName(targetDataspace, DEFAULT_DATASPACE)) {
    // In default, exclude objects that clearly carry another data space's prefix.
    return !otherPrefixes.some((p) => lower.startsWith(`${p.toLowerCase()}_`));
  }
  if (activePrefix) {
    return lower.startsWith(`${activePrefix.toLowerCase()}_`);
  }
  return true;
}

function filterDmoBatchForDataspace(
  batch: readonly ParsedObjectWithSpaces[],
  dataspace: string,
  activePrefix: string | undefined,
  otherPrefixes: readonly string[]
): D360ObjectSummary[] {
  const out: D360ObjectSummary[] = [];
  for (const entry of batch) {
    const directMatch = matchesDataSpaceList(entry.declaredSpaces, dataspace);
    if (directMatch === true) {
      out.push(entry.summary);
    } else if (
      directMatch === null &&
      matchesUnattributedDmoByPrefix(entry.summary.name, dataspace, activePrefix, otherPrefixes)
    ) {
      out.push({ ...entry.summary, dataSpaces: [dataspace] });
    }
  }
  return out;
}

function filterDlosForDataspace(
  parsedDlos: readonly ParsedObjectWithSpaces[],
  dataspace: string,
  metadataObjectNames: ReadonlySet<string>,
  memberNames: ReadonlySet<string> | null
): D360ObjectSummary[] {
  const out: D360ObjectSummary[] = [];
  for (const entry of parsedDlos) {
    const directMatch = matchesDataSpaceList(entry.declaredSpaces, dataspace);
    if (directMatch === true) {
      out.push(entry.summary);
    } else if (directMatch === null) {
      const nameLower = entry.summary.name.toLowerCase();
      if (metadataObjectNames.has(nameLower) || memberNames === null || memberNames.has(nameLower)) {
        out.push({ ...entry.summary, dataSpaces: [dataspace] });
      }
    }
  }
  return out;
}

function parseSqlStatusState(
  rawStatus: unknown,
  progress?: number,
  hasFinalRowCount = false
): SqlQueryStatusState {
  const text = String(rawStatus ?? '').toUpperCase();
  if (text.includes('RESULTSPRODUCED')) {
    if (progress !== undefined) return progress >= 1 ? 'FINISHED' : 'RUNNING';
    return hasFinalRowCount ? 'FINISHED' : 'RUNNING';
  }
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
  dataspacePrefix: string | undefined,
  transportMode: TransportMode,
  options: { isRowsEndpoint?: boolean } = {}
): SqlExecutionResult {
  const rec = (raw ?? {}) as Record<string, unknown>;
  const statusObj = (rec.status && typeof rec.status === 'object' ? rec.status : {}) as Record<string, unknown>;
  const queryId = String(rec.queryId ?? statusObj.queryId ?? fallbackQueryId);
  const rawProgress = statusObj.progress ?? rec.progress;
  const progress =
    typeof rawProgress === 'number' && Number.isFinite(rawProgress)
      ? Math.min(1, Math.max(0, rawProgress))
      : undefined;
  const rawChunkCount = statusObj.chunkCount ?? rec.chunkCount;
  const chunkCount =
    typeof rawChunkCount === 'number' && Number.isFinite(rawChunkCount) && rawChunkCount >= 0
      ? Math.floor(rawChunkCount)
      : undefined;
  const rawExpirationTime = statusObj.expirationTime ?? rec.expirationTime;
  const expirationTime =
    typeof rawExpirationTime === 'string' && rawExpirationTime.trim()
      ? rawExpirationTime.trim()
      : undefined;
  const columns = normalizeSqlColumns(rec.metadata ?? rec.columns);
  const rows = normalizeSqlRows(rec.data ?? rec.rows, columns);
  const returnedRowCount = rows.length;
  const isRowsEndpoint = Boolean(options.isRowsEndpoint);
  // On `/rows`, top-level `rec.rowCount` may report the batch size rather than total rows;
  // prefer explicit `status.rowCount` / `rec.totalRowCount`, and only accept `rec.rowCount` if it
  // exceeds the rows observed so far. Cached totals from submit/status are reconciled next.
  const explicitTotalRaw = isRowsEndpoint
    ? (statusObj.rowCount ?? rec.totalRowCount)
    : (statusObj.rowCount ?? rec.totalRowCount ?? rec.rowCount);
  let totalRowCount: number | null =
    typeof explicitTotalRaw === 'number' && Number.isFinite(explicitTotalRaw) && explicitTotalRaw >= 0
      ? Math.floor(explicitTotalRaw)
      : null;
  if (
    totalRowCount === null &&
    isRowsEndpoint &&
    typeof rec.rowCount === 'number' &&
    Number.isFinite(rec.rowCount) &&
    rec.rowCount > offset + returnedRowCount
  ) {
    totalRowCount = Math.floor(rec.rowCount);
  }
  const rawCompletion = statusObj.completionStatus ?? rec.completionStatus ?? (Array.isArray(rec.data) ? 'FINISHED' : 'PENDING');
  const status = parseSqlStatusState(rawCompletion, progress, totalRowCount !== null);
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
    ...(dataspacePrefix ? { dataspacePrefix } : {}),
    transportMode,
    warnings: [],
    error,
    ...(progress !== undefined ? { progress } : {}),
    ...(chunkCount !== undefined ? { chunkCount } : {}),
    ...(expirationTime !== undefined ? { expirationTime } : {})
  };
}

function parseExtendedProperties(raw: unknown): Record<string, unknown> | null {
  if (!raw) return null;
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
        ? (parsed as Record<string, unknown>)
        : null;
    } catch {
      return null;
    }
  }
  if (typeof raw === 'object' && !Array.isArray(raw)) {
    return raw as Record<string, unknown>;
  }
  return null;
}

function hasRealTimeIndicator(bag: Record<string, unknown> | null | undefined): boolean {
  if (!bag) return false;
  if (
    bag.isRealTime === true ||
    bag.realTime === true ||
    bag.isNearRealTime === true ||
    bag.realTimeEnabled === true ||
    bag.streamingEnabled === true
  ) {
    return true;
  }
  const cacheDays = typeof bag.cacheDurationInDays === 'number' ? bag.cacheDurationInDays : Number(bag.cacheDurationInDays);
  if (Number.isFinite(cacheDays) && cacheDays > 0) {
    return true;
  }
  const candidates = [
    bag.dataGraphType,
    bag.refreshType,
    bag.refreshMode,
    bag.refreshFrequency,
    bag.graphType,
    bag.dataGraphCategory,
    bag.category,
    bag.type
  ];
  for (const val of candidates) {
    if (typeof val !== 'string') continue;
    const normalized = val.trim().toLowerCase();
    if (!normalized) continue;
    if (normalized === 'rt' || /real[\s_-]?time|streaming/i.test(normalized)) {
      return true;
    }
  }
  return false;
}

function detectDataGraphType(rec: Record<string, unknown>): DataGraphType {
  if (hasRealTimeIndicator(rec)) return 'real-time';
  const ext = parseExtendedProperties(rec.extendedProperties);
  if (hasRealTimeIndicator(ext)) return 'real-time';
  const primaryObjType = String(rec.primaryObjectType ?? '').toLowerCase();
  if (primaryObjType.includes('realtime') || primaryObjType.includes('streaming')) {
    return 'real-time';
  }
  return 'standard';
}

function parseDataGraphNode(raw: unknown, lookupCandidates: Set<string>): DataGraphNode | null {
  if (!raw || typeof raw !== 'object') return null;
  const rec = raw as Record<string, unknown>;
  const objectName = String(
    rec.developerName ?? rec.objectName ?? rec.objectApiName ?? rec.dmoName ?? rec.apiName ?? rec.name ?? rec.memberDmoName ?? ''
  ).trim();
  if (!objectName) return null;

  const isFlagTrue = (val: unknown): boolean => val === true || String(val ?? '').trim().toLowerCase() === 'true';
  const isFlagFalse = (val: unknown): boolean => val === false || String(val ?? '').trim().toLowerCase() === 'false';

  const keyFieldSet = new Set<string>();
  const fieldSet = new Set<string>();
  const rawFields = Array.isArray(rec.fields) ? rec.fields : [];
  for (const f of rawFields) {
    if (typeof f === 'string') {
      const clean = f.trim();
      if (clean) {
        fieldSet.add(clean);
        if (/(id|email|phone|source)/i.test(clean)) {
          keyFieldSet.add(clean);
          lookupCandidates.add(`${objectName}.${clean}`);
        }
      }
      continue;
    }
    if (f && typeof f === 'object') {
      const fRec = f as Record<string, unknown>;
      const fName = String(
        fRec.developerName ?? fRec.fieldName ?? fRec.name ?? fRec.apiName ?? fRec.dataGraphFieldDevName ?? ''
      ).trim();
      if (!fName) continue;
      const isKeyOrLookup =
        isFlagTrue(fRec.isPrimaryKey) ||
        isFlagTrue(fRec.primaryKey) ||
        isFlagTrue(fRec.isKeyQualifier) ||
        Boolean(fRec.keyQualifier) ||
        isFlagTrue(fRec.keyCol) ||
        isFlagTrue(fRec.lookupCol) ||
        String(fRec.usageTag ?? '').trim().toUpperCase() === 'KEY_QUALIFIER';
      const explicitlyUnselected =
        isFlagFalse(fRec.isProjected) ||
        isFlagFalse(fRec.isSelected) ||
        isFlagFalse(fRec.selected) ||
        isFlagFalse(fRec.isIncluded);
      if (explicitlyUnselected && !isKeyOrLookup) {
        continue;
      }
      fieldSet.add(fName);
      if (isKeyOrLookup || /(id|email|phone|source)/i.test(fName)) {
        keyFieldSet.add(fName);
        lookupCandidates.add(`${objectName}.${fName}`);
      }
    }
  }

  const rawPaths = Array.isArray(rec.paths) ? rec.paths : [];
  for (const pItem of rawPaths) {
    if (pItem && typeof pItem === 'object') {
      const pField = String((pItem as Record<string, unknown>).fieldName ?? '').trim();
      if (!pField) continue;
      // Only treat relationship path fields as graph fields if already selected in fields,
      // or if the metadata payload did not provide a fields list at all.
      if (fieldSet.has(pField) || rawFields.length === 0) {
        fieldSet.add(pField);
        keyFieldSet.add(pField);
        lookupCandidates.add(`${objectName}.${pField}`);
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
    keyFields: Array.from(keyFieldSet),
    fields: Array.from(fieldSet),
    children
  };
}

interface DataGraphSObjectTypeMap {
  bySpaceAndName: Map<string, DataGraphType>;
  byName: Map<string, DataGraphType>;
}

function parseDataGraphSObjectTypes(raw: unknown): DataGraphSObjectTypeMap {
  const bySpaceAndName = new Map<string, DataGraphType>();
  const byName = new Map<string, DataGraphType>();
  if (!raw || typeof raw !== 'object') return { bySpaceAndName, byName };
  const records = (raw as Record<string, unknown>).records;
  if (!Array.isArray(records)) return { bySpaceAndName, byName };

  for (const item of records) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const apiName = String(rec.DataGraphApiName ?? rec.Name ?? '').trim();
    const rawType = typeof rec.DataGraphType === 'string' ? rec.DataGraphType.trim().toUpperCase() : '';
    if (!apiName || !rawType) continue;
    const graphType: DataGraphType =
      rawType === 'REALTIME' || rawType === 'REAL_TIME' || rawType === 'REAL-TIME'
        ? 'real-time'
        : 'standard';
    const nameKey = apiName.toLowerCase();
    const dsObj = rec.DataSpace && typeof rec.DataSpace === 'object' ? (rec.DataSpace as Record<string, unknown>) : null;
    const dsName = String(dsObj?.Name ?? '').trim().toLowerCase();
    if (dsName) {
      bySpaceAndName.set(`${dsName}::${nameKey}`, graphType);
    }
    if (!byName.has(nameKey)) {
      byName.set(nameKey, graphType);
    }
  }
  return { bySpaceAndName, byName };
}

function resolveAuthoritativeDataGraphType(
  sobjectTypes: DataGraphSObjectTypeMap | undefined,
  dataspace: string,
  apiName: string,
  entityName: string
): DataGraphType | undefined {
  if (!sobjectTypes) return undefined;
  const dsKey = dataspace.trim().toLowerCase();
  const apiKey = apiName.trim().toLowerCase();
  const entityKey = entityName.trim().toLowerCase();
  return (
    sobjectTypes.bySpaceAndName.get(`${dsKey}::${apiKey}`) ??
    sobjectTypes.bySpaceAndName.get(`${dsKey}::${entityKey}`) ??
    sobjectTypes.byName.get(apiKey) ??
    sobjectTypes.byName.get(entityKey)
  );
}

function parseDataGraphsMetadata(
  raw: unknown,
  targetDataspace: string,
  sobjectTypes?: DataGraphSObjectTypeMap
): DataGraphSummary[] {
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
    const declaredSpace = String(g.dataspaceName ?? g.dataSpaceName ?? g.dataspace ?? g.dataSpace ?? '').trim();
    if (declaredSpace && !sameName(declaredSpace, targetDataspace)) {
      continue;
    }
    const entityName = String(g.dataGraphEntityName ?? g.entityName ?? apiName).trim();
    const lookupCandidates = new Set<string>();
    const rootNode = parseDataGraphNode(
      g.dgObject ?? g.primaryObject ?? g.rootObject ?? g.object,
      lookupCandidates
    );
    const primaryObjectName = String(
      g.primaryObjectName ?? rootNode?.objectName ?? 'Unknown__dlm'
    );
    if (lookupCandidates.size === 0 && primaryObjectName !== 'Unknown__dlm') {
      lookupCandidates.add(`${primaryObjectName}.ssot__Id__c`);
    }
    const resolvedSpace = declaredSpace || targetDataspace;
    const type =
      resolveAuthoritativeDataGraphType(sobjectTypes, resolvedSpace, apiName, entityName) ??
      detectDataGraphType(g);

    graphs.push({
      apiName,
      entityName,
      label: String(g.label ?? g.displayName ?? apiName),
      type,
      primaryObjectName,
      dataspace: resolvedSpace,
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

interface CachedDataSpaces {
  items: DataSpaceInfo[];
  fetchedAt: number;
}

interface CachedApiVersions {
  /** Newest first; empty when discovery failed. */
  items: string[];
  fetchedAt: number;
  ttlMs: number;
}

/** Failed discovery is retried sooner than a successful result is refreshed. */
const API_VERSIONS_FAILURE_TTL_MS = 60 * 1000;
/** `orgs.setPrefs` sentinel (alongside `null`) that unpins the API version. */
const AUTO_API_VERSION = 'auto';

/** Apply an `apiVersion` pref patch on top of the existing prefs (see `D360Toolkit.setOrgPrefs`). */
function resolveApiVersionPref(
  requested: string | null | undefined,
  existing: OrgPrefs
): { apiVersion: string; hasExplicitApiVersion: boolean } {
  if (requested === undefined) {
    return { apiVersion: existing.apiVersion, hasExplicitApiVersion: Boolean(existing.hasExplicitApiVersion) };
  }
  const trimmed = requested?.trim() ?? '';
  if (!trimmed || trimmed === AUTO_API_VERSION) {
    return { apiVersion: existing.apiVersion, hasExplicitApiVersion: false };
  }
  if (!isValidApiVersion(trimmed)) {
    throw new Error(`Invalid Salesforce API version "${trimmed}". Expected format like "v65.0".`);
  }
  return { apiVersion: trimmed, hasExplicitApiVersion: true };
}

interface CatalogScopeInfo {
  version: string;
  ds: string;
  dsParam: string;
  activePrefix: string | undefined;
  otherPrefixes: string[];
}

/**
 * Primary deep domain module for D360 Toolkit.
 * Shared by RPC handlers (UI), Read-Only Agent MCP tools, and the `zcc d360` CLI.
 */
export class D360Toolkit {
  private readonly transport: SfTransport;
  private readonly store: WorkbenchStore;
  private readonly sqlResultsSession: SqlResultsSessionStore;
  private readonly logger?: LoggerLike;
  private readonly defaultApiVersion: () => string;
  private readonly retainGraphHistoryValues: () => boolean;
  private readonly resolveProject: (projectId: string) => Promise<ProjectInfo | null>;
  private readonly listProjects?: () => Promise<ProjectInfo[]>;
  private readonly sleep: (ms: number) => Promise<void>;
  private readonly now: () => number;
  private readonly dataspaceCacheTtlMs: number;
  private readonly apiVersionsWarmupTimeoutMs: number;
  private readonly knownOrgKeys = new Map<string, string[]>();
  /**
   * Browser logins whose identity differed from the org's previous user, keyed by the org key the
   * user refreshed. The alias keeps pointing at the previous login until the user confirms with the
   * matching one-time `confirmationId`; a newer refresh of the same org supersedes the entry.
   */
  private readonly pendingLogins = new Map<string, PendingLogin>();
  /** Last `sf org list` entry per alias / username, kept after an auth file disappears (re-login hints). */
  private readonly lastListedOrgs = new Map<string, SfOrgSummary>();
  private cliAliasCache: { pairs: Array<{ alias: string; username: string }>; fetchedAt: number } | null = null;
  /** Tail of the credential-operation queue per lower-cased org key (see `withCredentialLock`). */
  private readonly credentialLocks = new Map<string, Promise<void>>();
  /** Bumped by Remove per lower-cased org key, so a browser login started earlier can tell the org was logged out meanwhile. */
  private readonly removalGenerations = new Map<string, number>();
  /** In-memory copy of the persisted credential holds; null means reload from the store. */
  private credentialHolds: CredentialHold[] | null = null;
  private readonly dataSpacesCache = new Map<string, CachedDataSpaces>();
  private readonly apiVersionsCache = new Map<string, CachedApiVersions>();
  /** De-dupes concurrent cold `/services/data` lookups (e.g. parallel catalog section loads). */
  private readonly apiVersionsInFlight = new Map<string, Promise<string[]>>();
  /** Monotonic generation per org key; prevents stale in-flight lookups from repopulating or overwriting cache. */
  private readonly apiVersionsGeneration = new Map<string, number>();
  /** Preserves SQL column metadata and authoritative totalRowCount across follow-up status/rows calls. */
  private readonly sqlQueryMetaCache = new Map<string, CachedSqlQueryMeta>();

  constructor(deps: D360ToolkitDeps) {
    this.transport = deps.transport;
    this.store = deps.store;
    this.sqlResultsSession = deps.sqlResultsSession ?? new SqlResultsSessionStore();
    this.logger = deps.logger;
    this.defaultApiVersion = deps.defaultApiVersion ?? (() => DEFAULT_API_VERSION);
    this.retainGraphHistoryValues = deps.retainGraphHistoryValues ?? (() => false);
    this.resolveProject = deps.resolveProject ?? (async () => null);
    this.listProjects = deps.listProjects;
    this.sleep = deps.sleep ?? ((ms) => new Promise((r) => setTimeout(r, ms)));
    this.now = deps.now ?? (() => Date.now());
    this.dataspaceCacheTtlMs = deps.dataspaceCacheTtlMs ?? DATASPACE_CACHE_TTL_MS;
    this.apiVersionsWarmupTimeoutMs = deps.apiVersionsWarmupTimeoutMs ?? API_VERSIONS_WARMUP_TIMEOUT_MS;
  }

  getSqlResultsSession(): SqlResultsSessionStore {
    return this.sqlResultsSession;
  }

  private recordOrgAliases(orgs: readonly SfOrgSummary[]): void {
    for (const org of orgs) {
      const keys = [org.alias, org.username].filter((k): k is string => Boolean(k));
      for (const key of keys) {
        this.knownOrgKeys.set(key, keys);
        this.lastListedOrgs.set(key, org);
      }
    }
  }

  private getOrgKeyAliases(orgKey: string): string[] {
    const clean = orgKey.trim();
    const known = this.knownOrgKeys.get(clean);
    return known && known.length > 0 ? known : [clean];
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

  private getCachedDataSpaces(orgKey: string): CachedDataSpaces | null {
    for (const key of this.getOrgKeyAliases(orgKey)) {
      const hit = this.dataSpacesCache.get(key);
      if (hit && this.now() - hit.fetchedAt < this.dataspaceCacheTtlMs) {
        return hit;
      }
    }
    return null;
  }

  private setCachedDataSpaces(orgKey: string, items: DataSpaceInfo[]): void {
    const entry: CachedDataSpaces = { items, fetchedAt: this.now() };
    for (const key of this.getOrgKeyAliases(orgKey)) {
      this.dataSpacesCache.set(key, entry);
    }
  }

  private clearDataSpacesCache(orgKeys?: readonly string[]): void {
    if (!orgKeys) {
      this.dataSpacesCache.clear();
      return;
    }
    for (const k of orgKeys) {
      this.dataSpacesCache.delete(k);
    }
  }

  private getCachedApiVersions(orgKey: string): CachedApiVersions | null {
    for (const key of this.getOrgKeyAliases(orgKey)) {
      const hit = this.apiVersionsCache.get(key);
      if (hit && this.now() - hit.fetchedAt < hit.ttlMs) {
        return hit;
      }
    }
    return null;
  }

  private setCachedApiVersions(orgKey: string, items: string[], ttlMs: number): void {
    const entry: CachedApiVersions = { items, fetchedAt: this.now(), ttlMs };
    for (const key of this.getOrgKeyAliases(orgKey)) {
      this.apiVersionsCache.set(key, entry);
    }
  }

  private getApiVersionsGeneration(orgKey: string): number {
    let maxGen = 0;
    for (const key of this.getOrgKeyAliases(orgKey)) {
      const gen = this.apiVersionsGeneration.get(key) ?? 0;
      if (gen > maxGen) maxGen = gen;
    }
    return maxGen;
  }

  private bumpApiVersionsGeneration(orgKeys: readonly string[]): number {
    const expanded = new Set<string>();
    for (const k of orgKeys) {
      for (const alias of this.getOrgKeyAliases(k)) {
        expanded.add(alias);
      }
    }
    let nextGen = 0;
    for (const key of expanded) {
      const gen = this.apiVersionsGeneration.get(key) ?? 0;
      if (gen > nextGen) nextGen = gen;
    }
    nextGen += 1;
    for (const key of expanded) {
      this.apiVersionsGeneration.set(key, nextGen);
    }
    return nextGen;
  }

  private clearApiVersionsCache(orgKeys: readonly string[]): void {
    this.bumpApiVersionsGeneration(orgKeys);
    for (const k of orgKeys) {
      for (const alias of this.getOrgKeyAliases(k)) {
        this.apiVersionsCache.delete(alias);
        this.apiVersionsInFlight.delete(alias);
      }
    }
  }

  /** Latest org-supported version from the warm cache, without triggering a network call. */
  private getCachedLatestApiVersion(orgKey: string): string | null {
    return this.getCachedApiVersions(orgKey)?.items[0] ?? null;
  }

  /**
   * The org's most recent supported API versions (newest first, capped at MAX_API_VERSION_OPTIONS),
   * discovered via `GET /services/data`. Returns an empty list when discovery fails so callers can
   * fall back to the configured default version.
   */
  async listApiVersions(orgKey: string, options: { refresh?: boolean } = {}): Promise<string[]> {
    const cleanOrg = orgKey.trim();
    if (!cleanOrg) {
      throw new Error('Target Salesforce org is required.');
    }
    if (!options.refresh) {
      const cached = this.getCachedApiVersions(cleanOrg);
      if (cached) return cached.items;
      const pending = this.apiVersionsInFlight.get(cleanOrg);
      if (pending) return pending;
    }

    const generation = options.refresh
      ? this.bumpApiVersionsGeneration([cleanOrg])
      : this.getApiVersionsGeneration(cleanOrg);

    const lookup: Promise<string[]> = this.fetchApiVersions(cleanOrg, generation).finally(() => {
      // A later refresh may have replaced this entry; only clear our own.
      if (this.apiVersionsInFlight.get(cleanOrg) === lookup) this.apiVersionsInFlight.delete(cleanOrg);
    });
    this.apiVersionsInFlight.set(cleanOrg, lookup);
    return lookup;
  }

  private async fetchApiVersions(orgKey: string, generation: number): Promise<string[]> {
    try {
      const res = await this.orgRequest(orgKey, { method: 'GET', path: '/services/data' });
      const items = parseApiVersionsResponse(res.data);
      if (this.getApiVersionsGeneration(orgKey) === generation) {
        this.setCachedApiVersions(
          orgKey,
          items,
          items.length > 0 ? API_VERSIONS_CACHE_TTL_MS : API_VERSIONS_FAILURE_TTL_MS
        );
      }
      return items;
    } catch (err) {
      this.logger?.warn(`Unable to discover API versions for ${orgKey}; using ${this.defaultApiVersion()}: ${String(err)}`);
      if (this.getApiVersionsGeneration(orgKey) === generation) {
        this.setCachedApiVersions(orgKey, [], API_VERSIONS_FAILURE_TTL_MS);
      }
      return [];
    }
  }

  private findCachedDataspaceInfo(orgKey: string, dataspace: string): DataSpaceInfo | null {
    const cached = this.getCachedDataSpaces(orgKey);
    if (!cached) return null;
    return cached.items.find((s) => sameName(s.name, dataspace)) ?? null;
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
      hasExplicitApiVersion: false,
      defaultDataspace: DEFAULT_DATASPACE,
      hasExplicitDefaultDataspace: false,
      isProdOverride: null
    };
  }

  /** Synchronous best-effort version: explicit pin, else cached org latest, else configured default. */
  getApiVersion(orgKey: string): string {
    const prefs = this.findPrefsInMap(orgKey, this.store.listAllOrgPrefs());
    if (prefs?.hasExplicitApiVersion) return prefs.apiVersion;
    return this.getCachedLatestApiVersion(orgKey) ?? this.defaultApiVersion();
  }

  /**
   * Version used for every org request: the user's explicit pin when set, otherwise the
   * newest version the org supports (discovered + cached), otherwise the configured default.
   */
  private async resolveApiVersion(orgKey: string): Promise<string> {
    const prefs = await this.resolveOrgPrefs(orgKey);
    if (prefs.hasExplicitApiVersion) return prefs.apiVersion;
    const [latest] = await this.listApiVersions(orgKey);
    return latest ?? this.defaultApiVersion();
  }

  async resolveOrgOnly(projectId?: string, explicitOrg?: string): Promise<{
    orgKey: string;
    projectPath: string | null;
  }> {
    const project = projectId ? await this.resolveProject(projectId) : null;
    const projectPath = project?.path ?? null;
    if (projectId) await this.migrateImplicitBinding(projectId, project);
    const binding = projectId ? this.store.getProjectBinding(projectId) : null;

    // Only an explicit argument or an explicit project binding selects an org; a local
    // `.sf/config.json` target-org is merely suggested in the Org & Tools view.
    const orgKey = explicitOrg?.trim() || binding?.orgKey || '';
    if (!orgKey) {
      const detected = this.transport.detectProjectDefaultOrg(projectPath);
      const hint = detected ? ` (detected sf target-org "${detected}" is not bound yet)` : '';
      throw new Error(
        `No Salesforce org is bound to this project${hint}. ` +
          'Open D360 Toolkit → Org & Tools and click "Use for Project", or pass an explicit org.'
      );
    }

    return { orgKey, projectPath };
  }

  async resolveOrgForProject(projectId?: string, explicitOrg?: string): Promise<{
    orgKey: string;
    dataspace: string | null;
    projectPath: string | null;
  }> {
    const { orgKey, projectPath } = await this.resolveOrgOnly(projectId, explicitOrg);
    const binding = projectId ? this.store.getProjectBinding(projectId) : null;
    const prefs = await this.resolveOrgPrefs(orgKey, projectPath);
    const matchesBoundOrg = Boolean(
      binding?.orgKey && (!explicitOrg?.trim() || this.isSameOrg(binding.orgKey, orgKey))
    );
    const remembered = projectId
      ? this.store.getProjectOrgDataspace(projectId, this.getOrgKeyAliases(orgKey))
      : null;
    const explicitDefault = prefs.hasExplicitDefaultDataspace ? prefs.defaultDataspace : null;
    const dataspace = (matchesBoundOrg ? binding?.dataspace : null) || remembered || explicitDefault || null;
    return { orgKey, dataspace, projectPath };
  }

  /**
   * Central Data-Space-first context resolver for MCP tools and CLI commands.
   * Validates explicit or bound Data Spaces against the org's discovered Data Spaces
   * (with refresh-on-miss caching) and guards unbound multi-space orgs.
   */
  async resolveDataspaceContext(params: {
    projectId?: string;
    explicitOrg?: string;
    explicitDataspace?: string;
  }): Promise<ResolvedDataspaceContext> {
    const resolved = await this.resolveOrgForProject(params.projectId, params.explicitOrg);
    const explicitDs = params.explicitDataspace?.trim() || '';
    const candidateDs = explicitDs || resolved.dataspace || '';

    let spaces: DataSpaceInfo[] | null = null;
    let discoveryError: unknown = null;
    try {
      spaces = await this.listDataSpaces(resolved.orgKey);
    } catch (err) {
      discoveryError = err;
    }

    if (spaces === null) {
      if (candidateDs) {
        this.logger?.warn(
          `Unable to verify Data Space "${candidateDs}" for ${resolved.orgKey} because /ssot/data-spaces failed: ${String(discoveryError)}`
        );
        return {
          orgKey: resolved.orgKey,
          dataspace: candidateDs,
          dataspaceInfo: null,
          projectPath: resolved.projectPath
        };
      }
      const errMsg = discoveryError instanceof Error ? discoveryError.message : String(discoveryError);
      throw new Error(
        `Failed to discover Data Spaces for org "${resolved.orgKey}" (${errMsg}). ` +
          `Pass an explicit "dataspace" parameter (e.g. "default") or retry once permissions are updated.`
      );
    }

    if (explicitDs) {
      let match = spaces.find((s) => sameName(s.name, explicitDs));
      if (!match) {
        // Refresh-on-miss so newly created Data Spaces are recognized immediately.
        const freshSpaces = await this.listDataSpaces(resolved.orgKey, { refresh: true });
        spaces = freshSpaces;
        match = freshSpaces.find((s) => sameName(s.name, explicitDs));
      }
      if (!match) {
        const available = spaces.map((s) => s.name).join(', ');
        throw new Error(
          `Unknown Data Space "${explicitDs}" for org "${resolved.orgKey}". Available Data Spaces: ${available}.`
        );
      }
      return {
        orgKey: resolved.orgKey,
        dataspace: match.name,
        dataspacePrefix: match.prefix,
        dataspaceInfo: match,
        projectPath: resolved.projectPath
      };
    }

    if (candidateDs) {
      const match = spaces.find((s) => sameName(s.name, candidateDs));
      if (match) {
        return {
          orgKey: resolved.orgKey,
          dataspace: match.name,
          dataspacePrefix: match.prefix,
          dataspaceInfo: match,
          projectPath: resolved.projectPath
        };
      }
    }

    if (spaces.length === 1) {
      const only = spaces[0];
      return {
        orgKey: resolved.orgKey,
        dataspace: only.name,
        dataspacePrefix: only.prefix,
        dataspaceInfo: only,
        projectPath: resolved.projectPath
      };
    }

    throw new DataspaceSelectionRequiredError(resolved.orgKey, spaces);
  }

  async getProjectWorkbench(projectId: string): Promise<ProjectWorkbenchState> {
    const project = await this.resolveProject(projectId);
    const projectPath = project?.path ?? null;
    const detectedSfDefaultOrg = this.transport.detectProjectDefaultOrg(projectPath);
    await this.migrateImplicitBinding(projectId, project, detectedSfDefaultOrg);
    const savedBinding = this.store.getProjectBinding(projectId);
    const effectiveOrgKey = savedBinding.orgKey;

    let effectiveDataspace: string | null = savedBinding.orgKey ? savedBinding.dataspace : null;
    if (effectiveOrgKey && !effectiveDataspace) {
      const remembered = this.store.getProjectOrgDataspace(projectId, this.getOrgKeyAliases(effectiveOrgKey));
      if (remembered) {
        effectiveDataspace = remembered;
      } else {
        const prefs = await this.resolveOrgPrefs(effectiveOrgKey, projectPath);
        if (prefs.hasExplicitDefaultDataspace && prefs.defaultDataspace) {
          effectiveDataspace = prefs.defaultDataspace;
        }
      }
    }

    const binding: ProjectOrgBinding = {
      projectId: savedBinding.projectId,
      orgKey: effectiveOrgKey,
      dataspace: effectiveDataspace,
      dataspaceSelected: Boolean(effectiveOrgKey && effectiveDataspace),
      dataspaceByOrg: savedBinding.dataspaceByOrg,
      detectedSfDefaultOrg
    };

    const cachedDsInfo = effectiveOrgKey && effectiveDataspace
      ? this.findCachedDataspaceInfo(effectiveOrgKey, effectiveDataspace)
      : null;

    return {
      projectId,
      projectName: project?.name ?? projectId,
      projectPath,
      binding,
      tabs: this.store.listTabs(projectId, effectiveDataspace, { prefix: cachedDsInfo?.prefix }),
      savedQueries: this.store.listSavedQueries(projectId),
      history: this.store.listHistory(projectId),
      graphPresets: this.store.listGraphPresets(projectId),
      graphHistory: this.store.listGraphHistory(projectId, MAX_HISTORY_ENTRIES),
      cliStatus: this.transport.getCliStatus?.(),
      sqlSessionResults: this.sqlResultsSession.getProjectSnapshot(projectId)
    };
  }

  async listOrgs(projectId?: string): Promise<SfOrgSummary[]> {
    const project = projectId ? await this.resolveProject(projectId) : null;
    const rawOrgs = await this.transport.listOrgs(project?.path ?? undefined);
    this.recordOrgAliases(rawOrgs);
    const prefsMap = this.store.listAllOrgPrefs();
    if (projectId) {
      await this.warmProjectOrgApiVersions(projectId, rawOrgs, prefsMap);
    }
    const usedByLookup = await this.buildOrgUsageLookup(rawOrgs, projectId, project?.path ?? undefined);

    return rawOrgs.map((org) => {
      const key = org.alias ?? org.username;
      const usedByProjects = usedByLookup(org);
      const prefs = this.findPrefsInMap(key, prefsMap) ?? this.findPrefsInMap(org.username, prefsMap);
      // Unpinned orgs report the cached latest version (only the project's org is warmed above).
      const autoApiVersion = this.getCachedLatestApiVersion(key) ?? org.apiVersion;
      if (!prefs) {
        return {
          ...org,
          apiVersion: autoApiVersion,
          hasExplicitApiVersion: false,
          hasExplicitDefaultDataspace: false,
          usedByProjects
        };
      }
      const hasExplicitApiVersion = Boolean(prefs.hasExplicitApiVersion);
      return {
        ...org,
        usedByProjects,
        apiVersion: hasExplicitApiVersion ? prefs.apiVersion : autoApiVersion,
        hasExplicitApiVersion,
        defaultDataspace: prefs.defaultDataspace,
        hasExplicitDefaultDataspace: Boolean(prefs.hasExplicitDefaultDataspace),
        isProd: prefs.isProdOverride !== null ? prefs.isProdOverride : org.isProd
      };
    });
  }

  /**
   * Discover API versions for the org explicitly bound to the project so the listing reports its
   * latest version on first open. Bounded by a short timeout so a slow org never blocks `listOrgs`.
   */
  private async warmProjectOrgApiVersions(
    projectId: string,
    orgs: readonly SfOrgSummary[],
    prefsMap: Map<string, OrgPrefs>
  ): Promise<void> {
    const projectOrgKey = this.store.getProjectBinding(projectId).orgKey;
    if (!projectOrgKey) return;
    const isListed = orgs.some((o) => o.alias === projectOrgKey || o.username === projectOrgKey);
    if (!isListed || this.findPrefsInMap(projectOrgKey, prefsMap)?.hasExplicitApiVersion) return;

    const warmup = this.listApiVersions(projectOrgKey).catch(() => []);
    if (this.apiVersionsWarmupTimeoutMs <= 0) return;

    let timer: ReturnType<typeof setTimeout> | null = null;
    try {
      await Promise.race([
        warmup,
        new Promise<void>((resolve) => {
          timer = setTimeout(resolve, this.apiVersionsWarmupTimeoutMs);
          if (typeof (timer as { unref?: () => void }).unref === 'function') {
            (timer as { unref: () => void }).unref();
          }
        })
      ]);
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  async connectOrg(input: { alias?: string; instanceUrl?: string; projectId?: string }): Promise<SfOrgSummary[]> {
    const project = input.projectId ? await this.resolveProject(input.projectId) : null;
    await this.transport.loginOrg({
      alias: input.alias,
      instanceUrl: input.instanceUrl,
      cwd: project?.path ?? undefined
    });
    this.invalidateCliAliasCache();
    return this.listOrgs(input.projectId);
  }

  async disconnectOrg(input: { orgKey: string; projectId?: string }): Promise<SfOrgSummary[]> {
    const orgKey = input.orgKey.trim();
    if (!orgKey) {
      throw new Error('Target Salesforce org is required.');
    }
    await this.withCredentialLock(orgKey, async () => {
      const project = input.projectId ? await this.resolveProject(input.projectId) : null;
      const relatedKeys = this.knownOrgKeys.get(orgKey) ?? [orgKey];
      for (const k of [orgKey, ...relatedKeys]) this.bumpRemovalGeneration(k);
      await this.transport.logoutOrg({
        orgKey,
        cwd: project?.path ?? undefined
      });
      this.store.clearOrgConnectionData(relatedKeys);
      this.clearDataSpacesCache(relatedKeys);
      this.clearApiVersionsCache(relatedKeys);
      // Logging out removes the unconfirmed credentials too, so nothing is left to hold.
      for (const hold of this.findCredentialHolds(relatedKeys)) this.releaseCredentialHold(hold.username);
      this.forgetOrgKeys(relatedKeys);
      this.invalidateCliAliasCache();
    });
    return this.listOrgs(input.projectId);
  }

  /**
   * One-time upgrade path from the implicit `.sf/config.json` target-org fallback: a project whose
   * SQL / Data Graph history shows the detected org was actually used gets it persisted as an
   * explicit binding. Auto-created SQL tabs are not evidence. History may be recorded under the org's
   * alias or its username, so the detected key is expanded through the sf CLI when the in-memory alias
   * map can't prove usage (e.g. right after a restart). A project is only marked done once the check
   * was conclusive — an unresolved project path, an unreachable sf CLI or a failed bind is retried.
   */
  private async migrateImplicitBinding(projectId: string, project: ProjectInfo | null, detected?: string | null): Promise<void> {
    if (this.store.isBindingMigrated(projectId)) return;
    if (this.store.getProjectBinding(projectId).orgKey || !this.store.hasOrgUsageHistory(projectId)) {
      this.store.markBindingMigrated(projectId);
      return;
    }
    // Without the project path the `.sf` config can't be read yet; try again later.
    if (!project?.path) return;

    const detectedOrg = detected !== undefined ? detected : this.transport.detectProjectDefaultOrg(project.path);
    if (!detectedOrg) {
      this.store.markBindingMigrated(projectId);
      return;
    }
    let usedDetectedOrg = this.store.hasOrgUsageHistory(projectId, this.getOrgKeyAliases(detectedOrg));
    if (!usedDetectedOrg) {
      const relatedKeys = await this.resolveRelatedOrgKeys(detectedOrg, project.path);
      if (!relatedKeys) return;
      usedDetectedOrg = this.store.hasOrgUsageHistory(projectId, relatedKeys);
    }
    if (usedDetectedOrg && !this.persistMigratedBinding(projectId, detectedOrg)) return;
    this.store.markBindingMigrated(projectId);
  }

  private persistMigratedBinding(projectId: string, orgKey: string): boolean {
    try {
      this.bindProjectOrg({ projectId, orgKey });
    } catch (err) {
      this.logger?.warn(`D360 Toolkit: could not persist sf target-org "${orgKey}" for project ${projectId}: ${String(err)}`);
      return false;
    }
    this.logger?.info(
      `D360 Toolkit: persisted previously implicit sf target-org "${orgKey}" as the explicit org for project ${projectId}.`
    );
    return true;
  }

  /**
   * `orgKey` plus its listed alias / username and every CLI alias of that username. Null when the sf
   * CLI org listing failed, so callers can retry instead of concluding the org is unrelated.
   */
  private async resolveRelatedOrgKeys(orgKey: string, cwd?: string): Promise<string[] | null> {
    let orgs: SfOrgSummary[];
    try {
      orgs = await this.transport.listOrgs(cwd);
    } catch (err) {
      this.logger?.debug(`D360 Toolkit: could not list sf orgs to resolve "${orgKey}": ${String(err)}`);
      return null;
    }
    this.recordOrgAliases(orgs);
    const pairs = await this.listCliAliases(cwd);
    const usernames = new Set<string>();
    for (const o of orgs) if (o.alias === orgKey || o.username === orgKey) usernames.add(o.username);
    for (const p of pairs) if (p.alias === orgKey) usernames.add(p.username);
    const keys = new Set([orgKey, ...usernames]);
    for (const o of orgs) if (o.alias && usernames.has(o.username)) keys.add(o.alias);
    for (const p of pairs) if (usernames.has(p.username)) keys.add(p.alias);
    return Array.from(keys);
  }

  /**
   * Maps each listed org to the *other* projects explicitly bound to it — by its alias, its username,
   * or any further CLI alias of the same username (`sf alias list`, only consulted for binding keys the
   * org listing can't resolve). Project names are looked up only for bindings that match a listed org.
   */
  private async buildOrgUsageLookup(
    orgs: readonly SfOrgSummary[],
    currentProjectId?: string,
    cwd?: string
  ): Promise<(org: SfOrgSummary) => ProjectRef[]> {
    const bindings = this.store.listAllProjectBindings().filter((b) => b.projectId !== currentProjectId);
    if (bindings.length === 0) return () => [];

    const usernameByKey = new Map<string, string>();
    for (const org of orgs) {
      usernameByKey.set(org.username, org.username);
      if (org.alias) usernameByKey.set(org.alias, org.username);
    }
    if (bindings.some((b) => !usernameByKey.has(b.orgKey))) {
      for (const { alias, username } of await this.listCliAliases(cwd)) {
        if (!usernameByKey.has(alias)) usernameByKey.set(alias, username);
      }
    }

    const idsByUsername = new Map<string, Set<string>>();
    for (const b of bindings) {
      const username = usernameByKey.get(b.orgKey);
      if (!username) continue;
      const ids = idsByUsername.get(username) ?? new Set<string>();
      ids.add(b.projectId);
      idsByUsername.set(username, ids);
    }
    if (idsByUsername.size === 0) return () => [];

    const matchedIds = new Set<string>();
    for (const ids of idsByUsername.values()) for (const id of ids) matchedIds.add(id);
    const names = await this.resolveProjectNames(Array.from(matchedIds));
    return (org) => this.toProjectRefs(idsByUsername.get(org.username) ?? [], names);
  }

  private toProjectRefs(ids: Iterable<string>, names: Map<string, string>): ProjectRef[] {
    return Array.from(ids, (id) => ({ id, name: names.get(id) ?? id })).sort((a, b) => a.name.localeCompare(b.name));
  }

  /**
   * CLI alias → username pairs, cached for {@link CLI_ALIAS_CACHE_TTL_MS} (failures too) so org
   * listings don't spawn `sf alias list` every time a stale binding can't be resolved. Empty when the
   * transport can't list aliases or the CLI call fails.
   */
  private async listCliAliases(cwd?: string): Promise<Array<{ alias: string; username: string }>> {
    if (!this.transport.listAliases) return [];
    const cached = this.cliAliasCache;
    if (cached && this.now() - cached.fetchedAt < CLI_ALIAS_CACHE_TTL_MS) return cached.pairs;
    let pairs: Array<{ alias: string; username: string }> = [];
    try {
      pairs = await this.transport.listAliases(cwd);
    } catch (err) {
      this.logger?.debug(`D360 Toolkit: could not list sf aliases: ${String(err)}`);
    }
    this.cliAliasCache = { pairs, fetchedAt: this.now() };
    return pairs;
  }

  private invalidateCliAliasCache(): void {
    this.cliAliasCache = null;
  }

  /**
   * Project id → display name via one bulk `listProjects` call. Without a bulk provider, falls back to
   * bounded per-project lookups. Unresolved projects are shown by id.
   */
  private async resolveProjectNames(ids: readonly string[]): Promise<Map<string, string>> {
    const names = new Map<string, string>();
    if (ids.length === 0) return names;
    if (this.listProjects) {
      try {
        for (const p of await this.listProjects()) names.set(p.id, p.name);
      } catch (err) {
        this.logger?.warn(`D360 Toolkit: could not list projects to name org usage: ${String(err)}`);
      }
      return names;
    }
    for (let i = 0; i < ids.length; i += PROJECT_NAME_LOOKUP_CONCURRENCY) {
      await Promise.all(
        ids.slice(i, i + PROJECT_NAME_LOOKUP_CONCURRENCY).map(async (id) => {
          try {
            const info = await this.resolveProject(id);
            if (info?.name) names.set(id, info.name);
          } catch (err) {
            this.logger?.debug(`D360 Toolkit: could not resolve project ${id} for org usage: ${String(err)}`);
          }
        })
      );
    }
    return names;
  }

  /**
   * Other projects that switch identity because of this login: those bound to exactly `orgKey` (the
   * alias "Keep new login" repoints, or the username it rebinds) plus — when the login already
   * replaced a username's live credentials — every project bound to a key on that hold.
   */
  private async projectsAffectedByLogin(
    orgKey: string,
    excludeProjectId: string | undefined,
    hold: CredentialHold | null
  ): Promise<ProjectRef[]> {
    const keys = new Set([orgKey.toLowerCase()]);
    if (hold) for (const k of [hold.username, ...hold.orgKeys]) keys.add(k.toLowerCase());
    const ids = new Set(
      this.store
        .listAllProjectBindings()
        .filter((b) => b.projectId !== excludeProjectId && keys.has(b.orgKey.toLowerCase()))
        .map((b) => b.projectId)
    );
    if (ids.size === 0) return [];
    return this.toProjectRefs(ids, await this.resolveProjectNames(Array.from(ids)));
  }

  private removalGeneration(orgKey: string): number {
    return this.removalGenerations.get(orgKey.trim().toLowerCase()) ?? 0;
  }

  private bumpRemovalGeneration(orgKey: string): void {
    const key = orgKey.trim().toLowerCase();
    this.removalGenerations.set(key, this.removalGeneration(key) + 1);
  }

  /** Drops alias/username bookkeeping and any staged login for keys that no longer resolve as before. */
  private forgetOrgKeys(keys: readonly string[], options: { keepPendingLogins?: boolean } = {}): void {
    for (const k of keys) {
      this.knownOrgKeys.delete(k);
      this.lastListedOrgs.delete(k);
      if (!options.keepPendingLogins) this.pendingLogins.delete(k);
    }
  }

  private toIdentity(orgKey: string, org: SfOrgSummary | null): OrgIdentity | null {
    return org ? { orgKey, username: org.username, orgId: org.orgId } : null;
  }

  /** Drops every in-memory session/data-space/api-version cache entry for an org's alias + username. */
  private resetOrgSessionState(orgKey: string): void {
    const related = this.getOrgKeyAliases(orgKey);
    for (const key of related) this.transport.clearSessionCache(key);
    this.clearDataSpacesCache(related);
    this.clearApiVersionsCache(related);
  }

  /**
   * Runs credential operations (login staging, confirm, Remove) for one org key one at a time, so a
   * confirmation can't race a newer login or a logout of the same org.
   */
  private async withCredentialLock<T>(orgKey: string, fn: () => Promise<T>): Promise<T> {
    const key = orgKey.trim().toLowerCase();
    const previous = this.credentialLocks.get(key) ?? Promise.resolve();
    let release!: () => void;
    const current = new Promise<void>((resolve) => {
      release = resolve;
    });
    const tail = previous.then(() => current);
    this.credentialLocks.set(key, tail);
    try {
      await previous;
      return await fn();
    } finally {
      release();
      if (this.credentialLocks.get(key) === tail) this.credentialLocks.delete(key);
    }
  }

  // ── Credential holds ──────────────────────────────────────────────────────────────────────────

  private getCredentialHolds(): CredentialHold[] {
    this.credentialHolds ??= this.store.listCredentialHolds();
    return this.credentialHolds;
  }

  /** Holds whose username or recorded org keys match any of `keys` (case-insensitive). */
  private findCredentialHolds(keys: Iterable<string>): CredentialHold[] {
    const lookup = new Set(Array.from(keys, (k) => k.trim().toLowerCase()));
    return this.getCredentialHolds().filter(
      (h) => lookup.has(h.username) || h.orgKeys.some((k) => lookup.has(k.toLowerCase()))
    );
  }

  private releaseCredentialHold(username: string): void {
    this.store.clearCredentialHold(username);
    this.credentialHolds = null;
  }

  /** Refuses Salesforce calls through an org key whose live credentials changed org unconfirmed. */
  private assertNoCredentialHold(orgKey: string): void {
    if (this.getCredentialHolds().length === 0) return;
    if (this.findCredentialHolds([orgKey, ...this.getOrgKeyAliases(orgKey)]).length === 0) return;
    throw new Error(buildCredentialHoldMessage(orgKey));
  }

  /** Every Salesforce REST call goes through here so a credential hold blocks it. */
  private orgRequest<T = unknown>(orgKey: string, req: ConnectRequest): Promise<ConnectResponse<T>> {
    this.assertNoCredentialHold(orgKey);
    return this.transport.request<T>(orgKey, req);
  }

  // ── Refresh credentials ───────────────────────────────────────────────────────────────────────

  /**
   * "Refresh credentials": first drops the cached token and silently re-mints one via the sf CLI
   * (probing `GET /services/data`). Only when the stored credentials are truly broken — and the
   * caller allows it — runs `sf org login web` (without `--alias`, so the existing alias is never
   * repointed before the identity check). When the same user authenticated, the alias already
   * resolves to the fresh tokens; a different user is staged as a pending login that only takes
   * effect through {@link confirmCredentialIdentity} with the returned `confirmationId`.
   *
   * The sf CLI stores a login under its username immediately. When that overwrote the credentials of
   * an existing username with another org, every key of that username is put on a persisted
   * credential hold until the user keeps the new login, signs in to the previous org again, or removes it.
   */
  async refreshOrgCredentials(input: {
    orgKey: string;
    projectId?: string;
    allowInteractive?: boolean;
    /** Skip the silent probe and go straight to the browser ("Try again" after a mismatch). */
    forceInteractive?: boolean;
  }): Promise<RefreshCredentialsResult> {
    const orgKey = input.orgKey.trim();
    if (!orgKey) throw new Error('Target Salesforce org is required.');
    const project = input.projectId ? await this.resolveProject(input.projectId) : null;
    const cwd = project?.path ?? undefined;
    const removalGenerationAtStart = this.removalGeneration(orgKey);
    const before = await this.snapshotBeforeRefresh(orgKey, cwd);

    this.resetOrgSessionState(orgKey);
    const interactive = Boolean(input.allowInteractive);
    // A held org's live credentials are the unconfirmed ones; a silent "refresh" would just bless them.
    if (!before.hold && !(input.forceInteractive && interactive)) {
      const silent = await this.trySilentRefresh(orgKey);
      if (silent === 'ok') {
        this.pendingLogins.delete(orgKey);
        return { outcome: 'refreshed', orgKey };
      }
      if (!interactive) throw silent;
    }
    if (!interactive) throw new Error(buildCredentialHoldMessage(orgKey));

    const login = await this.loginAndIdentify(orgKey, { instanceUrl: before.instanceUrl, cwd });
    return this.withCredentialLock(orgKey, () => {
      // Remove ran while the browser login was pending: `before` is stale, so stage nothing and hold nothing.
      if (this.removalGeneration(orgKey) !== removalGenerationAtStart) {
        throw new Error(`Salesforce org "${orgKey}" was removed while signing in. Connect it again to sign in.`);
      }
      return this.settleLogin(orgKey, input.projectId, cwd, before, login);
    });
  }

  /** Identity and org listing before the login, so the result can be compared against them. */
  private async snapshotBeforeRefresh(orgKey: string, cwd?: string): Promise<RefreshSnapshot> {
    const remembered = this.lastListedOrgs.get(orgKey) ?? null;
    // Copied: the comparison must see the listing as it was before the login changed it.
    const orgsBefore = [
      ...(await this.transport.listOrgs(cwd).catch((err) => {
        this.logger?.warn(`D360 Toolkit: could not list sf orgs before refreshing "${orgKey}": ${String(err)}`);
        return [] as SfOrgSummary[];
      }))
    ];
    this.recordOrgAliases(orgsBefore);
    const listed = orgsBefore.find((o) => o.alias === orgKey || o.username === orgKey) ?? null;
    const [hold = null] = this.findCredentialHolds([orgKey, ...this.getOrgKeyAliases(orgKey)]);
    // Compare against the *original* user: a held org's listing already shows the unconfirmed login,
    // and a retry after a mismatch must not compare against the staged one.
    const expected =
      hold?.expected ??
      this.getPendingLogin(orgKey)?.expected ??
      this.toIdentity(orgKey, listed) ??
      this.toIdentity(orgKey, remembered);
    // An org whose auth file vanished is no longer listed; reuse the URL from an earlier listing.
    return { expected, hold, orgsBefore, instanceUrl: listed?.instanceUrl ?? remembered?.instanceUrl };
  }

  /** Decides the outcome of a finished browser login (runs under the org's credential lock). */
  private async settleLogin(
    orgKey: string,
    projectId: string | undefined,
    cwd: string | undefined,
    before: RefreshSnapshot,
    login: BrowserLogin
  ): Promise<RefreshCredentialsResult> {
    const { actual } = login;
    if (before.expected && this.isSameIdentity(before.expected, actual)) {
      this.pendingLogins.delete(orgKey);
      if (before.hold) this.releaseCredentialHold(before.hold.username);
      await this.restoreMissingAlias(orgKey, actual, login.orgs, cwd);
      this.resetOrgSessionState(orgKey);
      return { outcome: 'reauthenticated', orgKey };
    }

    const hold = this.replacedLiveCredentials(orgKey, actual, before)
      ? await this.placeCredentialHold(actual, before, login.orgs, cwd)
      : null;
    const pending: PendingLogin = {
      confirmationId: randomUUID(),
      projectId: projectId ?? null,
      expected: before.expected,
      actual,
      createdAt: this.now()
    };
    this.pendingLogins.set(orgKey, pending);
    return {
      outcome: 'identity-mismatch',
      orgKey,
      expected: before.expected,
      actual,
      confirmationId: pending.confirmationId,
      sharedWith: await this.projectsAffectedByLogin(orgKey, projectId, hold),
      credentialsReplaced: hold !== null
    };
  }

  /**
   * Whether the login is already live for an existing key: the sf CLI stored it under a username that
   * previously belonged to another org, or under the very username key being refreshed.
   */
  private replacedLiveCredentials(orgKey: string, actual: OrgIdentity, before: RefreshSnapshot): boolean {
    const user = actual.username.toLowerCase();
    if (this.findCredentialHolds([user]).length > 0) return true;
    const prior =
      this.toIdentity(orgKey, before.orgsBefore.find((o) => o.username.toLowerCase() === user) ?? null) ??
      (before.expected?.username.toLowerCase() === user ? before.expected : null);
    if (prior) return !this.isSameIdentity(prior, actual);
    return orgKey.toLowerCase() === user;
  }

  private async placeCredentialHold(
    actual: OrgIdentity,
    before: RefreshSnapshot,
    orgsAfter: readonly SfOrgSummary[],
    cwd?: string
  ): Promise<CredentialHold> {
    const user = actual.username.toLowerCase();
    const keys = new Set([actual.username]);
    for (const o of [...before.orgsBefore, ...orgsAfter]) {
      if (o.alias && o.username.toLowerCase() === user) keys.add(o.alias);
    }
    for (const p of await this.listCliAliases(cwd)) if (p.username.toLowerCase() === user) keys.add(p.alias);
    const prior = before.orgsBefore.find((o) => o.username.toLowerCase() === user) ?? null;
    const hold = {
      username: user,
      orgKeys: Array.from(keys),
      expected: before.hold?.expected ?? this.toIdentity(actual.username, prior) ?? before.expected,
      actual
    };
    this.store.saveCredentialHold(hold);
    this.credentialHolds = null;
    this.logger?.warn(
      `D360 Toolkit: sf CLI login for ${actual.username} now points at org ${actual.orgId ?? 'unknown'}; ` +
        `blocking ${hold.orgKeys.join(', ')} until the new login is confirmed.`
    );
    return { ...hold, createdAt: this.now() };
  }

  /**
   * The login ran without `--alias`, so an alias whose auth file had been removed externally is not
   * re-created by the CLI. Once the identity is confirmed to be the same, point it at the user again.
   */
  private async restoreMissingAlias(
    orgKey: string,
    actual: OrgIdentity,
    orgsAfter: readonly SfOrgSummary[],
    cwd?: string
  ): Promise<void> {
    if (orgKey.toLowerCase() === actual.username.toLowerCase()) return;
    if (orgsAfter.some((o) => o.alias === orgKey)) return;
    if (!this.transport.setOrgAlias) return;
    try {
      await this.transport.setOrgAlias({ alias: orgKey, username: actual.username, cwd });
    } catch (err) {
      throw new Error(
        `Signed in to ${actual.username} again, but could not restore the alias "${orgKey}": ` +
          (err instanceof Error ? err.message : String(err)),
        { cause: err }
      );
    }
    this.invalidateCliAliasCache();
    const keys = [orgKey, actual.username];
    for (const k of keys) this.knownOrgKeys.set(k, keys);
    this.logger?.info(`D360 Toolkit: restored alias "${orgKey}" for ${actual.username}.`);
  }

  /** Probes the org after dropping cached tokens. Returns the auth error when re-auth is needed. */
  private async trySilentRefresh(orgKey: string): Promise<'ok' | Error> {
    try {
      // Raw transport on purpose: held orgs never reach the silent probe (see refreshOrgCredentials).
      await this.transport.request(orgKey, { method: 'GET', path: '/services/data' });
      return 'ok';
    } catch (err) {
      if (isSalesforceAuthError(err) || this.isMissingAuthError(err)) {
        return err instanceof Error ? err : new Error(String(err));
      }
      throw new Error(
        `Could not verify the Salesforce session for "${orgKey}": ${err instanceof Error ? err.message : String(err)}`,
        { cause: err }
      );
    }
  }

  /** The staged login for `orgKey`, dropping it once it has expired. */
  private getPendingLogin(orgKey: string): PendingLogin | null {
    const pending = this.pendingLogins.get(orgKey);
    if (!pending) return null;
    if (this.now() - pending.createdAt > PENDING_LOGIN_TTL_MS) {
      this.pendingLogins.delete(orgKey);
      return null;
    }
    return pending;
  }

  /**
   * Validates that `confirmationId` is the current staged login for `orgKey` and belongs to
   * `projectId`, and removes it in the same synchronous step so it can be applied only once.
   */
  private claimPendingLogin(orgKey: string, confirmationId: string, projectId: string | null): PendingLogin {
    const pending = this.getPendingLogin(orgKey);
    if (!pending || !confirmationId || pending.confirmationId !== confirmationId) {
      throw new Error(
        `This Salesforce login for "${orgKey}" is no longer pending (it expired or a newer login replaced it). ` +
          'Click "Refresh credentials" again.'
      );
    }
    if (pending.projectId !== projectId) {
      throw new Error(`This Salesforce login for "${orgKey}" was started from another project. Confirm it there.`);
    }
    this.pendingLogins.delete(orgKey);
    return pending;
  }

  /**
   * "Keep new login" after an identity mismatch: points the org's alias at the newly authenticated
   * user, or — for a username key — rebinds every project bound to the old username, then releases
   * any credential hold and drops every cache for the old and new identity.
   */
  async confirmCredentialIdentity(input: {
    orgKey: string;
    confirmationId: string;
    projectId?: string;
  }): Promise<ConfirmCredentialIdentityResult> {
    const orgKey = input.orgKey.trim();
    if (!orgKey) throw new Error('Target Salesforce org is required.');
    return this.withCredentialLock(orgKey, async () => {
      const pending = this.claimPendingLogin(orgKey, input.confirmationId.trim(), input.projectId ?? null);
      try {
        return await this.applyConfirmedIdentity(orgKey, pending, input.projectId);
      } catch (err) {
        // Let the user retry the same prompt; nothing newer can have been staged under the lock.
        if (!this.pendingLogins.has(orgKey)) this.pendingLogins.set(orgKey, pending);
        throw err;
      }
    });
  }

  private async applyConfirmedIdentity(
    orgKey: string,
    pending: PendingLogin,
    projectId: string | undefined
  ): Promise<ConfirmCredentialIdentityResult> {
    const project = projectId ? await this.resolveProject(projectId) : null;
    const cwd = project?.path ?? undefined;
    const newUsername = pending.actual.username;
    const previousKeys = this.getOrgKeyAliases(orgKey);

    let nextOrgKey = orgKey;
    let reboundProjectIds: string[] = [];
    if (await this.isUsernameKey(orgKey, cwd)) {
      nextOrgKey = newUsername;
      reboundProjectIds = this.rebindProjects(orgKey, newUsername);
    } else {
      if (!this.transport.setOrgAlias) {
        throw new Error('This Salesforce transport cannot repoint org aliases.');
      }
      await this.transport.setOrgAlias({ alias: orgKey, username: newUsername, cwd });
      this.invalidateCliAliasCache();
    }
    this.releaseCredentialHold(newUsername);
    this.dropIdentityCaches(previousKeys, [nextOrgKey, newUsername]);
    this.logger?.info(
      `D360 Toolkit: "${nextOrgKey}" now uses Salesforce user ${newUsername} (was ${pending.expected?.username ?? 'unknown'}).`
    );
    return { orgKey: nextOrgKey, previousOrgKey: orgKey, reboundProjectIds };
  }

  /** Moves every project bound to `fromKey` (case-insensitive, like `projectsAffectedByLogin`) to `toKey`; returns the rebound project ids. */
  private rebindProjects(fromKey: string, toKey: string): string[] {
    const rebound: string[] = [];
    for (const b of this.store.listAllProjectBindings()) {
      if (b.orgKey.toLowerCase() !== fromKey.toLowerCase()) continue;
      this.bindProjectOrg({ projectId: b.projectId, orgKey: toKey });
      rebound.push(b.projectId);
    }
    return rebound;
  }

  private dropIdentityCaches(previousKeys: readonly string[], nextKeyList: readonly string[]): void {
    const nextKeys = Array.from(new Set(nextKeyList));
    const touchedKeys = Array.from(new Set([...previousKeys, ...nextKeys]));
    // Staged logins of *other* keys are unrelated to this confirmation; leave them alone.
    this.forgetOrgKeys(touchedKeys, { keepPendingLogins: true });
    for (const k of nextKeys) this.knownOrgKeys.set(k, nextKeys);
    for (const k of touchedKeys) this.transport.clearSessionCache(k);
    this.clearDataSpacesCache(touchedKeys);
    this.clearApiVersionsCache(touchedKeys);
    this.store.clearOrgMetadataCache(touchedKeys);
  }

  /**
   * "Dismiss" after an identity mismatch: discard the staged login; the alias stays on the previous
   * user. If the login already replaced live credentials, the hold stays and `heldOrgKeys` lists the
   * keys that remain blocked.
   */
  dismissCredentialIdentity(input: { orgKey: string; confirmationId: string }): DismissCredentialIdentityResult {
    const orgKey = input.orgKey.trim();
    const pending = this.pendingLogins.get(orgKey);
    if (!pending || pending.confirmationId !== input.confirmationId.trim()) return { dismissed: false, heldOrgKeys: [] };
    this.pendingLogins.delete(orgKey);
    const [hold] = this.findCredentialHolds([pending.actual.username]);
    return { dismissed: true, heldOrgKeys: hold ? hold.orgKeys : [] };
  }

  private async loginAndIdentify(orgKey: string, options: { instanceUrl?: string; cwd?: string }): Promise<BrowserLogin> {
    if (!this.transport.loginOrgWeb) {
      throw new Error('This Salesforce transport cannot run a browser login.');
    }
    const res = await this.transport.loginOrgWeb(options);
    this.invalidateCliAliasCache();
    this.recordOrgAliases(res.orgs);
    if (!res.identity) {
      throw new Error(`Salesforce login for "${orgKey}" finished but the CLI did not report which user signed in.`);
    }
    return { actual: { orgKey, username: res.identity.username, orgId: res.identity.orgId }, orgs: res.orgs };
  }

  /**
   * Whether `orgKey` is a username (vs. an alias): decided by the recorded org listing, then the CLI
   * alias list; only an unknown key falls back to the "contains @" heuristic.
   */
  private async isUsernameKey(orgKey: string, cwd?: string): Promise<boolean> {
    const known = this.lastListedOrgs.get(orgKey);
    if (known) return known.username === orgKey;
    if ((await this.listCliAliases(cwd)).some((a) => a.alias === orgKey)) return false;
    return orgKey.includes('@');
  }

  private isSameIdentity(a: OrgIdentity, b: OrgIdentity): boolean {
    if (a.orgId && b.orgId && a.orgId.slice(0, 15) !== b.orgId.slice(0, 15)) return false;
    return a.username.toLowerCase() === b.username.toLowerCase();
  }

  /** `sf org display` / REST fallback failures for an alias the CLI no longer has auth for. */
  private isMissingAuthError(err: unknown): boolean {
    const msg = err instanceof Error ? err.message : String(err);
    return /NoOrgFound|No (?:org|authorization information) found|NamedOrgNotFound/i.test(msg);
  }

  /**
   * Update org prefs. `apiVersion`: a version string pins it; `null` or `"auto"` unpins it so the
   * org's latest supported version is used; `undefined` leaves the current choice untouched.
   */
  setOrgPrefs(input: {
    orgKey: string;
    apiVersion?: string | null;
    defaultDataspace?: string | null;
    isProdOverride?: boolean | null;
  }): OrgPrefs {
    const cleanKey = input.orgKey.trim();
    const prefsMap = this.store.listAllOrgPrefs();
    const existing = this.findPrefsInMap(cleanKey, prefsMap) ?? this.store.getOrgPrefs(cleanKey, this.defaultApiVersion());
    const { apiVersion, hasExplicitApiVersion } = resolveApiVersionPref(input.apiVersion, existing);
    let defaultDataspace = existing.defaultDataspace;
    let hasExplicitDefaultDataspace = Boolean(existing.hasExplicitDefaultDataspace);
    if (input.defaultDataspace !== undefined) {
      const nextDefaultDs = input.defaultDataspace === null ? '' : input.defaultDataspace.trim();
      if (nextDefaultDs) {
        defaultDataspace = nextDefaultDs;
        hasExplicitDefaultDataspace = true;
      } else {
        defaultDataspace = DEFAULT_DATASPACE;
        hasExplicitDefaultDataspace = false;
      }
    }
    return this.store.saveOrgPrefs({
      orgKey: existing.orgKey || cleanKey,
      apiVersion,
      hasExplicitApiVersion,
      defaultDataspace,
      hasExplicitDefaultDataspace,
      isProdOverride: input.isProdOverride !== undefined ? input.isProdOverride : existing.isProdOverride
    });
  }

  bindProjectOrg(input: { projectId: string; orgKey: string | null; dataspace?: string | null }): ProjectOrgBinding {
    const cleanOrg = input.orgKey?.trim() || null;
    if (!cleanOrg) {
      return this.store.saveProjectBinding({
        projectId: input.projectId,
        orgKey: null,
        dataspace: null
      });
    }

    let resolvedDataspace: string | null = null;
    if (typeof input.dataspace === 'string' && input.dataspace.trim()) {
      resolvedDataspace = input.dataspace.trim();
    } else if (input.dataspace === undefined) {
      const remembered = this.store.getProjectOrgDataspace(input.projectId, this.getOrgKeyAliases(cleanOrg));
      if (remembered) {
        resolvedDataspace = remembered;
      } else {
        const prefsMap = this.store.listAllOrgPrefs();
        const prefs = this.findPrefsInMap(cleanOrg, prefsMap);
        if (prefs?.hasExplicitDefaultDataspace && prefs.defaultDataspace) {
          resolvedDataspace = prefs.defaultDataspace;
        }
      }
    }

    return this.store.saveProjectBinding({
      projectId: input.projectId,
      orgKey: cleanOrg,
      dataspace: resolvedDataspace
    });
  }

  async listDataSpaces(orgKey: string, options: { refresh?: boolean } = {}): Promise<DataSpaceInfo[]> {
    const cleanOrg = orgKey.trim();
    if (!cleanOrg) {
      throw new Error('Target Salesforce org is required.');
    }

    if (!options.refresh) {
      const cached = this.getCachedDataSpaces(cleanOrg);
      if (cached) return cached.items;
    }

    const version = await this.resolveApiVersion(cleanOrg);
    const collected: DataSpaceInfo[] = [];
    const seen = new Set<string>();
    const outcome = await paginateSsotPages({
      initialPath: `/services/data/${version}/ssot/data-spaces`,
      maxPages: MAX_DATASPACE_PAGES,
      now: this.now,
      fetchPage: async (path) => {
        const res = await this.orgRequest<Record<string, unknown>>(cleanOrg, {
          method: 'GET',
          path
        });
        return res.data;
      },
      onPage: (data) => {
        for (const ds of parseDataSpacesResponse(data)) {
          const key = ds.name.toLowerCase();
          if (seen.has(key)) continue;
          seen.add(key);
          collected.push(ds);
        }
        return true;
      }
    });

    if (!outcome.completed) {
      this.logger?.warn(
        `Incomplete /ssot/data-spaces pagination for ${cleanOrg} (${outcome.reason}); skipping cache.`
      );
    }

    const items = collected.length > 0 ? collected : [{ name: DEFAULT_DATASPACE, label: 'Default' }];
    if (outcome.completed) {
      this.setCachedDataSpaces(cleanOrg, items);
    }
    return items;
  }

  private async fetchDataSpaceMemberNames(
    orgKey: string,
    version: string,
    dataspace: string
  ): Promise<Set<string> | null> {
    try {
      const allNames = new Set<string>();
      const outcome = await paginateSsotPages({
        initialPath: `/services/data/${version}/ssot/data-spaces/${encodeURIComponent(dataspace)}/members`,
        maxPages: MAX_DATASPACE_MEMBER_PAGES,
        budgetMs: DATASPACE_MEMBER_BUDGET_MS,
        pageTimeoutMs: DATASPACE_MEMBER_PAGE_TIMEOUT_MS,
        now: this.now,
        fetchPage: async (path, timeoutMs) => {
          const res = await this.orgRequest(orgKey, {
            method: 'GET',
            path,
            timeoutMs
          });
          return res.data;
        },
        onPage: (data) => {
          const names = parseDataSpaceMemberNames(data);
          if (!names) return false;
          for (const name of names) {
            allNames.add(name);
          }
          return true;
        }
      });

      if (!outcome.completed) {
        this.logger?.warn(
          `Incomplete Data Space member pagination for ${orgKey}/${dataspace} (${outcome.reason}); treating membership list as incomplete.`
        );
        return null;
      }
      return outcome.pagesFetched > 0 ? allNames : null;
    } catch (err) {
      this.logger?.debug(`Unable to load data space members for ${orgKey}/${dataspace}: ${String(err)}`);
      return null;
    }
  }

  private async resolveCatalogScope(orgKey: string, dataspace: string): Promise<CatalogScopeInfo> {
    const ds = dataspace.trim() || DEFAULT_DATASPACE;
    const version = await this.resolveApiVersion(orgKey);
    let cachedSpaces = this.getCachedDataSpaces(orgKey)?.items ?? null;
    if (!cachedSpaces) {
      try {
        cachedSpaces = await this.listDataSpaces(orgKey);
      } catch {
        cachedSpaces = [];
      }
    }
    const activeSpaceInfo = cachedSpaces.find((s) => sameName(s.name, ds)) ?? null;
    const otherPrefixes = cachedSpaces
      .filter((s) => !sameName(s.name, ds) && s.prefix)
      .map((s) => s.prefix as string);
    return {
      version,
      ds,
      dsParam: encodeURIComponent(ds),
      activePrefix: activeSpaceInfo?.prefix,
      otherPrefixes
    };
  }

  getCachedCatalog(orgKey: string, dataspace = DEFAULT_DATASPACE): SchemaCatalog | null {
    const ds = dataspace.trim() || DEFAULT_DATASPACE;
    return this.store.getCachedCatalog(orgKey, ds);
  }

  saveCatalogCache(input: {
    orgKey: string;
    dataspace?: string;
    dataspacePrefix?: string;
    includesUnmappedDmos: boolean;
    objects: readonly D360ObjectSummary[];
  }): SchemaCatalog {
    const ds = input.dataspace?.trim() || DEFAULT_DATASPACE;
    const cachedSpace = this.findCachedDataspaceInfo(input.orgKey, ds);
    const prefix = input.dataspacePrefix ?? cachedSpace?.prefix;
    const catalog: SchemaCatalog = {
      orgKey: input.orgKey,
      dataspace: ds,
      ...(prefix ? { dataspacePrefix: prefix } : {}),
      cachedAt: this.now(),
      includesUnmappedDmos: Boolean(input.includesUnmappedDmos),
      objects: mergeCatalogObjects([], input.objects)
    };
    this.store.saveCachedCatalog(catalog);
    return catalog;
  }

  async loadCatalogSection(
    orgKey: string,
    dataspace = DEFAULT_DATASPACE,
    options: { section: CatalogSectionKind; offset?: number; limit?: number }
  ): Promise<CatalogSectionResult> {
    const scope = await this.resolveCatalogScope(orgKey, dataspace);
    const base = {
      section: options.section,
      orgKey,
      dataspace: scope.ds,
      ...(scope.activePrefix ? { dataspacePrefix: scope.activePrefix } : {})
    };

    if (options.section === 'metadata') {
      const res = await this.orgRequest(orgKey, {
        method: 'GET',
        path: `/services/data/${scope.version}/ssot/metadata?dataspace=${scope.dsParam}`
      });
      return { ...base, objects: parseMetadataEntities(res.data, scope.ds) };
    }

    if (options.section === 'dlo') {
      const res = await this.orgRequest(orgKey, {
        method: 'GET',
        path: `/services/data/${scope.version}/ssot/data-lake-objects?dataspace=${scope.dsParam}`,
        timeoutMs: CATALOG_DLO_TIMEOUT_MS
      });
      const parsedDlos = parseDloList(res.data);
      const hasUnattributed = parsedDlos.some((entry) => entry.declaredSpaces === null);
      const memberNames = hasUnattributed
        ? await this.fetchDataSpaceMemberNames(orgKey, scope.version, scope.ds)
        : null;
      const unattributedObjects = memberNames
        ? parsedDlos
            .filter(
              (entry) => entry.declaredSpaces === null && !memberNames.has(entry.summary.name.toLowerCase())
            )
            .map((entry) => ({ ...entry.summary, dataSpaces: [scope.ds] }))
        : [];
      return {
        ...base,
        objects: filterDlosForDataspace(parsedDlos, scope.ds, new Set(), memberNames),
        ...(unattributedObjects.length > 0 ? { unattributedObjects } : {})
      };
    }

    if (options.section === 'ci') {
      const res = await this.orgRequest(orgKey, {
        method: 'GET',
        path: `/services/data/${scope.version}/ssot/calculated-insights?dataspace=${scope.dsParam}&batchSize=300`,
        timeoutMs: CATALOG_SECTION_TIMEOUT_MS
      });
      const objects = parseCalculatedInsights(res.data)
        .filter((entry) => matchesDataSpaceList(entry.declaredSpaces, scope.ds) !== false)
        .map((entry) => ({ ...entry.summary, dataSpaces: entry.declaredSpaces ?? [scope.ds] }));
      return { ...base, objects };
    }

    const offset = Math.max(0, Math.floor(typeof options.offset === 'number' && Number.isFinite(options.offset) ? options.offset : 0));
    const limit = clampPositiveInt(options.limit, DMO_PAGE_SIZE, DMO_PAGE_SIZE);
    const res = await this.orgRequest(orgKey, {
      method: 'GET',
      path: `/services/data/${scope.version}/ssot/data-model-objects?dataspace=${scope.dsParam}&limit=${limit}&offset=${offset}`,
      timeoutMs: CATALOG_SECTION_TIMEOUT_MS
    });
    const batch = parseDmoPage(res.data);
    return {
      ...base,
      objects: filterDmoBatchForDataspace(batch, scope.ds, scope.activePrefix, scope.otherPrefixes),
      hasMore: batch.length >= limit,
      nextOffset: offset + limit
    };
  }

  async getCatalog(
    orgKey: string,
    dataspace = DEFAULT_DATASPACE,
    options: { refresh?: boolean; includeUnmappedDmos?: boolean } = {}
  ): Promise<SchemaCatalog> {
    const ds = dataspace.trim() || DEFAULT_DATASPACE;
    const includeUnmapped = Boolean(options.includeUnmappedDmos);
    const cached = !options.refresh ? this.store.getCachedCatalog(orgKey, ds) : null;

    if (cached && (!includeUnmapped || cached.includesUnmappedDmos)) {
      return cached;
    }

    const scope = await this.resolveCatalogScope(orgKey, ds);
    let mergedObjects: D360ObjectSummary[] = [];

    if (cached && includeUnmapped && !cached.includesUnmappedDmos) {
      // Reuse already-cached mapped metadata instead of re-fetching /ssot/metadata, DLOs, and CIs.
      mergedObjects = [...cached.objects];
    } else {
      const [metaRes, dloRes, ciRes] = await Promise.allSettled([
        this.orgRequest(orgKey, {
          method: 'GET',
          path: `/services/data/${scope.version}/ssot/metadata?dataspace=${scope.dsParam}`
        }),
        this.orgRequest(orgKey, {
          method: 'GET',
          path: `/services/data/${scope.version}/ssot/data-lake-objects?dataspace=${scope.dsParam}`
        }),
        this.orgRequest(orgKey, {
          method: 'GET',
          path: `/services/data/${scope.version}/ssot/calculated-insights?dataspace=${scope.dsParam}&batchSize=300`
        })
      ]);

      const metadataObjectNames = new Set<string>();
      if (metaRes.status === 'fulfilled') {
        const metaObjects = parseMetadataEntities(metaRes.value.data, ds);
        for (const obj of metaObjects) metadataObjectNames.add(obj.name.toLowerCase());
        mergedObjects = mergeCatalogObjects(mergedObjects, metaObjects);
      }

      if (dloRes.status === 'fulfilled') {
        const parsedDlos = parseDloList(dloRes.value.data);
        const unattributedDlos = parsedDlos.filter(
          (entry) => entry.declaredSpaces === null && !metadataObjectNames.has(entry.summary.name.toLowerCase())
        );
        const memberNames =
          unattributedDlos.length > 0 ? await this.fetchDataSpaceMemberNames(orgKey, scope.version, ds) : null;
        mergedObjects = mergeCatalogObjects(
          mergedObjects,
          filterDlosForDataspace(parsedDlos, ds, metadataObjectNames, memberNames)
        );
      }

      if (ciRes.status === 'fulfilled') {
        const ciObjects = parseCalculatedInsights(ciRes.value.data)
          .filter((entry) => matchesDataSpaceList(entry.declaredSpaces, ds) !== false)
          .map((entry) => ({ ...entry.summary, dataSpaces: entry.declaredSpaces ?? [ds] }));
        mergedObjects = mergeCatalogObjects(mergedObjects, ciObjects);
      }

      if (mergedObjects.length === 0 && metaRes.status === 'rejected') {
        throw metaRes.reason;
      }
    }

    if (includeUnmapped) {
      const unmappedObjects = await this.loadUnmappedDmos(orgKey, scope);
      mergedObjects = mergeCatalogObjects(mergedObjects, unmappedObjects);
    }

    return this.saveCatalogCache({
      orgKey,
      dataspace: ds,
      dataspacePrefix: scope.activePrefix ?? cached?.dataspacePrefix,
      includesUnmappedDmos: includeUnmapped,
      objects: mergedObjects
    });
  }

  private async loadUnmappedDmos(orgKey: string, scope: CatalogScopeInfo): Promise<D360ObjectSummary[]> {
    const collected: D360ObjectSummary[] = [];
    for (let page = 0; page < MAX_UNMAPPED_DMO_PAGES; page++) {
      const offset = page * DMO_PAGE_SIZE;
      const res = await this.orgRequest(orgKey, {
        method: 'GET',
        path: `/services/data/${scope.version}/ssot/data-model-objects?dataspace=${scope.dsParam}&limit=${DMO_PAGE_SIZE}&offset=${offset}`
      });
      const batch = parseDmoPage(res.data);
      collected.push(...filterDmoBatchForDataspace(batch, scope.ds, scope.activePrefix, scope.otherPrefixes));
      if (batch.length < DMO_PAGE_SIZE) break;
    }
    return collected;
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
    const encoded = encodeURIComponent(cleanName);

    // Query space-scoped /ssot/metadata first so Salesforce enforces Data Space membership.
    try {
      const metaRes = await this.orgRequest(orgKey, {
        method: 'GET',
        path: `/services/data/${version}/ssot/metadata?dataspace=${encodeURIComponent(ds)}&entityName=${encoded}`
      });
      const metaEntities = parseMetadataEntities(metaRes.data, ds);
      const exactMeta = metaEntities.find((o) => o.name.toLowerCase() === cleanName.toLowerCase());
      if (exactMeta && exactMeta.fields.length > 0) {
        return exactMeta;
      }
    } catch (err) {
      this.logger?.debug(`Space-scoped metadata describe fallback for ${cleanName} (${ds}): ${String(err)}`);
    }

    const kind = inferObjectKind(cleanName);
    const endpoint =
      kind === 'dlo'
        ? `/services/data/${version}/ssot/data-lake-objects/${encoded}`
        : kind === 'ci'
          ? `/services/data/${version}/ssot/calculated-insights/${encoded}`
          : `/services/data/${version}/ssot/data-model-objects/${encoded}`;

    const res = await this.orgRequest<Record<string, unknown>>(orgKey, {
      method: 'GET',
      path: endpoint
    });
    const rec = (res.data ?? {}) as Record<string, unknown>;
    const declaredSpaces = extractRecordDataSpaces(rec);
    const spaceMatch = matchesDataSpaceList(declaredSpaces, ds);
    if (spaceMatch === false) {
      throw new Error(
        `Object "${cleanName}" belongs to Data Space ${declaredSpaces!.join(', ')}, not "${ds}".`
      );
    }
    if (spaceMatch === null && kind === 'dlo' && !fromCache) {
      const memberNames = await this.fetchDataSpaceMemberNames(orgKey, version, ds);
      if (memberNames && !memberNames.has(cleanName.toLowerCase())) {
        throw new Error(`Data Lake Object "${cleanName}" is not a member of Data Space "${ds}".`);
      }
    }

    const fields =
      kind === 'ci'
        ? [
            ...parseFieldsList(rec.dimensions).map((f) => ({ ...f, type: `${f.type} (DIM)` })),
            ...parseFieldsList(rec.measures).map((f) => ({ ...f, type: `${f.type} (MSR)` }))
          ]
        : parseFieldsList(rec.fields);

    const parsedRels = parseRelationshipList(rec.relationships, cleanName, { includeInactive: true });
    const mergedRels = dedupeRelationships(fromCache?.relationships, parsedRels);
    return {
      name: String(rec.name ?? rec.apiName ?? cleanName),
      displayName: String(rec.label ?? rec.displayName ?? cleanName),
      kind,
      category: typeof rec.category === 'string' ? rec.category : fromCache?.category,
      mapped: fromCache?.mapped ?? true,
      fields,
      ...(mergedRels && mergedRels.length > 0 ? { relationships: mergedRels } : {}),
      dataSpaces: declaredSpaces ?? [ds]
    };
  }

  private async fetchLiveDmoRelationships(
    orgKey: string,
    ds: string,
    version: string,
    objectName: string
  ): Promise<D360RelationshipInfo[]> {
    const encoded = encodeURIComponent(objectName);
    const collected: D360RelationshipInfo[] = [];
    await paginateSsotPages({
      initialPath: `/services/data/${version}/ssot/data-model-objects/${encoded}/relationships?dataspace=${encodeURIComponent(ds)}&limit=500`,
      maxPages: 10,
      now: this.now,
      fetchPage: async (path) => {
        const res = await this.orgRequest(orgKey, {
          method: 'GET',
          path
        });
        if (res.status === 204 || res.data === null || res.data === undefined || res.data === '') {
          return {};
        }
        return res.data;
      },
      onPage: (data) => {
        const batch = parseDmoRelationshipsResponse(data, { includeInactive: true });
        collected.push(...batch);
        return true;
      }
    });
    return dedupeRelationships(collected) ?? [];
  }

  async getObjectRelationships(
    orgKey: string,
    dataspace: string,
    objectName: string,
    options: { includeInactive?: boolean; persistToCache?: boolean; throwOnFetchError?: boolean } = {}
  ): Promise<D360RelationshipInfo[]> {
    const cleanName = validateSalesforceIdentifier(objectName, 'Object name');
    const ds = dataspace.trim() || DEFAULT_DATASPACE;
    const includeInactive = Boolean(options.includeInactive);
    const cached = this.store.getCachedCatalog(orgKey, ds);
    const cachedObj = cached?.objects.find((o) => o.name.toLowerCase() === cleanName.toLowerCase());
    const cachedRels = cachedObj?.relationships ?? [];
    const kind = cachedObj?.kind ?? inferObjectKind(cleanName);
    const filterResult = (rels: readonly D360RelationshipInfo[]) =>
      includeInactive ? [...rels] : rels.filter((r) => !isInactiveRelationship(r));

    if (kind !== 'dmo') {
      return filterResult(cachedRels);
    }

    const version = await this.resolveApiVersion(orgKey);
    let reconciled: D360RelationshipInfo[];
    try {
      reconciled = await this.fetchLiveDmoRelationships(orgKey, ds, version, cleanName);
    } catch (err) {
      this.logger?.debug(`Unable to fetch DMO relationships for ${cleanName} (${ds}): ${String(err)}`);
      if (options.throwOnFetchError) throw err;
      return filterResult(cachedRels);
    }

    if (options.persistToCache) {
      this.store.mergeObjectRelationshipsIntoCatalogCache(
        orgKey,
        ds,
        new Map([[cleanName.toLowerCase(), reconciled]]),
        { replace: true }
      );
    }
    return filterResult(reconciled);
  }

  /**
   * Batch-hydrate relationships for all mapped DMOs in a Data Space using bounded concurrency,
   * reconciling each successful response (including empty lists) into SQLite `schema_cache`
   * while retaining cached relationships for DMOs whose fetch failed.
   */
  async syncAllDmoRelationships(
    orgKey: string,
    dataspace = DEFAULT_DATASPACE,
    options: { concurrency?: number } = {}
  ): Promise<SchemaMapSyncSummary> {
    const ds = dataspace.trim() || DEFAULT_DATASPACE;
    const catalog = this.store.getCachedCatalog(orgKey, ds) ?? (await this.getCatalog(orgKey, ds));
    const targetDmos = catalog.objects.filter((o) => o.kind === 'dmo' && o.mapped);
    const version = await this.resolveApiVersion(orgKey);
    const concurrency = Math.min(8, Math.max(1, Math.floor(options.concurrency ?? 4)));
    const updates = new Map<string, D360RelationshipInfo[]>();
    let syncedDmos = 0;
    let failedDmos = 0;

    const settled = await runBoundedConcurrency(targetDmos, concurrency, async (dmo) => {
      const cleanName = validateSalesforceIdentifier(dmo.name, 'Object name');
      const rels = await this.fetchLiveDmoRelationships(orgKey, ds, version, cleanName);
      return { name: cleanName, rels };
    });

    for (const outcome of settled) {
      if (outcome.status === 'fulfilled') {
        syncedDmos += 1;
        updates.set(outcome.value.name.toLowerCase(), outcome.value.rels);
      } else {
        failedDmos += 1;
      }
    }

    const updatedCatalog =
      updates.size > 0
        ? (this.store.mergeObjectRelationshipsIntoCatalogCache(orgKey, ds, updates, { replace: true }) ?? catalog)
        : catalog;
    const allRels = dedupeRelationships(...updatedCatalog.objects.map((o) => o.relationships)) ?? [];
    return {
      totalDmos: targetDmos.length,
      syncedDmos,
      failedDmos,
      totalRelationships: allRels.length,
      objects: updatedCatalog.objects
    };
  }

  /**
   * Read-only schema graph summary (nodes, keys, and relationships) for agent tooling.
   * For 2-hop focus queries, also hydrates immediate first-hop DMO neighbors with bounded
   * concurrency so second-hop edges are discovered even on a cold catalog cache.
   */
  async getSchemaGraphSummary(
    orgKey: string,
    dataspace = DEFAULT_DATASPACE,
    options: SchemaGraphSummaryOptions & { refresh?: boolean } = {}
  ): Promise<SchemaGraphSummaryResult> {
    const ds = dataspace.trim() || DEFAULT_DATASPACE;
    let catalog = await this.getCatalog(orgKey, ds, { refresh: Boolean(options.refresh) });
    if (options.focusObject?.trim()) {
      const cleanFocus = options.focusObject.trim();
      const focusLower = cleanFocus.toLowerCase();
      try {
        const focusRels = await this.getObjectRelationships(orgKey, ds, cleanFocus, {
          includeInactive: true,
          persistToCache: true
        });
        catalog = this.store.getCachedCatalog(orgKey, ds) ?? catalog;

        if (options.hops === 2) {
          const includeInactive = Boolean(options.includeInactive);
          const objByLower = new Map(catalog.objects.map((o) => [o.name.toLowerCase(), o]));
          const allEdges = dedupeRelationships(
            focusRels,
            ...catalog.objects.map((o) => o.relationships)
          ) ?? [];
          const neighborNames = new Set<string>();
          for (const rel of allEdges) {
            if (!includeInactive && isInactiveRelationship(rel)) continue;
            const fromLower = rel.fromObject.toLowerCase();
            const toLower = rel.toObject.toLowerCase();
            const peerLower = fromLower === focusLower ? toLower : toLower === focusLower ? fromLower : null;
            if (!peerLower || peerLower === focusLower) continue;
            const peerObj = objByLower.get(peerLower);
            if (!peerObj || peerObj.kind !== 'dmo') continue;
            if (options.refresh || !peerObj.relationships?.length) {
              neighborNames.add(peerObj.name);
            }
          }
          if (neighborNames.size > 0) {
            const version = await this.resolveApiVersion(orgKey);
            const targets = Array.from(neighborNames).slice(0, 24);
            const settled = await runBoundedConcurrency(targets, 4, async (name) => {
              const cleanPeer = validateSalesforceIdentifier(name, 'Object name');
              const rels = await this.fetchLiveDmoRelationships(orgKey, ds, version, cleanPeer);
              return { name: cleanPeer, rels };
            });
            const neighborUpdates = new Map<string, D360RelationshipInfo[]>();
            for (const outcome of settled) {
              if (outcome.status === 'fulfilled') {
                neighborUpdates.set(outcome.value.name.toLowerCase(), outcome.value.rels);
              }
            }
            if (neighborUpdates.size > 0) {
              catalog =
                this.store.mergeObjectRelationshipsIntoCatalogCache(orgKey, ds, neighborUpdates, { replace: true }) ??
                catalog;
            }
          }
        }
      } catch (err) {
        this.logger?.debug(`Unable to enrich focus object ${cleanFocus} for schema graph: ${String(err)}`);
      }
    }
    return buildSchemaGraphSummary(catalog, options);
  }

  private buildSubmitSqlRequest(
    version: string,
    ds: string,
    normalizedSql: string,
    params: { pageSize?: number; caller?: SqlCallerKind; adaptiveTimeout?: number; querySettings?: Record<string, string>; timeoutMs?: number }
  ): { path: string; body: Record<string, unknown>; pageSize: number; timeoutMs: number } {
    const versionMajor = parseApiVersionMajor(version);
    const pageSize = clampPositiveInt(params.pageSize, UI_SQL_MAX_PAGE_SIZE, UI_SQL_PAGE_SIZE);
    const workload = resolveWorkloadName(params.caller);
    const adaptiveTimeoutSec =
      typeof params.adaptiveTimeout === 'number' && Number.isFinite(params.adaptiveTimeout)
        ? Math.max(0, Math.min(SQL_ADAPTIVE_TIMEOUT_MAX_SEC, Math.floor(params.adaptiveTimeout)))
        : SQL_ADAPTIVE_TIMEOUT_DEFAULT_SEC;
    const body: Record<string, unknown> = { sql: normalizedSql, rowLimit: pageSize };
    if (versionMajor >= 63) body.adaptiveTimeout = adaptiveTimeoutSec;
    if (versionMajor >= 62 && params.querySettings && Object.keys(params.querySettings).length > 0) {
      body.querySettings = params.querySettings;
    }
    const defaultTimeoutMs = Math.max(30_000, adaptiveTimeoutSec * 1000 + 20_000);
    const timeoutMs =
      typeof params.timeoutMs === 'number' && Number.isFinite(params.timeoutMs) && params.timeoutMs > 0
        ? Math.floor(params.timeoutMs)
        : defaultTimeoutMs;
    return {
      path: `/services/data/${version}/ssot/query-sql?dataspace=${encodeURIComponent(ds)}&workloadName=${encodeURIComponent(workload)}`,
      body,
      pageSize,
      timeoutMs
    };
  }

  private recordSqlSubmitHistory(
    projectId: string | undefined,
    orgKey: string,
    ds: string,
    sql: string,
    result: Pick<SqlExecutionResult, 'status' | 'totalRowCount' | 'returnedRowCount' | 'latencyMs' | 'error'> & { queryId?: string }
  ): void {
    if (!projectId) return;
    this.store.recordHistory(
      {
        projectId,
        orgKey,
        dataspace: ds,
        sql,
        status: result.status,
        rowCount: result.totalRowCount ?? result.returnedRowCount,
        latencyMs: result.latencyMs,
        error: result.error
      },
      result.queryId && result.queryId !== 'sync' ? result.queryId : undefined
    );
  }

  async submitSql(params: {
    orgKey: string;
    dataspace?: string;
    sql: string;
    pageSize?: number;
    projectId?: string;
    caller?: SqlCallerKind;
    adaptiveTimeout?: number;
    querySettings?: Record<string, string>;
    timeoutMs?: number;
  }): Promise<SqlExecutionResult> {
    const validation = validateReadOnlySql(params.sql);
    if (!validation.ok) throw new Error(validation.error);
    const ds = params.dataspace?.trim() || DEFAULT_DATASPACE;
    const dsPrefix = this.findCachedDataspaceInfo(params.orgKey, ds)?.prefix;
    const version = await this.resolveApiVersion(params.orgKey);
    const reqSpec = this.buildSubmitSqlRequest(version, ds, validation.normalizedSql, params);
    const advisories = analyzeData360SqlAdvisories(validation.normalizedSql);

    let result: SqlExecutionResult;
    try {
      const res = await this.orgRequest(params.orgKey, {
        method: 'POST', path: reqSpec.path, body: reqSpec.body, timeoutMs: reqSpec.timeoutMs
      });
      const parsed = parseSqlResponse(res.data, 'sync', 0, reqSpec.pageSize, res.latencyMs, ds, dsPrefix, res.transportMode);
      result = this.applySqlQueryMetaCache(params.orgKey, ds, parsed, reqSpec.pageSize, false);
      if (advisories.length > 0) result = { ...result, warnings: [...result.warnings, ...advisories] };
    } catch (err) {
      const error = err instanceof Error ? err.message : String(err);
      this.recordSqlSubmitHistory(params.projectId, params.orgKey, ds, validation.normalizedSql, {
        status: 'FAILED', totalRowCount: 0, returnedRowCount: 0, latencyMs: 0, error
      });
      throw err;
    }
    this.recordSqlSubmitHistory(params.projectId, params.orgKey, ds, validation.normalizedSql, result);
    return result;
  }

  private evictSqlQueryMetaCache(orgKey: string, ds: string, queryId: string): void {
    if (!queryId || queryId === 'sync') return;
    this.sqlQueryMetaCache.delete(`${orgKey}::${ds}::${queryId}`);
  }

  private rethrowSqlQueryError(orgKey: string, ds: string, queryId: string, err: unknown): never {
    if (err instanceof SalesforceApiError) {
      if (err.errorCode === '42704' || err.status === 410) {
        this.evictSqlQueryMetaCache(orgKey, ds, queryId);
        throw new Error('Query result cache expired — re-run the query to fetch fresh results.', { cause: err });
      }
      this.logger?.warn(
        `SQL query "${queryId}" failed in org "${orgKey}" (${ds}) with HTTP ${err.status}${err.errorCode ? ` (${err.errorCode})` : ''}: ${err.message}`
      );
      throw err;
    }
    const msg = err instanceof Error ? err.message : String(err);
    this.logger?.warn(`SQL query "${queryId}" failed in org "${orgKey}" (${ds}): ${msg}`);
    throw err;
  }

  private applySqlQueryMetaCache(
    orgKey: string,
    ds: string,
    result: SqlExecutionResult,
    pageSize: number,
    isRowsEndpoint: boolean
  ): SqlExecutionResult {
    const canCache = Boolean(result.queryId && result.queryId !== 'sync');
    const key = canCache ? `${orgKey}::${ds}::${result.queryId}` : '';
    const cached = canCache ? this.sqlQueryMetaCache.get(key) : undefined;

    const columns =
      result.columns.length > 0 ? result.columns : cached?.columns?.length ? cached.columns : result.columns;
    const expirationTime = result.expirationTime ?? cached?.expirationTime;

    let totalRowCount = result.totalRowCount;
    if (
      totalRowCount === null &&
      cached?.totalRowCount !== undefined &&
      cached.totalRowCount >= result.offset + result.returnedRowCount
    ) {
      totalRowCount = cached.totalRowCount;
    }
    if (
      totalRowCount === null &&
      result.status === 'FINISHED' &&
      result.returnedRowCount < pageSize &&
      (isRowsEndpoint || (result.returnedRowCount > 0 && result.returnedRowCount < UI_SQL_PAGE_SIZE))
    ) {
      totalRowCount = result.offset + result.returnedRowCount;
    }

    if (canCache && (columns.length > 0 || totalRowCount !== null || expirationTime !== undefined)) {
      const nextMeta: CachedSqlQueryMeta = {
        ...(columns.length > 0 ? { columns } : cached?.columns ? { columns: cached.columns } : {}),
        ...(totalRowCount !== null
          ? { totalRowCount }
          : cached?.totalRowCount !== undefined
            ? { totalRowCount: cached.totalRowCount }
            : {}),
        ...(expirationTime !== undefined ? { expirationTime } : {})
      };
      if (this.sqlQueryMetaCache.has(key)) this.sqlQueryMetaCache.delete(key);
      this.sqlQueryMetaCache.set(key, nextMeta);
      while (this.sqlQueryMetaCache.size > MAX_SQL_QUERY_META_CACHE_ENTRIES) {
        const oldest = this.sqlQueryMetaCache.keys().next().value;
        if (oldest === undefined) break;
        this.sqlQueryMetaCache.delete(oldest);
      }
    }

    const hasMore =
      totalRowCount !== null
        ? result.offset + result.returnedRowCount < totalRowCount
        : result.returnedRowCount >= pageSize;

    if (
      columns === result.columns &&
      totalRowCount === result.totalRowCount &&
      hasMore === result.hasMore &&
      expirationTime === result.expirationTime
    ) {
      return result;
    }
    return {
      ...result,
      columns,
      totalRowCount,
      hasMore,
      ...(expirationTime !== undefined ? { expirationTime } : {})
    };
  }

  async getSqlStatus(
    orgKey: string,
    queryId: string,
    dataspace = DEFAULT_DATASPACE,
    pageSize?: number,
    options: { waitTimeMs?: number; caller?: SqlCallerKind; timeoutMs?: number } = {}
  ): Promise<SqlExecutionResult> {
    const version = await this.resolveApiVersion(orgKey);
    const ds = dataspace.trim() || DEFAULT_DATASPACE;
    const dsPrefix = this.findCachedDataspaceInfo(orgKey, ds)?.prefix;
    const effectivePageSize = clampPositiveInt(pageSize, UI_SQL_MAX_PAGE_SIZE, UI_SQL_PAGE_SIZE);
    const rawWait =
      typeof options.waitTimeMs === 'number' && Number.isFinite(options.waitTimeMs)
        ? options.waitTimeMs
        : SQL_LONG_POLL_DEFAULT_MS;
    const waitTimeMs = Math.max(0, Math.min(SQL_LONG_POLL_MAX_MS, Math.floor(rawWait)));
    const workload = resolveWorkloadName(options.caller);
    const waitParam = waitTimeMs > 0 ? `&waitTimeMs=${waitTimeMs}` : '';
    const requestTimeoutMs =
      typeof options.timeoutMs === 'number' && Number.isFinite(options.timeoutMs) && options.timeoutMs > 0
        ? Math.floor(options.timeoutMs)
        : Math.max(20_000, waitTimeMs + 15_000);
    let res;
    try {
      res = await this.orgRequest(orgKey, {
        method: 'GET',
        path: `/services/data/${version}/ssot/query-sql/${encodeURIComponent(queryId)}?dataspace=${encodeURIComponent(ds)}&workloadName=${encodeURIComponent(workload)}${waitParam}`,
        timeoutMs: requestTimeoutMs
      });
    } catch (err) {
      this.rethrowSqlQueryError(orgKey, ds, queryId, err);
    }
    const result = this.applySqlQueryMetaCache(
      orgKey,
      ds,
      parseSqlResponse(
        res.data,
        queryId,
        0,
        effectivePageSize,
        res.latencyMs,
        ds,
        dsPrefix,
        res.transportMode
      ),
      effectivePageSize,
      false
    );
    if (result.status !== 'PENDING' && result.status !== 'RUNNING') {
      this.store.finishQueryHistory(orgKey, ds, queryId, result);
    }
    return result;
  }

  async getSqlRows(
    orgKey: string,
    queryId: string,
    options: {
      offset?: number;
      limit?: number;
      dataspace?: string;
      omitSchema?: boolean;
      caller?: SqlCallerKind;
      timeoutMs?: number;
    } = {}
  ): Promise<SqlExecutionResult> {
    const version = await this.resolveApiVersion(orgKey);
    const ds = options.dataspace?.trim() || DEFAULT_DATASPACE;
    const dsPrefix = this.findCachedDataspaceInfo(orgKey, ds)?.prefix;
    const rawOffset = typeof options.offset === 'number' && Number.isFinite(options.offset) ? options.offset : 0;
    const offset = Math.max(0, Math.floor(rawOffset));
    const limit = clampPositiveInt(options.limit, UI_SQL_MAX_PAGE_SIZE, UI_SQL_PAGE_SIZE);
    const hasCachedColumns = Boolean(this.sqlQueryMetaCache.get(`${orgKey}::${ds}::${queryId}`)?.columns?.length);
    const omitSchema = options.omitSchema === true || (options.omitSchema !== false && hasCachedColumns);
    const workload = resolveWorkloadName(options.caller);
    const timeoutMs =
      typeof options.timeoutMs === 'number' && Number.isFinite(options.timeoutMs) && options.timeoutMs > 0
        ? Math.floor(options.timeoutMs)
        : undefined;

    let res;
    try {
      res = await this.orgRequest(orgKey, {
        method: 'GET',
        path: `/services/data/${version}/ssot/query-sql/${encodeURIComponent(queryId)}/rows?dataspace=${encodeURIComponent(ds)}&offset=${offset}&rowLimit=${limit}&workloadName=${encodeURIComponent(workload)}${omitSchema ? '&omitSchema=true' : ''}`,
        ...(timeoutMs !== undefined ? { timeoutMs } : {})
      });
    } catch (err) {
      this.rethrowSqlQueryError(orgKey, ds, queryId, err);
    }
    return this.applySqlQueryMetaCache(
      orgKey,
      ds,
      parseSqlResponse(res.data, queryId, offset, limit, res.latencyMs, ds, dsPrefix, res.transportMode, {
        isRowsEndpoint: true
      }),
      limit,
      true
    );
  }

  async cancelSql(
    orgKey: string,
    queryId: string,
    dataspace = DEFAULT_DATASPACE,
    options: { caller?: SqlCallerKind } = {}
  ): Promise<{ cancelled: true }> {
    const version = await this.resolveApiVersion(orgKey);
    const ds = dataspace.trim() || DEFAULT_DATASPACE;
    const workload = resolveWorkloadName(options.caller);
    const response = await this.orgRequest(orgKey, {
      method: 'DELETE',
      path: `/services/data/${version}/ssot/query-sql/${encodeURIComponent(queryId)}?dataspace=${encodeURIComponent(ds)}&workloadName=${encodeURIComponent(workload)}`
    });
    this.store.finishQueryHistory(orgKey, ds, queryId, {
      status: 'CANCELLED',
      totalRowCount: null,
      returnedRowCount: 0,
      latencyMs: response.latencyMs
    });
    return { cancelled: true };
  }

  private async cancelTimedOutSql(params: {
    orgKey: string;
    dataspace: string;
    caller: SqlCallerKind;
    result: SqlExecutionResult;
    elapsedMs: number;
    polls: number;
    submitWarnings: string[];
  }): Promise<SqlExecutionResult> {
    const elapsedSec = Math.max(0, Math.round(params.elapsedMs / 1000));
    let cancelConfirmed = true;
    let cancelErrMsg = '';
    if (params.result.queryId && params.result.queryId !== 'sync') {
      try {
        await this.cancelSql(params.orgKey, params.result.queryId, params.dataspace, { caller: params.caller });
      } catch (err) {
        cancelConfirmed = false;
        cancelErrMsg = err instanceof Error ? err.message : String(err);
        this.logger?.warn(
          `Failed to cancel timed-out SQL query "${params.result.queryId}" in org "${params.orgKey}" (${params.dataspace}): ${cancelErrMsg}`
        );
      }
    }
    const timeoutMsg = cancelConfirmed
      ? `Query did not complete within execution deadline (${elapsedSec}s elapsed, ${params.polls} polls) and was cancelled. Add filters or a smaller LIMIT to narrow the scan.`
      : `Query did not complete within execution deadline (${elapsedSec}s elapsed, ${params.polls} polls) and server-side cancellation could not be confirmed (${cancelErrMsg}); query "${params.result.queryId}" may still be running.`;
    if (!cancelConfirmed && params.result.queryId && params.result.queryId !== 'sync') {
      this.store.finishQueryHistory(params.orgKey, params.dataspace, params.result.queryId, {
        status: 'FAILED',
        totalRowCount: params.result.totalRowCount,
        returnedRowCount: params.result.returnedRowCount,
        latencyMs: params.elapsedMs,
        error: timeoutMsg
      });
    }
    return {
      ...params.result,
      status: cancelConfirmed ? 'CANCELLED' : 'FAILED',
      latencyMs: Math.max(params.result.latencyMs, params.elapsedMs),
      warnings: [...new Set([...params.submitWarnings, ...params.result.warnings, timeoutMsg])],
      error: timeoutMsg
    };
  }

  private async pollSqlUntilTerminal(params: {
    orgKey: string;
    dataspace: string;
    caller: SqlCallerKind;
    limit: number;
    startMs: number;
    deadlineMs: number;
    initialResult: SqlExecutionResult;
  }): Promise<{ result: SqlExecutionResult; polls: number }> {
    let result = params.initialResult;
    let polls = 0;
    const maxPolls = Math.max(1, Math.ceil(params.deadlineMs / SQL_MIN_POLL_CADENCE_MS)) + SQL_POLL_SAFETY_EXTRA_ATTEMPTS;
    while (
      (result.status === 'PENDING' || result.status === 'RUNNING') &&
      this.now() - params.startMs < params.deadlineMs &&
      polls < maxPolls
    ) {
      polls++;
      const pollStarted = this.now();
      const remaining = Math.max(1, params.deadlineMs - (pollStarted - params.startMs));
      const waitTimeMs = Math.min(SQL_LONG_POLL_DEFAULT_MS, remaining);
      result = await this.getSqlStatus(params.orgKey, result.queryId, params.dataspace, params.limit, {
        waitTimeMs,
        caller: params.caller,
        timeoutMs: Math.max(1, remaining)
      });
      const backoffMs = SQL_MIN_POLL_CADENCE_MS - (this.now() - pollStarted);
      if ((result.status === 'PENDING' || result.status === 'RUNNING') && backoffMs > 0) {
        const remainingBudget = Math.max(0, params.deadlineMs - (this.now() - params.startMs));
        if (remainingBudget > 0) await this.sleep(Math.min(backoffMs, remainingBudget));
      }
    }
    return { result, polls };
  }

  private shouldCollectRemainingSqlRows(result: SqlExecutionResult, limit: number): boolean {
    if (result.status !== 'FINISHED' || result.queryId === 'sync' || result.rows.length >= limit) return false;
    if (result.rows.length === 0) return (result.totalRowCount ?? 1) > 0;
    return (
      (result.totalRowCount !== null && result.rows.length < result.totalRowCount) ||
      result.hasMore ||
      (result.totalRowCount === null && result.rows.length >= UI_SQL_PAGE_SIZE && limit > UI_SQL_PAGE_SIZE)
    );
  }

  private async collectRemainingSqlRows(params: {
    orgKey: string;
    dataspace: string;
    caller: SqlCallerKind;
    limit: number;
    startMs: number;
    deadlineMs: number;
    result: SqlExecutionResult;
  }): Promise<{ result: SqlExecutionResult; deadlineExceeded: boolean }> {
    let result = params.result;
    if (!this.shouldCollectRemainingSqlRows(result, params.limit)) return { result, deadlineExceeded: false };

    const collectedRows: unknown[][] = [...result.rows];
    let deadlineExceeded = false;
    while (collectedRows.length < params.limit) {
      const remaining = params.deadlineMs - (this.now() - params.startMs);
      if (remaining <= 0) {
        deadlineExceeded = true;
        break;
      }
      const page = await this.getSqlRows(params.orgKey, result.queryId, {
        offset: collectedRows.length,
        limit: Math.min(UI_SQL_MAX_PAGE_SIZE, params.limit - collectedRows.length),
        dataspace: params.dataspace,
        caller: params.caller,
        timeoutMs: remaining
      });
      result = page;
      if (page.rows.length === 0) break;
      collectedRows.push(...page.rows);
      if (!page.hasMore) break;
    }
    return {
      deadlineExceeded,
      result: {
        ...result,
        rows: collectedRows,
        returnedRowCount: collectedRows.length,
        offset: 0,
        hasMore:
          result.totalRowCount !== null
            ? collectedRows.length < result.totalRowCount
            : collectedRows.length >= params.limit && result.hasMore
      }
    };
  }

  private finalizeCompletedSqlResult(
    collected: SqlExecutionResult,
    caller: SqlCallerKind,
    limit: number,
    elapsedMs: number,
    submitWarnings: string[],
    deadlineExceeded: boolean
  ): SqlExecutionResult {
    const trimmed = collected.rows.slice(0, limit);
    const finalRows =
      caller === 'agent' ? trimmed.map((row) => row.map((cell) => truncateCellForAgent(cell))) : trimmed;
    const warnings = [...new Set([...submitWarnings, ...collected.warnings])];
    if (deadlineExceeded) {
      warnings.push(`Row retrieval stopped after ${Math.round(elapsedMs / 1000)}s execution deadline.`);
    }
    if (collected.totalRowCount !== null && collected.totalRowCount > finalRows.length) {
      warnings.push(`Showing ${finalRows.length} of ${collected.totalRowCount} rows (caller cap: ${limit}).`);
    }
    return {
      ...collected,
      rows: finalRows,
      returnedRowCount: finalRows.length,
      latencyMs: Math.max(collected.latencyMs, elapsedMs),
      warnings
    };
  }

  /**
   * Poll an async query to completion; enforces caller row/cell caps for MCP agents & CLI.
   */
  async executeSqlToCompletion(params: {
    orgKey: string;
    dataspace?: string;
    sql: string;
    caller: SqlCallerKind;
    maxRows?: number;
    projectId?: string;
    timeoutMs?: number;
  }): Promise<SqlExecutionResult> {
    const ds = params.dataspace?.trim() || DEFAULT_DATASPACE;
    const limit =
      params.caller === 'agent'
        ? clampPositiveInt(params.maxRows, AGENT_SQL_MAX_ROWS, AGENT_SQL_DEFAULT_ROWS)
        : clampPositiveInt(params.maxRows, UI_SQL_MAX_PAGE_SIZE, UI_SQL_PAGE_SIZE);
    const defaultDeadlineMs = params.caller === 'cli' ? SQL_CLI_EXEC_DEADLINE_MS : SQL_AGENT_EXEC_DEADLINE_MS;
    const deadlineMs =
      typeof params.timeoutMs === 'number' && Number.isFinite(params.timeoutMs) && params.timeoutMs > 0
        ? Math.floor(params.timeoutMs)
        : defaultDeadlineMs;

    const start = this.now();
    const initial = await this.submitSql({
      orgKey: params.orgKey, dataspace: ds, sql: params.sql, pageSize: limit,
      projectId: params.projectId, caller: params.caller,
      adaptiveTimeout: Math.min(SQL_ADAPTIVE_TIMEOUT_DEFAULT_SEC, Math.floor(deadlineMs / 1000)),
      timeoutMs: deadlineMs
    });
    const polled = await this.pollSqlUntilTerminal({
      orgKey: params.orgKey, dataspace: ds, caller: params.caller,
      limit, startMs: start, deadlineMs, initialResult: initial
    });
    if (polled.result.status === 'PENDING' || polled.result.status === 'RUNNING') {
      return this.cancelTimedOutSql({
        orgKey: params.orgKey, dataspace: ds, caller: params.caller,
        result: polled.result, elapsedMs: this.now() - start, polls: polled.polls,
        submitWarnings: [...initial.warnings]
      });
    }
    const { result: collected, deadlineExceeded } = await this.collectRemainingSqlRows({
      orgKey: params.orgKey, dataspace: ds, caller: params.caller,
      limit, startMs: start, deadlineMs, result: polled.result
    });
    return this.finalizeCompletedSqlResult(
      collected, params.caller, limit, this.now() - start, [...initial.warnings], deadlineExceeded
    );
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
        limit: Math.min(UI_SQL_MAX_PAGE_SIZE, remaining),
        dataspace: ds,
        omitSchema: columns.length > 0,
        caller: 'ui'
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

  private async fetchDataGraphSObjectTypes(orgKey: string, version: string): Promise<DataGraphSObjectTypeMap | undefined> {
    const soql = 'SELECT DataGraphApiName, DataGraphType, DataSpace.Name FROM DataGraph';
    try {
      const res = await this.orgRequest(orgKey, {
        method: 'GET',
        path: `/services/data/${version}/query?q=${encodeURIComponent(soql)}`
      });
      return parseDataGraphSObjectTypes(res.data);
    } catch {
      // Best-effort enrichment: fall back to metadata heuristics if DataGraph SObject is inaccessible.
      return undefined;
    }
  }

  async listDataGraphs(orgKey: string, dataspace = DEFAULT_DATASPACE): Promise<DataGraphSummary[]> {
    const version = await this.resolveApiVersion(orgKey);
    const ds = dataspace.trim() || DEFAULT_DATASPACE;
    const [res, sobjectTypes] = await Promise.all([
      this.orgRequest(orgKey, {
        method: 'GET',
        path: `/services/data/${version}/ssot/data-graphs/metadata?dataspace=${encodeURIComponent(ds)}`
      }),
      this.fetchDataGraphSObjectTypes(orgKey, version)
    ]);
    return parseDataGraphsMetadata(res.data, ds, sobjectTypes);
  }

  private recordGraphHistorySafely(
    projectId: string | undefined,
    recordHistory: boolean | undefined,
    meta: {
      orgKey: string;
      dataspace: string;
      graphEntityName: string;
      graphType: DataGraphType;
      input: DataGraphQueryInput;
      requestPath: string;
    },
    outcome: {
      status: DataGraphHistoryStatus;
      recordCount: number;
      latencyMs: number;
      byteLength: number;
      error?: string;
    }
  ): void {
    if (!projectId || recordHistory === false) return;
    const retainValues = this.retainGraphHistoryValues();
    const rawLookupKeys = meta.input.lookupKeys ?? [];
    const lookupKeys = retainValues
      ? rawLookupKeys
      : rawLookupKeys.map((k) => ({ fieldPath: k.fieldPath, value: '' }));
    const requestPath = retainValues
      ? meta.requestPath
      : redactGraphRequestPath(meta.requestPath, meta.input.mode, rawLookupKeys);
    const error = retainValues
      ? outcome.error
      : redactGraphError(outcome.error, [
          meta.input.recordId,
          meta.input.filters,
          ...rawLookupKeys.map((k) => k.value)
        ]);

    try {
      this.store.recordGraphHistory({
        projectId,
        orgKey: meta.orgKey,
        dataspace: meta.dataspace,
        graphEntityName: meta.graphEntityName,
        graphType: meta.graphType,
        mode: meta.input.mode,
        recordId: retainValues ? meta.input.recordId : undefined,
        lookupKeys,
        fields: meta.input.fields,
        filters: retainValues ? meta.input.filters : undefined,
        live: Boolean(meta.input.live),
        noCache: Boolean(meta.input.noCache),
        requestPath,
        status: outcome.status,
        recordCount: outcome.recordCount,
        latencyMs: outcome.latencyMs,
        byteLength: outcome.byteLength,
        error
      });
    } catch (persistErr) {
      this.logger?.warn(`Failed to persist Data Graph history for ${meta.graphEntityName}: ${String(persistErr)}`);
    }
  }

  async queryDataGraph(
    orgKey: string,
    input: DataGraphQueryInput,
    options: { projectId?: string; recordHistory?: boolean } = {}
  ): Promise<DataGraphQueryResult> {
    const version = await this.resolveApiVersion(orgKey);
    const dataspace = (input.dataspace || DEFAULT_DATASPACE).trim() || DEFAULT_DATASPACE;
    const dsPrefix = this.findCachedDataspaceInfo(orgKey, dataspace)?.prefix;
    const graphType: DataGraphType = input.graphType ?? 'standard';
    const built = buildDataGraphQueryPath(version, { ...input, dataspace, graphType });
    const entityName = input.graphEntityName.trim();
    const historyMeta = {
      orgKey,
      dataspace,
      graphEntityName: entityName,
      graphType,
      input,
      requestPath: built.path
    };

    let res;
    try {
      res = await this.orgRequest(orgKey, {
        method: 'GET',
        path: built.path
      });
    } catch (err) {
      this.recordGraphHistorySafely(options.projectId, options.recordHistory, historyMeta, {
        status: 'FAILED',
        recordCount: 0,
        latencyMs: 0,
        byteLength: 0,
        error: err instanceof Error ? err.message : String(err)
      });
      throw err;
    }

    const result = normalizeDataGraphResult({
      graphEntityName: entityName,
      graphType,
      dataspace,
      dataspacePrefix: dsPrefix,
      requestPath: built.path,
      rawResponse: res.data,
      latencyMs: res.latencyMs,
      byteLength: res.byteLength,
      transportMode: res.transportMode,
      warnings: built.warnings
    });

    this.recordGraphHistorySafely(
      options.projectId,
      options.recordHistory,
      { ...historyMeta, graphEntityName: result.graphEntityName, graphType: result.graphType, requestPath: result.requestPath },
      {
        status: 'FINISHED',
        recordCount: result.records.length,
        latencyMs: result.latencyMs,
        byteLength: result.byteLength
      }
    );

    return result;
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
    const res = await this.orgRequest(orgKey, {
      method: 'POST',
      path,
      body: {}
    });
    return { triggered: true, latencyMs: res.latencyMs };
  }
}
