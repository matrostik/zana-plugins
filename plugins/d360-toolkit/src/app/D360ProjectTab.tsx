import { useCallback, useEffect, useRef, useState } from 'react';
import { useRpc, useZccContext, type PluginDetachedTabProps } from '@zana-ai/zcc-plugin-sdk/app';
import {
  DEFAULT_API_VERSION,
  DEFAULT_DATASPACE,
  type DataGraphSummary,
  type DataSpaceInfo,
  type ProjectWorkbenchState,
  type SchemaCatalog,
  type SfOrgSummary
} from '../shared/types.ts';
import { DataGraphView } from './DataGraphView.tsx';
import { ensureStylesInjected } from './injectStyles.ts';
import { ProjectOrgView } from './ProjectOrgView.tsx';
import { SqlWorkbenchView } from './SqlWorkbenchView.tsx';

type ActiveView = 'sql' | 'graphs' | 'orgs';

export function D360ProjectTab() {
  ensureStylesInjected();

  const ctx = useZccContext();
  const rpc = useRpc();
  const rpcRef = useRef(rpc);
  rpcRef.current = rpc;
  const projectId = ctx.projectId ?? '';

  const [activeView, setActiveView] = useState<ActiveView>('sql');
  const [workbench, setWorkbench] = useState<ProjectWorkbenchState | null>(null);
  const [orgs, setOrgs] = useState<SfOrgSummary[]>([]);
  const [orgsLoading, setOrgsLoading] = useState(false);
  const [dataspaces, setDataspaces] = useState<DataSpaceInfo[]>([
    { name: DEFAULT_DATASPACE, label: 'Default' }
  ]);
  const [catalog, setCatalog] = useState<SchemaCatalog | null>(null);
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [showUnmappedDmos, setShowUnmappedDmos] = useState(false);
  const [graphs, setGraphs] = useState<DataGraphSummary[]>([]);
  const [graphsLoading, setGraphsLoading] = useState(false);
  const [inspectGraphId, setInspectGraphId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const rpcCall = useCallback(
    async <T = unknown,>(method: string, args?: Record<string, unknown>): Promise<T> => {
      return (await rpcRef.current.call(method, args)) as T;
    },
    []
  );

  const loadWorkbench = useCallback(async () => {
    if (!projectId) return;
    try {
      const wb = await rpcCall<ProjectWorkbenchState>('workbench.load', { projectId });
      setWorkbench(wb);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }, [projectId, rpcCall]);

  const loadOrgs = useCallback(async () => {
    if (!projectId) return;
    setOrgsLoading(true);
    try {
      const list = await rpcCall<SfOrgSummary[]>('orgs.list', { projectId });
      setOrgs(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setOrgsLoading(false);
    }
  }, [projectId, rpcCall]);

  useEffect(() => {
    void loadWorkbench();
    void loadOrgs();
  }, [loadWorkbench, loadOrgs]);

  const activeOrgKey = workbench?.binding.orgKey ?? null;
  const activeDataspace = workbench?.binding.dataspace || DEFAULT_DATASPACE;
  const activeOrgInfo = orgs.find((o) => o.alias === activeOrgKey || o.username === activeOrgKey) ?? null;
  const apiVersion = activeOrgInfo?.apiVersion ?? DEFAULT_API_VERSION;

  const loadCatalog = useCallback(
    async (orgKey: string, ds: string, refresh: boolean, includeUnmapped: boolean) => {
      setCatalogLoading(true);
      try {
        const res = await rpcCall<SchemaCatalog>('catalog.get', {
          orgKey,
          dataspace: ds,
          refresh,
          includeUnmappedDmos: includeUnmapped
        });
        setCatalog(res);
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
      } finally {
        setCatalogLoading(false);
      }
    },
    [rpcCall]
  );

  const loadGraphs = useCallback(
    async (orgKey: string, ds: string) => {
      setGraphsLoading(true);
      try {
        const res = await rpcCall<DataGraphSummary[]>('graphs.list', { orgKey, dataspace: ds });
        setGraphs(res);
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
      } finally {
        setGraphsLoading(false);
      }
    },
    [rpcCall]
  );

  useEffect(() => {
    if (!activeOrgKey) {
      setCatalog(null);
      setGraphs([]);
      return;
    }
    void rpcCall<DataSpaceInfo[]>('dataspaces.list', { orgKey: activeOrgKey })
      .then((list) => setDataspaces(list))
      .catch(() => setDataspaces([{ name: DEFAULT_DATASPACE, label: 'Default' }]));
    void loadCatalog(activeOrgKey, activeDataspace, false, showUnmappedDmos);
    void loadGraphs(activeOrgKey, activeDataspace);
  }, [activeOrgKey, activeDataspace, showUnmappedDmos, rpcCall, loadCatalog, loadGraphs]);

  const handleBindProject = async (nextOrg: string | null, nextDs: string) => {
    if (!projectId) return;
    setError(null);
    try {
      await rpcCall('orgs.bindProject', { projectId, orgKey: nextOrg, dataspace: nextDs });
      await loadWorkbench();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  if (!projectId) {
    return (
      <div className="d360-root">
        <div className="d360-empty">D360 Toolkit operates at the project level. Open a project to continue.</div>
      </div>
    );
  }

  return (
    <div className="d360-root">
      <ProjectToolbar
        activeView={activeView}
        setActiveView={setActiveView}
        activeOrgKey={activeOrgKey}
        activeOrgInfo={activeOrgInfo}
        activeDataspace={activeDataspace}
        orgs={orgs}
        dataspaces={dataspaces}
        apiVersion={apiVersion}
        handleBindProject={handleBindProject}
      />

      {activeOrgInfo?.isProd && (
        <div className="d360-prod-strip">
          <span>
            <strong>Production Org Active:</strong> <code>{activeOrgKey}</code> — SQL is read-only; Data Graph
            Refresh &amp; <code>live=true</code> prompt for confirmation.
          </span>
          <span>Project: {workbench?.projectName ?? projectId}</span>
        </div>
      )}

      {error && (
        <div className="d360-error-banner" role="alert">
          <span>{error}</span>
          <button className="d360-btn d360-btn-sm" onClick={() => setError(null)}>
            Dismiss
          </button>
        </div>
      )}

      {activeView === 'sql' && (
        <SqlWorkbenchView
          projectId={projectId}
          orgKey={activeOrgKey}
          dataspace={activeDataspace}
          apiVersion={apiVersion}
          catalog={catalog}
          catalogLoading={catalogLoading}
          showUnmappedDmos={showUnmappedDmos}
          onToggleUnmappedDmos={setShowUnmappedDmos}
          onRefreshCatalog={() =>
            activeOrgKey && void loadCatalog(activeOrgKey, activeDataspace, true, showUnmappedDmos)
          }
          tabs={workbench?.tabs ?? []}
          savedQueries={workbench?.savedQueries ?? []}
          history={workbench?.history ?? []}
          rpcCall={rpcCall}
          onWorkbenchChanged={() => void loadWorkbench()}
          onInspectIdInGraph={(id) => {
            setInspectGraphId(id);
            setActiveView('graphs');
          }}
          onError={setError}
        />
      )}

      {activeView === 'graphs' && (
        <DataGraphView
          projectId={projectId}
          orgKey={activeOrgKey}
          isProdOrg={Boolean(activeOrgInfo?.isProd)}
          dataspace={activeDataspace}
          apiVersion={apiVersion}
          graphs={graphs}
          graphsLoading={graphsLoading}
          presets={workbench?.graphPresets ?? []}
          initialRecordId={inspectGraphId}
          onRefreshGraphs={() => activeOrgKey && void loadGraphs(activeOrgKey, activeDataspace)}
          rpcCall={rpcCall}
          onWorkbenchChanged={() => void loadWorkbench()}
          onError={setError}
        />
      )}

      {activeView === 'orgs' && (
        <ProjectOrgView
          projectId={projectId}
          projectName={workbench?.projectName ?? projectId}
          projectPath={workbench?.projectPath ?? null}
          binding={workbench?.binding ?? null}
          orgs={orgs}
          orgsLoading={orgsLoading}
          onRescanOrgs={() => void loadOrgs()}
          onBindOrg={(orgKey, ds) => void handleBindProject(orgKey, ds)}
          rpcCall={rpcCall}
          onError={setError}
        />
      )}
    </div>
  );
}

function ProjectToolbar({ activeView, setActiveView, activeOrgKey, activeOrgInfo, activeDataspace, orgs, dataspaces, apiVersion, handleBindProject }: {
  activeView: ActiveView;
  setActiveView: (view: ActiveView) => void;
  activeOrgKey: string | null;
  activeOrgInfo: SfOrgSummary | null;
  activeDataspace: string;
  orgs: SfOrgSummary[];
  dataspaces: DataSpaceInfo[];
  apiVersion: string;
  handleBindProject: (orgKey: string | null, dataspace: string) => Promise<void>;
}) {
  return (
    <header className="d360-topbar">
      <div className="d360-brand">
        <div className="d360-brand-mark">360</div>
        <span className="d360-brand-title">D360 Toolkit</span>
        <nav className="d360-nav" aria-label="D360 Toolkit Views">
          <button
            className={`d360-nav-btn ${activeView === 'sql' ? 'active' : ''}`}
            onClick={() => setActiveView('sql')}
          >
            SQL Workbench
          </button>
          <button
            className={`d360-nav-btn ${activeView === 'graphs' ? 'active' : ''}`}
            onClick={() => setActiveView('graphs')}
          >
            Data Graphs <span className="d360-badge d360-badge-rt">RT</span>
          </button>
          <button
            className={`d360-nav-btn ${activeView === 'orgs' ? 'active' : ''}`}
            onClick={() => setActiveView('orgs')}
          >
            Project Org &amp; Tools
          </button>
          <button
            className="d360-nav-btn"
            disabled
            title="Planned for v0.2 — Personalization Points, Decisions & Recommenders"
          >
            Personalization <span className="d360-badge d360-badge-muted">v0.2</span>
          </button>
        </nav>
      </div>

      <div className="d360-context-bar">
        <div className="d360-select-pill">
          <label htmlFor="d360-org-select">Org</label>
          <select
            id="d360-org-select"
            value={activeOrgKey ?? ''}
            onChange={(e) => void handleBindProject(e.target.value || null, activeDataspace)}
          >
            <option value="">Select sf org…</option>
            {orgs.map((o) => {
              const key = o.alias ?? o.username;
              return (
                <option key={o.username} value={key}>
                  {o.alias ? `${o.alias} (${o.username})` : o.username}
                </option>
              );
            })}
          </select>
          {activeOrgInfo && (
            <span className={`d360-badge ${activeOrgInfo.isProd ? 'd360-badge-prod' : 'd360-badge-std'}`}>
              {activeOrgInfo.isProd ? 'PROD' : activeOrgInfo.environment.toUpperCase()}
            </span>
          )}
        </div>

        <div className="d360-select-pill">
          <label htmlFor="d360-ds-select">Space</label>
          <select
            id="d360-ds-select"
            value={activeDataspace}
            disabled={!activeOrgKey}
            onChange={(e) => void handleBindProject(activeOrgKey, e.target.value)}
          >
            {dataspaces.map((ds) => (
              <option key={ds.name} value={ds.name}>
                {ds.label} ({ds.name})
              </option>
            ))}
          </select>
        </div>

        <span className="d360-badge d360-badge-muted">
          sf · {apiVersion} · {activeOrgInfo?.transportMode === 'sf-cli-rest' ? 'CLI' : 'Fetch'}
        </span>
      </div>
    </header>
  );
}

export function D360DetachedPlaceholder({ focusWindow, bringBack }: PluginDetachedTabProps) {
  ensureStylesInjected();
  return (
    <div className="d360-root" style={{ alignItems: 'center', justifyContent: 'center', gap: 12 }}>
      <strong>D360 Toolkit is open in a detached window.</strong>
      <div style={{ display: 'flex', gap: 8 }}>
        <button className="d360-btn d360-btn-primary" onClick={focusWindow}>
          Focus Window
        </button>
        <button className="d360-btn" onClick={bringBack}>
          Dock Back Here
        </button>
      </div>
    </div>
  );
}
