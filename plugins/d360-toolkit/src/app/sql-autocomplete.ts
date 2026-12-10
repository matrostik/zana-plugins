import type { Completion, CompletionContext, CompletionResult, CompletionSource } from '@codemirror/autocomplete';
import type { D360FieldInfo, D360ObjectSummary, SchemaCatalog } from '../shared/types.ts';
import {
  buildRelationshipGraph,
  findBestJoinEdge,
  resolveKeyQualifierPair,
  type JoinGraphEdge
} from './sql-join-helper.ts';

export type DescribeObjectFn = (objectName: string) => Promise<D360ObjectSummary | null | void>;

export interface QueryTableRef {
  object: D360ObjectSummary;
  alias?: string;
}

export interface ParsedQueryTables {
  refs: QueryTableRef[];
  byQualifier: Map<string, D360ObjectSummary>;
}

const RELATIONSHIP_GRAPH_CACHE = new WeakMap<readonly D360ObjectSummary[], Map<string, JoinGraphEdge[]>>();

function getCachedRelationshipGraph(objects: readonly D360ObjectSummary[]): Map<string, JoinGraphEdge[]> {
  let cached = RELATIONSHIP_GRAPH_CACHE.get(objects);
  if (!cached) {
    cached = buildRelationshipGraph(objects);
    RELATIONSHIP_GRAPH_CACHE.set(objects, cached);
  }
  return cached;
}

const RESERVED_ALIAS_KEYWORDS = new Set([
  'SELECT',
  'FROM',
  'WHERE',
  'JOIN',
  'INNER',
  'LEFT',
  'RIGHT',
  'FULL',
  'OUTER',
  'CROSS',
  'NATURAL',
  'ON',
  'USING',
  'GROUP',
  'ORDER',
  'HAVING',
  'LIMIT',
  'OFFSET',
  'FETCH',
  'UNION',
  'INTERSECT',
  'EXCEPT',
  'SET',
  'VALUES',
  'INTO',
  'AND',
  'OR',
  'NOT',
  'AS',
  'CASE',
  'WHEN',
  'THEN',
  'ELSE',
  'END',
  'DISTINCT',
  'ALL',
  'ASC',
  'DESC',
  'NULLS',
  'WITH',
  'QUALIFY',
  'WINDOW'
]);

const SQL_KEYWORD_COMPLETIONS: Completion[] = [
  'SELECT',
  'FROM',
  'WHERE',
  'JOIN',
  'LEFT JOIN',
  'INNER JOIN',
  'RIGHT JOIN',
  'FULL OUTER JOIN',
  'ON',
  'AND',
  'OR',
  'NOT',
  'IN',
  'IS NULL',
  'IS NOT NULL',
  'IS NOT DISTINCT FROM',
  'LIKE',
  'BETWEEN',
  'GROUP BY',
  'ORDER BY',
  'HAVING',
  'LIMIT',
  'OFFSET',
  'DISTINCT',
  'AS',
  'CASE',
  'WHEN',
  'THEN',
  'ELSE',
  'END',
  'ASC',
  'DESC',
  'COUNT(',
  'SUM(',
  'AVG(',
  'MIN(',
  'MAX(',
  'COALESCE(',
  'CAST('
].map((kw) => ({
  label: kw,
  type: kw.endsWith('(') ? 'function' : 'keyword',
  boost: -20
}));

const MAX_GLOBAL_FIELD_COMPLETIONS = 200;
const MAX_LAZY_DESCRIBES_PER_QUERY = 3;

