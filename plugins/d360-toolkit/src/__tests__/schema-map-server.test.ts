import { describe, expect, it } from 'vitest';
import createPlugin from '../../server.ts';
import {
  buildSchemaGraphNode,
  buildSchemaGraphSummary,
  isInactiveRelationship,
  runBoundedConcurrency
} from '../server/schema-graph-service.ts';
import type { ConnectRequest, ConnectResponse, SfTransport } from '../server/sf-transport.ts';
import { sanitizeSchemaMapPositions, WorkbenchStore } from '../server/workbench-store.ts';
import type {
  D360ObjectSummary,
  SchemaCatalog,
  SchemaGraphSummaryResult,
  SchemaMapLayoutState,
  SchemaMapSyncSummary,
  SfOrgSummary
} from '../shared/types.ts';
import { createFakeHost, createMemoryPluginDb } from './fake-host.ts';

function ok<T>(data: T): ConnectResponse<T> {
  return { status: 200, data, byteLength: 256, latencyMs: 12, transportMode: 'native-fetch' };
}

function makeSampleCatalog(): SchemaCatalog {
  const individual: D360ObjectSummary = {
    name: 'ssot__Individual__dlm',
    displayName: 'Individual',
    kind: 'dmo',
    category: 'Profile',
    mapped: true,
    fields: [
      { name: 'ssot__Id__c', type: 'TEXT', isPrimaryKey: true, keyQualifier: 'KQ_Id__c' },
      { name: 'KQ_Id__c', type: 'TEXT' },
      { name: 'ssot__FirstName__c', type: 'TEXT' }
    ],
    relationships: [
      {
        name: 'Rel_Email_Individual',
        fromObject: 'ssot__ContactPointEmail__dlm',
        fromField: 'ssot__PartyId__c',
        toObject: 'ssot__Individual__dlm',
        toField: 'ssot__Id__c',
        cardinality: 'NTOONE',
        status: 'ACTIVE'
      },
      {
        name: 'Rel_Legacy_Inactive',
        fromObject: 'ssot__SalesOrder__dlm',
        fromField: 'ssot__SoldToCustomerId__c',
        toObject: 'ssot__Individual__dlm',
        toField: 'ssot__Id__c',
        cardinality: 'NTOONE',
        status: 'INACTIVE'
      }
    ]
  };

  const email: D360ObjectSummary = {
    name: 'ssot__ContactPointEmail__dlm',
    displayName: 'Contact Point Email',
    kind: 'dmo',
    category: 'Profile',
    mapped: true,
    fields: [
      { name: 'ssot__Id__c', type: 'TEXT', isPrimaryKey: true },
      { name: 'ssot__PartyId__c', type: 'TEXT', isForeignKey: true, keyQualifier: 'KQ_PartyId__c' },
      { name: 'KQ_PartyId__c', type: 'TEXT' }
    ]
  };

  const order: D360ObjectSummary = {
    name: 'ssot__SalesOrder__dlm',
    displayName: 'Sales Order',
    kind: 'dmo',
    category: 'Engagement',
    mapped: true,
    fields: [
      { name: 'ssot__Id__c', type: 'TEXT', isPrimaryKey: true },
      { name: 'ssot__SoldToCustomerId__c', type: 'TEXT', isForeignKey: true }
    ],
    relationships: [
      {
        name: 'Rel_Order_Email',
        fromObject: 'ssot__SalesOrder__dlm',
        fromField: 'ssot__EmailId__c',
        toObject: 'ssot__ContactPointEmail__dlm',
        toField: 'ssot__Id__c',
        cardinality: 'NTOONE',
        status: 'ACTIVE'
      }
    ]
  };

  const rawDlo: D360ObjectSummary = {
    name: 'CRM_Contact__dll',
    displayName: 'CRM Contact',
    kind: 'dlo',
    mapped: true,
    fields: [{ name: 'Id__c', type: 'TEXT', isPrimaryKey: true }]
  };

  return {
    orgKey: 'd360-dev',
    dataspace: 'default',
    dataspacePrefix: 'ds1_',
    cachedAt: 1700000000000,
    includesUnmappedDmos: false,
    objects: [individual, email, order, rawDlo]
  };
}

