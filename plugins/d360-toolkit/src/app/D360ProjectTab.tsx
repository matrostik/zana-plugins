import { useCallback, useRef, useState } from 'react';
import { useRpc, useZccContext, type PluginDetachedTabProps } from '@zana-ai/zcc-plugin-sdk/app';
import type { DataSpaceInfo, SfOrgSummary } from '../shared/types.ts';
import { DataGraphView } from './DataGraphView.tsx';
import { ensureStylesInjected } from './injectStyles.ts';
import { ProjectOrgView } from './ProjectOrgView.tsx';
import { SqlWorkbenchView } from './SqlWorkbenchView.tsx';
import { useD360ProjectData } from './useD360ProjectData.ts';

type ActiveView = 'sql' | 'graphs' | 'orgs';

export function D360ProjectTab({ projectId: propProjectId }: { projectId?: string } = {}) {
  ensureStylesInjected();

  const ctx = useZccContext();
  const rpc = useRpc();
  const rpcRef = useRef(rpc);
  rpcRef.current = rpc;
  const projectId = propProjectId || ctx.projectId || '';

  const [activeView, setActiveView] = useState<ActiveView>('sql');
  const [inspectGraphId, setInspectGraphId] = useState<string | null>(null);

  const rpcCall = useCallback(
    async <T = unknown,>(method: string, args?: Record<string, unknown>): Promise<T> => {
      return (await rpcRef.current.call(method, args)) as T;
    },
    []
  );

  const state = useD360ProjectData(projectId, rpcCall);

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
        activeOrgKey={state.activeOrgKey}
        activeOrgInfo={state.activeOrgInfo}
        activeDataspace={state.activeDataspace}
        orgs={state.orgs}
        dataspaces={state.dataspaces}
        apiVersion={state.apiVersion}
        onBindProject={state.bindProject}
      />

      {state.cliStatus && !state.cliStatus.available && (
        <div className="d360-setup-banner" role="status">
          <span>
            <strong>Salesforce CLI setup required:</strong>{' '}
            {state.cliStatus.error ?? `Could not locate "${state.cliStatus.command}".`} Install{' '}
            <code>@salesforce/cli</code> or set <strong>Salesforce CLI Executable</strong> in D360 Toolkit settings.
          </span>
          <div style={{ display: 'flex', gap: 6 }}>
            {activeView !== 'orgs' && (
              <button className="d360-btn d360-btn-sm" onClick={() => setActiveView('orgs')}>
                Org &amp; Tools
              </button>
            )}
            <button
              className="d360-btn d360-btn-sm"
              onClick={() => void state.rescanOrgs()}
              disabled={state.orgsLoading}
            >
              {state.orgsLoading ? 'Checking…' : '↻ Re-check CLI'}
            </button>
          </div>
        </div>
      )}

      {state.activeOrgInfo?.isProd && (
        <div className="d360-prod-strip">
          <span>
            <strong>Production Org Active:</strong> <code>{state.activeOrgKey}</code> — SQL is read-only; Data Graph
            Refresh &amp; <code>live=true</code> prompt for confirmation.
          </span>
          <span>Project: {state.workbench?.projectName ?? projectId}</span>
        </div>
      )}

      {state.error && (
        <div className="d360-error-banner" role="alert">
          <span>{state.error}</span>
          <button className="d360-btn d360-btn-sm" onClick={() => state.setError(null)}>
            Dismiss
          </button>
        </div>
      )}

      <ProjectWorkspaceBody
        projectId={projectId}
        activeView={activeView}
        inspectGraphId={inspectGraphId}
        onInspectIdInGraph={(id) => {
          setInspectGraphId(id);
          setActiveView('graphs');
        }}
        rpcCall={rpcCall}
        state={state}
      />
    </div>
  );
}

