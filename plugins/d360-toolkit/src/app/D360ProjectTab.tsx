import { useCallback, useEffect, useRef, useState } from 'react';
import { useRpc, useZccContext, type PluginDetachedTabProps } from '@zana-ai/zcc-plugin-sdk/app';
import {
  DEFAULT_DATASPACE,
  type DataSpaceInfo,
  type DataspacePhase,
  type SchemaMapGraphHandoff,
  type SchemaMapSqlHandoff,
  type SchemaMapSqlHandoffEdge,
  type SfOrgSummary
} from '../shared/types.ts';
import { isAuthExpiredMessage } from '../shared/d360-utils.ts';
import { CredentialStatusBanners } from './CredentialStatusBanners.tsx';
import { DataGraphView } from './DataGraphView.tsx';
import { ErrorAlert } from './ErrorAlert.tsx';
import { ensureStylesInjected } from './injectStyles.ts';
import { ProjectOrgView } from './ProjectOrgView.tsx';
import { SchemaMapView } from './schema-map/SchemaMapView.tsx';
import { SqlWorkbenchView } from './SqlWorkbenchView.tsx';
import {
  DEFAULT_EDITOR_HEIGHT_PCT,
  DEFAULT_SIDEBAR_WIDTH,
  EDITOR_HEIGHT_STORAGE_KEY,
  MAX_EDITOR_HEIGHT_PCT,
  MAX_SIDEBAR_WIDTH,
  MIN_EDITOR_HEIGHT_PCT,
  MIN_SIDEBAR_WIDTH,
  SHOW_SYSTEM_OBJECTS_STORAGE_KEY,
  SIDEBAR_WIDTH_STORAGE_KEY,
  clampNumber,
  readStoredBoolean,
  readStoredNumber,
  writeStoredBoolean,
  writeStoredNumber
} from './ui-utils.ts';
import { useSqlPageSize } from './useSqlPageSize.ts';
import { loadProjectSession, patchProjectSession, type ActiveProjectView } from './projectSessionStore.ts';
import { useD360ThemeMode, type ThemeModePreference } from './themeMode.ts';
import { useD360ProjectData } from './useD360ProjectData.ts';

type ActiveView = ActiveProjectView;

/** Tooltip on Query Studio / Schema Map / Data Graphs while the project has no bound org. */
const NAV_LOCKED_TITLE = 'Choose an org for this project first';

const THEME_MODE_OPTIONS: ReadonlyArray<{ value: ThemeModePreference; label: string; title: string }> = [
  { value: 'auto', label: 'Auto', title: 'Follow Zana host light or dark theme' },
  { value: 'light', label: 'Light', title: 'Swiss Observatory Light mode' },
  { value: 'dark', label: 'Dark', title: 'Swiss Observatory Dark mode' }
];

