import { useState } from 'react';
import type { DataGraphSummary } from '../../shared/types.ts';
import { SearchInput } from '../SearchInput.tsx';
import type {
  SchemaMapClusterId,
  SchemaMapFilters,
  SchemaMapModel,
  SchemaMapNodeModel
} from './schemaGraphModel.ts';

export interface SchemaMapTreeRailProps {
  model: SchemaMapModel;
  filters: SchemaMapFilters;
  graphs: readonly DataGraphSummary[];
  selectedNodeId: string | null;
  onFiltersChange: (patch: Partial<SchemaMapFilters>) => void;
  onSelectNode: (nodeId: string, options?: { center?: boolean }) => void;
  onCollapse: () => void;
}

const CLUSTER_DOT_CLASS: Record<SchemaMapClusterId, string> = {
  identity: 'd360-sm-dot-identity',
  profile: 'd360-sm-dot-profile',
  engagement: 'd360-sm-dot-engagement',
  related: 'd360-sm-dot-related',
  ci: 'd360-sm-dot-ci',
  custom: 'd360-sm-dot-custom',
  unconnected: 'd360-sm-dot-muted'
};

export function SchemaMapTreeRail({
  model,
  filters,
  graphs,
  selectedNodeId,
  onFiltersChange,
  onSelectNode,
  onCollapse
}: SchemaMapTreeRailProps) {
  return (
    <aside className="d360-sm-rail" aria-label="Schema Map Navigator">
      <div className="d360-sm-rail-head">
        <span className="d360-section-label">Schema Navigator</span>
        <button
          type="button"
          className="d360-btn d360-btn-sm"
          onClick={onCollapse}
          title="Collapse navigator rail"
          aria-label="Collapse navigator rail"
        >
          ◂
        </button>
      </div>

      <div className="d360-sm-rail-search">
        <SearchInput
          value={filters.search}
          onChange={(next) => onFiltersChange({ search: next })}
          placeholder="Search objects or fields…"
          ariaLabel="Search Schema Map objects or fields"
        />
      </div>

      <SchemaMapRailFilters
        filters={filters}
        isolatedCount={model.isolatedNodes.length}
        graphs={graphs}
        onFiltersChange={onFiltersChange}
      />

      <div className="d360-sm-tree-scroll">
        <SchemaMapClusterList
          model={model}
          selectedNodeId={selectedNodeId}
          onSelectNode={onSelectNode}
        />
        {filters.hideIsolated && model.isolatedNodes.length > 0 && (
          <SchemaMapUnconnectedTray
            isolatedNodes={model.isolatedNodes}
            selectedNodeId={selectedNodeId}
            onSelectNode={onSelectNode}
          />
        )}
      </div>
    </aside>
  );
}

function ObjectTypeFilterChips({
  filters,
  onFiltersChange
}: {
  filters: SchemaMapFilters;
  onFiltersChange: (patch: Partial<SchemaMapFilters>) => void;
}) {
  return (
    <div className="d360-sm-filter-row" role="group" aria-label="Object type filters">
      <button type="button" className={`d360-sm-chip ${filters.includeDmo ? 'active' : ''}`} aria-pressed={filters.includeDmo} onClick={() => onFiltersChange({ includeDmo: !filters.includeDmo })}>DMOs</button>
      <button type="button" className={`d360-sm-chip ${filters.includeCi ? 'active' : ''}`} aria-pressed={filters.includeCi} onClick={() => onFiltersChange({ includeCi: !filters.includeCi })}>CIs</button>
      <button type="button" className={`d360-sm-chip ${filters.includeUnmappedDmos ? 'active' : ''}`} aria-pressed={filters.includeUnmappedDmos} onClick={() => onFiltersChange({ includeUnmappedDmos: !filters.includeUnmappedDmos })} title="Include unmapped DMOs">Unmapped</button>
    </div>
  );
}

function RelationshipToggleChecks({
  filters,
  isolatedCount,
  onFiltersChange
}: {
  filters: SchemaMapFilters;
  isolatedCount: number;
  onFiltersChange: (patch: Partial<SchemaMapFilters>) => void;
}) {
  return (
    <div className="d360-sm-filter-toggles">
      <label className="d360-sm-check"><input type="checkbox" checked={filters.showInferredLinks} onChange={(e) => onFiltersChange({ showInferredLinks: e.target.checked })} /><span>Inferred UnifiedLink</span></label>
      <label className="d360-sm-check"><input type="checkbox" checked={filters.hideIsolated} onChange={(e) => onFiltersChange({ hideIsolated: e.target.checked })} /><span>Hide unconnected ({isolatedCount})</span></label>
      <label className="d360-sm-check"><input type="checkbox" checked={filters.showInactiveRelationships} onChange={(e) => onFiltersChange({ showInactiveRelationships: e.target.checked })} /><span>Inactive relations</span></label>
      <label className="d360-sm-check"><input type="checkbox" checked={filters.includeSystemObjects} onChange={(e) => onFiltersChange({ includeSystemObjects: e.target.checked })} /><span>System objects</span></label>
    </div>
  );
}

