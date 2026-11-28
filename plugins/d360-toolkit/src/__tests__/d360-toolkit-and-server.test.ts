import { describe, expect, it, vi } from 'vitest';
import createPlugin from '../../server.ts';
import type { ConnectRequest, ConnectResponse, SfTransport } from '../server/sf-transport.ts';
import type {
  DataGraphQueryResult,
  DataGraphSummary,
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

  it('keeps a single history entry when polling reaches its limit and the query later finishes', async () => {
    const host = createFakeHost({ projects: [{ id: 'proj-sql', name: 'SQL', path: '/repos/sql' }] });
    let finished = false;
    const transport = createFakeTransport(() => ok({
      queryId: 'slow-query',
      status: { completionStatus: finished ? 'FINISHED' : 'RUNNING', rowCount: finished ? 12 : 0 }
    }));
    await createPlugin(host.zcc, { transport, sleep: async () => {} });
    const tool = host.agentTools.get('d360_query_sql')!;
    await expect(tool.execute({ sql: 'SELECT 1' }, { projectId: 'proj-sql' })).resolves.toMatchObject({ status: 'RUNNING' });
    const loadHistory = async () => (await host.callRpc<ProjectWorkbenchState>('workbench.load', { projectId: 'proj-sql' })).history;
    expect(await loadHistory()).toMatchObject([{ sql: 'SELECT 1', status: 'RUNNING' }]);
    finished = true;
    const poll = () => host.callRpc('sql.status', { orgKey: 'd360-uat', queryId: 'slow-query' });
    await Promise.all([poll(), poll()]);
    expect(await loadHistory()).toMatchObject([{ sql: 'SELECT 1', status: 'FINISHED', rowCount: 12 }]);
  });

  it('wires project workbench, org prefs, fast-load catalog cache, and lazy unmapped DMOs', async () => {
    const host = createFakeHost({
      projects: [{ id: 'proj-1', name: 'Retail D360', path: '/repos/retail-d360' }],
      initialSettings: { defaultApiVersion: 'v65.0', sfPath: 'sf' }
    });

    const transport = createFakeTransport((_org, req) => {
      if (req.path.includes('/ssot/data-spaces')) {
        return ok({ dataSpaces: [{ name: 'default', label: 'Default' }, { name: 'retail', label: 'Retail' }] });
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
              fields: [{ name: 'event_id__c', type: 'TEXT', isPrimaryKey: true }],
              totalRecords: 4200
            }
          ]
        });
      }
      if (req.path.includes('/ssot/calculated-insights')) {
        return ok({
          collection: [
            {
              apiName: 'Customer_LTV__cio',
              displayName: 'Customer LTV',
              dimensions: [{ name: 'individual_id__c', type: 'TEXT' }],
              measures: [{ name: 'ltv_amount__c', type: 'NUMBER' }]
            }
          ]
        });
      }
      if (req.path.includes('/ssot/data-model-objects?')) {
        return ok({
          dataModelObjects: [
            { name: 'Unused_Custom__dlm', label: 'Unused Custom', isEnabled: false, fields: [] }
          ]
        });
      }
      if (req.path.includes('/ssot/data-model-objects/Extra__dlm')) {
        return ok({
          name: 'Extra__dlm',
          label: 'Extra DMO',
          fields: [{ name: 'id__c', type: 'TEXT', isPrimaryKey: true }]
        });
      }
      throw new Error(`Unexpected path: ${req.path}`);
    });

    await createPlugin(host.zcc, { transport, sleep: async () => {} });

    // Workbench auto-detects .sf/config.json target-org and initializes default tab
    const wb = await host.callRpc<ProjectWorkbenchState>('workbench.load', { projectId: 'proj-1' });
    expect(wb.projectName).toBe('Retail D360');
    expect(wb.binding.orgKey).toBe('d360-uat');
    expect(wb.binding.detectedSfDefaultOrg).toBe('d360-uat');
    expect(wb.tabs).toHaveLength(1);

    // Org prefs & project binding
    await host.callRpc('orgs.setPrefs', { orgKey: 'd360-uat', apiVersion: 'v66.0', isProdOverride: true });
    const orgs = await host.callRpc<SfOrgSummary[]>('orgs.list', { projectId: 'proj-1' });
    expect(orgs.find((o) => o.alias === 'd360-uat')?.apiVersion).toBe('v66.0');
    expect(orgs.find((o) => o.alias === 'd360-uat')?.isProd).toBe(true);

    await expect(
      host.callRpc('orgs.setPrefs', { orgKey: 'd360-uat', apiVersion: 'bad-ver' })
    ).rejects.toThrow(/Invalid Salesforce API version/);

    await host.callRpc('orgs.bindProject', { projectId: 'proj-1', orgKey: 'd360-uat', dataspace: 'retail' });
    const spaces = await host.callRpc<Array<{ name: string }>>('dataspaces.list', { orgKey: 'd360-uat' });
    expect(spaces.map((s) => s.name)).toEqual(['default', 'retail']);

    // Fast-load catalog fetches metadata + DLOs + CIs, caches in SQLite (no DMO pagination yet)
    const cat1 = await host.callRpc<SchemaCatalog>('catalog.get', { orgKey: 'd360-uat', dataspace: 'retail' });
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
    expect(transport.calls.length).toBe(callCountAfterFirst);

    // Enabling includeUnmappedDmos triggers lazy /ssot/data-model-objects pagination
    const cat3 = await host.callRpc<SchemaCatalog>('catalog.get', {
      orgKey: 'd360-uat',
      dataspace: 'retail',
      includeUnmappedDmos: true
    });
    expect(cat3.includesUnmappedDmos).toBe(true);
    expect(cat3.objects.some((o) => o.name === 'Unused_Custom__dlm' && !o.mapped)).toBe(true);

    // describeObject serves cached objects directly and fetches uncached objects from Salesforce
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

    // Agent MCP tool `d360_query_sql` enforces cell truncation & 200 max row cap
    statusPolls = 1;
    const sqlTool = host.agentTools.get('d360_query_sql');
    expect(sqlTool).toBeDefined();
    const agentRes = (await sqlTool!.execute(
      { sql: 'SELECT ssot__Id__c, payload FROM ssot__Individual__dlm', maxRows: 500 },
      { projectId: 'proj-sql' }
    )) as SqlExecutionResult;
    expect(agentRes.status).toBe('FINISHED');
    expect(String(agentRes.rows[0][1])).toContain('… [truncated]');
    expect(agentRes.warnings.some((w) => w.includes('caller cap: 200'))).toBe(true);

    // Verify strictly 4 read-only MCP agent tools (no refresh, no connect)
    expect(Array.from(host.agentTools.keys()).sort()).toEqual([
      'd360_describe_object',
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
      if (req.path.includes('/ssot/calculated-insights')) return ok({ collection: [] });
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
    expect(queryRes.warnings.some((w) => w.includes('live=true'))).toBe(true);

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
  it('disconnects an org via orgs.disconnect and clears matching project binding and org metadata', async () => {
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
    expect(wb.binding.dataspace).toBe('default');
  });
});