function createFakeTransport(
  handler: (orgKey: string, req: ConnectRequest) => ConnectResponse | Promise<ConnectResponse>
): SfTransport {
  const orgs: SfOrgSummary[] = [
    {
      alias: 'd360-dev',
      username: 'user@d360.dev',
      instanceUrl: 'https://d360.my.salesforce.com',
      isDefaultUsername: true,
      isScratch: false,
      isSandbox: true,
      isDevHub: false,
      environment: 'sandbox',
      isProd: false,
      apiVersion: 'v65.0',
      defaultDataspace: 'default',
      transportMode: 'native-fetch'
    }
  ];
  return {
    async listOrgs() {
      return orgs;
    },
    async loginOrg() {
      return orgs;
    },
    async logoutOrg() {
      return orgs;
    },
    async request<T = unknown>(orgKey: string, req: ConnectRequest): Promise<ConnectResponse<T>> {
      return (await handler(orgKey, req)) as ConnectResponse<T>;
    },
    detectProjectDefaultOrg() {
      return 'd360-dev';
    },
    clearSessionCache() {
      // noop
    }
  };
}

describe('schema-graph-service pure helpers', () => {
  it('identifies inactive relationships case-insensitively', () => {
    expect(isInactiveRelationship({ status: 'INACTIVE' })).toBe(true);
    expect(isInactiveRelationship({ status: ' inactive ' })).toBe(true);
    expect(isInactiveRelationship({ status: 'ACTIVE' })).toBe(false);
    expect(isInactiveRelationship({})).toBe(false);
  });

  it('builds compact SchemaGraphSummaryNode with PK, FK, and KQ metadata', () => {
    const catalog = makeSampleCatalog();
    const node = buildSchemaGraphNode(catalog.objects[0]);
    expect(node.primaryKeys).toEqual(['ssot__Id__c']);
    expect(node.foreignKeys).toEqual([]);
    expect(node.keyQualifiers).toEqual(['KQ_Id__c']);
    expect(node.fieldCount).toBe(3);
    expect(node.category).toBe('Profile');
  });

  it('summarizes schema graph with kind filter, focus neighborhood, inactive toggle, and maxObjects cap', () => {
    const catalog = makeSampleCatalog();

    // Default kind = 'dmo', inactive excluded
    const dmoSummary = buildSchemaGraphSummary(catalog);
    expect(dmoSummary.nodes.map((n) => n.name)).not.toContain('CRM_Contact__dll');
    expect(dmoSummary.edges.map((e) => e.name)).toEqual(['Rel_Email_Individual', 'Rel_Order_Email']);
    expect(dmoSummary.truncated).toBe(false);

    // Include inactive & kind = 'all'
    const fullSummary = buildSchemaGraphSummary(catalog, { kind: 'all', includeInactive: true });
    expect(fullSummary.totalObjects).toBe(4);
    expect(fullSummary.edges.some((e) => e.name === 'Rel_Legacy_Inactive')).toBe(true);

    // 1-hop neighborhood around Individual (without inactive: only Individual + Email)
    const hop1 = buildSchemaGraphSummary(catalog, {
      focusObject: 'ssot__Individual__dlm',
      hops: 1,
      includeInactive: false
    });
    expect(hop1.nodes.map((n) => n.name)).toEqual([
      'ssot__Individual__dlm',
      'ssot__ContactPointEmail__dlm'
    ]);

    // 2-hop neighborhood around Individual reaches SalesOrder via Email
    const hop2 = buildSchemaGraphSummary(catalog, {
      focusObject: 'ssot__Individual__dlm',
      hops: 2,
      includeInactive: false
    });
    expect(hop2.nodes.map((n) => n.name)).toEqual([
      'ssot__Individual__dlm',
      'ssot__ContactPointEmail__dlm',
      'ssot__SalesOrder__dlm'
    ]);

    // maxObjects truncation
    const capped = buildSchemaGraphSummary(catalog, { kind: 'all', maxObjects: 2 });
    expect(capped.returnedObjects).toBe(2);
    expect(capped.totalObjects).toBe(4);
    expect(capped.truncated).toBe(true);
  });

  it('executes runBoundedConcurrency respecting concurrency bound and isolating failures', async () => {
    let active = 0;
    let peak = 0;
    const items = [1, 2, 3, 4, 5, 6];
    const results = await runBoundedConcurrency(items, 2, async (n) => {
      active += 1;
      peak = Math.max(peak, active);
      await new Promise((r) => setTimeout(r, 5));
      active -= 1;
      if (n === 4) throw new Error('boom-4');
      return n * 10;
    });

    expect(peak).toBeLessThanOrEqual(2);
    expect(results[0]).toEqual({ status: 'fulfilled', value: 10 });
    expect(results[3].status).toBe('rejected');
    expect(results[5]).toEqual({ status: 'fulfilled', value: 60 });
  });
});

