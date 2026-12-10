import { formatSafeSqlIdentifier } from '../shared/d360-utils.ts';
import type {
  D360FieldInfo,
  D360ObjectKind,
  D360ObjectSummary,
  D360RelationshipInfo,
  SchemaCatalog
} from '../shared/types.ts';
import { extractQueryTableRefs, maskSqlLiteralsAndComments } from './sql-autocomplete.ts';

export type SqlJoinType = 'INNER JOIN' | 'LEFT JOIN' | 'RIGHT JOIN' | 'FULL OUTER JOIN' | 'CROSS JOIN';
export type JoinConditionSource = 'relationship' | 'heuristic' | 'manual';

export const SQL_JOIN_TYPES: readonly SqlJoinType[] = [
  'LEFT JOIN',
  'INNER JOIN',
  'RIGHT JOIN',
  'FULL OUTER JOIN',
  'CROSS JOIN'
] as const;

export interface JoinGraphEdge {
  fromObject: string;
  fromField: string;
  toObject: string;
  toField: string;
  cardinality?: string;
  relationshipName?: string;
  source: 'relationship' | 'heuristic';
  reversed?: boolean;
}

export interface JoinStep {
  id: string;
  leftAlias: string;
  leftObjectName: string;
  leftField: string;
  joinType: SqlJoinType;
  rightObjectName: string;
  rightAlias: string;
  rightField: string;
  source: JoinConditionSource;
  cardinality?: string;
  relationshipName?: string;
  includeKeyQualifier: boolean;
  leftKeyQualifier?: string;
  rightKeyQualifier?: string;
}

export interface JoinTableNode {
  objectName: string;
  alias: string;
}

export interface SuggestedJoinTarget {
  targetObjectName: string;
  displayName: string;
  kind: D360ObjectKind;
  hops: 1 | 2;
  edges: JoinGraphEdge[];
  anchorAlias: string;
  anchorObjectName: string;
  bridgeObjectName?: string;
  source: 'relationship' | 'heuristic';
}

const RESERVED_SHORT_ALIASES = new Set([
  'as',
  'at',
  'by',
  'do',
  'go',
  'if',
  'in',
  'is',
  'no',
  'of',
  'on',
  'or',
  'to',
  'all',
  'and',
  'any',
  'asc',
  'end',
  'for',
  'key',
  'not',
  'row',
  'set',
  'top',
  'sql'
]);

const GENERIC_AUDIT_FIELDS = new Set([
  'createdbyid',
  'lastmodifiedbyid',
  'ownerid',
  'systemmodstamp',
  'createddate',
  'lastmodifieddate',
  'ssot__datasourceid__c',
  'ssot__datasourceobjectid__c',
  'ssot__internalorganizationid__c'
]);

function stripD360Affixes(objectName: string): string {
  let clean = objectName.trim();
  clean = clean.replace(/__(?:dlm|dll|cio|c)$/i, '');
  clean = clean.replace(/^ssot__/i, '');
  // Strip custom dataspace prefix like "mkt_" if a meaningful suffix remains
  const underscoreIdx = clean.indexOf('_');
  if (underscoreIdx > 0 && underscoreIdx <= 6 && clean.length - underscoreIdx > 4) {
    const after = clean.slice(underscoreIdx + 1);
    if (/^[A-Za-z]/.test(after)) {
      clean = after.replace(/^_+/, '');
    }
  }
  return clean || objectName.trim();
}

function splitPascalWords(stem: string): string[] {
  const normalized = stem.replace(/[^A-Za-z0-9]+/g, ' ').trim();
  if (!normalized) return [];
  const words: string[] = [];
  for (const part of normalized.split(/\s+/)) {
    const camelParts = part.match(/[A-Z]?[a-z]+|[A-Z]+(?=[A-Z][a-z]|\d|$)|\d+/g);
    if (camelParts) {
      words.push(...camelParts);
    } else if (part) {
      words.push(part);
    }
  }
  return words;
}

/**
 * Generates a short, readable, collision-free SQL table alias for a Data 360 object name.
 * Examples: `ssot__Individual__dlm` -> `ind`, `ssot__ContactPointEmail__dlm` -> `cpe`.
 */
