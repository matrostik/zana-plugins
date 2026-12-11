import { useEffect, useMemo, useRef, useState } from 'react';
import { buildPreviewSql } from '../../shared/d360-utils.ts';
import type { D360FieldInfo, DataGraphSummary, SchemaMapSqlHandoffEdge } from '../../shared/types.ts';
import { SearchInput } from '../SearchInput.tsx';
import { copyTextToClipboard } from '../ui-utils.ts';
import {
  buildSqlJoinSnippetForEdge,
  collectDataGraphObjectNames,
  type SchemaMapEdgeModel,
  type SchemaMapModel,
  type SchemaMapNodeModel
} from './schemaGraphModel.ts';

export type InspectorTab = 'fields' | 'relations' | 'sql';

export interface SchemaMapInspectorProps {
  model: SchemaMapModel;
  graphs: readonly DataGraphSummary[];
  selectedNode: SchemaMapNodeModel | null;
  selectedEdge: SchemaMapEdgeModel | null;
  hydratingObject: string | null;
  activeTab?: InspectorTab;
  onActiveTabChange?: (tab: InspectorTab) => void;
  onSelectNode: (nodeId: string, options?: { center?: boolean }) => void;
  onSelectEdge: (edgeId: string | null) => void;
  onHydrateObject: (objectName: string) => void;
  onOpenSqlInWorkbench: (sql: string, title: string) => void;
  onOpenJoinBuilder: (baseObjectName: string, targetObjectName?: string, edge?: SchemaMapSqlHandoffEdge) => void;
  onOpenDataGraphs: (graphEntityName: string, objectName?: string) => void;
  onClose: () => void;
}

function toHandoffEdge(edge: SchemaMapEdgeModel): SchemaMapSqlHandoffEdge {
  return {
    fromObject: edge.fromObject,
    fromField: edge.fromField,
    toObject: edge.toObject,
    toField: edge.toField,
    cardinality: edge.rawCardinality ?? edge.cardinalityLabel,
    relationshipName: edge.relationshipName
  };
}

