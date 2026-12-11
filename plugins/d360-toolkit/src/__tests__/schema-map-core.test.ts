import { describe, expect, it } from 'vitest';
import { buildPrecomputedHandoffEdge } from '../app/SqlJoinBuilderDrawer.tsx';
import {
  applyManualOverridesToLayout,
  buildRoundedOrthogonalPath,
  computeElkSchemaLayout,
  computeFallbackGridLayout,
  computeFieldAnchorY,
  computeFitViewportForNodes,
  estimateCardSize,
  routeSchemaEdges,
  snap4
} from '../app/schema-map/elkLayout.ts';
import { buildEditorialHtml, buildEditorialSvg, escapeXml } from '../app/schema-map/exportEditorialDiagram.ts';
import {
  buildSchemaMapModel,
  buildSqlJoinSnippetForEdge,
  classifyObjectCluster,
  collectDataGraphObjectNames,
  computeFocusVisibility,
  DEFAULT_SCHEMA_MAP_FILTERS,
  foldObjectFieldsForCard,
  formatCardinalityLabel,
  formatShortFieldName,
  resolveEffectiveLod
} from '../app/schema-map/schemaGraphModel.ts';
import type { D360ObjectSummary, DataGraphSummary, SchemaCatalog } from '../shared/types.ts';

