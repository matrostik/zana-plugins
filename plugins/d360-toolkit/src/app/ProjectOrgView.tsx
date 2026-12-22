import { useCallback, useEffect, useRef, useState } from 'react';
import type { DataSpaceInfo, ProjectOrgBinding, SfCliStatus, SfOrgSummary } from '../shared/types.ts';

export interface ProjectOrgViewProps {
  projectId: string;
  projectName: string;
  projectPath: string | null;
  binding: ProjectOrgBinding | null;
  activeOrgKey: string | null;
  activeDataspace: string | null;
  activeOrgDataspaces: DataSpaceInfo[];
  cliStatus?: SfCliStatus | null;
  orgs: SfOrgSummary[];
  orgsLoading: boolean;
  showSystemObjects?: boolean;
  onToggleSystemObjects?: (next: boolean) => void;
  showUnmappedDmos?: boolean;
  onToggleUnmappedDmos?: (next: boolean) => void;
  onRescanOrgs: () => void;
  onBindOrg: (orgKey: string, dataspace?: string | null) => void;
  /** Detach the org from this project only (sf CLI auth is untouched). */
  onUnbindOrg?: () => void;
  /** Smart re-auth: silent token refresh first, then `sf org login web` for the same alias. */
  onRefreshCredentials?: (orgKey: string) => void;
  /** Org currently being refreshed (shows "Waiting for browser login…"). */
  refreshingOrgKey?: string | null;
  rpcCall: <T = unknown>(method: string, args?: Record<string, unknown>) => Promise<T>;
  onError: (msg: string | null) => void;
}

const AGENT_TOOLS = [
  {
    name: 'd360_list_dataspaces',
    desc: 'Step 1: List available Data Spaces (name, label, prefix, status) and see which space is currently active.'
  },
  {
    name: 'd360_list_objects',
    desc: 'List cached active DMOs, DLOs, Calculated Insights, Data Graphs, and Data Spaces scoped to a Data Space.'
  },
  {
    name: 'd360_describe_object',
    desc: 'Describe space-scoped object fields/types/keys or nested Data Graph DMO hierarchy.'
  },
  {
    name: 'd360_query_sql',
    desc: 'Read-only Data 360 SQL query scoped to a validated Data Space (50 default / 200 max rows).'
  },
  {
    name: 'd360_query_data_graph',
    desc: 'Read-only Real-Time or Standard Data Graph query by Primary Key ID or lookupKeys within a Data Space.'
  }
];

type OrgLoginPreset = 'production' | 'sandbox' | 'custom';

const PROD_LOGIN_URL = 'https://login.salesforce.com';
const SANDBOX_LOGIN_URL = 'https://test.salesforce.com';

const ORG_LOGIN_PRESETS: ReadonlyArray<{
  id: OrgLoginPreset;
  label: string;
  instanceUrl: string | null;
  title: string;
}> = [
  {
    id: 'production',
    label: 'Production',
    instanceUrl: PROD_LOGIN_URL,
    title: `Production / Developer Edition (${PROD_LOGIN_URL})`
  },
  {
    id: 'sandbox',
    label: 'Sandbox',
    instanceUrl: SANDBOX_LOGIN_URL,
    title: `Sandbox org (${SANDBOX_LOGIN_URL})`
  },
  {
    id: 'custom',
    label: 'Custom Domain',
    instanceUrl: null,
    title: 'My Domain / custom Salesforce login URL (e.g. https://acme.my.salesforce.com)'
  }
];

function inferPresetFromUrl(rawUrl: string): OrgLoginPreset | null {
  const normalized = rawUrl.trim().replace(/\/+$/, '').toLowerCase();
  if (normalized === PROD_LOGIN_URL) return 'production';
  if (normalized === SANDBOX_LOGIN_URL) return 'sandbox';
  return null;
}

function normalizeLoginUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.includes('://') || trimmed.startsWith('-')) return trimmed;
  return `https://${trimmed}`;
}

