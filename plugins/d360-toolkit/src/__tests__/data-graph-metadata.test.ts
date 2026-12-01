import { describe, expect, it } from 'vitest';
import createPlugin from '../../server.ts';
import type { ConnectRequest, ConnectResponse, SfTransport } from '../server/sf-transport.ts';
import type { DataGraphSummary } from '../shared/types.ts';
import { createFakeHost } from './fake-host.ts';

describe('graphs.list metadata parsing (dgObject & extendedProperties)', () => {
  it('parses Salesforce dgObject hierarchy and detects Real-Time via extendedProperties', async () => {
    const host = createFakeHost();
    const transport: SfTransport = {
      async listOrgs() {
        return [
          {
            alias: 'd360-dev',
            username: 'dev@example.com',
            instanceUrl: 'https://dev.my.salesforce.com',
            isDefaultUsername: true,
            isScratch: false,
            isSandbox: true,
            isDevHub: false,
            environment: 'sandbox',
            isProd: false,
            apiVersion: 'v66.0',
            defaultDataspace: 'default',
            transportMode: 'native-fetch'
          }
        ];
      },
      async loginOrg() {
        return this.listOrgs();
      },
      async logoutOrg() {
        return [];
      },
      async request<T = unknown>(_orgKey: string, req: ConnectRequest): Promise<ConnectResponse<T>> {
        if (req.path.includes('/ssot/data-spaces')) {
          return {
            status: 200,
            data: { dataSpaces: [{ name: 'default', label: 'Default', status: 'Active' }] } as T,
            latencyMs: 10,
            byteLength: 100,
            transportMode: 'native-fetch'
          };
        }
        return {
          status: 200,
          data: {
            metadata: [
              {
                developerName: 'Customer_RT_Graph',
                dataGraphEntityName: 'Customer_RT_Graph',
                dataspaceName: 'default',
                status: 'READY',
                extendedProperties: JSON.stringify({ dataGraphType: 'RealTime', cacheDurationInDays: 7 }),
                dgObject: {
                  memberDmoName: 'UnifiedIndividual__dlm',
                  fields: [
                    { name: 'ssot__Id__c', isKeyQualifier: true, isProjected: 'true' },
                    { name: 'FirstName__c', isProjected: 'true' },
                    { name: 'InternalUnprojected__c', isProjected: 'false', keyCol: 'false', lookupCol: 'false' }
                  ],
                  paths: [{ fieldName: 'ssot__Id__c' }, { fieldName: 'UnselectedPathJoin__c' }],
                  relatedObjects: [
                    {
                      memberDmoName: 'ContactPointEmail__dlm',
                      fields: [{ name: 'EmailAddress__c', keyQualifier: 'KQ_Email' }]
                    }
                  ]
                }
              },
              {
                developerName: 'Order_Batch_Graph',
                dataGraphEntityName: 'Order_Batch_Graph',
                dataspaceName: 'default',
                status: 'READY',
                dgObject: {
                  memberDmoName: 'SalesOrder__dlm',
                  fields: [{ name: 'OrderId__c', isPrimaryKey: true }]
                }
              }
            ]
          } as T,
          latencyMs: 15,
          byteLength: 400,
          transportMode: 'native-fetch'
        };
      },
      detectProjectDefaultOrg() {
        return 'd360-dev';
      },
      clearSessionCache() {}
    };

    await createPlugin(host.zcc, { transport });

    const graphs = await host.callRpc<DataGraphSummary[]>('graphs.list', {
      orgKey: 'd360-dev',
      dataspace: 'default'
    });

    expect(graphs).toHaveLength(2);
    const rt = graphs.find((g) => g.entityName === 'Customer_RT_Graph')!;
    const std = graphs.find((g) => g.entityName === 'Order_Batch_Graph')!;

    expect(rt.type).toBe('real-time');
    expect(rt.primaryObjectName).toBe('UnifiedIndividual__dlm');
    expect(rt.rootNode?.objectName).toBe('UnifiedIndividual__dlm');
    expect(rt.rootNode?.fields).toContain('ssot__Id__c');
    expect(rt.rootNode?.fields).toContain('FirstName__c');
    expect(rt.rootNode?.fields).not.toContain('InternalUnprojected__c');
    expect(rt.rootNode?.fields).not.toContain('UnselectedPathJoin__c');
    expect(rt.rootNode?.children[0]?.objectName).toBe('ContactPointEmail__dlm');
    expect(rt.lookupCandidates).toContain('UnifiedIndividual__dlm.ssot__Id__c');
    expect(rt.lookupCandidates).toContain('ContactPointEmail__dlm.EmailAddress__c');

    expect(std.type).toBe('standard');
    expect(std.primaryObjectName).toBe('SalesOrder__dlm');
    expect(std.lookupCandidates).toContain('SalesOrder__dlm.OrderId__c');
  });
});

