import {
  AGENT_CELL_MAX_CHARS,
  DEFAULT_API_VERSION,
  DEFAULT_DATASPACE,
  MAX_API_VERSION_OPTIONS,
  RT_PAYLOAD_LIMIT_BYTES,
  type D360ObjectSummary,
  type DataGraphLookupKey,
  type DataGraphQueryInput,
  type DataGraphQueryResult,
  type DataGraphType,
  type SqlColumnInfo,
  type TransportMode
} from './types.ts';

const READ_ONLY_SQL_VERB = /^(SELECT|WITH|EXPLAIN|DESCRIBE|SHOW)$/i;
const EXPLAINABLE_READ_ONLY_VERB = /^(SELECT|WITH|SHOW|DESCRIBE)$/i;
const EXPLAIN_MODIFIER = /^(ANALYZE|VERBOSE|FORMATTED|EXTENDED|COSTS|BUFFERS|TIMING|SUMMARY|SETTINGS|GENERIC_PLAN)$/i;
const STATEMENT_WRITE_VERB = /^(INSERT|UPDATE|DELETE|DROP|ALTER|TRUNCATE|CREATE|MERGE|GRANT|REVOKE|CALL|UPSERT|REPLACE|COPY|INTO|EXECUTE|REFRESH|RENAME|COMMENT|VACUUM|ANALYZE|SET|LOCK|LOAD|UNLOAD)$/i;
const NESTED_WRITE_VERB = /^(INSERT|UPDATE|DELETE|DROP|ALTER|TRUNCATE|CREATE|MERGE|GRANT|REVOKE|UPSERT|VACUUM|INTO)$/i;

const SF_IDENTIFIER_PATTERN = /^[A-Za-z][A-Za-z0-9_]*$/;
const CSV_FORMULA_PREFIX = /^[\t\r ]*[=+\-@]|^[\t\r]/;
const SYSTEM_DG_FRAGMENT_PATTERN = /_fragment\d*__dlm$/i;
const SYSTEM_DG_STORE_PATTERN = /_dg_(?:value|values|id|ids)__dlm$/i;
const SYSTEM_DG_STATE_PATTERN = /^datagraphstatetable__dlm$/i;

/**
 * Identifies Salesforce Data Cloud internal/system objects (such as Data Graph generated
 * `dg_*`, `*_FRAGMENT*__dlm`, `*_DG_VALUE__dlm`, `*_DG_ID__dlm`, `DataGraphStateTable__dlm`,
 * or objects categorized as `System`). Respects custom Data Space prefixes if a space itself
 * uses `dg` as its prefix.
 */
export function isSystemD360Object(
  target: string | Pick<D360ObjectSummary, 'name' | 'category'>,
  dataspacePrefix?: string
): boolean {
  const name = (typeof target === 'string' ? target : target.name).trim();
  const category = typeof target === 'string' ? undefined : target.category;
  if (!name) return false;
  if (category && category.trim().toLowerCase() === 'system') {
    return true;
  }
  const lower = name.toLowerCase();
  const cleanPrefix = dataspacePrefix?.trim().replace(/_+$/, '').toLowerCase();
  if (lower.startsWith('dg_') && cleanPrefix !== 'dg') {
    return true;
  }
  if (
    SYSTEM_DG_FRAGMENT_PATTERN.test(lower) ||
    SYSTEM_DG_STORE_PATTERN.test(lower) ||
    SYSTEM_DG_STATE_PATTERN.test(lower)
  ) {
    return true;
  }
  return false;
}

/**
 * Build a Data-Space-aware starter SQL query using the first discovered object
 * or the Data Space's prefix (falling back to `ssot__Individual__dlm` in `default`).
 */
