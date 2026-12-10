// @vitest-environment jsdom
import { CompletionContext } from '@codemirror/autocomplete';
import { EditorState } from '@codemirror/state';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import createPlugin from '../../server.ts';
import { createD360SqlCompletionSource } from '../app/sql-autocomplete.ts';
import {
  buildJoinedSelectSql,
  buildRelationshipGraph,
  detectInitialBaseTable,
  findBestJoinEdge,
  findJoinPath,
  formatJoinClause,
  generateTableAlias,
  injectJoinsIntoSql,
  resolveKeyQualifierPair,
  suggestRelatedObjects,
  type JoinStep
} from '../app/sql-join-helper.ts';
import { SqlJoinBuilderDrawer } from '../app/SqlJoinBuilderDrawer.tsx';
import { SqlWorkbenchView } from '../app/SqlWorkbenchView.tsx';
import { resetSqlWorkbenchStateStore } from '../app/sqlWorkbenchStateStore.ts';
import type { ConnectRequest, ConnectResponse, SfTransport } from '../server/sf-transport.ts';
import type {
  D360ObjectSummary,
  D360RelationshipInfo,
  SchemaCatalog,
  SqlExecutionResult,
  SqlTabRecord
} from '../shared/types.ts';
import { createFakeHost } from './fake-host.ts';

function makeJoinCatalog(): SchemaCatalog {
  const individual: D360ObjectSummary = {
    name: 'ssot__Individual__dlm',
    displayName: 'Individual',
    kind: 'dmo',
    mapped: true,
    fields: [
      {
        name: 'ssot__Id__c',
        displayName: 'Individual Id',
        type: 'TEXT',
        isPrimaryKey: true,
        keyQualifier: 'KQ_Id__c'
      },
      { name: 'KQ_Id__c', type: 'TEXT' },
      { name: 'ssot__FirstName__c', type: 'TEXT' }
    ],
    relationships: [
      {
        name: 'Rel_Individual_Email',
        fromObject: 'ssot__ContactPointEmail__dlm',
        fromField: 'ssot__PartyId__c',
        toObject: 'ssot__Individual__dlm',
        toField: 'ssot__Id__c',
        cardinality: 'NTOONE',
        status: 'ACTIVE'
      }
    ]
  };

  const email: D360ObjectSummary = {
    name: 'ssot__ContactPointEmail__dlm',
    displayName: 'Contact Point Email',
    kind: 'dmo',
    mapped: true,
    fields: [
      { name: 'ssot__Id__c', type: 'TEXT', isPrimaryKey: true },
      {
        name: 'ssot__PartyId__c',
        type: 'TEXT',
        isForeignKey: true,
        keyQualifier: 'KQ_PartyId__c'
      },
      { name: 'KQ_PartyId__c', type: 'TEXT' },
      { name: 'ssot__EmailAddress__c', type: 'TEXT' }
    ]
  };

  const unifiedIndividual: D360ObjectSummary = {
    name: 'UnifiedssotIndividual__dlm',
    displayName: 'Unified Individual',
    kind: 'dmo',
    mapped: true,
    fields: [{ name: 'ssot__Id__c', type: 'TEXT', isPrimaryKey: true }],
    relationships: [
      {
        name: 'Rel_Unified_Link',
        fromObject: 'UnifiedLinkssotIndividual__dlm',
        fromField: 'UnifiedRecordId__c',
        toObject: 'UnifiedssotIndividual__dlm',
        toField: 'ssot__Id__c',
        cardinality: 'NTOONE',
        status: 'ACTIVE'
      }
    ]
  };

  const unifiedLink: D360ObjectSummary = {
    name: 'UnifiedLinkssotIndividual__dlm',
    displayName: 'Unified Link Individual',
    kind: 'dmo',
    mapped: true,
    fields: [
      { name: 'UnifiedRecordId__c', type: 'TEXT', isForeignKey: true },
      { name: 'SourceRecordId__c', type: 'TEXT', isForeignKey: true, keyQualifier: 'KQ_SourceRecordId__c' }
    ],
    relationships: [
      {
        name: 'Rel_Link_Source',
        fromObject: 'UnifiedLinkssotIndividual__dlm',
        fromField: 'SourceRecordId__c',
        toObject: 'ssot__Individual__dlm',
        toField: 'ssot__Id__c',
        cardinality: 'NTOONE',
        status: 'ACTIVE'
      }
    ]
  };

  const loyaltyDlo: D360ObjectSummary = {
    name: 'Loyalty_Member__dll',
    displayName: 'Loyalty Member',
    kind: 'dlo',
    mapped: true,
    fields: [
      { name: 'MemberId__c', type: 'TEXT', isPrimaryKey: true },
      { name: 'IndividualId__c', type: 'TEXT', isForeignKey: true },
      { name: 'Tier__c', type: 'TEXT' }
    ]
  };

  return {
    orgKey: 'd360-uat',
    dataspace: 'default',
    cachedAt: 1000,
    includesUnmappedDmos: false,
    objects: [individual, email, unifiedIndividual, unifiedLink, loyaltyDlo]
  };
}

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
          username: 'dev@uat.example.com',
          instanceUrl: 'https://acme--uat.sandbox.my.salesforce.com',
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

