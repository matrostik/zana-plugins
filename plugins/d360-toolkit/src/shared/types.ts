export const PLUGIN_ID = 'd360-toolkit';
export const PROJECT_TAB_ID = 'd360-toolkit';
export const DEFAULT_API_VERSION = 'v65.0';
export const DEFAULT_DATASPACE = 'default';
export const DATASPACE_CACHE_TTL_MS = 5 * 60 * 1000;
/** Number of most recent org-supported API versions offered in the org config dropdown. */
export const MAX_API_VERSION_OPTIONS = 5;
export const API_VERSIONS_CACHE_TTL_MS = 60 * 60 * 1000;

export const RT_PAYLOAD_LIMIT_BYTES = 200 * 1024;
export const UI_SQL_PAGE_SIZE = 200;
export const UI_SQL_MAX_PAGE_SIZE = 1000;
export const UI_SQL_PAGE_SIZE_OPTIONS = [25, 50, 100, 200, 500, 1000] as const;
export const UI_SQL_EXPORT_MAX_ROWS = 10_000;
export const SQL_ADAPTIVE_TIMEOUT_DEFAULT_SEC = 10;
export const SQL_ADAPTIVE_TIMEOUT_MAX_SEC = 15;
export const SQL_LONG_POLL_DEFAULT_MS = 5_000;
export const SQL_LONG_POLL_MAX_MS = 10_000;
export const SQL_AGENT_EXEC_DEADLINE_MS = 60_000;
export const SQL_CLI_EXEC_DEADLINE_MS = 120_000;
export const AGENT_SQL_DEFAULT_ROWS = 50;
export const AGENT_SQL_MAX_ROWS = 200;
export const AGENT_LIST_MAX_OBJECTS = 150;
export const AGENT_SCHEMA_GRAPH_MAX_OBJECTS = 100;
export const AGENT_CELL_MAX_CHARS = 500;
export const MAX_HISTORY_ENTRIES = 100;
export const DMO_PAGE_SIZE = 100;
export const MAX_UNMAPPED_DMO_PAGES = 15;
export const MAX_DATASPACE_PAGES = 20;
export const MAX_DATASPACE_MEMBER_PAGES = 20;
export const SCHEMA_GROUP_PAGE_SIZE = 100;

export type TransportMode = 'native-fetch' | 'sf-cli-rest';
export type OrgEnvironmentKind = 'prod' | 'sandbox' | 'scratch' | 'devhub' | 'unknown';
export type DataspacePhase = 'no-org' | 'loading' | 'needs-selection' | 'error' | 'ready';

export interface SfCliStatus {
  available: boolean;
  command: string;
  resolvedPath: string | null;
  error?: string;
}

export interface SfOrgSummary {
  alias: string | null;
  username: string;
  orgId?: string;
  instanceUrl?: string;
  connectedStatus?: string;
  isDefaultUsername?: boolean;
  isScratch?: boolean;
  isSandbox?: boolean;
  isDevHub?: boolean;
  environment: OrgEnvironmentKind;
  /** True if the user explicitly tagged this org as production or it appears to be a non-sandbox/non-scratch org. */
  isProd: boolean;
  apiVersion: string;
  /** True when the user pinned `apiVersion`; otherwise the org's latest supported version is used. */
  hasExplicitApiVersion?: boolean;
  defaultDataspace: string;
  hasExplicitDefaultDataspace?: boolean;
  transportMode?: TransportMode;
  /** Other Zana projects (excluding the requesting project) explicitly bound to this org. */
  usedByProjects?: ProjectRef[];
}

export interface ProjectRef {
  id: string;
  name: string;
}

/** Org identity snapshot used to detect re-authentication as a different user/org. */
export interface OrgIdentity {
  orgKey: string;
  username: string;
  orgId?: string;
}

