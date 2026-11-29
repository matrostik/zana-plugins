import { describe, expect, it } from 'vitest';
import { D360Toolkit } from '../server/d360-toolkit.ts';
import type { ConnectRequest, ConnectResponse, SfTransport } from '../server/sf-transport.ts';
import { WorkbenchStore } from '../server/workbench-store.ts';
import type { SfOrgSummary } from '../shared/types.ts';
import { createMemoryPluginDb } from './fake-host.ts';

const SERVICES_DATA = [
  { label: "Winter '25", url: '/services/data/v62.0', version: '62.0' },
  { label: "Spring '25", url: '/services/data/v63.0', version: '63.0' },
  { label: "Summer '25", url: '/services/data/v64.0', version: '64.0' },
  { label: "Winter '26", url: '/services/data/v65.0', version: '65.0' },
  { label: "Spring '26", url: '/services/data/v66.0', version: '66.0' },
  { label: "Summer '26", url: '/services/data/v67.0', version: '67.0' }
];

const ORG: SfOrgSummary = {
  alias: 'uat',
  username: 'dev@uat.example.com',
  environment: 'sandbox',
  isProd: false,
  apiVersion: 'v65.0',
  defaultDataspace: 'default',
  transportMode: 'native-fetch'
};

type Handler = (req: ConnectRequest) => unknown;

function ok(data: unknown): ConnectResponse {
  return { status: 200, data, latencyMs: 1, byteLength: 1, transportMode: 'native-fetch' };
}

function createTransport(handler: Handler) {
  const calls: ConnectRequest[] = [];
  const transport: SfTransport = {
    listOrgs: async () => [ORG],
    loginOrg: async () => [ORG],
    logoutOrg: async () => [],
    async request<T>(_org: string, req: ConnectRequest): Promise<ConnectResponse<T>> {
      calls.push(req);
      return ok(handler(req)) as ConnectResponse<T>;
    },
    detectProjectDefaultOrg: () => null,
    clearSessionCache: () => {}
  };
  return { transport, calls };
}

/** Answers `/services/data` and records the versioned path used for data-space discovery. */
function servicesDataHandler(versions: unknown = SERVICES_DATA): Handler {
  return (req) => {
    if (req.path === '/services/data') return versions;
    if (req.path.endsWith('/ssot/data-spaces')) return { dataSpaces: [{ name: 'default' }] };
    throw new Error(`Unexpected path ${req.path}`);
  };
}

function setup(handler: Handler, options: { now?: () => number } = {}) {
  const logs: string[] = [];
  const { transport, calls } = createTransport(handler);
  const store = new WorkbenchStore(createMemoryPluginDb());
  const toolkit = new D360Toolkit({
    transport,
    store,
    now: options.now,
    logger: { debug: () => {}, info: () => {}, warn: (m: string) => logs.push(m), error: () => {} }
  });
  return { toolkit, store, calls, logs };
}

const versionedPaths = (calls: ConnectRequest[]) =>
  calls.filter((c) => c.path.endsWith('/ssot/data-spaces')).map((c) => c.path);