describe('sql-join-helper pure Data 360 SQL logic', () => {
  it('generates clean, collision-free table aliases', () => {
    const used = new Set<string>();
    const a1 = generateTableAlias('ssot__Individual__dlm', used);
    expect(a1).toBe('ind');
    used.add(a1);

    const a2 = generateTableAlias('ssot__ContactPointEmail__dlm', used);
    expect(a2).toBe('cpe');
    used.add(a2);

    // Collision falls back cleanly without reusing existing aliases
    const a3 = generateTableAlias('ssot__Individual__dlm', used);
    expect(a3).not.toBe('ind');
    expect(used.has(a3)).toBe(false);
  });

  it('pairs keyQualifier columns only when both sides expose a KQ_ column', () => {
    const catalog = makeJoinCatalog();
    const [indiv, email, unified] = catalog.objects;

    expect(resolveKeyQualifierPair(indiv, 'ssot__Id__c', email, 'ssot__PartyId__c')).toEqual({
      leftKeyQualifier: 'KQ_Id__c',
      rightKeyQualifier: 'KQ_PartyId__c'
    });

    // Unified DMO has no KQ_ column -> returns empty pair so no invalid KQ_ clause is generated
    expect(resolveKeyQualifierPair(unified, 'ssot__Id__c', indiv, 'ssot__Id__c')).toEqual({});
  });

  it('resolves 1-hop relationships, 2-hop UnifiedLink bridge paths, and PK/FK heuristics', () => {
    const catalog = makeJoinCatalog();
    const graph = buildRelationshipGraph(catalog.objects, [
      {
        name: 'Inactive_Should_Skip',
        fromObject: 'ssot__Individual__dlm',
        fromField: 'ssot__Id__c',
        toObject: 'Loyalty_Member__dll',
        toField: 'MemberId__c',
        status: 'INACTIVE'
      }
    ]);

    // 1-hop relationship (reversed from ContactPointEmail -> Individual)
    const direct = findBestJoinEdge(catalog.objects[0], catalog.objects[1], graph);
    expect(direct).toMatchObject({
      fromObject: 'ssot__Individual__dlm',
      fromField: 'ssot__Id__c',
      toObject: 'ssot__ContactPointEmail__dlm',
      toField: 'ssot__PartyId__c',
      source: 'relationship'
    });

    // 2-hop Unified Individual -> UnifiedLinkssotIndividual -> ssot__Individual__dlm
    const twoHop = findJoinPath(
      [{ objectName: 'UnifiedssotIndividual__dlm', alias: 'ui' }],
      'ssot__Individual__dlm',
      catalog.objects,
      graph,
      2
    );
    expect(twoHop?.edges).toHaveLength(2);
    expect(twoHop?.edges[0].toObject).toBe('UnifiedLinkssotIndividual__dlm');
    expect(twoHop?.edges[1].toObject).toBe('ssot__Individual__dlm');

    // Heuristic fallback (Individual.ssot__Id__c -> Loyalty_Member__dll.IndividualId__c)
    const heuristic = findBestJoinEdge(catalog.objects[0], catalog.objects[4], graph);
    expect(heuristic).toMatchObject({
      fromField: 'ssot__Id__c',
      toField: 'IndividualId__c',
      source: 'heuristic'
    });

    // Suggestions include 1-hop, 2-hop, and heuristic candidates
    const suggestions = suggestRelatedObjects(
      [{ objectName: 'UnifiedssotIndividual__dlm', alias: 'ui' }],
      catalog.objects,
      graph
    );
    expect(suggestions.some((s) => s.targetObjectName === 'UnifiedLinkssotIndividual__dlm' && s.hops === 1)).toBe(true);
    expect(
      suggestions.some(
        (s) =>
          s.targetObjectName === 'ssot__Individual__dlm' &&
          s.hops === 2 &&
          s.bridgeObjectName === 'UnifiedLinkssotIndividual__dlm'
      )
    ).toBe(true);
  });

  it('formats Data 360 SQL JOIN clauses with null-safe KQ_ and injects cleanly before WHERE/LIMIT', () => {
    const step: JoinStep = {
      id: 'j-1',
      leftAlias: 'ind',
      leftObjectName: 'ssot__Individual__dlm',
      leftField: 'ssot__Id__c',
      joinType: 'LEFT JOIN',
      rightObjectName: 'ssot__ContactPointEmail__dlm',
      rightAlias: 'cpe',
      rightField: 'ssot__PartyId__c',
      source: 'relationship',
      includeKeyQualifier: true,
      leftKeyQualifier: 'KQ_Id__c',
      rightKeyQualifier: 'KQ_PartyId__c'
    };

    const clause = formatJoinClause(step);
    expect(clause).toBe(
      [
        'LEFT JOIN ssot__ContactPointEmail__dlm cpe',
        '  ON ind.ssot__Id__c = cpe.ssot__PartyId__c',
        '  AND ind.KQ_Id__c IS NOT DISTINCT FROM cpe.KQ_PartyId__c'
      ].join('\n')
    );

    // Injects alias onto unaliased base table and places JOIN before WHERE / LIMIT
    const existing = `SELECT *\nFROM ssot__Individual__dlm\nWHERE ssot__FirstName__c = 'Ada'\nLIMIT 25;`;
    const injected = injectJoinsIntoSql(existing, { objectName: 'ssot__Individual__dlm', alias: 'ind' }, [step]);
    expect(injected).toBe(
      [
        'SELECT *',
        'FROM ssot__Individual__dlm ind',
        'LEFT JOIN ssot__ContactPointEmail__dlm cpe',
        '  ON ind.ssot__Id__c = cpe.ssot__PartyId__c',
        '  AND ind.KQ_Id__c IS NOT DISTINCT FROM cpe.KQ_PartyId__c',
        `WHERE ssot__FirstName__c = 'Ada'`,
        'LIMIT 25;'
      ].join('\n')
    );

    // Full replacement SQL
    const full = buildJoinedSelectSql({ objectName: 'ssot__Individual__dlm', alias: 'ind' }, [step], 50);
    expect(full).toContain('SELECT\n  ind.*,\n  cpe.*\nFROM ssot__Individual__dlm ind\nLEFT JOIN');
    expect(full).toContain('LIMIT 50');

    // Detect base table from existing SQL
    expect(detectInitialBaseTable(existing, makeJoinCatalog())).toEqual({
      objectName: 'ssot__Individual__dlm',
      alias: undefined
    });
  });
});