/**
 * Outcome of `orgs.refreshCredentials`:
 * - `refreshed`: the cached token was dropped and a silent `sf` token refresh succeeded.
 * - `reauthenticated`: silent refresh failed; browser login (same alias/instance URL) succeeded.
 * - `identity-mismatch`: browser login completed as a different user/org; caller must confirm.
 */
export type RefreshCredentialsResult =
  | { outcome: 'refreshed'; orgKey: string }
  | { outcome: 'reauthenticated'; orgKey: string }
  /**
   * The browser login authenticated a different user/org than before (or the previous identity is
   * unknown: `expected === null`). The org alias still points at the previous login until the user
   * confirms with `orgs.confirmCredentialIdentity`.
   */
  | {
      outcome: 'identity-mismatch';
      orgKey: string;
      expected: OrgIdentity | null;
      actual: OrgIdentity;
      /** One-time token for this exact login; a later refresh of the same org supersedes it. */
      confirmationId: string;
      /**
       * Other projects that switch identity: those bound to exactly `orgKey`, plus — when
       * `credentialsReplaced` — every project bound to a key of the username the login overwrote.
       */
      sharedWith: ProjectRef[];
      /**
       * The sf CLI already stored this login over an existing username's credentials (same username,
       * different org). Those org keys are blocked until the user keeps the login or signs in again.
       */
      credentialsReplaced: boolean;
    };

/** Result of "Dismiss"; `heldOrgKeys` stay blocked because the CLI still holds the unconfirmed login. */
export interface DismissCredentialIdentityResult {
  dismissed: boolean;
  heldOrgKeys: string[];
}

/** Result of confirming a pending login; `orgKey` is the key the project should use from now on. */
export interface ConfirmCredentialIdentityResult {
  orgKey: string;
  previousOrgKey: string;
  /** Projects (including the caller) rebound from an old username key to the new username. */
  reboundProjectIds: string[];
}

export interface OrgPrefs {
  orgKey: string;
  apiVersion: string;
  /** True when the user explicitly chose `apiVersion` (vs. auto-following the org's latest). */
  hasExplicitApiVersion?: boolean;
  defaultDataspace: string;
  hasExplicitDefaultDataspace?: boolean;
  isProdOverride: boolean | null;
}

export interface ProjectOrgBinding {
  projectId: string;
  orgKey: string | null;
  dataspace: string | null;
  dataspaceSelected?: boolean;
  dataspaceByOrg?: Record<string, string>;
  detectedSfDefaultOrg?: string | null;
}

export interface DataSpaceInfo {
  id?: string;
  name: string;
  label: string;
  prefix?: string;
  status?: string;
  description?: string;
}

export interface ResolvedDataspaceContext {
  orgKey: string;
  dataspace: string;
  dataspacePrefix?: string;
  dataspaceInfo: DataSpaceInfo | null;
  projectPath: string | null;
}

export type D360ObjectKind = 'dmo' | 'dlo' | 'ci' | 'other';

export interface D360FieldInfo {
  name: string;
  displayName?: string;
  type: string;
  isPrimaryKey?: boolean;
  isForeignKey?: boolean;
  keyQualifier?: string;
  nullable?: boolean;
}

export type D360RelationshipCardinality =
  | 'ONETOONE'
  | 'NTOONE'
  | 'MANYTOONE'
  | 'ONETOMANY'
  | 'MANYTOMANY'
  | string;

export interface D360RelationshipInfo {
  name?: string;
  fromObject: string;
  fromField: string;
  toObject: string;
  toField: string;
  cardinality?: D360RelationshipCardinality;
  status?: string;
}

export interface D360ObjectSummary {
  name: string;
  displayName: string;
  kind: D360ObjectKind;
  category?: string;
  mapped: boolean;
  fields: D360FieldInfo[];
  relationships?: D360RelationshipInfo[];
  totalRecords?: number;
  dataSpaces?: string[];
}

export interface SchemaCatalog {
  orgKey: string;
  dataspace: string;
  dataspacePrefix?: string;
  cachedAt: number;
  includesUnmappedDmos: boolean;
  objects: D360ObjectSummary[];
}

