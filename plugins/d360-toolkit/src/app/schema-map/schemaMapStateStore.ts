import type { D360RelationshipInfo } from '../../shared/types.ts';
import type { SchemaMapLayoutResult } from './elkLayout.ts';
import type { InspectorTab } from './SchemaMapInspector.tsx';
import type { SchemaMapViewport } from './SchemaMapMinimap.tsx';
import {
  DEFAULT_SCHEMA_MAP_FILTERS,
  type SchemaMapFilters,
  type SchemaMapFocusDepth,
  type SchemaMapResolvedLod
} from './schemaGraphModel.ts';

/**
 * In-memory session snapshot of Schema Map UI state per `(projectId, orgKey, dataspace)`.
 * Survives switching between Schema Map / Query Studio / Data Graphs / Org & Tools
 * as well as leaving and returning to the D360 Toolkit plugin tab within the same session.
 */
export interface SchemaMapSessionState {
  railOpen: boolean;
  inspectorOpen: boolean;
  inspectorTab: InspectorTab;
  filters: SchemaMapFilters;
  cardDetail: SchemaMapResolvedLod;
  focusDepth: SchemaMapFocusDepth;
  viewport: SchemaMapViewport | null;
  viewportStructureSignature: string | null;
  lastLayout: SchemaMapLayoutResult | null;
  lastLayoutSignature: string | null;
  selectedNodeId: string | null;
  selectedEdgeId: string | null;
  extraRelationships: D360RelationshipInfo[];
}

export const MAX_SCHEMA_MAP_STATE_ENTRIES = 10;

export function createDefaultSchemaMapSessionState(
  overrides: { includeUnmappedDmos?: boolean; includeSystemObjects?: boolean } = {}
): SchemaMapSessionState {
  return {
    railOpen: false,
    inspectorOpen: false,
    inspectorTab: 'fields',
    filters: {
      ...DEFAULT_SCHEMA_MAP_FILTERS,
      includeUnmappedDmos: overrides.includeUnmappedDmos ?? DEFAULT_SCHEMA_MAP_FILTERS.includeUnmappedDmos,
      includeSystemObjects: overrides.includeSystemObjects ?? DEFAULT_SCHEMA_MAP_FILTERS.includeSystemObjects
    },
    cardDetail: 'overview',
    focusDepth: '1-hop',
    viewport: null,
    viewportStructureSignature: null,
    lastLayout: null,
    lastLayoutSignature: null,
    selectedNodeId: null,
    selectedEdgeId: null,
    extraRelationships: []
  };
}

export function schemaMapStateKey(projectId: string, orgKey: string | null, dataspace: string): string {
  return `${projectId}::${orgKey ?? ''}::${dataspace}`;
}

const store = new Map<string, SchemaMapSessionState>();

export function loadSchemaMapState(key: string): SchemaMapSessionState | undefined {
  if (!key) return undefined;
  const existing = store.get(key);
  if (existing !== undefined) {
    store.delete(key);
    store.set(key, existing);
  }
  return existing;
}

export function saveSchemaMapState(key: string, state: SchemaMapSessionState): void {
  if (!key) return;
  if (store.has(key)) {
    store.delete(key);
  }
  store.set(key, state);
  while (store.size > MAX_SCHEMA_MAP_STATE_ENTRIES) {
    const oldestKey = store.keys().next().value;
    if (oldestKey === undefined) break;
    store.delete(oldestKey);
  }
}

export function resetSchemaMapStateStore(): void {
  store.clear();
}
