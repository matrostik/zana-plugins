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

export interface KeyQualifierPair {
  leftKeyQualifier?: string;
  rightKeyQualifier?: string;
}

const DEFAULT_SUGGESTION_LIMIT = 14;
const MIN_GRAPH_SUGGESTIONS_BEFORE_HEURISTIC = 6;
const SCORE_DIRECT_RELATIONSHIP = 100;
const SCORE_UNIFIED_BRIDGE = 75;
const SCORE_GENERIC_BRIDGE = 55;
const SCORE_HEURISTIC_FALLBACK = 30;
const SCORE_BONUS_MAPPED_DIRECT = 5;
const SCORE_BONUS_MAPPED_BRIDGE = 4;
const SCORE_BONUS_MAPPED_HEURISTIC = 3;
const SCORE_BONUS_FORWARD_EDGE = 2;
const SCORE_PATH_UNIFIED_BRIDGE = 10;
const SCORE_PATH_MAPPED_BRIDGE = 3;
const SCORE_PATH_FORWARD_EDGE = 1;
const SCORE_SHARED_PK_BONUS = 4;
const SCORE_SHARED_FK_BONUS = 2;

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

const GENERIC_PRIMARY_KEY_NAMES = new Set(['id', 'ssot__id__c', 'id__c']);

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

const JOIN_CLAUSE_KEYWORDS_RE = /^(?:INNER|LEFT|RIGHT|FULL|OUTER|CROSS|NATURAL|JOIN|ON|USING)$/i;

function stripD360Affixes(objectName: string): string {
  let clean = objectName.trim();
  clean = clean.replace(/__(?:dlm|dll|cio|c)$/i, '');
  clean = clean.replace(/^ssot__/i, '');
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
    if (camelParts) words.push(...camelParts);
    else if (part) words.push(part);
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
  const bareName = fieldName.replace(/^ssot__/i, '');
  const kqCandidates = [`KQ_${fieldName}`, `KQ_${bareName}`].map((c) => c.toLowerCase());
  return obj.fields.find((f) => kqCandidates.includes(f.name.toLowerCase()))?.name;
}

/**
 * Resolves paired `KQ_` key qualifier columns for a join condition.
 * Returns both qualifiers only when both joined objects expose a key qualifier for their
 * respective join fields, avoiding invalid `KQ_` references on Unified DMOs.
 */
export function resolveKeyQualifierPair(
  leftObj: D360ObjectSummary | undefined,
  leftFieldName: string,
  rightObj: D360ObjectSummary | undefined,
  rightFieldName: string
): KeyQualifierPair {
  const leftKq = resolveFieldKeyQualifier(leftObj, leftFieldName);
  const rightKq = resolveFieldKeyQualifier(rightObj, rightFieldName);
  if (!leftKq || !rightKq) return {};
  return { leftKeyQualifier: leftKq, rightKeyQualifier: rightKq };
}

/**
 * Preserves the user's explicit `includeKeyQualifier` choice when a step already had a valid
 * `KQ_` pair, defaults to `true` when a new valid pair becomes available, and disables when unavailable.
 */
export function resolveIncludeKeyQualifier(
  prev: Pick<JoinStep, 'includeKeyQualifier' | 'leftKeyQualifier' | 'rightKeyQualifier'>,
  nextKq: KeyQualifierPair
): boolean {
  if (!nextKq.leftKeyQualifier || !nextKq.rightKeyQualifier) return false;
  return prev.leftKeyQualifier && prev.rightKeyQualifier ? prev.includeKeyQualifier : true;
}

function invertCardinality(cardinality: string | undefined): string | undefined {
  if (!cardinality) return undefined;
  const upper = cardinality.toUpperCase();
  if (upper === 'NTOONE' || upper === 'MANYTOONE') return 'ONETOMANY';
  if (upper === 'ONETOMANY') return 'NTOONE';
  return upper;
}

