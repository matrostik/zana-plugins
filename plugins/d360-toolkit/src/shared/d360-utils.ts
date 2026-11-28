import {
  AGENT_CELL_MAX_CHARS,
  DEFAULT_API_VERSION,
  DEFAULT_DATASPACE,
  RT_PAYLOAD_LIMIT_BYTES,
  type DataGraphLookupKey,
  type DataGraphQueryInput,
  type DataGraphQueryResult,
  type DataGraphType,
  type SqlColumnInfo,
  type TransportMode
} from './types.ts';

const READ_ONLY_SQL_VERB = /^(SELECT|WITH|EXPLAIN|DESCRIBE|SHOW)$/i;
const WRITE_SQL_VERB = /^(INSERT|UPDATE|DELETE|DROP|ALTER|TRUNCATE|CREATE|MERGE|GRANT|REVOKE|CALL|UPSERT|REPLACE|COPY|INTO|EXECUTE|REFRESH|RENAME|COMMENT|VACUUM|ANALYZE|SET|LOCK|LOAD|UNLOAD)$/i;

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

export function validateReadOnlySql(sql: string): { ok: true; normalizedSql: string } | { ok: false; error: string } {
  const trimmed = sql.trim();
  if (!trimmed) {
    return { ok: false, error: 'SQL query cannot be empty.' };
  }
  // Keep comments and quoted text out of the verb and statement-boundary checks.
  const tokens = /\s+|--[^\r\n]*|\/\*(?:(?!\/\*|\*\/)[\s\S])*\*\/|'(?:''|[^'])*'|"(?:""|[^"])*"|[a-z_][\w$]*|\$[\w]*\$|\/\*|[\s\S]/gi;
  let foundVerb = false;
  let terminator = -1;
  for (const match of trimmed.matchAll(tokens)) {
    const token = match[0];
    if (/^\s|^--/.test(token) || (token.startsWith('/*') && token.endsWith('*/'))) continue;
    if (/^['"]$|^\/\*$|^\$[\w]*\$$/.test(token) || /\\['"]/.test(token)) {
      return { ok: false, error: 'SQL contains an unsupported or unterminated quote or comment.' };
    }
    if (!foundVerb) {
      if (!READ_ONLY_SQL_VERB.test(token)) return readOnlySqlError();
      foundVerb = true;
    } else if (terminator !== -1 || WRITE_SQL_VERB.test(token)) {
      return readOnlySqlError();
    } else if (token === ';') {
      terminator = match.index;
    }
  }
  if (!foundVerb) return { ok: false, error: 'SQL query contains only comments.' };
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

export interface BuiltDataGraphRequest {
  path: string;
  warnings: string[];
  effectiveLive: boolean;
}

/**
 * Build the Connect REST API path for querying a Data Graph by ID or lookupKeys.
 * Enforces Data 360 constraints (e.g., live=true unsupported on real-time graphs).
 */
export function buildDataGraphQueryPath(
  apiVersion: string,
  input: DataGraphQueryInput
): BuiltDataGraphRequest {
  const version = apiVersion || DEFAULT_API_VERSION;
  const entityName = input.graphEntityName.trim();
  if (!entityName) {
    throw new Error('Data Graph entity name is required.');
  }

  const dataspace = (input.dataspace || DEFAULT_DATASPACE).trim() || DEFAULT_DATASPACE;
  const graphType: DataGraphType = input.graphType ?? 'standard';
  const warnings: string[] = [];

  const params = new URLSearchParams();
  params.set('dataspace', dataspace);

  let basePath: string;
  if (input.mode === 'id') {
    const id = (input.recordId ?? '').trim();
    if (!id) {
      throw new Error('Primary Key Record ID is required when querying by ID.');
    }
    basePath = `/services/data/${version}/ssot/data-graphs/data/${encodeURIComponent(entityName)}/${encodeURIComponent(id)}`;
  } else {
    const keys: DataGraphLookupKey[] = (input.lookupKeys ?? [])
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
    if (keys.some(({ fieldPath, value }) => /[,=\[\]]/.test(fieldPath) || /[,=\[\]]/.test(value))) {
      throw new Error('Lookup keys and values cannot contain commas, brackets, or equal signs.');
    }
    const encodedPairs = keys.map((k) => `${k.fieldPath}=${k.value}`).join(',');
    params.set('lookupKeys', `[${encodedPairs}]`);
    basePath = `/services/data/${version}/ssot/data-graphs/data/${encodeURIComponent(entityName)}`;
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

  return {
    path: `${basePath}?${params.toString()}`,
    warnings,
    effectiveLive
  };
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
    if (a === null || b === null || typeof a !== 'object' || typeof b !== 'object') {
      if (path) diffs.set(path, 'changed');
      return;
    }
    if (Array.isArray(a) !== Array.isArray(b)) {
      if (path) diffs.set(path, 'changed');
      return;
    }
    if (Array.isArray(a) && Array.isArray(b)) {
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
      return;
    }

    const objA = a as Record<string, unknown>;
    const objB = b as Record<string, unknown>;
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

  walk(prev, next, '');
  return diffs;
}

function escapeCsvCell(value: unknown): string {
  if (value === null || value === undefined) return '';
  const text = typeof value === 'object' ? JSON.stringify(value) : String(value);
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