function stripQuotes(identifier: string): string {
  const trimmed = identifier.trim();
  if (trimmed.length >= 2 && trimmed.startsWith('"') && trimmed.endsWith('"')) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

/**
 * Masks SQL comments and single-quoted string literals with spaces while preserving
 * string length and line structure so regex-based clause & table analysis stays accurate.
 */
export function maskSqlLiteralsAndComments(sql: string): string {
  const out: string[] = new Array(sql.length);
  let i = 0;
  while (i < sql.length) {
    const ch = sql[i];
    const next = sql[i + 1];

    // Line comment -- ...
    if (ch === '-' && next === '-') {
      while (i < sql.length && sql[i] !== '\n') {
        out[i] = ' ';
        i += 1;
      }
      continue;
    }

    // Block comment /* ... */
    if (ch === '/' && next === '*') {
      out[i] = ' ';
      out[i + 1] = ' ';
      i += 2;
      while (i < sql.length) {
        if (sql[i] === '*' && sql[i + 1] === '/') {
          out[i] = ' ';
          out[i + 1] = ' ';
          i += 2;
          break;
        }
        out[i] = sql[i] === '\n' ? '\n' : ' ';
        i += 1;
      }
      continue;
    }

    // Single-quoted string '...' (handles '' escapes)
    if (ch === "'") {
      out[i] = ' ';
      i += 1;
      while (i < sql.length) {
        if (sql[i] === "'") {
          out[i] = ' ';
          i += 1;
          if (sql[i] === "'") {
            out[i] = ' ';
            i += 1;
            continue;
          }
          break;
        }
        out[i] = sql[i] === '\n' ? '\n' : ' ';
        i += 1;
      }
      continue;
    }

    out[i] = ch;
    i += 1;
  }
  return out.join('');
}

/**
 * Returns true if the cursor position sits inside a single-quoted SQL string or comment.
 */
export function isCursorInStringOrComment(sql: string, pos: number): boolean {
  let i = 0;
  const limit = Math.min(pos, sql.length);
  while (i < limit) {
    const ch = sql[i];
    const next = sql[i + 1];

    if (ch === '-' && next === '-') {
      i += 2;
      while (i < sql.length && sql[i] !== '\n') {
        if (i === limit) return true;
        i += 1;
      }
      if (limit <= i) return true;
      continue;
    }

    if (ch === '/' && next === '*') {
      i += 2;
      let closed = false;
      while (i < sql.length) {
        if (sql[i] === '*' && sql[i + 1] === '/') {
          if (limit <= i + 1) return true;
          i += 2;
          closed = true;
          break;
        }
        i += 1;
      }
      if (!closed) return true;
      continue;
    }

    if (ch === "'") {
      i += 1;
      let closed = false;
      while (i < sql.length) {
        if (sql[i] === "'") {
          if (sql[i + 1] === "'") {
            if (limit <= i + 1) return true;
            i += 2;
            continue;
          }
          if (limit <= i) return true;
          i += 1;
          closed = true;
          break;
        }
        i += 1;
      }
      if (!closed) return true;
      continue;
    }

    i += 1;
  }
  return false;
}

/**
 * Extracts D360 objects referenced in FROM and JOIN clauses along with optional aliases.
 */
export function extractQueryTableRefs(sql: string, catalog: SchemaCatalog | null): ParsedQueryTables {
  const byQualifier = new Map<string, D360ObjectSummary>();
  const refs: QueryTableRef[] = [];
  if (!catalog || catalog.objects.length === 0) {
    return { refs, byQualifier };
  }

  const catalogByLower = new Map<string, D360ObjectSummary>();
  for (const obj of catalog.objects) {
    catalogByLower.set(obj.name.toLowerCase(), obj);
  }

  const masked = maskSqlLiteralsAndComments(sql);
  const seenKeys = new Set<string>();

  const registerRef = (rawTable: string, rawAlias?: string) => {
    const tableName = stripQuotes(rawTable);
    const obj = catalogByLower.get(tableName.toLowerCase());
    if (!obj) return;

    let alias: string | undefined;
    if (rawAlias) {
      const candidate = stripQuotes(rawAlias);
      if (candidate && !RESERVED_ALIAS_KEYWORDS.has(candidate.toUpperCase())) {
        alias = candidate;
      }
    }

    const dedupeKey = `${obj.name.toLowerCase()}::${(alias ?? '').toLowerCase()}`;
    if (!seenKeys.has(dedupeKey)) {
      seenKeys.add(dedupeKey);
      refs.push({ object: obj, alias });
    }
    byQualifier.set(obj.name.toLowerCase(), obj);
    if (alias) {
      byQualifier.set(alias.toLowerCase(), obj);
    }
  };

  // Match FROM / JOIN <tableName> [AS <alias> | <alias>]
  const clauseRegex =
    /\b(?:FROM|JOIN)\s+("(?:[^"]+)"|[A-Za-z_][\w$]*)(?:\s+(?:AS\s+)?("(?:[^"]+)"|[A-Za-z_][\w$]*))?/gi;
  let match: RegExpExecArray | null;
  while ((match = clauseRegex.exec(masked)) !== null) {
    registerRef(match[1], match[2]);

    // Handle comma-separated tables in a FROM list: FROM ObjA a, ObjB b
    if (match[0].trimStart().toUpperCase().startsWith('FROM')) {
      let cursor = clauseRegex.lastIndex;
      while (cursor < masked.length) {
        const rest = masked.slice(cursor);
        const commaMatch = /^\s*,\s*("(?:[^"]+)"|[A-Za-z_][\w$]*)(?:\s+(?:AS\s+)?("(?:[^"]+)"|[A-Za-z_][\w$]*))?/i.exec(
          rest
        );
        if (!commaMatch) break;
        registerRef(commaMatch[1], commaMatch[2]);
        cursor += commaMatch[0].length;
      }
    }
  }

  return { refs, byQualifier };
}