export function buildStarterSql(
  dataspace: string,
  options: { prefix?: string; sampleObjectName?: string } = {}
): string {
  const ds = dataspace.trim() || DEFAULT_DATASPACE;
  const prefix = options.prefix?.trim().replace(/_+$/, '');
  const sampleObj =
    options.sampleObjectName?.trim() ||
    (prefix && ds.toLowerCase() !== DEFAULT_DATASPACE ? `${prefix}_Individual__dlm` : 'ssot__Individual__dlm');
  const header = prefix
    ? `-- Data 360 Query Studio · Data Space: ${ds} (prefix: ${prefix})`
    : `-- Data 360 Query Studio · Data Space: ${ds}`;
  return `${header}\nSELECT *\nFROM ${sampleObj}\nLIMIT 50`;
}

/**
 * Strip leading SQL line/block comments so read-only validation inspects the real verb.
 */
export function stripLeadingSqlComments(sql: string): string {
  let remaining = sql.trimStart();
  while (remaining.length > 0) {
    if (remaining.startsWith('--')) {
      const nl = remaining.indexOf('\n');
      remaining = nl === -1 ? '' : remaining.slice(nl + 1).trimStart();
    } else if (remaining.startsWith('/*')) {
      const end = remaining.indexOf('*/');
      remaining = end === -1 ? '' : remaining.slice(end + 2).trimStart();
    } else {
      break;
    }
  }
  return remaining;
}

interface SqlToken {
  text: string;
  index: number;
}

function tokenizeSql(trimmed: string): { ok: true; tokens: SqlToken[]; terminator: number } | { ok: false; error: string } {
  const regex = /\s+|--[^\r\n]*|\/\*((?!\/\*|\*\/)[\s\S])*\*\/|'(?:''|[^'])*'|"(?:""|[^"])*"|[a-z_][\w$]*|\$[\w]*\$|\/\*|[\s\S]/gi;
  const tokens: SqlToken[] = [];
  let terminator = -1;

  for (const match of trimmed.matchAll(regex)) {
    const token = match[0];
    if (/^\s|^--/.test(token) || (token.startsWith('/*') && token.endsWith('*/'))) continue;
    if (/^['"]$|^\/\*$|^\$[\w]*\$$/.test(token) || /\\['"]/.test(token)) {
      return { ok: false, error: 'SQL contains an unsupported or unterminated quote or comment.' };
    }
    if (terminator !== -1) {
      return readOnlySqlError();
    }
    if (token === ';') {
      terminator = match.index;
      continue;
    }
    tokens.push({ text: token, index: match.index });
  }
  return { ok: true, tokens, terminator };
}

function validateExplainTarget(tokens: readonly SqlToken[]): boolean {
  let idx = 1;
  while (idx < tokens.length) {
    const tok = tokens[idx].text;
    if (tok === '(') {
      let depth = 1;
      idx++;
      while (idx < tokens.length && depth > 0) {
        if (tokens[idx].text === '(') depth++;
        else if (tokens[idx].text === ')') depth--;
        idx++;
      }
      if (depth !== 0) return false;
      continue;
    }
    if (EXPLAIN_MODIFIER.test(tok)) {
      idx++;
      continue;
    }
    return EXPLAINABLE_READ_ONLY_VERB.test(tok);
  }
  return false;
}

export function validateReadOnlySql(sql: string): { ok: true; normalizedSql: string } | { ok: false; error: string } {
  const trimmed = sql.trim();
  if (!trimmed) {
    return { ok: false, error: 'SQL query cannot be empty.' };
  }

  const parsed = tokenizeSql(trimmed);
  if (!parsed.ok) return parsed;

  const { tokens, terminator } = parsed;
  if (tokens.length === 0) {
    return { ok: false, error: 'SQL query contains only comments.' };
  }

  const firstVerb = tokens[0].text;
  if (!READ_ONLY_SQL_VERB.test(firstVerb)) {
    return readOnlySqlError();
  }
  if (/^EXPLAIN$/i.test(firstVerb) && !validateExplainTarget(tokens)) {
    return readOnlySqlError();
  }

  for (let i = 1; i < tokens.length; i++) {
    const token = tokens[i].text;
    const prev = tokens[i - 1].text;
    const next = tokens[i + 1]?.text;
    const isQualifiedField = prev === '.';
    const isFunctionCall = next === '(';

    if (!isQualifiedField && !isFunctionCall && NESTED_WRITE_VERB.test(token)) {
      return readOnlySqlError();
    }
    // Check statement-boundary positions (e.g. CTE/subquery start `(DELETE ...)`) for broader write verbs.
    if ((prev === '(' || (prev === 'AS' && tokens[i - 2]?.text === '(')) && !isFunctionCall && STATEMENT_WRITE_VERB.test(token)) {
      return readOnlySqlError();
    }
  }

  const normalizedSql = terminator === -1
    ? trimmed
    : (trimmed.slice(0, terminator) + trimmed.slice(terminator + 1)).trim();
  return { ok: true, normalizedSql };
}