export function ProjectOrgView(props: ProjectOrgViewProps) {
  const {
    projectId,
    projectName,
    projectPath,
    binding,
    activeOrgKey,
    activeDataspace,
    activeOrgDataspaces,
    cliStatus,
    orgs,
    orgsLoading,
    showSystemObjects = false,
    onToggleSystemObjects,
    showUnmappedDmos = false,
    onToggleUnmappedDmos,
    onRescanOrgs,
    onBindOrg,
    onUnbindOrg,
    onRefreshCredentials,
    refreshingOrgKey = null,
    rpcCall,
    onError
  } = props;
  const cliUnavailable = cliStatus?.available === false;

  const [removingOrgKey, setRemovingOrgKey] = useState<string | null>(null);
  const [spacesByOrg, setSpacesByOrg] = useState<Record<string, DataSpaceInfo[]>>({});
  const [loadingSpacesOrg, setLoadingSpacesOrg] = useState<string | null>(null);

  const updateOrgPref = async (
    org: SfOrgSummary,
    patch: { apiVersion?: string | null; isProdOverride?: boolean; defaultDataspace?: string | null }
  ) => {
    const key = org.alias ?? org.username;
    try {
      await rpcCall('orgs.setPrefs', { orgKey: key, ...patch });
      onRescanOrgs();
    } catch (err) {
      onError(err instanceof Error ? err.message : String(err));
    }
  };

  const loadApiVersionsForOrg = async (org: SfOrgSummary): Promise<string[]> => {
    const key = org.alias ?? org.username;
    try {
      return await rpcCall<string[]>('orgs.apiVersions', { orgKey: key });
    } catch (err) {
      onError(err instanceof Error ? err.message : String(err));
      return [];
    }
  };

  const loadSpacesForOrg = async (org: SfOrgSummary) => {
    const key = org.alias ?? org.username;
    setLoadingSpacesOrg(key);
    onError(null);
    try {
      const list = await rpcCall<DataSpaceInfo[]>('dataspaces.list', { orgKey: key, refresh: true });
      setSpacesByOrg((prev) => ({ ...prev, [key]: list }));
    } catch (err) {
      onError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoadingSpacesOrg((prev) => (prev === key ? null : prev));
    }
  };

  const removeOrg = async (org: SfOrgSummary) => {
    const key = org.alias ?? org.username;
    setRemovingOrgKey(key);
    onError(null);
    try {
      await rpcCall('orgs.disconnect', { orgKey: key, projectId });
      setSpacesByOrg((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
      onRescanOrgs();
    } catch (err) {
      onError(err instanceof Error ? err.message : String(err));
    } finally {
      setRemovingOrgKey(null);
    }
  };

  return (
    <div className="d360-orgs-scroll">
      <ProjectScopeSummaryCard
        projectId={projectId}
        projectName={projectName}
        projectPath={projectPath}
        detectedSfDefaultOrg={binding?.detectedSfDefaultOrg}
        activeOrgKey={activeOrgKey}
        activeDataspace={activeDataspace}
      />

      {!activeOrgKey && !cliUnavailable && (
        <ChooseOrgCard detectedOrg={binding?.detectedSfDefaultOrg ?? null} orgs={orgs} onBindOrg={onBindOrg} />
      )}

      <div className="d360-card">
        <div className="d360-row-between" style={{ marginBottom: 14, flexWrap: 'wrap' }}>
          <div>
            <strong>Salesforce CLI Orgs (Zero-OAuth-App Auth)</strong>
            <div className="d360-meta-muted" style={{ marginTop: 2 }}>
              Uses <code>sf org login web</code> (no Connected App / ECA required). Session tokens stay strictly in
              server memory and call Connect REST APIs via native Node <code>fetch</code>, with automatic fallback to{' '}
              <code>sf api request rest</code>.
            </div>
            {cliStatus?.available && cliStatus.resolvedPath && (
              <div className="d360-meta-muted" style={{ fontSize: 11.5, marginTop: 4 }}>
                CLI detected: <code>{cliStatus.resolvedPath}</code>
              </div>
            )}
          </div>
          <button className="d360-btn" onClick={onRescanOrgs} disabled={orgsLoading}>
            {orgsLoading ? 'Scanning…' : cliUnavailable ? '↻ Re-check CLI' : '↻ Rescan Orgs'}
          </button>
        </div>

        <ConnectOrgForm
          projectId={projectId}
          disabled={cliUnavailable}
          rpcCall={rpcCall}
          onError={onError}
          onRescanOrgs={onRescanOrgs}
        />

        {cliUnavailable ? (
          <div className="d360-empty">
            <div>
              <strong>Salesforce CLI is not available</strong>
              {cliStatus?.error ? ` — ${cliStatus.error}` : '.'}
            </div>
            <div style={{ marginTop: 6, fontSize: 12 }}>
              Install <code>@salesforce/cli</code> (<code>npm install -g @salesforce/cli</code> or the OS installer) or
              set <strong>Salesforce CLI Executable</strong> in D360 Toolkit plugin settings, then click{' '}
              <strong>Re-check CLI</strong>.
            </div>
          </div>
        ) : (
          <ProjectOrgsTable
            orgs={orgs}
            binding={binding}
            activeOrgKey={activeOrgKey}
            activeOrgDataspaces={activeOrgDataspaces}
            spacesByOrg={spacesByOrg}
            loadingSpacesOrg={loadingSpacesOrg}
            removingOrgKey={removingOrgKey}
            refreshingOrgKey={refreshingOrgKey}
            projectName={projectName}
            onBindOrg={onBindOrg}
            onUnbindOrg={onUnbindOrg}
            onRefreshCredentials={onRefreshCredentials}
            onToggleProd={(org) => updateOrgPref(org, { isProdOverride: !org.isProd })}
            onApiVersionChange={(org, apiVersion) => updateOrgPref(org, { apiVersion })}
            loadApiVersions={loadApiVersionsForOrg}
            onDefaultDataspaceChange={(org, defaultDataspace) => updateOrgPref(org, { defaultDataspace })}
            onLoadSpaces={loadSpacesForOrg}
            onRemoveOrg={removeOrg}
          />
        )}
      </div>

      {(onToggleSystemObjects || onToggleUnmappedDmos) && (
        <div className="d360-card">
          <div className="d360-row-between" style={{ marginBottom: 10 }}>
            <div>
              <strong>Catalog &amp; Display Settings</strong>
              <div className="d360-meta-muted" style={{ marginTop: 2 }}>
                Control which Data 360 objects appear in Schema Explorer and SQL autocomplete.
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 12.5 }}>
            {onToggleSystemObjects && (
              <label className="d360-setting-row">
                <input
                  type="checkbox"
                  checked={showSystemObjects}
                  onChange={(e) => onToggleSystemObjects(e.target.checked)}
                  style={{ marginTop: 2 }}
                />
                <span>
                  <strong>Show system objects</strong>
                  <div className="d360-setting-desc">
                    Include Salesforce Data Cloud system-generated objects (such as <code>dg_*</code>,{' '}
                    <code>*_FRAGMENT*__dlm</code>, <code>*_DG_VALUE__dlm</code>, and <code>*_DG_ID__dlm</code>) in
                    Schema Explorer and SQL autocomplete. Hidden by default.
                  </div>
                </span>
              </label>
            )}
            {onToggleUnmappedDmos && (
              <label className="d360-setting-row">
                <input
                  type="checkbox"
                  checked={showUnmappedDmos}
                  onChange={(e) => onToggleUnmappedDmos(e.target.checked)}
                  style={{ marginTop: 2 }}
                />
                <span>
                  <strong>Show unmapped DMOs</strong>
                  <div className="d360-setting-desc">
                    Include Data Model Objects that are not currently mapped in the active Data Space.
                  </div>
                </span>
              </label>
            )}
          </div>
        </div>
      )}

      <AgentToolsCard />
    </div>
  );
}