function ProjectWorkspaceBody({ projectId, activeView, inspectGraphId, onInspectIdInGraph, rpcCall, state }: {
  projectId: string;
  activeView: ActiveView;
  inspectGraphId: string | null;
  onInspectIdInGraph: (id: string) => void;
  rpcCall: <T = unknown>(method: string, args?: Record<string, unknown>) => Promise<T>;
  state: ReturnType<typeof useD360ProjectData>;
}) {
  if (activeView === 'sql') {
    return (
      <SqlWorkbenchView
        projectId={projectId}
        orgKey={state.activeOrgKey}
        dataspace={state.activeDataspace}
        apiVersion={state.apiVersion}
        catalog={state.catalog}
        catalogLoading={state.catalogLoading}
        showUnmappedDmos={state.showUnmappedDmos}
        onToggleUnmappedDmos={state.setShowUnmappedDmos}
        onRefreshCatalog={state.refreshCatalog}
        tabs={state.workbench?.tabs ?? []}
        savedQueries={state.workbench?.savedQueries ?? []}
        history={state.workbench?.history ?? []}
        rpcCall={rpcCall}
        onWorkbenchChanged={() => void state.loadWorkbench()}
        onInspectIdInGraph={onInspectIdInGraph}
        onError={state.setError}
      />
    );
  }
  if (activeView === 'graphs') {
    return (
      <DataGraphView
        projectId={projectId}
        orgKey={state.activeOrgKey}
        isProdOrg={Boolean(state.activeOrgInfo?.isProd)}
        dataspace={state.activeDataspace}
        apiVersion={state.apiVersion}
        graphs={state.graphs}
        graphsLoading={state.graphsLoading}
        presets={state.workbench?.graphPresets ?? []}
        initialRecordId={inspectGraphId}
        onRefreshGraphs={state.refreshGraphs}
        rpcCall={rpcCall}
        onWorkbenchChanged={() => void state.loadWorkbench()}
        onError={state.setError}
      />
    );
  }
  return (
    <ProjectOrgView
      projectId={projectId}
      projectName={state.workbench?.projectName ?? projectId}
      projectPath={state.workbench?.projectPath ?? null}
      binding={state.workbench?.binding ?? null}
      cliStatus={state.cliStatus}
      orgs={state.orgs}
      orgsLoading={state.orgsLoading}
      onRescanOrgs={() => void state.rescanOrgs()}
      onBindOrg={(orgKey, ds) => void state.bindProject(orgKey, ds)}
      rpcCall={rpcCall}
      onError={state.setError}
    />
  );
}

function ProjectToolbar(props: {
  activeView: ActiveView;
  setActiveView: (view: ActiveView) => void;
  activeOrgKey: string | null;
  activeOrgInfo: SfOrgSummary | null;
  activeDataspace: string;
  orgs: SfOrgSummary[];
  dataspaces: DataSpaceInfo[];
  apiVersion: string;
  onBindProject: (orgKey: string | null, dataspace?: string) => Promise<void>;
}) {
  return (
    <header className="d360-topbar">
      <div className="d360-brand">
        <div className="d360-brand-mark">360</div>
        <span className="d360-brand-title">D360 Toolkit</span>
        <nav className="d360-nav" aria-label="D360 Toolkit Views">
          <button
            className={`d360-nav-btn ${props.activeView === 'sql' ? 'active' : ''}`}
            onClick={() => props.setActiveView('sql')}
          >
            SQL Workbench
          </button>
          <button
            className={`d360-nav-btn ${props.activeView === 'graphs' ? 'active' : ''}`}
            onClick={() => props.setActiveView('graphs')}
          >
            Data Graphs <span className="d360-badge d360-badge-rt">RT</span>
          </button>
          <button
            className={`d360-nav-btn ${props.activeView === 'orgs' ? 'active' : ''}`}
            onClick={() => props.setActiveView('orgs')}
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

      <ProjectContextControls
        activeOrgKey={props.activeOrgKey}
        activeOrgInfo={props.activeOrgInfo}
        activeDataspace={props.activeDataspace}
        orgs={props.orgs}
        dataspaces={props.dataspaces}
        apiVersion={props.apiVersion}
        onBindProject={props.onBindProject}
      />
    </header>
  );
}

function ProjectContextControls({
  activeOrgKey,
  activeOrgInfo,
  activeDataspace,
  orgs,
  dataspaces,
  apiVersion,
  onBindProject
}: {
  activeOrgKey: string | null;
  activeOrgInfo: SfOrgSummary | null;
  activeDataspace: string;
  orgs: SfOrgSummary[];
  dataspaces: DataSpaceInfo[];
  apiVersion: string;
  onBindProject: (orgKey: string | null, dataspace?: string) => Promise<void>;
}) {
  return (
    <div className="d360-context-bar">
      <div className="d360-select-pill">
        <label htmlFor="d360-org-select">Org</label>
        <select
          id="d360-org-select"
          value={activeOrgKey ?? ''}
          onChange={(e) => void onBindProject(e.target.value || null)}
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
          onChange={(e) => void onBindProject(activeOrgKey, e.target.value)}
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