export function generateTableAlias(objectName: string, usedAliases: ReadonlySet<string>): string {
  const usedLower = new Set(Array.from(usedAliases, (a) => a.toLowerCase()));
  const stem = stripD360Affixes(objectName);
  const words = splitPascalWords(stem);

  const candidates: string[] = [];
  if (words.length >= 2) {
    candidates.push(words.map((w) => w[0]).join('').toLowerCase());
    if (words.length === 2) {
      candidates.push(`${words[0].slice(0, 2)}${words[1][0]}`.toLowerCase());
    }
  }
  if (words.length >= 1) {
    candidates.push(words[0].slice(0, 3).toLowerCase());
    candidates.push(words[0].slice(0, 4).toLowerCase());
    candidates.push(words[0].slice(0, 2).toLowerCase());
  }
  const compact = stem.replace(/[^A-Za-z0-9]/g, '').toLowerCase();
  if (compact) {
    candidates.push(compact.slice(0, 3));
    candidates.push(compact.slice(0, 5));
  }

  const isUsable = (candidate: string): boolean =>
    /^[a-z][a-z0-9_]*$/.test(candidate) &&
    !RESERVED_SHORT_ALIASES.has(candidate) &&
    !usedLower.has(candidate);

  for (const candidate of candidates) {
    if (isUsable(candidate)) return candidate;
  }

  const base =
    candidates.find((c) => /^[a-z][a-z0-9_]*$/.test(c) && !RESERVED_SHORT_ALIASES.has(c)) ?? 't';
  for (let n = 2; n < 100; n += 1) {
    const numbered = `${base}${n}`;
    if (!usedLower.has(numbered)) return numbered;
  }
  return `t_${usedLower.size + 1}`;
}

function findField(obj: D360ObjectSummary | undefined, fieldName: string): D360FieldInfo | undefined {
  if (!obj || !fieldName) return undefined;
  const lower = fieldName.toLowerCase();
  return obj.fields.find((f) => f.name.toLowerCase() === lower);
}

function resolveFieldKeyQualifier(obj: D360ObjectSummary | undefined, fieldName: string): string | undefined {
  if (!obj || !fieldName) return undefined;
  const field = findField(obj, fieldName);
  if (field?.keyQualifier?.trim()) {
    return field.keyQualifier.trim();
  }
  // Fallback: check if a matching `KQ_<FieldStem>` column exists on this object.
  const bareName = fieldName.replace(/^ssot__/i, '');
  const kqCandidates = [`KQ_${fieldName}`, `KQ_${bareName}`].map((c) => c.toLowerCase());
  const matched = obj.fields.find((f) => kqCandidates.includes(f.name.toLowerCase()));
  return matched?.name;
}

/**
 * Resolves the paired `KQ_` key qualifier columns for a join condition.
 * Returns both qualifiers only when both joined objects expose a key qualifier for their
 * respective join fields (e.g. non-unified DMOs), avoiding invalid `KQ_` references on
 * Unified DMOs that do not define `KQ_` columns.
 */
export function resolveKeyQualifierPair(
  leftObj: D360ObjectSummary | undefined,
  leftFieldName: string,
  rightObj: D360ObjectSummary | undefined,
  rightFieldName: string
): { leftKeyQualifier?: string; rightKeyQualifier?: string } {
  const leftKq = resolveFieldKeyQualifier(leftObj, leftFieldName);
  const rightKq = resolveFieldKeyQualifier(rightObj, rightFieldName);
  if (!leftKq || !rightKq) return {};
  return { leftKeyQualifier: leftKq, rightKeyQualifier: rightKq };
}

/**
 * Builds a bidirectional adjacency map from object names (lowercased) to known
 * Data 360 relationship edges.
 */
