import { describe, expect, it, vi } from 'vitest';
import createPlugin from '../../server.ts';
import type { ConnectRequest, ConnectResponse, SfTransport } from '../server/sf-transport.ts';
import type {
  CatalogSectionResult,
  DataGraphQueryResult,
  DataGraphSummary,
  DataSpaceInfo,
  ProjectWorkbenchState,
  SchemaCatalog,
  SfOrgSummary,
  SqlExecutionResult
} from '../shared/types.ts';
import { createFakeHost } from './fake-host.ts';

function createFakeTransport(
  handler: (orgKey: string, req: ConnectRequest) => ConnectResponse | Promise<ConnectResponse>,
  options: { detectedOrg?: string | null; orgs?: SfOrgSummary[] } = {}
): SfTransport & { calls: Array<{ orgKey: string; req: ConnectRequest }>; cleared: boolean } {
  const calls: Array<{ orgKey: string; req: ConnectRequest }> = [];
  const defaultOrgs: SfOrgSummary[] = options.orgs ?? [
    {
      alias: 'd360-uat',
      username: 'dev@uat.example.com',
      instanceUrl: 'https://acme--uat.sandbox.my.salesforce.com',
      isDefaultUsername: true,
      isScratch: false,
      isSandbox: true,
      isDevHub: false,
      environment: 'sandbox',
      isProd: false,
      apiVersion: 'v65.0',
      defaultDataspace: 'default',
      transportMode: 'native-fetch'
    },
    {
      alias: 'd360-prod',
      username: 'ops@prod.example.com',
      instanceUrl: 'https://acme.my.salesforce.com',
      isDefaultUsername: false,
      isScratch: false,
      isSandbox: false,
      isDevHub: false,
      environment: 'prod',
      isProd: true,
      apiVersion: 'v65.0',
      defaultDataspace: 'default',
      transportMode: 'native-fetch'
    }
  ];

  const transport = {
    calls,
    cleared: false,
    async listOrgs() {
      return defaultOrgs;
    },
    async loginOrg() {
      return defaultOrgs;
    },
    async logoutOrg({ orgKey }: { orgKey: string }) {
      const idx = defaultOrgs.findIndex((o) => o.alias === orgKey || o.username === orgKey);
      if (idx >= 0) defaultOrgs.splice(idx, 1);
      return defaultOrgs;
    },
    async request<T = unknown>(orgKey: string, req: ConnectRequest): Promise<ConnectResponse<T>> {
      calls.push({ orgKey, req });
      return (await handler(orgKey, req)) as ConnectResponse<T>;
    },
    detectProjectDefaultOrg(projectPath: string | null) {
      return projectPath ? (options.detectedOrg ?? 'd360-uat') : null;
    },
    clearSessionCache() {
      transport.cleared = true;
    }
  };
  return transport;
}

function ok<T>(data: T, byteLength = 512, latencyMs = 25): ConnectResponse<T> {
  return { status: 200, data, byteLength, latencyMs, transportMode: 'native-fetch' };
}

