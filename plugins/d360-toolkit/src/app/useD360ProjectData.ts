import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { mergeCatalogObjects } from '../shared/d360-utils.ts';
import {
  DEFAULT_API_VERSION,
  type CatalogLoadProgress,
  type D360ObjectKind,
  type D360ObjectSummary,
  type DataGraphSummary,
  type DataSpaceInfo,
  type DataspacePhase,
  type ProjectWorkbenchState,
  type SchemaCatalog,
  type SfCliStatus,
  type SfOrgSummary
} from '../shared/types.ts';
import { loadCatalogIncremental } from './loadCatalogIncremental.ts';

function toErrorMessage(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

function sameSpace(a: string | null | undefined, b: string | null | undefined): boolean {
  if (!a || !b) return false;
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}

function findMatchingSpace(spaces: readonly DataSpaceInfo[], candidate?: string | null): DataSpaceInfo | null {
  if (!candidate) return null;
  return spaces.find((s) => sameSpace(s.name, candidate)) ?? null;
}

interface DataSpacesLoadState {
  orgKey: string | null;
  status: 'idle' | 'loading' | 'loaded' | 'error';
  items: DataSpaceInfo[];
  error: string | null;
}

const IDLE_CATALOG_PROGRESS: CatalogLoadProgress = {
  loading: false,
  pendingLabels: [],
  loadedCount: 0
};

export function useD360ProjectData(
  projectId: string,
  rpcCall: <T = unknown>(method: string, args?: Record<string, unknown>) => Promise<T>
) {
  const [workbench, setWorkbench] = useState<ProjectWorkbenchState | null>(null);
  const [orgs, setOrgs] = useState<SfOrgSummary[]>([]);
  const [orgsLoading, setOrgsLoading] = useState(false);
  const [dataspacesState, setDataspacesState] = useState<DataSpacesLoadState>({
    orgKey: null,
    status: 'idle',
    items: [],
    error: null
  });
  const [unverifiedOverride, setUnverifiedOverride] = useState<{ orgKey: string; dataspace: string } | null>(null);
  const [catalogState, setCatalogState] = useState<{ scopeKey: string; data: SchemaCatalog | null }>({
    scopeKey: '',
    data: null
  });
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [catalogProgress, setCatalogProgress] = useState<CatalogLoadProgress>(IDLE_CATALOG_PROGRESS);
  const [showUnmappedDmos, setShowUnmappedDmos] = useState(false);
  const [schemaSearch, setSchemaSearch] = useState('');
  const [schemaKindFilter, setSchemaKindFilter] = useState<'all' | D360ObjectKind>('all');
  const [expandedSchemaObj, setExpandedSchemaObj] = useState<string | null>(null);
  const [graphsState, setGraphsState] = useState<{ scopeKey: string; items: DataGraphSummary[] }>({
    scopeKey: '',
    items: []
  });
  const [graphsLoading, setGraphsLoading] = useState(false);
  const [reauthenticatingOrgKey, setReauthenticatingOrgKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [contextNotice, setContextNotice] = useState<string | null>(null);

  const wbSeqRef = useRef(0);
  const orgsSeqRef = useRef(0);
  const dsSeqRef = useRef(0);
  const catalogSeqRef = useRef(0);
  const graphsSeqRef = useRef(0);
  const lastOrgRef = useRef<string | null>(null);
  const lastReadyScopeRef = useRef<string>('');
  const dataspacesStateRef = useRef(dataspacesState);
  dataspacesStateRef.current = dataspacesState;
  const loadDataspacesRef = useRef<(orgKey: string, refresh: boolean) => Promise<void>>(async () => {});

  const loadWorkbench = useCallback(async (): Promise<ProjectWorkbenchState | null> => {
    if (!projectId) return null;
    const seq = ++wbSeqRef.current;
    try {
      const wb = await rpcCall<ProjectWorkbenchState>('workbench.load', { projectId });
      if (seq === wbSeqRef.current) setWorkbench(wb);
      return wb;
    } catch (err) {
      if (seq === wbSeqRef.current) setError(toErrorMessage(err));
      return null;
    }
  }, [projectId, rpcCall]);

  const loadOrgs = useCallback(async () => {
    if (!projectId) return;
    const seq = ++orgsSeqRef.current;
    setOrgsLoading(true);
    try {
      const list = await rpcCall<SfOrgSummary[]>('orgs.list', { projectId });
      if (seq === orgsSeqRef.current) setOrgs(list);
    } catch (err) {
      if (seq === orgsSeqRef.current) setError(toErrorMessage(err));
    } finally {
      if (seq === orgsSeqRef.current) setOrgsLoading(false);
    }
  }, [projectId, rpcCall]);

  const rescanOrgs = useCallback(async () => {
    if (!projectId) return;
    setError(null);
    const wb = await loadWorkbench();
    if (wb?.cliStatus?.available === false) {
      orgsSeqRef.current++;
      setOrgs([]);
      setOrgsLoading(false);
      return;
    }
    await loadOrgs();
    const nextOrgKey = wb?.binding.orgKey ?? null;
    if (
      nextOrgKey &&
      dataspacesStateRef.current.orgKey === nextOrgKey &&
      dataspacesStateRef.current.status === 'error'
    ) {
      void loadDataspacesRef.current(nextOrgKey, true);
    }
  }, [projectId, loadWorkbench, loadOrgs]);

  useEffect(() => {
    if (!projectId) return;
    setSchemaSearch('');
    setSchemaKindFilter('all');
    setExpandedSchemaObj(null);
    lastOrgRef.current = null;
    lastReadyScopeRef.current = '';
    let cancelled = false;
    void loadWorkbench().then((wb) => {
      if (cancelled) return;
      if (wb?.cliStatus?.available === false) {
        orgsSeqRef.current++;
        setOrgs([]);
        setOrgsLoading(false);
        return;
      }
      void loadOrgs();
    });
    return () => {
      cancelled = true;
      wbSeqRef.current++;
      orgsSeqRef.current++;
    };
  }, [projectId, loadWorkbench, loadOrgs]);

  const cliStatus: SfCliStatus | null = workbench?.cliStatus ?? null;
  const cliUnavailable = cliStatus?.available === false;
  const activeOrgKey = workbench?.binding.orgKey ?? null;
  const activeOrgInfo = useMemo(
    () => orgs.find((o) => o.alias === activeOrgKey || o.username === activeOrgKey) ?? null,
    [orgs, activeOrgKey]
  );
  const apiVersion = activeOrgInfo?.apiVersion ?? DEFAULT_API_VERSION;

  const dataspaces = useMemo(
    () => (dataspacesState.orgKey === activeOrgKey && dataspacesState.status === 'loaded' ? dataspacesState.items : []),
    [dataspacesState, activeOrgKey]
  );

  const dataspaceUnverified = Boolean(
    activeOrgKey && unverifiedOverride && unverifiedOverride.orgKey === activeOrgKey
  );

  const boundDataspace = workbench?.binding.dataspace ?? null;

  const resolvedVerifiedSpace = useMemo(() => {
    if (!activeOrgKey || dataspacesState.orgKey !== activeOrgKey || dataspacesState.status !== 'loaded') {
      return null;
    }
    return findMatchingSpace(dataspacesState.items, boundDataspace);
  }, [activeOrgKey, dataspacesState, boundDataspace]);

  const activeDataspace: string | null = dataspaceUnverified
    ? unverifiedOverride!.dataspace
    : resolvedVerifiedSpace?.name ?? null;

  const dataspacePhase: DataspacePhase = useMemo(() => {
    if (!activeOrgKey || cliUnavailable) return 'no-org';
    if (dataspaceUnverified) return 'ready';
    if (dataspacesState.orgKey !== activeOrgKey || dataspacesState.status === 'idle' || dataspacesState.status === 'loading') {
      return 'loading';
    }
    if (dataspacesState.status === 'error') return 'error';
    if (activeDataspace) return 'ready';
    return 'needs-selection';
  }, [activeOrgKey, cliUnavailable, dataspaceUnverified, dataspacesState, activeDataspace]);

  const dataspaceError =
    dataspacesState.orgKey === activeOrgKey && dataspacesState.status === 'error' ? dataspacesState.error : null;

  const activeScopeKey =
    activeOrgKey && dataspacePhase === 'ready' && activeDataspace ? `${activeOrgKey}::${activeDataspace}` : '';

  // Keep Schema Explorer search/filter across view switches; reset only when org or Data Space changes.
  useEffect(() => {
    if (lastOrgRef.current && activeOrgKey !== lastOrgRef.current) {
      setSchemaSearch('');
      setSchemaKindFilter('all');
      setExpandedSchemaObj(null);
      lastReadyScopeRef.current = '';
    }
    lastOrgRef.current = activeOrgKey;
  }, [activeOrgKey]);

  useEffect(() => {
    if (!activeScopeKey) return;
    if (lastReadyScopeRef.current && lastReadyScopeRef.current !== activeScopeKey) {
      setSchemaSearch('');
      setSchemaKindFilter('all');
      setExpandedSchemaObj(null);
    }
    lastReadyScopeRef.current = activeScopeKey;
  }, [activeScopeKey]);

  const bindProject = useCallback(
    async (nextOrg: string | null, nextDs?: string | null, notice?: string): Promise<boolean> => {
      if (!projectId) return false;
      setError(null);
      if (nextOrg !== activeOrgKey || nextDs) {
        setUnverifiedOverride((prev) => (prev && prev.orgKey === nextOrg && nextDs === prev.dataspace ? prev : null));
      }
      try {
        const args: Record<string, unknown> = { projectId, orgKey: nextOrg };
        if (nextDs !== undefined) {
          args.dataspace = nextDs;
        }
        await rpcCall('orgs.bindProject', args);
        await loadWorkbench();
        if (notice) setContextNotice(notice);
        return true;
      } catch (err) {
        setError(toErrorMessage(err));
        return false;
      }
    },
    [projectId, activeOrgKey, rpcCall, loadWorkbench]
  );

  const continueWithUnverifiedDataspace = useCallback(
    async (rawName: string) => {
      if (!projectId || !activeOrgKey) return;
      const clean = rawName.trim();
      if (!clean) {
        setError('Enter a Data Space API name to continue.');
        return;
      }
      setError(null);
      setUnverifiedOverride({ orgKey: activeOrgKey, dataspace: clean });
      try {
        await rpcCall('orgs.bindProject', { projectId, orgKey: activeOrgKey, dataspace: clean });
        await loadWorkbench();
        setContextNotice(`Continuing with unverified Data Space "${clean}".`);
      } catch (err) {
        setError(toErrorMessage(err));
      }
    },
    [projectId, activeOrgKey, rpcCall, loadWorkbench]
  );

  const activeOrgInfoRef = useRef(activeOrgInfo);
  activeOrgInfoRef.current = activeOrgInfo;
  const activeDataspaceInfoRef = useRef(resolvedVerifiedSpace);
  activeDataspaceInfoRef.current = resolvedVerifiedSpace;
  const workbenchRef = useRef(workbench);
  workbenchRef.current = workbench;
  const bindProjectRef = useRef(bindProject);
  bindProjectRef.current = bindProject;

  const loadDataspaces = useCallback(
    async (orgKey: string, refresh: boolean) => {
      const seq = ++dsSeqRef.current;
      setUnverifiedOverride((prev) => (prev && prev.orgKey === orgKey ? null : prev));
      setDataspacesState({ orgKey, status: 'loading', items: [], error: null });
      try {
        const list = await rpcCall<DataSpaceInfo[]>('dataspaces.list', { orgKey, refresh });
        if (seq !== dsSeqRef.current) return;
        setDataspacesState({ orgKey, status: 'loaded', items: list, error: null });

        const currentBinding = workbenchRef.current?.binding;
        const currentBoundDs = currentBinding?.orgKey === orgKey ? currentBinding.dataspace : null;
        if (findMatchingSpace(list, currentBoundDs)) {
          return;
        }

        const rememberedDs = currentBinding?.dataspaceByOrg?.[orgKey] ?? null;
        const orgInfo = activeOrgInfoRef.current;
        const explicitOrgDefault = orgInfo?.hasExplicitDefaultDataspace ? orgInfo.defaultDataspace : null;

        const autoPick =
          findMatchingSpace(list, rememberedDs) ??
          findMatchingSpace(list, explicitOrgDefault) ??
          (list.length === 1 ? list[0] : null);

        if (autoPick) {
          void bindProjectRef.current(orgKey, autoPick.name);
        }
      } catch (err) {
        if (seq !== dsSeqRef.current) return;
        const msg = toErrorMessage(err);
        setDataspacesState({ orgKey, status: 'error', items: [], error: msg });
        setError(msg);
      }
    },
    [rpcCall]
  );
  loadDataspacesRef.current = loadDataspaces;

  // Step 1: Always discover org-level Data Spaces FIRST when the active org changes.
  useEffect(() => {
    if (!activeOrgKey || cliUnavailable) {
      dsSeqRef.current++;
      setUnverifiedOverride(null);
      setDataspacesState({ orgKey: null, status: 'idle', items: [], error: null });
      return () => {
        dsSeqRef.current++;
      };
    }
    void loadDataspaces(activeOrgKey, false);
    return () => {
      dsSeqRef.current++;
    };
  }, [activeOrgKey, cliUnavailable, loadDataspaces]);

  const loadCatalog = useCallback(
    async (orgKey: string, ds: string, refresh: boolean, includeUnmapped: boolean) => {
      const seq = ++catalogSeqRef.current;
      const scopeKey = `${orgKey}::${ds}`;
      setCatalogLoading(true);
      setCatalogProgress({ loading: true, pendingLabels: ['objects'], loadedCount: 0 });
      try {
        await loadCatalogIncremental({
          orgKey,
          dataspace: ds,
          dataspacePrefix: activeDataspaceInfoRef.current?.prefix,
          refresh,
          includeUnmappedDmos: includeUnmapped,
          rpcCall,
          isCurrent: () => seq === catalogSeqRef.current,
          onUpdate: (nextCatalog, progress) => {
            if (seq !== catalogSeqRef.current) return;
            setCatalogState({ scopeKey, data: nextCatalog });
            setCatalogProgress(progress);
          }
        });
      } catch (err) {
        if (seq === catalogSeqRef.current) setError(toErrorMessage(err));
      } finally {
        if (seq === catalogSeqRef.current) {
          setCatalogLoading(false);
          setCatalogProgress((prev) => ({ ...prev, loading: false, pendingLabels: [] }));
        }
      }
    },
    [rpcCall]
  );

  const describeCatalogObject = useCallback(
    async (objectName: string): Promise<D360ObjectSummary | null> => {
      if (!activeOrgKey || !activeDataspace || dataspacePhase !== 'ready') return null;
      const scopeKey = `${activeOrgKey}::${activeDataspace}`;
      try {
        const described = await rpcCall<D360ObjectSummary>('catalog.describe', {
          orgKey: activeOrgKey,
          dataspace: activeDataspace,
          objectName
        });
        if (!described || !described.name) return null;
        setCatalogState((prev) => {
          if (prev.scopeKey !== scopeKey || !prev.data) return prev;
          return {
            scopeKey,
            data: {
              ...prev.data,
              objects: mergeCatalogObjects(prev.data.objects, [described])
            }
          };
        });
        return described;
      } catch {
        // Non-fatal: full metadata section may still populate fields or object may have none.
        return null;
      }
    },
    [activeOrgKey, activeDataspace, dataspacePhase, rpcCall]
  );

  const loadGraphs = useCallback(
    async (orgKey: string, ds: string) => {
      const seq = ++graphsSeqRef.current;
      const scopeKey = `${orgKey}::${ds}`;
      setGraphsLoading(true);
      try {
        const res = await rpcCall<DataGraphSummary[]>('graphs.list', { orgKey, dataspace: ds });
        if (seq === graphsSeqRef.current) {
          setGraphsState({ scopeKey, items: res });
        }
      } catch (err) {
        if (seq === graphsSeqRef.current) setError(toErrorMessage(err));
      } finally {
        if (seq === graphsSeqRef.current) setGraphsLoading(false);
      }
    },
    [rpcCall]
  );

  // Step 2: Only load Data Graphs AFTER Data Space context is ready.
  useEffect(() => {
    if (!activeOrgKey || cliUnavailable || dataspacePhase !== 'ready' || !activeDataspace) {
      graphsSeqRef.current++;
      setGraphsState({ scopeKey: '', items: [] });
      setGraphsLoading(false);
      return;
    }
    void loadGraphs(activeOrgKey, activeDataspace);
    return () => {
      graphsSeqRef.current++;
    };
  }, [activeOrgKey, activeDataspace, dataspacePhase, cliUnavailable, loadGraphs]);

  // Step 2: Only load Schema Catalog AFTER Data Space context is ready.
  useEffect(() => {
    if (!activeOrgKey || cliUnavailable || dataspacePhase !== 'ready' || !activeDataspace) {
      catalogSeqRef.current++;
      setCatalogState({ scopeKey: '', data: null });
      setCatalogLoading(false);
      setCatalogProgress(IDLE_CATALOG_PROGRESS);
      return;
    }
    void loadCatalog(activeOrgKey, activeDataspace, false, showUnmappedDmos);
    return () => {
      catalogSeqRef.current++;
    };
  }, [activeOrgKey, activeDataspace, dataspacePhase, showUnmappedDmos, cliUnavailable, loadCatalog]);

  const switchDataspace = useCallback(
    async (nextDs: string, notice?: string): Promise<boolean> => {
      if (!activeOrgKey) return false;
      return bindProject(activeOrgKey, nextDs, notice);
    },
    [activeOrgKey, bindProject]
  );

  const reauthenticateOrg = useCallback(
    async (targetOrgKey?: string): Promise<boolean> => {
      if (!projectId || cliUnavailable) return false;
      const key = (targetOrgKey ?? activeOrgKey ?? '').trim();
      if (!key) return false;
      const targetOrg = orgs.find((o) => o.alias === key || o.username === key) ?? null;
      setReauthenticatingOrgKey(key);
      setError(null);
      try {
        await rpcCall<SfOrgSummary[]>('orgs.reauthenticate', {
          orgKey: key,
          alias: targetOrg?.alias ?? undefined,
          instanceUrl: targetOrg?.instanceUrl ?? undefined,
          projectId
        });
        await loadWorkbench();
        await loadOrgs();
        const matchesActive =
          Boolean(activeOrgKey) &&
          (activeOrgKey === key ||
            activeOrgKey === targetOrg?.alias ||
            activeOrgKey === targetOrg?.username);
        if (matchesActive && activeOrgKey) {
          void loadDataspaces(activeOrgKey, true);
          if (dataspacePhase === 'ready' && activeDataspace) {
            void loadCatalog(activeOrgKey, activeDataspace, true, showUnmappedDmos);
            void loadGraphs(activeOrgKey, activeDataspace);
          }
        }
        setContextNotice(`Re-authenticated "${key}".`);
        return true;
      } catch (err) {
        setError(toErrorMessage(err));
        return false;
      } finally {
        setReauthenticatingOrgKey((prev) => (prev === key ? null : prev));
      }
    },
    [
      projectId,
      cliUnavailable,
      activeOrgKey,
      orgs,
      rpcCall,
      loadWorkbench,
      loadOrgs,
      loadDataspaces,
      dataspacePhase,
      activeDataspace,
      loadCatalog,
      showUnmappedDmos,
      loadGraphs
    ]
  );

  return {
    workbench,
    cliStatus,
    orgs,
    orgsLoading,
    reauthenticatingOrgKey,
    activeOrgKey,
    activeOrgInfo,
    activeDataspace,
    activeDataspaceInfo: resolvedVerifiedSpace,
    dataspacePhase,
    dataspaceError,
    dataspaceUnverified,
    apiVersion,
    dataspaces,
    catalog: catalogState.scopeKey === activeScopeKey ? catalogState.data : null,
    catalogLoading,
    catalogProgress: catalogState.scopeKey === activeScopeKey || catalogLoading ? catalogProgress : IDLE_CATALOG_PROGRESS,
    showUnmappedDmos,
    setShowUnmappedDmos,
    schemaSearch,
    setSchemaSearch,
    schemaKindFilter,
    setSchemaKindFilter,
    expandedSchemaObj,
    setExpandedSchemaObj,
    describeCatalogObject,
    graphs: graphsState.scopeKey === activeScopeKey ? graphsState.items : [],
    graphsLoading,
    error,
    setError,
    contextNotice,
    setContextNotice,
    loadWorkbench,
    loadOrgs,
    rescanOrgs,
    reauthenticateOrg,
    bindProject,
    switchDataspace,
    continueWithUnverifiedDataspace,
    refreshDataspaces: () => {
      if (activeOrgKey && !cliUnavailable) void loadDataspaces(activeOrgKey, true);
    },
    refreshCatalog: () => {
      if (activeOrgKey && activeDataspace && dataspacePhase === 'ready' && !cliUnavailable) {
        void loadCatalog(activeOrgKey, activeDataspace, true, showUnmappedDmos);
      }
    },
    refreshGraphs: () => {
      if (activeOrgKey && activeDataspace && dataspacePhase === 'ready' && !cliUnavailable) {
        void loadGraphs(activeOrgKey, activeDataspace);
      }
    }
  };
}