export function buildRelationshipGraph(
  objects: readonly D360ObjectSummary[],
  extraRelationships: readonly D360RelationshipInfo[] = []
): Map<string, JoinGraphEdge[]> {
  const graph = new Map<string, JoinGraphEdge[]>();
  const seenDirected = new Set<string>();

  const addEdge = (edge: JoinGraphEdge) => {
    const fromKey = edge.fromObject.toLowerCase();
    const toKey = edge.toObject.toLowerCase();
    if (fromKey === toKey && edge.fromField.toLowerCase() === edge.toField.toLowerCase()) {
      return;
    }
    const dedupeKey = `${fromKey}.${edge.fromField.toLowerCase()}->${toKey}.${edge.toField.toLowerCase()}`;
    if (seenDirected.has(dedupeKey)) return;
    seenDirected.add(dedupeKey);
    const list = graph.get(fromKey);
    if (list) {
      list.push(edge);
    } else {
      graph.set(fromKey, [edge]);
    }
  };

  const ingest = (rel: D360RelationshipInfo) => {
    if (rel.status && rel.status.toUpperCase() === 'INACTIVE') return;
    const fromObject = rel.fromObject?.trim();
    const fromField = rel.fromField?.trim();
    const toObject = rel.toObject?.trim();
    const toField = rel.toField?.trim();
    if (!fromObject || !fromField || !toObject || !toField) return;

    addEdge({
      fromObject,
      fromField,
      toObject,
      toField,
      cardinality: rel.cardinality,
      relationshipName: rel.name,
      source: 'relationship',
      reversed: false
    });
    addEdge({
      fromObject: toObject,
      fromField: toField,
      toObject: fromObject,
      toField: fromField,
      cardinality: invertCardinality(rel.cardinality),
      relationshipName: rel.name,
      source: 'relationship',
      reversed: true
    });
  };

  for (const obj of objects) {
    if (obj.relationships) {
      for (const rel of obj.relationships) ingest(rel);
    }
  }
  for (const rel of extraRelationships) {
    ingest(rel);
  }

  return graph;
}

function invertCardinality(cardinality: string | undefined): string | undefined {
  if (!cardinality) return undefined;
  const upper = cardinality.toUpperCase();
  if (upper === 'NTOONE' || upper === 'MANYTOONE') return 'ONETOMANY';
  if (upper === 'ONETOMANY') return 'NTOONE';
  return upper;
}

function normalizeFieldStem(name: string): string {
  return name
    .replace(/^ssot__/i, '')
    .replace(/__c$/i, '')
    .toLowerCase();
}

function isKeyLikeField(field: D360FieldInfo): boolean {
  const lower = field.name.toLowerCase();
  if (GENERIC_AUDIT_FIELDS.has(lower)) return false;
  if (field.isPrimaryKey || field.isForeignKey) return true;
  return /(?:^id$|id__c$|_id$|partyid|individualid|accountid|contactid|recordid)/i.test(lower);
}

function getPrimaryKeyField(obj: D360ObjectSummary): D360FieldInfo | undefined {
  return (
    obj.fields.find((f) => f.isPrimaryKey) ??
    obj.fields.find((f) => /^ssot__id__c$/i.test(f.name)) ??
    obj.fields.find((f) => /^id$/i.test(f.name))
  );
}

