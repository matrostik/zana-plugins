import {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent
} from 'react';
import { clampNumber } from '../ui-utils.ts';
import {
  snap4,
  type LayoutEdgeGeometry,
  type LayoutNodeBox,
  type SchemaMapLayoutResult
} from './elkLayout.ts';
import { SchemaMapMinimap, type SchemaMapViewport } from './SchemaMapMinimap.tsx';
import {
  CLUSTER_META,
  formatShortFieldName,
  type SchemaMapClusterId,
  type SchemaMapEdgeModel,
  type SchemaMapModel,
  type SchemaMapNodeModel,
  type SchemaMapResolvedLod
} from './schemaGraphModel.ts';

export const MIN_ZOOM = 0.25;
export const MAX_ZOOM = 2.2;

export interface SchemaMapCanvasProps {
  model: SchemaMapModel;
  layout: SchemaMapLayoutResult;
  viewport: SchemaMapViewport;
  resolvedLod: SchemaMapResolvedLod;
  selectedNodeId: string | null;
  selectedEdgeId: string | null;
  highlightedNodes: ReadonlySet<string> | null;
  highlightedEdges: ReadonlySet<string> | null;
  hiddenClusters: ReadonlySet<SchemaMapClusterId>;
  onToggleClusterVisibility: (clusterId: SchemaMapClusterId) => void;
  onViewportChange: (next: SchemaMapViewport | ((prev: SchemaMapViewport) => SchemaMapViewport)) => void;
  onContainerSizeChange: (size: { width: number; height: number }) => void;
  onSelectNode: (nodeId: string | null, options?: { openInspector?: boolean }) => void;
  onSelectEdge: (edgeId: string | null) => void;
  onDoubleClickNode: (nodeId: string) => void;
  onDragNodePosition: (nodeId: string, x: number, y: number, commit: boolean) => void;
  onFitView: () => void;
}

const CLUSTER_ACCENT_CLASS: Record<SchemaMapClusterId, string> = {
  identity: 'd360-sm-accent-identity',
  profile: 'd360-sm-accent-profile',
  engagement: 'd360-sm-accent-engagement',
  related: 'd360-sm-accent-related',
  ci: 'd360-sm-accent-ci',
  custom: 'd360-sm-accent-custom',
  unconnected: 'd360-sm-accent-muted'
};

const CLUSTER_DOT_CLASS: Record<SchemaMapClusterId, string> = {
  identity: 'd360-sm-dot-identity',
  profile: 'd360-sm-dot-profile',
  engagement: 'd360-sm-dot-engagement',
  related: 'd360-sm-dot-related',
  ci: 'd360-sm-dot-ci',
  custom: 'd360-sm-dot-custom',
  unconnected: 'd360-sm-dot-muted'
};

interface DragState {
  kind: 'pan' | 'node';
  pointerId: number;
  startClientX: number;
  startClientY: number;
  originX: number;
  originY: number;
  nodeId?: string;
  edgeId?: string;
  moved: boolean;
}

function normalizeWheelDeltaY(e: WheelEvent): number {
  const scale = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 100 : 1;
  return clampNumber(e.deltaY * scale, -120, 120);
}