function isJoinObjectContext(maskedBeforeCursor: string): boolean {
  return /\b(?:(?:INNER|LEFT|RIGHT|FULL|CROSS|NATURAL)\s+)?(?:OUTER\s+)?JOIN\s+(?:"[^"]*"|[A-Za-z0-9_$]*)$/i.test(
    maskedBeforeCursor
  );
}

function isJoinOnClauseContext(maskedBeforeCursor: string): boolean {
  return /\bJOIN\s+(?:"[^"]+"|[A-Za-z_][\w$]*)(?:\s+(?:AS\s+)?(?:"[^"]+"|[A-Za-z_][\w$]*))?\s+ON\s+(?:[A-Za-z0-9_$.]*)$/i.test(
    maskedBeforeCursor
  );
}

function isObjectClauseContext(maskedBeforeCursor: string): boolean {
  // Directly after FROM / JOIN / INTO (with optional partial identifier being typed)
  if (
    /\b(?:FROM|(?:(?:INNER|LEFT|RIGHT|FULL|CROSS|NATURAL)\s+)?(?:OUTER\s+)?JOIN|INTO)\s+(?:"[^"]*"|[A-Za-z0-9_$]*)$/i.test(
      maskedBeforeCursor
    )
  ) {
    return true;
  }

  // Comma inside a FROM table list (e.g. "FROM ObjA a, ObjB")
  const fromMatch = /\bFROM\b/gi;
  let lastFromEnd = -1;
  let m: RegExpExecArray | null;
  while ((m = fromMatch.exec(maskedBeforeCursor)) !== null) {
    lastFromEnd = m.index + m[0].length;
  }
  if (lastFromEnd >= 0) {
    const tail = maskedBeforeCursor.slice(lastFromEnd);
    const hasFollowingClause = /\b(?:WHERE|GROUP|ORDER|HAVING|LIMIT|OFFSET|UNION|EXCEPT|INTERSECT|SELECT|ON)\b/i.test(
      tail
    );
    if (!hasFollowingClause && /,\s*(?:"[^"]*"|[A-Za-z0-9_$]*)$/.test(tail)) {
      return true;
    }
  }

  return false;
}

function formatFieldDetail(field: D360FieldInfo, ownerLabel?: string): string {
  const parts: string[] = [];
  if (field.type) parts.push(field.type);
  if (field.isPrimaryKey) parts.push('PK');
  else if (field.isForeignKey) parts.push('FK');
  if (ownerLabel) parts.push(ownerLabel);
  return parts.join(' · ');
}

function buildFieldCompletion(
  field: D360FieldInfo,
  ownerObj: D360ObjectSummary,
  options: { label?: string; ownerDetail?: string; baseBoost: number }
): Completion {
  const pkBonus = field.isPrimaryKey ? 2 : field.isForeignKey ? 1 : 0;
  const infoParts: string[] = [];
  if (field.displayName && field.displayName !== field.name) {
    infoParts.push(field.displayName);
  }
  infoParts.push(`${ownerObj.name} (${ownerObj.kind.toUpperCase()})`);
  return {
    label: options.label ?? field.name,
    type: 'property',
    detail: formatFieldDetail(field, options.ownerDetail),
    info: infoParts.join(' — '),
    boost: options.baseBoost + pkBonus
  };
}