function inferHeuristicEdge(leftObj: D360ObjectSummary, rightObj: D360ObjectSummary): JoinGraphEdge | null {
  if (leftObj.fields.length === 0 || rightObj.fields.length === 0) return null;

  const leftStem = stripD360Affixes(leftObj.name).toLowerCase();
  const rightStem = stripD360Affixes(rightObj.name).toLowerCase();
  const leftPk = getPrimaryKeyField(leftObj);
  const rightPk = getPrimaryKeyField(rightObj);

  // 1. UnifiedLink bridge patterns (UnifiedRecordId__c / SourceRecordId__c)
  const isLeftLink = leftObj.name.toLowerCase().includes('unifiedlink');
  const isRightLink = rightObj.name.toLowerCase().includes('unifiedlink');
  const isLeftUnified = !isLeftLink && leftObj.name.toLowerCase().startsWith('unified');
  const isRightUnified = !isRightLink && rightObj.name.toLowerCase().startsWith('unified');

  if (isLeftUnified && isRightLink && leftPk) {
    const unifiedFk = rightObj.fields.find((f) => /unifiedrecordid/i.test(f.name));
    if (unifiedFk) {
      return {
        fromObject: leftObj.name,
        fromField: leftPk.name,
        toObject: rightObj.name,
        toField: unifiedFk.name,
        source: 'heuristic'
      };
    }
  }
  if (isLeftLink && isRightUnified && rightPk) {
    const unifiedFk = leftObj.fields.find((f) => /unifiedrecordid/i.test(f.name));
    if (unifiedFk) {
      return {
        fromObject: leftObj.name,
        fromField: unifiedFk.name,
        toObject: rightObj.name,
        toField: rightPk.name,
        source: 'heuristic'
      };
    }
  }
  if (isLeftLink && !isRightUnified && !isRightLink && rightPk) {
    const sourceFk = leftObj.fields.find((f) => /sourcerecordid/i.test(f.name));
    if (sourceFk) {
      return {
        fromObject: leftObj.name,
        fromField: sourceFk.name,
        toObject: rightObj.name,
        toField: rightPk.name,
        source: 'heuristic'
      };
    }
  }
  if (!isLeftUnified && !isLeftLink && isRightLink && leftPk) {
    const sourceFk = rightObj.fields.find((f) => /sourcerecordid/i.test(f.name));
    if (sourceFk) {
      return {
        fromObject: leftObj.name,
        fromField: leftPk.name,
        toObject: rightObj.name,
        toField: sourceFk.name,
        source: 'heuristic'
      };
    }
  }

  // 2. Left PK -> Right FK referencing Left's entity stem (or PartyId for Individual)
  if (leftPk) {
    const rightFk = rightObj.fields.find((f) => {
      if (GENERIC_AUDIT_FIELDS.has(f.name.toLowerCase())) return false;
      const fStem = normalizeFieldStem(f.name);
      if (fStem === `${leftStem}id` || fStem === `${leftStem}_id`) return true;
      if (leftStem === 'individual' && fStem === 'partyid') return true;
      return false;
    });
    if (rightFk) {
      return {
        fromObject: leftObj.name,
        fromField: leftPk.name,
        toObject: rightObj.name,
        toField: rightFk.name,
        source: 'heuristic'
      };
    }
  }

  // 3. Left FK referencing Right's entity stem -> Right PK
  if (rightPk) {
    const leftFk = leftObj.fields.find((f) => {
      if (GENERIC_AUDIT_FIELDS.has(f.name.toLowerCase())) return false;
      const fStem = normalizeFieldStem(f.name);
      if (fStem === `${rightStem}id` || fStem === `${rightStem}_id`) return true;
      if (rightStem === 'individual' && fStem === 'partyid') return true;
      return false;
    });
    if (leftFk) {
      return {
        fromObject: leftObj.name,
        fromField: leftFk.name,
        toObject: rightObj.name,
        toField: rightPk.name,
        source: 'heuristic'
      };
    }
  }

  // 4. Shared key-like field name (exact match, excluding generic audit fields)
  const rightByLower = new Map<string, D360FieldInfo>();
  for (const f of rightObj.fields) {
    rightByLower.set(f.name.toLowerCase(), f);
  }
  let bestShared: { left: D360FieldInfo; right: D360FieldInfo; score: number } | null = null;
  for (const lf of leftObj.fields) {
    if (!isKeyLikeField(lf)) continue;
    const rf = rightByLower.get(lf.name.toLowerCase());
    if (!rf || !isKeyLikeField(rf)) continue;
    let score = 1;
    if (lf.isPrimaryKey || rf.isPrimaryKey) score += 4;
    if (lf.isForeignKey || rf.isForeignKey) score += 2;
    if (!/^ssot__id__c$|^id$/i.test(lf.name)) score += 3; // prefer specific keys like PartyId__c over generic Id
    if (!bestShared || score > bestShared.score) {
      bestShared = { left: lf, right: rf, score };
    }
  }
  if (bestShared) {
    return {
      fromObject: leftObj.name,
      fromField: bestShared.left.name,
      toObject: rightObj.name,
      toField: bestShared.right.name,
      source: 'heuristic'
    };
  }

  return null;
}

