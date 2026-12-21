import {
  AGENT_CELL_MAX_CHARS,
  DEFAULT_API_VERSION,
  DEFAULT_DATASPACE,
  MAX_API_VERSION_OPTIONS,
  RT_PAYLOAD_LIMIT_BYTES,
  type D360ObjectSummary,
  type D360RelationshipInfo,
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
const NON_QUERY_INSPECT_VERB = /^(EXPLAIN|SHOW|DESCRIBE)$/i;
const AGGREGATE_FUNCTION_NAME = /^(COUNT|SUM|AVG|MIN|MAX|APPROX_COUNT_DISTINCT|APPROX_DISTINCT|STDDEV|STDDEV_POP|STDDEV_SAMP|VARIANCE|VAR_POP|VAR_SAMP)$/i;
const KEY_QUALIFIER_FIELD_PATTERN = /^(?:[a-z0-9]+__)?kq_[a-z0-9_]+$/i;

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
 * Build a Data-Space-aware starter SQL header. Returns a comment-only header by default
 * unless `sampleObjectName` is explicitly provided.
 */
export function buildStarterSql(
  dataspace: string,
  options: { prefix?: string; sampleObjectName?: string } = {}
): string {
  const ds = dataspace.trim() || DEFAULT_DATASPACE;
  const prefix = options.prefix?.trim().replace(/_+$/, '');
  const header = prefix
    ? `-- Data 360 Query Studio · Data Space: ${ds} (prefix: ${prefix})`
    : `-- Data 360 Query Studio · Data Space: ${ds}`;
  const sampleObj = options.sampleObjectName?.trim();
  if (sampleObj) {
    return `${header}\nSELECT *\nFROM ${sampleObj}\nLIMIT 50`;
  }
  return `${header}\n`;
}

/**
 * Validate or double-quote a Data 360 object name as a single SQL identifier so
 * untrusted strings cannot inject SQL clauses into generated queries.
 */
export function formatSafeSqlIdentifier(objectName: string): string {
  const cleanName = objectName.trim();
  if (!cleanName || /[\r\n\0]/.test(cleanName)) {
    throw new Error('Object name must be a non-empty single-line SQL identifier.');
  }
  if (SF_IDENTIFIER_PATTERN.test(cleanName)) {
    return cleanName;
  }
  return `"${cleanName.replace(/"/g, '""')}"`;
}

/**
 * Build a basic SELECT preview query for a Data 360 object (DMO, DLO, or CI).
 */
export function buildPreviewSql(objectName: string, limit = 50): string {
  const safeIdentifier = formatSafeSqlIdentifier(objectName);
  const floored = Number.isFinite(limit) ? Math.floor(limit) : 50;
  const safeLimit = floored >= 1 ? floored : 50;
  return `SELECT *\nFROM ${safeIdentifier}\nLIMIT ${safeLimit}`;
}

/**
 * Build a SELECT COUNT(*) query for a Data 360 object (DMO, DLO, or CI).
 */
export function buildCountSql(objectName: string): string {
  const safeIdentifier = formatSafeSqlIdentifier(objectName);
  return `SELECT COUNT(*)\nFROM ${safeIdentifier}`;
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

function isStringLiteralToken(text: string): boolean {
  return text.startsWith("'");
}

function isQuotedIdentifierToken(text: string): boolean {
  return text.startsWith('"') && text.endsWith('"');
}

function unquoteSqlIdentifier(text: string): string {
  return isQuotedIdentifierToken(text) ? text.slice(1, -1).replace(/""/g, '"') : text;
}

function isUnquotedKeyword(tokens: readonly SqlToken[], idx: number): string | null {
  const text = tokens[idx]?.text;
  if (!text || isStringLiteralToken(text) || isQuotedIdentifierToken(text)) return null;
  if (tokens[idx - 1]?.text === '.') return null;
  if (tokens[idx + 1]?.text === '(') return null;
  return text.toUpperCase();
}

const SET_OPERATOR_KEYWORDS = new Set(['UNION', 'INTERSECT', 'EXCEPT']);

function findMatchingSelectBeforeFrom(tokens: readonly SqlToken[], fromIndex: number): number {
  let depth = 0;
  for (let i = fromIndex - 1; i >= 0; i--) {
    const tok = tokens[i].text;
    if (tok === ')') depth++;
    else if (tok === '(') depth--;
    else if (depth === 0 && isUnquotedKeyword(tokens, i) === 'SELECT') return i;
  }
  return -1;
}

function hasGroupByInBranch(tokens: readonly SqlToken[], fromIndex: number): boolean {
  let depth = 0;
  for (let i = fromIndex + 1; i < tokens.length; i++) {
    const tok = tokens[i].text;
    if (tok === '(') depth++;
    else if (tok === ')') depth--;
    else if (depth === 0) {
      const kw = isUnquotedKeyword(tokens, i);
      if (kw === 'GROUP') return true;
      if (kw && SET_OPERATOR_KEYWORDS.has(kw)) break;
    }
  }
  return false;
}

function isAggregateOnlyProjection(tokens: readonly SqlToken[], selectIdx: number, fromIndex: number): boolean {
  let sawAggregate = false;
  let itemDepth = 0;
  let aggItemOpen = false;
  let expectBareAlias = false;
  for (let i = selectIdx + 1; i < fromIndex; i++) {
    const tok = tokens[i].text;
    if (tok === '(') { itemDepth++; expectBareAlias = false; continue; }
    if (tok === ')') {
      itemDepth = Math.max(0, itemDepth - 1);
      if (itemDepth === 0 && aggItemOpen) { aggItemOpen = false; expectBareAlias = true; }
      continue;
    }
    if (itemDepth > 0) continue;
    if (tok === '*') return false;
    if (tok === ',') { expectBareAlias = false; aggItemOpen = false; continue; }
    if (isStringLiteralToken(tok) || /^\d/.test(tok)) { expectBareAlias = false; continue; }
    const upper = tok.toUpperCase();
    if (upper === 'DISTINCT' || upper === 'ALL' || upper === 'AS') {
      if (upper === 'AS' && i + 1 < fromIndex) i++;
      expectBareAlias = false;
      continue;
    }
    if (AGGREGATE_FUNCTION_NAME.test(tok) && tokens[i + 1]?.text === '(') {
      sawAggregate = true; aggItemOpen = true; expectBareAlias = false;
      continue;
    }
    if ((upper === 'FILTER' || upper === 'OVER') && tokens[i + 1]?.text === '(') {
      aggItemOpen = true; expectBareAlias = false; continue;
    }
    if (expectBareAlias && /^[A-Za-z_"`][A-Za-z0-9_$.`"]*$/.test(tok) && (i + 1 === fromIndex || tokens[i + 1]?.text === ',')) {
      expectBareAlias = false; continue;
    }
    if (tokens[i - 1]?.text?.toUpperCase() === 'AS') continue;
    return false;
  }
  return sawAggregate;
}

function isUngroupedTopLevelAggregate(tokens: readonly SqlToken[], fromIndex: number): boolean {
  const selectIdx = findMatchingSelectBeforeFrom(tokens, fromIndex);
  if (selectIdx === -1 || selectIdx + 1 >= fromIndex) return false;
  if (hasGroupByInBranch(tokens, fromIndex)) return false;
  return isAggregateOnlyProjection(tokens, selectIdx, fromIndex);
}

function isKeyQualifierComparison(tokens: readonly SqlToken[], idx: number): boolean {
  const tok = tokens[idx].text;
  if (isStringLiteralToken(tok)) return false;
  if (!KEY_QUALIFIER_FIELD_PATTERN.test(unquoteSqlIdentifier(tok))) return false;
  if (tokens[idx + 1]?.text === '(') return false;

  const t1 = tokens[idx + 1]?.text;
  const t2 = tokens[idx + 2]?.text;
  const rightOpEnd =
    t1 === '=' ? idx + 1 : (t1 === '!' && t2 === '=') || (t1 === '<' && t2 === '>') ? idx + 2 : -1;
  if (rightOpEnd !== -1) {
    const rhs = tokens[rightOpEnd + 1]?.text;
    if (rhs && !isStringLiteralToken(rhs) && !/^\d/.test(rhs)) return true;
  }

  const lhsStart = tokens[idx - 1]?.text === '.' && idx >= 2 ? idx - 2 : idx;
  const prev1 = tokens[lhsStart - 1]?.text;
  const prev2 = tokens[lhsStart - 2]?.text;
  const opStartIdx =
    (prev1 === '=' && prev2 === '!') || (prev1 === '>' && prev2 === '<')
      ? lhsStart - 2
      : prev1 === '=' && prev2 !== '<' && prev2 !== '>' && prev2 !== '!'
        ? lhsStart - 1
        : -1;
  if (opStartIdx > 0) {
    const lhsPrev = tokens[opStartIdx - 1]?.text;
    if (lhsPrev && !isStringLiteralToken(lhsPrev) && !/^\d/.test(lhsPrev)) return true;
  }
  return false;
}

function isSqlPaginationOffset(tokens: readonly SqlToken[], idx: number): boolean {
  const nextTok = tokens[idx + 1]?.text ?? '';
  return /^\d+$/.test(nextTok) || nextTok === '?' || nextTok === '$' || nextTok === ':';
}

interface SqlAdvisoryScan {
  topLevelFromIndices: number[];
  hasTopLevelLimitOrFetch: boolean;
  hasSqlOffset: boolean;
  hasKqEqualityJoin: boolean;
}

function scanSqlAdvisories(tokens: readonly SqlToken[]): SqlAdvisoryScan {
  let depth = 0;
  const topLevelFromIndices: number[] = [];
  let hasTopLevelLimitOrFetch = false;
  let hasSqlOffset = false;
  let hasKqEqualityJoin = false;

  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i].text;
    if (tok === '(') { depth++; continue; }
    if (tok === ')') { depth = Math.max(0, depth - 1); continue; }

    const kw = isUnquotedKeyword(tokens, i);
    if (depth === 0) {
      if (kw === 'FROM' && isUnquotedKeyword(tokens, i - 1) !== 'DISTINCT') {
        topLevelFromIndices.push(i);
      } else if (kw === 'LIMIT' || kw === 'FETCH') {
        hasTopLevelLimitOrFetch = true;
      }
    }
    if (kw === 'OFFSET' && isSqlPaginationOffset(tokens, i)) {
      hasSqlOffset = true;
    }
    if (!hasKqEqualityJoin && isKeyQualifierComparison(tokens, i)) {
      hasKqEqualityJoin = true;
    }
  }
  return { topLevelFromIndices, hasTopLevelLimitOrFetch, hasSqlOffset, hasKqEqualityJoin };
}