describe('Server DMO relationships API & catalog.relationships RPC', () => {
  it('parses metadata relationships, paginates /relationships, filters INACTIVE, and handles 204', async () => {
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
              name: 'Rel_Inactive',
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

    // 2. catalog.relationships paginates, deduplicates, and filters INACTIVE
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
  });
});

describe('Relationship-aware SQL autocomplete for JOIN and ON', () => {
  const catalog = makeJoinCatalog();

  async function complete(docWithCursor: string, explicit = true) {
    const pos = docWithCursor.indexOf('|');
    const doc = docWithCursor.slice(0, pos) + docWithCursor.slice(pos + 1);
    const source = createD360SqlCompletionSource({ getCatalog: () => catalog });
    const state = EditorState.create({ doc });
    return await source(new CompletionContext(state, pos, explicit));
  }

  it('boosts related objects after JOIN and labels the relationship hint', async () => {
    const res = await complete('SELECT * FROM ssot__Individual__dlm ind LEFT JOIN |');
    const emailOpt = res?.options.find((o) => o.label === 'ssot__ContactPointEmail__dlm');
    const loyaltyOpt = res?.options.find((o) => o.label === 'Loyalty_Member__dll');
    expect(emailOpt).toBeTruthy();
    expect(loyaltyOpt).toBeTruthy();
    expect(emailOpt!.boost!).toBeGreaterThan(loyaltyOpt!.boost!);
    expect(emailOpt!.detail).toContain('related via ssot__PartyId__c');
  });

  it('suggests JOIN ... ON conditions with and without null-safe KQ_ IS NOT DISTINCT FROM', async () => {
    const res = await complete(
      'SELECT * FROM ssot__Individual__dlm ind LEFT JOIN ssot__ContactPointEmail__dlm cpe ON |'
    );
    const kqOpt = res?.options.find((o) => o.label.includes('(+ KQ_)'));
    const plainOpt = res?.options.find((o) => o.label === 'ind.ssot__Id__c = cpe.ssot__PartyId__c');
    expect(kqOpt).toBeTruthy();
    expect(kqOpt!.apply).toContain('AND ind.KQ_Id__c IS NOT DISTINCT FROM cpe.KQ_PartyId__c');
    expect(plainOpt).toBeTruthy();
  });
});