/**
 * Finds the best direct join edge between `leftObj` and `rightObj`, prioritizing
 * official Data 360 relationship metadata and falling back to PK/FK heuristics.
 */
export function findBestJoinEdge(
  leftObj: D360ObjectSummary,
  rightObj: D360ObjectSummary,
  graph: Map<string, JoinGraphEdge[]>
): JoinGraphEdge | null {
  const directEdges = (graph.get(leftObj.name.toLowerCase()) ?? []).filter(
    (e) => e.toObject.toLowerCase() === rightObj.name.toLowerCase()
  );
  if (directEdges.length > 0) {
    const sorted = [...directEdges].sort((a, b) => Number(Boolean(a.reversed)) - Number(Boolean(b.reversed)));
    return sorted[0];
  }
  return inferHeuristicEdge(leftObj, rightObj);
}

/**
 * Finds the shortest join path (1-hop direct or 2-hop via a bridge object like `UnifiedLink*`)
 * from any of `activeTables` to `targetObjectName`.
 */
export function findJoinPath(
  activeTables: readonly JoinTableNode[],
  targetObjectName: string,
  objects: readonly D360ObjectSummary[],
  graph: Map<string, JoinGraphEdge[]>,
  maxHops: 1 | 2 = 2
): { anchor: JoinTableNode; edges: JoinGraphEdge[] } | null {
  const targetLower = targetObjectName.toLowerCase();
  const objByLower = new Map<string, D360ObjectSummary>();
  for (const obj of objects) objByLower.set(obj.name.toLowerCase(), obj);
  const targetObj = objByLower.get(targetLower);

  // 1-hop direct relationship metadata check
  for (const anchor of activeTables) {
    const directEdges = (graph.get(anchor.objectName.toLowerCase()) ?? []).filter(
      (e) => e.toObject.toLowerCase() === targetLower
    );
    if (directEdges.length > 0) {
      const sorted = [...directEdges].sort((a, b) => Number(Boolean(a.reversed)) - Number(Boolean(b.reversed)));
      return { anchor, edges: [sorted[0]] };
    }
  }

  // 2-hop relationship metadata BFS
  if (maxHops >= 2) {
    const activeSet = new Set(activeTables.map((t) => t.objectName.toLowerCase()));
    let bestTwoHop: { anchor: JoinTableNode; edges: JoinGraphEdge[]; score: number } | null = null;
    for (const anchor of activeTables) {
      const firstHopEdges = graph.get(anchor.objectName.toLowerCase()) ?? [];
      for (const e1 of firstHopEdges) {
        const midLower = e1.toObject.toLowerCase();
        if (midLower === targetLower || activeSet.has(midLower)) continue;
        const secondHopEdges = (graph.get(midLower) ?? []).filter(
          (e2) => e2.toObject.toLowerCase() === targetLower
        );
        if (secondHopEdges.length === 0) continue;
        const e2 = secondHopEdges[0];
        const midObj = objByLower.get(midLower);
        let score = 0;
        if (midLower.includes('unifiedlink')) score += 10;
        if (midObj?.mapped) score += 3;
        if (!e1.reversed) score += 1;
        if (!e2.reversed) score += 1;
        if (!bestTwoHop || score > bestTwoHop.score) {
          bestTwoHop = { anchor, edges: [e1, e2], score };
        }
      }
    }
    if (bestTwoHop) {
      return { anchor: bestTwoHop.anchor, edges: bestTwoHop.edges };
    }
  }

  // Heuristic 1-hop fallback
  if (targetObj) {
    for (const anchor of activeTables) {
      const anchorObj = objByLower.get(anchor.objectName.toLowerCase());
      if (!anchorObj) continue;
      const heuristic = inferHeuristicEdge(anchorObj, targetObj);
      if (heuristic) {
        return { anchor, edges: [heuristic] };
      }
    }
  }

  return null;
}

/**
 * Computes ranked related-object suggestions (1-hop direct + 2-hop bridges + PK/FK heuristic fallback)
 * for the tables currently present in the Join Builder.
 */
