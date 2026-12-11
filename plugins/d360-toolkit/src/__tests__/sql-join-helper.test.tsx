// @vitest-environment jsdom
import { CompletionContext } from '@codemirror/autocomplete';
import { EditorState } from '@codemirror/state';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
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
  resolveIncludeKeyQualifier,
  resolveKeyQualifierPair,
  suggestRelatedObjects,
  type JoinStep
} from '../app/sql-join-helper.ts';
import { SqlJoinBuilderDrawer } from '../app/SqlJoinBuilderDrawer.tsx';
import { SqlWorkbenchView } from '../app/SqlWorkbenchView.tsx';
import { resetSqlWorkbenchStateStore } from '../app/sqlWorkbenchStateStore.ts';
import type {
  D360ObjectSummary,
  D360RelationshipInfo,
  SchemaCatalog,
  SqlExecutionResult,
  SqlTabRecord
} from '../shared/types.ts';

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

  const unrelatedAccount: D360ObjectSummary = {
    name: 'ssot__Account__dlm',
    displayName: 'Account',
    kind: 'dmo',
    mapped: true,
    fields: [
      { name: 'ssot__Id__c', type: 'TEXT', isPrimaryKey: true },
      { name: 'ssot__Name__c', type: 'TEXT' }
    ]
  };

  return {
    orgKey: 'd360-uat',
    dataspace: 'default',
    cachedAt: 1000,
    includesUnmappedDmos: false,
    objects: [individual, email, unifiedIndividual, unifiedLink, loyaltyDlo, unrelatedAccount]
  };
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

    const a3 = generateTableAlias('ssot__Individual__dlm', used);
    expect(a3).not.toBe('ind');
    expect(used.has(a3)).toBe(false);
  });

  it('pairs keyQualifier columns only when both sides expose a KQ_ column and preserves user toggle state', () => {
    const catalog = makeJoinCatalog();
    const [indiv, email, unified] = catalog.objects;

    const validKq = resolveKeyQualifierPair(indiv, 'ssot__Id__c', email, 'ssot__PartyId__c');
    expect(validKq).toEqual({
      leftKeyQualifier: 'KQ_Id__c',
      rightKeyQualifier: 'KQ_PartyId__c'
    });

    // Unified DMO has no KQ_ column -> returns empty pair
    const emptyKq = resolveKeyQualifierPair(unified, 'ssot__Id__c', indiv, 'ssot__Id__c');
    expect(emptyKq).toEqual({});

    expect(
      resolveIncludeKeyQualifier({ includeKeyQualifier: false, leftKeyQualifier: 'KQ_A', rightKeyQualifier: 'KQ_B' }, validKq)
    ).toBe(false);
    expect(resolveIncludeKeyQualifier({ includeKeyQualifier: false }, validKq)).toBe(true);
    expect(resolveIncludeKeyQualifier({ includeKeyQualifier: true }, emptyKq)).toBe(false);
  });

  it('resolves 1-hop, 2-hop UnifiedLink paths, and safe heuristics without false unrelated joins', () => {
    const catalog = makeJoinCatalog();
    const [indiv, email, unifiedIndiv, unifiedLink, loyaltyDlo, unrelatedAccount] = catalog.objects;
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
    const direct = findBestJoinEdge(indiv, email, graph);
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
    const heuristic = findBestJoinEdge(indiv, loyaltyDlo, graph);
    expect(heuristic).toMatchObject({
      fromField: 'ssot__Id__c',
      toField: 'IndividualId__c',
      source: 'heuristic'
    });

    // Generic PKs (ssot__Id__c) must NOT falsely join unrelated objects (Individual vs Account)
    expect(findBestJoinEdge(indiv, unrelatedAccount, new Map())).toBeNull();

    // UnifiedLink heuristic requires matching entity family (Individual link matches Individual, NOT Account)
    expect(findBestJoinEdge(unifiedLink, indiv, new Map())).toMatchObject({
      fromField: 'SourceRecordId__c',
      toField: 'ssot__Id__c',
      source: 'heuristic'
    });
    expect(findBestJoinEdge(unifiedLink, unifiedIndiv, new Map())).toMatchObject({
      fromField: 'UnifiedRecordId__c',
      toField: 'ssot__Id__c',
      source: 'heuristic'
    });
    expect(findBestJoinEdge(unifiedLink, unrelatedAccount, new Map())).toBeNull();

    // Suggestions include 1-hop and 2-hop candidates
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

  it('formats Data 360 SQL JOIN clauses, rewrites qualified table refs when aliasing, and reconciles explicit aliases', () => {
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

    expect(formatJoinClause(step)).toBe(
      [
        'LEFT JOIN ssot__ContactPointEmail__dlm cpe',
        '  ON ind.ssot__Id__c = cpe.ssot__PartyId__c',
        '  AND ind.KQ_Id__c IS NOT DISTINCT FROM cpe.KQ_PartyId__c'
      ].join('\n')
    );

    // 1. Unaliased FROM with table-qualified column refs -> rewrites table refs outside string literals
    const qualifiedExisting = [
      'SELECT ssot__Individual__dlm.ssot__Id__c',
      'FROM ssot__Individual__dlm',
      `WHERE ssot__Individual__dlm.ssot__FirstName__c = 'ssot__Individual__dlm.literal'`,
      'LIMIT 25;'
    ].join('\n');
    const injectedQualified = injectJoinsIntoSql(
      qualifiedExisting,
      { objectName: 'ssot__Individual__dlm', alias: 'ind' },
      [step]
    );
    expect(injectedQualified).toBe(
      [
        'SELECT ind.ssot__Id__c',
        'FROM ssot__Individual__dlm ind',
        'LEFT JOIN ssot__ContactPointEmail__dlm cpe',
        '  ON ind.ssot__Id__c = cpe.ssot__PartyId__c',
        '  AND ind.KQ_Id__c IS NOT DISTINCT FROM cpe.KQ_PartyId__c',
        `WHERE ind.ssot__FirstName__c = 'ssot__Individual__dlm.literal'`,
        'LIMIT 25;'
      ].join('\n')
    );

    // 2. Existing SQL already uses explicit alias `p` while builder has `ind` -> reconciles ON clause to `p`
    const aliasedExisting = `SELECT p.ssot__Id__c\nFROM ssot__Individual__dlm p\nLIMIT 10`;
    const injectedAliased = injectJoinsIntoSql(
      aliasedExisting,
      { objectName: 'ssot__Individual__dlm', alias: 'ind' },
      [step]
    );
    expect(injectedAliased).toContain('FROM ssot__Individual__dlm p');
    expect(injectedAliased).toContain('ON p.ssot__Id__c = cpe.ssot__PartyId__c');
    expect(injectedAliased).toContain('AND p.KQ_Id__c IS NOT DISTINCT FROM cpe.KQ_PartyId__c');

    // 3. Full replacement SQL & base detection
    const full = buildJoinedSelectSql({ objectName: 'ssot__Individual__dlm', alias: 'ind' }, [step], 50);
    expect(full).toContain('SELECT\n  ind.*,\n  cpe.*\nFROM ssot__Individual__dlm ind\nLEFT JOIN');
    expect(full).toContain('LIMIT 50');

    expect(detectInitialBaseTable(aliasedExisting, makeJoinCatalog())).toEqual({
      objectName: 'ssot__Individual__dlm',
      alias: 'p'
    });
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

  it('builds multi-table joins, cascades alias renames, recomputes fields on left-table switch, and guards mismatched base tables', async () => {
    const catalog = makeJoinCatalog();
    const rpcCall = vi.fn(async (method: string) => {
      if (method === 'catalog.relationships') return [] as D360RelationshipInfo[];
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
        currentSql={`SELECT *\nFROM UnifiedssotIndividual__dlm\nLIMIT 10`}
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
        objectName: 'UnifiedssotIndividual__dlm'
      })
    );

    // Click 2-hop suggestion: Individual via UnifiedLinkssotIndividual__dlm
    const twoHopBtn = screen.getByRole('button', { name: /\+ Individual/i });
    fireEvent.click(twoHopBtn);

    expect(screen.getByTestId('d360-join-step-0')).toBeTruthy();
    expect(screen.getByTestId('d360-join-step-1')).toBeTruthy();

    // Rename step 0's alias -> cascades to step 1's leftAlias
    const linkAliasInput = screen.getByLabelText('Alias for UnifiedLinkssotIndividual__dlm') as HTMLInputElement;
    fireEvent.change(linkAliasInput, { target: { value: 'lnk' } });
    expect(screen.getByTestId('d360-join-sql-preview').textContent).toContain('LEFT JOIN UnifiedLinkssotIndividual__dlm lnk');
    expect(screen.getByTestId('d360-join-sql-preview').textContent).toContain('ON lnk.SourceRecordId__c = ind.ssot__Id__c');

    // Change step 1's left table from lnk to base (ui) -> recomputes leftField to ssot__Id__c (from UnifiedssotIndividual)
    const leftTableSelect = screen.getByLabelText('Left table for join 2') as HTMLSelectElement;
    fireEvent.change(leftTableSelect, { target: { value: 'ui' } });
    expect((screen.getByLabelText('Left join field for ssot__Individual__dlm') as HTMLSelectElement).value).toBe('ssot__Id__c');

    // Switch base table to ssot__Individual__dlm while SQL still queries UnifiedssotIndividual__dlm -> Insert disabled with notice
    const baseSelect = screen.getByLabelText('Base FROM table') as HTMLSelectElement;
    fireEvent.change(baseSelect, { target: { value: 'ssot__Individual__dlm' } });
    fireEvent.click(screen.getByRole('button', { name: /\+ Contact Point Email/i }));

    expect(screen.getByTestId('d360-join-base-mismatch')).toBeTruthy();
    expect((screen.getByRole('button', { name: 'Insert JOIN into Query' }) as HTMLButtonElement).disabled).toBe(true);

    // Toggle KQ_ off and Replace Query succeeds
    const kqCheckbox = screen.getByRole('checkbox');
    expect((kqCheckbox as HTMLInputElement).checked).toBe(true);
    fireEvent.click(kqCheckbox);
    expect(screen.getByTestId('d360-join-sql-preview').textContent).not.toContain('IS NOT DISTINCT FROM');

    fireEvent.click(screen.getByRole('button', { name: 'Replace Query' }));
    expect(onReplaceQuery).toHaveBeenCalledTimes(1);
    const replacedSql = onReplaceQuery.mock.calls[0][0] as string;
    expect(replacedSql).toContain('SELECT\n  ind.*,\n  cpe.*');
    expect(replacedSql).not.toContain('IS NOT DISTINCT FROM');
  });

  it('retains in-flight relationship hydration across step edits and handles describeObject rejections cleanly', async () => {
    const catalog = makeJoinCatalog();
    // Make Loyalty_Member__dll have empty fields to trigger onDescribeObject
    catalog.objects[4] = { ...catalog.objects[4], fields: [] };

    let resolveRel!: (rels: D360RelationshipInfo[]) => void;
    const relPromise = new Promise<D360RelationshipInfo[]>((res) => {
      resolveRel = res;
    });
    const rpcCall = vi.fn((method: string) => {
      if (method === 'catalog.relationships') return relPromise;
      return Promise.resolve(null);
    });
    const onDescribeObject = vi.fn().mockRejectedValueOnce(new Error('Transient describe error'));

    render(
      <SqlJoinBuilderDrawer
        width={400}
        orgKey="d360-uat"
        dataspace="default"
        catalog={catalog}
        currentSql="SELECT * FROM ssot__Individual__dlm"
        rpcCall={rpcCall as unknown as <T = unknown>(method: string, args?: Record<string, unknown>) => Promise<T>}
        onDescribeObject={onDescribeObject}
        onInsertJoins={vi.fn()}
        onReplaceQuery={vi.fn()}
        onClose={vi.fn()}
      />
    );

    expect(screen.getByText('Loading relationships…')).toBeTruthy();

    // Edit activeTables while initial relationship RPC is still in-flight
    const searchTable = screen.getByLabelText('Search table to join');
    fireEvent.change(searchTable, { target: { value: 'Loyalty' } });
    fireEvent.click(screen.getByRole('button', { name: /Loyalty Member/i }));

    await waitFor(() => expect(onDescribeObject).toHaveBeenCalledWith('Loyalty_Member__dll'));

    // Resolve the in-flight relationship RPC -> results must apply & loading indicator must clear
    resolveRel([
      {
        name: 'Rel_Dynamic_Account',
        fromObject: 'ssot__Individual__dlm',
        fromField: 'ssot__Id__c',
        toObject: 'ssot__Account__dlm',
        toField: 'ssot__Id__c',
        cardinality: 'ONETOONE',
        status: 'ACTIVE'
      }
    ]);

    await waitFor(() => expect(screen.queryByText('Loading relationships…')).toBeNull());
    await waitFor(() => expect(screen.getByRole('button', { name: /\+ Account/i })).toBeTruthy());
  });

  it('opens Join Builder, clears pending target on close, resets on tab switch, and searches + scrolls SQL output', async () => {
    const catalog = makeJoinCatalog();
    const sqlResult: SqlExecutionResult = {
      queryId: 'q-search-1',
      status: 'FINISHED',
      columns: [
        { name: 'ssot__Id__c', type: 'TEXT' },
        { name: 'ssot__EmailAddress__c', type: 'TEXT' }
      ],
      rows: [
        ['ind_001', 'row1.alpha@example.com'],
        ['ind_002', 'row2.beta@example.com'],
        ['ind_003', 'row3.alpha@example.com']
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
      },
      {
        id: 'tab-2',
        projectId: 'proj-1',
        title: 'Query 2.sql',
        sql: 'SELECT * FROM ssot__Account__dlm LIMIT 20',
        dataspace: 'default',
        position: 1,
        updatedAt: 1001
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
    await waitFor(() => expect(screen.getByText('row1.alpha@example.com')).toBeTruthy());

    // 2. Search results bar highlights matches, updates count, navigates with Enter/Shift+Enter, and scrolls
    const searchInput = screen.getByLabelText('Search query results') as HTMLInputElement;
    fireEvent.change(searchInput, { target: { value: 'alpha' } });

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

    // 3. Expand Contact Point Email in Schema Explorer and click "+ Join"
    const emailSchemaRow = container.querySelector('[data-object-name="ssot__ContactPointEmail__dlm"]') as HTMLElement;
    fireEvent.click(emailSchemaRow);
    const schemaJoinBtn = await screen.findByRole('button', { name: '+ Join' });
    fireEvent.click(schemaJoinBtn);

    await waitFor(() => expect(screen.getByTestId('d360-join-builder-drawer')).toBeTruthy());
    await waitFor(() => expect(screen.getByTestId('d360-join-step-0')).toBeTruthy());

    // 4. Close and reopen via "+ Join Table" -> old Schema Explorer target must NOT be re-added
    fireEvent.click(screen.getByRole('button', { name: 'Close Join Builder' }));
    expect(screen.queryByTestId('d360-join-builder-drawer')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /\+ Join Table/i }));
    expect(screen.getByTestId('d360-join-builder-drawer')).toBeTruthy();
    expect(screen.queryByTestId('d360-join-step-0')).toBeNull();

    // 5. Switch to Query 2.sql -> Join Builder resets base table to ssot__Account__dlm
    fireEvent.click(screen.getByText('Query 2.sql'));
    await waitFor(() =>
      expect((screen.getByLabelText('Base FROM table') as HTMLSelectElement).value).toBe('ssot__Account__dlm')
    );
  });

  it('starts with an empty base table on comment-only SQL, auto-syncs until customized, and supports Reset, Clear joins, and Sync from SQL', async () => {
    const catalog = makeJoinCatalog();
    const rpcCall = vi.fn(async (method: string) => {
      if (method === 'catalog.relationships') return [] as D360RelationshipInfo[];
      return null;
    });

    const props = {
      width: 400,
      orgKey: 'd360-uat',
      dataspace: 'default',
      catalog,
      rpcCall: rpcCall as unknown as <T = unknown>(method: string, args?: Record<string, unknown>) => Promise<T>,
      onInsertJoins: vi.fn(),
      onReplaceQuery: vi.fn(),
      onClose: vi.fn()
    };

    const { rerender } = render(
      <SqlJoinBuilderDrawer {...props} currentSql={"-- Data 360 Query Studio · Data Space: default\n"} />
    );

    // 1. Blank/comment-only SQL -> no fallback to objects[0]
    const baseSelect = screen.getByLabelText('Base FROM table') as HTMLSelectElement;
    const baseAlias = screen.getByLabelText('Base table alias') as HTMLInputElement;
    const resetBtn = screen.getByRole('button', { name: 'Reset' }) as HTMLButtonElement;
    const insertBtn = screen.getByRole('button', { name: 'Insert JOIN into Query' }) as HTMLButtonElement;
    const replaceBtn = screen.getByRole('button', { name: 'Replace Query' }) as HTMLButtonElement;

    expect(baseSelect.value).toBe('');
    expect(baseAlias.value).toBe('');
    expect(baseAlias.disabled).toBe(true);
    expect(resetBtn.disabled).toBe(true);
    expect(insertBtn.disabled).toBe(true);
    expect(replaceBtn.disabled).toBe(true);
    expect(screen.queryByTestId('d360-join-sql-preview')).toBeNull();
    expect(screen.getByText('Select a base table above to discover related objects.')).toBeTruthy();

    // 2. While untouched, SQL edits auto-sync the base table
    rerender(<SqlJoinBuilderDrawer {...props} currentSql="SELECT * FROM ssot__Individual__dlm LIMIT 10" />);
    await waitFor(() => expect(baseSelect.value).toBe('ssot__Individual__dlm'));
    expect(baseAlias.disabled).toBe(false);
    expect(baseAlias.value).toBe('ind');
    expect(resetBtn.disabled).toBe(false);

    rerender(<SqlJoinBuilderDrawer {...props} currentSql="SELECT * FROM ssot__Account__dlm a LIMIT 10" />);
    await waitFor(() => expect(baseSelect.value).toBe('ssot__Account__dlm'));
    expect(baseAlias.value).toBe('a');

    // 3. Customize base table -> subsequent SQL edits do not overwrite it; Sync from SQL appears
    fireEvent.change(baseSelect, { target: { value: 'ssot__Individual__dlm' } });
    rerender(<SqlJoinBuilderDrawer {...props} currentSql="SELECT * FROM UnifiedssotIndividual__dlm LIMIT 10" />);
    expect(baseSelect.value).toBe('ssot__Individual__dlm');
    expect(screen.getByRole('button', { name: 'Sync from SQL' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Use UnifiedssotIndividual__dlm' })).toBeTruthy();

    // 4. Add a join, then click Clear joins -> removes steps while keeping base table
    fireEvent.click(screen.getByRole('button', { name: /\+ Contact Point Email/i }));
    expect(screen.getByTestId('d360-join-step-0')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Clear joins' }));
    expect(screen.queryByTestId('d360-join-step-0')).toBeNull();
    expect(baseSelect.value).toBe('ssot__Individual__dlm');

    // 5. Add a join + search text, then click header Reset -> blanks entire config and stays blank despite SQL
    fireEvent.click(screen.getByRole('button', { name: /\+ Contact Point Email/i }));
    const searchTable = screen.getByLabelText('Search table to join') as HTMLInputElement;
    fireEvent.change(searchTable, { target: { value: 'Account' } });
    expect(searchTable.value).toBe('Account');

    fireEvent.click(resetBtn);
    expect(baseSelect.value).toBe('');
    expect(baseAlias.value).toBe('');
    expect(baseAlias.disabled).toBe(true);
    expect(searchTable.value).toBe('');
    expect(screen.queryByTestId('d360-join-step-0')).toBeNull();
    expect(screen.queryByTestId('d360-join-sql-preview')).toBeNull();
    expect(resetBtn.disabled).toBe(true);

    // Still stays blank on further SQL edits until user picks a table or clicks Sync from SQL
    rerender(<SqlJoinBuilderDrawer {...props} currentSql="SELECT * FROM ssot__Account__dlm LIMIT 10" />);
    expect(baseSelect.value).toBe('');

    // 6. Click Sync from SQL -> adopts SQL base table and re-enables auto-sync
    fireEvent.click(screen.getByRole('button', { name: 'Sync from SQL' }));
    expect(baseSelect.value).toBe('ssot__Account__dlm');
    rerender(<SqlJoinBuilderDrawer {...props} currentSql="SELECT * FROM ssot__Individual__dlm LIMIT 10" />);
    await waitFor(() => expect(baseSelect.value).toBe('ssot__Individual__dlm'));
  });

  it('sets clicked object as base table when using Add Any Table or Schema Explorer + Join on an empty query', async () => {
    const catalog = makeJoinCatalog();
    const tabs: SqlTabRecord[] = [
      {
        id: 'tab-blank',
        projectId: 'proj-1',
        title: 'Query 1.sql',
        sql: '-- Data 360 Query Studio · Data Space: default\n',
        dataspace: 'default',
        position: 0,
        updatedAt: 1000
      }
    ];
    const rpcCall = vi.fn(async (method: string) => {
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

    // Expand Contact Point Email in Schema Explorer and click + Join on a blank query
    const emailRow = container.querySelector('[data-object-name="ssot__ContactPointEmail__dlm"]') as HTMLElement;
    fireEvent.click(emailRow);
    fireEvent.click(await screen.findByRole('button', { name: '+ Join' }));

    await waitFor(() => expect(screen.getByTestId('d360-join-builder-drawer')).toBeTruthy());
    await waitFor(() =>
      expect((screen.getByLabelText('Base FROM table') as HTMLSelectElement).value).toBe(
        'ssot__ContactPointEmail__dlm'
      )
    );
    expect(screen.queryByTestId('d360-join-step-0')).toBeNull();

    // Second consecutive Schema Explorer + Join click must add a joined table step (monotonic seq)
    const indivRow = container.querySelector('[data-object-name="ssot__Individual__dlm"]') as HTMLElement;
    fireEvent.click(indivRow);
    fireEvent.click(await screen.findByRole('button', { name: '+ Join' }));
    await waitFor(() => expect(screen.getByTestId('d360-join-step-0')).toBeTruthy());
    expect(screen.getByTestId('d360-join-sql-preview').textContent).toContain('ssot__Individual__dlm');

    // Reset to empty, then pick Account via Add Any Table -> sets Account as base table
    fireEvent.click(screen.getByRole('button', { name: 'Reset' }));
    expect((screen.getByLabelText('Base FROM table') as HTMLSelectElement).value).toBe('');

    fireEvent.change(screen.getByLabelText('Search table to join'), { target: { value: 'Account' } });
    const pickerList = screen.getByTestId('d360-join-picker-list'); fireEvent.click(pickerList.querySelector('button') as HTMLElement);
    expect((screen.getByLabelText('Base FROM table') as HTMLSelectElement).value).toBe('ssot__Account__dlm');
    expect(screen.queryByTestId('d360-join-step-0')).toBeNull();
  });
});