export interface SchemaMapNodePosition {
  x: number;
  y: number;
  pinned?: boolean;
}

export interface SchemaMapLayoutState {
  projectId: string;
  orgKey: string;
  dataspace: string;
  positions: Record<string, SchemaMapNodePosition>;
  updatedAt: number;
}

export interface SchemaMapSyncSummary {
  totalDmos: number;
  syncedDmos: number;
  failedDmos: number;
  totalRelationships: number;
  objects: D360ObjectSummary[];
}

export interface SchemaGraphSummaryNode {
  name: string;
  displayName: string;
  kind: D360ObjectKind;
  category?: string;
  mapped: boolean;
  primaryKeys: string[];
  foreignKeys: string[];
  keyQualifiers: string[];
  fieldCount: number;
}

export interface SchemaGraphSummaryResult {
  org: string;
  dataspace: string;
  dataspacePrefix?: string;
  cachedAt: number;
  totalObjects: number;
  returnedObjects: number;
  truncated: boolean;
  nodes: SchemaGraphSummaryNode[];
  edges: D360RelationshipInfo[];
}

export interface SchemaMapSqlHandoffEdge {
  fromObject: string;
  fromField: string;
  toObject: string;
  toField: string;
  cardinality?: string;
  relationshipName?: string;
}

export interface SchemaMapSqlHandoff {
  seq: number;
  mode: 'sql' | 'join';
  title?: string;
  sql?: string;
  baseObjectName?: string;
  targetObjectName?: string;
  edge?: SchemaMapSqlHandoffEdge;
}

export interface SchemaMapGraphHandoff {
  seq: number;
  graphEntityName: string;
  objectName?: string;
}

export type CatalogSectionKind = 'dlo' | 'ci' | 'metadata' | 'dmo-page';

export interface CatalogSectionResult {
  section: CatalogSectionKind;
  orgKey: string;
  dataspace: string;
  dataspacePrefix?: string;
  objects: D360ObjectSummary[];
  /** Unattributed DLO candidates held back until `/ssot/metadata` object names are available for reconciliation. */
  unattributedObjects?: D360ObjectSummary[];
  hasMore?: boolean;
  nextOffset?: number;
}

export interface CatalogLoadProgress {
  loading: boolean;
  pendingLabels: string[];
  loadedCount: number;
  failedLabels?: string[];
  partial?: boolean;
}

export interface SqlColumnInfo {
  name: string;
  type: string;
  nullable?: boolean;
}

export type SqlQueryStatusState = 'PENDING' | 'RUNNING' | 'FINISHED' | 'FAILED' | 'CANCELLED';

export interface SqlExecutionResult {
  queryId: string;
  status: SqlQueryStatusState;
  columns: SqlColumnInfo[];
  rows: unknown[][];
  returnedRowCount: number;
  totalRowCount: number | null;
  offset: number;
  hasMore: boolean;
  latencyMs: number;
  dataspace: string;
  dataspacePrefix?: string;
  transportMode: TransportMode;
  warnings: string[];
  error?: string;
  /** Execution progress ratio in [0, 1] reported by Data 360 SQL status. */
  progress?: number;
  /** Number of result chunks generated for the query. */
  chunkCount?: number;
  /** ISO timestamp when cached query results expire in Data 360. */
  expirationTime?: string;
}

export interface SqlTabExecutionState {
  result: SqlExecutionResult | null;
  pageOffset: number;
  running: boolean;
  /** True while `sql.submit` is still in flight and `result.queryId` belongs to a prior run. */
  submitting?: boolean;
  /** True while a `sql.rows` page navigation or page-size change request is in flight. */
  paging?: boolean;
  /** Org key that submitted this query, used to ensure resumed polls never target a different org. */
  orgKey?: string;
  /** Data Space that submitted this query. */
  dataspace?: string;
  /** Page size (rowLimit) used to fetch the currently displayed result page. */
  pageSize?: number;
}