export function suggestRelatedObjects(
  activeTables: readonly JoinTableNode[],
  objects: readonly D360ObjectSummary[],
  graph: Map<string, JoinGraphEdge[]>,
  limit = 14
): SuggestedJoinTarget[] {
  if (activeTables.length === 0 || objects.length === 0) return [];
  const objByLower = new Map<string, D360ObjectSummary>();
  for (const obj of objects) objByLower.set(obj.name.toLowerCase(), obj);

  const activeSet = new Set(activeTables.map((t) => t.objectName.toLowerCase()));
  const byTarget = new Map<string, SuggestedJoinTarget & { score: number }>();

  const registerSuggestion = (candidate: SuggestedJoinTarget & { score: number }) => {
    const key = candidate.targetObjectName.toLowerCase();
    if (activeSet.has(key)) return;
    const existing = byTarget.get(key);
    if (!existing || candidate.score > existing.score) {
      byTarget.set(key, candidate);
    }
  };

  // 1-hop & 2-hop from relationship graph
  for (const anchor of activeTables) {
    const firstEdges = graph.get(anchor.objectName.toLowerCase()) ?? [];
    for (const e1 of firstEdges) {
      const target1Lower = e1.toObject.toLowerCase();
      if (activeSet.has(target1Lower)) continue;
      const obj1 = objByLower.get(target1Lower);
      registerSuggestion({
        targetObjectName: obj1?.name ?? e1.toObject,
        displayName: obj1?.displayName || obj1?.name || e1.toObject,
        kind: obj1?.kind ?? 'dmo',
        hops: 1,
        edges: [e1],
        anchorAlias: anchor.alias,
        anchorObjectName: anchor.objectName,
        source: 'relationship',
        score: 100 + (obj1?.mapped ? 5 : 0) + (e1.reversed ? 0 : 2)
      });

      const secondEdges = graph.get(target1Lower) ?? [];
      for (const e2 of secondEdges) {
        const target2Lower = e2.toObject.toLowerCase();
        if (activeSet.has(target2Lower) || target2Lower === target1Lower) continue;
        const obj2 = objByLower.get(target2Lower);
        const isUnifiedBridge = target1Lower.includes('unifiedlink');
        registerSuggestion({
          targetObjectName: obj2?.name ?? e2.toObject,
          displayName: obj2?.displayName || obj2?.name || e2.toObject,
          kind: obj2?.kind ?? 'dmo',
          hops: 2,
          edges: [e1, e2],
          anchorAlias: anchor.alias,
          anchorObjectName: anchor.objectName,
          bridgeObjectName: obj1?.name ?? e1.toObject,
          source: 'relationship',
          score: (isUnifiedBridge ? 75 : 55) + (obj2?.mapped ? 4 : 0)
        });
      }
    }
  }

  // Heuristic fallback when relationship metadata yields fewer than 6 suggestions
  if (byTarget.size < 6) {
    for (const anchor of activeTables) {
      const anchorObj = objByLower.get(anchor.objectName.toLowerCase());
      if (!anchorObj || anchorObj.fields.length === 0) continue;
      for (const candidateObj of objects) {
        const key = candidateObj.name.toLowerCase();
        if (activeSet.has(key) || byTarget.has(key)) continue;
        const edge = inferHeuristicEdge(anchorObj, candidateObj);
        if (!edge) continue;
        registerSuggestion({
          targetObjectName: candidateObj.name,
          displayName: candidateObj.displayName || candidateObj.name,
          kind: candidateObj.kind,
          hops: 1,
          edges: [edge],
          anchorAlias: anchor.alias,
          anchorObjectName: anchor.objectName,
          source: 'heuristic',
          score: 30 + (candidateObj.mapped ? 3 : 0)
        });
      }
    }
  }

  return Array.from(byTarget.values())
    .sort((a, b) => b.score - a.score || a.displayName.localeCompare(b.displayName))
    .slice(0, limit)
    .map(({ score: _score, ...rest }) => rest);
}