export function reverseGraphEdge(edge: JoinGraphEdge): JoinGraphEdge {
  return {
    fromObject: edge.toObject,
    fromField: edge.toField,
    toObject: edge.fromObject,
    toField: edge.fromField,
    cardinality: invertCardinality(edge.cardinality),
    relationshipName: edge.relationshipName,
    source: edge.source,
    reversed: !edge.reversed
  };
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
    if (fromKey === toKey && edge.fromField.toLowerCase() === edge.toField.toLowerCase()) return;
    const dedupeKey = `${fromKey}.${edge.fromField.toLowerCase()}->${toKey}.${edge.toField.toLowerCase()}`;
    if (seenDirected.has(dedupeKey)) return;
    seenDirected.add(dedupeKey);
    const list = graph.get(fromKey);
    if (list) list.push(edge);
    else graph.set(fromKey, [edge]);
  };

  const ingest = (rel: D360RelationshipInfo) => {
    if (rel.status && rel.status.toUpperCase() === 'INACTIVE') return;
    const fromObject = rel.fromObject?.trim();
    const fromField = rel.fromField?.trim();
    const toObject = rel.toObject?.trim();
    const toField = rel.toField?.trim();
    if (!fromObject || !fromField || !toObject || !toField) return;

    const forward: JoinGraphEdge = {
      fromObject,
      fromField,
      toObject,
      toField,
      cardinality: rel.cardinality,
      relationshipName: rel.name,
      source: 'relationship',
      reversed: false
    };
    addEdge(forward);
    addEdge(reverseGraphEdge(forward));
  };

  for (const obj of objects) {
    for (const rel of obj.relationships ?? []) ingest(rel);
  }
  for (const rel of extraRelationships) ingest(rel);

  return graph;
}