function buildObjectCompletion(
  obj: D360ObjectSummary,
  baseBoost: number,
  relationHint?: string
): Completion {
  const detailParts = [obj.kind.toUpperCase()];
  if (relationHint) detailParts.push(relationHint);
  else if (obj.fields.length > 0) detailParts.push(`${obj.fields.length}f`);
  if (!obj.mapped) detailParts.push('unmapped');
  return {
    label: obj.name,
    type: 'class',
    detail: detailParts.join(' · '),
    info: obj.displayName && obj.displayName !== obj.name ? obj.displayName : undefined,
    boost: baseBoost + (obj.mapped ? 2 : 0)
  };
}

function buildJoinOnCompletions(
  refsBeforeCursor: readonly QueryTableRef[],
  catalog: SchemaCatalog | null
): Completion[] {
  if (!catalog || refsBeforeCursor.length < 2) return [];
  const rightRef = refsBeforeCursor[refsBeforeCursor.length - 1];
  const leftRefs = refsBeforeCursor.slice(0, -1);
  const graph = getCachedRelationshipGraph(catalog.objects);
  const completions: Completion[] = [];
  const seenLabels = new Set<string>();

  for (const leftRef of leftRefs) {
    const directEdges = (graph.get(leftRef.object.name.toLowerCase()) ?? []).filter(
      (e) => e.toObject.toLowerCase() === rightRef.object.name.toLowerCase()
    );
    const candidates: JoinGraphEdge[] = directEdges.length > 0 ? directEdges : [];
    if (candidates.length === 0) {
      const fallback = findBestJoinEdge(leftRef.object, rightRef.object, graph);
      if (fallback) candidates.push(fallback);
    }

    const leftQualifier = leftRef.alias ?? leftRef.object.name;
    const rightQualifier = rightRef.alias ?? rightRef.object.name;

    for (const edge of candidates) {
      const baseCond = `${leftQualifier}.${edge.fromField} = ${rightQualifier}.${edge.toField}`;
      const kqPair = resolveKeyQualifierPair(leftRef.object, edge.fromField, rightRef.object, edge.toField);
      const sourceLabel = edge.source === 'relationship' ? 'D360 relationship' : 'PK/FK match';

      if (kqPair.leftKeyQualifier && kqPair.rightKeyQualifier) {
        const kqCond = `${baseCond}\n  AND ${leftQualifier}.${kqPair.leftKeyQualifier} IS NOT DISTINCT FROM ${rightQualifier}.${kqPair.rightKeyQualifier}`;
        if (!seenLabels.has(kqCond)) {
          seenLabels.add(kqCond);
          completions.push({
            label: `${baseCond} (+ KQ_)`,
            apply: kqCond,
            type: 'interface',
            detail: `${sourceLabel} · null-safe KQ_`,
            info: kqCond,
            boost: edge.source === 'relationship' ? 95 : 85
          });
        }
      }

      if (!seenLabels.has(baseCond)) {
        seenLabels.add(baseCond);
        completions.push({
          label: baseCond,
          apply: baseCond,
          type: 'interface',
          detail: sourceLabel,
          info: edge.cardinality ? `${edge.fromObject} -> ${edge.toObject} (${edge.cardinality})` : undefined,
          boost: edge.source === 'relationship' ? 90 : 80
        });
      }
    }
  }

  return completions;
}

export interface D360CompletionSourceOptions {
  getCatalog: () => SchemaCatalog | null;
  describeObject?: DescribeObjectFn;
}

/**
 * Context-aware Data 360 SQL autocomplete source:
 * - Resolves `alias.` and `ObjectName.` dot-qualified field completions (case-insensitive)
 * - Suggests objects (DMOs, DLOs, CIs) after FROM / JOIN, boosting related objects after JOIN
 * - Suggests relationship-aware join conditions (with null-safe KQ_ pairs) after JOIN ... ON
 * - Suggests fields of referenced FROM/JOIN objects in SELECT / WHERE / ON / GROUP BY / ORDER BY
 * - Lazily triggers `describeObject` when a referenced object's fields haven't loaded yet
 * - Falls back to catalog object & field discovery even before a FROM clause is written
 */