describe('D360Toolkit + WorkbenchStore + RPC + Agent Tools + CLI', () => {
  it.each([
    ['workbench.saveTab', { title: 'Query.sql', sql: 'SELECT 1' }],
    ['workbench.saveQuery', { title: 'Query', sql: 'SELECT 1' }],
    ['graphs.presets.save', { name: 'Graph', graphEntityName: 'Graph', mode: 'id' }]
  ] as const)('scopes %s updates to the owning project', async (method, fields) => {
    const host = createFakeHost();
    await createPlugin(host.zcc, { transport: createFakeTransport(() => ok(null)) });
    const record = await host.callRpc<{ id: string }>(method, { ...fields, projectId: 'owner' });
    await expect(host.callRpc(method, { ...fields, id: record.id, projectId: 'owner' })).resolves.toMatchObject({ id: record.id });
    await expect(host.callRpc(method, { ...fields, id: record.id, projectId: 'other' })).rejects.toThrow(/another project/i);
  });

  it('logs project lookup failures with the project ID', async () => {
    const host = createFakeHost();
    vi.spyOn(host.zcc.sdk.projects, 'list').mockRejectedValueOnce(new Error('Host unavailable'));
    await createPlugin(host.zcc, { transport: createFakeTransport(() => ok(null)) });
    await host.callRpc('workbench.load', { projectId: 'missing-project' });
    expect(host.logs).toContainEqual({ level: 'warn', message: expect.stringMatching(/missing-project.*Host unavailable/) });
  });

  it('cancels agent query on deadline/poll limit and keeps a single history entry when UI polling finishes later', async () => {
    const host = createFakeHost({ projects: [{ id: 'proj-sql', name: 'SQL', path: '/repos/sql' }] });
    let finished = false;
    const deletedPaths: string[] = [];
    const transport = createFakeTransport((_org, req) => {
      if (req.path.includes('/ssot/data-spaces')) {
        return ok({ dataSpaces: [{ name: 'default', label: 'Default' }] });
      }
      if (req.method === 'DELETE') {
        deletedPaths.push(req.path);
        return ok(null);
      }
      return ok({
        queryId: 'slow-query',
        status: { completionStatus: finished ? 'FINISHED' : 'RUNNING', rowCount: finished ? 12 : 0 }
      });
    });
    await createPlugin(host.zcc, { transport, sleep: async () => {} });
    const loadHistory = async () => (await host.callRpc<ProjectWorkbenchState>('workbench.load', { projectId: 'proj-sql' })).history;

    // 1. UI submit stays RUNNING and concurrent status polls update the single history entry cleanly.
    await expect(
      host.callRpc('sql.submit', { orgKey: 'd360-uat', sql: 'SELECT 1', projectId: 'proj-sql' })
    ).resolves.toMatchObject({ status: 'RUNNING' });
    expect(await loadHistory()).toMatchObject([{ sql: 'SELECT 1', status: 'RUNNING' }]);
    finished = true;
    const poll = () => host.callRpc('sql.status', { orgKey: 'd360-uat', queryId: 'slow-query' });
    await Promise.all([poll(), poll()]);
    expect(await loadHistory()).toMatchObject([{ sql: 'SELECT 1', status: 'FINISHED', rowCount: 12 }]);

    // 2. Agent execution hitting the poll/deadline limit issues best-effort cancelSql.
    finished = false;
    const tool = host.agentTools.get('d360_query_sql')!;
    const timedOut = (await tool.execute({ sql: 'SELECT 2' }, { projectId: 'proj-sql' })) as SqlExecutionResult;
    expect(timedOut.status).toBe('CANCELLED');
    expect(timedOut.warnings.some((w) => w.includes('execution deadline'))).toBe(true);
    expect(deletedPaths.some((p) => p.includes('/ssot/query-sql/slow-query?'))).toBe(true);
  });

  it('logs and reports unconfirmed cancellation when cancelSql fails after deadline', async () => {
    const host = createFakeHost({ projects: [{ id: 'proj-sql', name: 'SQL', path: '/repos/sql' }] });
    const transport = createFakeTransport((_org, req) => {
      if (req.path.includes('/ssot/data-spaces')) {
        return ok({ dataSpaces: [{ name: 'default', label: 'Default' }] });
      }
      if (req.method === 'DELETE') {
        throw new Error('Cancel endpoint 503');
      }
      return ok({
        queryId: 'stuck-query',
        status: { completionStatus: 'RUNNING', rowCount: 0 }
      });
    });
    await createPlugin(host.zcc, { transport, sleep: async () => {} });
    // Org selection is explicit: the detected .sf target-org is only a suggestion.
    await host.callRpc('orgs.bindProject', { projectId: 'proj-sql', orgKey: 'd360-uat' });
    const tool = host.agentTools.get('d360_query_sql')!;
    const res = (await tool.execute({ sql: 'SELECT 1 LIMIT 1' }, { projectId: 'proj-sql' })) as SqlExecutionResult;
    expect(res.status).toBe('FAILED');
    expect(res.error).toContain('could not be confirmed');
    expect(res.warnings.some((w) => w.includes('Cancel endpoint 503'))).toBe(true);
    expect(host.logs.some((l) => l.level === 'warn' && l.message.includes('stuck-query') && l.message.includes('d360-uat'))).toBe(true);
    const state = await host.callRpc<ProjectWorkbenchState>('workbench.load', { projectId: 'proj-sql' });
    expect(state.history).toMatchObject([{ sql: 'SELECT 1 LIMIT 1', status: 'FAILED', error: expect.stringMatching(/could not be confirmed/i) }]);
  });

  it('wires project workbench, org prefs, fast-load catalog cache, and lazy unmapped DMOs', async () => {
    const host = createFakeHost({
      projects: [{ id: 'proj-1', name: 'Retail D360', path: '/repos/retail-d360' }],
      initialSettings: { defaultApiVersion: 'v65.0', sfPath: 'sf' }
    });

    const transport = createFakeTransport((_org, req) => {
      if (req.path.includes('/ssot/data-spaces/retail/members')) {
        return ok({ members: ['Web_Events__dll'] });
      }
      if (req.path.includes('/ssot/data-spaces')) {
        return ok({
          dataSpaces: [
            { name: 'default', label: 'Default' },
            { name: 'retail', label: 'Retail', prefix: 'ret' }
          ]
        });
      }
      if (req.path.includes('/ssot/metadata') && req.path.includes('entityName=Extra__dlm')) {
        return ok({
          metadata: [
            {
              name: 'Extra__dlm',
              displayName: 'Extra DMO',
              fields: [{ name: 'id__c', type: 'TEXT', isPrimaryKey: true }]
            }
          ]
        });
      }
      if (req.path.includes('/ssot/metadata')) {
        return ok({
          metadata: [
            {
              name: 'ssot__Individual__dlm',
              displayName: 'Individual',
              primaryKeys: ['ssot__Id__c'],
              fields: [
                { name: 'ssot__Id__c', type: 'TEXT' },
                { name: 'ssot__FirstName__c', type: 'TEXT' }
              ]
            }
          ]
        });
      }
      if (req.path.includes('/ssot/data-lake-objects')) {
        return ok({
          dataLakeObjects: [
            {
              name: 'Web_Events__dll',
              label: 'Web Events',
              dataSpaceInfo: [{ name: 'retail' }],
              fields: [{ name: 'event_id__c', type: 'TEXT', isPrimaryKey: true }],
              totalRecords: 4200
            }
          ]
        });
      }
      if (req.path.includes('/ssot/calculated-insights')) {
        return ok({
          collection: {
            items: [
              {
                apiName: 'Customer_LTV__cio',
                displayName: 'Customer LTV',
                dataSpace: 'retail',
                dimensions: [{ name: 'individual_id__c', type: 'TEXT' }],
                measures: [{ name: 'ltv_amount__c', type: 'NUMBER' }]
              }
            ]
          }
        });
      }
      if (req.path.includes('/ssot/data-model-objects?')) {
        return ok({
          dataModelObjects: [
            {
              name: 'Unused_Custom__dlm',
              label: 'Unused Custom',
              dataSpaceName: 'retail',
              isEnabled: false,
              fields: []
            }
          ]
        });
      }
      throw new Error(`Unexpected path: ${req.path}`);
    });

    await createPlugin(host.zcc, { transport, sleep: async () => {} });

    // Workbench suggests (but never auto-binds) the .sf/config.json target-org and initializes default tab
    const wb = await host.callRpc<ProjectWorkbenchState>('workbench.load', { projectId: 'proj-1' });
    expect(wb.projectName).toBe('Retail D360');
    expect(wb.binding.orgKey).toBeNull();
    expect(wb.binding.detectedSfDefaultOrg).toBe('d360-uat');
    expect(wb.tabs).toHaveLength(1);
    expect(wb.tabs[0].dataspace).toBe('default');

    // Org prefs & project binding
    await host.callRpc('orgs.setPrefs', { orgKey: 'd360-uat', apiVersion: 'v66.0', isProdOverride: true });
    const orgs = await host.callRpc<SfOrgSummary[]>('orgs.list', { projectId: 'proj-1' });
    expect(orgs.find((o) => o.alias === 'd360-uat')?.apiVersion).toBe('v66.0');
    expect(orgs.find((o) => o.alias === 'd360-uat')?.isProd).toBe(true);

    await expect(
      host.callRpc('orgs.setPrefs', { orgKey: 'd360-uat', apiVersion: 'bad-ver' })
    ).rejects.toThrow(/Invalid Salesforce API version/);

    await host.callRpc('orgs.bindProject', { projectId: 'proj-1', orgKey: 'd360-uat', dataspace: 'retail' });
    const spaces = await host.callRpc<DataSpaceInfo[]>('dataspaces.list', { orgKey: 'd360-uat' });
    expect(spaces.map((s) => s.name)).toEqual(['default', 'retail']);
    expect(spaces[1].prefix).toBe('ret');

    // Fast-load catalog fetches metadata + DLOs + CIs, caches in SQLite (no DMO pagination yet)
    const cat1 = await host.callRpc<SchemaCatalog>('catalog.get', { orgKey: 'd360-uat', dataspace: 'retail' });
    expect(cat1.dataspacePrefix).toBe('ret');
    expect(cat1.objects.map((o) => o.name)).toEqual([
      'Customer_LTV__cio',
      'ssot__Individual__dlm',
      'Web_Events__dll'
    ]);
    expect(cat1.includesUnmappedDmos).toBe(false);
    const callCountAfterFirst = transport.calls.length;

    // Second catalog.get hits SQLite cache — zero additional transport calls
    const cat2 = await host.callRpc<SchemaCatalog>('catalog.get', { orgKey: 'd360-uat', dataspace: 'retail' });
    expect(cat2.objects).toHaveLength(3);
    expect(cat2.dataspacePrefix).toBe('ret');
    expect(transport.calls.length).toBe(callCountAfterFirst);

    // Enabling includeUnmappedDmos reuses cached mapped catalog and only fetches /ssot/data-model-objects
    const metadataCallsBefore = transport.calls.filter((c) => c.req.path.includes('/ssot/metadata')).length;
    const dloCallsBefore = transport.calls.filter((c) => c.req.path.includes('/ssot/data-lake-objects')).length;
    const cat3 = await host.callRpc<SchemaCatalog>('catalog.get', {
      orgKey: 'd360-uat',
      dataspace: 'retail',
      includeUnmappedDmos: true
    });
    expect(cat3.includesUnmappedDmos).toBe(true);
    expect(cat3.objects.some((o) => o.name === 'Unused_Custom__dlm' && !o.mapped)).toBe(true);
    expect(transport.calls.filter((c) => c.req.path.includes('/ssot/metadata')).length).toBe(metadataCallsBefore);
    expect(transport.calls.filter((c) => c.req.path.includes('/ssot/data-lake-objects')).length).toBe(dloCallsBefore);

    // describeObject serves cached objects directly and fetches uncached objects space-scoped from Salesforce
    const cachedDesc = await host.callRpc<{ name: string; fields: unknown[] }>('catalog.describe', {
      orgKey: 'd360-uat',
      dataspace: 'retail',
      objectName: 'ssot__Individual__dlm'
    });
    expect(cachedDesc.fields).toHaveLength(2);

    const fetchedDesc = await host.callRpc<{ name: string; fields: unknown[] }>('catalog.describe', {
      orgKey: 'd360-uat',
      dataspace: 'retail',
      objectName: 'Extra__dlm'
    });
    expect(fetchedDesc.name).toBe('Extra__dlm');
    expect(fetchedDesc.fields).toHaveLength(1);

    // Dispose clears in-memory session cache
    await host.dispose();
    expect(transport.cleared).toBe(true);
  });

  it('supports incremental catalog RPCs (catalog.getCached, catalog.loadSection, catalog.saveCache)', async () => {
    const host = createFakeHost({
      projects: [{ id: 'proj-inc', name: 'Incremental', path: '/repos/inc' }]
    });

    const transport = createFakeTransport((_org, req) => {
      if (req.path.includes('/ssot/data-spaces/retail/members')) {
        return ok({ members: ['Web_Events__dll'] });
      }
      if (req.path.includes('/ssot/data-spaces')) {
        return ok({
          dataSpaces: [
            { name: 'default', label: 'Default' },
            { name: 'retail', label: 'Retail', prefix: 'ret' }
          ]
        });
      }
      if (req.path.includes('/ssot/metadata')) {
        return ok({
          metadata: [
            {
              name: 'ret_Individual__dlm',
              displayName: 'Individual',
              fields: [{ name: 'ssot__Id__c', type: 'TEXT', isPrimaryKey: true }]
            }
          ]
        });
      }
      if (req.path.includes('/ssot/data-lake-objects')) {
        return ok({
          dataLakeObjects: [
            { name: 'Web_Events__dll', label: 'Web Events', dataSpaceInfo: [{ name: 'retail' }], fields: [] }
          ]
        });
      }
      if (req.path.includes('/ssot/calculated-insights')) {
        return ok({
          collection: {
            items: [{ apiName: 'LTV__cio', displayName: 'LTV', dataSpace: 'retail', dimensions: [], measures: [] }]
          }
        });
      }
      if (req.path.includes('/ssot/data-model-objects?')) {
        const offsetMatch = req.path.match(/offset=(\d+)/);
        const offset = offsetMatch ? Number(offsetMatch[1]) : 0;
        if (offset === 0) {
          return ok({
            dataModelObjects: [
              { name: 'ret_Dmo1__dlm', label: 'DMO 1', dataSpaceName: 'retail', isEnabled: true, fields: [] },
              { name: 'ret_Dmo2__dlm', label: 'DMO 2', dataSpaceName: 'retail', isEnabled: false, fields: [] }
            ]
          });
        }
        return ok({
          dataModelObjects: [
            { name: 'ret_Dmo3__dlm', label: 'DMO 3', dataSpaceName: 'retail', isEnabled: false, fields: [] }
          ]
        });
      }
      throw new Error(`Unexpected: ${req.method} ${req.path}`);
    });

    await createPlugin(host.zcc, { transport });

    // Cold cache returns null
    const miss = await host.callRpc<SchemaCatalog | null>('catalog.getCached', {
      orgKey: 'd360-uat',
      dataspace: 'retail'
    });
    expect(miss).toBeNull();

    // Load individual sections independently
    const dloSec = await host.callRpc<CatalogSectionResult>('catalog.loadSection', {
      orgKey: 'd360-uat',
      dataspace: 'retail',
      section: 'dlo'
    });
    expect(dloSec.section).toBe('dlo');
    expect(dloSec.dataspacePrefix).toBe('ret');
    expect(dloSec.objects.map((o) => o.name)).toEqual(['Web_Events__dll']);

    const ciSec = await host.callRpc<CatalogSectionResult>('catalog.loadSection', {
      orgKey: 'd360-uat',
      dataspace: 'retail',
      section: 'ci'
    });
    expect(ciSec.objects.map((o) => o.name)).toEqual(['LTV__cio']);

    const page1 = await host.callRpc<CatalogSectionResult>('catalog.loadSection', {
      orgKey: 'd360-uat',
      dataspace: 'retail',
      section: 'dmo-page',
      offset: 0,
      limit: 2
    });
    expect(page1.hasMore).toBe(true);
    expect(page1.nextOffset).toBe(2);
    expect(page1.objects.map((o) => o.name)).toEqual(['ret_Dmo1__dlm', 'ret_Dmo2__dlm']);

    const page2 = await host.callRpc<CatalogSectionResult>('catalog.loadSection', {
      orgKey: 'd360-uat',
      dataspace: 'retail',
      section: 'dmo-page',
      offset: 2,
      limit: 2
    });
    expect(page2.hasMore).toBe(false);
    expect(page2.objects.map((o) => o.name)).toEqual(['ret_Dmo3__dlm']);

    const metaSec = await host.callRpc<CatalogSectionResult>('catalog.loadSection', {
      orgKey: 'd360-uat',
      dataspace: 'retail',
      section: 'metadata'
    });
    expect(metaSec.objects.map((o) => o.name)).toEqual(['ret_Individual__dlm']);

    // Reject unknown section
    await expect(
      host.callRpc('catalog.loadSection', { orgKey: 'd360-uat', dataspace: 'retail', section: 'invalid' })
    ).rejects.toThrow(/Invalid catalog section/i);

    // Save merged catalog to SQLite cache and verify warm hit
    const saved = await host.callRpc<SchemaCatalog>('catalog.saveCache', {
      orgKey: 'd360-uat',
      dataspace: 'retail',
      dataspacePrefix: 'ret',
      includesUnmappedDmos: true,
      objects: [...dloSec.objects, ...ciSec.objects, ...page1.objects, ...page2.objects, ...metaSec.objects]
    });
    expect(saved.objects).toHaveLength(6);

    const hit = await host.callRpc<SchemaCatalog | null>('catalog.getCached', {
      orgKey: 'd360-uat',
      dataspace: 'retail'
    });
    expect(hit).not.toBeNull();
    expect(hit!.objects).toHaveLength(6);
    expect(hit!.includesUnmappedDmos).toBe(true);
    expect(hit!.dataspacePrefix).toBe('ret');
  });

  it('strictly filters DLOs, unmapped DMOs, CIs, Data Graphs, and describeObject by Data Space with /members fallback', async () => {
    const host = createFakeHost({
      projects: [{ id: 'proj-filter', name: 'Filter Proj', path: '/repos/filter' }]
    });

    const transport = createFakeTransport((_org, req) => {
      if (req.path.includes('/ssot/data-spaces/sales_emea/members')) {
        return ok({ members: [{ name: 'Member_Only_DLO__dll' }] });
      }
      if (req.path.includes('/ssot/data-spaces/default/members')) {
        return ok({ members: ['Default_Member_DLO__dll'] });
      }
      if (req.path.includes('/ssot/data-spaces')) {
        return ok({
          dataSpaces: [
            { name: 'default', label: 'Default' },
            { name: 'sales_emea', label: 'Sales EMEA', prefix: 'emea', status: 'Active' }
          ]
        });
      }
      if (req.path.includes('/ssot/metadata') && req.path.includes('entityName=Other_Space__dlm')) {
        return ok({ metadata: [] });
      }
      if (req.path.includes('/ssot/metadata')) {
        return ok({
          metadata: req.path.includes('dataspace=sales_emea')
            ? [{ name: 'emea_Account__dlm', displayName: 'EMEA Account', fields: [{ name: 'id__c', type: 'TEXT' }] }]
            : [{ name: 'ssot__Account__dlm', displayName: 'Account', fields: [{ name: 'id__c', type: 'TEXT' }] }]
        });
      }
      if (req.path.includes('/ssot/data-lake-objects')) {
        return ok({
          dataLakeObjects: [
            // Has dataSpaceInfo pointing only to default
            { name: 'Default_Only__dll', label: 'Default Only', dataSpaceInfo: [{ name: 'default' }], fields: [] },
            // Has dataSpaceInfo pointing to sales_emea
            { name: 'EMEA_Tagged__dll', label: 'EMEA Tagged', dataSpaceInfo: [{ name: 'sales_emea' }], fields: [] },
            // Omits dataSpaceInfo -> resolved via /ssot/data-spaces/{ds}/members
            { name: 'Member_Only_DLO__dll', label: 'Member Only', fields: [] },
            // Omits dataSpaceInfo and is NOT a member of sales_emea -> excluded
            { name: 'Default_Member_DLO__dll', label: 'Default Member', fields: [] }
          ]
        });
      }
      if (req.path.includes('/ssot/calculated-insights')) {
        return ok({
          collection: {
            items: [
              { apiName: 'Default_CI__cio', displayName: 'Default CI', dataSpace: 'default', dimensions: [], measures: [] },
              { apiName: 'EMEA_CI__cio', displayName: 'EMEA CI', dataSpace: 'sales_emea', dimensions: [], measures: [] }
            ]
          }
        });
      }
      if (req.path.includes('/ssot/data-model-objects?')) {
        return ok({
          dataModelObjects: [
            { name: 'Default_Unmapped__dlm', label: 'Default Unmapped', dataSpaceName: 'default', fields: [] },
            { name: 'EMEA_Unmapped__dlm', label: 'EMEA Unmapped', dataSpaceName: 'sales_emea', fields: [] },
            // Omits dataSpaceName -> prefix fallback matches 'emea_'
            { name: 'emea_Prefixed_Unmapped__dlm', label: 'Prefixed Unmapped', fields: [] },
            { name: 'apac_Other_Unmapped__dlm', label: 'APAC Unmapped', fields: [] }
          ]
        });
      }
      if (req.path.includes('/ssot/data-model-objects/Other_Space__dlm')) {
        return ok({ name: 'Other_Space__dlm', label: 'Other', dataSpaceName: 'default', fields: [] });
      }
      if (req.path.includes('/ssot/data-graphs/metadata')) {
        return ok({
          dataGraphMetadata: [
            { developerName: 'Default_DG', dataGraphEntityName: 'Default_DG', dataspaceName: 'default', dataGraphType: 'RealTime' },
            { developerName: 'EMEA_DG', dataGraphEntityName: 'EMEA_DG', dataspaceName: 'sales_emea', dataGraphType: 'Standard' }
          ]
        });
      }
      throw new Error(`Unexpected: ${req.method} ${req.path}`);
    });

    await createPlugin(host.zcc, { transport });

    const emeaCatalog = await host.callRpc<SchemaCatalog>('catalog.get', {
      orgKey: 'd360-uat',
      dataspace: 'sales_emea',
      includeUnmappedDmos: true
    });
    expect(emeaCatalog.dataspacePrefix).toBe('emea');
    expect(emeaCatalog.objects.map((o) => o.name)).toEqual([
      'emea_Account__dlm',
      'EMEA_CI__cio',
      'emea_Prefixed_Unmapped__dlm',
      'EMEA_Tagged__dll',
      'EMEA_Unmapped__dlm',
      'Member_Only_DLO__dll'
    ]);

    const emeaGraphs = await host.callRpc<DataGraphSummary[]>('graphs.list', {
      orgKey: 'd360-uat',
      dataspace: 'sales_emea'
    });
    expect(emeaGraphs.map((g) => g.entityName)).toEqual(['EMEA_DG']);

    // describeObject rejects objects that belong to a different Data Space
    await expect(
      host.callRpc('catalog.describe', {
        orgKey: 'd360-uat',
        dataspace: 'sales_emea',
        objectName: 'Other_Space__dlm'
      })
    ).rejects.toThrow(/belongs to Data Space default, not "sales_emea"/i);
  });

  it('caches Data Spaces for 5m, refreshes on miss, guards unbound multi-space orgs, and exposes d360_list_dataspaces + CLI dataspaces', async () => {
    const host = createFakeHost({
      projects: [{ id: 'proj-multi', name: 'Multi Space', path: '/repos/multi' }]
    });

    let spaceCalls = 0;
    let includeApac = false;
    const transport = createFakeTransport((_org, req) => {
      if (req.path.includes('/ssot/data-spaces')) {
        spaceCalls++;
        const spaces: DataSpaceInfo[] = [
          { name: 'default', label: 'Default', status: 'Active' },
          { name: 'sales_emea', label: 'Sales EMEA', prefix: 'emea', status: 'Active' }
        ];
        if (includeApac) {
          spaces.push({ name: 'sales_apac', label: 'Sales APAC', prefix: 'apac', status: 'Active' });
        }
        return ok({ dataSpaces: spaces });
      }
      if (req.method === 'POST' && req.path.includes('/ssot/query-sql')) {
        return ok({
          queryId: 'q-1',
          status: { completionStatus: 'FINISHED', rowCount: 1 },
          metadata: [{ name: 'c', type: 'NUMBER' }],
          data: [[1]]
        });
      }
      throw new Error(`Unexpected: ${req.method} ${req.path}`);
    });

    await createPlugin(host.zcc, { transport, sleep: async () => {} });
    // Org selection is explicit: the detected .sf target-org is only a suggestion.
    await host.callRpc('orgs.bindProject', { projectId: 'proj-multi', orgKey: 'd360-uat' });

    // Unbound multi-space org rejects d360_query_sql with actionable list of Data Spaces
    await expect(
      host.agentTools.get('d360_query_sql')!.execute({ sql: 'SELECT 1' }, { projectId: 'proj-multi' })
    ).rejects.toThrow(/Data Space selection is required.*default.*sales_emea \(prefix: emea\)/i);
    expect(spaceCalls).toBe(1);

    // d360_list_dataspaces uses cache (still 1 call) and returns selection status
    const listed = (await host.agentTools
      .get('d360_list_dataspaces')!
      .execute({}, { projectId: 'proj-multi' })) as {
      org: string;
      activeDataspace: string | null;
      dataspaces: DataSpaceInfo[];
    };
    expect(spaceCalls).toBe(1);
    expect(listed.activeDataspace).toBeNull();
    expect(listed.org).toBe('d360-uat');
    expect(listed.dataspaces.map((d) => d.name)).toEqual(['default', 'sales_emea']);

    // Refresh-on-miss: newly created sales_apac triggers refresh and succeeds
    includeApac = true;
    const apacRes = (await host.agentTools
      .get('d360_query_sql')!
      .execute({ sql: 'SELECT 1', dataspace: 'sales_apac' }, { projectId: 'proj-multi' })) as SqlExecutionResult;
    expect(spaceCalls).toBe(2);
    expect(apacRes.dataspace).toBe('sales_apac');
    expect(apacRes.dataspacePrefix).toBe('apac');

    // Truly unknown space still fails after refresh-on-miss
    await expect(
      host.agentTools.get('d360_query_sql')!.execute({ sql: 'SELECT 1', dataspace: 'nonexistent' }, { projectId: 'proj-multi' })
    ).rejects.toThrow(/Unknown Data Space "nonexistent"/i);

    // CLI `zcc d360 dataspaces --refresh` lists spaces cleanly
    const cliDs = await host.runCli('d360', ['dataspaces', '--refresh'], { projectId: 'proj-multi' });
    expect(cliDs.exitCode).toBe(0);
    const parsedCli = JSON.parse(cliDs.stdout!);
    expect(parsedCli.dataspaces.map((d: DataSpaceInfo) => d.name)).toEqual(['default', 'sales_emea', 'sales_apac']);
  });

  it('remembers selected Data Space independently per (project, org) and isolates SQL tabs by dataspace', async () => {
    const host = createFakeHost({
      projects: [{ id: 'proj-mem', name: 'Mem Proj', path: '/repos/mem' }]
    });
    const transport = createFakeTransport(() => ok({ dataSpaces: [{ name: 'default' }, { name: 'retail' }, { name: 'emea' }] }));
    await createPlugin(host.zcc, { transport });

    // Bind org 1 -> retail, org 2 -> emea, then switch back to org 1 without specifying dataspace
    await host.callRpc('orgs.bindProject', { projectId: 'proj-mem', orgKey: 'd360-uat', dataspace: 'retail' });
    await host.callRpc('orgs.bindProject', { projectId: 'proj-mem', orgKey: 'd360-prod', dataspace: 'emea' });
    await host.callRpc('orgs.bindProject', { projectId: 'proj-mem', orgKey: 'd360-uat' });

    const wb = await host.callRpc<ProjectWorkbenchState>('workbench.load', { projectId: 'proj-mem' });
    expect(wb.binding.orgKey).toBe('d360-uat');
    expect(wb.binding.dataspace).toBe('retail');
    expect(wb.binding.dataspaceByOrg).toMatchObject({ 'd360-uat': 'retail', 'd360-prod': 'emea' });

    // SQL tabs store their dataspace
    const emeaTab = await host.callRpc<{ id: string; dataspace: string }>('workbench.saveTab', {
      projectId: 'proj-mem',
      title: 'EMEA.sql',
      sql: 'SELECT 1',
      dataspace: 'emea'
    });
    expect(emeaTab.dataspace).toBe('emea');
    const wb2 = await host.callRpc<ProjectWorkbenchState>('workbench.load', { projectId: 'proj-mem' });
    expect(wb2.tabs.find((t) => t.id === emeaTab.id)?.dataspace).toBe('emea');
  });

  it('updates a pending history entry when the query is cancelled', async () => {
    const host = createFakeHost();
    const transport = createFakeTransport((_org, req) => req.method === 'DELETE'
      ? ok(null)
      : ok({ queryId: 'cancel-me', status: { completionStatus: 'RUNNING' } }));
    await createPlugin(host.zcc, { transport });
    const projectId = 'proj-sql';
    const orgKey = 'd360-uat';
    await host.callRpc('sql.submit', { projectId, orgKey, sql: 'SELECT 1' });
    await host.callRpc('sql.cancel', { orgKey, queryId: 'cancel-me' });
    const state = await host.callRpc<ProjectWorkbenchState>('workbench.load', { projectId });
    expect(state.history).toMatchObject([{ sql: 'SELECT 1', status: 'CANCELLED' }]);
  });

  it('runs async SQL polling, pagination, cancel, export, saved queries, and history', async () => {
    const host = createFakeHost({
      projects: [{ id: 'proj-sql', name: 'SQL Proj', path: '/repos/sql' }]
    });

    let statusPolls = 0;
    const transport = createFakeTransport((_org, req) => {
      if (req.path.includes('/ssot/data-spaces')) {
        return ok({ dataSpaces: [{ name: 'default', label: 'Default' }] });
      }
      if (req.method === 'POST' && req.path.includes('/ssot/query-sql?')) {
        return ok({
          queryId: 'qid-100',
          status: { completionStatus: 'RUNNING', rowCount: 0 },
          metadata: [],
          data: []
        });
      }
      if (req.method === 'GET' && req.path.includes('/ssot/query-sql/qid-100?')) {
        statusPolls++;
        return ok({
          queryId: 'qid-100',
          status: { completionStatus: statusPolls >= 2 ? 'FINISHED' : 'RUNNING', rowCount: 3 },
          metadata: [
            { name: 'ssot__Id__c', type: 'TEXT' },
            { name: 'payload', type: 'TEXT' }
          ],
          data: []
        });
      }
      if (req.method === 'GET' && req.path.includes('/ssot/query-sql/qid-100/rows')) {
        const offsetMatch = req.path.match(/offset=(\d+)/);
        const offset = offsetMatch ? Number(offsetMatch[1]) : 0;
        const rows =
          offset === 0
            ? [
                ['id-1', 'x'.repeat(2500)],
                ['id-2', 'second']
              ]
            : [['id-3', 'third']];
        return ok({
          queryId: 'qid-100',
          status: { completionStatus: 'FINISHED', rowCount: 3 },
          metadata: [
            { name: 'ssot__Id__c', type: 'TEXT' },
            { name: 'payload', type: 'TEXT' }
          ],
          data: rows
        });
      }
      if (req.method === 'DELETE' && req.path.includes('/ssot/query-sql/qid-100')) {
        return ok(null);
      }
      throw new Error(`Unexpected: ${req.method} ${req.path}`);
    });

    await createPlugin(host.zcc, { transport, sleep: async () => {} });

    // RPC submit / status / rows / cancel / export
    const sub = await host.callRpc<SqlExecutionResult>('sql.submit', {
      orgKey: 'd360-uat',
      sql: 'SELECT ssot__Id__c, payload FROM ssot__Individual__dlm',
      projectId: 'proj-sql'
    });
    expect(sub.queryId).toBe('qid-100');
    expect(sub.status).toBe('RUNNING');

    const st1 = await host.callRpc<SqlExecutionResult>('sql.status', { orgKey: 'd360-uat', queryId: 'qid-100' });
    expect(st1.status).toBe('RUNNING');
    const st2 = await host.callRpc<SqlExecutionResult>('sql.status', { orgKey: 'd360-uat', queryId: 'qid-100' });
    expect(st2.status).toBe('FINISHED');

    const page1 = await host.callRpc<SqlExecutionResult>('sql.rows', {
      orgKey: 'd360-uat',
      queryId: 'qid-100',
      offset: 0,
      limit: 2
    });
    expect(page1.rows).toHaveLength(2);
    expect(page1.hasMore).toBe(true);

    const exportedCsv = await host.callRpc<{ content: string; rowCount: number; truncated: boolean }>('sql.export', {
      orgKey: 'd360-uat',
      queryId: 'qid-100',
      format: 'csv',
      maxRows: 3
    });
    expect(exportedCsv.rowCount).toBe(3);
    expect(exportedCsv.content).toContain('ssot__Id__c,payload');

    const exportedJson = await host.callRpc<{ content: string; rowCount: number }>('sql.export', {
      orgKey: 'd360-uat',
      queryId: 'qid-100',
      format: 'json',
      maxRows: 2
    });
    expect(JSON.parse(exportedJson.content)).toHaveLength(2);

    const cancelled = await host.callRpc<{ cancelled: boolean }>('sql.cancel', {
      orgKey: 'd360-uat',
      queryId: 'qid-100'
    });
    expect(cancelled.cancelled).toBe(true);

    // Reject DML and verify failed run is recorded in project history
    await expect(
      host.callRpc('sql.submit', {
        orgKey: 'd360-uat',
        sql: 'DELETE FROM ssot__Individual__dlm',
        projectId: 'proj-sql'
      })
    ).rejects.toThrow(/read-only/i);

    // Tabs + saved queries persistence
    const tab = await host.callRpc<{ id: string }>('workbench.saveTab', {
      projectId: 'proj-sql',
      title: 'LTV.sql',
      sql: 'SELECT 1'
    });
    await host.callRpc('workbench.deleteTab', { projectId: 'proj-sql', tabId: tab.id });
    const saved = await host.callRpc<{ id: string }>('workbench.saveQuery', {
      projectId: 'proj-sql',
      title: 'Saved LTV',
      sql: 'SELECT 1',
      dataspace: 'default'
    });
    await host.callRpc('workbench.deleteSavedQuery', { projectId: 'proj-sql', queryId: saved.id });

    // Agent MCP tool `d360_query_sql` fetches multi-chunk rows, enforces cell truncation & caller cap
    statusPolls = 1;
    const sqlTool = host.agentTools.get('d360_query_sql');
    expect(sqlTool).toBeDefined();
    const agentRes = (await sqlTool!.execute(
      { sql: 'SELECT ssot__Id__c, payload FROM ssot__Individual__dlm', maxRows: 500 },
      { projectId: 'proj-sql' }
    )) as SqlExecutionResult;
    expect(agentRes.status).toBe('FINISHED');
    expect(agentRes.rows).toHaveLength(3);
    expect(String(agentRes.rows[0][1])).toContain('… [truncated]');
    expect(agentRes.warnings.some((w) => w.includes('LIMIT/FETCH'))).toBe(true);

    statusPolls = 1;
    const cappedAgentRes = (await sqlTool!.execute(
      { sql: 'SELECT ssot__Id__c, payload FROM ssot__Individual__dlm LIMIT 10', maxRows: 2 },
      { projectId: 'proj-sql' }
    )) as SqlExecutionResult;
    expect(cappedAgentRes.rows).toHaveLength(2);
    expect(cappedAgentRes.warnings.some((w) => w.includes('caller cap: 2'))).toBe(true);

    // Verify strictly 6 read-only MCP agent tools (including d360_get_schema_graph & d360_list_dataspaces; no refresh, no connect)
    expect(Array.from(host.agentTools.keys()).sort()).toEqual([
      'd360_describe_object',
      'd360_get_schema_graph',
      'd360_list_dataspaces',
      'd360_list_objects',
      'd360_query_data_graph',
      'd360_query_sql'
    ]);
  });

  it('supports Real-Time Data Graph discovery, queries, presets, refresh, agent tools, and zcc d360 CLI', async () => {
    const host = createFakeHost({
      projects: [{ id: 'proj-dg', name: 'DG Proj', path: '/repos/dg' }]
    });

    const transport = createFakeTransport((_org, req) => {
      if (req.path.includes('/ssot/data-graphs/metadata')) {
        return ok({
          dataGraphMetadata: [
            {
              developerName: 'Unified_Profile_RT',
              dataGraphEntityName: 'Unified_Profile_RT',
              label: 'Unified Profile RT',
              dataGraphType: 'RealTime',
              dataspaceName: 'default',
              status: 'Ready',
              primaryObject: {
                developerName: 'UnifiedIndividual__dlm',
                fields: [{ developerName: 'ssot__Id__c', isPrimaryKey: true }],
                relatedObjects: [
                  {
                    developerName: 'ContactPointEmail__dlm',
                    fields: [{ developerName: 'EmailAddress__c' }]
                  }
                ]
              }
            }
          ]
        });
      }
      if (req.path.includes('/ssot/data-graphs/data/Unified_Profile_RT')) {
        return ok({ data: [{ jsonBlob: JSON.stringify({ ssot__Id__c: 'ui_1', affinity: 0.94 }) }] }, 1024, 38);
      }
      if (req.method === 'POST' && req.path.includes('/actions/refresh')) {
        return ok({ status: 'Queued' }, 32, 60);
      }
      if (req.path.includes('/ssot/metadata')) {
        return ok({ metadata: [{ name: 'UnifiedIndividual__dlm', fields: [{ name: 'ssot__Id__c', type: 'TEXT' }] }] });
      }
      if (req.path.includes('/ssot/data-lake-objects')) return ok({ dataLakeObjects: [] });
      if (req.path.includes('/ssot/calculated-insights')) return ok({ collection: { items: [] } });
      if (req.path.includes('/ssot/data-spaces')) return ok({ dataSpaces: [{ name: 'default' }] });
      if (req.method === 'POST' && req.path.includes('/ssot/query-sql')) {
        return ok({
          queryId: 'q-cli',
          status: { completionStatus: 'FINISHED', rowCount: 1 },
          metadata: [{ name: 'c', type: 'NUMBER' }],
          data: [[1]]
        });
      }
      throw new Error(`Unexpected: ${req.method} ${req.path}`);
    });

    await createPlugin(host.zcc, { transport, sleep: async () => {} });
    // Org selection is explicit: the detected .sf target-org is only a suggestion.
    await host.callRpc('orgs.bindProject', { projectId: 'proj-dg', orgKey: 'd360-uat' });

    const graphs = await host.callRpc<DataGraphSummary[]>('graphs.list', { orgKey: 'd360-uat' });
    expect(graphs).toHaveLength(1);
    expect(graphs[0].type).toBe('real-time');
    expect(graphs[0].lookupCandidates).toContain('ContactPointEmail__dlm.EmailAddress__c');

    const queryRes = await host.callRpc<DataGraphQueryResult>('graphs.query', {
      orgKey: 'd360-uat',
      graphEntityName: 'Unified_Profile_RT',
      graphType: 'real-time',
      mode: 'lookup',
      lookupKeys: [{ fieldPath: 'ContactPointEmail__dlm.EmailAddress__c', value: 'maya@example.com' }],
      live: true,
      noCache: true
    });
    expect(queryRes.records).toEqual([{ ssot__Id__c: 'ui_1', affinity: 0.94 }]);
    expect(queryRes.requestPath).toContain('live=true');
    expect(queryRes.warnings.some((w) => w.includes('live=true'))).toBe(false);

    // Presets & Refresh RPC
    const preset = await host.callRpc<{ id: string }>('graphs.presets.save', {
      projectId: 'proj-dg',
      name: 'Maya RT',
      graphEntityName: 'Unified_Profile_RT',
      mode: 'lookup',
      lookupKeys: [{ fieldPath: 'ContactPointEmail__dlm.EmailAddress__c', value: 'maya@example.com' }]
    });
    await host.callRpc('graphs.presets.delete', { projectId: 'proj-dg', presetId: preset.id });

    const refresh = await host.callRpc<{ triggered: boolean }>('graphs.refresh', {
      orgKey: 'd360-uat',
      graphApiName: 'Unified_Profile_RT'
    });
    expect(refresh.triggered).toBe(true);

    // Agent tools: list, describe (object + graph), query_data_graph
    const listAll = (await host.agentTools.get('d360_list_objects')!.execute({}, { projectId: 'proj-dg' })) as {
      objects: unknown[];
      dataGraphs: unknown[];
    };
    expect(listAll.objects).toHaveLength(1);
    expect(listAll.dataGraphs).toHaveLength(1);

    const listDs = (await host.agentTools
      .get('d360_list_objects')!
      .execute({ kind: 'dataspaces' }, { projectId: 'proj-dg' })) as { dataspaces: unknown[] };
    expect(listDs.dataspaces).toHaveLength(1);

    const listGraphs = (await host.agentTools
      .get('d360_list_objects')!
      .execute({ kind: 'graphs', search: 'unified' }, { projectId: 'proj-dg' })) as { graphs: unknown[] };
    expect(listGraphs.graphs).toHaveLength(1);

    const descGraph = (await host.agentTools
      .get('d360_describe_object')!
      .execute({ objectName: 'Unified_Profile_RT', isDataGraph: true }, { projectId: 'proj-dg' })) as {
      dataGraph: DataGraphSummary;
    };
    expect(descGraph.dataGraph.type).toBe('real-time');

    const descObj = (await host.agentTools
      .get('d360_describe_object')!
      .execute({ objectName: 'UnifiedIndividual__dlm' }, { projectId: 'proj-dg' })) as {
      object: { name: string };
    };
    expect(descObj.object.name).toBe('UnifiedIndividual__dlm');

    const agentGraph = (await host.agentTools.get('d360_query_data_graph')!.execute(
      {
        graphEntityName: 'Unified_Profile_RT',
        graphType: 'real-time',
        lookupKeys: ['ContactPointEmail__dlm.EmailAddress__c=maya@example.com']
      },
      { projectId: 'proj-dg' }
    )) as DataGraphQueryResult;
    expect(agentGraph.records).toHaveLength(1);

    // CLI: help, orgs, query, graph, error cases
    const helpRes = await host.runCli('d360', ['--help']);
    expect(helpRes.exitCode).toBe(0);
    expect(helpRes.stdout).toContain('dataspaces');

    const orgsRes = await host.runCli('d360', ['orgs'], { projectId: 'proj-dg' });
    expect(orgsRes.exitCode).toBe(0);
    expect(JSON.parse(orgsRes.stdout!).orgs).toHaveLength(2);

    const cliQuery = await host.runCli('d360', ['query', '--sql', 'SELECT 1', '--limit=10'], {
      projectId: 'proj-dg'
    });
    expect(cliQuery.exitCode).toBe(0);
    expect(JSON.parse(cliQuery.stdout!).rows).toEqual([[1]]);

    const cliGraph = await host.runCli(
      'd360',
      ['graph', 'Unified_Profile_RT', '--lookup', 'ContactPointEmail__dlm.EmailAddress__c=maya@example.com', '--rt'],
      { projectId: 'proj-dg' }
    );
    expect(cliGraph.exitCode).toBe(0);
    expect(JSON.parse(cliGraph.stdout!).records[0].affinity).toBe(0.94);

    const badSub = await host.runCli('d360', ['unknown']);
    expect(badSub.exitCode).toBe(1);

    const missingSql = await host.runCli('d360', ['query']);
    expect(missingSql.exitCode).toBe(1);
  });

  it("resolves org prefs across alias and username mismatches", async () => {
    const host = createFakeHost({
      projects: [{ id: "proj-alias", name: "Alias Proj", path: "/repos/alias" }]
    });
    const transport = createFakeTransport((_org, req) => {
      if (req.path.includes("/ssot/data-spaces")) {
        return ok({ dataSpaces: [{ name: "default", label: "Default" }, { name: "retail", label: "Retail" }] });
      }
      if (req.path.includes("/ssot/query-sql")) {
        return ok({
          queryId: "q-alias",
          status: { completionStatus: "FINISHED", rowCount: 1 },
          metadata: [{ name: "x", type: "NUMBER" }],
          data: [[1]]
        });
      }
      return ok({});
    }, { detectedOrg: "dev@uat.example.com" });

    await createPlugin(host.zcc, { transport, sleep: async () => {} });
    // Org selection is explicit: the detected .sf target-org is only a suggestion.
    await host.callRpc('orgs.bindProject', { projectId: 'proj-alias', orgKey: 'dev@uat.example.com' });
    await host.callRpc("orgs.setPrefs", {
      orgKey: "d360-uat",
      apiVersion: "v66.0",
      defaultDataspace: "retail"
    });

    await host.agentTools.get("d360_query_sql")!.execute({ sql: "SELECT 1" }, { projectId: "proj-alias" });
    const sqlCall = transport.calls.find((c) => c.req.path.includes("/ssot/query-sql"));
    expect(sqlCall?.req.path).toContain("/services/data/v66.0/ssot/query-sql?dataspace=retail");
  });

  it("validates lookupKeys in graphs.query and graphs.presets.save, guards NaN maxRows, and parses --org before graph entity name", async () => {
    const host = createFakeHost({
      projects: [{ id: "proj-val", name: "Val Proj", path: "/repos/val" }]
    });
    const transport = createFakeTransport((_org, req) => {
      if (req.path.includes("/ssot/data-spaces")) {
        return ok({ dataSpaces: [{ name: "default", label: "Default" }] });
      }
      if (req.path.includes("/ssot/data-graphs/data/Unified_Profile_RT/1")) {
        return ok({ data: [{ jsonBlob: "{\"id\":\"1\"}" }] });
      }
      if (req.path.includes("/ssot/query-sql")) {
        return ok({
          queryId: "q-nan",
          status: { completionStatus: "FINISHED", rowCount: 1 },
          metadata: [{ name: "id", type: "NUMBER" }],
          data: [[1]]
        });
      }
      return ok({});
    });

    await createPlugin(host.zcc, { transport, sleep: async () => {} });
    // Org selection is explicit: the detected .sf target-org is only a suggestion.
    await host.callRpc('orgs.bindProject', { projectId: 'proj-val', orgKey: 'd360-uat' });

    await expect(
      host.callRpc("graphs.query", {
        orgKey: "d360-uat",
        graphEntityName: "Unified_Profile_RT",
        mode: "lookup",
        lookupKeys: [null]
      })
    ).rejects.toThrow(/Invalid lookupKeys\[0\]/i);

    await expect(
      host.callRpc("graphs.presets.save", {
        projectId: "proj-val",
        name: "Bad",
        graphEntityName: "Unified_Profile_RT",
        mode: "lookup",
        lookupKeys: [{ fieldPath: 123, value: "x" }]
      })
    ).rejects.toThrow(/Invalid lookupKeys\[0\]/i);

    await host.agentTools.get("d360_query_sql")!.execute(
      { sql: "SELECT 1", maxRows: Number.NaN },
      { projectId: "proj-val" }
    );
    const sqlCall = transport.calls.find((c) => c.req.path.includes("/ssot/query-sql"));
    expect((sqlCall?.req.body as { rowLimit: number }).rowLimit).toBe(50);

    const cliGraph = await host.runCli(
      "d360",
      ["graph", "--org", "d360-uat", "Unified_Profile_RT", "--id", "1"],
      { projectId: "proj-val" }
    );
    expect(cliGraph.exitCode).toBe(0);
    expect(JSON.parse(cliGraph.stdout!).graphEntityName).toBe("Unified_Profile_RT");

    await expect(
      host.callRpc("graphs.refresh", { orgKey: "d360-uat", graphApiName: "../bad" })
    ).rejects.toThrow(/Invalid Data Graph API name/i);
  });

  it('disconnects an org via orgs.disconnect and clears matching project binding, remembered space, and org metadata', async () => {
    const host = createFakeHost({
      projects: [{ id: 'proj-disc', name: 'Disc Proj' }]
    });
    const transport = createFakeTransport(() => ok({ dataSpaces: [{ name: 'default', label: 'Default' }] }));
    await createPlugin(host.zcc, { transport });

    await host.callRpc('orgs.list', { projectId: 'proj-disc' });
    await host.callRpc('orgs.bindProject', { projectId: 'proj-disc', orgKey: 'd360-uat', dataspace: 'retail' });
    await host.callRpc('orgs.setPrefs', { orgKey: 'd360-uat', apiVersion: 'v66.0', defaultDataspace: 'retail' });

    const remaining = await host.callRpc<SfOrgSummary[]>('orgs.disconnect', {
      orgKey: 'd360-uat',
      projectId: 'proj-disc'
    });
    expect(remaining.map((o) => o.alias)).toEqual(['d360-prod']);

    const wb = await host.callRpc<ProjectWorkbenchState>('workbench.load', { projectId: 'proj-disc' });
    expect(wb.binding.orgKey).toBeNull();
    expect(wb.binding.dataspace).toBeNull();
    expect(wb.binding.dataspaceByOrg?.['d360-uat']).toBeUndefined();
  });

  it('preserves an existing tab Data Space when workbench.saveTab omits dataspace', async () => {
    const host = createFakeHost({ projects: [{ id: 'proj-tabs', name: 'Tabs Proj' }] });
    await createPlugin(host.zcc, { transport: createFakeTransport(() => ok(null)) });

    const created = await host.callRpc<{ id: string; dataspace: string; title: string }>('workbench.saveTab', {
      projectId: 'proj-tabs',
      dataspace: 'retail',
      title: 'Retail.sql',
      sql: 'SELECT 1'
    });
    expect(created.dataspace).toBe('retail');

    // Legacy caller omits dataspace when renaming or updating SQL
    const updated = await host.callRpc<{ id: string; dataspace: string; title: string }>('workbench.saveTab', {
      id: created.id,
      projectId: 'proj-tabs',
      title: 'Retail Renamed.sql',
      sql: 'SELECT 2'
    });
    expect(updated.dataspace).toBe('retail');
    expect(updated.title).toBe('Retail Renamed.sql');

    const wb = await host.callRpc<ProjectWorkbenchState>('workbench.load', { projectId: 'proj-tabs' });
    expect(wb.tabs.find((t) => t.id === created.id)?.dataspace).toBe('retail');

    // New tabs without dataspace still default to 'default'
    const newDefault = await host.callRpc<{ id: string; dataspace: string }>('workbench.saveTab', {
      projectId: 'proj-tabs',
      title: 'New.sql',
      sql: 'SELECT 3'
    });
    expect(newDefault.dataspace).toBe('default');
  });

  it('allows clearing an explicit default Data Space via orgs.setPrefs', async () => {
    const host = createFakeHost({ projects: [{ id: 'proj-prefs', name: 'Prefs Proj' }] });
    await createPlugin(host.zcc, { transport: createFakeTransport(() => ok(null)) });

    await host.callRpc('orgs.setPrefs', { orgKey: 'd360-uat', defaultDataspace: 'retail' });
    let orgs = await host.callRpc<SfOrgSummary[]>('orgs.list', { projectId: 'proj-prefs' });
    expect(orgs.find((o) => o.alias === 'd360-uat')).toMatchObject({
      defaultDataspace: 'retail',
      hasExplicitDefaultDataspace: true
    });

    // Updating another pref without defaultDataspace keeps the explicit default
    await host.callRpc('orgs.setPrefs', { orgKey: 'd360-uat', apiVersion: 'v66.0' });
    orgs = await host.callRpc<SfOrgSummary[]>('orgs.list', { projectId: 'proj-prefs' });
    expect(orgs.find((o) => o.alias === 'd360-uat')).toMatchObject({
      apiVersion: 'v66.0',
      defaultDataspace: 'retail',
      hasExplicitDefaultDataspace: true
    });

    // Clearing defaultDataspace with null or empty string resets hasExplicitDefaultDataspace
    await host.callRpc('orgs.setPrefs', { orgKey: 'd360-uat', defaultDataspace: null });
    orgs = await host.callRpc<SfOrgSummary[]>('orgs.list', { projectId: 'proj-prefs' });
    expect(orgs.find((o) => o.alias === 'd360-uat')).toMatchObject({
      defaultDataspace: 'default',
      hasExplicitDefaultDataspace: false
    });
  });

  it('returns unattributed DLO candidates from loadCatalogSection for metadata reconciliation', async () => {
    const host = createFakeHost({ projects: [{ id: 'proj-dlo', name: 'DLO Proj' }] });
    const transport = createFakeTransport((_org, req) => {
      if (req.path.includes('/ssot/data-spaces/retail/members')) {
        return ok({ members: ['Member_Events__dll'] });
      }
      if (req.path.includes('/ssot/data-spaces')) {
        return ok({ dataSpaces: [{ name: 'default', label: 'Default' }, { name: 'retail', label: 'Retail' }] });
      }
      if (req.path.includes('/ssot/data-lake-objects')) {
        return ok({
          dataLakeObjects: [
            { name: 'Member_Events__dll', label: 'Member Events', fields: [] },
            { name: 'Meta_Only_Dlo__dll', label: 'Meta Only DLO', totalRecords: 99, fields: [] },
            { name: 'Other_Space_Dlo__dll', label: 'Other Space', dataSpaceName: 'default', fields: [] }
          ]
        });
      }
      return ok({});
    });
    await createPlugin(host.zcc, { transport });

    const dloSection = await host.callRpc<CatalogSectionResult>('catalog.loadSection', {
      orgKey: 'd360-uat',
      dataspace: 'retail',
      section: 'dlo'
    });
    expect(dloSection.objects.map((o) => o.name)).toEqual(['Member_Events__dll']);
    expect(dloSection.unattributedObjects?.map((o) => o.name)).toEqual(['Meta_Only_Dlo__dll']);
  });

  it('records redacted FINISHED and FAILED Data Graph history by default, skips when recordHistory=false, and supports opt-in value retention', async () => {
    const host = createFakeHost({
      projects: [{ id: 'proj-gh', name: 'Graph Hist Proj', path: '/repos/gh' }]
    });

    const transport = createFakeTransport((_org, req) => {
      if (req.path.includes('/ssot/data-spaces')) {
        return ok({ dataSpaces: [{ name: 'default', label: 'Default' }] });
      }
      if (req.path.includes('fail_id')) {
        throw new Error('404 Graph record fail_id not found');
      }
      if (req.path.includes('/ssot/data-graphs/data/Unified_Profile_RT')) {
        return ok({ data: [{ jsonBlob: JSON.stringify({ ssot__Id__c: 'ui_42' }) }] }, 512, 24);
      }
      throw new Error(`Unexpected: ${req.method} ${req.path}`);
    });

    let retainValues = false;
    await createPlugin(host.zcc, { transport, retainGraphHistoryValues: () => retainValues });

    // 1. Manual lookup fetch records redacted FINISHED history by default
    await host.callRpc('graphs.query', {
      projectId: 'proj-gh',
      orgKey: 'd360-uat',
      dataspace: 'default',
      graphEntityName: 'Unified_Profile_RT',
      graphType: 'real-time',
      mode: 'lookup',
      lookupKeys: [{ fieldPath: 'ContactPointEmail__dlm.EmailAddress__c', value: 'maya@example.com' }],
      fields: 'UnifiedIndividual__dlm.ssot__Id__c',
      filters: "UnifiedIndividual__dlm.Email__c = 'maya@example.com'",
      noCache: true
    });

    // 2. Query with recordHistory=false does NOT add a history entry
    await host.callRpc('graphs.query', {
      projectId: 'proj-gh',
      recordHistory: false,
      orgKey: 'd360-uat',
      dataspace: 'default',
      graphEntityName: 'Unified_Profile_RT',
      graphType: 'real-time',
      mode: 'id',
      recordId: 'poll_id'
    });

    // 3. Failed fetch records redacted FAILED history with secret stripped from error & path
    await expect(
      host.callRpc('graphs.query', {
        projectId: 'proj-gh',
        orgKey: 'd360-uat',
        dataspace: 'retail',
        graphEntityName: 'Unified_Profile_RT',
        graphType: 'real-time',
        mode: 'id',
        recordId: 'fail_id'
      })
    ).rejects.toThrow(/404 Graph record fail_id not found/);

    const wb = await host.callRpc<ProjectWorkbenchState>('workbench.load', { projectId: 'proj-gh' });
    expect(wb.graphHistory).toHaveLength(2);
    expect(wb.graphHistory?.[0]).toMatchObject({
      graphEntityName: 'Unified_Profile_RT',
      dataspace: 'retail',
      mode: 'id',
      recordId: undefined,
      noCache: false,
      status: 'FAILED',
      recordCount: 0,
      error: '404 Graph record <REDACTED> not found'
    });
    expect(wb.graphHistory?.[0]?.requestPath).not.toContain('fail_id');
    expect(wb.graphHistory?.[0]?.requestPath).toContain('<REDACTED>');

    expect(wb.graphHistory?.[1]).toMatchObject({
      graphEntityName: 'Unified_Profile_RT',
      dataspace: 'default',
      mode: 'lookup',
      lookupKeys: [{ fieldPath: 'ContactPointEmail__dlm.EmailAddress__c', value: '' }],
      fields: 'UnifiedIndividual__dlm.ssot__Id__c',
      filters: undefined,
      status: 'FINISHED',
      recordCount: 1,
      latencyMs: 24,
      byteLength: 512
    });
    expect(wb.graphHistory?.[1]?.requestPath).not.toContain('maya@example.com');

    // 4. Opt-in retention stores raw lookup values and paths
    retainValues = true;
    await host.callRpc('graphs.query', {
      projectId: 'proj-gh',
      orgKey: 'd360-uat',
      dataspace: 'default',
      graphEntityName: 'Unified_Profile_RT',
      graphType: 'real-time',
      mode: 'lookup',
      lookupKeys: [{ fieldPath: 'ContactPointEmail__dlm.EmailAddress__c', value: 'maya@example.com' }],
      noCache: true
    });
    const optedIn = await host.callRpc<Array<{ lookupKeys: Array<{ value: string }>; requestPath: string }>>(
      'graphs.history',
      { projectId: 'proj-gh', limit: 1 }
    );
    expect(optedIn).toHaveLength(1);
    expect(optedIn[0].lookupKeys[0].value).toBe('maya@example.com');
    expect(optedIn[0].requestPath).toContain('maya%40example.com');

    // 5. Non-finite limits (NaN / Infinity) fall back safely without throwing
    const nanLimit = await host.callRpc<unknown[]>('graphs.history', { projectId: 'proj-gh', limit: Number.NaN });
    expect(nanLimit).toHaveLength(3);
    const infLimit = await host.callRpc<unknown[]>('graphs.history', { projectId: 'proj-gh', limit: Number.POSITIVE_INFINITY });
    expect(infLimit).toHaveLength(3);
  });

  it('isolates graph history persistence failures and loads up to 100 retained entries in workbench.load', async () => {
    const host = createFakeHost({
      projects: [{ id: 'proj-hist-cap', name: 'Cap Proj', path: '/repos/cap' }]
    });

    const transport = createFakeTransport((_org, req) => {
      if (req.path.includes('/ssot/data-spaces')) {
        return ok({ dataSpaces: [{ name: 'default', label: 'Default' }] });
      }
      if (req.path.includes('sf_boom')) {
        throw new Error('Salesforce upstream 503');
      }
      if (req.path.includes('/ssot/data-graphs/data/Unified_Profile_RT')) {
        return ok({ data: [{ jsonBlob: JSON.stringify({ ssot__Id__c: 'ui_1' }) }] }, 128, 10);
      }
      throw new Error(`Unexpected: ${req.method} ${req.path}`);
    });

    const { toolkit, store } = await createPlugin(host.zcc, { transport });

    // Seed 65 history entries and verify workbench.load returns all 65 (not truncated at 50)
    for (let i = 0; i < 65; i += 1) {
      store.recordGraphHistory({
        projectId: 'proj-hist-cap',
        orgKey: 'd360-uat',
        dataspace: i === 0 ? 'quiet_space' : 'default',
        graphEntityName: 'Unified_Profile_RT',
        graphType: 'real-time',
        mode: 'id',
        requestPath: `/services/data/v65.0/ssot/data-graphs/data/Unified_Profile_RT/<REDACTED>?dataspace=default`,
        status: 'FINISHED',
        recordCount: 1,
        latencyMs: 5,
        byteLength: 64
      });
    }
    const wb = await host.callRpc<ProjectWorkbenchState>('workbench.load', { projectId: 'proj-hist-cap' });
    expect(wb.graphHistory).toHaveLength(65);
    expect(wb.graphHistory?.some((h) => h.dataspace === 'quiet_space')).toBe(true);

    // Simulate a SQLite persistence failure during recordGraphHistory
    const spy = vi.spyOn(store, 'recordGraphHistory').mockImplementation(() => {
      throw new Error('SQLITE_FULL: database or disk is full');
    });

    // Successful query still succeeds despite history persistence failure
    const res = await toolkit.queryDataGraph(
      'd360-uat',
      { graphEntityName: 'Unified_Profile_RT', graphType: 'real-time', dataspace: 'default', mode: 'id', recordId: 'ok_1' },
      { projectId: 'proj-hist-cap', recordHistory: true }
    );
    expect(res.records).toHaveLength(1);

    // Failed query preserves the original Salesforce error instead of masking it with SQLITE_FULL
    await expect(
      toolkit.queryDataGraph(
        'd360-uat',
        { graphEntityName: 'Unified_Profile_RT', graphType: 'real-time', dataspace: 'default', mode: 'id', recordId: 'sf_boom' },
        { projectId: 'proj-hist-cap', recordHistory: true }
      )
    ).rejects.toThrow(/Salesforce upstream 503/);

    spy.mockRestore();
  });

  it('paginates /ssot/data-spaces across nextPageUrl pages, deduplicates, and guards against cycles', async () => {
    const host = createFakeHost({
      projects: [{ id: 'proj-ds-pages', name: 'DS Pages', path: '/repos/ds-pages' }]
    });
    const requestedPaths: string[] = [];
    const transport = createFakeTransport((_org, req) => {
      requestedPaths.push(req.path);
      if (req.path === '/services/data/v65.0/ssot/data-spaces') {
        return ok({
          totalSize: 3,
          dataSpaces: [
            { name: 'AU1_Market', label: 'AUS1_Market', prefix: 'AU1', status: 'Active' },
            { name: 'default', label: 'Default', status: 'Active' }
          ],
          nextPageUrl: '/services/data/v65.0/ssot/data-spaces?batchSize=2&offset=2'
        });
      }
      if (req.path === '/services/data/v65.0/ssot/data-spaces?batchSize=2&offset=2') {
        return ok({
          totalSize: 3,
          dataSpaces: [
            { name: 'default', label: 'Default Duplicate', status: 'Active' },
            { name: 'US1_Market', label: 'USA1_Market', prefix: 'US1', status: 'Active' }
          ],
          // Cycle back to page 1 to verify visitedPaths stops infinite looping
          nextPageUrl: '/services/data/v65.0/ssot/data-spaces'
        });
      }
      throw new Error(`Unexpected: ${req.method} ${req.path}`);
    });

    const { toolkit } = await createPlugin(host.zcc, { transport });
    const spaces = await toolkit.listDataSpaces('d360-uat', { refresh: true });

    expect(spaces.map((s) => s.name)).toEqual(['AU1_Market', 'default', 'US1_Market']);
    expect(requestedPaths.filter((p) => p.includes('/ssot/data-spaces'))).toEqual([
      '/services/data/v65.0/ssot/data-spaces',
      '/services/data/v65.0/ssot/data-spaces?batchSize=2&offset=2'
    ]);
  });

  it('paginates /ssot/data-spaces/{ds}/members across continuationToken nextPageUrl pages', async () => {
    const host = createFakeHost({
      projects: [{ id: 'proj-member-pages', name: 'Member Pages', path: '/repos/member-pages' }]
    });
    const transport = createFakeTransport((_org, req) => {
      if (req.path === '/services/data/v65.0/ssot/data-spaces') {
        return ok({ dataSpaces: [{ name: 'US1_Market', label: 'USA1_Market', prefix: 'US1' }] });
      }
      if (req.path === '/services/data/v65.0/ssot/data-spaces/US1_Market/members') {
        return ok({
          members: ['Page1_DLO__dll'],
          nextPageUrl: '/services/data/v65.0/ssot/data-spaces/US1_Market/members?batchSize=50&continuationToken=tok2'
        });
      }
      if (req.path === '/services/data/v65.0/ssot/data-spaces/US1_Market/members?batchSize=50&continuationToken=tok2') {
        return ok({
          members: ['Page2_DLO__dll']
        });
      }
      if (req.path.includes('/ssot/data-lake-objects')) {
        return ok({
          dataLakeObjects: [
            { name: 'Page1_DLO__dll', label: 'Page 1 DLO', fields: [] },
            { name: 'Page2_DLO__dll', label: 'Page 2 DLO', fields: [] },
            { name: 'Other_Space_DLO__dll', label: 'Other DLO', fields: [] }
          ]
        });
      }
      if (req.path.includes('/ssot/metadata')) return ok({ metadata: [] });
      if (req.path.includes('/ssot/calculated-insights')) return ok({ metadata: [] });
      if (req.path.includes('/ssot/data-graphs/metadata')) return ok({ dataGraphMetadata: [] });
      throw new Error(`Unexpected: ${req.method} ${req.path}`);
    });

    const { toolkit } = await createPlugin(host.zcc, { transport });
    const result = await toolkit.loadCatalogSection('d360-uat', 'US1_Market', { section: 'dlo' });
    expect(result.objects.map((o) => o.name)).toEqual(['Page1_DLO__dll', 'Page2_DLO__dll']);
  });

  it('fails open when /ssot/data-spaces/{ds}/members pagination is truncated or unparseable on a later page', async () => {
    const host = createFakeHost({
      projects: [{ id: 'proj-member-trunc', name: 'Member Trunc', path: '/repos/member-trunc' }]
    });
    const transport = createFakeTransport((_org, req) => {
      if (req.path === '/services/data/v65.0/ssot/data-spaces') {
        return ok({ dataSpaces: [{ name: 'US1_Market', label: 'USA1_Market', prefix: 'US1' }] });
      }
      if (req.path === '/services/data/v65.0/ssot/data-spaces/US1_Market/members') {
        return ok({
          members: ['Page1_DLO__dll'],
          nextPageUrl: '/services/data/v65.0/ssot/data-spaces/US1_Market/members?continuationToken=bad'
        });
      }
      if (req.path === '/services/data/v65.0/ssot/data-spaces/US1_Market/members?continuationToken=bad') {
        return ok({ unexpected: true });
      }
      if (req.path.includes('/ssot/data-lake-objects')) {
        return ok({
          dataLakeObjects: [
            { name: 'Page1_DLO__dll', label: 'Page 1 DLO', fields: [] },
            { name: 'Page2_DLO__dll', label: 'Page 2 DLO', fields: [] }
          ]
        });
      }
      throw new Error(`Unexpected: ${req.method} ${req.path}`);
    });

    const { toolkit } = await createPlugin(host.zcc, { transport });
    const result = await toolkit.loadCatalogSection('d360-uat', 'US1_Market', { section: 'dlo' });
    expect(result.objects.map((o) => o.name)).toEqual(['Page1_DLO__dll', 'Page2_DLO__dll']);
  });

it("skips caching /ssot/data-spaces when a cyclic continuation URL stops before reaching all spaces", async () => {
    const host = createFakeHost({
      projects: [{ id: "proj-ds-cycle", name: "DS Cycle", path: "/repos/ds-cycle" }]
    });
    let cyclic = true;
    const requestedPaths: string[] = [];
    const transport = createFakeTransport((_org, req) => {
      requestedPaths.push(req.path);
      if (req.path === "/services/data/v65.0/ssot/data-spaces") {
        return ok({
          totalSize: 3,
          dataSpaces: [{ name: "default", label: "Default" }],
          nextPageUrl: "/services/data/v65.0/ssot/data-spaces?offset=1"
        });
      }
      if (req.path === "/services/data/v65.0/ssot/data-spaces?offset=1") {
        return ok({
          totalSize: 3,
          dataSpaces: [{ name: "US1_Market", label: "USA", prefix: "US1" }],
          nextPageUrl: cyclic
            ? "/services/data/v65.0/ssot/data-spaces"
            : "/services/data/v65.0/ssot/data-spaces?offset=2"
        });
      }
      if (req.path === "/services/data/v65.0/ssot/data-spaces?offset=2") {
        return ok({
          totalSize: 3,
          dataSpaces: [{ name: "EU1_Market", label: "EMEA", prefix: "EU1" }]
        });
      }
      throw new Error(`Unexpected: ${req.method} ${req.path}`);
    });

    const { toolkit } = await createPlugin(host.zcc, { transport });
    const first = await toolkit.listDataSpaces("d360-uat");
    expect(first.map((s) => s.name)).toEqual(["default", "US1_Market"]);

    // Because the first discovery ended in a cycle, it must NOT be cached:
    // calling listDataSpaces() without refresh retries and discovers EU1_Market.
    cyclic = false;
    const second = await toolkit.listDataSpaces("d360-uat");
    expect(second.map((s) => s.name)).toEqual(["default", "US1_Market", "EU1_Market"]);

    // Now that discovery completed cleanly, a third call hits the cache.
    const countAfterSecond = requestedPaths.length;
    const third = await toolkit.listDataSpaces("d360-uat");
    expect(third.map((s) => s.name)).toEqual(["default", "US1_Market", "EU1_Market"]);
    expect(requestedPaths.length).toBe(countAfterSecond);
  });

  it("treats invalid continuation URLs as incomplete pagination in both Data Space discovery and member loading", async () => {
    const host = createFakeHost({
      projects: [{ id: "proj-invalid-next", name: "Invalid Next", path: "/repos/invalid-next" }]
    });
    let invalidDataSpacesNext = true;
    let dsCalls = 0;
    const transport = createFakeTransport((_org, req) => {
      if (req.path === "/services/data/v65.0/ssot/data-spaces") {
        dsCalls += 1;
        return ok({
          totalSize: 2,
          dataSpaces: [{ name: "US1_Market", label: "USA", prefix: "US1" }],
          ...(invalidDataSpacesNext ? { nextPageUrl: "https://evil.example/not-salesforce" } : {})
        });
      }
      if (req.path === "/services/data/v65.0/ssot/data-spaces/US1_Market/members") {
        return ok({
          members: ["Page1_DLO__dll"],
          nextPageUrl: "not-a-valid-continuation-url"
        });
      }
      if (req.path.includes("/ssot/data-lake-objects")) {
        return ok({
          dataLakeObjects: [
            { name: "Page1_DLO__dll", label: "Page 1 DLO", fields: [] },
            { name: "Page2_DLO__dll", label: "Page 2 DLO", fields: [] }
          ]
        });
      }
      throw new Error(`Unexpected: ${req.method} ${req.path}`);
    });

    const { toolkit } = await createPlugin(host.zcc, { transport });
    // 1. Invalid continuation in /ssot/data-spaces skips caching
    await toolkit.listDataSpaces("d360-uat");
    invalidDataSpacesNext = false;
    await toolkit.listDataSpaces("d360-uat");
    expect(dsCalls).toBe(2);

    // 2. Invalid continuation in /ssot/data-spaces/{ds}/members fails open so Page2_DLO__dll is not dropped
    const dloSection = await toolkit.loadCatalogSection("d360-uat", "US1_Market", { section: "dlo" });
    expect(dloSection.objects.map((o) => o.name)).toEqual(["Page1_DLO__dll", "Page2_DLO__dll"]);
  });
});
