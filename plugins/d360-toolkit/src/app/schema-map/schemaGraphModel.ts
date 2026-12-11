import {
  dedupeRelationships,
  formatSafeSqlIdentifier,
  isInactiveRelationship,
  isSystemD360Object
} from '../../shared/d360-utils.ts';
import type {
  D360FieldInfo,
  D360ObjectSummary,
  D360RelationshipInfo,
  DataGraphNode,
  DataGraphSummary,
  SchemaCatalog
} from '../../shared/types.ts';
import {
  generateTableAlias,
  inferUnifiedLinkEdges,
  resolveKeyQualifierPair
} from '../sql-join-helper.ts';

export type SchemaMapClusterId =
  | 'identity'
  | 'profile'
  | 'engagement'
  | 'related'
  | 'ci'
  | 'custom'
  | 'unconnected';

export type SchemaMapLodMode = 'auto' | 'overview' | 'keys' | 'fields';
export type SchemaMapResolvedLod = 'overview' | 'keys' | 'fields';
export type SchemaMapFocusDepth = 'all' | '1-hop' | '2-hop';

export const SCHEMA_MAP_CARD_MAX_ROWS = 12;
export const LOD_OVERVIEW_THRESHOLD = 0.78;
export const LOD_FIELDS_THRESHOLD = 1.08;

export const CLUSTER_META: Record<SchemaMapClusterId, { label: string; shortLabel: string; order: number }> = {
  identity: { label: 'Identity Resolution', shortLabel: 'Identity', order: 0 },
  profile: { label: 'Profile DMOs', shortLabel: 'Profile', order: 1 },
  engagement: { label: 'Engagement DMOs', shortLabel: 'Engagement', order: 2 },
  related: { label: 'Related DMOs', shortLabel: 'Related', order: 3 },
  ci: { label: 'Calculated Insights', shortLabel: 'CIs', order: 4 },
  custom: { label: 'Custom & Other', shortLabel: 'Custom', order: 5 },
  unconnected: { label: 'Unconnected Objects', shortLabel: 'Unconnected', order: 6 }
};

export interface SchemaMapFilters {
  includeDmo: boolean;
  includeCi: boolean;
  includeUnmappedDmos: boolean;
  includeSystemObjects: boolean;
  showInferredLinks: boolean;
  showInactiveRelationships: boolean;
  hideIsolated: boolean;
  search: string;
  dataGraphApiName: string | null;
  hiddenClusters?: readonly SchemaMapClusterId[];
}

export const DEFAULT_SCHEMA_MAP_FILTERS: SchemaMapFilters = {
  includeDmo: true,
  includeCi: false,
  includeUnmappedDmos: false,
  includeSystemObjects: false,
  showInferredLinks: true,
  showInactiveRelationships: false,
  hideIsolated: true,
  search: '',
  dataGraphApiName: null,
  hiddenClusters: []
};

export interface SchemaMapFieldRow {
  field: D360FieldInfo;
  role: 'pk' | 'fk' | 'field';
  qualifierName?: string;
  matchesSearch: boolean;
}

export interface SchemaMapNodeModel {
  id: string;
  object: D360ObjectSummary;
  clusterId: SchemaMapClusterId;
  degree: number;
  isIsolated: boolean;
  isInDataGraph: boolean;
  matchesSearch: boolean;
  visibleRows: SchemaMapFieldRow[];
  totalFoldedRows: number;
  hiddenRowCount: number;
  pkCount: number;
  fkCount: number;
  kqCount: number;
}

export interface SchemaMapEdgeModel {
  id: string;
  fromObject: string;
  fromField: string;
  toObject: string;
  toField: string;
  cardinalityLabel: string;
  rawCardinality?: string;
  relationshipName?: string;
  source: 'official' | 'inferred';
  inactive: boolean;
  isInDataGraph: boolean;
}

export interface SchemaMapClusterModel {
  id: SchemaMapClusterId;
  label: string;
  nodeIds: string[];
}