/**
 * Analyze read-only Data 360 SQL for credit-usage, pagination, and Key Qualifier (`KQ_*`) traps.
 * Skips comments, string literals, `EXPLAIN`/`SHOW`/`DESCRIBE`, single-value `SELECT 1`,
 * bounded `LIMIT`/`FETCH` queries, and ungrouped `COUNT(*)` / aggregate checks.
 */
export function analyzeData360SqlAdvisories(sql: string): string[] {
  const trimmed = sql.trim();
  if (!trimmed) return [];
  const parsed = tokenizeSql(trimmed);
  if (!parsed.ok || parsed.tokens.length === 0 || NON_QUERY_INSPECT_VERB.test(parsed.tokens[0].text)) {
    return [];
  }

  const scan = scanSqlAdvisories(parsed.tokens);
  const warnings: string[] = [];
  const needsLimitAdvisory =
    scan.topLevelFromIndices.length > 0 &&
    !scan.hasTopLevelLimitOrFetch &&
    scan.topLevelFromIndices.some((fromIdx) => !isUngroupedTopLevelAggregate(parsed.tokens, fromIdx));

  if (needsLimitAdvisory) {
    warnings.push(
      'Query has no LIMIT/FETCH clause — Data 360 Queries credits bill based on source rows scanned; add LIMIT when exploring large tables.'
    );
  }
  if (scan.hasSqlOffset) {
    warnings.push(
      'SQL OFFSET still scans and bills skipped rows on each execution — prefer Query Studio Prev/Next pagination over cached results.'
    );
  }
  if (scan.hasKqEqualityJoin) {
    warnings.push(
      'Joining or comparing Key Qualifier (KQ_*) columns with = or != can silently drop NULL rows in Data 360 — use IS NOT DISTINCT FROM.'
    );
  }
  return warnings;
}