export function SchemaMapCanvas(props: SchemaMapCanvasProps) {
  const {
    model,
    layout,
    viewport,
    resolvedLod,
    selectedNodeId,
    selectedEdgeId,
    highlightedNodes,
    highlightedEdges,
    hiddenClusters,
    onToggleClusterVisibility,
    onViewportChange,
    onContainerSizeChange,
    onSelectNode,
    onSelectEdge,
    onDoubleClickNode,
    onDragNodePosition,
    onFitView
  } = props;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const [containerSize, setContainerSize] = useState({ width: 960, height: 600 });
  const [hoveredEdgeId, setHoveredEdgeId] = useState<string | null>(null);
  const [minimapOpen, setMinimapOpen] = useState(false);
  const [panning, setPanning] = useState(false);
  const dragRef = useRef<DragState | null>(null);
  const suppressEdgeClickRef = useRef(false);
  const viewportRef = useRef(viewport);
  viewportRef.current = viewport;

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const measure = () => {
      const rect = el.getBoundingClientRect();
      const next = { width: Math.max(320, Math.round(rect.width)), height: Math.max(240, Math.round(rect.height)) };
      setContainerSize((prev) => (prev.width === next.width && prev.height === next.height ? prev : next));
      onContainerSizeChange(next);
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [onContainerSizeChange]);

  // Attach a non-passive wheel listener so preventDefault reliably blocks scroll chaining
  // and applies smooth, proportional, cursor-centered exponential zoom without jumping.
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const handleNativeWheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      const pointerX = e.clientX - rect.left;
      const pointerY = e.clientY - rect.top;
      const normalizedDelta = normalizeWheelDeltaY(e);
      if (normalizedDelta === 0) return;
      const factor = Math.exp(-normalizedDelta * 0.0022);
      onViewportChange((prev) => {
        const nextZoom = clampNumber(prev.zoom * factor, MIN_ZOOM, MAX_ZOOM);
        if (Math.abs(nextZoom - prev.zoom) < 0.0005) return prev;
        const ratio = nextZoom / prev.zoom;
        return {
          zoom: nextZoom,
          x: pointerX - (pointerX - prev.x) * ratio,
          y: pointerY - (pointerY - prev.y) * ratio
        };
      });
    };
    el.addEventListener('wheel', handleNativeWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleNativeWheel);
  }, [onViewportChange]);

  const handleBackgroundPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const target = e.target as Element | null;
    if (target?.closest('[data-sm-interactive="true"]')) return;
    const edgeId = target?.closest('[data-sm-edge-id]')?.getAttribute('data-sm-edge-id') ?? undefined;
    dragRef.current = {
      kind: 'pan',
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      originX: viewportRef.current.x,
      originY: viewportRef.current.y,
      edgeId,
      moved: false
    };
    if (!edgeId) {
      setPanning(true);
    }
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const handleStartNodeDrag = useCallback((nodeId: string, box: LayoutNodeBox, e: ReactPointerEvent) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    dragRef.current = {
      kind: 'node',
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      originX: box.x,
      originY: box.y,
      nodeId,
      moved: false
    };
    containerRef.current?.setPointerCapture?.(e.pointerId);
  }, []);

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    const dx = e.clientX - drag.startClientX;
    const dy = e.clientY - drag.startClientY;
    if (!drag.moved && Math.hypot(dx, dy) > 3) {
      drag.moved = true;
      if (drag.kind === 'pan') setPanning(true);
    }
    if (!drag.moved) return;

    if (drag.kind === 'pan') {
      onViewportChange((prev) => ({
        ...prev,
        x: Math.round(drag.originX + dx),
        y: Math.round(drag.originY + dy)
      }));
    } else if (drag.nodeId) {
      const z = viewportRef.current.zoom;
      onDragNodePosition(drag.nodeId, snap4(drag.originX + dx / z), snap4(drag.originY + dy / z), false);
    }
  };

  const handlePointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    dragRef.current = null;
    setPanning(false);
    e.currentTarget.releasePointerCapture?.(e.pointerId);

    if (drag.kind === 'pan') {
      if (drag.edgeId) {
        suppressEdgeClickRef.current = true;
        setTimeout(() => {
          suppressEdgeClickRef.current = false;
        }, 0);
      }
      if (!drag.moved) {
        if (drag.edgeId) {
          onSelectEdge(drag.edgeId);
        } else {
          onSelectNode(null);
          onSelectEdge(null);
        }
      }
    } else if (drag.kind === 'node' && drag.nodeId && drag.moved) {
      const z = viewportRef.current.zoom;
      const dx = e.clientX - drag.startClientX;
      const dy = e.clientY - drag.startClientY;
      onDragNodePosition(drag.nodeId, snap4(drag.originX + dx / z), snap4(drag.originY + dy / z), true);
    }
  };

  const handleEdgeClick = useCallback(
    (edgeId: string) => {
      if (suppressEdgeClickRef.current) return;
      onSelectEdge(edgeId);
    },
    [onSelectEdge]
  );

  const handleZoomStep = (delta: number) => {
    onViewportChange((prev) => {
      const nextZoom = clampNumber(Math.round((prev.zoom + delta) * 100) / 100, MIN_ZOOM, MAX_ZOOM);
      const cx = containerSize.width / 2;
      const cy = containerSize.height / 2;
      const ratio = nextZoom / prev.zoom;
      return {
        zoom: nextZoom,
        x: cx - (cx - prev.x) * ratio,
        y: cy - (cy - prev.y) * ratio
      };
    });
  };

  const handleMinimapJump = useCallback(
    (worldX: number, worldY: number) => {
      onViewportChange((prev) => ({
        ...prev,
        x: Math.round(containerSize.width / 2 - worldX * prev.zoom),
        y: Math.round(containerSize.height / 2 - worldY * prev.zoom)
      }));
    },
    [containerSize.height, containerSize.width, onViewportChange]
  );

  const edgeById = useMemo(() => new Map(model.edges.map((e) => [e.id, e])), [model.edges]);

  return (
    <div
      ref={containerRef}
      className={`d360-sm-canvas ${panning ? 'panning' : ''}`}
      data-testid="d360-sm-canvas"
      onPointerDown={handleBackgroundPointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
    >
      <div
        className="d360-sm-stage"
        style={{
          width: layout.bounds.width,
          height: layout.bounds.height,
          transform: `translate3d(${viewport.x}px, ${viewport.y}px, 0) scale(${viewport.zoom})`
        }}
      >
        <svg
          className="d360-sm-svg-layer"
          width={layout.bounds.width}
          height={layout.bounds.height}
          viewBox={`0 0 ${layout.bounds.width} ${layout.bounds.height}`}
        >
          <defs>
            <marker
              id="d360-sm-arrow"
              viewBox="0 0 10 10"
              refX="9"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 1 2 L 9 5 L 1 8 z" className="d360-sm-arrow-head" />
            </marker>
            <marker
              id="d360-sm-arrow-active"
              viewBox="0 0 10 10"
              refX="9"
              refY="5"
              markerWidth="6.5"
              markerHeight="6.5"
              orient="auto-start-reverse"
            >
              <path d="M 1 2 L 9 5 L 1 8 z" className="d360-sm-arrow-head active" />
            </marker>
            <marker
              id="d360-sm-arrow-inferred"
              viewBox="0 0 10 10"
              refX="9"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 1 2 L 9 5 L 1 8 z" className="d360-sm-arrow-head inferred" />
            </marker>
          </defs>
          <SchemaMapEdgeLayer
            geometries={layout.edges}
            edgeById={edgeById}
            selectedNodeId={selectedNodeId}
            selectedEdgeId={selectedEdgeId}
            hoveredEdgeId={hoveredEdgeId}
            highlightedEdges={highlightedEdges}
            onHoverEdge={setHoveredEdgeId}
            onSelectEdge={handleEdgeClick}
          />
        </svg>

        <div className="d360-sm-nodes-layer">
          {model.nodes.map((node) => {
            const box = layout.nodes.get(node.id);
            if (!box) return null;
            const dimmed = Boolean(highlightedNodes && !highlightedNodes.has(node.id));
            return (
              <SchemaMapNodeCard
                key={node.id}
                node={node}
                box={box}
                lod={resolvedLod}
                selected={selectedNodeId === node.id}
                dimmed={dimmed}
                onSelect={() => onSelectNode(node.id, { openInspector: true })}
                onDoubleClick={() => onDoubleClickNode(node.id)}
                onStartDrag={(e) => handleStartNodeDrag(node.id, box, e)}
              />
            );
          })}
        </div>
      </div>

      {/* Compact Bottom-Left Zoom & Minimap Pill */}
      <div className="d360-sm-dock" data-sm-interactive="true" role="toolbar" aria-label="Canvas controls">
        <button type="button" className="d360-sm-dock-btn" onClick={() => handleZoomStep(-0.15)} title="Zoom out">
          −
        </button>
        <span className="d360-sm-zoom-readout" title="Current zoom level">
          {Math.round(viewport.zoom * 100)}%
        </span>
        <button type="button" className="d360-sm-dock-btn" onClick={() => handleZoomStep(0.15)} title="Zoom in">
          +
        </button>
        <div className="d360-sm-dock-sep" aria-hidden="true" />
        <button type="button" className="d360-sm-dock-btn" onClick={onFitView} title="Fit diagram to viewport">
          Fit
        </button>
        <div className="d360-sm-dock-sep" aria-hidden="true" />
        <button
          type="button"
          className={`d360-sm-dock-btn ${minimapOpen ? 'active' : ''}`}
          aria-pressed={minimapOpen}
          onClick={() => setMinimapOpen((prev) => !prev)}
          title="Toggle minimap overview"
        >
          Map
        </button>
      </div>

      {/* Compact Bottom-Right Interactive Category Legend */}
      {model.availableClusterIds.length > 0 && (
        <div
          className="d360-sm-legend"
          data-sm-interactive="true"
          role="group"
          aria-label="Category legend filters"
        >
          {model.availableClusterIds.map((clusterId) => {
            const isHidden = hiddenClusters.has(clusterId);
            return (
              <button
                key={clusterId}
                type="button"
                className={`d360-sm-legend-item ${isHidden ? 'muted' : ''}`}
                aria-pressed={!isHidden}
                onClick={() => onToggleClusterVisibility(clusterId)}
                title={`${isHidden ? 'Show' : 'Hide'} ${CLUSTER_META[clusterId].label}`}
              >
                <span className={`d360-sm-dot ${CLUSTER_DOT_CLASS[clusterId]}`} aria-hidden="true" />
                <span>{CLUSTER_META[clusterId].shortLabel}</span>
              </button>
            );
          })}
        </div>
      )}

      {minimapOpen && (
        <div className="d360-sm-minimap-anchor" data-sm-interactive="true">
          <SchemaMapMinimap
            layout={layout}
            viewport={viewport}
            containerSize={containerSize}
            selectedNodeId={selectedNodeId}
            onJumpToPoint={handleMinimapJump}
          />
        </div>
      )}
    </div>
  );
}