export interface SchemaMapModel {
  nodes: SchemaMapNodeModel[];
  isolatedNodes: SchemaMapNodeModel[];
  edges: SchemaMapEdgeModel[];
  clusters: SchemaMapClusterModel[];
  availableClusterIds: SchemaMapClusterId[];
  nodeById: Map<string, SchemaMapNodeModel>;
  adjacency: Map<string, Set<string>>;
  activeDataGraphObjects: Set<string>;
  totalCatalogObjects: number;
}

export function resolveEffectiveLod(mode: SchemaMapLodMode, zoom: number): SchemaMapResolvedLod {
  if (mode !== 'auto') return mode;
  if (zoom < LOD_OVERVIEW_THRESHOLD) return 'overview';
  if (zoom > LOD_FIELDS_THRESHOLD) return 'fields';
  return 'keys';
}

export function formatShortFieldName(fieldName: string): string {
  return fieldName.replace(/^ssot__/i, '').replace(/__c$/i, '');
}

export function formatCardinalityLabel(cardinality?: string): string {
  if (!cardinality) return 'N:1';
  const upper = cardinality.trim().toUpperCase();
  if (upper === 'ONETOONE' || upper === '1:1') return '1:1';
  if (upper === 'NTOONE' || upper === 'MANYTOONE' || upper === 'N:1') return 'N:1';
  if (upper === 'ONETOMANY' || upper === '1:N') return '1:N';
  if (upper === 'MANYTOMANY' || upper === 'N:M') return 'N:M';
  return upper;
}

export function collectDataGraphObjectNames(graph: DataGraphSummary | null | undefined): Set<string> {
  const names = new Set<string>();
  if (!graph) return names;
  if (graph.primaryObjectName?.trim()) {
    names.add(graph.primaryObjectName.trim().toLowerCase());
  }
  const visit = (node: DataGraphNode | null | undefined) => {
    if (!node) return;
    if (node.objectName?.trim()) names.add(node.objectName.trim().toLowerCase());
    for (const child of node.children ?? []) visit(child);
  };
  visit(graph.rootNode);
  return names;
}

export function classifyObjectCluster(obj: D360ObjectSummary, isIsolated: boolean): SchemaMapClusterId {
  if (isIsolated) return 'unconnected';
  if (obj.kind === 'ci') return 'ci';
  if (obj.kind === 'other') return 'custom';
  const lowerName = obj.name.toLowerCase();
  if (lowerName.startsWith('unified') || lowerName.includes('unifiedlink')) return 'identity';
  const cat = (obj.category ?? '').trim().toLowerCase();
  if (cat === 'profile') return 'profile';
  if (cat === 'engagement') return 'engagement';
  if (cat === 'other' || cat === 'related') return 'related';
  if (lowerName.startsWith('ssot__')) return 'related';
  return 'custom';
}

function buildKeyQualifierFoldMap(fields: readonly D360FieldInfo[]): {
  qualifierByFieldLower: Map<string, string>;
  foldedKqLower: Set<string>;
} {
  const qualifierByFieldLower = new Map<string, string>();
  const foldedKqLower = new Set<string>();
  const fieldByLower = new Map(fields.map((f) => [f.name.toLowerCase(), f]));

  for (const field of fields) {
    if (field.keyQualifier?.trim()) {
      const kqName = field.keyQualifier.trim();
      qualifierByFieldLower.set(field.name.toLowerCase(), kqName);
      foldedKqLower.add(kqName.toLowerCase());
      continue;
    }
    const bare = field.name.replace(/^ssot__/i, '');
    const match =
      fieldByLower.get(`kq_${field.name.toLowerCase()}`) ??
      fieldByLower.get(`kq_${bare.toLowerCase()}`);
    if (match) {
      qualifierByFieldLower.set(field.name.toLowerCase(), match.name);
      foldedKqLower.add(match.name.toLowerCase());
    }
  }
  return { qualifierByFieldLower, foldedKqLower };
}