function normalizeFieldStem(name: string): string {
  return name.replace(/^ssot__/i, '').replace(/__c$/i, '').toLowerCase();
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

type UnifiedObjectRole = 'link' | 'unified' | 'source';

function classifyUnifiedObject(objectName: string): { role: UnifiedObjectRole; family: string } {
  const stem = objectName.trim().replace(/__(?:dlm|dll|cio|c)$/i, '');
  const lower = stem.toLowerCase();
  const cleanFamily = (raw: string) =>
    raw
      .replace(/^_+|_+$/g, '')
      .replace(/^ssot_*/i, '')
      .replace(/[^a-z0-9]/gi, '')
      .toLowerCase();

  if (lower.startsWith('unifiedlink')) {
    return { role: 'link', family: cleanFamily(stem.slice('unifiedlink'.length)) };
  }
  if (lower.startsWith('unified')) {
    return { role: 'unified', family: cleanFamily(stem.slice('unified'.length)) };
  }
  return { role: 'source', family: cleanFamily(stripD360Affixes(objectName)) };
}

function inferUnifiedLinkForward(
  linkObj: D360ObjectSummary,
  peerObj: D360ObjectSummary
): JoinGraphEdge | null {
  const linkInfo = classifyUnifiedObject(linkObj.name);
  const peerInfo = classifyUnifiedObject(peerObj.name);
  if (linkInfo.role !== 'link' || peerInfo.role === 'link') return null;
  if (!linkInfo.family || !peerInfo.family || linkInfo.family !== peerInfo.family) return null;

  const peerPk = getPrimaryKeyField(peerObj);
  if (!peerPk) return null;

  const linkFieldPattern = peerInfo.role === 'unified' ? /unifiedrecordid/i : /sourcerecordid/i;
  const linkFk = linkObj.fields.find((f) => linkFieldPattern.test(f.name));
  if (!linkFk) return null;

  return {
    fromObject: linkObj.name,
    fromField: linkFk.name,
    toObject: peerObj.name,
    toField: peerPk.name,
    source: 'heuristic'
  };
}

/**
 * Infers directional `UnifiedLink*` bridge edges across a set of catalog objects
 * so Schema Map can optionally visualize Identity Resolution bridge links.
 */
export function inferUnifiedLinkEdges(objects: readonly D360ObjectSummary[]): JoinGraphEdge[] {
  const linkObjects = objects.filter((o) => classifyUnifiedObject(o.name).role === 'link');
  if (linkObjects.length === 0) return [];
  const edges: JoinGraphEdge[] = [];
  const seen = new Set<string>();
  for (const linkObj of linkObjects) {
    for (const peerObj of objects) {
      if (peerObj.name.toLowerCase() === linkObj.name.toLowerCase()) continue;
      const edge = inferUnifiedLinkForward(linkObj, peerObj);
      if (!edge) continue;
      const key = `${edge.fromObject.toLowerCase()}.${edge.fromField.toLowerCase()}->${edge.toObject.toLowerCase()}.${edge.toField.toLowerCase()}`;
      if (seen.has(key)) continue;
      seen.add(key);
      edges.push(edge);
    }
  }
  return edges;
}

function inferUnifiedLinkEdge(leftObj: D360ObjectSummary, rightObj: D360ObjectSummary): JoinGraphEdge | null {
  const forward = inferUnifiedLinkForward(leftObj, rightObj);
  if (forward) return forward;
  const backward = inferUnifiedLinkForward(rightObj, leftObj);
  return backward ? reverseGraphEdge(backward) : null;
}

function inferStemForeignKeyForward(
  parentObj: D360ObjectSummary,
  childObj: D360ObjectSummary
): JoinGraphEdge | null {
  const parentPk = getPrimaryKeyField(parentObj);
  if (!parentPk) return null;
  const parentStem = stripD360Affixes(parentObj.name).toLowerCase();
  const childFk = childObj.fields.find((f) => {
    if (GENERIC_AUDIT_FIELDS.has(f.name.toLowerCase())) return false;
    const fStem = normalizeFieldStem(f.name);
    if (fStem === `${parentStem}id` || fStem === `${parentStem}_id`) return true;
    return parentStem === 'individual' && fStem === 'partyid';
  });
  if (!childFk) return null;
  return {
    fromObject: parentObj.name,
    fromField: parentPk.name,
    toObject: childObj.name,
    toField: childFk.name,
    source: 'heuristic'
  };
}

function inferStemForeignKeyEdge(leftObj: D360ObjectSummary, rightObj: D360ObjectSummary): JoinGraphEdge | null {
  const forward = inferStemForeignKeyForward(leftObj, rightObj);
  if (forward) return forward;
  const backward = inferStemForeignKeyForward(rightObj, leftObj);
  return backward ? reverseGraphEdge(backward) : null;
}

function inferSharedKeyEdge(leftObj: D360ObjectSummary, rightObj: D360ObjectSummary): JoinGraphEdge | null {
  const rightByLower = new Map<string, D360FieldInfo>();
  for (const f of rightObj.fields) rightByLower.set(f.name.toLowerCase(), f);

  let best: { left: D360FieldInfo; right: D360FieldInfo; score: number } | null = null;
  for (const lf of leftObj.fields) {
    const lowerName = lf.name.toLowerCase();
    if (GENERIC_PRIMARY_KEY_NAMES.has(lowerName) || !isKeyLikeField(lf)) continue;
    const rf = rightByLower.get(lowerName);
    if (!rf || !isKeyLikeField(rf)) continue;
    const score =
      1 +
      (lf.isPrimaryKey || rf.isPrimaryKey ? SCORE_SHARED_PK_BONUS : 0) +
      (lf.isForeignKey || rf.isForeignKey ? SCORE_SHARED_FK_BONUS : 0);
    if (!best || score > best.score) best = { left: lf, right: rf, score };
  }
  if (!best) return null;
  return {
    fromObject: leftObj.name,
    fromField: best.left.name,
    toObject: rightObj.name,
    toField: best.right.name,
    source: 'heuristic'
  };
}

function inferHeuristicEdge(leftObj: D360ObjectSummary, rightObj: D360ObjectSummary): JoinGraphEdge | null {
  if (leftObj.fields.length === 0 || rightObj.fields.length === 0) return null;
  return (
    inferUnifiedLinkEdge(leftObj, rightObj) ??
    inferStemForeignKeyEdge(leftObj, rightObj) ??
    inferSharedKeyEdge(leftObj, rightObj)
  );
}

interface TwoHopCandidate {
  anchor: JoinTableNode;
  edges: [JoinGraphEdge, JoinGraphEdge];
  bridgeLower: string;
  targetLower: string;
}

function sortForwardFirst(edges: readonly JoinGraphEdge[]): JoinGraphEdge[] {
  return [...edges].sort((a, b) => Number(Boolean(a.reversed)) - Number(Boolean(b.reversed)));
}

function collectDirectGraphMatches(
  anchor: JoinTableNode,
  graph: Map<string, JoinGraphEdge[]>,
  targetLower?: string
): JoinGraphEdge[] {
  const edges = graph.get(anchor.objectName.toLowerCase()) ?? [];
  const filtered = targetLower ? edges.filter((e) => e.toObject.toLowerCase() === targetLower) : edges;
  return sortForwardFirst(filtered);
}

function collectTwoHopGraphPaths(
  activeTables: readonly JoinTableNode[],
  graph: Map<string, JoinGraphEdge[]>,
  targetLower?: string
): TwoHopCandidate[] {
  const activeSet = new Set(activeTables.map((t) => t.objectName.toLowerCase()));
  const paths: TwoHopCandidate[] = [];

  for (const anchor of activeTables) {
    for (const e1 of graph.get(anchor.objectName.toLowerCase()) ?? []) {
      const bridgeLower = e1.toObject.toLowerCase();
      if (activeSet.has(bridgeLower) || (targetLower && bridgeLower === targetLower)) continue;
      for (const e2 of graph.get(bridgeLower) ?? []) {
        const destLower = e2.toObject.toLowerCase();
        if (activeSet.has(destLower) || destLower === bridgeLower) continue;
        if (targetLower && destLower !== targetLower) continue;
        paths.push({ anchor, edges: [e1, e2], bridgeLower, targetLower: destLower });
      }
    }
  }
  return paths;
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
  const direct = collectDirectGraphMatches(
    { objectName: leftObj.name, alias: '' },
    graph,
    rightObj.name.toLowerCase()
  );
  if (direct.length > 0) return direct[0];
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
  const objByLower = new Map(objects.map((o) => [o.name.toLowerCase(), o]));

  for (const anchor of activeTables) {
    const direct = collectDirectGraphMatches(anchor, graph, targetLower);
    if (direct.length > 0) return { anchor, edges: [direct[0]] };
  }

  if (maxHops >= 2) {
    const candidates = collectTwoHopGraphPaths(activeTables, graph, targetLower);
    let best: { candidate: TwoHopCandidate; score: number } | null = null;
    for (const candidate of candidates) {
      const midObj = objByLower.get(candidate.bridgeLower);
      const score =
        (candidate.bridgeLower.includes('unifiedlink') ? SCORE_PATH_UNIFIED_BRIDGE : 0) +
        (midObj?.mapped ? SCORE_PATH_MAPPED_BRIDGE : 0) +
        (!candidate.edges[0].reversed ? SCORE_PATH_FORWARD_EDGE : 0) +
        (!candidate.edges[1].reversed ? SCORE_PATH_FORWARD_EDGE : 0);
      if (!best || score > best.score) best = { candidate, score };
    }
    if (best) return { anchor: best.candidate.anchor, edges: best.candidate.edges };
  }

  const targetObj = objByLower.get(targetLower);
  if (!targetObj) return null;
  for (const anchor of activeTables) {
    const anchorObj = objByLower.get(anchor.objectName.toLowerCase());
    if (!anchorObj) continue;
    const heuristic = inferHeuristicEdge(anchorObj, targetObj);
    if (heuristic) return { anchor, edges: [heuristic] };
  }
  return null;
}

type ScoredSuggestion = SuggestedJoinTarget & { score: number };

function registerScoredSuggestion(
  byTarget: Map<string, ScoredSuggestion>,
  activeSet: ReadonlySet<string>,
  candidate: ScoredSuggestion
): void {
  const key = candidate.targetObjectName.toLowerCase();
  if (activeSet.has(key)) return;
  const existing = byTarget.get(key);
  if (!existing || candidate.score > existing.score) {
    byTarget.set(key, candidate);
  }
}

function collectHeuristicSuggestions(
  activeTables: readonly JoinTableNode[],
  objects: readonly D360ObjectSummary[],
  objByLower: ReadonlyMap<string, D360ObjectSummary>,
  activeSet: ReadonlySet<string>,
  byTarget: Map<string, ScoredSuggestion>
): void {
  for (const anchor of activeTables) {
    const anchorObj = objByLower.get(anchor.objectName.toLowerCase());
    if (!anchorObj || anchorObj.fields.length === 0) continue;
    for (const candidateObj of objects) {
      const key = candidateObj.name.toLowerCase();
      if (activeSet.has(key) || byTarget.has(key)) continue;
      const edge = inferHeuristicEdge(anchorObj, candidateObj);
      if (!edge) continue;
      registerScoredSuggestion(byTarget, activeSet, {
        targetObjectName: candidateObj.name,
        displayName: candidateObj.displayName || candidateObj.name,
        kind: candidateObj.kind,
        hops: 1,
        edges: [edge],
        anchorAlias: anchor.alias,
        anchorObjectName: anchor.objectName,
        source: 'heuristic',
        score: SCORE_HEURISTIC_FALLBACK + (candidateObj.mapped ? SCORE_BONUS_MAPPED_HEURISTIC : 0)
      });
    }
  }
}

/**
 * Computes ranked related-object suggestions (1-hop direct + 2-hop bridges + PK/FK heuristic fallback)
 * for the tables currently present in the Join Builder.
 */
export function suggestRelatedObjects(
  activeTables: readonly JoinTableNode[],
  objects: readonly D360ObjectSummary[],
  graph: Map<string, JoinGraphEdge[]>,
  limit = DEFAULT_SUGGESTION_LIMIT
): SuggestedJoinTarget[] {
  if (activeTables.length === 0 || objects.length === 0) return [];
  const objByLower = new Map(objects.map((o) => [o.name.toLowerCase(), o]));
  const activeSet = new Set(activeTables.map((t) => t.objectName.toLowerCase()));
  const byTarget = new Map<string, ScoredSuggestion>();

  for (const anchor of activeTables) {
    for (const e1 of collectDirectGraphMatches(anchor, graph)) {
      const obj1 = objByLower.get(e1.toObject.toLowerCase());
      registerScoredSuggestion(byTarget, activeSet, {
        targetObjectName: obj1?.name ?? e1.toObject,
        displayName: obj1?.displayName || obj1?.name || e1.toObject,
        kind: obj1?.kind ?? 'dmo',
        hops: 1,
        edges: [e1],
        anchorAlias: anchor.alias,
        anchorObjectName: anchor.objectName,
        source: 'relationship',
        score:
          SCORE_DIRECT_RELATIONSHIP +
          (obj1?.mapped ? SCORE_BONUS_MAPPED_DIRECT : 0) +
          (e1.reversed ? 0 : SCORE_BONUS_FORWARD_EDGE)
      });
    }
  }

  for (const twoHop of collectTwoHopGraphPaths(activeTables, graph)) {
    const obj2 = objByLower.get(twoHop.targetLower);
    const bridgeObj = objByLower.get(twoHop.bridgeLower);
    const isUnifiedBridge = twoHop.bridgeLower.includes('unifiedlink');
    registerScoredSuggestion(byTarget, activeSet, {
      targetObjectName: obj2?.name ?? twoHop.edges[1].toObject,
      displayName: obj2?.displayName || obj2?.name || twoHop.edges[1].toObject,
      kind: obj2?.kind ?? 'dmo',
      hops: 2,
      edges: twoHop.edges,
      anchorAlias: twoHop.anchor.alias,
      anchorObjectName: twoHop.anchor.objectName,
      bridgeObjectName: bridgeObj?.name ?? twoHop.edges[0].toObject,
      source: 'relationship',
      score:
        (isUnifiedBridge ? SCORE_UNIFIED_BRIDGE : SCORE_GENERIC_BRIDGE) +
        (obj2?.mapped ? SCORE_BONUS_MAPPED_BRIDGE : 0)
    });
  }

  if (byTarget.size < MIN_GRAPH_SUGGESTIONS_BEFORE_HEURISTIC) {
    collectHeuristicSuggestions(activeTables, objects, objByLower, activeSet, byTarget);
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
      while (i < maskedSql.length && /[A-Za-z0-9_$]/.test(maskedSql[i])) i += 1;
      hits.push({ keyword: maskedSql.slice(start, i).toUpperCase(), start, end: i });
      continue;
    }
    i += 1;
  }
  return hits;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Rewrites table-qualified references (`TableName.` or `"TableName".`) outside string literals
 * and comments to `alias.` when introducing an alias onto a previously unaliased FROM table.
 */
function rewriteTableQualifierOutsideLiterals(
  sql: string,
  maskedSql: string,
  tableName: string,
  safeAlias: string
): string {
  const escaped = escapeRegExp(tableName);
  const qualifierRe = new RegExp(`(?<![A-Za-z0-9_$"\\x2E])(?:"${escaped}"|${escaped})(?=\\s*\\.)`, 'gi');
  const replacements: Array<{ start: number; end: number }> = [];
  let match: RegExpExecArray | null;
  while ((match = qualifierRe.exec(maskedSql)) !== null) {
    replacements.push({ start: match.index, end: match.index + match[0].length });
  }
  if (replacements.length === 0) return sql;
  let out = sql;
  for (let i = replacements.length - 1; i >= 0; i -= 1) {
    const { start, end } = replacements[i];
    out = `${out.slice(0, start)}${safeAlias}${out.slice(end)}`;
  }
  return out;
}

interface ParsedFromBase {
  tableName: string;
  explicitAlias?: string;
  tableEndPos: number;
}

function parseFromBaseClause(maskedSql: string, fromEnd: number): ParsedFromBase | null {
  const afterFrom = maskedSql.slice(fromEnd);
  const match = /^(\s+)("(?:[^"]+)"|[A-Za-z_][\w$]*)(?:\s+(?:AS\s+)?("(?:[^"]+)"|[A-Za-z_][\w$]*))?/i.exec(
    afterFrom
  );
  if (!match) return null;
  const tableName = match[2].replace(/^"|"$/g, '');
  const maybeAlias = match[3]?.replace(/^"|"$/g, '');
  const hasExplicitAlias =
    Boolean(maybeAlias) &&
    !POST_JOIN_CLAUSE_KEYWORDS.has(maybeAlias!.toUpperCase()) &&
    !JOIN_CLAUSE_KEYWORDS_RE.test(maybeAlias!);
  return {
    tableName,
    explicitAlias: hasExplicitAlias ? maybeAlias : undefined,
    tableEndPos: fromEnd + match[1].length + match[2].length
  };
}