export function SchemaMapInspector({
  model,
  graphs,
  selectedNode,
  selectedEdge,
  hydratingObject,
  activeTab: controlledActiveTab,
  onActiveTabChange,
  onSelectNode,
  onSelectEdge,
  onHydrateObject,
  onOpenSqlInWorkbench,
  onOpenJoinBuilder,
  onOpenDataGraphs,
  onClose
}: SchemaMapInspectorProps) {
  const [localActiveTab, setLocalActiveTab] = useState<InspectorTab>('fields');
  const activeTab = controlledActiveTab ?? localActiveTab;
  const setActiveTab = onActiveTabChange ?? setLocalActiveTab;
  const [fieldSearch, setFieldSearch] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [graphMenuOpen, setGraphMenuOpen] = useState(false);
  const graphMenuRef = useRef<HTMLDivElement | null>(null);

  const primaryObject = selectedNode?.object ?? (selectedEdge ? model.nodeById.get(selectedEdge.fromObject)?.object ?? null : null);

  useEffect(() => {
    setGraphMenuOpen(false);
  }, [primaryObject?.name]);

  useEffect(() => {
    if (!graphMenuOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (graphMenuRef.current && !graphMenuRef.current.contains(e.target as Node)) {
        setGraphMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setGraphMenuOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [graphMenuOpen]);

  const triggerCopy = async (key: string, text: string) => {
    const ok = await copyTextToClipboard(text);
    if (ok) {
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1400);
    }
  };

  const nodeRelations = useMemo(() => {
    const anchorId = primaryObject?.name;
    if (!anchorId) return { outgoing: [] as SchemaMapEdgeModel[], incoming: [] as SchemaMapEdgeModel[] };
    const outgoing: SchemaMapEdgeModel[] = [];
    const incoming: SchemaMapEdgeModel[] = [];
    for (const edge of model.edges) {
      if (edge.fromObject === anchorId) outgoing.push(edge);
      else if (edge.toObject === anchorId) incoming.push(edge);
    }
    return { outgoing, incoming };
  }, [model.edges, primaryObject?.name]);

  const matchingGraphs = useMemo(() => {
    if (!primaryObject) return [];
    const targetLower = primaryObject.name.toLowerCase();
    return graphs
      .filter((g) => collectDataGraphObjectNames(g).has(targetLower))
      .sort((a, b) => {
        const aPrimary = a.primaryObjectName.toLowerCase() === targetLower ? 0 : 1;
        const bPrimary = b.primaryObjectName.toLowerCase() === targetLower ? 0 : 1;
        if (aPrimary !== bPrimary) return aPrimary - bPrimary;
        return a.label.localeCompare(b.label);
      });
  }, [graphs, primaryObject]);

  const filteredFields = useMemo(() => {
    if (!primaryObject) return [] as D360FieldInfo[];
    const q = fieldSearch.trim().toLowerCase();
    const list = primaryObject.fields.filter(
      (f) =>
        !q ||
        f.name.toLowerCase().includes(q) ||
        (f.displayName?.toLowerCase().includes(q) ?? false) ||
        f.type.toLowerCase().includes(q)
    );
    return [...list].sort((a, b) => {
      const rank = (f: D360FieldInfo) => (f.isPrimaryKey ? 0 : f.isForeignKey ? 1 : /^kq_/i.test(f.name) ? 2 : 3);
      const diff = rank(a) - rank(b);
      return diff !== 0 ? diff : a.name.localeCompare(b.name);
    });
  }, [primaryObject, fieldSearch]);

  const activeSqlEdge = selectedEdge ?? nodeRelations.outgoing[0] ?? nodeRelations.incoming[0] ?? null;
  const sqlJoinPreview = useMemo(() => {
    if (!activeSqlEdge) return primaryObject ? buildPreviewSql(primaryObject.name, 50) : '';
    const fromObj = model.nodeById.get(activeSqlEdge.fromObject)?.object;
    const toObj = model.nodeById.get(activeSqlEdge.toObject)?.object;
    return buildSqlJoinSnippetForEdge(fromObj, toObj, activeSqlEdge);
  }, [activeSqlEdge, model.nodeById, primaryObject]);

  if (!selectedNode && !selectedEdge) {
    return (
      <aside className="d360-sm-inspector d360-sm-inspector-empty" aria-label="Schema Map Inspector">
        <div className="d360-sm-inspector-head">
          <span className="d360-section-label">Inspector</span>
          <button type="button" className="d360-btn d360-btn-sm" onClick={onClose} aria-label="Close inspector">
            ✕
          </button>
        </div>
        <div className="d360-sm-inspector-placeholder">
          Select any object card or relationship connector on the map to inspect all fields, key qualifiers,
          relationships, and generated Data 360 SQL joins.
        </div>
      </aside>
    );
  }

  const isHydrating = Boolean(primaryObject && hydratingObject === primaryObject.name);

  return (
    <aside className="d360-sm-inspector" aria-label="Schema Map Inspector" data-testid="d360-sm-inspector">
      <div className="d360-sm-inspector-head">
        <div className="d360-sm-inspector-title-wrap">
          <div className="d360-sm-inspector-title">
            {primaryObject?.displayName || primaryObject?.name || selectedEdge?.fromObject}
          </div>
          {primaryObject && (
            <button
              type="button"
              className="d360-sm-copy-api"
              onClick={() => void triggerCopy('api', primaryObject.name)}
              title="Copy API name"
            >
              <code>{primaryObject.name}</code>
              <span>{copiedKey === 'api' ? 'Copied' : 'Copy'}</span>
            </button>
          )}
        </div>
        <button type="button" className="d360-btn d360-btn-sm" onClick={onClose} aria-label="Close inspector">
          ✕
        </button>
      </div>

      {primaryObject && (
        <div className="d360-sm-inspector-meta">
          <span className="d360-badge d360-badge-std">{primaryObject.kind.toUpperCase()}</span>
          {primaryObject.category && <span className="d360-badge d360-badge-muted">{primaryObject.category}</span>}
          {!primaryObject.mapped && <span className="d360-badge d360-badge-prod">Unmapped</span>}
          <span className="d360-badge d360-badge-muted">{primaryObject.fields.length} fields</span>
          {primaryObject.kind === 'dmo' && (
            <button
              type="button"
              className="d360-btn d360-btn-sm"
              disabled={isHydrating}
              onClick={() => onHydrateObject(primaryObject.name)}
              title="Fetch live relationships for this DMO from Salesforce"
            >
              {isHydrating ? 'Hydrating…' : '↻ Relations'}
            </button>
          )}
        </div>
      )}

      {primaryObject && (
        <div className="d360-sm-inspector-actions">
          <button
            type="button"
            className="d360-btn d360-btn-sm"
            onClick={() => onOpenSqlInWorkbench(buildPreviewSql(primaryObject.name, 50), `${primaryObject.name}.sql`)}
          >
            Preview SQL
          </button>
          <button
            type="button"
            className="d360-btn d360-btn-sm"
            onClick={() =>
              onOpenJoinBuilder(
                primaryObject.name,
                activeSqlEdge
                  ? activeSqlEdge.fromObject === primaryObject.name
                    ? activeSqlEdge.toObject
                    : activeSqlEdge.fromObject
                  : undefined,
                activeSqlEdge ? toHandoffEdge(activeSqlEdge) : undefined
              )
            }
          >
            Join Builder
          </button>
          {matchingGraphs.length === 1 && (
            <button
              type="button"
              className="d360-btn d360-btn-sm"
              onClick={() => onOpenDataGraphs(matchingGraphs[0].entityName, primaryObject.name)}
              title={`Open ${matchingGraphs[0].label} in Data Graphs`}
            >
              Graphs (1)
            </button>
          )}
          {matchingGraphs.length > 1 && (
            <div className="d360-sm-more-wrap" ref={graphMenuRef}>
              <button
                type="button"
                className="d360-btn d360-btn-sm"
                aria-expanded={graphMenuOpen}
                aria-haspopup="menu"
                onClick={() => setGraphMenuOpen((prev) => !prev)}
                title={`Included in ${matchingGraphs.map((g) => g.label).join(', ')}`}
              >
                Graphs ({matchingGraphs.length}) ▾
              </button>
              {graphMenuOpen && (
                <div className="d360-sm-more-menu" role="menu" aria-label="Matching Data Graphs">
                  {matchingGraphs.map((graph) => (
                    <button
                      key={graph.apiName}
                      type="button"
                      role="menuitem"
                      className="d360-sm-more-item d360-sm-graph-menu-item"
                      onClick={() => {
                        setGraphMenuOpen(false);
                        onOpenDataGraphs(graph.entityName, primaryObject.name);
                      }}
                    >
                      <span>{graph.label || graph.entityName}</span>
                      <span className={`d360-badge ${graph.type === 'real-time' ? 'd360-badge-rt' : 'd360-badge-std'}`}>
                        {graph.type === 'real-time' ? 'RT' : 'STD'}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      <div className="d360-sm-inspector-tabs" role="tablist" aria-label="Inspector sections">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'fields'}
          className={`d360-sm-tab ${activeTab === 'fields' ? 'active' : ''}`}
          onClick={() => setActiveTab('fields')}
        >
          Fields ({primaryObject?.fields.length ?? 0})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'relations'}
          className={`d360-sm-tab ${activeTab === 'relations' ? 'active' : ''}`}
          onClick={() => setActiveTab('relations')}
        >
          Relations ({nodeRelations.outgoing.length + nodeRelations.incoming.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'sql'}
          className={`d360-sm-tab ${activeTab === 'sql' ? 'active' : ''}`}
          onClick={() => setActiveTab('sql')}
        >
          SQL Join
        </button>
      </div>

      <div className="d360-sm-inspector-body">
        {activeTab === 'fields' && (
          <div className="d360-sm-fields-pane">
            <SearchInput
              value={fieldSearch}
              onChange={setFieldSearch}
              placeholder="Filter fields or KQ columns…"
              ariaLabel="Filter object fields"
            />
            <div className="d360-sm-fields-list">
              {filteredFields.map((field) => {
                const isKqCol = /^kq_/i.test(field.name);
                return (
                  <div key={field.name} className="d360-sm-field-detail">
                    <div className="d360-sm-field-detail-top">
                      <span className="d360-sm-field-badges">
                        {field.isPrimaryKey && <span className="d360-sm-key-tag pk">PK</span>}
                        {field.isForeignKey && <span className="d360-sm-key-tag fk">FK</span>}
                        {(field.keyQualifier || isKqCol) && <span className="d360-sm-key-tag kq">KQ</span>}
                      </span>
                      <button
                        type="button"
                        className="d360-sm-field-name-btn"
                        onClick={() => void triggerCopy(`f:${field.name}`, field.name)}
                        title="Click to copy field API name"
                      >
                        {field.name}
                      </button>
                      <span className="d360-sm-field-type">{copiedKey === `f:${field.name}` ? 'Copied' : field.type}</span>
                    </div>
                    {(field.displayName && field.displayName !== field.name) || field.keyQualifier ? (
                      <div className="d360-sm-field-sub">
                        {field.displayName && field.displayName !== field.name && <span>{field.displayName}</span>}
                        {field.keyQualifier && <code>qualifier: {field.keyQualifier}</code>}
                      </div>
                    ) : null}
                  </div>
                );
              })}
              {filteredFields.length === 0 && <div className="d360-sm-tree-empty">No matching fields.</div>}
            </div>
          </div>
        )}

        {activeTab === 'relations' && (
          <div className="d360-sm-rels-pane">
            <RelationSection
              title={`Outgoing (${nodeRelations.outgoing.length})`}
              edges={nodeRelations.outgoing}
              direction="out"
              selectedEdgeId={selectedEdge?.id ?? null}
              onSelectEdge={onSelectEdge}
              onJumpToNode={(id) => onSelectNode(id, { center: true })}
              onJoin={(edge) => onOpenJoinBuilder(edge.fromObject, edge.toObject, toHandoffEdge(edge))}
            />
            <RelationSection
              title={`Incoming (${nodeRelations.incoming.length})`}
              edges={nodeRelations.incoming}
              direction="in"
              selectedEdgeId={selectedEdge?.id ?? null}
              onSelectEdge={onSelectEdge}
              onJumpToNode={(id) => onSelectNode(id, { center: true })}
              onJoin={(edge) => onOpenJoinBuilder(edge.toObject, edge.fromObject, toHandoffEdge(edge))}
            />
            {nodeRelations.outgoing.length === 0 && nodeRelations.incoming.length === 0 && (
              <div className="d360-sm-tree-empty">
                No visible relationships for this object yet. Use <strong>↻ Relations</strong> or{' '}
                <strong>Sync All Relationships</strong> to fetch live DMO relationships.
              </div>
            )}
          </div>
        )}

        {activeTab === 'sql' && (
          <div className="d360-sm-sql-pane">
            {activeSqlEdge && (
              <div className="d360-sm-sql-edge-meta">
                <code>
                  {activeSqlEdge.fromObject}.{activeSqlEdge.fromField} → {activeSqlEdge.toObject}.{activeSqlEdge.toField}
                </code>
                <span className="d360-badge d360-badge-muted">{activeSqlEdge.cardinalityLabel}</span>
              </div>
            )}
            <pre className="d360-sm-sql-code">{sqlJoinPreview}</pre>
            <div className="d360-sm-inspector-actions">
              <button
                type="button"
                className="d360-btn d360-btn-sm"
                onClick={() =>
                  onOpenSqlInWorkbench(
                    sqlJoinPreview,
                    activeSqlEdge
                      ? `${activeSqlEdge.fromObject}_join.sql`
                      : `${primaryObject?.name ?? 'schema'}.sql`
                  )
                }
              >
                Open in Query Studio
              </button>
              <button
                type="button"
                className="d360-btn d360-btn-sm"
                onClick={() => void triggerCopy('sql', sqlJoinPreview)}
              >
                {copiedKey === 'sql' ? 'Copied SQL' : 'Copy SQL'}
              </button>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}

function RelationSection({
  title,
  edges,
  direction,
  selectedEdgeId,
  onSelectEdge,
  onJumpToNode,
  onJoin
}: {
  title: string;
  edges: readonly SchemaMapEdgeModel[];
  direction: 'out' | 'in';
  selectedEdgeId: string | null;
  onSelectEdge: (edgeId: string) => void;
  onJumpToNode: (nodeId: string) => void;
  onJoin: (edge: SchemaMapEdgeModel) => void;
}) {
  if (edges.length === 0) return null;
  return (
    <div className="d360-sm-rel-group">
      <div className="d360-section-label">{title}</div>
      {edges.map((edge) => {
        const peer = direction === 'out' ? edge.toObject : edge.fromObject;
        const localField = direction === 'out' ? edge.fromField : edge.toField;
        const peerField = direction === 'out' ? edge.toField : edge.fromField;
        return (
          <div
            key={edge.id}
            className={`d360-sm-rel-card ${selectedEdgeId === edge.id ? 'selected' : ''}`}
            onClick={() => onSelectEdge(edge.id)}
          >
            <div className="d360-sm-rel-card-top">
              <button
                type="button"
                className="d360-sm-rel-peer"
                onClick={(e) => {
                  e.stopPropagation();
                  onJumpToNode(peer);
                }}
                title={`Focus ${peer}`}
              >
                {peer}
              </button>
              <span className="d360-badge d360-badge-muted">{edge.cardinalityLabel}</span>
            </div>
            <div className="d360-sm-rel-fields">
              <code>
                {localField} → {peerField}
              </code>
            </div>
            <div className="d360-sm-rel-foot">
              <span className="d360-sm-rel-source">
                {edge.inactive ? 'INACTIVE' : edge.source === 'inferred' ? 'Inferred' : 'Official'}
              </span>
              <button
                type="button"
                className="d360-btn d360-btn-sm"
                onClick={(e) => {
                  e.stopPropagation();
                  onJoin(edge);
                }}
              >
                Join
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