/**
 * Formats a single Data 360 SQL `JOIN ... ON ...` clause (including optional null-safe `KQ_`
 * `IS NOT DISTINCT FROM` condition).
 */
export function formatJoinClause(step: JoinStep): string {
  const safeRightObj = formatSafeSqlIdentifier(step.rightObjectName);
  const safeRightAlias = formatSafeSqlIdentifier(step.rightAlias);
  if (step.joinType === 'CROSS JOIN') {
    return `CROSS JOIN ${safeRightObj} ${safeRightAlias}`;
  }

  const safeLeftAlias = formatSafeSqlIdentifier(step.leftAlias);
  const safeLeftField = step.leftField ? formatSafeSqlIdentifier(step.leftField) : '/* left_field */';
  const safeRightField = step.rightField ? formatSafeSqlIdentifier(step.rightField) : '/* right_field */';

  const lines = [
    `${step.joinType} ${safeRightObj} ${safeRightAlias}`,
    `  ON ${safeLeftAlias}.${safeLeftField} = ${safeRightAlias}.${safeRightField}`
  ];

  if (step.includeKeyQualifier && step.leftKeyQualifier && step.rightKeyQualifier) {
    const safeLeftKq = formatSafeSqlIdentifier(step.leftKeyQualifier);
    const safeRightKq = formatSafeSqlIdentifier(step.rightKeyQualifier);
    lines.push(`  AND ${safeLeftAlias}.${safeLeftKq} IS NOT DISTINCT FROM ${safeRightAlias}.${safeRightKq}`);
  }

  return lines.join('\n');
}

/**
 * Generates a full runnable Data 360 SQL SELECT query for the configured base table and join chain.
 */
export function buildJoinedSelectSql(
  baseTable: JoinTableNode,
  steps: readonly JoinStep[],
  limit = 50
): string {
  const safeBaseObj = formatSafeSqlIdentifier(baseTable.objectName);
  const safeBaseAlias = formatSafeSqlIdentifier(baseTable.alias);
  const selectAliases = [safeBaseAlias, ...steps.map((s) => formatSafeSqlIdentifier(s.rightAlias))];
  const selectList =
    selectAliases.length === 1
      ? 'SELECT *'
      : `SELECT\n${selectAliases.map((alias) => `  ${alias}.*`).join(',\n')}`;
  const joinBlock = steps.map(formatJoinClause).join('\n');
  const safeLimit = Number.isFinite(limit) && limit >= 1 ? Math.floor(limit) : 50;

  return joinBlock
    ? `${selectList}\nFROM ${safeBaseObj} ${safeBaseAlias}\n${joinBlock}\nLIMIT ${safeLimit}`
    : `${selectList}\nFROM ${safeBaseObj} ${safeBaseAlias}\nLIMIT ${safeLimit}`;
}

interface TopLevelKeywordHit {
  keyword: string;
  start: number;
  end: number;
}

function scanTopLevelKeywords(maskedSql: string): TopLevelKeywordHit[] {
  const hits: TopLevelKeywordHit[] = [];
  let depth = 0;
  let i = 0;
  while (i < maskedSql.length) {
    const ch = maskedSql[i];
    if (ch === '(') {
      depth += 1;
      i += 1;
      continue;
    }
    if (ch === ')') {
      depth = Math.max(0, depth - 1);
      i += 1;
      continue;
    }
    if (depth === 0 && /[A-Za-z;]/.test(ch)) {
      if (ch === ';') {
        hits.push({ keyword: ';', start: i, end: i + 1 });
        i += 1;
        continue;
      }
      const start = i;
      while (i < maskedSql.length && /[A-Za-z0-9_$]/.test(maskedSql[i])) {
        i += 1;
      }
      hits.push({ keyword: maskedSql.slice(start, i).toUpperCase(), start, end: i });
      continue;
    }
    i += 1;
  }
  return hits;
}

const POST_JOIN_CLAUSE_KEYWORDS = new Set([
  'WHERE',
  'GROUP',
  'HAVING',
  'QUALIFY',
  'WINDOW',
  'ORDER',
  'LIMIT',
  'OFFSET',
  'FETCH',
  'UNION',
  'INTERSECT',
  'EXCEPT',
  ';'
]);

