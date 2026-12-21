import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { dedupeRelationships, extractAuthExpiredOrgKey, mergeCatalogObjects } from '../shared/d360-utils.ts';
import {
  DEFAULT_API_VERSION,
  type CatalogLoadProgress,
  type D360ObjectKind,
  type D360ObjectSummary,
  type D360RelationshipInfo,
  type DataGraphSummary,
  type DataSpaceInfo,
  type DataspacePhase,
  type ConfirmCredentialIdentityResult,
  type ProjectWorkbenchState,
  type SfCliStatus,
  type SfOrgSummary
} from '../shared/types.ts';
import { loadCatalogIncremental } from './loadCatalogIncremental.ts';
import { loadProjectSession } from './projectSessionStore.ts';
import { useCredentialRefresh } from './useCredentialRefresh.ts';
import {
  activateSqlWorkbenchProject,
  getProjectSqlResultWriteSeq,
  hasPendingProjectSqlSessionSync,
  hydrateProjectSqlResultsFromServer
} from './sqlWorkbenchStateStore.ts';
import { useProjectSessionSnapshot, type ProjectDataSnapshot } from './useProjectSessionSnapshot.ts';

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

function deriveScopeKey(snapshot: ProjectDataSnapshot): string {
  const orgKey = snapshot.workbench?.binding.orgKey ?? null;
  if (!orgKey || snapshot.workbench?.cliStatus?.available === false) return '';
  if (snapshot.unverifiedOverride && snapshot.unverifiedOverride.orgKey === orgKey) {
    return `${orgKey}::${snapshot.unverifiedOverride.dataspace}`;
  }
  if (snapshot.dataspacesState.orgKey === orgKey && snapshot.dataspacesState.status === 'loaded') {
    const matched = findMatchingSpace(snapshot.dataspacesState.items, snapshot.workbench?.binding.dataspace);
    if (matched) return `${orgKey}::${matched.name}`;
  }
  return '';
}

export type { CredentialRefreshState, RefreshCredentialsOutcome } from './useCredentialRefresh.ts';

const IDLE_CATALOG_PROGRESS: CatalogLoadProgress = {
  loading: false,
  pendingLabels: [],
  loadedCount: 0
};