/**
 * Safely injects `JOIN ... ON ...` clauses into an existing Data 360 SQL query immediately
 * after the `FROM`/existing `JOIN` block and before any `WHERE`/`GROUP BY`/`ORDER BY`/`LIMIT`.
 * Reconciles explicit FROM aliases and rewrites table-qualified references when introducing
 * a new alias so injected ON clauses always resolve cleanly.
 */
export function injectJoinsIntoSql(
  existingSql: string,
  baseTable: JoinTableNode,
  steps: readonly JoinStep[]
): string {
  if (steps.length === 0) return existingSql;
  if (!existingSql.trim()) return buildJoinedSelectSql(baseTable, steps);

  let sql = existingSql;
  let workingMasked = maskSqlLiteralsAndComments(sql);
  let workingHits = scanTopLevelKeywords(workingMasked);
  const fromHit = workingHits.find((h) => h.keyword === 'FROM');
  if (!fromHit) return buildJoinedSelectSql(baseTable, steps);

  let effectiveSteps = steps;
  const parsedFrom = parseFromBaseClause(workingMasked, fromHit.end);
  if (parsedFrom && parsedFrom.tableName.toLowerCase() === baseTable.objectName.toLowerCase()) {
    if (parsedFrom.explicitAlias) {
      if (parsedFrom.explicitAlias.toLowerCase() !== baseTable.alias.toLowerCase()) {
        const targetAlias = parsedFrom.explicitAlias;
        effectiveSteps = steps.map((s) =>
          s.leftAlias.toLowerCase() === baseTable.alias.toLowerCase() ? { ...s, leftAlias: targetAlias } : s
        );
      }
    } else if (baseTable.alias.toLowerCase() !== baseTable.objectName.toLowerCase()) {
      const safeAlias = formatSafeSqlIdentifier(baseTable.alias);
      sql = `${sql.slice(0, parsedFrom.tableEndPos)} ${safeAlias}${sql.slice(parsedFrom.tableEndPos)}`;
      workingMasked = maskSqlLiteralsAndComments(sql);
      sql = rewriteTableQualifierOutsideLiterals(sql, workingMasked, baseTable.objectName, safeAlias);
      workingMasked = maskSqlLiteralsAndComments(sql);
      workingHits = scanTopLevelKeywords(workingMasked);
    }
  }

  const updatedFrom = workingHits.find((h) => h.keyword === 'FROM');
  const firstPostJoin = workingHits.find(
    (h) => updatedFrom && h.start > updatedFrom.end && POST_JOIN_CLAUSE_KEYWORDS.has(h.keyword)
  );
  const joinBlock = effectiveSteps.map(formatJoinClause).join('\n');

  if (!firstPostJoin) return `${sql.trimEnd()}\n${joinBlock}`;

  const before = sql.slice(0, firstPostJoin.start).trimEnd();
  const after = sql.slice(firstPostJoin.start).trimStart();
  if (firstPostJoin.keyword === ';') return `${before}\n${joinBlock};`;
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