/**
 * Safely injects `JOIN ... ON ...` clauses into an existing Data 360 SQL query immediately
 * after the `FROM`/existing `JOIN` block and before any `WHERE`/`GROUP BY`/`ORDER BY`/`LIMIT`.
 * If the existing SQL is empty or has no `FROM` clause, falls back to `buildJoinedSelectSql`.
 */
export function injectJoinsIntoSql(
  existingSql: string,
  baseTable: JoinTableNode,
  steps: readonly JoinStep[]
): string {
  if (steps.length === 0) return existingSql;
  if (!existingSql.trim()) {
    return buildJoinedSelectSql(baseTable, steps);
  }

  const masked = maskSqlLiteralsAndComments(existingSql);
  const hits = scanTopLevelKeywords(masked);
  const fromHit = hits.find((h) => h.keyword === 'FROM');
  if (!fromHit) {
    return buildJoinedSelectSql(baseTable, steps);
  }

  let sql = existingSql;
  let workingMasked = masked;
  let workingHits = hits;

  // If FROM references `baseTable.objectName` without an alias, append `baseTable.alias` so ON clauses resolve cleanly.
  const afterFrom = workingMasked.slice(fromHit.end);
  const baseTableMatch = /^(\s+)("(?:[^"]+)"|[A-Za-z_][\w$]*)(?:\s+(?:AS\s+)?("(?:[^"]+)"|[A-Za-z_][\w$]*))?/i.exec(
    afterFrom
  );
  if (baseTableMatch) {
    const rawTable = baseTableMatch[2].replace(/^"|"$/g, '');
    const maybeAlias = baseTableMatch[3]?.replace(/^"|"$/g, '');
    const hasExplicitAlias =
      Boolean(maybeAlias) &&
      !POST_JOIN_CLAUSE_KEYWORDS.has(maybeAlias!.toUpperCase()) &&
      !/^(?:INNER|LEFT|RIGHT|FULL|OUTER|CROSS|NATURAL|JOIN|ON|USING)$/i.test(maybeAlias!);
    if (
      rawTable.toLowerCase() === baseTable.objectName.toLowerCase() &&
      !hasExplicitAlias &&
      baseTable.alias.toLowerCase() !== baseTable.objectName.toLowerCase()
    ) {
      const insertAliasPos = fromHit.end + baseTableMatch[1].length + baseTableMatch[2].length;
      const safeAlias = formatSafeSqlIdentifier(baseTable.alias);
      sql = `${sql.slice(0, insertAliasPos)} ${safeAlias}${sql.slice(insertAliasPos)}`;
      workingMasked = maskSqlLiteralsAndComments(sql);
      workingHits = scanTopLevelKeywords(workingMasked);
    }
  }

  const updatedFrom = workingHits.find((h) => h.keyword === 'FROM');
  const firstPostJoin = workingHits.find(
    (h) => updatedFrom && h.start > updatedFrom.end && POST_JOIN_CLAUSE_KEYWORDS.has(h.keyword)
  );

  const joinBlock = steps.map(formatJoinClause).join('\n');

  if (!firstPostJoin) {
    return `${sql.trimEnd()}\n${joinBlock}`;
  }

  const before = sql.slice(0, firstPostJoin.start).trimEnd();
  const after = sql.slice(firstPostJoin.start).trimStart();
  if (firstPostJoin.keyword === ';') {
    return `${before}\n${joinBlock};`;
  }
  return `${before}\n${joinBlock}\n${after}`;
}

/**
 * Detects the first referenced catalog object (and its alias, if any) from the current SQL editor text.
 */
export function detectInitialBaseTable(
  sql: string,
  catalog: SchemaCatalog | null
): { objectName: string; alias?: string } | null {
  const parsed = extractQueryTableRefs(sql, catalog);
  if (parsed.refs.length === 0) return null;
  return {
    objectName: parsed.refs[0].object.name,
    alias: parsed.refs[0].alias
  };
}
