import { randomUUID } from 'node:crypto';
import type { PluginDatabase, ZccPluginApi } from '@zana-ai/zcc-plugin-sdk/server';
import { buildStarterSql, dedupeRelationships } from '../shared/d360-utils.ts';
import {
  DEFAULT_API_VERSION,
  DEFAULT_DATASPACE,
  MAX_HISTORY_ENTRIES,
  type D360RelationshipInfo,
  type DataGraphHistoryRecord,
  type DataGraphHistoryStatus,
  type DataGraphLookupKey,
  type DataGraphPresetRecord,
  type DataGraphType,
  type OrgIdentity,
  type OrgPrefs,
  type ProjectOrgBinding,
  type QueryHistoryRecord,
  type SavedQueryRecord,
  type SchemaCatalog,
  type SchemaMapLayoutState,
  type SchemaMapNodePosition,
  type SqlExecutionResult,
  type SqlQueryStatusState,
  type SqlTabRecord
} from '../shared/types.ts';

/** See the `credential_holds` table: a username whose live sf CLI credentials changed org unconfirmed. */
export interface CredentialHold {
  /** Lower-cased Salesforce username. */
  username: string;
  /** Every alias / username key known to resolve to `username` when the hold was placed. */
  orgKeys: string[];
  /** Identity before the login (kept from the first hold so retries compare against it). */
  expected: OrgIdentity | null;
  actual: OrgIdentity;
  createdAt: number;
}

const MIGRATIONS: readonly string[] = [
  `CREATE TABLE IF NOT EXISTS org_prefs (
    org_key TEXT PRIMARY KEY,
    api_version TEXT NOT NULL,
    default_dataspace TEXT NOT NULL,
    is_prod_override INTEGER
  )`,
  `CREATE TABLE IF NOT EXISTS project_bindings (
    project_id TEXT PRIMARY KEY,
    org_key TEXT,
    dataspace TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS schema_cache (
    org_key TEXT NOT NULL,
    dataspace TEXT NOT NULL,
    includes_unmapped_dmos INTEGER NOT NULL DEFAULT 0,
    payload_json TEXT NOT NULL,
    cached_at INTEGER NOT NULL,
    PRIMARY KEY (org_key, dataspace)
  )`,
  `CREATE TABLE IF NOT EXISTS sql_tabs (
    id TEXT PRIMARY KEY,
    project_id TEXT NOT NULL,
    title TEXT NOT NULL,
    sql TEXT NOT NULL,
    updated_at INTEGER NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_sql_tabs_project ON sql_tabs(project_id, updated_at)`,
  `CREATE TABLE IF NOT EXISTS saved_queries (
    id TEXT PRIMARY KEY,
    project_id TEXT NOT NULL,
    title TEXT NOT NULL,
    sql TEXT NOT NULL,
    dataspace TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_saved_queries_project ON saved_queries(project_id, updated_at DESC)`,
  `CREATE TABLE IF NOT EXISTS query_history (
    id TEXT PRIMARY KEY,
    project_id TEXT NOT NULL,
    org_key TEXT NOT NULL,
    dataspace TEXT NOT NULL,
    sql TEXT NOT NULL,
    status TEXT NOT NULL,
    row_count INTEGER NOT NULL,
    latency_ms INTEGER NOT NULL,
    executed_at INTEGER NOT NULL,
    error TEXT
  )`,
  `CREATE INDEX IF NOT EXISTS idx_query_history_project ON query_history(project_id, executed_at DESC)`,
  `CREATE TABLE IF NOT EXISTS graph_presets (
    id TEXT PRIMARY KEY,
    project_id TEXT NOT NULL,
    name TEXT NOT NULL,
    graph_entity_name TEXT NOT NULL,
    dataspace TEXT NOT NULL,
    mode TEXT NOT NULL,
    record_id TEXT,
    lookup_keys_json TEXT NOT NULL,
    fields TEXT,
    filters TEXT,
    live INTEGER NOT NULL DEFAULT 0,
    no_cache INTEGER NOT NULL DEFAULT 1,
    created_at INTEGER NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_graph_presets_project ON graph_presets(project_id, created_at DESC)`,
  `ALTER TABLE query_history ADD COLUMN query_id TEXT`,
  `CREATE INDEX IF NOT EXISTS idx_query_history_pending
     ON query_history(org_key, dataspace, query_id) WHERE status IN ('PENDING', 'RUNNING')`,
  // Data-Space-first migrations: explicit org default flag, per-(project, org) remembered spaces,
  // per-(project, dataspace) SQL tabs, and cached dataspace prefix.
  `ALTER TABLE org_prefs ADD COLUMN default_dataspace_set INTEGER NOT NULL DEFAULT 0`,
  `UPDATE org_prefs SET default_dataspace_set = 1 WHERE default_dataspace <> 'default'`,
  `CREATE TABLE IF NOT EXISTS project_org_dataspaces (
    project_id TEXT NOT NULL,
    org_key TEXT NOT NULL,
    dataspace TEXT NOT NULL,
    updated_at INTEGER NOT NULL,
    PRIMARY KEY (project_id, org_key)
  )`,
  `INSERT OR IGNORE INTO project_org_dataspaces (project_id, org_key, dataspace, updated_at)
     SELECT project_id, org_key, dataspace, 0
     FROM project_bindings
     WHERE org_key IS NOT NULL AND TRIM(org_key) <> '' AND TRIM(dataspace) <> ''`,
  `ALTER TABLE sql_tabs ADD COLUMN dataspace TEXT NOT NULL DEFAULT 'default'`,
  `UPDATE sql_tabs
     SET dataspace = COALESCE(
       (SELECT pb.dataspace FROM project_bindings pb
        WHERE pb.project_id = sql_tabs.project_id AND TRIM(pb.dataspace) <> ''),
       'default'
     )`,
  `CREATE INDEX IF NOT EXISTS idx_sql_tabs_project_ds ON sql_tabs(project_id, dataspace, updated_at)`,
  `ALTER TABLE schema_cache ADD COLUMN dataspace_prefix TEXT`,
  `CREATE TABLE IF NOT EXISTS graph_history (
    id TEXT PRIMARY KEY,
    project_id TEXT NOT NULL,
    org_key TEXT NOT NULL,
    dataspace TEXT NOT NULL,
    graph_entity_name TEXT NOT NULL,
    graph_type TEXT NOT NULL,
    mode TEXT NOT NULL,
    record_id TEXT,
    lookup_keys_json TEXT NOT NULL,
    fields TEXT,
    filters TEXT,
    live INTEGER NOT NULL DEFAULT 0,
    no_cache INTEGER NOT NULL DEFAULT 1,
    request_path TEXT NOT NULL,
    status TEXT NOT NULL,
    record_count INTEGER NOT NULL,
    latency_ms INTEGER NOT NULL,
    byte_length INTEGER NOT NULL,
    executed_at INTEGER NOT NULL,
    error TEXT
  )`,
  `CREATE INDEX IF NOT EXISTS idx_graph_history_project ON graph_history(project_id, executed_at DESC)`,
  // API version auto-discovery: orgs without an explicit pin follow the org's latest supported version.
  // Rows that differ from the legacy default (v65.0) were deliberately chosen, so keep them pinned.
  `ALTER TABLE org_prefs ADD COLUMN api_version_set INTEGER NOT NULL DEFAULT 0`,
  `UPDATE org_prefs SET api_version_set = 1 WHERE api_version <> 'v65.0'`,
  // Explicit query tab ordering so users can reorder tabs and editing a tab never shifts its position.
  `ALTER TABLE sql_tabs ADD COLUMN position INTEGER NOT NULL DEFAULT 0`,
  `UPDATE sql_tabs
     SET position = ranked.pos
     FROM (
       SELECT
         rowid AS rid,
         ROW_NUMBER() OVER (
           PARTITION BY project_id, COALESCE(NULLIF(TRIM(dataspace), ''), '${DEFAULT_DATASPACE}')
           ORDER BY updated_at ASC, rowid ASC
         ) - 1 AS pos
       FROM sql_tabs
     ) AS ranked
     WHERE sql_tabs.rowid = ranked.rid`,
  `CREATE INDEX IF NOT EXISTS idx_sql_tabs_project_ds_pos ON sql_tabs(project_id, dataspace, position ASC, updated_at ASC)`,
  // Schema Map persisted manual node positions per (project, org, dataspace).
  `CREATE TABLE IF NOT EXISTS schema_map_layouts (
    project_id TEXT NOT NULL,
    org_key TEXT NOT NULL,
    dataspace TEXT NOT NULL,
    positions_json TEXT NOT NULL,
    updated_at INTEGER NOT NULL,
    PRIMARY KEY (project_id, org_key, dataspace)
  )`,
  // Explicit org binding: records projects already evaluated for the one-time promotion of an
  // implicit `.sf/config.json` target-org into an explicit binding (never re-run once recorded).
  `CREATE TABLE IF NOT EXISTS project_binding_migrations (
    project_id TEXT PRIMARY KEY,
    migrated_at INTEGER NOT NULL
  )`,
  // A browser login that replaced the live sf CLI credentials of a username with a different org
  // (same username, new org id) before the user confirmed it. Every org key on the hold is refused
  // until "Keep new login", a login back to the previous org, or Remove. Persisted so a restart
  // can't bypass it.
  `CREATE TABLE IF NOT EXISTS credential_holds (
    username TEXT PRIMARY KEY,
    org_keys_json TEXT NOT NULL,
    expected_json TEXT,
    actual_json TEXT NOT NULL,
    created_at INTEGER NOT NULL
  )`
];