describe('SqlJoinBuilderDrawer & SqlWorkbenchView integration', () => {
  let scrollIntoViewMock: ReturnType<typeof vi.fn>;
  let originalScrollDesc: PropertyDescriptor | undefined;

  beforeEach(() => {
    resetSqlWorkbenchStateStore();
    originalScrollDesc = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'scrollIntoView');
    scrollIntoViewMock = vi.fn();
    Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', {
      configurable: true,
      writable: true,
      value: scrollIntoViewMock
    });
  });

  afterEach(() => {
    cleanup();
    resetSqlWorkbenchStateStore();
    if (originalScrollDesc) {
      Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', originalScrollDesc);
    } else {
      delete (HTMLElement.prototype as { scrollIntoView?: unknown }).scrollIntoView;
    }
    vi.restoreAllMocks();
  });

  it('builds multi-table Data 360 SQL joins, toggles KQ_, and injects or replaces SQL', async () => {
    const catalog = makeJoinCatalog();
    const rpcCall = vi.fn(async (method: string) => {
      if (method === 'catalog.relationships') {
        return [] as D360RelationshipInfo[];
      }
      return null;
    });
    const onInsertJoins = vi.fn();
    const onReplaceQuery = vi.fn();

    render(
      <SqlJoinBuilderDrawer
        width={400}
        orgKey="d360-uat"
        dataspace="default"
        catalog={catalog}
        currentSql={`SELECT *\nFROM ssot__Individual__dlm\nLIMIT 10`}
        rpcCall={rpcCall as unknown as <T = unknown>(method: string, args?: Record<string, unknown>) => Promise<T>}
        onInsertJoins={onInsertJoins}
        onReplaceQuery={onReplaceQuery}
        onClose={vi.fn()}
      />
    );

    await waitFor(() =>
      expect(rpcCall).toHaveBeenCalledWith('catalog.relationships', {
        orgKey: 'd360-uat',
        dataspace: 'default',
        objectName: 'ssot__Individual__dlm'
      })
    );

    // Click suggested 1-hop related table Contact Point Email
    const emailSuggestion = screen.getByRole('button', { name: /\+ Contact Point Email/i });
    fireEvent.click(emailSuggestion);

    // Step card appears with KQ_ checked by default
    expect(screen.getByTestId('d360-join-step-0')).toBeTruthy();
    const preview = screen.getByTestId('d360-join-sql-preview');
    expect(preview.textContent).toContain('LEFT JOIN ssot__ContactPointEmail__dlm cpe');
    expect(preview.textContent).toContain('AND ind.KQ_Id__c IS NOT DISTINCT FROM cpe.KQ_PartyId__c');

    // Insert JOIN into existing query preserves LIMIT 10 and aliases base table
    fireEvent.click(screen.getByRole('button', { name: 'Insert JOIN into Query' }));
    expect(onInsertJoins).toHaveBeenCalledTimes(1);
    const insertedSql = onInsertJoins.mock.calls[0][0] as string;
    expect(insertedSql).toContain('FROM ssot__Individual__dlm ind');
    expect(insertedSql).toContain('AND ind.KQ_Id__c IS NOT DISTINCT FROM cpe.KQ_PartyId__c');
    expect(insertedSql).toContain('LIMIT 10');

    // Toggle KQ_ off and Replace Query
    const kqCheckbox = screen.getByRole('checkbox');
    fireEvent.click(kqCheckbox);
    expect(screen.getByTestId('d360-join-sql-preview').textContent).not.toContain('IS NOT DISTINCT FROM');

    fireEvent.click(screen.getByRole('button', { name: 'Replace Query' }));
    expect(onReplaceQuery).toHaveBeenCalledTimes(1);
    const replacedSql = onReplaceQuery.mock.calls[0][0] as string;
    expect(replacedSql).toContain('SELECT\n  ind.*,\n  cpe.*');
    expect(replacedSql).not.toContain('IS NOT DISTINCT FROM');
  });

  it('opens Join Builder from + Join Table / Schema Explorer and searches + scrolls SQL query output in SqlWorkbenchView', async () => {
    const catalog = makeJoinCatalog();
    const sqlResult: SqlExecutionResult = {
      queryId: 'q-search-1',
      status: 'FINISHED',
      columns: [
        { name: 'ssot__Id__c', type: 'TEXT' },
        { name: 'ssot__EmailAddress__c', type: 'TEXT' }
      ],
      rows: [
        ['ind_001', 'ada@acme.io'],
        ['ind_002', 'grace@beta.io'],
        ['ind_003', 'linus@acme.io']
      ],
      returnedRowCount: 3,
      totalRowCount: 3,
      offset: 0,
      hasMore: false,
      warnings: [],
      latencyMs: 11,
      dataspace: 'default',
      transportMode: 'native-fetch'
    };

    const tabs: SqlTabRecord[] = [
      {
        id: 'tab-1',
        projectId: 'proj-1',
        title: 'Query 1.sql',
        sql: 'SELECT * FROM ssot__Individual__dlm LIMIT 50',
        dataspace: 'default',
        position: 0,
        updatedAt: 1000
      }
    ];

    const rpcCall = vi.fn(async (method: string) => {
      if (method === 'sql.submit' || method === 'sql.execute') return sqlResult;
      if (method === 'catalog.relationships') return [];
      if (method === 'workbench.saveTab') return tabs[0];
      return null;
    });

    const { container } = render(
      <SqlWorkbenchView
        projectId="proj-1"
        orgKey="d360-uat"
        dataspace="default"
        apiVersion="v66.0"
        catalog={catalog}
        catalogLoading={false}
        showUnmappedDmos={false}
        onToggleUnmappedDmos={vi.fn()}
        onRefreshCatalog={vi.fn()}
        onDescribeObject={vi.fn().mockResolvedValue(null)}
        tabs={tabs}
        savedQueries={[]}
        history={[]}
        rpcCall={rpcCall as unknown as <T = unknown>(method: string, args?: Record<string, unknown>) => Promise<T>}
        onWorkbenchChanged={vi.fn()}
        onSwitchDataspace={vi.fn()}
        onError={vi.fn()}
      />
    );

    // 1. Run query to populate results table
    fireEvent.click(screen.getByRole('button', { name: /Run/i }));
    await waitFor(() => expect(screen.getByText('ada@acme.io')).toBeTruthy());

    // 2. Search results bar highlights matches, updates count, navigates with Enter/Shift+Enter, and scrolls
    const searchInput = screen.getByLabelText('Search query results') as HTMLInputElement;
    fireEvent.change(searchInput, { target: { value: 'acme' } });

    await waitFor(() => expect(screen.getByTestId('d360-results-search-count').textContent).toBe('1 / 2'));
    expect(container.querySelectorAll('mark.d360-search-mark')).toHaveLength(2);
    expect(scrollIntoViewMock).toHaveBeenCalledWith({ block: 'center', inline: 'center' });

    fireEvent.keyDown(searchInput, { key: 'Enter' });
    expect(screen.getByTestId('d360-results-search-count').textContent).toBe('2 / 2');

    // Wrap-around forward
    fireEvent.keyDown(searchInput, { key: 'Enter' });
    expect(screen.getByTestId('d360-results-search-count').textContent).toBe('1 / 2');

    // Wrap-around backward via Shift+Enter
    fireEvent.keyDown(searchInput, { key: 'Enter', shiftKey: true });
    expect(screen.getByTestId('d360-results-search-count').textContent).toBe('2 / 2');

    // Ctrl+F inside results pane focuses the search input
    const resultsPane = screen.getByTestId('d360-results-pane');
    fireEvent.keyDown(resultsPane, { key: 'f', ctrlKey: true });
    expect(document.activeElement).toBe(searchInput);

    // 3. Open Join Builder from toolbar "+ Join Table" button
    fireEvent.click(screen.getByRole('button', { name: /\+ Join Table/i }));
    expect(screen.getByTestId('d360-join-builder-drawer')).toBeTruthy();

    // 4. Close drawer, then expand Contact Point Email in Schema Explorer and click "+ Join"
    fireEvent.click(screen.getByRole('button', { name: 'Close Join Builder' }));
    expect(screen.queryByTestId('d360-join-builder-drawer')).toBeNull();

    const emailSchemaRow = container.querySelector('[data-object-name="ssot__ContactPointEmail__dlm"]') as HTMLElement;
    expect(emailSchemaRow).toBeTruthy();
    fireEvent.click(emailSchemaRow);
    const schemaJoinBtn = await screen.findByRole('button', { name: '+ Join' });
    fireEvent.click(schemaJoinBtn);

    await waitFor(() => expect(screen.getByTestId('d360-join-builder-drawer')).toBeTruthy());
    await waitFor(() => expect(screen.getByTestId('d360-join-step-0')).toBeTruthy());
    expect(screen.getByTestId('d360-join-sql-preview').textContent).toContain(
      'LEFT JOIN ssot__ContactPointEmail__dlm'
    );
  });
});
