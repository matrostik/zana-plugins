import type {
  D360ObjectKind,
  DataGraphSummary,
  DataSpaceInfo,
  ProjectWorkbenchState,
  SchemaCatalog,
  SfOrgSummary
} from '../shared/types.ts';

export type ActiveProjectView = 'sql' | 'schema' | 'graphs' | 'orgs';

export interface DataSpacesLoadState {
  orgKey: string | null;
  status: 'idle' | 'loading' | 'loaded' | 'error';
  items: DataSpaceInfo[];
  error: string | null;
}

export interface CachedCatalogState {
  scopeKey: string;
  data: SchemaCatalog | null;
  includesUnmappedDmos: boolean;
  complete: boolean;
}

export interface CachedGraphsState {
  scopeKey: string;
  items: DataGraphSummary[];
  loaded: boolean;
}

/**
 * In-memory session snapshot for a project's D360 Toolkit bootstrap data and UI context.
 * Survives Zana tab switches and plugin remounts within a session so revisiting the plugin
 * is instant without re-running org/Data Space/catalog/graph loading gates.
 */
export interface ProjectSessionState {
  activeView: ActiveProjectView;
  workbench: ProjectWorkbenchState | null;
  orgs: SfOrgSummary[];
  orgsLoaded: boolean;
  dataspacesState: DataSpacesLoadState;
  unverifiedOverride: { orgKey: string; dataspace: string } | null;
  catalogState: CachedCatalogState;
  graphsState: CachedGraphsState;
  showUnmappedDmos: boolean;
  schemaSearch: string;
  schemaKindFilter: 'all' | D360ObjectKind;
  expandedSchemaObj: string | null;
}

export const MAX_PROJECT_SESSION_ENTRIES = 5;

export function createDefaultProjectSessionState(): ProjectSessionState {
  return {
    activeView: 'sql',
    workbench: null,
    orgs: [],
    orgsLoaded: false,
    dataspacesState: {
      orgKey: null,
      status: 'idle',
      items: [],
      error: null
    },
    unverifiedOverride: null,
    catalogState: {
      scopeKey: '',
      data: null,
      includesUnmappedDmos: false,
      complete: false
    },
    graphsState: {
      scopeKey: '',
      items: [],
      loaded: false
    },
    showUnmappedDmos: false,
    schemaSearch: '',
    schemaKindFilter: 'all',
    expandedSchemaObj: null
  };
}

const store = new Map<string, ProjectSessionState>();

export function loadProjectSession(projectId: string): ProjectSessionState | undefined {
  if (!projectId) return undefined;
  const existing = store.get(projectId);
  if (existing !== undefined) {
    store.delete(projectId);
    store.set(projectId, existing);
  }
  return existing;
}

export function saveProjectSession(projectId: string, state: ProjectSessionState): void {
  if (!projectId) return;
  if (store.has(projectId)) {
    store.delete(projectId);
  }
  store.set(projectId, state);
  while (store.size > MAX_PROJECT_SESSION_ENTRIES) {
    const oldestKey = store.keys().next().value;
    if (oldestKey === undefined) break;
    store.delete(oldestKey);
  }
}

export function patchProjectSession(projectId: string, patch: Partial<ProjectSessionState>): void {
  if (!projectId) return;
  const base = loadProjectSession(projectId) ?? createDefaultProjectSessionState();
  saveProjectSession(projectId, { ...base, ...patch });
}

export function resetProjectSessionStore(): void {
  store.clear();
}