export function D360ProjectTab({ projectId: propProjectId }: { projectId?: string } = {}) {
  ensureStylesInjected();

  const ctx = useZccContext();
  const rpc = useRpc();
  const rpcRef = useRef(rpc);
  rpcRef.current = rpc;
  const projectId = propProjectId || ctx.projectId || '';
  const { preference: themePreference, resolvedMode, setPreference: setThemePreference } = useD360ThemeMode();

  const [activeView, setActiveViewState] = useState<ActiveView>(() => loadProjectSession(projectId)?.activeView ?? 'sql');
  const prevProjectIdRef = useRef(projectId);
  useEffect(() => {
    if (prevProjectIdRef.current !== projectId) {
      prevProjectIdRef.current = projectId;
      setActiveViewState(loadProjectSession(projectId)?.activeView ?? 'sql');
    }
  }, [projectId]);
  const setActiveView = useCallback(
    (next: ActiveView) => {
      setActiveViewState(next);
      if (projectId) patchProjectSession(projectId, { activeView: next });
    },
    [projectId]
  );
  const [sidebarWidth, setSidebarWidthState] = useState<number>(() =>
    readStoredNumber(SIDEBAR_WIDTH_STORAGE_KEY, DEFAULT_SIDEBAR_WIDTH, MIN_SIDEBAR_WIDTH, MAX_SIDEBAR_WIDTH)
  );
  const [editorHeightPct, setEditorHeightPctState] = useState<number>(() =>
    readStoredNumber(EDITOR_HEIGHT_STORAGE_KEY, DEFAULT_EDITOR_HEIGHT_PCT, MIN_EDITOR_HEIGHT_PCT, MAX_EDITOR_HEIGHT_PCT)
  );
  const [showSystemObjects, setShowSystemObjectsState] = useState<boolean>(() =>
    readStoredBoolean(SHOW_SYSTEM_OBJECTS_STORAGE_KEY, false)
  );
  const [sqlPageSize, setSqlPageSize] = useSqlPageSize();
  const [pendingSqlHandoff, setPendingSqlHandoff] = useState<SchemaMapSqlHandoff | null>(null);
  const [pendingGraphHandoff, setPendingGraphHandoff] = useState<SchemaMapGraphHandoff | null>(null);
  const handoffSeqRef = useRef(0);
  const handleOpenSqlFromSchemaMap = useCallback(
    (sql: string, title: string) => {
      handoffSeqRef.current += 1;
      setPendingSqlHandoff({ seq: handoffSeqRef.current, mode: 'sql', sql, title });
      setActiveView('sql');
    },
    [setActiveView]
  );
  const handleOpenJoinFromSchemaMap = useCallback(
    (baseObjectName: string, targetObjectName?: string, edge?: SchemaMapSqlHandoffEdge) => {
      handoffSeqRef.current += 1;
      setPendingSqlHandoff({
        seq: handoffSeqRef.current,
        mode: 'join',
        baseObjectName,
        targetObjectName,
        edge
      });
      setActiveView('sql');
    },
    [setActiveView]
  );
  const handleOpenDataGraphFromSchemaMap = useCallback(
    (graphEntityName: string, objectName?: string) => {
      handoffSeqRef.current += 1;
      setPendingGraphHandoff({ seq: handoffSeqRef.current, graphEntityName, objectName });
      setActiveView('graphs');
    },
    [setActiveView]
  );

  const setShowSystemObjects = useCallback((next: boolean) => {
    setShowSystemObjectsState(next);
    writeStoredBoolean(SHOW_SYSTEM_OBJECTS_STORAGE_KEY, next);
  }, []);

  const setSidebarWidth = useCallback((updater: number | ((prev: number) => number)) => {
    setSidebarWidthState((prev) => {
      const raw = typeof updater === 'function' ? updater(prev) : updater;
      const next = Math.round(clampNumber(raw, MIN_SIDEBAR_WIDTH, MAX_SIDEBAR_WIDTH));
      writeStoredNumber(SIDEBAR_WIDTH_STORAGE_KEY, next);
      return next;
    });
  }, []);

  const setEditorHeightPct = useCallback((updater: number | ((prev: number) => number)) => {
    setEditorHeightPctState((prev) => {
      const raw = typeof updater === 'function' ? updater(prev) : updater;
      const next = Math.round(clampNumber(raw, MIN_EDITOR_HEIGHT_PCT, MAX_EDITOR_HEIGHT_PCT) * 10) / 10;
      writeStoredNumber(EDITOR_HEIGHT_STORAGE_KEY, next);
      return next;
    });
  }, []);

  const rpcCall = useCallback(
    async <T = unknown,>(method: string, args?: Record<string, unknown>): Promise<T> => {
      return (await rpcRef.current.call(method, args)) as T;
    },
    []
  );

  const state = useD360ProjectData(projectId, rpcCall);

  if (!projectId) {
    return (
      <div className="d360-root" data-d360-theme="swiss" data-d360-mode={resolvedMode}>
        <div className="d360-empty">D360 Toolkit operates at the project level. Open a project to continue.</div>
      </div>
    );
  }

  // A project without an explicitly bound org always lands on Org & Tools. The requested view stays in
  // `activeView`, so binding an org returns the user to where they were heading.
  const displayedView: ActiveView = state.needsOrg ? 'orgs' : activeView;
  const navigateTo = (view: ActiveView) => {
    if (state.needsOrg) return;
    setActiveView(view);
  };
  const refreshFromError = () => {
    if (!state.authErrorOrgKey) return;
    const rerunHint = displayedView === 'sql' || displayedView === 'graphs';
    void state.refreshCredentials(state.authErrorOrgKey, { rerunHint });
  };
  const { refreshingOrgKey } = state;

  const gateShowsDiscoveryError =
    displayedView !== 'orgs' &&
    Boolean(state.activeOrgKey) &&
    state.cliStatus?.available !== false &&
    state.dataspacePhase === 'error' &&
    state.error === state.dataspaceError;

  return (
    <div className="d360-root" data-d360-theme="swiss" data-d360-mode={resolvedMode}>
      <ProjectToolbar
        activeView={displayedView}
        setActiveView={navigateTo}
        navLocked={state.needsOrg}
        refreshingCredentials={Boolean(refreshingOrgKey)}
        onRefreshCredentials={
          state.activeOrgKey ? () => void state.refreshCredentials(state.activeOrgKey as string) : undefined
        }
        activeOrgKey={state.activeOrgKey}
        activeOrgInfo={state.activeOrgInfo}
        activeDataspace={state.activeDataspace}
        activeDataspaceInfo={state.activeDataspaceInfo}
        dataspacePhase={state.dataspacePhase}
        dataspaceUnverified={state.dataspaceUnverified}
        orgs={state.orgs}
        dataspaces={state.dataspaces}
        apiVersion={state.apiVersion}
        themePreference={themePreference}
        onSelectThemePreference={setThemePreference}
        onBindProject={state.bindProject}
        onRefreshDataspaces={state.refreshDataspaces}
      />

      {state.cliStatus && !state.cliStatus.available && (
        <div className="d360-setup-banner" role="status">
          <span>
            <strong>Salesforce CLI setup required:</strong>{' '}
            {state.cliStatus.error ?? `Could not locate "${state.cliStatus.command}".`} Install{' '}
            <code>@salesforce/cli</code> or set <strong>Salesforce CLI Executable</strong> in D360 Toolkit settings.
          </span>
          <div style={{ display: 'flex', gap: 6 }}>
            {displayedView !== 'orgs' && (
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

      <CredentialStatusBanners
        needsOrg={state.needsOrg}
        detectedSfDefaultOrg={state.workbench?.binding.detectedSfDefaultOrg}
        credentialRefresh={state.credentialRefresh}
        onKeepNewLogin={(mismatch) => void state.confirmCredentialIdentity(mismatch)}
        onRetryLogin={(orgKey) => void state.refreshCredentials(orgKey, { forceInteractive: true })}
        onDismissMismatch={state.dismissCredentialRefresh}
      />

      {state.activeOrgInfo?.isProd && (
        <div className="d360-prod-strip">
          <span>
            <strong>Production Org Active:</strong> <code>{state.activeOrgKey}</code> — SQL is read-only; Data Graph
            Refresh &amp; <code>live=true</code> prompt for confirmation.
          </span>
          <span>Project: {state.workbench?.projectName ?? projectId}</span>
        </div>
      )}

      {state.dataspaceUnverified && state.activeDataspace && (
        <div className="d360-prod-strip" role="status">
          <span>
            <strong>Unverified Data Space:</strong> <code>{state.activeDataspace}</code> was selected manually after
            Data Space discovery failed.
          </span>
          <button className="d360-btn d360-btn-sm" onClick={state.refreshDataspaces}>
            ↻ Re-discover Spaces
          </button>
        </div>
      )}

      {state.contextNotice && (
        <div className="d360-setup-banner" role="status">
          <span>{state.contextNotice}</span>
          <button className="d360-btn d360-btn-sm" onClick={() => state.setContextNotice(null)}>
            Dismiss
          </button>
        </div>
      )}

      {state.error && !gateShowsDiscoveryError && (
        <ErrorAlert
          variant="banner"
          message={state.error}
          onDismiss={() => state.setError(null)}
          action={
            state.authErrorOrgKey
              ? {
                  label: refreshingOrgKey ? 'Refreshing…' : 'Refresh credentials',
                  title: `Get a fresh session for ${state.authErrorOrgKey}`,
                  disabled: Boolean(refreshingOrgKey),
                  onClick: refreshFromError
                }
              : undefined
          }
        />
      )}

      <ProjectWorkspaceBody
        projectId={projectId}
        activeView={displayedView}
        resolvedThemeMode={resolvedMode}
        pendingSqlHandoff={pendingSqlHandoff}
        onConsumePendingSqlHandoff={() => setPendingSqlHandoff(null)}
        pendingGraphHandoff={pendingGraphHandoff}
        onConsumePendingGraphHandoff={() => setPendingGraphHandoff(null)}
        onOpenSqlFromSchemaMap={handleOpenSqlFromSchemaMap}
        onOpenJoinFromSchemaMap={handleOpenJoinFromSchemaMap}
        onOpenDataGraphFromSchemaMap={handleOpenDataGraphFromSchemaMap}
        sidebarWidth={sidebarWidth}
        onSidebarWidthChange={setSidebarWidth}
        editorHeightPct={editorHeightPct}
        onEditorHeightPctChange={setEditorHeightPct}
        showSystemObjects={showSystemObjects}
        onToggleSystemObjects={setShowSystemObjects}
        sqlPageSize={sqlPageSize}
        onSqlPageSizeChange={setSqlPageSize}
        rpcCall={rpcCall}
        state={state}
      />
    </div>
  );
}

function DataSpaceGate({
  orgKey,
  phase,
  dataspaces,
  error,
  onSelectDataspace,
  onRetry,
  onContinueUnverified,
  onRefreshCredentials,
  refreshingCredentials
}: {
  orgKey: string;
  phase: DataspacePhase;
  dataspaces: DataSpaceInfo[];
  error: string | null;
  onSelectDataspace: (ds: string) => void;
  onRetry: () => void;
  onContinueUnverified: (ds: string) => void;
  /** Offered when discovery failed because the org session expired. */
  onRefreshCredentials?: () => void;
  refreshingCredentials?: boolean;
}) {
  const [manualSpace, setManualSpace] = useState('');

  if (phase === 'loading') {
    return (
      <div className="d360-gate-wrap">
        <div className="d360-gate-card" role="status" data-testid="d360-dataspace-loading">
          <div className="d360-section-label">Step 1 · Data Space Discovery</div>
          <div className="d360-gate-loading-head">
            <span className="d360-spinner d360-spinner-md" aria-hidden="true" />
            <strong style={{ fontSize: 15 }}>Loading Data Spaces for <code>{orgKey}</code>…</strong>
          </div>
          <div className="d360-meta-muted">
            Establishing Data Space context before loading objects, SQL tabs, and Data Graphs.
          </div>
        </div>
      </div>
    );
  }

  if (phase === 'error') {
    return (
      <div className="d360-gate-wrap">
        <div className="d360-gate-card d360-gate-card-error">
          <div className="d360-row-between">
            <div>
              <div className="d360-section-label" style={{ color: 'var(--d360-danger)' }}>
                Data Space Discovery Failed
              </div>
              <strong style={{ fontSize: 15 }}>
                Could not list Data Spaces for <code>{orgKey}</code>
              </strong>
            </div>
            <span className="d360-badge d360-badge-danger">Discovery Error</span>
          </div>
          {error && (
            <ErrorAlert
              variant="box"
              message={error}
              action={
                onRefreshCredentials
                  ? {
                      label: refreshingCredentials ? 'Refreshing…' : 'Refresh credentials',
                      disabled: refreshingCredentials,
                      onClick: onRefreshCredentials
                    }
                  : undefined
              }
            />
          )}
          <div className="d360-meta-muted">
            D360 Toolkit does not silently fall back to <code>default</code> when discovery fails. Retry after
            updating permissions, or explicitly continue with an unverified Data Space API name:
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <button className="d360-btn d360-btn-primary" onClick={onRetry}>
              ↻ Retry Discovery
            </button>
            <button className="d360-btn" onClick={() => onContinueUnverified(DEFAULT_DATASPACE)}>
              Continue with default (unverified)
            </button>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', borderTop: '1px solid var(--d360-border)', paddingTop: 12 }}>
            <input
              className="d360-input"
              aria-label="Manual Data Space API name"
              style={{ flex: 1, fontFamily: 'var(--d360-mono)' }}
              value={manualSpace}
              onChange={(e) => setManualSpace(e.target.value)}
              placeholder="Or enter Data Space API name manually (e.g. sales_emea)…"
            />
            <button
              className="d360-btn"
              disabled={!manualSpace.trim()}
              onClick={() => onContinueUnverified(manualSpace)}
            >
              Use Space
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="d360-gate-wrap">
      <div className="d360-gate-card">
        <div className="d360-row-between">
          <div>
            <div className="d360-section-label" style={{ color: 'var(--d360-ds)' }}>
              Step 1 · Data Space Context Required
            </div>
            <strong style={{ fontSize: 15 }}>
              Choose a Data Space for <code>{orgKey}</code>
            </strong>
          </div>
          <button className="d360-btn d360-btn-sm" onClick={onRetry}>
            ↻ Refresh Spaces
          </button>
        </div>
        <div className="d360-meta-muted">
          Select a Data Space to scope Schema Explorer objects, SQL tabs &amp; queries, and Data Graphs before
          loading metadata. Your choice is remembered per project and org.
        </div>
        <div className="d360-ds-grid">
          {dataspaces.map((ds) => (
            <button
              key={ds.name}
              type="button"
              className="d360-ds-card"
              onClick={() => onSelectDataspace(ds.name)}
            >
              <div className="d360-row-between">
                <strong>{ds.label}</strong>
                {ds.status && <span className="d360-badge d360-badge-rt">{ds.status}</span>}
              </div>
              <div style={{ fontFamily: 'var(--d360-mono)', fontSize: 11.5, color: 'var(--d360-text-sec)', display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
                <span>{ds.name}</span>
                {ds.prefix ? (
                  <span className="d360-badge d360-badge-ds">prefix: {ds.prefix}</span>
                ) : (
                  <span className="d360-badge d360-badge-muted">unprefixed</span>
                )}
              </div>
              {ds.description && <div className="d360-meta-muted" style={{ fontSize: 11.5 }}>{ds.description}</div>}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function ProjectWorkspaceBody({
  projectId,
  activeView,
  resolvedThemeMode,
  pendingSqlHandoff,
  onConsumePendingSqlHandoff,
  pendingGraphHandoff,
  onConsumePendingGraphHandoff,
  onOpenSqlFromSchemaMap,
  onOpenJoinFromSchemaMap,
  onOpenDataGraphFromSchemaMap,
  sidebarWidth,
  onSidebarWidthChange,
  editorHeightPct,
  onEditorHeightPctChange,
  showSystemObjects,
  onToggleSystemObjects,
  sqlPageSize,
  onSqlPageSizeChange,
  rpcCall,
  state
}: {
  projectId: string;
  activeView: ActiveView;
  resolvedThemeMode: 'light' | 'dark';
  pendingSqlHandoff: SchemaMapSqlHandoff | null;
  onConsumePendingSqlHandoff: () => void;
  pendingGraphHandoff: SchemaMapGraphHandoff | null;
  onConsumePendingGraphHandoff: () => void;
  onOpenSqlFromSchemaMap: (sql: string, title: string) => void;
  onOpenJoinFromSchemaMap: (baseObjectName: string, targetObjectName?: string, edge?: SchemaMapSqlHandoffEdge) => void;
  onOpenDataGraphFromSchemaMap: (graphEntityName: string, objectName?: string) => void;
  sidebarWidth: number;
  onSidebarWidthChange: (updater: number | ((prev: number) => number)) => void;
  editorHeightPct: number;
  onEditorHeightPctChange: (updater: number | ((prev: number) => number)) => void;
  showSystemObjects: boolean;
  onToggleSystemObjects: (next: boolean) => void;
  sqlPageSize: number;
  onSqlPageSizeChange: (next: number) => void;
  rpcCall: <T = unknown>(method: string, args?: Record<string, unknown>) => Promise<T>;
  state: ReturnType<typeof useD360ProjectData>;
}) {
  if (activeView === 'orgs') {
    return (
      <ProjectOrgView
        projectId={projectId}
        projectName={state.workbench?.projectName ?? projectId}
        projectPath={state.workbench?.projectPath ?? null}
        binding={state.workbench?.binding ?? null}
        activeOrgKey={state.activeOrgKey}
        activeDataspace={state.activeDataspace}
        activeOrgDataspaces={state.dataspaces}
        cliStatus={state.cliStatus}
        orgs={state.orgs}
        orgsLoading={state.orgsLoading}
        showSystemObjects={showSystemObjects}
        onToggleSystemObjects={onToggleSystemObjects}
        showUnmappedDmos={state.showUnmappedDmos}
        onToggleUnmappedDmos={state.setShowUnmappedDmos}
        onRescanOrgs={() => void state.rescanOrgs()}
        onBindOrg={(orgKey, ds) => void state.bindProject(orgKey, ds)}
        onUnbindOrg={() => void state.unbindProject('Org unbound from this project. Choose another org to continue.')}
        onRefreshCredentials={(orgKey) => void state.refreshCredentials(orgKey)}
        refreshingOrgKey={state.refreshingOrgKey}
        rpcCall={rpcCall}
        onError={state.setError}
      />
    );
  }

  if (!state.workbench && !state.error) {
    return (
      <div className="d360-gate-wrap">
        <div className="d360-gate-card" role="status" data-testid="d360-workbench-loading">
          <div className="d360-section-label">Initializing D360 Toolkit</div>
          <div className="d360-gate-loading-head">
            <span className="d360-spinner d360-spinner-md" aria-hidden="true" />
            <strong style={{ fontSize: 15 }}>Loading project org &amp; Data Space context…</strong>
          </div>
        </div>
      </div>
    );
  }

  const cliUnavailable = state.cliStatus?.available === false;
  if (state.activeOrgKey && !cliUnavailable && state.dataspacePhase !== 'ready') {
    return (
      <DataSpaceGate
        orgKey={state.activeOrgKey}
        phase={state.dataspacePhase}
        dataspaces={state.dataspaces}
        error={state.dataspaceError}
        onSelectDataspace={(ds) => void state.switchDataspace(ds)}
        onRetry={state.refreshDataspaces}
        onContinueUnverified={(ds) => void state.continueWithUnverifiedDataspace(ds)}
        onRefreshCredentials={
          state.dataspaceError && isAuthExpiredMessage(state.dataspaceError)
            ? () => void state.refreshCredentials(state.activeOrgKey as string)
            : undefined
        }
        refreshingCredentials={Boolean(state.refreshingOrgKey)}
      />
    );
  }

  const effectiveDataspace = state.activeDataspace ?? DEFAULT_DATASPACE;

  if (activeView === 'sql') {
    return (
      <SqlWorkbenchView
        projectId={projectId}
        orgKey={state.activeOrgKey}
        dataspace={effectiveDataspace}
        dataspacePrefix={state.activeDataspaceInfo?.prefix ?? state.catalog?.dataspacePrefix}
        apiVersion={state.apiVersion}
        catalog={state.catalog}
        catalogLoading={state.catalogLoading}
        catalogProgress={state.catalogProgress}
        showUnmappedDmos={state.showUnmappedDmos}
        onToggleUnmappedDmos={state.setShowUnmappedDmos}
        showSystemObjects={showSystemObjects}
        onToggleSystemObjects={onToggleSystemObjects}
        onRefreshCatalog={state.refreshCatalog}
        onDescribeObject={state.describeCatalogObject}
        schemaSearch={state.schemaSearch}
        onSchemaSearchChange={state.setSchemaSearch}
        schemaKindFilter={state.schemaKindFilter}
        onSchemaKindFilterChange={state.setSchemaKindFilter}
        expandedSchemaObj={state.expandedSchemaObj}
        onExpandedSchemaObjChange={state.setExpandedSchemaObj}
        sidebarWidth={sidebarWidth}
        onSidebarWidthChange={onSidebarWidthChange}
        editorHeightPct={editorHeightPct}
        onEditorHeightPctChange={onEditorHeightPctChange}
        pageSize={sqlPageSize}
        onPageSizeChange={onSqlPageSizeChange}
        tabs={state.workbench?.tabs ?? []}
        savedQueries={state.workbench?.savedQueries ?? []}
        history={state.workbench?.history ?? []}
        pendingHandoff={pendingSqlHandoff}
        onConsumePendingHandoff={onConsumePendingSqlHandoff}
        rpcCall={rpcCall}
        onWorkbenchChanged={() => void state.loadWorkbench()}
        onSwitchDataspace={state.switchDataspace}
        onError={state.setError}
      />
    );
  }

  if (activeView === 'schema') {
    return (
      <SchemaMapView
        projectId={projectId}
        orgKey={state.activeOrgKey}
        dataspace={effectiveDataspace}
        dataspacePrefix={state.activeDataspaceInfo?.prefix ?? state.catalog?.dataspacePrefix}
        resolvedThemeMode={resolvedThemeMode}
        catalog={state.catalog}
        catalogLoading={state.catalogLoading}
        graphs={state.graphs}
        showUnmappedDmos={state.showUnmappedDmos}
        onToggleUnmappedDmos={state.setShowUnmappedDmos}
        showSystemObjects={showSystemObjects}
        onToggleSystemObjects={onToggleSystemObjects}
        onRefreshCatalog={state.refreshCatalog}
        onMergeCatalogRelationships={state.mergeCatalogRelationships}
        onReplaceCatalogObjects={state.replaceCatalogObjects}
        rpcCall={rpcCall}
        onOpenSqlInWorkbench={onOpenSqlFromSchemaMap}
        onOpenJoinBuilder={onOpenJoinFromSchemaMap}
        onOpenDataGraphs={onOpenDataGraphFromSchemaMap}
        onError={state.setError}
      />
    );
  }

  const activeOrgAliases = [
    state.activeOrgKey,
    state.activeOrgInfo?.alias,
    state.activeOrgInfo?.username
  ].filter((k): k is string => Boolean(k));

  return (
    <DataGraphView
      projectId={projectId}
      orgKey={state.activeOrgKey}
      orgAliases={activeOrgAliases}
      isProdOrg={Boolean(state.activeOrgInfo?.isProd)}
      dataspace={effectiveDataspace}
      dataspacePrefix={state.activeDataspaceInfo?.prefix}
      apiVersion={state.apiVersion}
      graphs={state.graphs}
      graphsLoading={state.graphsLoading}
      graphsLoaded={state.graphsLoaded}
      catalog={state.catalog}
      onDescribeObject={state.describeCatalogObject}
      presets={state.workbench?.graphPresets ?? []}
      history={state.workbench?.graphHistory ?? []}
      pendingHandoff={pendingGraphHandoff}
      onConsumePendingHandoff={onConsumePendingGraphHandoff}
      sidebarWidth={sidebarWidth}
      onSidebarWidthChange={onSidebarWidthChange}
      onRefreshGraphs={state.refreshGraphs}
      onSwitchDataspace={state.switchDataspace}
      rpcCall={rpcCall}
      onWorkbenchChanged={() => void state.loadWorkbench()}
      onError={state.setError}
    />
  );
}

function ThemeModeSwitcher({
  preference,
  onSelect
}: {
  preference: ThemeModePreference;
  onSelect: (next: ThemeModePreference) => void;
}) {
  return (
    <div className="d360-mode-seg" role="group" aria-label="Theme mode">
      {THEME_MODE_OPTIONS.map((opt) => (
        <button
          key={opt.value}
          type="button"
          className={`d360-mode-btn ${preference === opt.value ? 'active' : ''}`}
          aria-pressed={preference === opt.value}
          title={opt.title}
          onClick={() => onSelect(opt.value)}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}

function ProjectToolbar(props: {
  activeView: ActiveView;
  setActiveView: (view: ActiveView) => void;
  navLocked: boolean;
  refreshingCredentials: boolean;
  onRefreshCredentials?: () => void;
  activeOrgKey: string | null;
  activeOrgInfo: SfOrgSummary | null;
  activeDataspace: string | null;
  activeDataspaceInfo: DataSpaceInfo | null;
  dataspacePhase: DataspacePhase;
  dataspaceUnverified: boolean;
  orgs: SfOrgSummary[];
  dataspaces: DataSpaceInfo[];
  apiVersion: string;
  themePreference: ThemeModePreference;
  onSelectThemePreference: (next: ThemeModePreference) => void;
  onBindProject: (orgKey: string | null, dataspace?: string | null) => Promise<boolean | void>;
  onRefreshDataspaces: () => void;
}) {
  return (
    <header className="d360-topbar">
      <div className="d360-brand">
        <div className="d360-brand-identity">
          <div className="d360-brand-mark">360</div>
          <span className="d360-brand-title">D360 Toolkit</span>
        </div>
        <nav className="d360-nav" aria-label="D360 Toolkit Views">
          <button
            className={`d360-nav-btn ${props.activeView === 'sql' ? 'active' : ''}`}
            disabled={props.navLocked}
            title={props.navLocked ? NAV_LOCKED_TITLE : undefined}
            onClick={() => props.setActiveView('sql')}
          >
            Query Studio
          </button>
          <button
            className={`d360-nav-btn ${props.activeView === 'schema' ? 'active' : ''}`}
            disabled={props.navLocked}
            title={props.navLocked ? NAV_LOCKED_TITLE : undefined}
            onClick={() => props.setActiveView('schema')}
          >
            Schema Map
          </button>
          <button
            className={`d360-nav-btn ${props.activeView === 'graphs' ? 'active' : ''}`}
            disabled={props.navLocked}
            title={props.navLocked ? NAV_LOCKED_TITLE : undefined}
            onClick={() => props.setActiveView('graphs')}
          >
            Data Graphs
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
        activeDataspaceInfo={props.activeDataspaceInfo}
        dataspacePhase={props.dataspacePhase}
        dataspaceUnverified={props.dataspaceUnverified}
        orgs={props.orgs}
        dataspaces={props.dataspaces}
        apiVersion={props.apiVersion}
        themePreference={props.themePreference}
        onSelectThemePreference={props.onSelectThemePreference}
        onBindProject={props.onBindProject}
        onRefreshDataspaces={props.onRefreshDataspaces}
        onRefreshCredentials={props.onRefreshCredentials}
        refreshingCredentials={props.refreshingCredentials}
      />
    </header>
  );
}

function ProjectContextControls({
  activeOrgKey,
  activeOrgInfo,
  activeDataspace,
  activeDataspaceInfo,
  dataspacePhase,
  dataspaceUnverified,
  orgs,
  dataspaces,
  apiVersion,
  themePreference,
  onSelectThemePreference,
  onBindProject,
  onRefreshDataspaces,
  onRefreshCredentials,
  refreshingCredentials
}: {
  activeOrgKey: string | null;
  activeOrgInfo: SfOrgSummary | null;
  activeDataspace: string | null;
  activeDataspaceInfo: DataSpaceInfo | null;
  dataspacePhase: DataspacePhase;
  dataspaceUnverified: boolean;
  orgs: SfOrgSummary[];
  dataspaces: DataSpaceInfo[];
  apiVersion: string;
  themePreference: ThemeModePreference;
  onSelectThemePreference: (next: ThemeModePreference) => void;
  onBindProject: (orgKey: string | null, dataspace?: string | null) => Promise<boolean | void>;
  onRefreshDataspaces: () => void;
  onRefreshCredentials?: () => void;
  refreshingCredentials: boolean;
}) {
  const spacePillClass =
    dataspacePhase === 'ready' && !dataspaceUnverified
      ? 'd360-select-pill d360-select-pill-space'
      : activeOrgKey && dataspacePhase !== 'no-org'
        ? 'd360-select-pill d360-select-pill-warn'
        : 'd360-select-pill';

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
        {onRefreshCredentials && (
          <button
            type="button"
            className="d360-btn d360-btn-sm"
            style={{ padding: '1px 5px' }}
            title="Refresh credentials (silent first, browser login if needed)"
            aria-label="Refresh credentials"
            disabled={refreshingCredentials}
            onClick={onRefreshCredentials}
          >
            {refreshingCredentials ? <span className="d360-spinner" aria-hidden="true" /> : '⟳'}
          </button>
        )}
      </div>

      <span className="d360-crumb-sep" aria-hidden="true">/</span>

      <div className={spacePillClass}>
        <label htmlFor="d360-ds-select">Space</label>
        <select
          id="d360-ds-select"
          value={activeDataspace ?? ''}
          disabled={!activeOrgKey || dataspacePhase === 'loading' || (dataspaces.length === 0 && !dataspaceUnverified)}
          onChange={(e) => {
            if (e.target.value) void onBindProject(activeOrgKey, e.target.value);
          }}
        >
          {dataspacePhase === 'loading' && <option value="">Loading spaces…</option>}
          {dataspacePhase === 'needs-selection' && <option value="">Select Data Space…</option>}
          {dataspacePhase === 'error' && <option value="">Discovery failed</option>}
          {!activeOrgKey && <option value="">Select org first…</option>}
          {dataspaces.map((ds) => (
            <option key={ds.name} value={ds.name}>
              {ds.label} ({ds.name})
            </option>
          ))}
          {dataspaceUnverified && activeDataspace && !dataspaces.some((s) => s.name === activeDataspace) && (
            <option value={activeDataspace}>{activeDataspace} (unverified)</option>
          )}
        </select>
        {activeDataspaceInfo?.prefix && (
          <span className="d360-badge d360-badge-ds">prefix: {activeDataspaceInfo.prefix}</span>
        )}
        {dataspaceUnverified && <span className="d360-badge d360-badge-prod">UNVERIFIED</span>}
        <button
          type="button"
          className="d360-btn d360-btn-sm"
          style={{ padding: '1px 5px' }}
          title="Refresh Data Spaces"
          aria-label="Refresh Data Spaces"
          disabled={!activeOrgKey || dataspacePhase === 'loading'}
          onClick={onRefreshDataspaces}
        >
          {dataspacePhase === 'loading' ? <span className="d360-spinner" aria-hidden="true" /> : '↻'}
        </button>
      </div>

      <span className="d360-badge d360-badge-muted">
        sf · {apiVersion} · {activeOrgInfo?.transportMode === 'sf-cli-rest' ? 'CLI' : 'Fetch'}
      </span>

      <ThemeModeSwitcher preference={themePreference} onSelect={onSelectThemePreference} />
    </div>
  );
}

export function D360DetachedPlaceholder({ focusWindow, bringBack }: PluginDetachedTabProps) {
  ensureStylesInjected();
  const { resolvedMode } = useD360ThemeMode();
  return (
    <div
      className="d360-root"
      data-d360-theme="swiss"
      data-d360-mode={resolvedMode}
      style={{ alignItems: 'center', justifyContent: 'center', gap: 12 }}
    >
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