function readOnlySqlError(): { ok: false; error: string } {
  return {
    ok: false,
    error: 'Only one read-only Data 360 SQL statement (SELECT, WITH, EXPLAIN, DESCRIBE, SHOW) is permitted.'
  };
}

function isContactFieldPath(fieldPath: string): boolean {
  return /(email|phone|contactpoint)/i.test(fieldPath);
}

export function validateSalesforceIdentifier(value: string, label: string): string {
  const trimmed = value.trim();
  if (!trimmed) {
    throw new Error(`${label} is required.`);
  }
  if (!SF_IDENTIFIER_PATTERN.test(trimmed)) {
    throw new Error(
      `Invalid ${label} "${trimmed}". Expected a Salesforce API identifier matching [A-Za-z][A-Za-z0-9_]*.`
    );
  }
  return trimmed;
}

export function validateDataGraphRecordId(raw: string | undefined): string {
  const id = (raw ?? '').trim();
  if (!id) {
    throw new Error('Primary Key Record ID is required when querying by ID.');
  }
  if (id === '.' || id === '..' || /[/\\\x00-\x1f\s]/.test(id) || /%2[ef]|%5c/i.test(id)) {
    throw new Error('Invalid Primary Key Record ID: path separators, whitespace, and dot segments are not allowed.');
  }
  return id;
}

export function assertResolvedRoute(basePath: string, expectedPrefix: string, expectedSegments: number): void {
  const resolved = new URL(basePath, 'https://d360.invalid').pathname;
  if (!resolved.startsWith(expectedPrefix)) {
    throw new Error('Invalid Data Graph path: traversal outside the Data Graph endpoint is not allowed.');
  }
  const suffix = resolved.slice(expectedPrefix.length);
  const parts = suffix.split('/').filter(Boolean);
  if (parts.length !== expectedSegments) {
    throw new Error('Invalid Data Graph path: unexpected path structure.');
  }
}

function buildLookupKeysParam(lookupKeys: readonly DataGraphLookupKey[] | undefined, warnings: string[]): string {
  const keys: DataGraphLookupKey[] = (lookupKeys ?? [])
    .map((k) => ({ fieldPath: k.fieldPath.trim(), value: k.value.trim() }))
    .filter((k) => k.fieldPath.length > 0 && k.value.length > 0);
  if (keys.length === 0) {
    throw new Error('At least one lookup key (DMO.field = value) is required.');
  }
  const contactKeys = keys.filter((k) => isContactFieldPath(k.fieldPath));
  if (contactKeys.length > 1) {
    warnings.push(
      'Data 360 contact lookups only support a single email or phone key per request; extra contact keys may be rejected.'
    );
  }
  if (keys.some(({ fieldPath, value }) => /[,=[\]]/.test(fieldPath) || /[,=[\]]/.test(value))) {
    throw new Error('Lookup keys and values cannot contain commas, brackets, or equal signs.');
  }
  return `[${keys.map((k) => `${k.fieldPath}=${k.value}`).join(',')}]`;
}

export interface BuiltDataGraphRequest {
  path: string;
  warnings: string[];
  effectiveLive: boolean;
}