function fieldMatchesQuery(field: D360FieldInfo, qualifierName: string | undefined, searchLower: string): boolean {
  if (!searchLower) return false;
  return (
    field.name.toLowerCase().includes(searchLower) ||
    (field.displayName?.toLowerCase().includes(searchLower) ?? false) ||
    (qualifierName?.toLowerCase().includes(searchLower) ?? false)
  );
}

function sortAndSliceFieldRows(
  rows: SchemaMapFieldRow[],
  lod: SchemaMapResolvedLod,
  maxRows: number
): SchemaMapFieldRow[] {
  const roleOrder = { pk: 0, fk: 1, field: 2 } as const;
  rows.sort((a, b) => {
    const r = roleOrder[a.role] - roleOrder[b.role];
    if (r !== 0) return r;
    if (a.matchesSearch !== b.matchesSearch) return a.matchesSearch ? -1 : 1;
    return a.field.name.localeCompare(b.field.name);
  });
  if (lod === 'overview') return [];
  if (lod === 'keys') {
    const keyed = rows.filter((r) => r.role !== 'field' || r.matchesSearch);
    return (keyed.length > 0 ? keyed : rows.slice(0, 3)).slice(0, maxRows);
  }
  return rows.slice(0, maxRows);
}

/**
 * Fold paired `KQ_*` key qualifier columns onto their parent key rows for canvas card rendering,
 * prioritizing PK/FK rows and search matches, capped at `maxRows` (default 12).
 */
export function foldObjectFieldsForCard(
  obj: D360ObjectSummary,
  lod: SchemaMapResolvedLod,
  searchLower: string,
  maxRows = SCHEMA_MAP_CARD_MAX_ROWS
): {
  visibleRows: SchemaMapFieldRow[];
  totalFoldedRows: number;
  hiddenRowCount: number;
  pkCount: number;
  fkCount: number;
  kqCount: number;
  hasSearchMatch: boolean;
} {
  const normalizedSearch = searchLower.trim().toLowerCase();
  const { qualifierByFieldLower, foldedKqLower } = buildKeyQualifierFoldMap(obj.fields);
  const foldedRows: SchemaMapFieldRow[] = [];
  let pkCount = 0;
  let fkCount = 0;
  let hasSearchMatch = false;

  for (const field of obj.fields) {
    const lower = field.name.toLowerCase();
    const qualifierName = qualifierByFieldLower.get(lower);
    const matchesSearch = fieldMatchesQuery(field, qualifierName, normalizedSearch);
    if (matchesSearch) hasSearchMatch = true;
    if (foldedKqLower.has(lower)) continue;
    const role: SchemaMapFieldRow['role'] = field.isPrimaryKey ? 'pk' : field.isForeignKey ? 'fk' : 'field';
    if (role === 'pk') pkCount += 1;
    if (role === 'fk') fkCount += 1;
    foldedRows.push({ field, role, qualifierName, matchesSearch });
  }

  const visibleRows = sortAndSliceFieldRows(foldedRows, lod, maxRows);
  return {
    visibleRows,
    totalFoldedRows: foldedRows.length,
    hiddenRowCount: Math.max(0, foldedRows.length - visibleRows.length),
    pkCount,
    fkCount,
    kqCount: foldedKqLower.size,
    hasSearchMatch
  };
}

function objectMatchesFilter(
  obj: D360ObjectSummary,
  filters: SchemaMapFilters,
  dataspacePrefix?: string
): boolean {
  if (obj.kind === 'dlo') return false;
  if (!filters.includeSystemObjects && isSystemD360Object(obj, dataspacePrefix)) return false;
  if (obj.kind === 'dmo') {
    if (!filters.includeDmo) return false;
    if (!obj.mapped && !filters.includeUnmappedDmos) return false;
    return true;
  }
  if (obj.kind === 'ci') return filters.includeCi;
  return filters.includeDmo;
}