const ORG_PREFS_COLUMNS =
  'org_key, api_version, api_version_set, default_dataspace, default_dataspace_set, is_prod_override';

interface OrgPrefsRow {
  org_key: string;
  api_version: string;
  api_version_set: number;
  default_dataspace: string;
  default_dataspace_set: number;
  is_prod_override: number | null;
}

function orgPrefsFromRow(row: OrgPrefsRow): OrgPrefs {
  return {
    orgKey: row.org_key,
    apiVersion: row.api_version,
    hasExplicitApiVersion: row.api_version_set === 1,
    defaultDataspace: row.default_dataspace,
    hasExplicitDefaultDataspace: row.default_dataspace_set === 1,
    isProdOverride: row.is_prod_override === null ? null : row.is_prod_override === 1
  };
}

/**
 * Deep persistence module over plugin-private SQLite.
 * Scopes workbench artifacts (tabs, saved queries, history, presets, org bindings) by projectId
 * and dataspace, while caching org metadata per (orgKey, dataspace). Never stores credentials or tokens.
 */
export interface GraphHistoryInput {
  projectId: string;
  orgKey: string;
  dataspace: string;
  graphEntityName: string;
  graphType: DataGraphType;
  mode: 'id' | 'lookup';
  recordId?: string;
  lookupKeys?: DataGraphLookupKey[];
  fields?: string;
  filters?: string;
  live?: boolean;
  noCache?: boolean;
  requestPath: string;
  status: DataGraphHistoryStatus;
  recordCount: number;
  latencyMs: number;
  byteLength: number;
  error?: string;
}

interface GraphHistoryRow {
  id: string;
  project_id: string;
  org_key: string;
  dataspace: string;
  graph_entity_name: string;
  graph_type: DataGraphType;
  mode: 'id' | 'lookup';
  record_id: string | null;
  lookup_keys_json: string;
  fields: string | null;
  filters: string | null;
  live: number;
  no_cache: number;
  request_path: string;
  status: DataGraphHistoryStatus;
  record_count: number;
  latency_ms: number;
  byte_length: number;
  executed_at: number;
  error: string | null;
}

function clampHistoryLimit(limit: number, fallback = 50): number {
  const safe = Number.isFinite(limit) ? limit : fallback;
  return Math.min(MAX_HISTORY_ENTRIES, Math.max(1, Math.floor(safe)));
}