/**
 * Build the Connect REST API path for querying a Data Graph by ID or lookupKeys.
 * Enforces Data 360 constraints (e.g., live=true unsupported on real-time graphs)
 * and prevents dot-segment path traversal outside `/ssot/data-graphs/data/`.
 */
export function buildDataGraphQueryPath(
  apiVersion: string,
  input: DataGraphQueryInput
): BuiltDataGraphRequest {
  const version = apiVersion || DEFAULT_API_VERSION;
  const entityName = validateSalesforceIdentifier(input.graphEntityName, 'Data Graph entity name');
  const dataspace = (input.dataspace || DEFAULT_DATASPACE).trim() || DEFAULT_DATASPACE;
  const graphType: DataGraphType = input.graphType ?? 'standard';
  const warnings: string[] = [];

  const params = new URLSearchParams();
  params.set('dataspace', dataspace);

  const routePrefix = `/services/data/${version}/ssot/data-graphs/data/`;
  let basePath: string;
  if (input.mode === 'id') {
    const id = validateDataGraphRecordId(input.recordId);
    basePath = `${routePrefix}${encodeURIComponent(entityName)}/${encodeURIComponent(id)}`;
    assertResolvedRoute(basePath, routePrefix, 2);
  } else {
    params.set('lookupKeys', buildLookupKeysParam(input.lookupKeys, warnings));
    basePath = `${routePrefix}${encodeURIComponent(entityName)}`;
    assertResolvedRoute(basePath, routePrefix, 1);
  }

  const fields = input.fields?.trim();
  if (fields) {
    params.set('fields', fields.startsWith('[') ? fields : `[${fields}]`);
  }
  const filters = input.filters?.trim();
  if (filters) {
    params.set('filters', filters.startsWith('[') ? filters : `[${filters}]`);
  }

  let effectiveLive = Boolean(input.live);
  if (effectiveLive && graphType === 'real-time') {
    effectiveLive = false;
    warnings.push('live=true is not supported on Real-Time Data Graphs (already updated in real time) and was omitted.');
  } else if (effectiveLive) {
    params.set('live', 'true');
  }
  if (input.noCache) {
    params.set('noCache', 'true');
  }

  return { path: `${basePath}?${params.toString()}`, warnings, effectiveLive };
}

function tryParseJsonBlob(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();
  if (!trimmed.startsWith('{') && !trimmed.startsWith('[')) return value;
  try {
    return JSON.parse(trimmed);
  } catch {
    return value;
  }
}

/**
 * Normalize Data Graph payloads across v65.0 and v66.0 Connect API response shapes.
 */
export function extractDataGraphRecords(raw: unknown): unknown[] {
  if (raw === null || raw === undefined) return [];
  if (Array.isArray(raw)) {
    return raw.map((item) => normalizeSingleRecord(item));
  }
  if (typeof raw === 'object') {
    const obj = raw as Record<string, unknown>;
    if (Array.isArray(obj.data)) {
      return obj.data.map((item) => normalizeSingleRecord(item));
    }
    if (Array.isArray(obj.records)) {
      return obj.records.map((item) => normalizeSingleRecord(item));
    }
    if ('jsonBlob' in obj) {
      return [normalizeSingleRecord(obj)];
    }
    return [obj];
  }
  return [tryParseJsonBlob(raw)];
}

function normalizeSingleRecord(item: unknown): unknown {
  if (item && typeof item === 'object' && !Array.isArray(item)) {
    const rec = item as Record<string, unknown>;
    if (typeof rec.jsonBlob === 'string') {
      const parsed = tryParseJsonBlob(rec.jsonBlob);
      if (parsed && typeof parsed === 'object') return parsed;
    }
    if (typeof rec.json === 'string') {
      const parsed = tryParseJsonBlob(rec.json);
      if (parsed && typeof parsed === 'object') return parsed;
    }
  }
  return tryParseJsonBlob(item);
}