export function createD360SqlCompletionSource({
  getCatalog,
  describeObject
}: D360CompletionSourceOptions): CompletionSource {
  const describedAttempts = new Map<string, Promise<D360ObjectSummary | null | void>>();
  let lastCatalogScope = '';

  const ensureFieldsLoaded = async (
    obj: D360ObjectSummary,
    scopeKey: string
  ): Promise<D360ObjectSummary> => {
    if (obj.fields.length > 0 || !describeObject) return obj;
    const key = `${scopeKey}::${obj.name.toLowerCase()}`;
    let pending = describedAttempts.get(key);
    if (!pending) {
      pending = Promise.resolve(describeObject(obj.name)).catch(() => null);
      describedAttempts.set(key, pending);
    }
    const described = await pending;
    if (described && described.fields.length > 0) {
      return described;
    }
    // Check if the live catalog was updated with fields by the describe callback.
    const latest = getCatalog()?.objects.find((o) => o.name.toLowerCase() === obj.name.toLowerCase());
    return latest ?? obj;
  };

  return async (context: CompletionContext): Promise<CompletionResult | null> => {
    const catalog = getCatalog();
    const docText = context.state.doc.toString();
    const pos = context.pos;

    if (isCursorInStringOrComment(docText, pos)) {
      return null;
    }

    const scopeKey = catalog ? `${catalog.orgKey}::${catalog.dataspace}` : '';
    if (scopeKey !== lastCatalogScope) {
      lastCatalogScope = scopeKey;
      describedAttempts.clear();
    }

    const beforeCursor = docText.slice(0, pos);
    const maskedBefore = maskSqlLiteralsAndComments(beforeCursor);
    const parsedTables = extractQueryTableRefs(docText, catalog);

    // 1. Dot-qualified field completion: alias.prefix or ObjectName.prefix
    const dotMatch = /("(?:[^"]+)"|[A-Za-z_][\w$]*)\s*\.\s*([A-Za-z0-9_$]*)$/.exec(maskedBefore);
    if (dotMatch) {
      const qualifier = stripQuotes(dotMatch[1]).toLowerCase();
      const fieldPrefix = dotMatch[2];
      const matchedObj =
        parsedTables.byQualifier.get(qualifier) ??
        catalog?.objects.find((o) => o.name.toLowerCase() === qualifier);

      if (!matchedObj) return null;

      const hydrated = await ensureFieldsLoaded(matchedObj, scopeKey);
      if (hydrated.fields.length === 0) return null;

      return {
        from: pos - fieldPrefix.length,
        options: hydrated.fields.map((f) => buildFieldCompletion(f, hydrated, { baseBoost: 50 })),
        validFor: /^[A-Za-z0-9_$]*$/
      };
    }

    const wordMatch = context.matchBefore(/[A-Za-z0-9_$]+/);
    const prefix = wordMatch?.text ?? '';
    const fromPos = wordMatch ? wordMatch.from : pos;

    // Without explicit Ctrl+Space, wait until the user types at least 1 identifier char.
    if (!context.explicit && prefix.length === 0) {
      return null;
    }

    // 2. Object completion in FROM / JOIN / comma-table-list clauses
    if (isObjectClauseContext(maskedBefore)) {
      if (!catalog || catalog.objects.length === 0) {
        return context.explicit
          ? { from: fromPos, options: SQL_KEYWORD_COMPLETIONS, validFor: /^[A-Za-z0-9_$]*$/ }
          : null;
      }

      const relatedByTarget = new Map<string, string>();
      if (isJoinObjectContext(maskedBefore) && parsedTables.refs.length > 0) {
        const graph = getCachedRelationshipGraph(catalog.objects);
        for (const ref of parsedTables.refs) {
          for (const edge of graph.get(ref.object.name.toLowerCase()) ?? []) {
            const targetKey = edge.toObject.toLowerCase();
            if (!relatedByTarget.has(targetKey)) {
              relatedByTarget.set(targetKey, `related via ${edge.toField}`);
            }
          }
        }
      }

      return {
        from: fromPos,
        options: catalog.objects.map((obj) => {
          const hint = relatedByTarget.get(obj.name.toLowerCase());
          return buildObjectCompletion(obj, hint ? 70 : 40, hint);
        }),
        validFor: /^[A-Za-z0-9_$]*$/
      };
    }

    // 3. Field & identifier completion in SELECT / WHERE / ON / GROUP BY / ORDER BY / general SQL
    const options: Completion[] = [];
    let truncatedGlobalFields = false;

    if (parsedTables.refs.length > 0) {
      const hydratedRefs: QueryTableRef[] = [];
      let lazyDescribesUsed = 0;

      for (const ref of parsedTables.refs) {
        if (ref.object.fields.length === 0 && describeObject && lazyDescribesUsed < MAX_LAZY_DESCRIBES_PER_QUERY) {
          lazyDescribesUsed += 1;
          hydratedRefs.push({
            ...ref,
            object: await ensureFieldsLoaded(ref.object, scopeKey)
          });
        } else {
          hydratedRefs.push(ref);
        }
      }

      // 3a. Relationship-aware JOIN ... ON condition completions
      if (isJoinOnClauseContext(maskedBefore)) {
        const refsBefore = extractQueryTableRefs(beforeCursor, catalog).refs;
        const hydratedByName = new Map(hydratedRefs.map((r) => [r.object.name.toLowerCase(), r.object]));
        const hydratedBefore = refsBefore.map((r) => ({
          ...r,
          object: hydratedByName.get(r.object.name.toLowerCase()) ?? r.object
        }));
        options.push(...buildJoinOnCompletions(hydratedBefore, catalog));
      }

      const multiTable = hydratedRefs.length > 1;
      const fieldNameCounts = new Map<string, number>();
      if (multiTable) {
        for (const ref of hydratedRefs) {
          for (const field of ref.object.fields) {
            const key = field.name.toLowerCase();
            fieldNameCounts.set(key, (fieldNameCounts.get(key) ?? 0) + 1);
          }
        }
      }

      for (const ref of hydratedRefs) {
        const ownerTag = ref.alias ?? ref.object.name;
        for (const field of ref.object.fields) {
          const isAmbiguous = multiTable && (fieldNameCounts.get(field.name.toLowerCase()) ?? 0) > 1;
          options.push(
            buildFieldCompletion(field, ref.object, {
              label: isAmbiguous ? `${ownerTag}.${field.name}` : field.name,
              ownerDetail: multiTable ? ownerTag : undefined,
              baseBoost: 40
            })
          );
        }
        if (ref.alias) {
          options.push({
            label: ref.alias,
            type: 'variable',
            detail: `alias · ${ref.object.name}`,
            boost: 25
          });
        }
      }

      // Also include catalog objects at lower boost so users can still autocomplete object names.
      if (catalog) {
        const refNames = new Set(hydratedRefs.map((r) => r.object.name.toLowerCase()));
        for (const obj of catalog.objects) {
          options.push(buildObjectCompletion(obj, refNames.has(obj.name.toLowerCase()) ? 15 : -5));
        }
      }
    } else if (catalog && catalog.objects.length > 0) {
      // No FROM clause yet: suggest objects + matching fields across catalog.
      for (const obj of catalog.objects) {
        options.push(buildObjectCompletion(obj, 10));
      }

      const prefixLower = prefix.toLowerCase();
      if (prefixLower.length >= 2 || context.explicit) {
        let addedFields = 0;
        const seenGlobal = new Set<string>();
        outer: for (const obj of catalog.objects) {
          for (const field of obj.fields) {
            if (prefixLower && !field.name.toLowerCase().includes(prefixLower)) continue;
            const dedupeKey = `${field.name.toLowerCase()}::${obj.name.toLowerCase()}`;
            if (seenGlobal.has(dedupeKey)) continue;
            seenGlobal.add(dedupeKey);
            options.push(
              buildFieldCompletion(field, obj, {
                ownerDetail: obj.name,
                baseBoost: 5
              })
            );
            addedFields += 1;
            if (addedFields >= MAX_GLOBAL_FIELD_COMPLETIONS) {
              truncatedGlobalFields = true;
              break outer;
            }
          }
        }
      }
    }

    options.push(...SQL_KEYWORD_COMPLETIONS);

    if (options.length === 0) return null;

    return {
      from: fromPos,
      options,
      validFor: truncatedGlobalFields ? undefined : /^[A-Za-z0-9_$]*$/
    };
  };
}