function parseLookupKeysJson(raw: string): DataGraphLookupKey[] {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function sanitizeSchemaMapPositions(raw: unknown): Record<string, SchemaMapNodePosition> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out: Record<string, SchemaMapNodePosition> = {};
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    const cleanKey = key.trim();
    if (!cleanKey || !value || typeof value !== 'object' || Array.isArray(value)) continue;
    const rec = value as Record<string, unknown>;
    if (typeof rec.x !== 'number' || !Number.isFinite(rec.x) || typeof rec.y !== 'number' || !Number.isFinite(rec.y)) {
      continue;
    }
    out[cleanKey] = {
      x: Math.round(rec.x),
      y: Math.round(rec.y),
      ...(rec.pinned === true ? { pinned: true } : {})
    };
  }
  return out;
}

function mapGraphHistoryRow(r: GraphHistoryRow): DataGraphHistoryRecord {
  return {
    id: r.id,
    projectId: r.project_id,
    orgKey: r.org_key,
    dataspace: r.dataspace,
    graphEntityName: r.graph_entity_name,
    graphType: r.graph_type === 'real-time' ? 'real-time' : 'standard',
    mode: r.mode === 'id' ? 'id' : 'lookup',
    recordId: r.record_id ?? undefined,
    lookupKeys: parseLookupKeysJson(r.lookup_keys_json),
    fields: r.fields ?? undefined,
    filters: r.filters ?? undefined,
    live: r.live === 1,
    noCache: r.no_cache === 1,
    requestPath: r.request_path,
    status: r.status === 'FAILED' ? 'FAILED' : 'FINISHED',
    recordCount: r.record_count,
    latencyMs: r.latency_ms,
    byteLength: r.byte_length,
    executedAt: r.executed_at,
    error: r.error ?? undefined
  };
}

function toGraphHistoryRecord(
  id: string,
  executedAt: number,
  dataspace: string,
  lookupKeys: DataGraphLookupKey[],
  entry: GraphHistoryInput
): DataGraphHistoryRecord {
  return {
    id,
    projectId: entry.projectId,
    orgKey: entry.orgKey,
    dataspace,
    graphEntityName: entry.graphEntityName,
    graphType: entry.graphType,
    mode: entry.mode,
    recordId: entry.recordId,
    lookupKeys,
    fields: entry.fields,
    filters: entry.filters,
    live: Boolean(entry.live),
    noCache: Boolean(entry.noCache),
    requestPath: entry.requestPath,
    status: entry.status,
    recordCount: entry.recordCount,
    latencyMs: entry.latencyMs,
    byteLength: entry.byteLength,
    executedAt,
    error: entry.error
  };
}

export type StoreLogger = Pick<ZccPluginApi['log'], 'warn'>;

export class WorkbenchStore {
  private readonly db: PluginDatabase;
  private readonly now: () => number;
  private readonly logger?: StoreLogger;

  constructor(db: PluginDatabase, now: () => number = () => Date.now(), logger?: StoreLogger) {
    this.db = db;
    this.now = now;
    this.logger = logger;
    this.db.migrate(MIGRATIONS);
  }

  getOrgPrefs(orgKey: string, fallbackApiVersion = DEFAULT_API_VERSION): OrgPrefs {
    const row = this.db
      .prepare(`SELECT ${ORG_PREFS_COLUMNS} FROM org_prefs WHERE org_key = ?`)
      .get(orgKey) as OrgPrefsRow | undefined;

    if (!row) {
      return {
        orgKey,
        apiVersion: fallbackApiVersion,
        hasExplicitApiVersion: false,
        defaultDataspace: DEFAULT_DATASPACE,
        hasExplicitDefaultDataspace: false,
        isProdOverride: null
      };
    }
    return orgPrefsFromRow(row);
  }

  listAllOrgPrefs(): Map<string, OrgPrefs> {
    const rows = this.db.prepare(`SELECT ${ORG_PREFS_COLUMNS} FROM org_prefs`).all() as OrgPrefsRow[];
    const map = new Map<string, OrgPrefs>();
    for (const row of rows) {
      map.set(row.org_key, orgPrefsFromRow(row));
    }
    return map;
  }

  saveOrgPrefs(prefs: OrgPrefs): OrgPrefs {
    const prodFlag = prefs.isProdOverride === null ? null : prefs.isProdOverride ? 1 : 0;
    const explicitApiFlag = prefs.hasExplicitApiVersion ? 1 : 0;
    const explicitDsFlag = prefs.hasExplicitDefaultDataspace ? 1 : 0;
    this.db
      .prepare(
        `INSERT INTO org_prefs (${ORG_PREFS_COLUMNS})
         VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(org_key) DO UPDATE SET
           api_version = excluded.api_version,
           api_version_set = excluded.api_version_set,
           default_dataspace = excluded.default_dataspace,
           default_dataspace_set = excluded.default_dataspace_set,
           is_prod_override = excluded.is_prod_override`
      )
      .run(prefs.orgKey, prefs.apiVersion, explicitApiFlag, prefs.defaultDataspace, explicitDsFlag, prodFlag);
    return prefs;
  }

  listProjectOrgDataspaces(projectId: string): Record<string, string> {
    const rows = this.db
      .prepare('SELECT org_key, dataspace FROM project_org_dataspaces WHERE project_id = ?')
      .all(projectId) as Array<{ org_key: string; dataspace: string }>;
    const out: Record<string, string> = {};
    for (const row of rows) {
      if (row.org_key && row.dataspace.trim()) {
        out[row.org_key] = row.dataspace.trim();
      }
    }
    return out;
  }

  getProjectOrgDataspace(projectId: string, candidateOrgKeys: readonly string[]): string | null {
    const keys = Array.from(new Set(candidateOrgKeys.map((k) => k.trim()).filter(Boolean)));
    if (keys.length === 0) return null;
    const placeholders = keys.map(() => '?').join(', ');
    const row = this.db
      .prepare(
        `SELECT dataspace FROM project_org_dataspaces
         WHERE project_id = ? AND org_key IN (${placeholders})
         ORDER BY updated_at DESC LIMIT 1`
      )
      .get(projectId, ...keys) as { dataspace: string } | undefined;
    return row?.dataspace?.trim() || null;
  }