export function normalizeDataGraphResult(params: {
  graphEntityName: string;
  graphType: DataGraphType;
  dataspace: string;
  dataspacePrefix?: string;
  requestPath: string;
  rawResponse: unknown;
  latencyMs: number;
  byteLength: number;
  transportMode: TransportMode;
  warnings: string[];
}): DataGraphQueryResult {
  const records = extractDataGraphRecords(params.rawResponse);
  const warnings = [...params.warnings];
  if (params.graphType === 'real-time' && params.byteLength > RT_PAYLOAD_LIMIT_BYTES) {
    warnings.push(
      `Payload (${(params.byteLength / 1024).toFixed(1)} KB) exceeds the 200 KB Real-Time Data Graph limit.`
    );
  }
  return {
    graphEntityName: params.graphEntityName,
    graphType: params.graphType,
    dataspace: params.dataspace,
    ...(params.dataspacePrefix ? { dataspacePrefix: params.dataspacePrefix } : {}),
    requestPath: params.requestPath,
    records,
    rawResponse: params.rawResponse,
    latencyMs: params.latencyMs,
    byteLength: params.byteLength,
    rtLimitBytes: RT_PAYLOAD_LIMIT_BYTES,
    transportMode: params.transportMode,
    warnings
  };
}

export type DiffKind = 'added' | 'changed' | 'removed';

function diffJsonArrays(
  a: readonly unknown[],
  b: readonly unknown[],
  path: string,
  diffs: Map<string, DiffKind>,
  walk: (x: unknown, y: unknown, p: string) => void
): void {
  const maxLen = Math.max(a.length, b.length);
  for (let i = 0; i < maxLen; i++) {
    const childPath = `${path}[${i}]`;
    if (i >= a.length) {
      diffs.set(childPath, 'added');
    } else if (i >= b.length) {
      diffs.set(childPath, 'removed');
    } else {
      walk(a[i], b[i], childPath);
    }
  }
}

function diffJsonObjects(
  objA: Record<string, unknown>,
  objB: Record<string, unknown>,
  path: string,
  diffs: Map<string, DiffKind>,
  walk: (x: unknown, y: unknown, p: string) => void
): void {
  const keys = new Set([...Object.keys(objA), ...Object.keys(objB)]);
  for (const key of keys) {
    const childPath = path ? `${path}.${key}` : key;
    if (!(key in objA)) {
      diffs.set(childPath, 'added');
    } else if (!(key in objB)) {
      diffs.set(childPath, 'removed');
    } else {
      walk(objA[key], objB[key], childPath);
    }
  }
}

/**
 * Compute structural JSON diffs between two Data Graph snapshots for Live Watch mode.
 * Returns a map from canonical JSONPath-like keys (e.g. "a.b[0].c") to change kind.
 */
export function diffJsonSnapshots(prev: unknown, next: unknown): Map<string, DiffKind> {
  const diffs = new Map<string, DiffKind>();

  function walk(a: unknown, b: unknown, path: string): void {
    if (Object.is(a, b)) return;
    if (a === undefined && b !== undefined) {
      if (path) diffs.set(path, 'added');
      return;
    }
    if (a !== undefined && b === undefined) {
      if (path) diffs.set(path, 'removed');
      return;
    }
    if (a === null || b === null || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) {
      if (path) diffs.set(path, 'changed');
      return;
    }
    if (Array.isArray(a) && Array.isArray(b)) {
      diffJsonArrays(a, b, path, diffs, walk);
      return;
    }
    diffJsonObjects(a as Record<string, unknown>, b as Record<string, unknown>, path, diffs, walk);
  }

  walk(prev, next, '');
  return diffs;
}

function sanitizeCsvFormulaCell(value: unknown, text: string): string {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return text;
  }
  if (typeof value === 'bigint' || typeof value === 'boolean') {
    return text;
  }
  return CSV_FORMULA_PREFIX.test(text) ? `'${text}` : text;
}