describe('API version discovery', () => {
  it('lists the 5 newest org-supported versions, newest first', async () => {
    const { toolkit } = setup(servicesDataHandler());
    await expect(toolkit.listApiVersions('uat')).resolves.toEqual(['v67.0', 'v66.0', 'v65.0', 'v64.0', 'v63.0']);
  });

  it('uses the latest version for requests when the org has no explicit pin', async () => {
    const { toolkit, calls } = setup(servicesDataHandler());
    await toolkit.listDataSpaces('uat');
    expect(versionedPaths(calls)).toEqual(['/services/data/v67.0/ssot/data-spaces']);
  });

  it('honours an explicit pin and does not discover versions for it', async () => {
    const { toolkit, calls } = setup(servicesDataHandler());
    toolkit.setOrgPrefs({ orgKey: 'uat', apiVersion: 'v64.0' });
    await toolkit.listDataSpaces('uat');
    expect(versionedPaths(calls)).toEqual(['/services/data/v64.0/ssot/data-spaces']);
    expect(calls.some((c) => c.path === '/services/data')).toBe(false);
  });

  it('does not pin a version when only other prefs change', async () => {
    const { toolkit } = setup(servicesDataHandler());
    const prefs = toolkit.setOrgPrefs({ orgKey: 'uat', isProdOverride: true });
    expect(prefs.hasExplicitApiVersion).toBe(false);
    await toolkit.listApiVersions('uat');
    expect(toolkit.getApiVersion('uat')).toBe('v67.0');
  });

  it.each([null, 'auto'])('unpins the version when apiVersion is %s', async (reset) => {
    const { toolkit, calls } = setup(servicesDataHandler());
    toolkit.setOrgPrefs({ orgKey: 'uat', apiVersion: 'v64.0' });
    expect(toolkit.setOrgPrefs({ orgKey: 'uat', apiVersion: reset }).hasExplicitApiVersion).toBe(false);
    await toolkit.listDataSpaces('uat');
    expect(versionedPaths(calls)).toEqual(['/services/data/v67.0/ssot/data-spaces']);
  });

  it('rejects malformed versions', () => {
    const { toolkit } = setup(servicesDataHandler());
    expect(() => toolkit.setOrgPrefs({ orgKey: 'uat', apiVersion: 'v66' })).toThrow(/Invalid Salesforce API version/);
  });

  it('falls back to the default version and logs when discovery fails', async () => {
    const { toolkit, calls, logs } = setup((req) => {
      if (req.path === '/services/data') throw new Error('boom');
      return { dataSpaces: [{ name: 'default' }] };
    });
    await expect(toolkit.listApiVersions('uat')).resolves.toEqual([]);
    await toolkit.listDataSpaces('uat');
    expect(versionedPaths(calls)).toEqual(['/services/data/v65.0/ssot/data-spaces']);
    expect(logs).toContainEqual(expect.stringMatching(/uat.*boom/));
  });

  it('falls back to the default version when the response is not a version list', async () => {
    const { toolkit, calls } = setup(servicesDataHandler({ unexpected: true }));
    await toolkit.listDataSpaces('uat');
    expect(versionedPaths(calls)).toEqual(['/services/data/v65.0/ssot/data-spaces']);
  });

  it('caches discovery, de-dupes concurrent lookups, and refreshes on request', async () => {
    const { toolkit, calls } = setup(servicesDataHandler());
    const discoveryCalls = () => calls.filter((c) => c.path === '/services/data').length;
    await Promise.all([toolkit.listApiVersions('uat'), toolkit.listApiVersions('uat')]);
    await toolkit.listApiVersions('uat');
    expect(discoveryCalls()).toBe(1);
    await toolkit.listApiVersions('uat', { refresh: true });
    expect(discoveryCalls()).toBe(2);
  });

  it('retries failed discovery after the short failure TTL', async () => {
    let clock = 0;
    let fail = true;
    const { toolkit } = setup(
      (req) => {
        if (fail) throw new Error('offline');
        return servicesDataHandler()(req);
      },
      { now: () => clock }
    );
    await expect(toolkit.listApiVersions('uat')).resolves.toEqual([]);
    fail = false;
    await expect(toolkit.listApiVersions('uat')).resolves.toEqual([]);
    clock += 61 * 1000;
    await expect(toolkit.listApiVersions('uat')).resolves.toHaveLength(5);
  });

  it('reports the cached latest version in listOrgs and clears it on disconnect', async () => {
    const { toolkit } = setup(servicesDataHandler());
    expect((await toolkit.listOrgs())[0]).toMatchObject({ apiVersion: 'v65.0', hasExplicitApiVersion: false });
    await toolkit.listApiVersions('uat');
    expect((await toolkit.listOrgs())[0]).toMatchObject({ apiVersion: 'v67.0', hasExplicitApiVersion: false });
    toolkit.setOrgPrefs({ orgKey: 'uat', apiVersion: 'v63.0' });
    expect((await toolkit.listOrgs())[0]).toMatchObject({ apiVersion: 'v63.0', hasExplicitApiVersion: true });

    await toolkit.disconnectOrg({ orgKey: 'uat' });
    expect(toolkit.getApiVersion('uat')).toBe('v65.0');
  });

  it("warms the project org's versions when listing orgs for a project", async () => {
    const { toolkit, store } = setup(servicesDataHandler());
    store.saveProjectBinding({ projectId: 'p1', orgKey: 'uat', dataspace: 'default' });
    expect((await toolkit.listOrgs('p1'))[0].apiVersion).toBe('v67.0');
  });
});

describe('org_prefs api_version_set migration', () => {
  it('keeps non-default legacy versions pinned and moves legacy v65.0 rows to auto', () => {
    const db = createMemoryPluginDb();
    new WorkbenchStore(db);
    // Rewind to the pre-discovery schema: drop the flag column and forget its migrations.
    db.runScript(`
      ALTER TABLE org_prefs DROP COLUMN api_version_set;
      DELETE FROM _migrations WHERE statement LIKE '%api_version_set%';
      INSERT INTO org_prefs (org_key, api_version, default_dataspace, is_prod_override)
        VALUES ('legacy-default', 'v65.0', 'default', NULL), ('legacy-pinned', 'v66.0', 'default', NULL);
    `);

    const prefs = new WorkbenchStore(db).listAllOrgPrefs();
    expect(prefs.get('legacy-default')?.hasExplicitApiVersion).toBe(false);
    expect(prefs.get('legacy-pinned')).toMatchObject({ apiVersion: 'v66.0', hasExplicitApiVersion: true });
  });
});