function createEdgeCollector(
  objects: readonly D360ObjectSummary[],
  activeGraphObjects: ReadonlySet<string>
): {
  edges: SchemaMapEdgeModel[];
  pushEdge: (entry: Omit<SchemaMapEdgeModel, 'id' | 'isInDataGraph'>) => void;
} {
  const byLower = new Map(objects.map((o) => [o.name.toLowerCase(), o]));
  const edges: SchemaMapEdgeModel[] = [];
  const seenKeys = new Set<string>();

  const pushEdge = (entry: Omit<SchemaMapEdgeModel, 'id' | 'isInDataGraph'>) => {
    const fromObj = byLower.get(entry.fromObject.toLowerCase());
    const toObj = byLower.get(entry.toObject.toLowerCase());
    if (!fromObj || !toObj) return;
    const key = `${fromObj.name.toLowerCase()}.${entry.fromField.toLowerCase()}->${toObj.name.toLowerCase()}.${entry.toField.toLowerCase()}`;
    if (seenKeys.has(key)) return;
    seenKeys.add(key);
    edges.push({
      ...entry,
      id: key,
      fromObject: fromObj.name,
      toObject: toObj.name,
      isInDataGraph:
        activeGraphObjects.has(fromObj.name.toLowerCase()) &&
        activeGraphObjects.has(toObj.name.toLowerCase())
    });
  };
  return { edges, pushEdge };
}

function collectEdgesForVisibleObjects(
  objects: readonly D360ObjectSummary[],
  extraRelationships: readonly D360RelationshipInfo[],
  filters: SchemaMapFilters,
  activeGraphObjects: ReadonlySet<string>
): SchemaMapEdgeModel[] {
  const rawOfficial = dedupeRelationships(...objects.map((o) => o.relationships), extraRelationships) ?? [];
  const { edges, pushEdge } = createEdgeCollector(objects, activeGraphObjects);

  for (const rel of rawOfficial) {
    const inactive = isInactiveRelationship(rel);
    if (inactive && !filters.showInactiveRelationships) continue;
    pushEdge({
      fromObject: rel.fromObject,
      fromField: rel.fromField,
      toObject: rel.toObject,
      toField: rel.toField,
      cardinalityLabel: formatCardinalityLabel(rel.cardinality),
      rawCardinality: rel.cardinality,
      relationshipName: rel.name,
      source: 'official',
      inactive
    });
  }

  if (filters.showInferredLinks) {
    for (const inf of inferUnifiedLinkEdges(objects)) {
      pushEdge({
        fromObject: inf.fromObject,
        fromField: inf.fromField,
        toObject: inf.toObject,
        toField: inf.toField,
        cardinalityLabel: 'N:1',
        rawCardinality: 'NTOONE',
        relationshipName: 'Inferred UnifiedLink',
        source: 'inferred',
        inactive: false
      });
    }
  }
  return edges;
}

function buildAdjacency(edges: readonly SchemaMapEdgeModel[]): Map<string, Set<string>> {
  const adjacency = new Map<string, Set<string>>();
  const add = (a: string, b: string) => {
    let set = adjacency.get(a);
    if (!set) {
      set = new Set<string>();
      adjacency.set(a, set);
    }
    set.add(b);
  };
  for (const edge of edges) {
    add(edge.fromObject, edge.toObject);
    add(edge.toObject, edge.fromObject);
  }
  return adjacency;
}

function buildSchemaNodes(
  filteredObjects: readonly D360ObjectSummary[],
  adjacency: ReadonlyMap<string, ReadonlySet<string>>,
  activeDataGraphObjects: ReadonlySet<string>,
  lod: SchemaMapResolvedLod,
  searchLower: string
): SchemaMapNodeModel[] {
  return filteredObjects.map((obj) => {
    const degree = adjacency.get(obj.name)?.size ?? 0;
    const isIsolated = degree === 0;
    const { hasSearchMatch, ...folded } = foldObjectFieldsForCard(obj, lod, searchLower);
    const nameMatch =
      Boolean(searchLower) &&
      (obj.name.toLowerCase().includes(searchLower) || obj.displayName.toLowerCase().includes(searchLower));
    return {
      id: obj.name,
      object: obj,
      clusterId: classifyObjectCluster(obj, isIsolated),
      degree,
      isIsolated,
      isInDataGraph: activeDataGraphObjects.has(obj.name.toLowerCase()),
      matchesSearch: nameMatch || hasSearchMatch,
      ...folded
    };
  });
}