const SchemaMapEdgeLayer = memo(function SchemaMapEdgeLayer({
  geometries,
  edgeById,
  selectedNodeId,
  selectedEdgeId,
  hoveredEdgeId,
  highlightedEdges,
  onHoverEdge,
  onSelectEdge
}: {
  geometries: readonly LayoutEdgeGeometry[];
  edgeById: ReadonlyMap<string, SchemaMapEdgeModel>;
  selectedNodeId: string | null;
  selectedEdgeId: string | null;
  hoveredEdgeId: string | null;
  highlightedEdges: ReadonlySet<string> | null;
  onHoverEdge: (edgeId: string | null) => void;
  onSelectEdge: (edgeId: string) => void;
}) {
  return (
    <g className="d360-sm-edges-layer">
      {geometries.map((geom) => {
        const edge = edgeById.get(geom.edgeId);
        if (!edge) return null;
        const isSelected = selectedEdgeId === edge.id;
        const isConnectedToSelected =
          Boolean(selectedNodeId) && (edge.fromObject === selectedNodeId || edge.toObject === selectedNodeId);
        const isHovered = hoveredEdgeId === edge.id;
        const isActive = isSelected || isHovered || isConnectedToSelected;
        const isDimmed = Boolean(highlightedEdges && !highlightedEdges.has(edge.id));
        const classes = [
          'd360-sm-edge',
          edge.source === 'inferred' ? 'inferred' : 'official',
          edge.inactive ? 'inactive' : '',
          edge.isInDataGraph ? 'in-graph' : '',
          isActive ? 'active' : '',
          isDimmed ? 'dimmed' : ''
        ]
          .filter(Boolean)
          .join(' ');

        const markerEnd = isActive
          ? 'url(#d360-sm-arrow-active)'
          : edge.source === 'inferred' || edge.isInDataGraph
            ? 'url(#d360-sm-arrow-inferred)'
            : 'url(#d360-sm-arrow)';

        const joinLabel = `${formatShortFieldName(edge.fromField)} → ${formatShortFieldName(edge.toField)}`;
        const pillWidth = Math.max(68, Math.min(220, joinLabel.length * 6.2 + 16));

        return (
          <g
            key={edge.id}
            className={classes}
            data-sm-edge-id={edge.id}
            onMouseEnter={() => onHoverEdge(edge.id)}
            onMouseLeave={() => onHoverEdge(null)}
            onClick={(e) => {
              e.stopPropagation();
              onSelectEdge(edge.id);
            }}
          >
            <title>
              {`${edge.fromObject}.${edge.fromField} → ${edge.toObject}.${edge.toField} (${edge.cardinalityLabel})`}
            </title>
            <path d={geom.pathD} className="d360-sm-edge-hit" />
            <path d={geom.pathD} className="d360-sm-edge-path" markerEnd={markerEnd} />
            {isActive && (
              <>
                <rect
                  x={geom.labelX - pillWidth / 2}
                  y={geom.labelY - 10}
                  width={pillWidth}
                  height="20"
                  rx="5"
                  className="d360-sm-edge-pill"
                />
                <text x={geom.labelX} y={geom.labelY + 3.5} textAnchor="middle" className="d360-sm-edge-label">
                  {joinLabel}
                </text>
              </>
            )}
          </g>
        );
      })}
    </g>
  );
});