  saveProjectOrgDataspace(projectId: string, orgKey: string, dataspace: string): void {
    const cleanOrg = orgKey.trim();
    const cleanDs = dataspace.trim();
    if (!cleanOrg || !cleanDs) return;
    this.db
      .prepare(
        `INSERT INTO project_org_dataspaces (project_id, org_key, dataspace, updated_at)
         VALUES (?, ?, ?, ?)
         ON CONFLICT(project_id, org_key) DO UPDATE SET
           dataspace = excluded.dataspace,
           updated_at = excluded.updated_at`
      )
      .run(projectId, cleanOrg, cleanDs, this.now());
  }

  getProjectBinding(projectId: string): ProjectOrgBinding {
    const dataspaceByOrg = this.listProjectOrgDataspaces(projectId);
    const row = this.db
      .prepare('SELECT project_id, org_key, dataspace FROM project_bindings WHERE project_id = ?')
      .get(projectId) as { project_id: string; org_key: string | null; dataspace: string } | undefined;

    if (!row) {
      return {
        projectId,
        orgKey: null,
        dataspace: null,
        dataspaceSelected: false,
        dataspaceByOrg
      };
    }
    const cleanOrg = row.org_key?.trim() || null;
    const cleanDs = row.dataspace?.trim() || null;
    return {
      projectId: row.project_id,
      orgKey: cleanOrg,
      dataspace: cleanDs,
      dataspaceSelected: Boolean(cleanOrg && cleanDs),
      dataspaceByOrg
    };
  }

  saveProjectBinding(binding: {
    projectId: string;
    orgKey: string | null;
    dataspace: string | null;
  }): ProjectOrgBinding {
    const cleanOrg = binding.orgKey?.trim() || null;
    const cleanDs = cleanOrg ? binding.dataspace?.trim() || null : null;
    this.db
      .prepare(
        `INSERT INTO project_bindings (project_id, org_key, dataspace)
         VALUES (?, ?, ?)
         ON CONFLICT(project_id) DO UPDATE SET
           org_key = excluded.org_key,
           dataspace = excluded.dataspace`
      )
      .run(binding.projectId, cleanOrg, cleanDs ?? '');

    if (cleanOrg && cleanDs) {
      this.saveProjectOrgDataspace(binding.projectId, cleanOrg, cleanDs);
    }

    return {
      projectId: binding.projectId,
      orgKey: cleanOrg,
      dataspace: cleanDs,
      dataspaceSelected: Boolean(cleanOrg && cleanDs),
      dataspaceByOrg: this.listProjectOrgDataspaces(binding.projectId)
    };
  }

  /** All explicit project → org bindings (used to report org sharing across projects). */
  listAllProjectBindings(): Array<{ projectId: string; orgKey: string }> {
    const rows = this.db
      .prepare(`SELECT project_id, org_key FROM project_bindings WHERE org_key IS NOT NULL AND TRIM(org_key) <> ''`)
      .all() as Array<{ project_id: string; org_key: string }>;
    return rows.map((r) => ({ projectId: r.project_id, orgKey: r.org_key.trim() }));
  }

  /**
   * True when SQL or Data Graph history was recorded for the project — the only artifacts that prove an
   * org was actually used (SQL tabs are auto-created when the workbench opens). With `orgKeys`, only
   * history recorded against one of those keys counts.
   */
  hasOrgUsageHistory(projectId: string, orgKeys?: readonly string[]): boolean {
    const keys = orgKeys ? Array.from(new Set(orgKeys.filter(Boolean))) : null;
    if (keys && keys.length === 0) return false;
    const orgFilter = keys ? ` AND org_key IN (${keys.map(() => '?').join(', ')})` : '';
    const params = keys ? [projectId, ...keys] : [projectId];
    const row = this.db
      .prepare(
        `SELECT
           EXISTS(SELECT 1 FROM query_history WHERE project_id = ?${orgFilter})
           OR EXISTS(SELECT 1 FROM graph_history WHERE project_id = ?${orgFilter}) AS has_any`
      )
      .get(...params, ...params) as { has_any: number } | undefined;
    return Boolean(row?.has_any);
  }

  isBindingMigrated(projectId: string): boolean {
    return Boolean(
      this.db.prepare('SELECT 1 AS present FROM project_binding_migrations WHERE project_id = ?').get(projectId)
    );
  }

  markBindingMigrated(projectId: string): void {
    this.db
      .prepare('INSERT OR IGNORE INTO project_binding_migrations (project_id, migrated_at) VALUES (?, ?)')
      .run(projectId, this.now());
  }

  listCredentialHolds(): CredentialHold[] {
    const rows = this.db
      .prepare('SELECT username, org_keys_json, expected_json, actual_json, created_at FROM credential_holds')
      .all() as Array<{
      username: string;
      org_keys_json: string;
      expected_json: string | null;
      actual_json: string;
      created_at: number;
    }>;
    const holds: CredentialHold[] = [];
    for (const r of rows) {
      try {
        const orgKeys = JSON.parse(r.org_keys_json) as unknown;
        holds.push({
          username: r.username,
          orgKeys: Array.isArray(orgKeys) ? orgKeys.filter((k): k is string => typeof k === 'string') : [],
          expected: r.expected_json ? (JSON.parse(r.expected_json) as OrgIdentity) : null,
          actual: JSON.parse(r.actual_json) as OrgIdentity,
          createdAt: r.created_at
        });
      } catch {
        // A corrupt row must still block the username; fall back to the bare username key.
        holds.push({
          username: r.username,
          orgKeys: [r.username],
          expected: null,
          actual: { orgKey: r.username, username: r.username },
          createdAt: r.created_at
        });
      }
    }
    return holds;
  }