describe('WorkbenchStore schema map persistence & catalog relationship merge', () => {
  it('sanitizes layout positions and supports get/save/delete/org-cleanup', () => {
    const db = createMemoryPluginDb();
    const store = new WorkbenchStore(db);

    expect(
      sanitizeSchemaMapPositions({
        Good: { x: 100.4, y: 200.6 },
        BadNaN: { x: Number.NaN, y: 10 },
        BadType: 'nope',
        '  ': { x: 10, y: 20 }
      })
    ).toEqual({ Good: { x: 100, y: 201 } });

    expect(store.getSchemaMapLayout('proj-1', 'd360-dev', 'default')).toBeNull();

    const saved = store.saveSchemaMapLayout({
      projectId: 'proj-1',
      orgKey: 'd360-dev',
      dataspace: 'default',
      positions: {
        ssot__Individual__dlm: { x: 120, y: 80 },
        ssot__SalesOrder__dlm: { x: 420, y: 160 }
      }
    });
    expect(saved.positions).toEqual({
      ssot__Individual__dlm: { x: 120, y: 80 },
      ssot__SalesOrder__dlm: { x: 420, y: 160 }
    });

    const reloaded = store.getSchemaMapLayout('proj-1', 'd360-dev', 'default');
    expect(reloaded?.positions).toEqual(saved.positions);

    store.deleteSchemaMapLayout('proj-1', 'd360-dev', 'default');
    expect(store.getSchemaMapLayout('proj-1', 'd360-dev', 'default')).toBeNull();

    // Clear org data removes persisted layouts for that org
    store.saveSchemaMapLayout({
      projectId: 'proj-1',
      orgKey: 'd360-dev',
      dataspace: 'default',
      positions: { A: { x: 12, y: 24 } }
    });
    store.clearOrgConnectionData(['d360-dev']);
    expect(store.getSchemaMapLayout('proj-1', 'd360-dev', 'default')).toBeNull();
  });

  it('merges newly fetched relationships into cached catalog with fresh status/cardinality precedence and optional replace', () => {
    const db = createMemoryPluginDb();
    const store = new WorkbenchStore(db);
    const catalog = makeSampleCatalog();
    store.saveCachedCatalog(catalog);

    // Fresh status & cardinality overwrite stale cached values
    const updated = store.mergeObjectRelationshipsIntoCatalogCache(
      'd360-dev',
      'default',
      new Map([
        [
          'ssot__individual__dlm',
          [
            {
              name: 'Rel_Email_Individual',
              fromObject: 'ssot__ContactPointEmail__dlm',
              fromField: 'ssot__PartyId__c',
              toObject: 'ssot__Individual__dlm',
              toField: 'ssot__Id__c',
              cardinality: 'ONETOONE',
              status: 'INACTIVE'
            }
          ]
        ]
      ])
    );

    expect(updated).not.toBeNull();
    const indObj = updated!.objects.find((o) => o.name === 'ssot__Individual__dlm');
    const rel = indObj?.relationships?.find((r) => r.name === 'Rel_Email_Individual');
    expect(rel?.status).toBe('INACTIVE');
    expect(rel?.cardinality).toBe('ONETOONE');
    expect(updated!.objects[0].fields.length).toBe(3);

    // Replace mode clears deleted relationships including empty responses
    const replaced = store.mergeObjectRelationshipsIntoCatalogCache(
      'd360-dev',
      'default',
      new Map([['ssot__individual__dlm', []]]),
      { replace: true }
    );
    const clearedInd = replaced!.objects.find((o) => o.name === 'ssot__Individual__dlm');
    expect(clearedInd?.relationships ?? []).toEqual([]);

    expect(
      store.mergeObjectRelationshipsIntoCatalogCache('missing-org', 'default', new Map([['a', []]]))
    ).toBeNull();
  });
});