function resolveVisibleNodesAndClusters(
  allNodes: readonly SchemaMapNodeModel[],
  filters: SchemaMapFilters,
  searchLower: string
): {
  isolatedNodes: SchemaMapNodeModel[];
  visibleNodes: SchemaMapNodeModel[];
  availableClusterIds: SchemaMapClusterId[];
  clusters: SchemaMapClusterModel[];
} {
  const isolatedNodes = allNodes.filter((n) => n.isIsolated);
  const connectedOrShown = filters.hideIsolated
    ? allNodes.filter((n) => !n.isIsolated || (Boolean(searchLower) && n.matchesSearch) || n.isInDataGraph)
    : [...allNodes];

  const availableClusterIds = Array.from(new Set(connectedOrShown.map((n) => n.clusterId))).sort(
    (a, b) => CLUSTER_META[a].order - CLUSTER_META[b].order
  );

  const hiddenClusterSet = new Set(filters.hiddenClusters ?? []);
  const visibleNodes =
    hiddenClusterSet.size > 0
      ? connectedOrShown.filter((n) => !hiddenClusterSet.has(n.clusterId))
      : connectedOrShown;

  const clusterGroups = new Map<SchemaMapClusterId, string[]>();
  for (const node of visibleNodes) {
    const list = clusterGroups.get(node.clusterId) ?? [];
    list.push(node.id);
    clusterGroups.set(node.clusterId, list);
  }
  const clusters: SchemaMapClusterModel[] = Array.from(clusterGroups.entries())
    .map(([id, nodeIds]) => ({
      id,
      label: CLUSTER_META[id].label,
      nodeIds: nodeIds.sort((a, b) => a.localeCompare(b))
    }))
    .sort((a, b) => CLUSTER_META[a.id].order - CLUSTER_META[b.id].order);

  return { isolatedNodes, visibleNodes, availableClusterIds, clusters };
}

export function buildSchemaMapModel(params: {
  catalog: SchemaCatalog | null;
  extraRelationships?: readonly D360RelationshipInfo[];
  graphs?: readonly DataGraphSummary[];
  filters: SchemaMapFilters;
  lod: SchemaMapResolvedLod;
  dataspacePrefix?: string;
}): SchemaMapModel {
  const { catalog, extraRelationships = [], graphs = [], filters, lod, dataspacePrefix } = params;
  const allObjects = catalog?.objects ?? [];
  const effectivePrefix = dataspacePrefix ?? catalog?.dataspacePrefix;
  const filteredObjects = allObjects.filter((obj) => objectMatchesFilter(obj, filters, effectivePrefix));
  const activeGraph = filters.dataGraphApiName
    ? graphs.find(
        (g) =>
          g.apiName.toLowerCase() === filters.dataGraphApiName!.toLowerCase() ||
          g.entityName.toLowerCase() === filters.dataGraphApiName!.toLowerCase()
      ) ?? null
    : null;
  const activeDataGraphObjects = collectDataGraphObjectNames(activeGraph);

  const edges = collectEdgesForVisibleObjects(filteredObjects, extraRelationships, filters, activeDataGraphObjects);
  const adjacency = buildAdjacency(edges);
  const searchLower = filters.search.trim().toLowerCase();
  const allNodes = buildSchemaNodes(filteredObjects, adjacency, activeDataGraphObjects, lod, searchLower);
  const { isolatedNodes, visibleNodes, availableClusterIds, clusters } = resolveVisibleNodesAndClusters(
    allNodes,
    filters,
    searchLower
  );
  const visibleNodeSet = new Set(visibleNodes.map((n) => n.id));
  const visibleEdges = edges.filter((e) => visibleNodeSet.has(e.fromObject) && visibleNodeSet.has(e.toObject));

  return {
    nodes: visibleNodes,
    isolatedNodes,
    edges: visibleEdges,
    clusters,
    availableClusterIds,
    nodeById: new Map(allNodes.map((n) => [n.id, n])),
    adjacency,
    activeDataGraphObjects,
    totalCatalogObjects: allObjects.length
  };
}