/**
 * Parse a Salesforce API version string (`v66.0` or `66.0`) into its major integer (e.g. `66`).
 */
export function parseApiVersionMajor(version: string): number {
  const match = /^v?(\d+)(?:\.\d+)?$/i.exec(version.trim());
  if (!match) return 0;
  const major = Number.parseInt(match[1], 10);
  return Number.isFinite(major) ? major : 0;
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
 * Forwards `live=true` and `noCache=true` when explicitly requested, validates
 * lookup keys/IDs, and prevents dot-segment path traversal outside `/ssot/data-graphs/data/`.
 */
export function buildDataGraphQueryPath(
  apiVersion: string,
  input: DataGraphQueryInput
): BuiltDataGraphRequest {
  const version = apiVersion || DEFAULT_API_VERSION;
  const entityName = validateSalesforceIdentifier(input.graphEntityName, 'Data Graph entity name');
  const dataspace = (input.dataspace || DEFAULT_DATASPACE).trim() || DEFAULT_DATASPACE;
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

  const effectiveLive = Boolean(input.live);
  if (effectiveLive) {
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

export function isInactiveRelationship(rel: Pick<D360RelationshipInfo, 'status'>): boolean {
  return Boolean(rel.status && rel.status.trim().toUpperCase() === 'INACTIVE');
}

export function dedupeRelationships(
  ...lists: ReadonlyArray<readonly D360RelationshipInfo[] | undefined>
): D360RelationshipInfo[] | undefined {
  const byKey = new Map<string, D360RelationshipInfo>();
  for (const list of lists) {
    if (!list?.length) continue;
    for (const rel of list) {
      const fromObject = rel.fromObject?.trim();
      const fromField = rel.fromField?.trim();
      const toObject = rel.toObject?.trim();
      const toField = rel.toField?.trim();
      if (!fromObject || !fromField || !toObject || !toField) continue;
      const key = `${fromObject.toLowerCase()}.${fromField.toLowerCase()}->${toObject.toLowerCase()}.${toField.toLowerCase()}`;
      const existing = byKey.get(key);
      if (!existing) {
        byKey.set(key, {
          ...(rel.name ? { name: rel.name } : {}),
          fromObject,
          fromField,
          toObject,
          toField,
          ...(rel.cardinality ? { cardinality: rel.cardinality } : {}),
          ...(rel.status ? { status: rel.status } : {})
        });
      } else {
        byKey.set(key, {
          ...existing,
          ...(rel.name && !existing.name ? { name: rel.name } : {}),
          ...(rel.cardinality && !existing.cardinality ? { cardinality: rel.cardinality } : {}),
          ...(rel.status && !existing.status ? { status: rel.status } : {})
        });
      }
    }
  }
  return byKey.size > 0 ? Array.from(byKey.values()) : undefined;
}

/**
 * Deterministically merge incremental Schema Catalog object batches by object name
 * (case-insensitive), preserving the richest field list, relationships, mapped status,
 * record count, and merged Data Space attribution.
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
    const mergedRelationships = dedupeRelationships(obj.relationships, existing.relationships);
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
      ...(mergedRelationships ? { relationships: mergedRelationships } : {}),
      totalRecords: obj.totalRecords ?? existing.totalRecords,
      ...(mergedSpaces ? { dataSpaces: mergedSpaces } : {})
    });
  };

  for (const obj of base) addOrMerge(obj);
  for (const obj of incoming) addOrMerge(obj);

  return Array.from(byKey.values()).sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * Salesforce CLI / REST signals that the stored credentials can no longer mint a session
 * (revoked or expired refresh token, invalidated session, or missing auth file).
 */
const AUTH_FAILURE_PATTERN =
  /INVALID_SESSION_ID|invalid_grant|expired access\/refresh token|NoAuthInfoFound|No authorization information found|Error authenticating with the refresh token|RefreshTokenAuthError|Session expired or invalid/i;

const AUTH_EXPIRED_MESSAGE_PATTERN =
  /Salesforce (?:session for "([^"]*)" has expired or was revoked|login for "([^"]*)" switched to a different org)/;

/**
 * Message for an org key blocked by a credential hold: a browser login replaced the sf CLI
 * credentials behind it with another org and the user has not confirmed that yet. Matches
 * {@link extractAuthExpiredOrgKey} so the UI offers "Refresh credentials".
 */
export function buildCredentialHoldMessage(orgKey: string): string {
  return (
    `Salesforce login for "${orgKey}" switched to a different org and has not been confirmed. ` +
    'Open D360 Toolkit → Org & Tools and click "Refresh credentials" to keep the new login or sign in to the previous org again.'
  );
}

/** Agent- and user-facing message for credentials that need a refresh; detected by `isAuthExpiredMessage`. */
export function buildAuthExpiredMessage(orgKey: string): string {
  return (
    `Salesforce session for "${orgKey}" has expired or was revoked. ` +
    'Open D360 Toolkit → Org & Tools and click "Refresh credentials".'
  );
}

/** True when raw Salesforce CLI / REST error text indicates broken credentials (not a permissions error). */
export function isAuthFailureText(text: string | null | undefined): boolean {
  return Boolean(text && AUTH_FAILURE_PATTERN.test(text));
}

/** True when an error message (e.g. relayed over RPC) means the org needs "Refresh credentials". */
export function isAuthExpiredMessage(message: string | null | undefined): boolean {
  if (!message) return false;
  return AUTH_EXPIRED_MESSAGE_PATTERN.test(message) || isAuthFailureText(message);
}

/**
 * Org whose credentials an error says need a refresh. Uses the org named in the toolkit's own
 * message; raw CLI/REST auth text without an org name is attributed to `fallbackOrgKey`.
 * Returns null when the message is not an auth failure.
 */
export function extractAuthExpiredOrgKey(
  message: string | null | undefined,
  fallbackOrgKey: string | null | undefined
): string | null {
  if (!message || !isAuthExpiredMessage(message)) return null;
  const match = AUTH_EXPIRED_MESSAGE_PATTERN.exec(message);
  const named = (match?.[1] ?? match?.[2])?.trim();
  return named || fallbackOrgKey || null;
}