function makeRichCatalog(): SchemaCatalog {
  const manyFields = [
    { name: 'ssot__Id__c', displayName: 'Individual Id', type: 'TEXT', isPrimaryKey: true, keyQualifier: 'KQ_Id__c' },
    { name: 'KQ_Id__c', type: 'TEXT' },
    { name: 'ssot__AccountId__c', type: 'TEXT', isForeignKey: true },
    { name: 'KQ_AccountId__c', type: 'TEXT' },
    ...Array.from({ length: 14 }, (_, idx) => ({
      name: `ssot__Attr${String(idx + 1).padStart(2, '0')}__c`,
      displayName: `Attribute ${idx + 1}`,
      type: 'TEXT'
    }))
  ];

  const individual: D360ObjectSummary = {
    name: 'ssot__Individual__dlm',
    displayName: 'Individual',
    kind: 'dmo',
    category: 'Profile',
    mapped: true,
    fields: manyFields,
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
        name: 'Rel_Order_Individual_Inactive',
        fromObject: 'ssot__SalesOrder__dlm',
        fromField: 'ssot__SoldToCustomerId__c',
        toObject: 'ssot__Individual__dlm',
        toField: 'ssot__Id__c',
        cardinality: 'MANYTOONE',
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
      { name: 'KQ_PartyId__c', type: 'TEXT' },
      { name: 'ssot__EmailAddress__c', type: 'TEXT' }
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
      { name: 'ssot__EmailId__c', type: 'TEXT', isForeignKey: true },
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

  const unifiedInd: D360ObjectSummary = {
    name: 'UnifiedssotIndividual__dlm',
    displayName: 'Unified Individual',
    kind: 'dmo',
    category: 'Profile',
    mapped: true,
    fields: [{ name: 'ssot__Id__c', type: 'TEXT', isPrimaryKey: true }]
  };

  const unifiedLink: D360ObjectSummary = {
    name: 'UnifiedLinkssotIndividual__dlm',
    displayName: 'Unified Link Individual',
    kind: 'dmo',
    category: 'Other',
    mapped: true,
    fields: [
      { name: 'SourceRecordId__c', type: 'TEXT', isForeignKey: true },
      { name: 'UnifiedRecordId__c', type: 'TEXT', isForeignKey: true },
      { name: 'KQ_SourceRecordId__c', type: 'TEXT' }
    ]
  };

  const isolatedUnmapped: D360ObjectSummary = {
    name: 'CustomUnmapped__dlm',
    displayName: 'Custom Unmapped',
    kind: 'dmo',
    mapped: false,
    fields: [{ name: 'Id__c', type: 'TEXT' }]
  };

  const isolatedMapped: D360ObjectSummary = {
    name: 'ssot__IsolatedDmo__dlm',
    displayName: 'Isolated DMO',
    kind: 'dmo',
    category: 'Other',
    mapped: true,
    fields: [{ name: 'ssot__Id__c', type: 'TEXT', isPrimaryKey: true }]
  };

  const dloObj: D360ObjectSummary = {
    name: 'CRM_Contact__dll',
    displayName: 'CRM Contact',
    kind: 'dlo',
    mapped: true,
    fields: [{ name: 'Id__c', type: 'TEXT', isPrimaryKey: true }]
  };

  const ciObj: D360ObjectSummary = {
    name: 'LifetimeValue__cio',
    displayName: 'Lifetime Value',
    kind: 'ci',
    mapped: true,
    fields: [{ name: 'CustomerId__c', type: 'TEXT' }]
  };

  return {
    orgKey: 'd360-dev',
    dataspace: 'default',
    cachedAt: 1700000000000,
    includesUnmappedDmos: true,
    objects: [
      individual,
      email,
      order,
      unifiedInd,
      unifiedLink,
      isolatedUnmapped,
      isolatedMapped,
      dloObj,
      ciObj
    ]
  };
}

function makeStarHubCatalog(): SchemaCatalog {
  const hub: D360ObjectSummary = {
    name: 'ssot__Individual__dlm',
    displayName: 'Individual',
    kind: 'dmo',
    category: 'Profile',
    mapped: true,
    fields: [{ name: 'ssot__Id__c', type: 'TEXT', isPrimaryKey: true }],
    relationships: []
  };
  const spokes: D360ObjectSummary[] = Array.from({ length: 10 }, (_, idx) => {
    const isEngagement = idx >= 5;
    const name = isEngagement ? `ssot__Engage${idx}__dlm` : `ssot__ProfileChild${idx}__dlm`;
    return {
      name,
      displayName: isEngagement ? `Engagement ${idx}` : `Profile Child ${idx}`,
      kind: 'dmo',
      category: isEngagement ? 'Engagement' : 'Profile',
      mapped: true,
      fields: [
        { name: 'ssot__Id__c', type: 'TEXT', isPrimaryKey: true },
        { name: 'ssot__PartyId__c', type: 'TEXT', isForeignKey: true }
      ],
      relationships: [
        {
          name: `Rel_${idx}`,
          fromObject: name,
          fromField: 'ssot__PartyId__c',
          toObject: 'ssot__Individual__dlm',
          toField: 'ssot__Id__c',
          cardinality: 'NTOONE',
          status: 'ACTIVE'
        }
      ]
    };
  });
  return {
    orgKey: 'd360-dev',
    dataspace: 'default',
    cachedAt: 1700000000000,
    includesUnmappedDmos: false,
    objects: [hub, ...spokes]
  };
}

const SAMPLE_GRAPH: DataGraphSummary = {
  apiName: 'Unified_Profile_RT',
  entityName: 'Unified_Profile_RT',
  label: 'Unified Profile RT',
  type: 'real-time',
  status: 'Ready',
  lookupCandidates: [],
  dataspace: 'default',
  primaryObjectName: 'UnifiedssotIndividual__dlm',
  rootNode: {
    objectName: 'UnifiedssotIndividual__dlm',
    keyFields: ['ssot__Id__c'],
    fields: ['ssot__Id__c'],
    children: [
      {
        objectName: 'ssot__Individual__dlm',
        keyFields: ['ssot__Id__c'],
        fields: ['ssot__Id__c'],
        children: []
      }
    ]
  }
};

describe('schemaGraphModel', () => {
  it('resolves LOD thresholds, shortens field labels, and formats cardinality labels', () => {
    expect(resolveEffectiveLod('auto', 0.5)).toBe('overview');
    expect(resolveEffectiveLod('auto', 0.9)).toBe('keys');
    expect(resolveEffectiveLod('auto', 1.2)).toBe('fields');
    expect(resolveEffectiveLod('fields', 0.4)).toBe('fields');

    expect(formatShortFieldName('ssot__PartyId__c')).toBe('PartyId');
    expect(formatShortFieldName('UnifiedRecordId__c')).toBe('UnifiedRecordId');

    expect(formatCardinalityLabel(undefined)).toBe('N:1');
    expect(formatCardinalityLabel('ONETOONE')).toBe('1:1');
    expect(formatCardinalityLabel('NTOONE')).toBe('N:1');
    expect(formatCardinalityLabel('ONETOMANY')).toBe('1:N');
    expect(formatCardinalityLabel('MANYTOMANY')).toBe('N:M');
    expect(formatCardinalityLabel('CUSTOM')).toBe('CUSTOM');
  });

  it('folds KQ_* columns onto parent rows, prioritizes PK/FK & search, caps at 12 rows, and matches displayName in overview mode', () => {
    const catalog = makeRichCatalog();
    const ind = catalog.objects[0];

    const fieldsLod = foldObjectFieldsForCard(ind, 'fields', '');
    expect(fieldsLod.pkCount).toBe(1);
    expect(fieldsLod.fkCount).toBe(1);
    expect(fieldsLod.kqCount).toBe(2);
    expect(fieldsLod.visibleRows.length).toBe(12);
    expect(fieldsLod.hiddenRowCount).toBe(fieldsLod.totalFoldedRows - 12);
    expect(fieldsLod.visibleRows[0].field.name).toBe('ssot__Id__c');
    expect(fieldsLod.visibleRows[0].qualifierName).toBe('KQ_Id__c');
    expect(fieldsLod.visibleRows[1].field.name).toBe('ssot__AccountId__c');
    expect(fieldsLod.visibleRows[1].qualifierName).toBe('KQ_AccountId__c');

    const keysLod = foldObjectFieldsForCard(ind, 'keys', 'attr14');
    expect(keysLod.visibleRows.map((r) => r.field.name)).toEqual([
      'ssot__Id__c',
      'ssot__AccountId__c',
      'ssot__Attr14__c'
    ]);

    const overviewLod = foldObjectFieldsForCard(ind, 'overview', '');
    expect(overviewLod.visibleRows).toEqual([]);
    expect(overviewLod.hasSearchMatch).toBe(false);

    // Search matching a field displayName works even in Compact (overview) mode where no field rows are rendered
    const overviewDisplayNameMatch = foldObjectFieldsForCard(ind, 'overview', 'Attribute 14');
    expect(overviewDisplayNameMatch.visibleRows).toEqual([]);
    expect(overviewDisplayNameMatch.hasSearchMatch).toBe(true);

    const overviewSearchModel = buildSchemaMapModel({
      catalog,
      filters: { ...DEFAULT_SCHEMA_MAP_FILTERS, search: 'Attribute 14' },
      lod: 'overview'
    });
    expect(overviewSearchModel.nodeById.get('ssot__Individual__dlm')?.matchesSearch).toBe(true);
    expect(overviewSearchModel.nodeById.get('ssot__ContactPointEmail__dlm')?.matchesSearch).toBe(false);
  });

  it('classifies clusters and builds SchemaMapModel with inferred UnifiedLink edges, legend filtering, Data Graph overlay, and focus hops', () => {
    const catalog = makeRichCatalog();

    expect(classifyObjectCluster(catalog.objects[8], false)).toBe('ci');
    expect(classifyObjectCluster(catalog.objects[3], false)).toBe('identity');
    expect(classifyObjectCluster(catalog.objects[0], true)).toBe('unconnected');

    expect(collectDataGraphObjectNames(SAMPLE_GRAPH)).toEqual(
      new Set(['unifiedssotindividual__dlm', 'ssot__individual__dlm'])
    );

    const model = buildSchemaMapModel({
      catalog,
      graphs: [SAMPLE_GRAPH],
      filters: {
        ...DEFAULT_SCHEMA_MAP_FILTERS,
        dataGraphApiName: 'Unified_Profile_RT'
      },
      lod: 'keys'
    });

    // Connected DMOs + inferred UnifiedLink edges are present
    expect(model.nodes.map((n) => n.id)).toContain('ssot__Individual__dlm');
    expect(model.nodes.map((n) => n.id)).toContain('UnifiedssotIndividual__dlm');
    expect(model.nodes.map((n) => n.id)).toContain('UnifiedLinkssotIndividual__dlm');
    expect(model.availableClusterIds).toEqual(['identity', 'profile', 'engagement']);
    // Isolated mapped DMO is held in isolatedNodes tray by default
    expect(model.isolatedNodes.map((n) => n.id)).toContain('ssot__IsolatedDmo__dlm');
    expect(model.nodes.map((n) => n.id)).not.toContain('ssot__IsolatedDmo__dlm');
    // Inferred edges created
    expect(model.edges.some((e) => e.source === 'inferred')).toBe(true);
    // Inactive edge excluded by default
    expect(model.edges.some((e) => e.inactive)).toBe(false);
    // Data graph highlight flags applied
    expect(model.nodeById.get('UnifiedssotIndividual__dlm')?.isInDataGraph).toBe(true);
    expect(model.nodeById.get('ssot__Individual__dlm')?.isInDataGraph).toBe(true);

    // Legend category hiding filters visible nodes while keeping availableClusterIds intact
    const hiddenEngModel = buildSchemaMapModel({
      catalog,
      filters: {
        ...DEFAULT_SCHEMA_MAP_FILTERS,
        hiddenClusters: ['engagement']
      },
      lod: 'overview'
    });
    expect(hiddenEngModel.availableClusterIds).toContain('engagement');
    expect(hiddenEngModel.nodes.map((n) => n.id)).not.toContain('ssot__SalesOrder__dlm');

    // Focus depth: null for 'all', 1-hop vs 2-hop for SalesOrder
    expect(computeFocusVisibility(model, 'ssot__SalesOrder__dlm', 'all')).toBeNull();
    const hop1 = computeFocusVisibility(model, 'ssot__SalesOrder__dlm', '1-hop')!;
    expect(hop1.highlightedNodes.has('ssot__SalesOrder__dlm')).toBe(true);
    expect(hop1.highlightedNodes.has('ssot__ContactPointEmail__dlm')).toBe(true);
    expect(hop1.highlightedNodes.has('ssot__Individual__dlm')).toBe(false);

    const hop2 = computeFocusVisibility(model, 'ssot__SalesOrder__dlm', '2-hop')!;
    expect(hop2.highlightedNodes.has('ssot__Individual__dlm')).toBe(true);

    // Enabling CIs, unmapped, inactive, and showing isolated includes CIs & unmapped DMOs while always excluding DLOs
    const fullModel = buildSchemaMapModel({
      catalog,
      filters: {
        ...DEFAULT_SCHEMA_MAP_FILTERS,
        includeCi: true,
        includeUnmappedDmos: true,
        showInactiveRelationships: true,
        hideIsolated: false
      },
      lod: 'keys'
    });
    expect(fullModel.nodes.map((n) => n.id)).not.toContain('CRM_Contact__dll');
    expect(fullModel.nodes.map((n) => n.id)).toContain('LifetimeValue__cio');
    expect(fullModel.nodes.map((n) => n.id)).toContain('CustomUnmapped__dlm');
    expect(fullModel.edges.some((e) => e.inactive)).toBe(true);
  });

  it('retains self-referential relationships as connected nodes and routes them as loops in layout and SVG export', async () => {
    const accountHierarchy: D360ObjectSummary = {
      name: 'ssot__Account__dlm',
      displayName: 'Account',
      kind: 'dmo',
      category: 'Profile',
      mapped: true,
      fields: [
        { name: 'ssot__Id__c', type: 'TEXT', isPrimaryKey: true },
        { name: 'ssot__ParentAccountId__c', type: 'TEXT', isForeignKey: true }
      ],
      relationships: [
        {
          name: 'Rel_Account_Parent',
          fromObject: 'ssot__Account__dlm',
          fromField: 'ssot__ParentAccountId__c',
          toObject: 'ssot__Account__dlm',
          toField: 'ssot__Id__c',
          cardinality: 'NTOONE',
          status: 'ACTIVE'
        }
      ]
    };

    const catalog: SchemaCatalog = {
      orgKey: 'd360-dev',
      dataspace: 'default',
      cachedAt: 1700000000000,
      includesUnmappedDmos: false,
      objects: [accountHierarchy]
    };

    const model = buildSchemaMapModel({
      catalog,
      filters: DEFAULT_SCHEMA_MAP_FILTERS,
      lod: 'keys'
    });

    // Self-referenced DMO stays visible in the default diagram (not classified as unconnected)
    expect(model.nodes.map((n) => n.id)).toEqual(['ssot__Account__dlm']);
    expect(model.isolatedNodes).toEqual([]);
    expect(model.nodes[0].degree).toBe(1);
    expect(model.edges).toHaveLength(1);
    expect(model.edges[0].fromObject).toBe('ssot__Account__dlm');
    expect(model.edges[0].toObject).toBe('ssot__Account__dlm');

    const fallback = computeFallbackGridLayout(model, 'keys');
    expect(fallback.edges).toHaveLength(1);
    expect(fallback.edges[0].points.length).toBeGreaterThanOrEqual(4);
    expect(fallback.edges[0].pathD).toContain('M ');

    const elk = await computeElkSchemaLayout(model, 'keys');
    expect(elk.edges).toHaveLength(1);
    const box = elk.nodes.get('ssot__Account__dlm')!;
    // Loop extends to the right of the card and is included in canvas bounds
    expect(elk.edges[0].labelX).toBeGreaterThan(box.x + box.width);
    expect(elk.bounds.width).toBeGreaterThanOrEqual(elk.edges[0].labelX);

    const svg = buildEditorialSvg({
      orgKey: 'd360-dev',
      dataspace: 'default',
      model,
      layout: elk,
      lod: 'keys',
      mode: 'light',
      exportedAtIso: '2026-04-10T12:00:00Z'
    });
    expect(svg).toContain('ssot__Account__dlm');
    expect(svg).toContain('ParentAccountId');
  });

  it('builds Data 360 SQL join preview with IS NOT DISTINCT FROM for paired KQ_* columns and safely quotes special identifiers', () => {
    const catalog = makeRichCatalog();
    const model = buildSchemaMapModel({
      catalog,
      filters: DEFAULT_SCHEMA_MAP_FILTERS,
      lod: 'keys'
    });
    const emailEdge = model.edges.find((e) => e.relationshipName === 'Rel_Email_Individual')!;
    const sql = buildSqlJoinSnippetForEdge(
      model.nodeById.get(emailEdge.fromObject)?.object,
      model.nodeById.get(emailEdge.toObject)?.object,
      emailEdge
    );
    expect(sql).toContain('FROM ssot__ContactPointEmail__dlm');
    expect(sql).toContain('LEFT JOIN ssot__Individual__dlm');
    expect(sql).toContain('IS NOT DISTINCT FROM');
    expect(sql).toContain('KQ_PartyId__c');
    expect(sql).toContain('KQ_Id__c');
    expect(sql).not.toMatch(/KQ_PartyId__c\s*=\s*r\.KQ_Id__c/);
    expect(sql).toContain('LIMIT 50');

    // Identifiers containing spaces, quotes, or SQL syntax are safely quoted
    const unsafeFromObj: D360ObjectSummary = {
      name: 'Custom Obj__dlm',
      displayName: 'Custom Obj',
      kind: 'dmo',
      mapped: true,
      fields: [
        { name: 'bad field; DROP TABLE x', type: 'TEXT', keyQualifier: 'KQ_bad"qual' },
        { name: 'KQ_bad"qual', type: 'TEXT' }
      ]
    };
    const unsafeToObj: D360ObjectSummary = {
      name: 'Target__dlm',
      displayName: 'Target',
      kind: 'dmo',
      mapped: true,
      fields: [
        { name: 'target-id', type: 'TEXT', keyQualifier: 'KQ_target key' },
        { name: 'KQ_target key', type: 'TEXT' }
      ]
    };
    const quotedSql = buildSqlJoinSnippetForEdge(unsafeFromObj, unsafeToObj, {
      fromObject: unsafeFromObj.name,
      fromField: 'bad field; DROP TABLE x',
      toObject: unsafeToObj.name,
      toField: 'target-id'
    });
    expect(quotedSql).toContain('FROM "Custom Obj__dlm"');
    expect(quotedSql).toContain('co."bad field; DROP TABLE x" = tar."target-id"');
    expect(quotedSql).toContain('co."KQ_bad""qual" IS NOT DISTINCT FROM tar."KQ_target key"');
  });

  it('inverts cardinality when buildPrecomputedHandoffEdge reverses an incoming Schema Map edge', () => {
    const incomingEdge = {
      fromObject: 'ssot__ContactPointEmail__dlm',
      fromField: 'ssot__PartyId__c',
      toObject: 'ssot__Individual__dlm',
      toField: 'ssot__Id__c',
      cardinality: 'NTOONE',
      relationshipName: 'Rel_Email_Individual'
    };

    const forward = buildPrecomputedHandoffEdge(
      incomingEdge,
      'ssot__ContactPointEmail__dlm',
      'ssot__Individual__dlm'
    );
    expect(forward).toEqual({
      fromObject: 'ssot__ContactPointEmail__dlm',
      fromField: 'ssot__PartyId__c',
      toObject: 'ssot__Individual__dlm',
      toField: 'ssot__Id__c',
      cardinality: 'NTOONE',
      relationshipName: 'Rel_Email_Individual',
      source: 'relationship'
    });

    const reversed = buildPrecomputedHandoffEdge(
      incomingEdge,
      'ssot__Individual__dlm',
      'ssot__ContactPointEmail__dlm'
    );
    expect(reversed).toEqual({
      fromObject: 'ssot__Individual__dlm',
      fromField: 'ssot__Id__c',
      toObject: 'ssot__ContactPointEmail__dlm',
      toField: 'ssot__PartyId__c',
      cardinality: 'ONETOMANY',
      relationshipName: 'Rel_Email_Individual',
      source: 'relationship',
      reversed: true
    });

    const reversedOneToMany = buildPrecomputedHandoffEdge(
      { ...incomingEdge, cardinality: 'ONETOMANY' },
      'ssot__Individual__dlm',
      'ssot__ContactPointEmail__dlm'
    );
    expect(reversedOneToMany?.cardinality).toBe('NTOONE');
  });
});

describe('elkLayout and exportEditorialDiagram', () => {
  it('computes 4px-snapped fallback & ELK layouts, orthogonal rounded paths, manual overrides, and editorial SVG/HTML exports', async () => {
    const catalog = makeRichCatalog();
    const model = buildSchemaMapModel({
      catalog,
      graphs: [SAMPLE_GRAPH],
      filters: {
        ...DEFAULT_SCHEMA_MAP_FILTERS,
        dataGraphApiName: 'Unified_Profile_RT'
      },
      lod: 'keys'
    });

    expect(snap4(13)).toBe(12);
    expect(snap4(14)).toBe(16);

    const sampleNode = model.nodes[0];
    expect(estimateCardSize(sampleNode, 'overview').height).toBe(68);
    expect(estimateCardSize(sampleNode, 'keys').height % 4).toBe(0);

    const path = buildRoundedOrthogonalPath([
      { x: 0, y: 0 },
      { x: 0, y: 0 },
      { x: 40, y: 0 },
      { x: 80, y: 0 },
      { x: 80, y: 60 }
    ]);
    expect(path).toContain('Q 80 0');
    expect(buildRoundedOrthogonalPath([])).toBe('');
    expect(buildRoundedOrthogonalPath([{ x: 4, y: 8 }])).toBe('M 4 8');

    const fallback = computeFallbackGridLayout(model, 'keys');
    expect(fallback.nodes.size).toBe(model.nodes.length);
    expect(fallback.clusters.length).toBeGreaterThan(0);
    expect(fallback.edges.length).toBe(model.edges.length);

    const firstBox = fallback.nodes.get('ssot__Individual__dlm')!;
    const anchorY = computeFieldAnchorY(
      firstBox,
      model.nodeById.get('ssot__Individual__dlm'),
      'ssot__Id__c',
      'keys'
    );
    expect(anchorY).toBeGreaterThan(firstBox.y);
    expect(anchorY).toBeLessThan(firstBox.y + firstBox.height);

    // Async ELK layout
    const elk = await computeElkSchemaLayout(model, 'keys');
    expect(elk.nodes.size).toBe(model.nodes.length);
    for (const box of elk.nodes.values()) {
      expect(box.x % 4).toBe(0);
      expect(box.y % 4).toBe(0);
    }

    // Applying manual overrides updates coordinates and re-routes edges
    const overridden = applyManualOverridesToLayout(elk, model, 'keys', {
      ssot__Individual__dlm: { x: 500, y: 300 }
    });
    expect(overridden.nodes.get('ssot__Individual__dlm')?.x).toBe(500);
    expect(overridden.nodes.get('ssot__Individual__dlm')?.y).toBe(300);

    // Parallel / vertically stacked edge routing covers non-wide-gap branch
    const stackedNodes = new Map(overridden.nodes);
    stackedNodes.set('ssot__ContactPointEmail__dlm', {
      ...stackedNodes.get('ssot__ContactPointEmail__dlm')!,
      x: 500,
      y: 40
    });
    const rerouted = routeSchemaEdges(model, stackedNodes, 'keys');
    expect(rerouted.length).toBe(model.edges.length);

    // Editorial SVG & HTML export (light & dark)
    expect(escapeXml('<a&"b\'>')).toBe('&lt;a&amp;&quot;b&#39;&gt;');

    const svgLight = buildEditorialSvg({
      orgKey: 'd360-dev',
      dataspace: 'default',
      dataspacePrefix: 'ds1_',
      model,
      layout: overridden,
      lod: 'keys',
      mode: 'light',
      exportedAtIso: '2026-04-10T12:00:00Z'
    });
    expect(svgLight).toContain('<svg xmlns="http://www.w3.org/2000/svg"');
    expect(svgLight).toContain('<title>Data 360 Schema Map');
    expect(svgLight).toContain('<desc>');
    expect(svgLight).toContain('ssot__Individual__dlm');
    expect(svgLight).toContain('Official Relationship');
    expect(svgLight).toContain('Inferred UnifiedLink');

    const htmlDark = buildEditorialHtml({
      orgKey: 'd360-dev',
      dataspace: 'default',
      model,
      layout: overridden,
      lod: 'overview',
      mode: 'dark',
      exportedAtIso: '2026-04-10T12:00:00Z'
    });
    expect(htmlDark).toContain('<!DOCTYPE html>');
    expect(htmlDark).toContain('background: #0e1117');
    expect(htmlDark).not.toContain('https://fonts.googleapis.com');
    expect(htmlDark).toContain('Exported 2026-04-10T12:00:00Z');
  });

  it('balances star-hub spokes across left and right wings for high full-view readability without overlaps', async () => {
    const catalog = makeStarHubCatalog();
    const model = buildSchemaMapModel({
      catalog,
      filters: DEFAULT_SCHEMA_MAP_FILTERS,
      lod: 'overview'
    });
    const elk = await computeElkSchemaLayout(model, 'overview', {}, { aspectRatio: 1.7 });
    const boxes = Array.from(elk.nodes.values());
    expect(boxes.length).toBe(11);

    // Zero overlapping cards
    for (let i = 0; i < boxes.length; i += 1) {
      for (let j = i + 1; j < boxes.length; j += 1) {
        const a = boxes[i];
        const b = boxes[j];
        const overlaps =
          a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
        expect(overlaps).toBe(false);
      }
    }

    // Hub sits between left and right wings so full-view fit stays highly legible (>= 80% on 1200x640)
    const hub = elk.nodes.get('ssot__Individual__dlm')!;
    const leftCount = boxes.filter((b) => b.id !== hub.id && b.x < hub.x).length;
    const rightCount = boxes.filter((b) => b.id !== hub.id && b.x > hub.x).length;
    expect(leftCount).toBeGreaterThanOrEqual(4);
    expect(rightCount).toBeGreaterThanOrEqual(4);

    const fit = computeFitViewportForNodes(elk.nodes, { width: 1200, height: 640 });
    expect(fit.zoom).toBeGreaterThanOrEqual(0.8);
  });

  it('includes negative cluster headers and dragged nodes in buildEditorialSvg viewBox', () => {
    const catalog = makeRichCatalog();
    const model = buildSchemaMapModel({ catalog, filters: DEFAULT_SCHEMA_MAP_FILTERS, lod: 'overview' });
    const layout = computeFallbackGridLayout(model, 'overview', {
      ssot__Individual__dlm: { x: -120, y: -40, pinned: true }
    });
    const svg = buildEditorialSvg({
      orgKey: 'd360-dev',
      dataspace: 'default',
      model,
      layout,
      lod: 'overview',
      mode: 'light'
    });
    const match = svg.match(/viewBox="(-?\d+) (-?\d+) (\d+) (\d+)"/);
    expect(match).not.toBeNull();
    const minX = Number(match![1]);
    const minY = Number(match![2]);
    expect(minX).toBeLessThanOrEqual(-136);
    expect(minY).toBeLessThanOrEqual(-72);
    expect(svg).toContain(`<rect x="${minX}" y="${minY}"`);
  });
});