  saveCredentialHold(hold: Omit<CredentialHold, 'createdAt'>): void {
    this.db
      .prepare(
        `INSERT INTO credential_holds (username, org_keys_json, expected_json, actual_json, created_at)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(username) DO UPDATE SET
           org_keys_json = excluded.org_keys_json,
           actual_json = excluded.actual_json`
      )
      .run(
        hold.username.toLowerCase(),
        JSON.stringify(Array.from(new Set(hold.orgKeys))),
        hold.expected ? JSON.stringify(hold.expected) : null,
        JSON.stringify(hold.actual),
        this.now()
      );
  }

  clearCredentialHold(username: string): void {
    this.db.prepare('DELETE FROM credential_holds WHERE username = ?').run(username.toLowerCase());
  }

  /** Drops cached schema catalogs for an org (e.g. after its alias was re-pointed to another org). */
  clearOrgMetadataCache(orgKeys: readonly string[]): void {
    const keys = Array.from(new Set(orgKeys.map((k) => k.trim()).filter(Boolean)));
    if (keys.length === 0) return;
    const placeholders = keys.map(() => '?').join(', ');
    this.db.prepare(`DELETE FROM schema_cache WHERE org_key IN (${placeholders})`).run(...keys);
  }

  clearOrgConnectionData(orgKeys: readonly string[]): void {
    const keys = Array.from(new Set(orgKeys.map((k) => k.trim()).filter(Boolean)));
    if (keys.length === 0) return;
    const placeholders = keys.map(() => '?').join(', ');
    this.db
      .prepare(`UPDATE project_bindings SET org_key = NULL, dataspace = '' WHERE org_key IN (${placeholders})`)
      .run(...keys);
    this.db.prepare(`DELETE FROM project_org_dataspaces WHERE org_key IN (${placeholders})`).run(...keys);
    this.db.prepare(`DELETE FROM org_prefs WHERE org_key IN (${placeholders})`).run(...keys);
    this.db.prepare(`DELETE FROM schema_cache WHERE org_key IN (${placeholders})`).run(...keys);
    this.db.prepare(`DELETE FROM schema_map_layouts WHERE org_key IN (${placeholders})`).run(...keys);
  }

  getCachedCatalog(orgKey: string, dataspace: string): SchemaCatalog | null {
    const row = this.db
      .prepare(
        `SELECT payload_json, includes_unmapped_dmos, cached_at, dataspace_prefix
         FROM schema_cache WHERE org_key = ? AND dataspace = ?`
      )
      .get(orgKey, dataspace) as
      | { payload_json: string; includes_unmapped_dmos: number; cached_at: number; dataspace_prefix: string | null }
      | undefined;

    if (!row) return null;
    try {
      const objects = JSON.parse(row.payload_json);
      if (!Array.isArray(objects)) return null;
      return {
        orgKey,
        dataspace,
        ...(row.dataspace_prefix ? { dataspacePrefix: row.dataspace_prefix } : {}),
        cachedAt: row.cached_at,
        includesUnmappedDmos: row.includes_unmapped_dmos === 1,
        objects
      };
    } catch {
      return null;
    }
  }

  saveCachedCatalog(catalog: SchemaCatalog): void {
    this.db
      .prepare(
        `INSERT INTO schema_cache (org_key, dataspace, includes_unmapped_dmos, payload_json, cached_at, dataspace_prefix)
         VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(org_key, dataspace) DO UPDATE SET
           includes_unmapped_dmos = excluded.includes_unmapped_dmos,
           payload_json = excluded.payload_json,
           cached_at = excluded.cached_at,
           dataspace_prefix = excluded.dataspace_prefix`
      )
      .run(
        catalog.orgKey,
        catalog.dataspace,
        catalog.includesUnmappedDmos ? 1 : 0,
        JSON.stringify(catalog.objects),
        catalog.cachedAt,
        catalog.dataspacePrefix ?? null
      );
  }

  /**
   * Merge newly fetched relationship lists into an existing cached catalog so lazy focus hydration
   * and bulk relationship sync survive page reloads without invalidating the rest of the catalog.
   */
  mergeObjectRelationshipsIntoCatalogCache(
    orgKey: string,
    dataspace: string,
    updatesByObjectLower: ReadonlyMap<string, readonly D360RelationshipInfo[]>,
    options: { replace?: boolean } = {}
  ): SchemaCatalog | null {
    if (updatesByObjectLower.size === 0) return this.getCachedCatalog(orgKey, dataspace);
    const cached = this.getCachedCatalog(orgKey, dataspace);
    if (!cached) return null;
    let changed = false;
    const nextObjects = cached.objects.map((obj) => {
      const key = obj.name.toLowerCase();
      if (!updatesByObjectLower.has(key)) return obj;
      const incoming = updatesByObjectLower.get(key) ?? [];
      if (options.replace) {
        const reconciled = dedupeRelationships(incoming);
        const hadPrev = Boolean(obj.relationships?.length);
        if (!reconciled && !hadPrev) return obj;
        changed = true;
        if (!reconciled) {
          const { relationships: _removed, ...rest } = obj;
          return rest;
        }
        return { ...obj, relationships: reconciled };
      }
      if (incoming.length === 0) return obj;
      const merged = dedupeRelationships(incoming, obj.relationships);
      if (!merged) return obj;
      changed = true;
      return { ...obj, relationships: merged };
    });
    if (!changed) return cached;
    const updated: SchemaCatalog = { ...cached, objects: nextObjects };
    this.saveCachedCatalog(updated);
    return updated;
  }

  getSchemaMapLayout(projectId: string, orgKey: string, dataspace: string): SchemaMapLayoutState | null {
    const cleanOrg = orgKey.trim();
    const cleanDs = dataspace.trim() || DEFAULT_DATASPACE;
    if (!projectId.trim() || !cleanOrg) return null;
    const row = this.db
      .prepare(
        `SELECT positions_json, updated_at
         FROM schema_map_layouts
         WHERE project_id = ? AND org_key = ? AND dataspace = ?`
      )
      .get(projectId, cleanOrg, cleanDs) as { positions_json: string; updated_at: number } | undefined;
    if (!row) return null;
    try {
      const parsed = JSON.parse(row.positions_json);
      return {
        projectId,
        orgKey: cleanOrg,
        dataspace: cleanDs,
        positions: sanitizeSchemaMapPositions(parsed),
        updatedAt: row.updated_at
      };
    } catch (err) {
      this.logger?.warn(
        `[WorkbenchStore] Failed to parse schema_map_layouts JSON (project=${projectId}, org=${cleanOrg}, dataspace=${cleanDs}): ${
          err instanceof Error ? err.message : String(err)
        }`
      );
      return null;
    }
  }