export function useD360ProjectData(
  projectId: string,
  rpcCall: <T = unknown>(method: string, args?: Record<string, unknown>) => Promise<T>
) {
  const {
    isSynced,
    data: snapshot,
    dataRef: committedRef,
    updateData,
    updateDataForProject
  } = useProjectSessionSnapshot(projectId);
  const {
    workbench,
    orgs,
    dataspacesState,
    unverifiedOverride,
    catalogState,
    graphsState,
    showUnmappedDmos,
    schemaSearch,
    schemaKindFilter,
    expandedSchemaObj
  } = snapshot;

  const [orgsLoading, setOrgsLoading] = useState(false);
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [catalogProgress, setCatalogProgress] = useState<CatalogLoadProgress>(IDLE_CATALOG_PROGRESS);
  const [graphsLoading, setGraphsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [contextNotice, setContextNotice] = useState<string | null>(null);

  const activeProjectIdRef = useRef(projectId);
  const projectGenRef = useRef(0);
  if (projectId) {
    activateSqlWorkbenchProject(projectId);
  }
  if (activeProjectIdRef.current !== projectId) {
    activeProjectIdRef.current = projectId;
    projectGenRef.current += 1;
  }

  const wbSeqRef = useRef(0);
  const orgsSeqRef = useRef(0);
  const dsSeqRef = useRef(0);
  const catalogSeqRef = useRef(0);
  const graphsSeqRef = useRef(0);
  const lastOrgRef = useRef<string | null>(workbench?.binding.orgKey ?? null);
  const lastReadyScopeRef = useRef<string>(deriveScopeKey(snapshot));
  const lastOwnerProjectRef = useRef<string>(projectId);

  const isProjectOpCurrent = useCallback(
    (targetProjectId: string, gen: number): boolean =>
      activeProjectIdRef.current === targetProjectId &&
      projectGenRef.current === gen &&
      committedRef.current.ownerProjectId === targetProjectId,
    [committedRef]
  );

  const setShowUnmappedDmos = useCallback((next: boolean) => updateData({ showUnmappedDmos: next }), [updateData]);
  const setSchemaSearch = useCallback((next: string) => updateData({ schemaSearch: next }), [updateData]);
  const setSchemaKindFilter = useCallback(
    (next: 'all' | D360ObjectKind) => updateData({ schemaKindFilter: next }),
    [updateData]
  );
  const setExpandedSchemaObj = useCallback(
    (next: string | null) => updateData({ expandedSchemaObj: next }),
    [updateData]
  );

  const loadWorkbench = useCallback(
    async (expectedGen?: number): Promise<ProjectWorkbenchState | null> => {
      const targetProjectId = projectId;
      const gen = expectedGen ?? projectGenRef.current;
      if (!targetProjectId || !isProjectOpCurrent(targetProjectId, gen)) return null;
      const seq = ++wbSeqRef.current;
      const writeSeqBefore = getProjectSqlResultWriteSeq(targetProjectId);
      const hadPendingSync = hasPendingProjectSqlSessionSync(targetProjectId);
      try {
        const wb = await rpcCall<ProjectWorkbenchState>('workbench.load', { projectId: targetProjectId });
        if (!isProjectOpCurrent(targetProjectId, gen) || seq !== wbSeqRef.current) return null;
        if (
          wb.sqlSessionResults !== undefined &&
          !hadPendingSync &&
          !hasPendingProjectSqlSessionSync(targetProjectId) &&
          getProjectSqlResultWriteSeq(targetProjectId) === writeSeqBefore
        ) {
          hydrateProjectSqlResultsFromServer(targetProjectId, wb.sqlSessionResults);
        }
        updateDataForProject(targetProjectId, { workbench: wb });
        return wb;
      } catch (err) {
        if (isProjectOpCurrent(targetProjectId, gen) && seq === wbSeqRef.current) {
          setError(toErrorMessage(err));
        }
        return null;
      }
    },
    [projectId, rpcCall, isProjectOpCurrent, updateDataForProject]
  );

  const loadOrgs = useCallback(
    async (expectedGen?: number, options: { background?: boolean } = {}) => {
      const targetProjectId = projectId;
      const gen = expectedGen ?? projectGenRef.current;
      if (!targetProjectId || !isProjectOpCurrent(targetProjectId, gen)) return;
      const seq = ++orgsSeqRef.current;
      if (!options.background) setOrgsLoading(true);
      try {
        const list = await rpcCall<SfOrgSummary[]>('orgs.list', { projectId: targetProjectId });
        if (isProjectOpCurrent(targetProjectId, gen) && seq === orgsSeqRef.current) {
          updateDataForProject(targetProjectId, { orgs: list, orgsLoaded: true });
        }
      } catch (err) {
        if (!options.background && isProjectOpCurrent(targetProjectId, gen) && seq === orgsSeqRef.current) {
          setError(toErrorMessage(err));
        }
      } finally {
        if (!options.background && isProjectOpCurrent(targetProjectId, gen) && seq === orgsSeqRef.current) {
          setOrgsLoading(false);
        }
      }
    },
    [projectId, rpcCall, isProjectOpCurrent, updateDataForProject]
  );

  const rescanOrgs = useCallback(async () => {
    const targetProjectId = projectId;
    const gen = projectGenRef.current;
    if (!targetProjectId || !isProjectOpCurrent(targetProjectId, gen)) return;
    setError(null);
    const wb = await loadWorkbench(gen);
    if (!isProjectOpCurrent(targetProjectId, gen)) return;
    if (wb?.cliStatus?.available === false) {
      orgsSeqRef.current++;
      updateDataForProject(targetProjectId, { orgs: [], orgsLoaded: false });
      setOrgsLoading(false);
      return;
    }
    await loadOrgs(gen);
  }, [projectId, isProjectOpCurrent, loadWorkbench, loadOrgs, updateDataForProject]);

  // Reset transient UI indicators and align scope trackers once a project switch commits.
  useEffect(() => {
    if (!isSynced) return;
    if (lastOwnerProjectRef.current !== projectId) {
      lastOwnerProjectRef.current = projectId;
      lastOrgRef.current = committedRef.current.data.workbench?.binding.orgKey ?? null;
      lastReadyScopeRef.current = deriveScopeKey(committedRef.current.data);
      setOrgsLoading(false);
      setCatalogLoading(false);
      setCatalogProgress(IDLE_CATALOG_PROGRESS);
      setGraphsLoading(false);
      setError(null);
      setContextNotice(null);
    }
  }, [isSynced, projectId, committedRef]);

  useEffect(() => {
    if (!projectId || !isSynced) return;
    const targetProjectId = projectId;
    const gen = projectGenRef.current;
    const hasCachedOrgs = Boolean(
      loadProjectSession(targetProjectId)?.orgsLoaded || committedRef.current.data.orgsLoaded
    );
    let cancelled = false;
    void loadWorkbench(gen).then((wb) => {
      if (cancelled || !isProjectOpCurrent(targetProjectId, gen)) return;
      if (wb?.cliStatus?.available === false) {
        orgsSeqRef.current++;
        updateDataForProject(targetProjectId, { orgs: [], orgsLoaded: false });
        setOrgsLoading(false);
        return;
      }
      void loadOrgs(gen, { background: hasCachedOrgs });
    });
    return () => {
      cancelled = true;
      wbSeqRef.current++;
      orgsSeqRef.current++;
    };
  }, [projectId, isSynced, isProjectOpCurrent, loadWorkbench, loadOrgs, updateDataForProject, committedRef]);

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
    if (!isSynced) return;
    if (lastOrgRef.current && activeOrgKey !== lastOrgRef.current) {
      updateData({ schemaSearch: '', schemaKindFilter: 'all', expandedSchemaObj: null });
      lastReadyScopeRef.current = '';
    }
    lastOrgRef.current = activeOrgKey;
  }, [isSynced, activeOrgKey, updateData]);

  useEffect(() => {
    if (!isSynced || !activeScopeKey) return;
    if (lastReadyScopeRef.current && lastReadyScopeRef.current !== activeScopeKey) {
      updateData({ schemaSearch: '', schemaKindFilter: 'all', expandedSchemaObj: null });
    }
    lastReadyScopeRef.current = activeScopeKey;
  }, [isSynced, activeScopeKey, updateData]);

  const bindProject = useCallback(
    async (nextOrg: string | null, nextDs?: string | null, notice?: string): Promise<boolean> => {
      const targetProjectId = projectId;
      const gen = projectGenRef.current;
      if (!targetProjectId || !isProjectOpCurrent(targetProjectId, gen)) return false;
      setError(null);
      if (nextOrg !== activeOrgKey || nextDs) {
        updateDataForProject(targetProjectId, (prev) => ({
          ...prev,
          unverifiedOverride:
            prev.unverifiedOverride &&
            prev.unverifiedOverride.orgKey === nextOrg &&
            nextDs === prev.unverifiedOverride.dataspace
              ? prev.unverifiedOverride
              : null
        }));
      }
      try {
        const args: Record<string, unknown> = { projectId: targetProjectId, orgKey: nextOrg };
        if (nextDs !== undefined) {
          args.dataspace = nextDs;
        }
        await rpcCall('orgs.bindProject', args);
        if (!isProjectOpCurrent(targetProjectId, gen)) return false;
        await loadWorkbench(gen);
        if (!isProjectOpCurrent(targetProjectId, gen)) return false;
        if (notice) setContextNotice(notice);
        return true;
      } catch (err) {
        if (isProjectOpCurrent(targetProjectId, gen)) {
          setError(toErrorMessage(err));
        }
        return false;
      }
    },
    [projectId, activeOrgKey, rpcCall, isProjectOpCurrent, loadWorkbench, updateDataForProject]
  );

  const continueWithUnverifiedDataspace = useCallback(
    async (rawName: string) => {
      const targetProjectId = projectId;
      const gen = projectGenRef.current;
      if (!targetProjectId || !activeOrgKey || !isProjectOpCurrent(targetProjectId, gen)) return;
      const clean = rawName.trim();
      if (!clean) {
        setError('Enter a Data Space API name to continue.');
        return;
      }
      setError(null);
      updateDataForProject(targetProjectId, { unverifiedOverride: { orgKey: activeOrgKey, dataspace: clean } });
      try {
        await rpcCall('orgs.bindProject', { projectId: targetProjectId, orgKey: activeOrgKey, dataspace: clean });
        if (!isProjectOpCurrent(targetProjectId, gen)) return;
        await loadWorkbench(gen);
        if (!isProjectOpCurrent(targetProjectId, gen)) return;
        setContextNotice(`Continuing with unverified Data Space "${clean}".`);
      } catch (err) {
        if (isProjectOpCurrent(targetProjectId, gen)) {
          setError(toErrorMessage(err));
        }
      }
    },
    [projectId, activeOrgKey, rpcCall, isProjectOpCurrent, loadWorkbench, updateDataForProject]
  );

  const activeOrgInfoRef = useRef(activeOrgInfo);
  activeOrgInfoRef.current = activeOrgInfo;
  const activeDataspaceInfoRef = useRef(resolvedVerifiedSpace);
  activeDataspaceInfoRef.current = resolvedVerifiedSpace;
  const bindProjectRef = useRef(bindProject);
  bindProjectRef.current = bindProject;

  const loadDataspaces = useCallback(
    async (orgKey: string, refresh: boolean, options: { background?: boolean } = {}) => {
      const targetProjectId = projectId;
      const gen = projectGenRef.current;
      if (!targetProjectId || !isProjectOpCurrent(targetProjectId, gen)) return;
      const seq = ++dsSeqRef.current;
      if (!options.background) {
        updateDataForProject(targetProjectId, (prev) => ({
          ...prev,
          unverifiedOverride: prev.unverifiedOverride?.orgKey === orgKey ? null : prev.unverifiedOverride,
          dataspacesState: { orgKey, status: 'loading', items: [], error: null }
        }));
      }
      try {
        const list = await rpcCall<DataSpaceInfo[]>('dataspaces.list', { orgKey, refresh });
        if (!isProjectOpCurrent(targetProjectId, gen) || seq !== dsSeqRef.current) return;
        updateDataForProject(targetProjectId, { dataspacesState: { orgKey, status: 'loaded', items: list, error: null } });

        const currentBinding = committedRef.current.data.workbench?.binding;
        // The project may have switched orgs while this (possibly slow) load was in flight.
        if (currentBinding?.orgKey !== orgKey) return;
        if (findMatchingSpace(list, currentBinding.dataspace)) {
          return;
        }

        const rememberedDs = currentBinding?.dataspaceByOrg?.[orgKey] ?? null;
        const orgInfo = activeOrgInfoRef.current;
        const explicitOrgDefault = orgInfo?.hasExplicitDefaultDataspace ? orgInfo.defaultDataspace : null;

        const autoPick =
          findMatchingSpace(list, rememberedDs) ??
          findMatchingSpace(list, explicitOrgDefault) ??
          (list.length === 1 ? list[0] : null);

        if (autoPick && isProjectOpCurrent(targetProjectId, gen)) {
          void bindProjectRef.current(orgKey, autoPick.name);
        }
      } catch (err) {
        if (!isProjectOpCurrent(targetProjectId, gen) || seq !== dsSeqRef.current) return;
        if (options.background) return;
        const msg = toErrorMessage(err);
        updateDataForProject(targetProjectId, { dataspacesState: { orgKey, status: 'error', items: [], error: msg } });
        setError(msg);
      }
    },
    [projectId, rpcCall, isProjectOpCurrent, updateDataForProject, committedRef]
  );

  // Step 1: Discover org-level Data Spaces (rendering cached spaces immediately and revalidating in background).
  useEffect(() => {
    if (!isSynced) return;
    if (!activeOrgKey || cliUnavailable) {
      dsSeqRef.current++;
      updateData({
        unverifiedOverride: null,
        dataspacesState: { orgKey: null, status: 'idle', items: [], error: null }
      });
      return () => {
        dsSeqRef.current++;
      };
    }
    const cachedDs = committedRef.current.data.dataspacesState;
    const hasCached = cachedDs.orgKey === activeOrgKey && cachedDs.status === 'loaded';
    void loadDataspaces(activeOrgKey, false, { background: hasCached });
    return () => {
      dsSeqRef.current++;
    };
  }, [isSynced, activeOrgKey, cliUnavailable, loadDataspaces, updateData, committedRef]);

  const loadCatalog = useCallback(
    async (orgKey: string, ds: string, refresh: boolean, includeUnmapped: boolean) => {
      const targetProjectId = projectId;
      const gen = projectGenRef.current;
      if (!targetProjectId || !isProjectOpCurrent(targetProjectId, gen)) return;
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
          isCurrent: () => isProjectOpCurrent(targetProjectId, gen) && seq === catalogSeqRef.current,
          onUpdate: (nextCatalog, progress) => {
            if (!isProjectOpCurrent(targetProjectId, gen) || seq !== catalogSeqRef.current) return;
            updateDataForProject(targetProjectId, {
              catalogState: {
                scopeKey,
                data: nextCatalog,
                includesUnmappedDmos: Boolean(nextCatalog.includesUnmappedDmos),
                complete: !progress.loading && !progress.partial
              }
            });
            setCatalogProgress(progress);
          }
        });
      } catch (err) {
        if (isProjectOpCurrent(targetProjectId, gen) && seq === catalogSeqRef.current) {
          setError(toErrorMessage(err));
        }
      } finally {
        if (isProjectOpCurrent(targetProjectId, gen) && seq === catalogSeqRef.current) {
          setCatalogLoading(false);
          setCatalogProgress((prev) => ({ ...prev, loading: false, pendingLabels: [] }));
        }
      }
    },
    [projectId, rpcCall, isProjectOpCurrent, updateDataForProject]
  );

  const describeCatalogObject = useCallback(
    async (objectName: string): Promise<D360ObjectSummary | null> => {
      const targetProjectId = projectId;
      const gen = projectGenRef.current;
      if (!activeOrgKey || !activeDataspace || dataspacePhase !== 'ready') return null;
      const scopeKey = `${activeOrgKey}::${activeDataspace}`;
      try {
        const described = await rpcCall<D360ObjectSummary>('catalog.describe', {
          orgKey: activeOrgKey,
          dataspace: activeDataspace,
          objectName
        });
        if (!described || !described.name || !isProjectOpCurrent(targetProjectId, gen)) return null;
        updateDataForProject(targetProjectId, (prev) => {
          if (prev.catalogState.scopeKey !== scopeKey || !prev.catalogState.data) return prev;
          return {
            ...prev,
            catalogState: {
              ...prev.catalogState,
              data: {
                ...prev.catalogState.data,
                objects: mergeCatalogObjects(prev.catalogState.data.objects, [described])
              }
            }
          };
        });
        return described;
      } catch {
        return null;
      }
    },
    [projectId, activeOrgKey, activeDataspace, dataspacePhase, rpcCall, isProjectOpCurrent, updateDataForProject]
  );

  const mergeCatalogRelationships = useCallback(
    (objectName: string, relationships: readonly D360RelationshipInfo[]) => {
      if (!activeOrgKey || !activeDataspace) return;
      const scopeKey = `${activeOrgKey}::${activeDataspace}`;
      const targetLower = objectName.toLowerCase();
      updateDataForProject(projectId, (prev) => {
        if (prev.catalogState.scopeKey !== scopeKey || !prev.catalogState.data) return prev;
        let changed = false;
        const nextObjects = prev.catalogState.data.objects.map((obj) => {
          if (obj.name.toLowerCase() !== targetLower) return obj;
          const reconciled = dedupeRelationships(relationships);
          const hadPrev = Boolean(obj.relationships?.length);
          if (!reconciled && !hadPrev) return obj;
          changed = true;
          if (!reconciled) {
            const { relationships: _removed, ...rest } = obj;
            return rest;
          }
          return { ...obj, relationships: reconciled };
        });
        if (!changed) return prev;
        return {
          ...prev,
          catalogState: {
            ...prev.catalogState,
            data: { ...prev.catalogState.data, objects: nextObjects }
          }
        };
      });
    },
    [projectId, activeOrgKey, activeDataspace, updateDataForProject]
  );

  const replaceCatalogObjects = useCallback(
    (objects: readonly D360ObjectSummary[]) => {
      if (!activeOrgKey || !activeDataspace || objects.length === 0) return;
      const scopeKey = `${activeOrgKey}::${activeDataspace}`;
      updateDataForProject(projectId, (prev) => {
        if (prev.catalogState.scopeKey !== scopeKey || !prev.catalogState.data) return prev;
        return {
          ...prev,
          catalogState: {
            ...prev.catalogState,
            data: {
              ...prev.catalogState.data,
              objects: [...objects]
            }
          }
        };
      });
    },
    [projectId, activeOrgKey, activeDataspace, updateDataForProject]
  );

  const loadGraphs = useCallback(
    async (orgKey: string, ds: string) => {
      const targetProjectId = projectId;
      const gen = projectGenRef.current;
      if (!targetProjectId || !isProjectOpCurrent(targetProjectId, gen)) return;
      const seq = ++graphsSeqRef.current;
      const scopeKey = `${orgKey}::${ds}`;
      setGraphsLoading(true);
      try {
        const res = await rpcCall<DataGraphSummary[]>('graphs.list', { orgKey, dataspace: ds });
        if (isProjectOpCurrent(targetProjectId, gen) && seq === graphsSeqRef.current) {
          updateDataForProject(targetProjectId, { graphsState: { scopeKey, items: res, loaded: true } });
        }
      } catch (err) {
        if (isProjectOpCurrent(targetProjectId, gen) && seq === graphsSeqRef.current) {
          setError(toErrorMessage(err));
        }
      } finally {
        if (isProjectOpCurrent(targetProjectId, gen) && seq === graphsSeqRef.current) {
          setGraphsLoading(false);
        }
      }
    },
    [projectId, rpcCall, isProjectOpCurrent, updateDataForProject]
  );

  // Step 2: Load Data Graphs AFTER Data Space context is ready (reusing cached graphs on revisit).
  useEffect(() => {
    if (!isSynced) return;
    if (!activeOrgKey || cliUnavailable || dataspacePhase !== 'ready' || !activeDataspace) {
      graphsSeqRef.current++;
      updateData({ graphsState: { scopeKey: '', items: [], loaded: false } });
      setGraphsLoading(false);
      return;
    }
    const scopeKey = `${activeOrgKey}::${activeDataspace}`;
    const cachedGraphs = committedRef.current.data.graphsState;
    if (cachedGraphs.scopeKey === scopeKey && cachedGraphs.loaded) {
      return;
    }
    void loadGraphs(activeOrgKey, activeDataspace);
    return () => {
      graphsSeqRef.current++;
    };
  }, [isSynced, activeOrgKey, activeDataspace, dataspacePhase, cliUnavailable, loadGraphs, updateData, committedRef]);

  // Step 2: Load Schema Catalog AFTER Data Space context is ready (reusing cached catalog on revisit).
  useEffect(() => {
    if (!isSynced) return;
    if (!activeOrgKey || cliUnavailable || dataspacePhase !== 'ready' || !activeDataspace) {
      catalogSeqRef.current++;
      updateData({ catalogState: { scopeKey: '', data: null, includesUnmappedDmos: false, complete: false } });
      setCatalogLoading(false);
      setCatalogProgress(IDLE_CATALOG_PROGRESS);
      return;
    }
    const scopeKey = `${activeOrgKey}::${activeDataspace}`;
    const cachedCatalog = committedRef.current.data.catalogState;
    if (
      cachedCatalog.scopeKey === scopeKey &&
      cachedCatalog.data &&
      cachedCatalog.complete &&
      (!showUnmappedDmos || cachedCatalog.includesUnmappedDmos)
    ) {
      return;
    }
    void loadCatalog(activeOrgKey, activeDataspace, false, showUnmappedDmos);
    return () => {
      catalogSeqRef.current++;
    };
  }, [
    isSynced,
    activeOrgKey,
    activeDataspace,
    dataspacePhase,
    showUnmappedDmos,
    cliUnavailable,
    loadCatalog,
    updateData,
    committedRef
  ]);

  const unbindProject = useCallback(
    (notice?: string): Promise<boolean> => bindProject(null, undefined, notice),
    [bindProject]
  );

  const showUnmappedDmosRef = useRef(showUnmappedDmos);
  showUnmappedDmosRef.current = showUnmappedDmos;

  /**
   * True while `orgKey` / `ds` is still the project's committed read scope and (unless the space was
   * chosen manually after discovery failed) still among the org's discovered Data Spaces. Reads the
   * synchronously-updated session snapshot, so it is safe right after an await.
   */
  const isReadScopeCurrent = useCallback(
    (orgKey: string, ds: string): boolean => {
      const data = committedRef.current.data;
      if (data.workbench?.binding.orgKey !== orgKey || data.workbench?.cliStatus?.available === false) return false;
      if (data.unverifiedOverride?.orgKey === orgKey) return sameSpace(data.unverifiedOverride.dataspace, ds);
      if (!sameSpace(data.workbench.binding.dataspace, ds)) return false;
      return data.dataspacesState.orgKey === orgKey && Boolean(findMatchingSpace(data.dataspacesState.items, ds));
    },
    [committedRef]
  );

  /**
   * Data Space that is ready for reads on `orgKey` right now, from the committed snapshot rather than
   * this render's values — a browser login can take minutes, during which the user may switch spaces.
   */
  const currentReadySpace = useCallback(
    (orgKey: string): string | null => {
      const data = committedRef.current.data;
      const ds =
        data.unverifiedOverride?.orgKey === orgKey ? data.unverifiedOverride.dataspace : data.workbench?.binding.dataspace;
      return ds && isReadScopeCurrent(orgKey, ds) ? ds : null;
    },
    [committedRef, isReadScopeCurrent]
  );

  /** Re-run org-scoped reads after a session was restored. SQL / Data Graph calls are never replayed. */
  const reloadReadsAfterRefresh = useCallback(
    async (orgKey: string) => {
      const gen = projectGenRef.current;
      void loadOrgs(gen, { background: true });
      const workbenchNow = committedRef.current.data.workbench;
      if (workbenchNow?.cliStatus?.available === false || workbenchNow?.binding.orgKey !== orgKey) return;
      const ds = currentReadySpace(orgKey);
      if (!ds) {
        await loadDataspaces(orgKey, true);
        return;
      }
      // Revalidate in the background so the ready phase (and in-flight reads) aren't torn down.
      await loadDataspaces(orgKey, true, { background: true });
      // The user may have switched org or Data Space while discovery was in flight.
      if (projectGenRef.current !== gen || !isReadScopeCurrent(orgKey, ds)) return;
      void loadCatalog(orgKey, ds, true, showUnmappedDmosRef.current);
      void loadGraphs(orgKey, ds);
    },
    [loadOrgs, loadDataspaces, loadCatalog, loadGraphs, isReadScopeCurrent, currentReadySpace, committedRef]
  );

  /**
   * After "Keep new login" the org key may resolve to a different user/org: drop every cached scope
   * (Data Spaces, manual override, catalog, graphs), reload the workbench (a username-bound project
   * may have been rebound), then rediscover Data Spaces for whatever org is bound now.
   */
  const reloadAfterIdentityChange = useCallback(
    async (result: ConfirmCredentialIdentityResult): Promise<boolean> => {
      const targetProjectId = projectId;
      const gen = projectGenRef.current;
      updateDataForProject(targetProjectId, (prev) => ({
        ...prev,
        unverifiedOverride: null,
        dataspacesState: { orgKey: null, status: 'idle', items: [], error: null },
        catalogState: { scopeKey: '', data: null, includesUnmappedDmos: false, complete: false },
        graphsState: { scopeKey: '', items: [], loaded: false }
      }));
      const wb = await loadWorkbench(gen);
      if (!wb || !isProjectOpCurrent(targetProjectId, gen)) return false;
      setError(null);
      setContextNotice(`Using the new login for "${result.orgKey}".`);
      void loadOrgs(gen, { background: true });
      const boundOrgKey = wb.binding.orgKey;
      if (boundOrgKey && wb.cliStatus?.available !== false) await loadDataspaces(boundOrgKey, true);
      return isProjectOpCurrent(targetProjectId, gen);
    },
    [projectId, updateDataForProject, loadWorkbench, loadOrgs, loadDataspaces, isProjectOpCurrent]
  );

  const getProjectGeneration = useCallback(() => projectGenRef.current, []);
  const credentials = useCredentialRefresh({
    projectId,
    rpcCall,
    isOpCurrent: isProjectOpCurrent,
    getGeneration: getProjectGeneration,
    onRestored: (orgKey, notice) => {
      setError(null);
      setContextNotice(notice);
      void reloadReadsAfterRefresh(orgKey);
    },
    onIdentityChanged: reloadAfterIdentityChange,
    onError: setError
  });

  /** Org whose session the current error says has expired (null when the error is unrelated). */
  const authErrorOrgKey = extractAuthExpiredOrgKey(error, activeOrgKey);
  const needsOrg = Boolean(workbench && !workbench.binding.orgKey && !cliUnavailable);

  const switchDataspace = useCallback(
    async (nextDs: string, notice?: string): Promise<boolean> => {
      if (!activeOrgKey) return false;
      return bindProject(activeOrgKey, nextDs, notice);
    },
    [activeOrgKey, bindProject]
  );

  return {
    workbench,
    cliStatus,
    orgs,
    orgsLoading,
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
    mergeCatalogRelationships,
    replaceCatalogObjects,
    graphs: graphsState.scopeKey === activeScopeKey ? graphsState.items : [],
    graphsLoading,
    graphsLoaded: graphsState.loaded,
    error,
    setError,
    contextNotice,
    setContextNotice,
    loadWorkbench,
    loadOrgs,
    rescanOrgs,
    bindProject,
    unbindProject,
    needsOrg,
    authErrorOrgKey,
    ...credentials,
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
