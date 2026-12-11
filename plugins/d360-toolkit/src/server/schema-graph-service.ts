import { dedupeRelationships, isInactiveRelationship } from '../shared/d360-utils.ts';
import {
  AGENT_SCHEMA_GRAPH_MAX_OBJECTS,
  type D360ObjectKind,
  type D360ObjectSummary,
  type D360RelationshipInfo,
  type SchemaCatalog,
  type SchemaGraphSummaryNode,
  type SchemaGraphSummaryResult
} from '../shared/types.ts';

export { isInactiveRelationship };

export interface SchemaGraphSummaryOptions {
  kind?: 'all' | D360ObjectKind;
  focusObject?: string;
  hops?: 1 | 2;
  includeInactive?: boolean;
  maxObjects?: number;
}

export function buildSchemaGraphNode(obj: D360ObjectSummary): SchemaGraphSummaryNode {
  const primaryKeys: string[] = [];
  const foreignKeys: string[] = [];
  const qualifierSet = new Set<string>();

  for (const field of obj.fields) {
    if (field.isPrimaryKey) primaryKeys.push(field.name);
    if (field.isForeignKey) foreignKeys.push(field.name);
    if (field.keyQualifier?.trim()) qualifierSet.add(field.keyQualifier.trim());
    if (/^kq_/i.test(field.name)) qualifierSet.add(field.name);
  }

  return {
    name: obj.name,
    displayName: obj.displayName,
    kind: obj.kind,
    ...(obj.category ? { category: obj.category } : {}),
    mapped: obj.mapped,
    primaryKeys,
    foreignKeys,
    keyQualifiers: Array.from(qualifierSet),
    fieldCount: obj.fields.length
  };
}

function collectCatalogEdges(
  objects: readonly D360ObjectSummary[],
  includeInactive: boolean
): D360RelationshipInfo[] {
  const all = dedupeRelationships(...objects.map((o) => o.relationships)) ?? [];
  return includeInactive ? all : all.filter((rel) => !isInactiveRelationship(rel));
}

function buildUndirectedAdjacency(edges: readonly D360RelationshipInfo[]): Map<string, Set<string>> {
  const adj = new Map<string, Set<string>>();
  const link = (a: string, b: string) => {
    let set = adj.get(a);
    if (!set) {
      set = new Set<string>();
      adj.set(a, set);
    }
    set.add(b);
  };
  for (const edge of edges) {
    const from = edge.fromObject.toLowerCase();
    const to = edge.toObject.toLowerCase();
    if (from === to) continue;
    link(from, to);
    link(to, from);
  }
  return adj;
}

function collectNeighborhoodLower(
  focusLower: string,
  adjacency: ReadonlyMap<string, ReadonlySet<string>>,
  maxHops: 1 | 2
): Set<string> {
  const visited = new Set<string>([focusLower]);
  let frontier: string[] = [focusLower];
  for (let depth = 0; depth < maxHops; depth += 1) {
    const next: string[] = [];
    for (const current of frontier) {
      for (const neighbor of adjacency.get(current) ?? []) {
        if (!visited.has(neighbor)) {
          visited.add(neighbor);
          next.push(neighbor);
        }
      }
    }
    frontier = next;
    if (frontier.length === 0) break;
  }
  return visited;
}

function clampMaxObjects(raw: number | undefined): number {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return AGENT_SCHEMA_GRAPH_MAX_OBJECTS;
  return Math.min(AGENT_SCHEMA_GRAPH_MAX_OBJECTS, Math.max(1, Math.floor(raw)));
}

/**
 * Build a compact, read-only schema graph summary (nodes + edges) from a cached Data Space catalog.
 * Supports object-kind filtering, 1-hop or 2-hop focus neighborhoods, and strict node capping for agents.
 */
export function buildSchemaGraphSummary(
  catalog: SchemaCatalog,
  options: SchemaGraphSummaryOptions = {}
): SchemaGraphSummaryResult {
  const kind = options.kind ?? 'dmo';
  const includeInactive = Boolean(options.includeInactive);
  const focusLower = options.focusObject?.trim().toLowerCase() || '';
  const maxObjects = clampMaxObjects(options.maxObjects);

  const allEdges = collectCatalogEdges(catalog.objects, includeInactive);
  const adjacency = buildUndirectedAdjacency(allEdges);

  let candidates = catalog.objects.filter((obj) => kind === 'all' || obj.kind === kind);
  if (focusLower) {
    const allowed = collectNeighborhoodLower(focusLower, adjacency, options.hops === 2 ? 2 : 1);
    const byLower = new Map(catalog.objects.map((o) => [o.name.toLowerCase(), o]));
    candidates = Array.from(allowed)
      .map((key) => byLower.get(key))
      .filter((o): o is D360ObjectSummary => Boolean(o));
  }

  const degreeOf = (name: string) => adjacency.get(name.toLowerCase())?.size ?? 0;
  const sorted = [...candidates].sort((a, b) => {
    if (focusLower) {
      if (a.name.toLowerCase() === focusLower) return -1;
      if (b.name.toLowerCase() === focusLower) return 1;
    }
    const degDiff = degreeOf(b.name) - degreeOf(a.name);
    if (degDiff !== 0) return degDiff;
    return a.name.localeCompare(b.name);
  });

  const limited = sorted.slice(0, maxObjects);
  const includedNames = new Set(limited.map((o) => o.name.toLowerCase()));
  const edges = allEdges.filter(
    (e) => includedNames.has(e.fromObject.toLowerCase()) && includedNames.has(e.toObject.toLowerCase())
  );

  return {
    org: catalog.orgKey,
    dataspace: catalog.dataspace,
    ...(catalog.dataspacePrefix ? { dataspacePrefix: catalog.dataspacePrefix } : {}),
    cachedAt: catalog.cachedAt,
    totalObjects: sorted.length,
    returnedObjects: limited.length,
    truncated: sorted.length > limited.length,
    nodes: limited.map(buildSchemaGraphNode),
    edges
  };
}

/**
 * Execute an async task across items with bounded concurrency, preserving input order
 * and isolating per-item errors so one failing DMO does not abort a full Data Space sync.
 */
export async function runBoundedConcurrency<T, R>(
  items: readonly T[],
  concurrency: number,
  worker: (item: T, index: number) => Promise<R>
): Promise<Array<{ status: 'fulfilled'; value: R } | { status: 'rejected'; reason: unknown }>> {
  const safeConcurrency = Number.isFinite(concurrency) ? Math.floor(concurrency) : 1;
  const limit = Math.max(1, safeConcurrency);
  const results = new Array<{ status: 'fulfilled'; value: R } | { status: 'rejected'; reason: unknown }>(
    items.length
  );
  let cursor = 0;

  const runNext = async (): Promise<void> => {
    while (cursor < items.length) {
      const idx = cursor;
      cursor += 1;
      try {
        const value = await worker(items[idx], idx);
        results[idx] = { status: 'fulfilled', value };
      } catch (reason) {
        results[idx] = { status: 'rejected', reason };
      }
    }
  };

  const workers = Array.from({ length: Math.min(limit, items.length) }, () => runNext());
  await Promise.all(workers);
  return results;
}