function escapeCsvCell(value: unknown): string {
  if (value === null || value === undefined) return '';
  const rawText = typeof value === 'object' ? JSON.stringify(value) : String(value);
  const text = sanitizeCsvFormulaCell(value, rawText);
  if (/[",\r\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

export function formatRowsAsCsv(columns: readonly SqlColumnInfo[], rows: readonly unknown[][]): string {
  const header = columns.map((c) => escapeCsvCell(c.name)).join(',');
  const lines = rows.map((row) => columns.map((_, idx) => escapeCsvCell(row[idx])).join(','));
  return [header, ...lines].join('\n');
}

export function truncateCellForAgent(value: unknown, maxChars = AGENT_CELL_MAX_CHARS): unknown {
  if (typeof value === 'string') {
    return value.length > maxChars ? `${value.slice(0, maxChars)}… [truncated]` : value;
  }
  if (value && typeof value === 'object') {
    const serialized = JSON.stringify(value);
    if (serialized.length > maxChars) {
      return `${serialized.slice(0, maxChars)}… [truncated]`;
    }
  }
  return value;
}

export function isValidApiVersion(version: string): boolean {
  return /^v\d{2,3}\.0$/.test(version.trim());
}

/**
 * Parse the `GET /services/data` response (`[{ version: "66.0", label, url }]`) into
 * normalized `vNN.0` versions, newest first, capped at `limit`. Malformed entries are skipped.
 */
export function parseApiVersionsResponse(raw: unknown, limit = MAX_API_VERSION_OPTIONS): string[] {
  if (!Array.isArray(raw) || limit <= 0) return [];
  const versions = new Set<string>();
  for (const entry of raw) {
    const rawVersion = entry && typeof entry === 'object' ? (entry as { version?: unknown }).version : undefined;
    if (typeof rawVersion !== 'string') continue;
    const trimmed = rawVersion.trim();
    const normalized = trimmed.startsWith('v') ? trimmed : `v${trimmed}`;
    if (isValidApiVersion(normalized)) versions.add(normalized);
  }
  return Array.from(versions)
    .sort((a, b) => Number.parseFloat(b.slice(1)) - Number.parseFloat(a.slice(1)))
    .slice(0, limit);
}

function mergeDataSpaces(a?: readonly string[], b?: readonly string[]): string[] | undefined {
  if (!a?.length && !b?.length) return undefined;
  return Array.from(new Set([...(a ?? []), ...(b ?? [])]));
}

/**
 * Deterministically merge incremental Schema Catalog object batches by object name
 * (case-insensitive), preserving the richest field list, mapped status, record count,
 * and merged Data Space attribution.
 */
export function mergeCatalogObjects(
  base: readonly D360ObjectSummary[],
  incoming: readonly D360ObjectSummary[]
): D360ObjectSummary[] {
  const byKey = new Map<string, D360ObjectSummary>();
  const addOrMerge = (obj: D360ObjectSummary) => {
    const key = obj.name.toLowerCase();
    const existing = byKey.get(key);
    if (!existing) {
      byKey.set(key, obj);
      return;
    }
    const mergedSpaces = mergeDataSpaces(existing.dataSpaces, obj.dataSpaces);
    const preferredDisplay =
      obj.displayName && obj.displayName.toLowerCase() !== obj.name.toLowerCase()
        ? obj.displayName
        : existing.displayName || obj.displayName;
    byKey.set(key, {
      ...existing,
      ...obj,
      name: existing.name,
      displayName: preferredDisplay,
      category: obj.category ?? existing.category,
      mapped: existing.mapped || obj.mapped,
      fields: obj.fields.length >= existing.fields.length ? obj.fields : existing.fields,
      totalRecords: obj.totalRecords ?? existing.totalRecords,
      ...(mergedSpaces ? { dataSpaces: mergedSpaces } : {})
    });
  };

  for (const obj of base) addOrMerge(obj);
  for (const obj of incoming) addOrMerge(obj);

  return Array.from(byKey.values()).sort((a, b) => a.name.localeCompare(b.name));
}