describe('Schema Map RPCs and d360_get_schema_graph MCP tool', () => {
  it('supports catalog.relationships (includeInactive + persistToCache), syncAllRelationships, schemaMap layout RPCs, and d360_get_schema_graph', async () => {
    const host = createFakeHost({
      projects: [{ id: 'proj-sm', name: 'Schema Map Project', path: '/repos/sm' }]
    });

    const relCalls: string[] = [];
    const transport = createFakeTransport((_org, req) => {
      if (req.path.includes('/ssot/data-spaces')) {
        return ok({
          dataSpaces: [{ name: 'default', label: 'Default', dataSpacePrefix: 'ds1_', status: 'ACTIVE' }]
        });
      }
      if (req.path.includes('/ssot/metadata')) {
        return ok({
          metadata: [
            {
              name: 'ssot__Individual__dlm',
              displayName: 'Individual',
              category: 'Profile',
              fields: [
                { name: 'ssot__Id__c', type: 'TEXT', isPrimaryKey: true, keyQualifier: 'KQ_Id__c' },
                { name: 'KQ_Id__c', type: 'TEXT' }
              ],
              relationships: []
            },
            {
              name: 'ssot__ContactPointEmail__dlm',
              displayName: 'Contact Point Email',
              category: 'Profile',
              fields: [
                { name: 'ssot__Id__c', type: 'TEXT', isPrimaryKey: true },
                { name: 'ssot__PartyId__c', type: 'TEXT', isForeignKey: true }
              ],
              relationships: []
            },
            {
              name: 'ssot__BrokenDmo__dlm',
              displayName: 'Broken DMO',
              category: 'Other',
              fields: [{ name: 'ssot__Id__c', type: 'TEXT', isPrimaryKey: true }],
              relationships: []
            }
          ]
        });
      }
      if (req.path.includes('/ssot/data-model-objects/ssot__Individual__dlm/relationships')) {
        relCalls.push('ssot__Individual__dlm');
        return ok({
          relationships: [
            {
              name: 'Rel_Email_Individual',
              fromEntity: 'ssot__ContactPointEmail__dlm',
              fromEntityAttribute: 'ssot__PartyId__c',
              toEntity: 'ssot__Individual__dlm',
              toEntityAttribute: 'ssot__Id__c',
              cardinality: 'NTOONE',
              status: 'ACTIVE'
            },
            {
              name: 'Rel_Inactive_Edge',
              fromEntity: 'ssot__BrokenDmo__dlm',
              fromEntityAttribute: 'ssot__Id__c',
              toEntity: 'ssot__Individual__dlm',
              toEntityAttribute: 'ssot__Id__c',
              cardinality: 'NTOONE',
              status: 'INACTIVE'
            }
          ]
        });
      }
      if (req.path.includes('/ssot/data-model-objects/ssot__ContactPointEmail__dlm/relationships')) {
        relCalls.push('ssot__ContactPointEmail__dlm');
        return ok({ relationships: [] });
      }
      if (req.path.includes('/ssot/data-model-objects/ssot__BrokenDmo__dlm/relationships')) {
        relCalls.push('ssot__BrokenDmo__dlm');
        throw new Error('Simulated DMO relationship failure');
      }
      if (req.path.includes('/ssot/data-model-objects/ssot__UncachedDmo__dlm')) {
        return ok({
          name: 'ssot__UncachedDmo__dlm',
          displayName: 'Contact Point Email',
          fields: [{ name: 'ssot__Id__c', type: 'TEXT', isPrimaryKey: true }],
          relationships: [
            {
              name: 'Rel_From_Describe',
              fromEntity: 'ssot__ContactPointEmail__dlm',
              fromEntityAttribute: 'ssot__PartyId__c',
              toEntity: 'ssot__Individual__dlm',
              toEntityAttribute: 'ssot__Id__c',
              cardinality: 'NTOONE',
              status: 'ACTIVE'
            }
          ]
        });
      }
      return ok({});
    });

    await createPlugin(host.zcc, { transport });

    // Bind project to org + dataspace
    await host.callRpc('orgs.bindProject', {
      projectId: 'proj-sm',
      orgKey: 'd360-dev',
      dataspace: 'default'
    });

    // Populate catalog cache
    await host.callRpc('catalog.get', { orgKey: 'd360-dev', dataspace: 'default', refresh: true });

    // 1. catalog.relationships with includeInactive: false vs true + persistToCache
    const activeOnly = await host.callRpc<Array<{ name?: string }>>('catalog.relationships', {
      orgKey: 'd360-dev',
      dataspace: 'default',
      objectName: 'ssot__Individual__dlm',
      includeInactive: false
    });
    expect(activeOnly.map((r) => r.name)).toEqual(['Rel_Email_Individual']);

    const withInactive = await host.callRpc<Array<{ name?: string; status?: string }>>('catalog.relationships', {
      orgKey: 'd360-dev',
      dataspace: 'default',
      objectName: 'ssot__Individual__dlm',
      includeInactive: true,
      persistToCache: true
    });
    expect(withInactive.map((r) => r.name)).toEqual(['Rel_Email_Individual', 'Rel_Inactive_Edge']);

    // Verify persisted to SQLite catalog cache
    const cachedAfterHydrate = await host.callRpc<SchemaCatalog>('catalog.getCached', {
      orgKey: 'd360-dev',
      dataspace: 'default'
    });
    const indObj = cachedAfterHydrate.objects.find((o) => o.name === 'ssot__Individual__dlm');
    expect(indObj?.relationships?.length).toBe(2);

    // 2. describeObject fallback includes relationships
    const described = await host.callRpc<D360ObjectSummary>('catalog.describe', {
      orgKey: 'd360-dev',
      dataspace: 'default',
      objectName: 'ssot__UncachedDmo__dlm'
    });
    expect(described.relationships?.some((r) => r.name === 'Rel_From_Describe')).toBe(true);

    // 3. catalog.syncAllRelationships handles partial failure gracefully and persists successes
    const syncRes = await host.callRpc<SchemaMapSyncSummary>('catalog.syncAllRelationships', {
      orgKey: 'd360-dev',
      dataspace: 'default',
      concurrency: 2
    });
    expect(syncRes.totalDmos).toBe(3);
    expect(syncRes.syncedDmos).toBe(2);
    expect(syncRes.failedDmos).toBe(1);
    expect(syncRes.totalRelationships).toBeGreaterThanOrEqual(2);
    expect(syncRes.objects.length).toBe(3);

    // 4. schemaMap layout RPCs + validation
    expect(
      await host.callRpc<SchemaMapLayoutState | null>('schemaMap.getLayout', {
        projectId: 'proj-sm',
        orgKey: 'd360-dev',
        dataspace: 'default'
      })
    ).toBeNull();

    const savedLayout = await host.callRpc<SchemaMapLayoutState>('schemaMap.saveLayout', {
      projectId: 'proj-sm',
      orgKey: 'd360-dev',
      dataspace: 'default',
      positions: { ssot__Individual__dlm: { x: 64, y: 128 } }
    });
    expect(savedLayout.positions.ssot__Individual__dlm).toEqual({ x: 64, y: 128 });

    await expect(
      host.callRpc('schemaMap.saveLayout', {
        projectId: 'proj-sm',
        orgKey: 'd360-dev',
        dataspace: 'default',
        positions: 'invalid'
      })
    ).rejects.toThrow(/Invalid positions/);

    await host.callRpc('schemaMap.resetLayout', {
      projectId: 'proj-sm',
      orgKey: 'd360-dev',
      dataspace: 'default'
    });
    expect(
      await host.callRpc<SchemaMapLayoutState | null>('schemaMap.getLayout', {
        projectId: 'proj-sm',
        orgKey: 'd360-dev',
        dataspace: 'default'
      })
    ).toBeNull();

    // 5. d360_get_schema_graph MCP tool
    const graphTool = host.agentTools.get('d360_get_schema_graph');
    expect(graphTool).toBeDefined();

    const graphRes = (await graphTool!.execute(
      { focusObject: 'ssot__Individual__dlm', hops: 1, includeInactive: false, maxObjects: 10 },
      { projectId: 'proj-sm' }
    )) as SchemaGraphSummaryResult;
    expect(graphRes.org).toBe('d360-dev');
    expect(graphRes.dataspace).toBe('default');
    expect(graphRes.nodes.map((n) => n.name)).toContain('ssot__Individual__dlm');
    expect(graphRes.nodes.map((n) => n.name)).toContain('ssot__ContactPointEmail__dlm');
    expect(graphRes.edges.map((e) => e.name)).toEqual(['Rel_Email_Individual']);

    // includeInactive: true reveals the inactive edge
    const graphWithInactive = (await graphTool!.execute(
      { kind: 'all', includeInactive: true },
      { projectId: 'proj-sm' }
    )) as SchemaGraphSummaryResult;
    expect(graphWithInactive.edges.some((e) => e.name === 'Rel_Inactive_Edge')).toBe(true);
    expect(relCalls.length).toBeGreaterThanOrEqual(3);
  });

  it('reconciles deleted relationships and updated status/cardinality on sync while preserving cached edges on failed DMOs', async () => {
    const host = createFakeHost({
      projects: [{ id: 'proj-reconcile', name: 'Reconcile Project', path: '/repos/rec' }]
    });

    let syncPhase: 'initial' | 'updated' = 'initial';
    const transport = createFakeTransport((_org, req) => {
      if (req.path.includes('/ssot/data-spaces')) {
        return ok({
          dataSpaces: [{ name: 'default', label: 'Default', dataSpacePrefix: 'ds1_', status: 'ACTIVE' }]
        });
      }
      if (req.path.includes('/ssot/metadata')) {
        return ok({
          metadata: [
            {
              name: 'ssot__Individual__dlm',
              displayName: 'Individual',
              category: 'Profile',
              fields: [{ name: 'ssot__Id__c', type: 'TEXT', isPrimaryKey: true }],
              relationships: []
            },
            {
              name: 'ssot__ContactPointEmail__dlm',
              displayName: 'Contact Point Email',
              category: 'Profile',
              fields: [
                { name: 'ssot__Id__c', type: 'TEXT', isPrimaryKey: true },
                { name: 'ssot__PartyId__c', type: 'TEXT', isForeignKey: true }
              ],
              relationships: []
            },
            {
              name: 'ssot__SalesOrder__dlm',
              displayName: 'Sales Order',
              category: 'Engagement',
              fields: [
                { name: 'ssot__Id__c', type: 'TEXT', isPrimaryKey: true },
                { name: 'ssot__SoldToCustomerId__c', type: 'TEXT', isForeignKey: true }
              ],
              relationships: []
            }
          ]
        });
      }
      if (req.path.includes('/ssot/data-model-objects/ssot__Individual__dlm/relationships')) {
        if (syncPhase === 'initial') {
          return ok({
            relationships: [
              {
                name: 'Rel_Email_Individual',
                fromEntity: 'ssot__ContactPointEmail__dlm',
                fromEntityAttribute: 'ssot__PartyId__c',
                toEntity: 'ssot__Individual__dlm',
                toEntityAttribute: 'ssot__Id__c',
                cardinality: 'NTOONE',
                status: 'ACTIVE'
              },
              {
                name: 'Rel_To_Be_Deleted',
                fromEntity: 'ssot__SalesOrder__dlm',
                fromEntityAttribute: 'ssot__SoldToCustomerId__c',
                toEntity: 'ssot__Individual__dlm',
                toEntityAttribute: 'ssot__Id__c',
                cardinality: 'NTOONE',
                status: 'ACTIVE'
              }
            ]
          });
        }
        // Updated: Rel_To_Be_Deleted removed; Rel_Email_Individual flipped to INACTIVE & ONETOONE
        return ok({
          relationships: [
            {
              name: 'Rel_Email_Individual',
              fromEntity: 'ssot__ContactPointEmail__dlm',
              fromEntityAttribute: 'ssot__PartyId__c',
              toEntity: 'ssot__Individual__dlm',
              toEntityAttribute: 'ssot__Id__c',
              cardinality: 'ONETOONE',
              status: 'INACTIVE'
            }
          ]
        });
      }
      if (req.path.includes('/ssot/data-model-objects/ssot__ContactPointEmail__dlm/relationships')) {
        if (syncPhase === 'initial') {
          return ok({
            relationships: [
              {
                name: 'Rel_Email_Cleared',
                fromEntity: 'ssot__ContactPointEmail__dlm',
                fromEntityAttribute: 'ssot__PartyId__c',
                toEntity: 'ssot__Individual__dlm',
                toEntityAttribute: 'ssot__Id__c',
                cardinality: 'NTOONE',
                status: 'ACTIVE'
              }
            ]
          });
        }
        // Updated: empty response must clear cached relationships for this DMO
        return ok({ relationships: [] });
      }
      if (req.path.includes('/ssot/data-model-objects/ssot__SalesOrder__dlm/relationships')) {
        if (syncPhase === 'initial') {
          return ok({
            relationships: [
              {
                name: 'Rel_Order_KeptOnError',
                fromEntity: 'ssot__SalesOrder__dlm',
                fromEntityAttribute: 'ssot__SoldToCustomerId__c',
                toEntity: 'ssot__Individual__dlm',
                toEntityAttribute: 'ssot__Id__c',
                cardinality: 'NTOONE',
                status: 'ACTIVE'
              }
            ]
          });
        }
        // Updated: transient error must retain previously cached relationship
        throw new Error('Transient Salesforce timeout');
      }
      return ok({});
    });

    await createPlugin(host.zcc, { transport });
    await host.callRpc('orgs.bindProject', {
      projectId: 'proj-reconcile',
      orgKey: 'd360-dev',
      dataspace: 'default'
    });
    await host.callRpc('catalog.get', { orgKey: 'd360-dev', dataspace: 'default', refresh: true });

    // Initial sync populates all 3 DMOs
    const firstSync = await host.callRpc<SchemaMapSyncSummary>('catalog.syncAllRelationships', {
      orgKey: 'd360-dev',
      dataspace: 'default'
    });
    expect(firstSync.syncedDmos).toBe(3);
    expect(firstSync.failedDmos).toBe(0);

    // Second sync reconciles deletions, empty responses, and status/cardinality updates while preserving failed DMO cache
    syncPhase = 'updated';
    const secondSync = await host.callRpc<SchemaMapSyncSummary>('catalog.syncAllRelationships', {
      orgKey: 'd360-dev',
      dataspace: 'default'
    });
    expect(secondSync.syncedDmos).toBe(2);
    expect(secondSync.failedDmos).toBe(1);

    const cached = await host.callRpc<SchemaCatalog>('catalog.getCached', {
      orgKey: 'd360-dev',
      dataspace: 'default'
    });
    const ind = cached.objects.find((o) => o.name === 'ssot__Individual__dlm')!;
    expect(ind.relationships?.map((r) => r.name)).toEqual(['Rel_Email_Individual']);
    expect(ind.relationships?.[0].status).toBe('INACTIVE');
    expect(ind.relationships?.[0].cardinality).toBe('ONETOONE');

    const email = cached.objects.find((o) => o.name === 'ssot__ContactPointEmail__dlm')!;
    expect(email.relationships ?? []).toEqual([]);

    const order = cached.objects.find((o) => o.name === 'ssot__SalesOrder__dlm')!;
    expect(order.relationships?.map((r) => r.name)).toEqual(['Rel_Order_KeptOnError']);
  });

  it('hydrates 1-hop neighbor DMOs on a cold-cache 2-hop d360_get_schema_graph call', async () => {
    const host = createFakeHost({
      projects: [{ id: 'proj-2hop', name: 'Two Hop Project', path: '/repos/2hop' }]
    });

    const relCalls: string[] = [];
    const transport = createFakeTransport((_org, req) => {
      if (req.path.includes('/ssot/data-spaces')) {
        return ok({
          dataSpaces: [{ name: 'default', label: 'Default', dataSpacePrefix: 'ds1_', status: 'ACTIVE' }]
        });
      }
      if (req.path.includes('/ssot/metadata')) {
        // Cold metadata cache: no relationships embedded yet
        return ok({
          metadata: [
            {
              name: 'ssot__Individual__dlm',
              displayName: 'Individual',
              category: 'Profile',
              fields: [{ name: 'ssot__Id__c', type: 'TEXT', isPrimaryKey: true }],
              relationships: []
            },
            {
              name: 'ssot__ContactPointEmail__dlm',
              displayName: 'Contact Point Email',
              category: 'Profile',
              fields: [
                { name: 'ssot__Id__c', type: 'TEXT', isPrimaryKey: true },
                { name: 'ssot__PartyId__c', type: 'TEXT', isForeignKey: true }
              ],
              relationships: []
            },
            {
              name: 'ssot__SalesOrder__dlm',
              displayName: 'Sales Order',
              category: 'Engagement',
              fields: [
                { name: 'ssot__Id__c', type: 'TEXT', isPrimaryKey: true },
                { name: 'ssot__EmailId__c', type: 'TEXT', isForeignKey: true }
              ],
              relationships: []
            }
          ]
        });
      }
      if (req.path.includes('/ssot/data-model-objects/ssot__Individual__dlm/relationships')) {
        relCalls.push('ssot__Individual__dlm');
        return ok({
          relationships: [
            {
              name: 'Rel_Email_Individual',
              fromEntity: 'ssot__ContactPointEmail__dlm',
              fromEntityAttribute: 'ssot__PartyId__c',
              toEntity: 'ssot__Individual__dlm',
              toEntityAttribute: 'ssot__Id__c',
              cardinality: 'NTOONE',
              status: 'ACTIVE'
            }
          ]
        });
      }
      if (req.path.includes('/ssot/data-model-objects/ssot__ContactPointEmail__dlm/relationships')) {
        relCalls.push('ssot__ContactPointEmail__dlm');
        return ok({
          relationships: [
            {
              name: 'Rel_Order_Email',
              fromEntity: 'ssot__SalesOrder__dlm',
              fromEntityAttribute: 'ssot__EmailId__c',
              toEntity: 'ssot__ContactPointEmail__dlm',
              toEntityAttribute: 'ssot__Id__c',
              cardinality: 'NTOONE',
              status: 'ACTIVE'
            }
          ]
        });
      }
      return ok({});
    });

    await createPlugin(host.zcc, { transport });
    await host.callRpc('orgs.bindProject', {
      projectId: 'proj-2hop',
      orgKey: 'd360-dev',
      dataspace: 'default'
    });

    const graphTool = host.agentTools.get('d360_get_schema_graph')!;
    const res = (await graphTool.execute(
      { focusObject: 'ssot__Individual__dlm', hops: 2, includeInactive: false },
      { projectId: 'proj-2hop' }
    )) as SchemaGraphSummaryResult;

    // Both the focus DMO and its 1-hop neighbor were hydrated, revealing the 2-hop SalesOrder node & edge
    expect(relCalls).toContain('ssot__Individual__dlm');
    expect(relCalls).toContain('ssot__ContactPointEmail__dlm');
    expect(res.nodes.map((n) => n.name)).toContain('ssot__Individual__dlm');
    expect(res.nodes.map((n) => n.name)).toContain('ssot__ContactPointEmail__dlm');
    expect(res.nodes.map((n) => n.name)).toContain('ssot__SalesOrder__dlm');
    expect(res.edges.map((e) => e.name)).toContain('Rel_Email_Individual');
    expect(res.edges.map((e) => e.name)).toContain('Rel_Order_Email');
  });

  it('normalizes non-finite/non-positive concurrency in runBoundedConcurrency and logs corrupt schema_map_layouts JSON', async () => {
    const seenNaN = await runBoundedConcurrency(['a', 'b'], Number.NaN, async (v) => v.toUpperCase());
    expect(seenNaN).toEqual([{ status: 'fulfilled', value: 'A' }, { status: 'fulfilled', value: 'B' }]);

    const seenZero = await runBoundedConcurrency(['x'], 0, async (v) => v + '!');
    expect(seenZero).toEqual([{ status: 'fulfilled', value: 'x!' }]);

    const db = createMemoryPluginDb();
    const warnings: string[] = [];
    const store = new WorkbenchStore(db, () => 1000, { warn: (m) => warnings.push(m) });
    db.prepare(
      `INSERT INTO schema_map_layouts (project_id, org_key, dataspace, positions_json, updated_at) VALUES (?, ?, ?, ?, ?)`
    ).run('proj-corrupt', 'd360-dev', 'retail', '{not-valid-json', 1000);
    expect(store.getSchemaMapLayout('proj-corrupt', 'd360-dev', 'retail')).toBeNull();
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toContain('proj-corrupt');
    expect(warnings[0]).toContain('d360-dev');
    expect(warnings[0]).toContain('retail');
  });
});