/**
 * In-memory Query Studio tab results grouped by `${orgKey}::${dataspace}` context key.
 * Scoped to the single active project in server memory and cleared on project switch or app close.
 */
export type SqlSessionResultsByContext = Record<string, Record<string, SqlTabExecutionState>>;

export interface SqlTabRecord {
  id: string;
  projectId: string;
  dataspace: string;
  title: string;
  sql: string;
  position?: number;
  updatedAt: number;
}

export interface SavedQueryRecord {
  id: string;
  projectId: string;
  title: string;
  sql: string;
  dataspace: string;
  createdAt: number;
  updatedAt: number;
}

export interface QueryHistoryRecord {
  id: string;
  projectId: string;
  orgKey: string;
  dataspace: string;
  sql: string;
  status: SqlQueryStatusState;
  rowCount: number;
  latencyMs: number;
  executedAt: number;
  error?: string;
}

export type DataGraphType = 'real-time' | 'standard';

export interface DataGraphNode {
  objectName: string;
  developerName?: string;
  keyFields: string[];
  fields: string[];
  children: DataGraphNode[];
}

export interface DataGraphSummary {
  apiName: string;
  entityName: string;
  label: string;
  type: DataGraphType;
  primaryObjectName: string;
  dataspace: string;
  status: string;
  lastRefreshedAt?: string;
  lookupCandidates: string[];
  rootNode: DataGraphNode | null;
}

export interface DataGraphLookupKey {
  fieldPath: string;
  value: string;
}

export interface DataGraphQueryInput {
  graphEntityName: string;
  /** Informational graph classification used for telemetry/payload-limit warnings and history; not sent in the query URL. */
  graphType?: DataGraphType;
  dataspace?: string;
  mode: 'id' | 'lookup';
  recordId?: string;
  lookupKeys?: DataGraphLookupKey[];
  fields?: string;
  filters?: string;
  live?: boolean;
  noCache?: boolean;
}

export interface DataGraphQueryResult {
  graphEntityName: string;
  graphType: DataGraphType;
  dataspace: string;
  dataspacePrefix?: string;
  requestPath: string;
  records: unknown[];
  rawResponse: unknown;
  latencyMs: number;
  byteLength: number;
  rtLimitBytes: number;
  transportMode: TransportMode;
  warnings: string[];
}

export interface DataGraphPresetRecord {
  id: string;
  projectId: string;
  name: string;
  graphEntityName: string;
  dataspace: string;
  mode: 'id' | 'lookup';
  recordId?: string;
  lookupKeys: DataGraphLookupKey[];
  fields?: string;
  filters?: string;
  live?: boolean;
  noCache?: boolean;
  createdAt: number;
}

export type DataGraphHistoryStatus = 'FINISHED' | 'FAILED';

export interface DataGraphHistoryRecord {
  id: string;
  projectId: string;
  orgKey: string;
  dataspace: string;
  graphEntityName: string;
  graphType: DataGraphType;
  mode: 'id' | 'lookup';
  recordId?: string;
  lookupKeys: DataGraphLookupKey[];
  fields?: string;
  filters?: string;
  live?: boolean;
  noCache?: boolean;
  requestPath: string;
  status: DataGraphHistoryStatus;
  recordCount: number;
  latencyMs: number;
  byteLength: number;
  executedAt: number;
  error?: string;
}

export interface ProjectWorkbenchState {
  projectId: string;
  projectName: string;
  projectPath: string | null;
  binding: ProjectOrgBinding;
  tabs: SqlTabRecord[];
  savedQueries: SavedQueryRecord[];
  history: QueryHistoryRecord[];
  graphPresets: DataGraphPresetRecord[];
  graphHistory?: DataGraphHistoryRecord[];
  cliStatus?: SfCliStatus;
  /** Ephemeral server-memory Query Studio tab results for the active project session. */
  sqlSessionResults?: SqlSessionResultsByContext;
}