const SchemaMapNodeCard = memo(function SchemaMapNodeCard({
  node,
  box,
  lod,
  selected,
  dimmed,
  onSelect,
  onDoubleClick,
  onStartDrag
}: {
  node: SchemaMapNodeModel;
  box: LayoutNodeBox;
  lod: SchemaMapResolvedLod;
  selected: boolean;
  dimmed: boolean;
  onSelect: () => void;
  onDoubleClick: () => void;
  onStartDrag: (e: ReactPointerEvent) => void;
}) {
  const isHub = node.degree >= 4;
  const classes = [
    'd360-sm-card',
    CLUSTER_ACCENT_CLASS[node.clusterId],
    isHub ? 'hub' : '',
    selected ? 'selected' : '',
    node.isInDataGraph ? 'in-graph' : '',
    node.matchesSearch ? 'search-hit' : '',
    dimmed ? 'dimmed' : ''
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <article
      className={classes}
      data-sm-interactive="true"
      data-testid={`d360-sm-node-${node.id}`}
      style={{
        left: box.x,
        top: box.y,
        width: box.width,
        minHeight: box.height
      }}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
      onDoubleClick={(e) => {
        e.stopPropagation();
        onDoubleClick();
      }}
    >
      <header
        className="d360-sm-card-head"
        onPointerDown={onStartDrag}
        title="Drag to reposition · Double-click to focus"
      >
        <div className="d360-sm-card-titles">
          <div className="d360-sm-card-label">{node.object.displayName || node.object.name}</div>
          <div className="d360-sm-card-api">{node.object.name}</div>
        </div>
        <span className={`d360-sm-kind-pill ${isHub ? 'hub' : ''}`} title={`${node.object.kind.toUpperCase()} · ${node.degree} relationships`}>
          {node.degree > 0 ? `${node.degree} rel` : node.object.kind.toUpperCase()}
        </span>
      </header>

      {lod === 'overview' ? (
        <div className="d360-sm-card-overview">
          <span>
            {node.pkCount} PK · {node.fkCount} FK
          </span>
          <span>{node.object.fields.length} fields</span>
        </div>
      ) : (
        <div className="d360-sm-card-rows">
          {node.visibleRows.map((row) => (
            <div key={row.field.name} className={`d360-sm-card-row ${row.matchesSearch ? 'hit' : ''}`}>
              <span className="d360-sm-row-keycol">
                {row.role === 'pk' && <span className="d360-sm-key-tag pk">PK</span>}
                {row.role === 'fk' && <span className="d360-sm-key-tag fk">FK</span>}
              </span>
              <span className="d360-sm-row-name" title={row.field.name}>
                {row.field.name}
              </span>
              {row.qualifierName && (
                <span className="d360-sm-key-tag kq" title={`Paired key qualifier: ${row.qualifierName}`}>
                  KQ
                </span>
              )}
              <span className="d360-sm-row-type">{row.field.type}</span>
            </div>
          ))}
          {node.hiddenRowCount > 0 && (
            <button
              type="button"
              className="d360-sm-card-more"
              onClick={(e) => {
                e.stopPropagation();
                onSelect();
              }}
            >
              + {node.hiddenRowCount} more fields
            </button>
          )}
        </div>
      )}
    </article>
  );
});