  saveSchemaMapLayout(input: {
    projectId: string;
    orgKey: string;
    dataspace: string;
    positions: Record<string, SchemaMapNodePosition>;
  }): SchemaMapLayoutState {
    const cleanOrg = input.orgKey.trim();
    const cleanDs = input.dataspace.trim() || DEFAULT_DATASPACE;
    const sanitized = sanitizeSchemaMapPositions(input.positions);
    const updatedAt = this.now();
    this.db
      .prepare(
        `INSERT INTO schema_map_layouts (project_id, org_key, dataspace, positions_json, updated_at)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(project_id, org_key, dataspace) DO UPDATE SET
           positions_json = excluded.positions_json,
           updated_at = excluded.updated_at`
      )
      .run(input.projectId, cleanOrg, cleanDs, JSON.stringify(sanitized), updatedAt);
    return {
      projectId: input.projectId,
      orgKey: cleanOrg,
      dataspace: cleanDs,
      positions: sanitized,
      updatedAt
    };
  }

  deleteSchemaMapLayout(projectId: string, orgKey: string, dataspace: string): void {
    const cleanOrg = orgKey.trim();
    const cleanDs = dataspace.trim() || DEFAULT_DATASPACE;
    this.db
      .prepare('DELETE FROM schema_map_layouts WHERE project_id = ? AND org_key = ? AND dataspace = ?')
      .run(projectId, cleanOrg, cleanDs);
  }

  listTabs(projectId: string, dataspace?: string | null, options: { prefix?: string } = {}): SqlTabRecord[] {
    const rows = this.db
      .prepare(
        'SELECT id, project_id, dataspace, title, sql, position, updated_at FROM sql_tabs WHERE project_id = ? ORDER BY position ASC, updated_at ASC'
      )
      .all(projectId) as Array<{
      id: string;
      project_id: string;
      dataspace: string;
      title: string;
      sql: string;
      position: number;
      updated_at: number;
    }>;

    const allTabs: SqlTabRecord[] = rows.map((r) => ({
      id: r.id,
      projectId: r.project_id,
      dataspace: r.dataspace?.trim() || DEFAULT_DATASPACE,
      title: r.title,
      sql: r.sql,
      position: r.position,
      updatedAt: r.updated_at
    }));

    const targetDs = dataspace?.trim() || (allTabs.length === 0 ? DEFAULT_DATASPACE : null);
    if (targetDs && !allTabs.some((t) => t.dataspace === targetDs)) {
      const initial = this.saveTab({
        projectId,
        dataspace: targetDs,
        title: 'Query 1.sql',
        sql: buildStarterSql(targetDs, { prefix: options.prefix })
      });
      allTabs.push(initial);
    }

    return allTabs;
  }

  saveTab(input: {
    id?: string;
    projectId: string;
    dataspace?: string;
    title: string;
    sql: string;
  }): SqlTabRecord {
    const trimmedId = input.id?.trim();
    const id = trimmedId || `tab_${randomUUID()}`;
    const updatedAt = this.now();
    const explicitDataspace = input.dataspace?.trim() || null;
    const title = input.title.trim() || 'Untitled.sql';
    const existing = trimmedId
      ? (this.db
          .prepare('SELECT project_id, dataspace, position FROM sql_tabs WHERE id = ?')
          .get(id) as { project_id: string; dataspace: string; position: number } | undefined)
      : undefined;
    const dataspace =
      explicitDataspace ??
      (existing && existing.project_id === input.projectId
        ? existing.dataspace?.trim() || DEFAULT_DATASPACE
        : DEFAULT_DATASPACE);
    const existingDataspace = existing?.dataspace?.trim() || DEFAULT_DATASPACE;
    const keepExistingPosition =
      Boolean(existing && existing.project_id === input.projectId && existingDataspace === dataspace);
    const nextPosition = keepExistingPosition
      ? existing!.position
      : ((this.db
          .prepare(
            "SELECT COALESCE(MAX(position) + 1, 0) AS next_pos FROM sql_tabs WHERE project_id = ? AND COALESCE(NULLIF(TRIM(dataspace), ''), ?) = ?"
          )
          .get(input.projectId, DEFAULT_DATASPACE, dataspace) as { next_pos: number } | undefined)?.next_pos ?? 0);
    const { changes } = this.db
      .prepare(
        `INSERT INTO sql_tabs (id, project_id, dataspace, title, sql, position, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           dataspace = COALESCE(?, sql_tabs.dataspace),
           title = excluded.title,
           sql = excluded.sql,
           position = excluded.position,
           updated_at = excluded.updated_at
         WHERE sql_tabs.project_id = excluded.project_id`
      )
      .run(id, input.projectId, dataspace, title, input.sql, nextPosition, updatedAt, explicitDataspace);
    if (changes === 0) throw new Error('This record belongs to another project.');
    return { id, projectId: input.projectId, dataspace, title, sql: input.sql, position: nextPosition, updatedAt };
  }

  reorderTabs(projectId: string, dataspace: string, tabIds: readonly string[]): SqlTabRecord[] {
    const cleanDs = dataspace.trim() || DEFAULT_DATASPACE;
    return this.db.transaction(() => {
      const existingRows = this.db
        .prepare(
          "SELECT id FROM sql_tabs WHERE project_id = ? AND COALESCE(NULLIF(TRIM(dataspace), ''), ?) = ? ORDER BY position ASC, updated_at ASC"
        )
        .all(projectId, DEFAULT_DATASPACE, cleanDs) as Array<{ id: string }>;
      const validIds = new Set(existingRows.map((r) => r.id));
      const ordered: string[] = [];
      const seen = new Set<string>();
      for (const rawId of tabIds) {
        const id = rawId.trim();
        if (id && validIds.has(id) && !seen.has(id)) {
          seen.add(id);
          ordered.push(id);
        }
      }
      for (const row of existingRows) {
        if (!seen.has(row.id)) {
          seen.add(row.id);
          ordered.push(row.id);
        }
      }
      const updateStmt = this.db.prepare(
        "UPDATE sql_tabs SET position = ? WHERE project_id = ? AND COALESCE(NULLIF(TRIM(dataspace), ''), ?) = ? AND id = ?"
      );
      ordered.forEach((tabId, index) => {
        updateStmt.run(index, projectId, DEFAULT_DATASPACE, cleanDs, tabId);
      });
      return this.listTabs(projectId);
    });
  }

