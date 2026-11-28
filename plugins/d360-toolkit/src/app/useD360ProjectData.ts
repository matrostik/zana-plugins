import { useCallback, useEffect, useRef, useState } from 'react';
import {
  DEFAULT_API_VERSION,
  DEFAULT_DATASPACE,
  type DataGraphSummary,
  type DataSpaceInfo,
  type ProjectWorkbenchState,
  type SchemaCatalog,
  type SfOrgSummary
} from '../shared/types.ts';

const DEFAULT_DATASPACES: DataSpaceInfo[] = [{ name: DEFAULT_DATASPACE, label: 'Default' }];

function toErrorMessage(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

function pickValidDataspace(spaces: readonly DataSpaceInfo[], preferred?: string): string {
  if (preferred && spaces.some((s) => s.name === preferred)) return preferred;
  if (spaces.some((s) => s.name === DEFAULT_DATASPACE)) return DEFAULT_DATASPACE;
  return spaces[0]?.name ?? DEFAULT_DATASPACE;
}

export function useD360ProjectData(
  projectId: string,
  rpcCall: <T = unknown>(method: string, args?: Record<string, unknown>) => Promise<T>
) {
  const [workbench, setWorkbench] = useState<ProjectWorkbenchState | null>(null);
  const [orgs, setOrgs] = useState<SfOrgSummary[]>([]);
  const [orgsLoading, setOrgsLoading] = useState(false);
  const [dataspacesState, setDataspacesState] = useState<{ orgKey: string | null; items: DataSpaceInfo[] }>({
    orgKey: null,
    items: DEFAULT_DATASPACES
  });
  const [catalogState, setCatalogState] = useState<{ scopeKey: string; data: SchemaCatalog | null }>({
    scopeKey: '',
    data: null
  });
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [showUnmappedDmos, setShowUnmappedDmos] = useState(false);
  const [graphsState, setGraphsState] = useState<{ scopeKey: string; items: DataGraphSummary[] }>({
    scopeKey: '',
    items: []
  });
  const [graphsLoading, setGraphsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const wbSeqRef = useRef(0);
  const orgsSeqRef = useRef(0);
  const dsSeqRef = useRef(0);
  const catalogSeqRef = useRef(0);
  const graphsSeqRef = useRef(0);

  const loadWorkbench = useCallback(async () => {
    if (!projectId) return;
    const seq = ++wbSeqRef.current;
    try {
      const wb = await rpcCall<ProjectWorkbenchState>('workbench.load', { projectId });
      if (seq === wbSeqRef.current) setWorkbench(wb);
    } catch (err) {
      if (seq === wbSeqRef.current) setError(toErrorMessage(err));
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

  useEffect(() => {
    void loadWorkbench();
    void loadOrgs();
    return () => {
      wbSeqRef.current++;
      orgsSeqRef.current++;
    };
  }, [loadWorkbench, loadOrgs]);

  const activeOrgKey = workbench?.binding.orgKey ?? null;
  const activeDataspace = workbench?.binding.dataspace || DEFAULT_DATASPACE;
  const activeOrgInfo = orgs.find((o) => o.alias === activeOrgKey || o.username === activeOrgKey) ?? null;
  const apiVersion = activeOrgInfo?.apiVersion ?? DEFAULT_API_VERSION;
  const activeScopeKey = activeOrgKey ? `${activeOrgKey}::${activeDataspace}` : '';

  const bindProject = useCallback(
    async (nextOrg: string | null, nextDs?: string) => {
      if (!projectId) return;
      setError(null);
      const targetOrg = nextOrg
        ? orgs.find((o) => o.alias === nextOrg || o.username === nextOrg) ?? null
        : null;
      const orgChanged = nextOrg !== activeOrgKey;
      const resolvedDs =
        nextDs ?? (orgChanged ? (targetOrg?.defaultDataspace || DEFAULT_DATASPACE) : activeDataspace);
      try {
        await rpcCall('orgs.bindProject', { projectId, orgKey: nextOrg, dataspace: resolvedDs });
        await loadWorkbench();
      } catch (err) {
        setError(toErrorMessage(err));
      }
    },
    [projectId, orgs, activeOrgKey, activeDataspace, rpcCall, loadWorkbench]
  );

  const loadCatalog = useCallback(
    async (orgKey: string, ds: string, refresh: boolean, includeUnmapped: boolean) => {
      const seq = ++catalogSeqRef.current;
      const scopeKey = `${orgKey}::${ds}`;
      setCatalogLoading(true);
      try {
        const res = await rpcCall<SchemaCatalog>('catalog.get', {
          orgKey,
          dataspace: ds,
          refresh,
          includeUnmappedDmos: includeUnmapped
        });
        if (seq === catalogSeqRef.current) {
          setCatalogState({ scopeKey, data: res });
        }
      } catch (err) {
        if (seq === catalogSeqRef.current) setError(toErrorMessage(err));
      } finally {
        if (seq === catalogSeqRef.current) setCatalogLoading(false);
      }
    },
    [rpcCall]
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

  // Load org-level Data Spaces only when the active org changes.
  useEffect(() => {
    const seq = ++dsSeqRef.current;
    if (!activeOrgKey) {
      setDataspacesState({ orgKey: null, items: DEFAULT_DATASPACES });
      return () => {
        dsSeqRef.current++;
      };
    }
    void rpcCall<DataSpaceInfo[]>('dataspaces.list', { orgKey: activeOrgKey })
      .then((list) => {
        if (seq !== dsSeqRef.current) return;
        const validList = list.length > 0 ? list : DEFAULT_DATASPACES;
        setDataspacesState({ orgKey: activeOrgKey, items: validList });
        if (!validList.some((s) => s.name === activeDataspace)) {
          const fallbackDs = pickValidDataspace(validList, activeOrgInfo?.defaultDataspace);
          if (fallbackDs !== activeDataspace) {
            void bindProject(activeOrgKey, fallbackDs);
          }
        }
      })
      .catch((err) => {
        if (seq !== dsSeqRef.current) return;
        setDataspacesState({ orgKey: activeOrgKey, items: DEFAULT_DATASPACES });
        setError(toErrorMessage(err));
      });
    return () => {
      dsSeqRef.current++;
    };
  }, [activeOrgKey, rpcCall]);

  // Load Data Graphs when org or dataspace changes.
  useEffect(() => {
    if (!activeOrgKey) {
      graphsSeqRef.current++;
      setGraphsState({ scopeKey: '', items: [] });
      setGraphsLoading(false);
      return;
    }
    void loadGraphs(activeOrgKey, activeDataspace);
    return () => {
      graphsSeqRef.current++;
    };
  }, [activeOrgKey, activeDataspace, loadGraphs]);

  // Load schema catalog when org, dataspace, or unmapped-DMO visibility changes.
  useEffect(() => {
    if (!activeOrgKey) {
      catalogSeqRef.current++;
      setCatalogState({ scopeKey: '', data: null });
      setCatalogLoading(false);
      return;
    }
    void loadCatalog(activeOrgKey, activeDataspace, false, showUnmappedDmos);
    return () => {
      catalogSeqRef.current++;
    };
  }, [activeOrgKey, activeDataspace, showUnmappedDmos, loadCatalog]);

  return {
    workbench,
    orgs,
    orgsLoading,
    activeOrgKey,
    activeOrgInfo,
    activeDataspace,
    apiVersion,
    dataspaces: dataspacesState.orgKey === activeOrgKey ? dataspacesState.items : DEFAULT_DATASPACES,
    catalog: catalogState.scopeKey === activeScopeKey ? catalogState.data : null,
    catalogLoading,
    showUnmappedDmos,
    setShowUnmappedDmos,
    graphs: graphsState.scopeKey === activeScopeKey ? graphsState.items : [],
    graphsLoading,
    error,
    setError,
    loadWorkbench,
    loadOrgs,
    bindProject,
    refreshCatalog: () => activeOrgKey && void loadCatalog(activeOrgKey, activeDataspace, true, showUnmappedDmos),
    refreshGraphs: () => activeOrgKey && void loadGraphs(activeOrgKey, activeDataspace)
  };
}