/**
 * Compute highlighted node & edge sets for 1-hop or 2-hop focus mode.
 * Returns `null` when depth is `'all'` or no node is selected.
 */
export function computeFocusVisibility(
  model: SchemaMapModel,
  selectedNodeId: string | null,
  depth: SchemaMapFocusDepth
): { highlightedNodes: Set<string>; highlightedEdges: Set<string> } | null {
  if (!selectedNodeId || depth === 'all') return null;
  if (!model.nodeById.has(selectedNodeId)) return null;

  const maxHops = depth === '2-hop' ? 2 : 1;
  const highlightedNodes = new Set<string>([selectedNodeId]);
  let frontier: string[] = [selectedNodeId];
  for (let hop = 0; hop < maxHops; hop += 1) {
    const next: string[] = [];
    for (const current of frontier) {
      for (const peer of model.adjacency.get(current) ?? []) {
        if (!highlightedNodes.has(peer)) {
          highlightedNodes.add(peer);
          next.push(peer);
        }
      }
    }
    frontier = next;
    if (frontier.length === 0) break;
  }

  const highlightedEdges = new Set<string>();
  for (const edge of model.edges) {
    if (highlightedNodes.has(edge.fromObject) && highlightedNodes.has(edge.toObject)) {
      highlightedEdges.add(edge.id);
    }
  }
  return { highlightedNodes, highlightedEdges };
}

/**
 * Build a ready-to-run Data 360 SQL `LEFT JOIN` snippet for a relationship edge,
 * safely formatting identifiers and using null-safe `IS NOT DISTINCT FROM` for paired `KQ_` columns.
 */
export function buildSqlJoinSnippetForEdge(
  fromObj: D360ObjectSummary | undefined,
  toObj: D360ObjectSummary | undefined,
  edge: Pick<SchemaMapEdgeModel, 'fromObject' | 'fromField' | 'toObject' | 'toField'>
): string {
  const used = new Set<string>();
  const leftAlias = generateTableAlias(edge.fromObject, used);
  used.add(leftAlias);
  const rightAlias = generateTableAlias(edge.toObject, used);
  const kq = resolveKeyQualifierPair(fromObj, edge.fromField, toObj, edge.toField);
  const leftField = formatSafeSqlIdentifier(edge.fromField);
  const rightField = formatSafeSqlIdentifier(edge.toField);
  const onParts = [`${leftAlias}.${leftField} = ${rightAlias}.${rightField}`];
  if (kq.leftKeyQualifier && kq.rightKeyQualifier) {
    const leftKq = formatSafeSqlIdentifier(kq.leftKeyQualifier);
    const rightKq = formatSafeSqlIdentifier(kq.rightKeyQualifier);
    onParts.push(`${leftAlias}.${leftKq} IS NOT DISTINCT FROM ${rightAlias}.${rightKq}`);
  }
  const fromIdent = formatSafeSqlIdentifier(edge.fromObject);
  const toIdent = formatSafeSqlIdentifier(edge.toObject);
  return [
    `SELECT ${leftAlias}.*, ${rightAlias}.*`,
    `FROM ${fromIdent} AS ${leftAlias}`,
    `LEFT JOIN ${toIdent} AS ${rightAlias}`,
    `  ON ${onParts.join('\n  AND ')}`,
    'LIMIT 50'
  ].join('\n');
}