function ProjectScopeSummaryCard({
  projectId,
  projectName,
  projectPath,
  detectedSfDefaultOrg,
  activeOrgKey,
  activeDataspace
}: {
  projectId: string;
  projectName: string;
  projectPath: string | null;
  detectedSfDefaultOrg?: string | null;
  activeOrgKey: string | null;
  activeDataspace: string | null;
}) {
  return (
    <div className="d360-card">
      <div className="d360-row-between" style={{ flexWrap: 'wrap' }}>
        <div>
          <strong>Project Scope: {projectName}</strong>
          <div className="d360-meta-muted" style={{ marginTop: 2 }}>
            {projectPath ? `Root: ${projectPath}` : `Project ID: ${projectId}`} ·{' '}
            {detectedSfDefaultOrg
              ? `Detected .sf/config.json target-org: ${detectedSfDefaultOrg}`
              : 'No local .sf/config.json target-org detected'}
          </div>
          {activeOrgKey && (
            <div style={{ fontSize: 12, marginTop: 6, display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
              <span className="d360-meta-muted">Active context:</span>
              <code>{activeOrgKey}</code>
              <span className="d360-crumb-sep">/</span>
              <span className={`d360-badge ${activeDataspace ? 'd360-badge-ds' : 'd360-badge-prod'}`}>
                {activeDataspace ?? 'Select Data Space'}
              </span>
            </div>
          )}
        </div>
        <span className="d360-badge d360-badge-std">Project-Level Plugin</span>
      </div>
    </div>
  );
}

function findOrg(orgs: readonly SfOrgSummary[], key: string | null): SfOrgSummary | null {
  if (!key) return null;
  return orgs.find((o) => o.alias === key || o.username === key) ?? null;
}

/**
 * Shown while the project has no bound org. The `.sf/config.json` target-org is only a suggestion:
 * the user must explicitly pick it (or any other org) for this project.
 */
function ChooseOrgCard({
  detectedOrg,
  orgs,
  onBindOrg
}: {
  detectedOrg: string | null;
  orgs: readonly SfOrgSummary[];
  onBindOrg: (orgKey: string) => void;
}) {
  const detected = findOrg(orgs, detectedOrg);
  return (
    <div className="d360-card d360-choose-org-card" data-testid="d360-choose-org">
      <strong>Choose a Salesforce org for this project</strong>
      <div className="d360-meta-muted" style={{ marginTop: 2 }}>
        Query Studio, Schema Map and Data Graphs unlock once an org is selected. Until then agent tools have no
        default org (an explicit org argument still works). One org can be used by several projects.
      </div>
      {detectedOrg && (
        <div className="d360-suggest-row">
          <span>
            Detected sf target-org <code>{detectedOrg}</code> in this project
            {!detected && ' — it is not authenticated in the Salesforce CLI yet; connect it below.'}
          </span>
          {detected && (
            <button
              type="button"
              className="d360-btn d360-btn-sm d360-btn-primary"
              onClick={() => onBindOrg(detectedOrg)}
            >
              Use {detectedOrg} for this project
            </button>
          )}
        </div>
      )}
      {!detectedOrg && (
        <div className="d360-meta-muted" style={{ marginTop: 8 }}>
          {orgs.length > 0
            ? 'Click "Use for Project" on an org below, or connect a new one.'
            : 'Connect an org below with sf org login web.'}
        </div>
      )}
    </div>
  );
}

function AgentToolsCard() {
  return (
    <div className="d360-card">
      <div className="d360-row-between" style={{ marginBottom: 12, flexWrap: 'wrap' }}>
        <div>
          <strong>Zana Agent MCP Tools &amp; <code>zcc d360</code> CLI</strong>
          <div className="d360-meta-muted" style={{ marginTop: 2 }}>
            All agent tools are strictly read-only, validate Data Space context first, and automatically resolve this
            project&apos;s active org &amp; Data Space.
          </div>
        </div>
        <span className="d360-badge d360-badge-rt">Read-Only · Data-Space-Aware</span>
      </div>
      <div className="d360-tool-grid">
        {AGENT_TOOLS.map((t) => (
          <div key={t.name} className="d360-tool-item">
            <div className="d360-tool-name">{t.name}</div>
            <div className="d360-tool-desc">{t.desc}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function OrgPrefsControls({ org, isActive, onToggleProd, onApiVersionChange, loadApiVersions }: {
  org: SfOrgSummary;
  isActive: boolean;
  onToggleProd: (org: SfOrgSummary) => Promise<void>;
  onApiVersionChange: (org: SfOrgSummary, version: string | null) => Promise<void>;
  loadApiVersions: (org: SfOrgSummary) => Promise<string[]>;
}) {
  return (
    <>
      <td>
        <button
          className={`d360-badge ${org.isProd ? 'd360-badge-prod' : 'd360-badge-std'}`}
          style={{ cursor: 'pointer' }}
          title="Click to toggle Production warning tag"
          onClick={() => void onToggleProd(org)}
        >
          {org.isProd ? 'PROD' : org.environment.toUpperCase()}
        </button>
      </td>
      <td>
        <span className={`d360-badge ${org.transportMode === 'sf-cli-rest' ? 'd360-badge-muted' : 'd360-badge-rt'}`}>
          {org.transportMode === 'sf-cli-rest' ? 'sf api rest fallback' : 'Token + Native Fetch'}
        </span>
      </td>
      <td>
        <ApiVersionSelect
          org={org}
          isActive={isActive}
          loadApiVersions={loadApiVersions}
          onApiVersionChange={onApiVersionChange}
        />
      </td>
    </>
  );
}

/** `<select>` value meaning "follow the org's latest supported version" (sent to the server as `null`). */
const AUTO_API_VERSION_VALUE = 'auto';

/** Orgs whose CLI auth is known-broken are skipped so the table doesn't fire failing discovery calls. */
function canDiscoverApiVersions(org: SfOrgSummary): boolean {
  return !org.connectedStatus || org.connectedStatus === 'Connected';
}

/**
 * API Version picker: "Latest" (auto, the default) plus the org's 5 most recent supported versions.
 * Reuses prefetched discovery for the active org and discovers inactive orgs lazily when the
 * picker is focused or opened, avoiding N concurrent Salesforce requests on table mount.
 */
function ApiVersionSelect({ org, isActive, loadApiVersions, onApiVersionChange }: {
  org: SfOrgSummary;
  isActive: boolean;
  loadApiVersions: (org: SfOrgSummary) => Promise<string[]>;
  onApiVersionChange: (org: SfOrgSummary, version: string | null) => Promise<void>;
}) {
  const [versions, setVersions] = useState<string[]>([]);
  const orgKey = org.alias ?? org.username;
  const discoverable = canDiscoverApiVersions(org);
  const requestedOrgRef = useRef<string | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    requestedOrgRef.current = null;
    setVersions([]);
  }, [orgKey]);

  const discoverVersions = useCallback(() => {
    if (!discoverable || requestedOrgRef.current === orgKey) return;
    requestedOrgRef.current = orgKey;
    loadApiVersions(org)
      .then((list) => {
        if (mountedRef.current && requestedOrgRef.current === orgKey) {
          setVersions(Array.isArray(list) ? list : []);
        }
      })
      .catch(() => {
        // loadApiVersions reports errors itself; keep the fallback options.
      });
  }, [discoverable, orgKey, org, loadApiVersions]);

  useEffect(() => {
    if (isActive && discoverable) {
      discoverVersions();
    }
  }, [isActive, discoverable, orgKey]);

  const pinned = Boolean(org.hasExplicitApiVersion);
  const latest = versions[0] ?? (pinned ? null : org.apiVersion);
  const options = versions.includes(org.apiVersion) ? versions : [...versions, org.apiVersion];

  return (
    <select
      className="d360-input"
      aria-label={`API version for ${orgKey}`}
      value={pinned ? org.apiVersion : AUTO_API_VERSION_VALUE}
      onFocus={discoverVersions}
      onPointerDown={discoverVersions}
      onMouseDown={discoverVersions}
      onChange={(e) => {
        const next = e.target.value;
        void onApiVersionChange(org, next === AUTO_API_VERSION_VALUE ? null : next);
      }}
    >
      <option value={AUTO_API_VERSION_VALUE}>{latest ? `Latest (${latest})` : 'Latest'}</option>
      {options.map((v) => (
        <option key={v} value={v}>
          {v}
        </option>
      ))}
    </select>
  );
}

function DefaultDataspaceCell({
  org,
  orgKey,
  spaces,
  loading,
  rememberedSpace,
  onDefaultDataspaceChange,
  onLoadSpaces
}: {
  org: SfOrgSummary;
  orgKey: string;
  spaces: DataSpaceInfo[] | null;
  loading: boolean;
  rememberedSpace?: string;
  onDefaultDataspaceChange: (org: SfOrgSummary, dataspace: string | null) => Promise<void>;
  onLoadSpaces: (org: SfOrgSummary) => Promise<void>;
}) {
  const hasSpaces = Boolean(spaces && spaces.length > 0);
  const currentDefault = org.hasExplicitDefaultDataspace ? org.defaultDataspace : '';

  return (
    <td>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        {hasSpaces ? (
          <select
            className="d360-input"
            aria-label={`Default Data Space for ${orgKey}`}
            value={currentDefault}
            onChange={(e) => {
              void onDefaultDataspaceChange(org, e.target.value || null);
            }}
          >
            <option value="">Ask on multi-space org…</option>
            {spaces!.map((ds) => (
              <option key={ds.name} value={ds.name}>
                {ds.label} ({ds.name})
              </option>
            ))}
            {currentDefault && !spaces!.some((s) => s.name === currentDefault) && (
              <option value={currentDefault}>{currentDefault}</option>
            )}
          </select>
        ) : (
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <span className={`d360-badge ${org.hasExplicitDefaultDataspace ? 'd360-badge-ds' : 'd360-badge-muted'}`}>
              {org.hasExplicitDefaultDataspace ? org.defaultDataspace : 'auto / ask'}
            </span>
            <button
              type="button"
              className="d360-btn d360-btn-sm"
              disabled={loading}
              onClick={() => void onLoadSpaces(org)}
            >
              {loading ? 'Loading…' : 'Load spaces…'}
            </button>
          </div>
        )}
        {rememberedSpace && (
          <span className="d360-meta-muted" style={{ fontSize: 11 }}>
            Project remembered: <code>{rememberedSpace}</code>
          </span>
        )}
      </div>
    </td>
  );
}

function ProjectOrgRow({
  org,
  binding,
  activeOrgKey,
  activeOrgDataspaces,
  loadedSpaces,
  loadingSpaces,
  removing,
  refreshing,
  projectName,
  onBindOrg,
  onUnbindOrg,
  onRefreshCredentials,
  onToggleProd,
  onApiVersionChange,
  loadApiVersions,
  onDefaultDataspaceChange,
  onLoadSpaces,
  onRemoveOrg
}: {
  org: SfOrgSummary;
  binding: ProjectOrgBinding | null;
  activeOrgKey: string | null;
  activeOrgDataspaces: DataSpaceInfo[];
  loadedSpaces: DataSpaceInfo[] | undefined;
  loadingSpaces: boolean;
  removing: boolean;
  refreshing: boolean;
  projectName: string;
  onBindOrg: (orgKey: string, dataspace?: string | null) => void;
  onUnbindOrg?: () => void;
  onRefreshCredentials?: (orgKey: string) => void;
  onToggleProd: (org: SfOrgSummary) => Promise<void>;
  onApiVersionChange: (org: SfOrgSummary, version: string | null) => Promise<void>;
  loadApiVersions: (org: SfOrgSummary) => Promise<string[]>;
  onDefaultDataspaceChange: (org: SfOrgSummary, dataspace: string | null) => Promise<void>;
  onLoadSpaces: (org: SfOrgSummary) => Promise<void>;
  onRemoveOrg: (org: SfOrgSummary) => Promise<void>;
}) {
  const key = org.alias ?? org.username;
  const isActive =
    activeOrgKey === key ||
    activeOrgKey === org.username ||
    binding?.orgKey === key ||
    binding?.orgKey === org.username;
  const availableSpaces = loadedSpaces ?? (isActive && activeOrgDataspaces.length > 0 ? activeOrgDataspaces : null);
  const rememberedSpace = binding?.dataspaceByOrg?.[key] ?? binding?.dataspaceByOrg?.[org.username];
  const otherProjects = org.usedByProjects ?? [];
  const affectedProjects = [...(isActive ? [projectName] : []), ...otherProjects.map((p) => p.name)];
  // Refresh the active row by the key the project is actually bound with (alias *or* username), so an
  // identity change rebinds a username-bound project instead of repointing the shared alias.
  const refreshKey = isActive && binding?.orgKey && (binding.orgKey === key || binding.orgKey === org.username)
    ? binding.orgKey
    : key;

  return (
    <tr>
      <td>
        <strong>{org.alias ?? org.username}</strong>
        {org.alias && <div className="d360-meta-muted" style={{ fontSize: 11 }}>{org.username}</div>}
        {otherProjects.length > 0 && (
          <div className="d360-meta-muted d360-used-by" style={{ fontSize: 11 }}>
            Also used by: {otherProjects.map((p) => p.name).join(', ')}
          </div>
        )}
      </td>
      <OrgPrefsControls
        org={org}
        isActive={isActive}
        onToggleProd={onToggleProd}
        onApiVersionChange={onApiVersionChange}
        loadApiVersions={loadApiVersions}
      />
      <DefaultDataspaceCell
        org={org}
        orgKey={key}
        spaces={availableSpaces}
        loading={loadingSpaces}
        rememberedSpace={rememberedSpace}
        onDefaultDataspaceChange={onDefaultDataspaceChange}
        onLoadSpaces={onLoadSpaces}
      />
      <td>
        <ProjectBindingActions
          orgKey={key}
          isActive={isActive}
          disabled={removing}
          onBind={() => onBindOrg(key)}
          onUnbind={onUnbindOrg}
        />
      </td>
      <td>
        <OrgConnectionActions
          orgKey={key}
          removing={removing}
          refreshing={refreshing}
          affectedProjects={affectedProjects}
          onRefreshCredentials={onRefreshCredentials ? () => onRefreshCredentials(refreshKey) : undefined}
          onRemove={() => void onRemoveOrg(org)}
          onUnbindInstead={isActive ? onUnbindOrg : undefined}
        />
      </td>
    </tr>
  );
}

const INLINE_ACTIONS_STYLE = { display: 'inline-flex', gap: 4, alignItems: 'center', flexWrap: 'wrap' } as const;

/** "Active for Project" + Unbind for the bound org, "Use for Project" for every other org. */
function ProjectBindingActions({
  orgKey,
  isActive,
  disabled,
  onBind,
  onUnbind
}: {
  orgKey: string;
  isActive: boolean;
  disabled: boolean;
  onBind: () => void;
  onUnbind?: () => void;
}) {
  if (!isActive) {
    return (
      <button className="d360-btn d360-btn-sm" disabled={disabled} onClick={onBind}>
        Use for Project
      </button>
    );
  }
  return (
    <div style={INLINE_ACTIONS_STYLE}>
      <span className="d360-badge d360-badge-rt">Active for Project</span>
      {onUnbind && (
        <button
          type="button"
          className="d360-btn d360-btn-sm"
          aria-label={`Unbind ${orgKey} from project`}
          title="Stop using this org in this project. The Salesforce CLI login stays available to other projects."
          disabled={disabled}
          onClick={onUnbind}
        >
          Unbind
        </button>
      )}
    </div>
  );
}

/** Refresh credentials + Remove (sf org logout), with a confirm step that lists every affected project. */
function OrgConnectionActions({
  orgKey,
  removing,
  refreshing,
  affectedProjects,
  onRefreshCredentials,
  onRemove,
  onUnbindInstead
}: {
  orgKey: string;
  removing: boolean;
  refreshing: boolean;
  affectedProjects: readonly string[];
  onRefreshCredentials?: () => void;
  onRemove: () => void;
  onUnbindInstead?: () => void;
}) {
  const [confirmingRemove, setConfirmingRemove] = useState(false);
  if (confirmingRemove) {
    return (
      <RemoveOrgConfirm
        orgKey={orgKey}
        removing={removing}
        affectedProjects={affectedProjects}
        onConfirm={() => {
          setConfirmingRemove(false);
          onRemove();
        }}
        onUnbindInstead={
          onUnbindInstead
            ? () => {
                setConfirmingRemove(false);
                onUnbindInstead();
              }
            : undefined
        }
        onCancel={() => setConfirmingRemove(false)}
      />
    );
  }
  return (
    <OrgConnectionButtons
      orgKey={orgKey}
      removing={removing}
      refreshing={refreshing}
      onRefreshCredentials={onRefreshCredentials}
      onStartRemove={() => setConfirmingRemove(true)}
    />
  );
}

/** Default (non-confirming) row actions: Refresh credentials and the first Remove click. */
function OrgConnectionButtons({
  orgKey,
  removing,
  refreshing,
  onRefreshCredentials,
  onStartRemove
}: {
  orgKey: string;
  removing: boolean;
  refreshing: boolean;
  onRefreshCredentials?: () => void;
  onStartRemove: () => void;
}) {
  return (
    <div style={INLINE_ACTIONS_STYLE}>
      {onRefreshCredentials && (
        <button
          type="button"
          className="d360-btn d360-btn-sm"
          aria-label={`Refresh credentials for ${orgKey}`}
          title="Get a fresh session. Opens a browser login only if the saved login no longer works."
          disabled={removing || refreshing}
          onClick={onRefreshCredentials}
        >
          {refreshing ? 'Waiting for browser login…' : '↻ Refresh credentials'}
        </button>
      )}
      <button
        type="button"
        className="d360-btn d360-btn-sm d360-btn-danger"
        aria-label={`Remove ${orgKey}`}
        title={`Disconnect ${orgKey} from Salesforce CLI (sf org logout)`}
        disabled={removing}
        onClick={onStartRemove}
      >
        {removing ? 'Removing…' : 'Remove'}
      </button>
    </div>
  );
}

function RemoveOrgConfirm({
  orgKey,
  removing,
  affectedProjects,
  onConfirm,
  onUnbindInstead,
  onCancel
}: {
  orgKey: string;
  removing: boolean;
  affectedProjects: readonly string[];
  onConfirm: () => void;
  onUnbindInstead?: () => void;
  onCancel: () => void;
}) {
  return (
    <div className="d360-remove-confirm">
      <span className="d360-meta-muted" style={{ fontSize: 11 }}>
        {affectedProjects.length > 0
          ? `Logs out of sf CLI and breaks: ${affectedProjects.join(', ')}.`
          : 'Logs out of sf CLI.'}
      </span>
      <div style={INLINE_ACTIONS_STYLE}>
        <button
          type="button"
          className="d360-btn d360-btn-sm d360-btn-danger"
          aria-label={`Confirm remove ${orgKey}`}
          disabled={removing}
          onClick={onConfirm}
        >
          {removing ? 'Removing…' : 'Confirm'}
        </button>
        {onUnbindInstead && (
          <button type="button" className="d360-btn d360-btn-sm" disabled={removing} onClick={onUnbindInstead}>
            Just unbind this project
          </button>
        )}
        <button type="button" className="d360-btn d360-btn-sm" disabled={removing} onClick={onCancel}>
          Cancel
        </button>
      </div>
    </div>
  );
}

function ProjectOrgsTable({
  orgs,
  binding,
  activeOrgKey,
  activeOrgDataspaces,
  spacesByOrg,
  loadingSpacesOrg,
  removingOrgKey,
  refreshingOrgKey,
  projectName,
  onBindOrg,
  onUnbindOrg,
  onRefreshCredentials,
  onToggleProd,
  onApiVersionChange,
  loadApiVersions,
  onDefaultDataspaceChange,
  onLoadSpaces,
  onRemoveOrg
}: {
  orgs: SfOrgSummary[];
  binding: ProjectOrgBinding | null;
  activeOrgKey: string | null;
  activeOrgDataspaces: DataSpaceInfo[];
  spacesByOrg: Record<string, DataSpaceInfo[]>;
  loadingSpacesOrg: string | null;
  removingOrgKey: string | null;
  refreshingOrgKey: string | null;
  projectName: string;
  onBindOrg: (orgKey: string, dataspace?: string | null) => void;
  onUnbindOrg?: () => void;
  onRefreshCredentials?: (orgKey: string) => void;
  onToggleProd: (org: SfOrgSummary) => Promise<void>;
  onApiVersionChange: (org: SfOrgSummary, version: string | null) => Promise<void>;
  loadApiVersions: (org: SfOrgSummary) => Promise<string[]>;
  onDefaultDataspaceChange: (org: SfOrgSummary, dataspace: string | null) => Promise<void>;
  onLoadSpaces: (org: SfOrgSummary) => Promise<void>;
  onRemoveOrg: (org: SfOrgSummary) => Promise<void>;
}) {
  if (orgs.length === 0) {
    return (
      <div className="d360-empty">
        No authenticated Salesforce CLI orgs found. Install <code>@salesforce/cli</code> and click{' '}
        <strong>Connect Org</strong> above.
      </div>
    );
  }
  return (
    <table className="d360-table d360-org-table">
      <thead>
        <tr>
          <th>Alias / Username</th>
          <th>Environment</th>
          <th>Transport</th>
          <th>API Version</th>
          <th>Default Data Space</th>
          <th>Project Default</th>
          <th>Connection</th>
        </tr>
      </thead>
      <tbody>
        {orgs.map((org) => {
          const key = org.alias ?? org.username;
          return (
            <ProjectOrgRow
              key={org.username}
              org={org}
              binding={binding}
              activeOrgKey={activeOrgKey}
              activeOrgDataspaces={activeOrgDataspaces}
              loadedSpaces={spacesByOrg[key]}
              loadingSpaces={loadingSpacesOrg === key}
              removing={removingOrgKey === key}
              refreshing={refreshingOrgKey === key || refreshingOrgKey === org.username}
              projectName={projectName}
              onBindOrg={onBindOrg}
              onUnbindOrg={onUnbindOrg}
              onRefreshCredentials={onRefreshCredentials}
              onToggleProd={onToggleProd}
              onApiVersionChange={onApiVersionChange}
              loadApiVersions={loadApiVersions}
              onDefaultDataspaceChange={onDefaultDataspaceChange}
              onLoadSpaces={onLoadSpaces}
              onRemoveOrg={onRemoveOrg}
            />
          );
        })}
      </tbody>
    </table>
  );
}

function ConnectOrgForm({ projectId, disabled, rpcCall, onError, onRescanOrgs }: {
  projectId: string;
  disabled?: boolean;
  rpcCall: ProjectOrgViewProps['rpcCall'];
  onError: ProjectOrgViewProps['onError'];
  onRescanOrgs: () => void;
}) {
  const [preset, setPreset] = useState<OrgLoginPreset>('production');
  const [loginAlias, setLoginAlias] = useState('');
  const [loginUrl, setLoginUrl] = useState(PROD_LOGIN_URL);
  const [connecting, setConnecting] = useState(false);

  const handleSelectPreset = (nextPreset: OrgLoginPreset) => {
    setPreset(nextPreset);
    onError(null);
    if (nextPreset === 'production') {
      setLoginUrl(PROD_LOGIN_URL);
      return;
    }
    if (nextPreset === 'sandbox') {
      setLoginUrl(SANDBOX_LOGIN_URL);
      return;
    }
    if (inferPresetFromUrl(loginUrl) !== null) {
      setLoginUrl('');
    }
  };

  const handleUrlChange = (value: string) => {
    setLoginUrl(value);
    const matched = inferPresetFromUrl(value);
    if (matched) {
      setPreset(matched);
    } else if (value.trim()) {
      setPreset('custom');
    }
  };

  const handleConnect = async () => {
    const trimmedUrl = loginUrl.trim();
    if (preset === 'custom' && !trimmedUrl) {
      onError('Enter a Custom Domain instance URL (e.g. https://your-domain.my.salesforce.com).');
      return;
    }
    const resolvedUrl = trimmedUrl ? normalizeLoginUrl(trimmedUrl) : undefined;
    setConnecting(true);
    onError(null);
    try {
      await rpcCall('orgs.connect', {
        alias: loginAlias.trim() || undefined,
        instanceUrl: resolvedUrl,
        projectId
      });
      setLoginAlias('');
      setPreset('production');
      setLoginUrl(PROD_LOGIN_URL);
      onRescanOrgs();
    } catch (err) {
      onError(err instanceof Error ? err.message : String(err));
    } finally {
      setConnecting(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 14 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <span className="d360-section-label">Org Preset</span>
        <div className="d360-pills" role="group" aria-label="Org environment presets">
          {ORG_LOGIN_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              className={`d360-pill ${preset === p.id ? 'active' : ''}`}
              aria-pressed={preset === p.id}
              title={p.title}
              disabled={disabled || connecting}
              onClick={() => handleSelectPreset(p.id)}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <input
          className="d360-input"
          value={loginAlias}
          disabled={disabled || connecting}
          onChange={(e) => setLoginAlias(e.target.value)}
          placeholder="Org alias (optional, e.g. d360-uat)"
        />
        <input
          className="d360-input"
          aria-label="Instance URL"
          style={{ flex: 1, minWidth: 220 }}
          value={loginUrl}
          disabled={disabled || connecting}
          onChange={(e) => handleUrlChange(e.target.value)}
          placeholder={
            preset === 'custom'
              ? 'Custom Domain Instance URL (e.g. https://acme.my.salesforce.com)'
              : 'Instance URL (e.g. https://login.salesforce.com or https://test.salesforce.com)'
          }
        />
        <button className="d360-btn d360-btn-primary" onClick={() => void handleConnect()} disabled={disabled || connecting}>
          {connecting ? 'Waiting for Browser Login…' : '+ Connect Org (sf org login web)'}
        </button>
      </div>
    </div>
  );
}
