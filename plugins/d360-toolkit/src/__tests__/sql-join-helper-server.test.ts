import { describe, expect, it } from 'vitest';
import createPlugin from '../../server.ts';
import type { ConnectRequest, ConnectResponse, SfTransport } from '../server/sf-transport.ts';
import type { D360ObjectSummary, D360RelationshipInfo } from '../shared/types.ts';
import { createFakeHost } from './fake-host.ts';

function createFakeTransport(
  handler: (orgKey: string, req: ConnectRequest) => ConnectResponse | Promise<ConnectResponse>
): SfTransport & { calls: Array<{ orgKey: string; req: ConnectRequest }> } {
  const calls: Array<{ orgKey: string; req: ConnectRequest }> = [];
  return {
    calls,
    async listOrgs() {
      return [
        {
          alias: 'd360-uat',
          username: 'sandbox.user@example.com',
          instanceUrl: 'https://uat.example.com',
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
      return [];
    },
    async logoutOrg() {
      return [];
    },
    async request<T = unknown>(orgKey: string, req: ConnectRequest): Promise<ConnectResponse<T>> {
      calls.push({ orgKey, req });
      return (await handler(orgKey, req)) as ConnectResponse<T>;
    },
    detectProjectDefaultOrg() {
      return 'd360-uat';
    },
    clearSessionCache() {}
  };
}

function ok<T>(data: T, status = 200): ConnectResponse<T> {
  return { status, data, byteLength: 256, latencyMs: 12, transportMode: 'native-fetch' };
}

describe('Server DMO relationships API & catalog.relationships RPC', () => {
  it('parses metadata relationships, continues pagination past INACTIVE-only pages, deduplicates, and handles 204', async () => {
    const host = createFakeHost();
    const transport = createFakeTransport((_org, req) => {
      if (req.path.includes('/ssot/metadata')) {
        return ok({
          metadata: [
            {
              name: 'ssot__Individual__dlm',
              displayName: 'Individual',
              entityType: 'DataModelObject',
              fields: [{ name: 'ssot__Id__c', type: 'TEXT', isPrimaryKey: true }],
              relationships: [
                {
                  name: 'Rel_Meta_Active',
                  fromEntity: 'ssot__ContactPointEmail__dlm',
                  fromEntityAttribute: 'ssot__PartyId__c',
                  toEntity: 'ssot__Individual__dlm',
                  toEntityAttribute: 'ssot__Id__c',
                  cardinality: 'NTOONE',
                  status: 'ACTIVE'
                },
                {
                  name: 'Rel_Meta_Inactive',
                  fromEntity: 'ssot__Account__dlm',
                  fromEntityAttribute: 'ssot__Id__c',
                  toEntity: 'ssot__Individual__dlm',
                  toEntityAttribute: 'ssot__Id__c',
                  status: 'INACTIVE'
                }
              ]
            },
            {
              name: 'Loyalty_Member__dll',
              displayName: 'Loyalty Member',
              entityType: 'DataLakeObject',
              fields: [{ name: 'MemberId__c', type: 'TEXT' }]
            }
          ]
        });
      }
      if (req.path.includes('/ssot/data-model-objects/ssot__Individual__dlm/relationships')) {
        if (req.path.includes('page=2')) {
          return ok({
            relationships: [
              {
                name: 'Rel_Meta_Active',
                fromEntity: 'ssot__ContactPointEmail__dlm',
                fromEntityAttribute: 'ssot__PartyId__c',
                toEntity: 'ssot__Individual__dlm',
                toEntityAttribute: 'ssot__Id__c',
                cardinality: 'NTOONE',
                status: 'ACTIVE'
              },
              {
                name: 'Rel_Page2',
                fromEntity: 'ssot__ContactPointPhone__dlm',
                fromEntityAttribute: 'ssot__PartyId__c',
                toEntity: 'ssot__Individual__dlm',
                toEntityAttribute: 'ssot__Id__c',
                cardinality: 'NTOONE',
                status: 'ACTIVE'
              }
            ]
          });
        }
        // Page 1 contains ONLY INACTIVE relationships -> pagination must still follow nextPageUrl to page 2
        return ok({
          relationships: [
            {
              name: 'Rel_Inactive_Only',
              fromEntity: 'ssot__Case__dlm',
              fromEntityAttribute: 'ssot__PartyId__c',
              toEntity: 'ssot__Individual__dlm',
              toEntityAttribute: 'ssot__Id__c',
              status: 'INACTIVE'
            }
          ],
          nextPageUrl: '/services/data/v66.0/ssot/data-model-objects/ssot__Individual__dlm/relationships?page=2'
        });
      }
      if (req.path.includes('/ssot/data-model-objects/Empty_Dmo__dlm/relationships')) {
        return ok('', 204);
      }
      return ok({});
    });

    await createPlugin(host.zcc, { transport });

    // 1. Metadata section parses active relationships and skips INACTIVE
    const section = await host.callRpc<{ objects: D360ObjectSummary[] }>('catalog.loadSection', {
      orgKey: 'd360-uat',
      dataspace: 'default',
      section: 'metadata'
    });
    const indiv = section.objects.find((o) => o.name === 'ssot__Individual__dlm');
    expect(indiv?.relationships).toHaveLength(1);
    expect(indiv?.relationships?.[0].name).toBe('Rel_Meta_Active');

    // 2. catalog.relationships continues past an INACTIVE-only page 1, collects page 2, and deduplicates
    const rels = await host.callRpc<D360RelationshipInfo[]>('catalog.relationships', {
      orgKey: 'd360-uat',
      dataspace: 'default',
      objectName: 'ssot__Individual__dlm'
    });
    expect(rels).toHaveLength(2);
    expect(rels.map((r) => r.fromObject)).toEqual(['ssot__ContactPointEmail__dlm', 'ssot__ContactPointPhone__dlm']);

    // 3. 204 empty body returns empty list cleanly
    const emptyRels = await host.callRpc<D360RelationshipInfo[]>('catalog.relationships', {
      orgKey: 'd360-uat',
      dataspace: 'default',
      objectName: 'Empty_Dmo__dlm'
    });
    expect(emptyRels).toEqual([]);

    // 4. Non-DMO object does not call the DMO relationships endpoint
    const callsBefore = transport.calls.length;
    const dloRels = await host.callRpc<D360RelationshipInfo[]>('catalog.relationships', {
      orgKey: 'd360-uat',
      dataspace: 'default',
      objectName: 'Loyalty_Member__dll'
    });
    expect(dloRels).toEqual([]);
    expect(transport.calls.length).toBe(callsBefore);
  });
});