describe('parseDataGraphNode prefers developerName over memberDmoName', () => {
  it('uses real DMO developerName instead of internal Dg_*_FRAGMENT__dlm memberDmoName and reads keyCol/lookupCol', async () => {
    const host = createFakeHost();
    const transport: SfTransport = {
      async listOrgs() {
        return [
          {
            alias: 'd360-dev',
            username: 'dev@example.com',
            instanceUrl: 'https://dev.my.salesforce.com',
            isDefaultUsername: true,
            isScratch: false,
            isSandbox: true,
            isDevHub: false,
            environment: 'sandbox',
            isProd: false,
            apiVersion: 'v66.0',
            defaultDataspace: 'default',
            transportMode: 'native-fetch'
          }
        ];
      },
      async loginOrg() {
        return this.listOrgs();
      },
      async logoutOrg() {
        return [];
      },
      async request<T = unknown>(_orgKey: string, req: ConnectRequest): Promise<ConnectResponse<T>> {
        if (req.path.includes('/ssot/data-spaces')) {
          return {
            status: 200,
            data: { dataSpaces: [{ name: 'default', label: 'Default', status: 'Active' }] } as T,
            latencyMs: 5,
            byteLength: 80,
            transportMode: 'native-fetch'
          };
        }
        return {
          status: 200,
          data: {
            metadata: [
              {
                developerName: 'Unified_DG',
                dataGraphEntityName: 'Unified_DG',
                dataspaceName: 'default',
                primaryObjectName: 'UnifiedssotIndividualIr1__dlm',
                status: 'READY',
                dgObject: {
                  developerName: 'UnifiedssotIndividualIr1__dlm',
                  memberDmoName: 'Dg_UnifiedssotIndividual_FRAGMENT15__dlm',
                  fields: [
                    { developerName: 'ssot__Id__c', keyCol: 'true', lookupCol: 'false' },
                    { developerName: 'CustomLookupCode__c', keyCol: 'false', lookupCol: 'true' }
                  ],
                  relatedObjects: [
                    {
                      developerName: 'UnifiedLinkssotIndividualIr1__dlm',
                      memberDmoName: 'Dg_LinkssotIndividual_FRAGMENT7__dlm',
                      fields: [{ developerName: 'SourceRecordId__c', keyCol: true }]
                    }
                  ]
                }
              }
            ]
          } as T,
          latencyMs: 12,
          byteLength: 300,
          transportMode: 'native-fetch'
        };
      },
      detectProjectDefaultOrg() {
        return 'd360-dev';
      },
      clearSessionCache() {}
    };

    await createPlugin(host.zcc, { transport });
    const graphs = await host.callRpc<DataGraphSummary[]>('graphs.list', {
      orgKey: 'd360-dev',
      dataspace: 'default'
    });

    expect(graphs).toHaveLength(1);
    const graph = graphs[0];
    expect(graph.rootNode?.objectName).toBe('UnifiedssotIndividualIr1__dlm');
    expect(graph.rootNode?.children[0]?.objectName).toBe('UnifiedLinkssotIndividualIr1__dlm');
    expect(graph.lookupCandidates).toContain('UnifiedssotIndividualIr1__dlm.ssot__Id__c');
    expect(graph.lookupCandidates).toContain('UnifiedssotIndividualIr1__dlm.CustomLookupCode__c');
    expect(graph.lookupCandidates).toContain('UnifiedLinkssotIndividualIr1__dlm.SourceRecordId__c');
    expect(graph.lookupCandidates.some((c) => c.includes('FRAGMENT'))).toBe(false);
  });

  it('resolves authoritative Real-Time vs Standard types from DataGraph SObject SOQL', async () => {
    const host = createFakeHost();
    const transport: SfTransport = {
      async listOrgs() {
        return [
          {
            alias: 'd360-dev',
            username: 'dev@example.com',
            instanceUrl: 'https://dev.my.salesforce.com',
            isDefaultUsername: true,
            isScratch: false,
            isSandbox: true,
            isDevHub: false,
            environment: 'sandbox',
            isProd: false,
            apiVersion: 'v66.0',
            defaultDataspace: 'USA1_Market',
            transportMode: 'native-fetch'
          }
        ];
      },
      async loginOrg() {
        return this.listOrgs();
      },
      async logoutOrg() {
        return [];
      },
      async request<T = unknown>(_orgKey: string, req: ConnectRequest): Promise<ConnectResponse<T>> {
        if (req.path.includes('/ssot/data-spaces')) {
          return {
            status: 200,
            data: { dataSpaces: [{ name: 'USA1_Market', label: 'USA1', status: 'Active' }] } as T,
            latencyMs: 10,
            byteLength: 100,
            transportMode: 'native-fetch'
          };
        }
        if (req.path.includes('/query?q=')) {
          return {
            status: 200,
            data: {
              totalSize: 2,
              done: true,
              records: [
                {
                  DataGraphApiName: 'USA_Unified_Individual_SP',
                  DataGraphType: 'REALTIME',
                  DataSpace: { Name: 'USA1_Market' }
                },
                {
                  DataGraphApiName: 'USA_Products_Items_SP',
                  DataGraphType: 'NONE',
                  DataSpace: { Name: 'USA1_Market' }
                }
              ]
            } as T,
            latencyMs: 8,
            byteLength: 220,
            transportMode: 'native-fetch'
          };
        }
        return {
          status: 200,
          data: {
            dataGraphMetadata: [
              {
                developerName: 'USA_Unified_Individual_SP',
                dataGraphEntityName: 'USA_Unified_Individual_SP',
                dataspaceName: 'USA1_Market',
                status: 'READY',
                dgObject: { memberDmoName: 'UnifiedIndividual__dlm', fields: [{ name: 'ssot__Id__c', keyCol: true }] }
              },
              {
                developerName: 'USA_Products_Items_SP',
                dataGraphEntityName: 'USA_Products_Items_SP',
                dataspaceName: 'USA1_Market',
                status: 'READY',
                dgObject: { memberDmoName: 'GoodsProduct__dlm', fields: [{ name: 'ssot__Id__c', keyCol: true }] }
              }
            ]
          } as T,
          latencyMs: 12,
          byteLength: 300,
          transportMode: 'native-fetch'
        };
      },
      detectProjectDefaultOrg() {
        return 'd360-dev';
      },
      clearSessionCache() {}
    };

    await createPlugin(host.zcc, { transport });
    const graphs = await host.callRpc<DataGraphSummary[]>('graphs.list', {
      orgKey: 'd360-dev',
      dataspace: 'USA1_Market'
    });

    expect(graphs).toHaveLength(2);
    expect(graphs.find((g) => g.apiName === 'USA_Unified_Individual_SP')?.type).toBe('real-time');
    expect(graphs.find((g) => g.apiName === 'USA_Products_Items_SP')?.type).toBe('standard');
  });

  it('falls back to metadata heuristics when DataGraph SObject SOQL fails', async () => {
    const host = createFakeHost();
    const transport: SfTransport = {
      async listOrgs() {
        return [
          {
            alias: 'd360-dev',
            username: 'dev@example.com',
            instanceUrl: 'https://dev.my.salesforce.com',
            isDefaultUsername: true,
            isScratch: false,
            isSandbox: true,
            isDevHub: false,
            environment: 'sandbox',
            isProd: false,
            apiVersion: 'v66.0',
            defaultDataspace: 'default',
            transportMode: 'native-fetch'
          }
        ];
      },
      async loginOrg() {
        return this.listOrgs();
      },
      async logoutOrg() {
        return [];
      },
      async request<T = unknown>(_orgKey: string, req: ConnectRequest): Promise<ConnectResponse<T>> {
        if (req.path.includes('/ssot/data-spaces')) {
          return {
            status: 200,
            data: { dataSpaces: [{ name: 'default', label: 'Default', status: 'Active' }] } as T,
            latencyMs: 10,
            byteLength: 100,
            transportMode: 'native-fetch'
          };
        }
        if (req.path.includes('/query?q=')) {
          throw new Error('INVALID_TYPE: sObject type DataGraph is not supported');
        }
        return {
          status: 200,
          data: {
            metadata: [
              {
                developerName: 'Fallback_RT_Graph',
                dataGraphEntityName: 'Fallback_RT_Graph',
                dataspaceName: 'default',
                status: 'READY',
                extendedProperties: JSON.stringify({ dataGraphType: 'RealTime' })
              }
            ]
          } as T,
          latencyMs: 12,
          byteLength: 200,
          transportMode: 'native-fetch'
        };
      },
      detectProjectDefaultOrg() {
        return 'd360-dev';
      },
      clearSessionCache() {}
    };

    await createPlugin(host.zcc, { transport });
    const graphs = await host.callRpc<DataGraphSummary[]>('graphs.list', {
      orgKey: 'd360-dev',
      dataspace: 'default'
    });

    expect(graphs).toHaveLength(1);
    expect(graphs[0].type).toBe('real-time');
  });
});