function DataGraphHighlightSelect({
  graphs,
  selectedApiName,
  onChange
}: {
  graphs: readonly DataGraphSummary[];
  selectedApiName: string | null;
  onChange: (apiName: string | null) => void;
}) {
  if (graphs.length === 0) return null;
  return (
    <div className="d360-sm-graph-overlay">
      <label htmlFor="d360-sm-dg-select" className="d360-sm-mini-label">Data Graph Highlight</label>
      <select id="d360-sm-dg-select" className="d360-input d360-sm-select" value={selectedApiName ?? ''} onChange={(e) => onChange(e.target.value || null)}>
        <option value="">None</option>
        {graphs.map((g) => (
          <option key={g.apiName} value={g.apiName}>{g.label} ({g.type === 'real-time' ? 'RT' : 'STD'})</option>
        ))}
      </select>
    </div>
  );
}

function SchemaMapRailFilters({
  filters,
  isolatedCount,
  graphs,
  onFiltersChange
}: {
  filters: SchemaMapFilters;
  isolatedCount: number;
  graphs: readonly DataGraphSummary[];
  onFiltersChange: (patch: Partial<SchemaMapFilters>) => void;
}) {
  return (
    <div className="d360-sm-rail-filters">
      <ObjectTypeFilterChips filters={filters} onFiltersChange={onFiltersChange} />
      <RelationshipToggleChecks filters={filters} isolatedCount={isolatedCount} onFiltersChange={onFiltersChange} />
      <DataGraphHighlightSelect graphs={graphs} selectedApiName={filters.dataGraphApiName ?? null} onChange={(dataGraphApiName) => onFiltersChange({ dataGraphApiName })} />
    </div>
  );
}

function SchemaMapClusterList({
  model,
  selectedNodeId,
  onSelectNode
}: {
  model: SchemaMapModel;
  selectedNodeId: string | null;
  onSelectNode: (nodeId: string, options?: { center?: boolean }) => void;
}) {
  const [collapsedClusters, setCollapsedClusters] = useState<Record<string, boolean>>({});
  const toggleCluster = (id: string) => {
    setCollapsedClusters((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  if (model.clusters.length === 0) {
    return <div className="d360-sm-tree-empty">No visible objects match the active filters.</div>;
  }

  return (
    <>
      {model.clusters.map((cluster) => {
        const isCollapsed = Boolean(collapsedClusters[cluster.id]);
        return (
          <div key={cluster.id} className="d360-sm-tree-group">
            <button
              type="button"
              className="d360-sm-tree-group-head"
              aria-expanded={!isCollapsed}
              onClick={() => toggleCluster(cluster.id)}
            >
              <span className={`d360-sm-dot ${CLUSTER_DOT_CLASS[cluster.id]}`} aria-hidden="true" />
              <span className="d360-sm-tree-group-title">{cluster.label}</span>
              <span className="d360-sm-tree-count">{cluster.nodeIds.length}</span>
            </button>
            {!isCollapsed && (
              <div className="d360-sm-tree-list">
                {cluster.nodeIds.map((nodeId) => {
                  const node = model.nodeById.get(nodeId);
                  if (!node) return null;
                  return (
                    <TreeNodeRow
                      key={nodeId}
                      node={node}
                      selected={selectedNodeId === nodeId}
                      onSelect={() => onSelectNode(nodeId, { center: true })}
                    />
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </>
  );
}

function SchemaMapUnconnectedTray({
  isolatedNodes,
  selectedNodeId,
  onSelectNode
}: {
  isolatedNodes: readonly SchemaMapNodeModel[];
  selectedNodeId: string | null;
  onSelectNode: (nodeId: string, options?: { center?: boolean }) => void;
}) {
  const [showUnconnectedTray, setShowUnconnectedTray] = useState(false);
  return (
    <div className="d360-sm-tree-group d360-sm-tray-group">
      <button
        type="button"
        className="d360-sm-tree-group-head"
        aria-expanded={showUnconnectedTray}
        onClick={() => setShowUnconnectedTray((prev) => !prev)}
      >
        <span className="d360-sm-dot d360-sm-dot-muted" aria-hidden="true" />
        <span className="d360-sm-tree-group-title">Unconnected Tray</span>
        <span className="d360-sm-tree-count">{isolatedNodes.length}</span>
      </button>
      {showUnconnectedTray && (
        <div className="d360-sm-tree-list">
          {isolatedNodes.map((node) => (
            <TreeNodeRow
              key={node.id}
              node={node}
              selected={selectedNodeId === node.id}
              onSelect={() => onSelectNode(node.id, { center: false })}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function TreeNodeRow({
  node,
  selected,
  onSelect
}: {
  node: SchemaMapNodeModel;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      className={`d360-sm-tree-item ${selected ? 'selected' : ''} ${node.isInDataGraph ? 'in-graph' : ''}`}
      onClick={onSelect}
      title={node.object.name}
    >
      <span className="d360-sm-tree-item-label">{node.object.displayName || node.object.name}</span>
      <span className="d360-sm-tree-item-meta">
        {node.degree > 0 ? `${node.degree} rel` : `${node.object.fields.length}f`}
      </span>
    </button>
  );
}