  deleteTab(projectId: string, tabId: string): void {
    this.db.prepare('DELETE FROM sql_tabs WHERE project_id = ? AND id = ?').run(projectId, tabId);
  }

  listSavedQueries(projectId: string): SavedQueryRecord[] {
    const rows = this.db
      .prepare(
        `SELECT id, project_id, title, sql, dataspace, created_at, updated_at
         FROM saved_queries WHERE project_id = ? ORDER BY updated_at DESC`
      )
      .all(projectId) as Array<{
      id: string;
      project_id: string;
      title: string;
      sql: string;
      dataspace: string;
      created_at: number;
      updated_at: number;
    }>;

    return rows.map((r) => ({
      id: r.id,
      projectId: r.project_id,
      title: r.title,
      sql: r.sql,
      dataspace: r.dataspace,
      createdAt: r.created_at,
      updatedAt: r.updated_at
    }));
  }

  saveQuery(input: { id?: string; projectId: string; title: string; sql: string; dataspace?: string }): SavedQueryRecord {
    const trimmedId = input.id?.trim();
    const id = trimmedId || `sq_${randomUUID()}`;
    const now = this.now();
    const dataspace = input.dataspace?.trim() || DEFAULT_DATASPACE;
    const title = input.title.trim() || 'Saved Query';
    const existing = trimmedId
      ? (this.db
          .prepare('SELECT created_at FROM saved_queries WHERE id = ? AND project_id = ?')
          .get(id, input.projectId) as { created_at: number } | undefined)
      : undefined;
    const createdAt = existing?.created_at ?? now;
    const { changes } = this.db
      .prepare(
        `INSERT INTO saved_queries (id, project_id, title, sql, dataspace, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           title = excluded.title,
           sql = excluded.sql,
           dataspace = excluded.dataspace,
           updated_at = excluded.updated_at
         WHERE saved_queries.project_id = excluded.project_id`
      )
      .run(id, input.projectId, title, input.sql, dataspace, createdAt, now);
    if (changes === 0) throw new Error('This record belongs to another project.');
    return { id, projectId: input.projectId, title, sql: input.sql, dataspace, createdAt, updatedAt: now };
  }

  deleteSavedQuery(projectId: string, queryId: string): void {
    this.db.prepare('DELETE FROM saved_queries WHERE project_id = ? AND id = ?').run(projectId, queryId);
  }

  recordHistory(entry: {
    projectId: string;
    orgKey: string;
    dataspace: string;
    sql: string;
    status: SqlQueryStatusState;
    rowCount: number;
    latencyMs: number;
    error?: string;
  }, queryId?: string): QueryHistoryRecord {
    const id = `hist_${randomUUID()}`;
    const executedAt = this.now();
    this.db
      .prepare(
        `INSERT INTO query_history (id, project_id, org_key, dataspace, sql, status, row_count, latency_ms, executed_at, error, query_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        id,
        entry.projectId,
        entry.orgKey,
        entry.dataspace,
        entry.sql,
        entry.status,
        entry.rowCount,
        entry.latencyMs,
        executedAt,
        entry.error ?? null,
        queryId ?? null
      );

    // Keep history bounded per project.
    this.db
      .prepare(
        `DELETE FROM query_history
         WHERE project_id = ?
           AND id NOT IN (
             SELECT id FROM query_history WHERE project_id = ? ORDER BY executed_at DESC LIMIT ?
           )`
      )
      .run(entry.projectId, entry.projectId, MAX_HISTORY_ENTRIES);

    return { id, ...entry, executedAt };
  }

  finishQueryHistory(
    orgKey: string,
    dataspace: string,
    queryId: string,
    result: Pick<SqlExecutionResult, 'status' | 'totalRowCount' | 'returnedRowCount' | 'latencyMs' | 'error'>
  ): void {
    this.db
      .prepare(
        `UPDATE query_history
         SET status = ?, row_count = ?, latency_ms = MAX(latency_ms, ?, ? - executed_at), error = ?
         WHERE org_key = ? AND dataspace = ? AND query_id = ? AND status IN ('PENDING', 'RUNNING')`
      )
      .run(
        result.status,
        result.totalRowCount ?? result.returnedRowCount,
        result.latencyMs,
        this.now(),
        result.error ?? null,
        orgKey,
        dataspace,
        queryId
      );
  }

  listHistory(projectId: string, limit = 50): QueryHistoryRecord[] {
    const capped = clampHistoryLimit(limit);
    const rows = this.db
      .prepare(
        `SELECT id, project_id, org_key, dataspace, sql, status, row_count, latency_ms, executed_at, error
         FROM query_history WHERE project_id = ? ORDER BY executed_at DESC LIMIT ?`
      )
      .all(projectId, capped) as Array<{
      id: string;
      project_id: string;
      org_key: string;
      dataspace: string;
      sql: string;
      status: SqlQueryStatusState;
      row_count: number;
      latency_ms: number;
      executed_at: number;
      error: string | null;
    }>;

    return rows.map((r) => ({
      id: r.id,
      projectId: r.project_id,
      orgKey: r.org_key,
      dataspace: r.dataspace,
      sql: r.sql,
      status: r.status,
      rowCount: r.row_count,
      latencyMs: r.latency_ms,
      executedAt: r.executed_at,
      error: r.error ?? undefined
    }));
  }

  recordGraphHistory(entry: GraphHistoryInput): DataGraphHistoryRecord {
    const id = `dgh_${randomUUID()}`;
    const executedAt = this.now();
    const lookupKeys = entry.lookupKeys ?? [];
    const dataspace = entry.dataspace.trim() || DEFAULT_DATASPACE;
    const record = toGraphHistoryRecord(id, executedAt, dataspace, lookupKeys, entry);

    this.db
      .prepare(
        `INSERT INTO graph_history (
           id, project_id, org_key, dataspace, graph_entity_name, graph_type, mode, record_id,
           lookup_keys_json, fields, filters, live, no_cache, request_path, status,
           record_count, latency_ms, byte_length, executed_at, error
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        record.id,
        record.projectId,
        record.orgKey,
        record.dataspace,
        record.graphEntityName,
        record.graphType,
        record.mode,
        record.recordId ?? null,
        JSON.stringify(record.lookupKeys),
        record.fields ?? null,
        record.filters ?? null,
        record.live ? 1 : 0,
        record.noCache ? 1 : 0,
        record.requestPath,
        record.status,
        record.recordCount,
        record.latencyMs,
        record.byteLength,
        record.executedAt,
        record.error ?? null
      );

    // Keep graph history bounded per project.
    this.db
      .prepare(
        `DELETE FROM graph_history
         WHERE project_id = ?
           AND id NOT IN (
             SELECT id FROM graph_history WHERE project_id = ? ORDER BY executed_at DESC, rowid DESC LIMIT ?
           )`
      )
      .run(record.projectId, record.projectId, MAX_HISTORY_ENTRIES);

    return record;
  }

  listGraphHistory(projectId: string, limit = 50): DataGraphHistoryRecord[] {
    const capped = clampHistoryLimit(limit);
    const rows = this.db
      .prepare(
        `SELECT id, project_id, org_key, dataspace, graph_entity_name, graph_type, mode, record_id,
                lookup_keys_json, fields, filters, live, no_cache, request_path, status,
                record_count, latency_ms, byte_length, executed_at, error
         FROM graph_history WHERE project_id = ? ORDER BY executed_at DESC, rowid DESC LIMIT ?`
      )
      .all(projectId, capped) as GraphHistoryRow[];

    return rows.map(mapGraphHistoryRow);
  }

  listGraphPresets(projectId: string): DataGraphPresetRecord[] {
    const rows = this.db
      .prepare(
        `SELECT id, project_id, name, graph_entity_name, dataspace, mode, record_id,
                lookup_keys_json, fields, filters, live, no_cache, created_at
         FROM graph_presets WHERE project_id = ? ORDER BY created_at DESC`
      )
      .all(projectId) as Array<{
      id: string;
      project_id: string;
      name: string;
      graph_entity_name: string;
      dataspace: string;
      mode: 'id' | 'lookup';
      record_id: string | null;
      lookup_keys_json: string;
      fields: string | null;
      filters: string | null;
      live: number;
      no_cache: number;
      created_at: number;
    }>;

    return rows.map((r) => {
      let lookupKeys: DataGraphLookupKey[] = [];
      try {
        const parsed = JSON.parse(r.lookup_keys_json);
        if (Array.isArray(parsed)) lookupKeys = parsed;
      } catch {
        lookupKeys = [];
      }
      return {
        id: r.id,
        projectId: r.project_id,
        name: r.name,
        graphEntityName: r.graph_entity_name,
        dataspace: r.dataspace,
        mode: r.mode,
        recordId: r.record_id ?? undefined,
        lookupKeys,
        fields: r.fields ?? undefined,
        filters: r.filters ?? undefined,
        live: r.live === 1,
        noCache: r.no_cache === 1,
        createdAt: r.created_at
      };
    });
  }

  saveGraphPreset(input: {
    id?: string;
    projectId: string;
    name: string;
    graphEntityName: string;
    dataspace: string;
    mode: 'id' | 'lookup';
    recordId?: string;
    lookupKeys?: DataGraphLookupKey[];
    fields?: string;
    filters?: string;
    live?: boolean;
    noCache?: boolean;
  }): DataGraphPresetRecord {
    const id = input.id?.trim() || `dgp_${randomUUID()}`;
    const createdAt = this.now();
    const lookupKeys = input.lookupKeys ?? [];
    const { changes } = this.db
      .prepare(
        `INSERT INTO graph_presets (
           id, project_id, name, graph_entity_name, dataspace, mode, record_id,
           lookup_keys_json, fields, filters, live, no_cache, created_at
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           name = excluded.name,
           graph_entity_name = excluded.graph_entity_name,
           dataspace = excluded.dataspace,
           mode = excluded.mode,
           record_id = excluded.record_id,
           lookup_keys_json = excluded.lookup_keys_json,
           fields = excluded.fields,
           filters = excluded.filters,
           live = excluded.live,
           no_cache = excluded.no_cache
         WHERE graph_presets.project_id = excluded.project_id`
      )
      .run(
        id,
        input.projectId,
        input.name.trim() || 'Preset',
        input.graphEntityName,
        input.dataspace || DEFAULT_DATASPACE,
        input.mode,
        input.recordId ?? null,
        JSON.stringify(lookupKeys),
        input.fields ?? null,
        input.filters ?? null,
        input.live ? 1 : 0,
        input.noCache ? 1 : 0,
        createdAt
      );
    if (changes === 0) throw new Error('This record belongs to another project.');
    return {
      id,
      projectId: input.projectId,
      name: input.name.trim() || 'Preset',
      graphEntityName: input.graphEntityName,
      dataspace: input.dataspace || DEFAULT_DATASPACE,
      mode: input.mode,
      recordId: input.recordId,
      lookupKeys,
      fields: input.fields,
      filters: input.filters,
      live: Boolean(input.live),
      noCache: Boolean(input.noCache),
      createdAt
    };
  }

  deleteGraphPreset(projectId: string, presetId: string): void {
    this.db.prepare('DELETE FROM graph_presets WHERE project_id = ? AND id = ?').run(projectId, presetId);
  }
}
