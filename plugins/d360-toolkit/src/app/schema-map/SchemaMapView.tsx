import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  D360ObjectSummary,
  D360RelationshipInfo,
  DataGraphSummary,
  SchemaCatalog,
  SchemaMapLayoutState,
  SchemaMapNodePosition,
  SchemaMapSqlHandoffEdge,
  SchemaMapSyncSummary
} from '../../shared/types.ts';
import { SearchInput } from '../SearchInput.tsx';
import {
  applyManualOverridesToLayout,
  computeElkSchemaLayout,
  computeFallbackGridLayout,
  computeFitViewportForNodes,
  type SchemaMapLayoutResult
} from './elkLayout.ts';
import { buildEditorialHtml, buildEditorialSvg } from './exportEditorialDiagram.ts';
import { MAX_ZOOM, MIN_ZOOM, SchemaMapCanvas } from './SchemaMapCanvas.tsx';
import { SchemaMapInspector, type InspectorTab } from './SchemaMapInspector.tsx';
import type { SchemaMapViewport } from './SchemaMapMinimap.tsx';
import { SchemaMapTreeRail } from './SchemaMapTreeRail.tsx';
import {
  buildSchemaMapModel,
  computeFocusVisibility,
  type SchemaMapClusterId,
  type SchemaMapFilters,
  type SchemaMapFocusDepth,
  type SchemaMapResolvedLod
} from './schemaGraphModel.ts';
import {
  createDefaultSchemaMapSessionState,
  loadSchemaMapState,
  saveSchemaMapState,
  schemaMapStateKey,
  type SchemaMapSessionState
} from './schemaMapStateStore.ts';

export interface SchemaMapViewProps {
  projectId: string;
  orgKey: string | null;
  dataspace: string;
  dataspacePrefix?: string;
  resolvedThemeMode: 'light' | 'dark';
  catalog: SchemaCatalog | null;
  catalogLoading: boolean;
  graphs: readonly DataGraphSummary[];
  showUnmappedDmos: boolean;
  onToggleUnmappedDmos: (next: boolean) => void;
  showSystemObjects: boolean;
  onToggleSystemObjects: (next: boolean) => void;
  onRefreshCatalog: () => void;
  onMergeCatalogRelationships: (objectName: string, relationships: readonly D360RelationshipInfo[]) => void;
  onReplaceCatalogObjects: (objects: readonly D360ObjectSummary[]) => void;
  rpcCall: <T = unknown>(method: string, args?: Record<string, unknown>) => Promise<T>;
  onOpenSqlInWorkbench: (sql: string, title: string) => void;
  onOpenJoinBuilder: (baseObjectName: string, targetObjectName?: string, edge?: SchemaMapSqlHandoffEdge) => void;
  onOpenDataGraphs: (graphEntityName: string, objectName?: string) => void;
  onError: (msg: string | null) => void;
}

const CARD_DETAIL_OPTIONS: ReadonlyArray<{ value: SchemaMapResolvedLod; label: string; title: string }> = [
  { value: 'overview', label: 'Compact', title: 'Compact entity cards — fits the full schema comfortably' },
  { value: 'keys', label: 'Keys', title: 'Show primary and foreign key columns on cards' },
  { value: 'fields', label: 'Fields', title: 'Show up to 12 fields directly on cards' }
];

const DEFAULT_VIEWPORT: SchemaMapViewport = { x: 24, y: 24, zoom: 1 };

function downloadTextFile(filename: string, content: string, mime: string): void {
  if (typeof document === 'undefined' || typeof URL === 'undefined') return;
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function sanitizeFilenamePart(raw: string): string {
  return raw.replace(/[^A-Za-z0-9_-]+/g, '_').replace(/^_+|_+$/g, '') || 'dataspace';
}

function resolveInitialSession(
  scopeKey: string,
  showUnmappedDmos: boolean,
  showSystemObjects: boolean
): SchemaMapSessionState {
  const saved = loadSchemaMapState(scopeKey);
  if (!saved) {
    return createDefaultSchemaMapSessionState({
      includeUnmappedDmos: showUnmappedDmos,
      includeSystemObjects: showSystemObjects
    });
  }
  return {
    ...saved,
    filters: {
      ...saved.filters,
      includeUnmappedDmos: showUnmappedDmos,
      includeSystemObjects: showSystemObjects
    }
  };
}

export function SchemaMapView(props: SchemaMapViewProps) {
  const {
    projectId,
    orgKey,
    dataspace,
    dataspacePrefix,
    resolvedThemeMode,
    catalog,
    catalogLoading,
    graphs,
    showUnmappedDmos,
    onToggleUnmappedDmos,
    showSystemObjects,
    onToggleSystemObjects,
    onRefreshCatalog,
    onMergeCatalogRelationships,
    onReplaceCatalogObjects,
    rpcCall,
    onOpenSqlInWorkbench,
    onOpenJoinBuilder,
    onOpenDataGraphs,
    onError
  } = props;

  const scopeKey = schemaMapStateKey(projectId, orgKey, dataspace);
  const initialSessionRef = useRef<SchemaMapSessionState | null>(null);
  if (initialSessionRef.current === null) {
    initialSessionRef.current = resolveInitialSession(scopeKey, showUnmappedDmos, showSystemObjects);
  }
  const initial = initialSessionRef.current;

  // Canvas-first: Navigator and Inspector open as floating overlays without shifting the map.
  const [railOpen, setRailOpen] = useState(initial.railOpen);
  const [inspectorOpen, setInspectorOpen] = useState(initial.inspectorOpen);
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>(initial.inspectorTab);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [filters, setFilters] = useState<SchemaMapFilters>(initial.filters);
  // Explicit card detail level (never changes automatically during wheel zoom -> zero scroll jumping).
  const [cardDetail, setCardDetail] = useState<SchemaMapResolvedLod>(initial.cardDetail);
  const [focusDepth, setFocusDepth] = useState<SchemaMapFocusDepth>(initial.focusDepth);
  const [viewport, setViewport] = useState<SchemaMapViewport>(initial.viewport ?? DEFAULT_VIEWPORT);
  const [containerSize, setContainerSize] = useState({ width: 960, height: 600 });
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(initial.selectedNodeId);
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(initial.selectedEdgeId);
  const [manualPositions, setManualPositions] = useState<Record<string, SchemaMapNodePosition>>({});
  const [extraRelationships, setExtraRelationships] = useState<D360RelationshipInfo[]>(initial.extraRelationships);
  const [hydratingObject, setHydratingObject] = useState<string | null>(null);
  const [syncingAll, setSyncingAll] = useState(false);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);

  const hydratedKeysRef = useRef<Set<string>>(new Set());
  const ownerScopeKeyRef = useRef(scopeKey);
  const prevScopeKeyRef = useRef(scopeKey);
  const savedViewportSignatureRef = useRef<string | null>(initial.viewportStructureSignature);
  const savedLayoutSignatureRef = useRef<string | null>(initial.lastLayoutSignature);
  const manualPositionsRef = useRef(manualPositions);
  manualPositionsRef.current = manualPositions;
  const containerSizeRef = useRef(containerSize);
  containerSizeRef.current = containerSize;
  const moreMenuRef = useRef<HTMLDivElement | null>(null);

  // Close overflow menu on outside click or Escape key.
  useEffect(() => {
    if (!moreMenuOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (moreMenuRef.current && !moreMenuRef.current.contains(e.target as Node)) {
        setMoreMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMoreMenuOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [moreMenuOpen]);

  // Keep shared unmapped/system flags synchronized with parent D360ProjectTab state.
  useEffect(() => {
    setFilters((prev) =>
      prev.includeUnmappedDmos === showUnmappedDmos && prev.includeSystemObjects === showSystemObjects
        ? prev
        : { ...prev, includeUnmappedDmos: showUnmappedDmos, includeSystemObjects: showSystemObjects }
    );
  }, [showUnmappedDmos, showSystemObjects]);

  const handleFiltersChange = useCallback(
    (patch: Partial<SchemaMapFilters>) => {
      if (patch.includeUnmappedDmos !== undefined && patch.includeUnmappedDmos !== showUnmappedDmos) {
        onToggleUnmappedDmos(patch.includeUnmappedDmos);
      }
      if (patch.includeSystemObjects !== undefined && patch.includeSystemObjects !== showSystemObjects) {
        onToggleSystemObjects(patch.includeSystemObjects);
      }
      setFilters((prev) => ({ ...prev, ...patch }));
    },
    [onToggleSystemObjects, onToggleUnmappedDmos, showSystemObjects, showUnmappedDmos]
  );

  const hiddenClusterSet = useMemo(
    () => new Set<SchemaMapClusterId>(filters.hiddenClusters ?? []),
    [filters.hiddenClusters]
  );

  const handleToggleClusterVisibility = useCallback((clusterId: SchemaMapClusterId) => {
    setFilters((prev) => {
      const next = new Set(prev.hiddenClusters ?? []);
      if (next.has(clusterId)) next.delete(clusterId);
      else next.add(clusterId);
      return { ...prev, hiddenClusters: Array.from(next) };
    });
  }, []);

  const model = useMemo(
    () =>
      buildSchemaMapModel({
        catalog,
        extraRelationships,
        graphs,
        filters,
        lod: cardDetail,
        dataspacePrefix
      }),
    [catalog, extraRelationships, graphs, filters, cardDetail, dataspacePrefix]
  );

  const structureSignature = useMemo(
    () =>
      `${scopeKey}|${cardDetail}|${model.nodes.map((n) => `${n.id}:${n.visibleRows.length}:${n.hiddenRowCount}`).join(',')}|${model.edges.map((e) => e.id).join(',')}`,
    [scopeKey, cardDetail, model.nodes, model.edges]
  );

  const [baseLayout, setBaseLayout] = useState<SchemaMapLayoutResult>(() =>
    initial.lastLayout && initial.lastLayoutSignature === structureSignature
      ? initial.lastLayout
      : computeFallbackGridLayout(model, cardDetail, manualPositionsRef.current)
  );
  const layoutSeqRef = useRef(0);
  const hasElkLayoutRef = useRef(Boolean(initial.lastLayout && initial.lastLayoutSignature === structureSignature));

  const latestSessionRef = useRef<SchemaMapSessionState>(initial);
  latestSessionRef.current = {
    railOpen,
    inspectorOpen,
    inspectorTab,
    filters,
    cardDetail,
    focusDepth,
    viewport,
    viewportStructureSignature: savedViewportSignatureRef.current,
    lastLayout: hasElkLayoutRef.current ? baseLayout : null,
    lastLayoutSignature: savedLayoutSignatureRef.current,
    selectedNodeId,
    selectedEdgeId,
    extraRelationships
  };

  // Switch restored UI state only when (project, org, dataspace) changes while mounted.
  useEffect(() => {
    if (prevScopeKeyRef.current === scopeKey) return;
    saveSchemaMapState(ownerScopeKeyRef.current, latestSessionRef.current);
    prevScopeKeyRef.current = scopeKey;
    ownerScopeKeyRef.current = scopeKey;
    const restored = resolveInitialSession(scopeKey, showUnmappedDmos, showSystemObjects);
    savedViewportSignatureRef.current = restored.viewportStructureSignature;
    savedLayoutSignatureRef.current = restored.lastLayoutSignature;
    hasElkLayoutRef.current = Boolean(restored.lastLayout);
    setRailOpen(restored.railOpen);
    setInspectorOpen(restored.inspectorOpen);
    setInspectorTab(restored.inspectorTab);
    setFilters(restored.filters);
    setCardDetail(restored.cardDetail);
    setFocusDepth(restored.focusDepth);
    setViewport(restored.viewport ?? DEFAULT_VIEWPORT);
    setSelectedNodeId(restored.selectedNodeId);
    setSelectedEdgeId(restored.selectedEdgeId);
    setExtraRelationships(restored.extraRelationships);
    setSyncNotice(null);
    hydratedKeysRef.current.clear();
  }, [scopeKey, showSystemObjects, showUnmappedDmos]);

  // Persist current Schema Map UI state whenever it changes and on unmount.
  useEffect(() => {
    saveSchemaMapState(ownerScopeKeyRef.current, latestSessionRef.current);
  }, [
    railOpen,
    inspectorOpen,
    inspectorTab,
    filters,
    cardDetail,
    focusDepth,
    viewport,
    baseLayout,
    selectedNodeId,
    selectedEdgeId,
    extraRelationships
  ]);

  useEffect(() => {
    return () => {
      saveSchemaMapState(ownerScopeKeyRef.current, latestSessionRef.current);
    };
  }, []);

  // Load persisted manual layout positions whenever (project, org, dataspace) changes.
  useEffect(() => {
    let cancelled = false;
    if (!projectId || !orgKey) {
      setManualPositions({});
      return;
    }
    void rpcCall<SchemaMapLayoutState | null>('schemaMap.getLayout', {
      projectId,
      orgKey,
      dataspace
    })
      .then((saved) => {
        if (!cancelled) setManualPositions(saved?.positions ?? {});
      })
      .catch(() => {
        if (!cancelled) setManualPositions({});
      });
    return () => {
      cancelled = true;
    };
  }, [projectId, orgKey, dataspace, rpcCall]);

  useEffect(() => {
    const seq = ++layoutSeqRef.current;
    if (model.nodes.length === 0) {
      hasElkLayoutRef.current = false;
      savedLayoutSignatureRef.current = null;
      setBaseLayout(computeFallbackGridLayout(model, cardDetail, manualPositionsRef.current));
      return;
    }
    if (hasElkLayoutRef.current && savedLayoutSignatureRef.current === structureSignature) {
      return;
    }
    // Only seed with synchronous fallback grid before the first ELK layout resolves,
    // avoiding jarring double-jumps on subsequent updates.
    if (!hasElkLayoutRef.current) {
      const instant = computeFallbackGridLayout(model, cardDetail, manualPositionsRef.current);
      setBaseLayout(instant);
    }

    let cancelled = false;
    const size = containerSizeRef.current;
    const aspectRatio = size.width / Math.max(1, size.height);
    void computeElkSchemaLayout(model, cardDetail, manualPositionsRef.current, { aspectRatio }).then((elkResult) => {
      if (!cancelled && seq === layoutSeqRef.current) {
        hasElkLayoutRef.current = true;
        savedLayoutSignatureRef.current = structureSignature;
        setBaseLayout(elkResult);
        if (savedViewportSignatureRef.current !== structureSignature) {
          savedViewportSignatureRef.current = structureSignature;
          const fitted = computeFitViewportForNodes(elkResult.nodes, containerSizeRef.current, {
            minZoom: MIN_ZOOM,
            maxZoom: 1.12
          });
          setViewport(fitted);
        }
      }
    });
    return () => {
      cancelled = true;
    };
  }, [structureSignature, model, cardDetail]);

  const layout = useMemo(
    () => applyManualOverridesToLayout(baseLayout, model, cardDetail, manualPositions),
    [baseLayout, model, cardDetail, manualPositions]
  );

  const fitView = useCallback(() => {
    savedViewportSignatureRef.current = structureSignature;
    setViewport(
      computeFitViewportForNodes(layout.nodes, containerSizeRef.current, {
        minZoom: MIN_ZOOM,
        maxZoom: 1.15
      })
    );
  }, [layout.nodes, structureSignature]);

  const centerOnNode = useCallback(
    (nodeId: string, zoomOverride?: number) => {
      const box = layout.nodes.get(nodeId);
      if (!box) return;
      savedViewportSignatureRef.current = structureSignature;
      setViewport((prev) => {
        const nextZoom = zoomOverride ? Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoomOverride)) : prev.zoom;
        return {
          zoom: nextZoom,
          x: Math.round(containerSizeRef.current.width / 2 - (box.x + box.width / 2) * nextZoom),
          y: Math.round(containerSizeRef.current.height / 2 - (box.y + box.height / 2) * nextZoom)
        };
      });
    },
    [layout.nodes, structureSignature]
  );

  const handleViewportChange = useCallback(
    (next: SchemaMapViewport | ((prev: SchemaMapViewport) => SchemaMapViewport)) => {
      savedViewportSignatureRef.current = structureSignature;
      setViewport(next);
    },
    [structureSignature]
  );

  const hydrateObjectRelationships = useCallback(
    async (objectName: string, options: { force?: boolean } = {}) => {
      if (!orgKey) return;
      const obj = model.nodeById.get(objectName)?.object;
      if (!obj || obj.kind !== 'dmo') return;
      const key = `${scopeKey}::${objectName.toLowerCase()}`;
      if (!options.force && hydratedKeysRef.current.has(key)) return;
      hydratedKeysRef.current.add(key);
      setHydratingObject(objectName);
      try {
        const rels = await rpcCall<D360RelationshipInfo[]>('catalog.relationships', {
          orgKey,
          dataspace,
          objectName,
          includeInactive: true,
          persistToCache: true
        });
        if (Array.isArray(rels) && rels.length > 0) {
          setExtraRelationships((prev) => [...prev, ...rels]);
          onMergeCatalogRelationships(objectName, rels);
        }
      } catch (err) {
        onError(err instanceof Error ? err.message : String(err));
      } finally {
        setHydratingObject((prev) => (prev === objectName ? null : prev));
      }
    },
    [dataspace, model.nodeById, onError, onMergeCatalogRelationships, orgKey, rpcCall, scopeKey]
  );

  const handleSelectNode = useCallback(
    (nodeId: string | null, options: { center?: boolean; openInspector?: boolean } = {}) => {
      setSelectedNodeId(nodeId);
      setSelectedEdgeId(null);
      if (nodeId) {
        if (options.openInspector !== false) setInspectorOpen(true);
        if (options.center) centerOnNode(nodeId);
        void hydrateObjectRelationships(nodeId);
      } else {
        setInspectorOpen(false);
      }
    },
    [centerOnNode, hydrateObjectRelationships]
  );

  const handleDoubleClickNode = useCallback(
    (nodeId: string) => {
      setSelectedNodeId(nodeId);
      setSelectedEdgeId(null);
      setInspectorOpen(true);
      centerOnNode(nodeId, Math.max(viewport.zoom, 1.15));
      void hydrateObjectRelationships(nodeId, { force: true });
    },
    [centerOnNode, hydrateObjectRelationships, viewport.zoom]
  );

  const handleSelectEdge = useCallback((edgeId: string | null) => {
    setSelectedEdgeId(edgeId);
    if (edgeId) setInspectorOpen(true);
  }, []);

  const handleDragNodePosition = useCallback(
    (nodeId: string, x: number, y: number, commit: boolean) => {
      const nextPositions: Record<string, SchemaMapNodePosition> = {
        ...manualPositionsRef.current,
        [nodeId]: { x, y, pinned: true }
      };
      setManualPositions(nextPositions);
      if (commit && projectId && orgKey) {
        void rpcCall('schemaMap.saveLayout', {
          projectId,
          orgKey,
          dataspace,
          positions: nextPositions
        }).catch((err) => onError(err instanceof Error ? err.message : String(err)));
      }
    },
    [dataspace, onError, orgKey, projectId, rpcCall]
  );

  const handleResetLayout = useCallback(async () => {
    setMoreMenuOpen(false);
    setManualPositions({});
    if (projectId && orgKey) {
      try {
        await rpcCall('schemaMap.resetLayout', { projectId, orgKey, dataspace });
      } catch (err) {
        onError(err instanceof Error ? err.message : String(err));
      }
    }
    const size = containerSizeRef.current;
    const fresh = await computeElkSchemaLayout(model, cardDetail, {}, {
      aspectRatio: size.width / Math.max(1, size.height)
    });
    hasElkLayoutRef.current = true;
    savedLayoutSignatureRef.current = structureSignature;
    savedViewportSignatureRef.current = structureSignature;
    setBaseLayout(fresh);
    setViewport(
      computeFitViewportForNodes(fresh.nodes, containerSizeRef.current, {
        minZoom: MIN_ZOOM,
        maxZoom: 1.12
      })
    );
  }, [cardDetail, dataspace, model, onError, orgKey, projectId, rpcCall, structureSignature]);

  const handleSyncAllRelationships = useCallback(async () => {
    if (!orgKey || syncingAll) return;
    setSyncingAll(true);
    setSyncNotice(null);
    onError(null);
    try {
      const summary = await rpcCall<SchemaMapSyncSummary>('catalog.syncAllRelationships', {
        orgKey,
        dataspace
      });
      if (Array.isArray(summary.objects) && summary.objects.length > 0) {
        onReplaceCatalogObjects(summary.objects);
      }
      setSyncNotice(
        `Synced ${summary.syncedDmos}/${summary.totalDmos} DMOs · ${summary.totalRelationships} relations`
      );
    } catch (err) {
      onError(err instanceof Error ? err.message : String(err));
    } finally {
      setSyncingAll(false);
    }
  }, [dataspace, onError, onReplaceCatalogObjects, orgKey, rpcCall, syncingAll]);

  const handleExport = useCallback(
    (format: 'html' | 'svg') => {
      setMoreMenuOpen(false);
      const safeDs = sanitizeFilenamePart(dataspace);
      const exportInput = {
        orgKey: orgKey ?? 'org',
        dataspace,
        dataspacePrefix,
        model,
        layout,
        lod: cardDetail,
        mode: resolvedThemeMode
      };
      if (format === 'svg') {
        downloadTextFile(`d360-schema-map-${safeDs}.svg`, buildEditorialSvg(exportInput), 'image/svg+xml;charset=utf-8');
      } else {
        downloadTextFile(`d360-schema-map-${safeDs}.html`, buildEditorialHtml(exportInput), 'text/html;charset=utf-8');
      }
    },
    [cardDetail, dataspace, dataspacePrefix, layout, model, orgKey, resolvedThemeMode]
  );

  // Automatic click-to-spotlight: selecting an object highlights its neighborhood (1-hop or 2-hop)
  // unless the user explicitly chooses "All" while selected.
  const focusSets = useMemo(
    () => computeFocusVisibility(model, selectedNodeId, focusDepth),
    [model, selectedNodeId, focusDepth]
  );
  const selectedNode = selectedNodeId ? (model.nodeById.get(selectedNodeId) ?? null) : null;
  const selectedEdge = selectedEdgeId ? (model.edges.find((e) => e.id === selectedEdgeId) ?? null) : null;
  const hasManualPins = Object.keys(manualPositions).length > 0;

  if (!orgKey) {
    return (
      <div className="d360-empty" data-testid="d360-sm-empty-org">
        Select a Salesforce org and Data Space to explore the Schema Map.
      </div>
    );
  }

  return (
    <div className="d360-sm-root" data-testid="d360-schema-map-view">
      <div className="d360-sm-toolbar">
        <div className="d360-sm-toolbar-left">
          <button
            type="button"
            className={`d360-btn d360-btn-sm ${railOpen ? 'd360-btn-primary' : ''}`}
            onClick={() => setRailOpen((prev) => !prev)}
            aria-label={railOpen ? 'Collapse navigator rail' : 'Open navigator rail'}
            aria-expanded={railOpen}
            title="Toggle object navigator & filters"
          >
            ☰ Objects ({model.nodes.length})
          </button>

          <div className="d360-sm-quick-search">
            <SearchInput
              value={filters.search}
              onChange={(next) => handleFiltersChange({ search: next })}
              placeholder="Jump to object or field…"
              ariaLabel="Quick search Schema Map"
            />
          </div>

          <div className="d360-sm-seg-group" role="group" aria-label="Card detail level">
            {CARD_DETAIL_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                className={`d360-sm-seg-btn ${cardDetail === opt.value ? 'active' : ''}`}
                aria-pressed={cardDetail === opt.value}
                title={opt.title}
                onClick={() => setCardDetail(opt.value)}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {selectedNode && (
            <div className="d360-sm-focus-pill" role="group" aria-label="Neighborhood focus">
              <button
                type="button"
                className="d360-sm-focus-clear"
                onClick={() => handleSelectNode(null)}
                title="Clear selection and show full map"
              >
                ✕ {selectedNode.object.displayName || selectedNode.object.name}
              </button>
              {(['1-hop', '2-hop', 'all'] as const).map((depth) => (
                <button
                  key={depth}
                  type="button"
                  className={`d360-sm-seg-btn ${focusDepth === depth ? 'active' : ''}`}
                  aria-pressed={focusDepth === depth}
                  onClick={() => setFocusDepth(depth)}
                >
                  {depth === 'all' ? 'All' : depth === '1-hop' ? '1-Hop' : '2-Hop'}
                </button>
              ))}
            </div>
          )}

          {catalogLoading && <span className="d360-badge d360-badge-muted">Loading…</span>}
          {syncNotice && <span className="d360-badge d360-badge-rt">{syncNotice}</span>}
        </div>

        <div className="d360-sm-toolbar-right">
          <span className="d360-sm-stat" title="Visible objects and relationships">
            <strong>{model.edges.length}</strong> rels
            {model.isolatedNodes.length > 0 && filters.hideIsolated
              ? ` · ${model.isolatedNodes.length} unlinked`
              : ''}
          </span>
          <button
            type="button"
            className="d360-btn d360-btn-sm"
            onClick={() => void handleSyncAllRelationships()}
            disabled={syncingAll || catalogLoading}
            title="Fetch full relationship metadata for all mapped DMOs in this Data Space"
          >
            {syncingAll ? 'Syncing…' : '↻ Sync All Relations'}
          </button>
          <button
            type="button"
            className={`d360-btn d360-btn-sm ${inspectorOpen ? 'd360-btn-primary' : ''}`}
            onClick={() => setInspectorOpen((prev) => !prev)}
          >
            Inspector
          </button>

          <div className="d360-sm-more-wrap" ref={moreMenuRef}>
            <button
              type="button"
              className={`d360-btn d360-btn-sm ${moreMenuOpen ? 'd360-btn-primary' : ''}`}
              onClick={() => setMoreMenuOpen((prev) => !prev)}
              aria-label="More Schema Map actions"
              aria-expanded={moreMenuOpen}
              aria-haspopup="menu"
              title="Layout, catalog & export options"
            >
              ⋯
            </button>
            {moreMenuOpen && (
              <div className="d360-sm-more-menu" role="menu">
                <button
                  type="button"
                  role="menuitem"
                  className="d360-sm-more-item"
                  onClick={() => void handleResetLayout()}
                  disabled={!hasManualPins}
                >
                  Reset Auto-Layout
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className="d360-sm-more-item"
                  onClick={() => {
                    setMoreMenuOpen(false);
                    onRefreshCatalog();
                  }}
                  disabled={catalogLoading}
                >
                  ↻ Refresh Catalog
                </button>
                <div className="d360-sm-more-sep" />
                <button
                  type="button"
                  role="menuitem"
                  className="d360-sm-more-item"
                  onClick={() => handleExport('svg')}
                  disabled={model.nodes.length === 0}
                >
                  Export SVG
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className="d360-sm-more-item"
                  onClick={() => handleExport('html')}
                  disabled={model.nodes.length === 0}
                >
                  Export HTML
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="d360-sm-body">
        <div className="d360-sm-canvas-wrap">
          {model.nodes.length === 0 && !catalogLoading ? (
            <div className="d360-sm-empty-canvas">
              <div className="d360-section-label">Schema Map</div>
              <strong>No connected objects to display</strong>
              <p className="d360-meta-muted">
                {hiddenClusterSet.size > 0
                  ? 'All categories are currently hidden by the legend filter. Reset category filters to view objects.'
                  : model.isolatedNodes.length > 0
                    ? `${model.isolatedNodes.length} objects currently have no loaded relationships. Click "Sync All Relations" to hydrate DMO links, or show unconnected objects.`
                    : 'Refresh the catalog or broaden the object filters in the Navigator.'}
              </p>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
                {hiddenClusterSet.size > 0 && (
                  <button
                    type="button"
                    className="d360-btn d360-btn-primary"
                    onClick={() => handleFiltersChange({ hiddenClusters: [] })}
                  >
                    Show All Categories
                  </button>
                )}
                <button
                  type="button"
                  className="d360-btn d360-btn-primary"
                  onClick={() => void handleSyncAllRelationships()}
                  disabled={syncingAll}
                >
                  {syncingAll ? 'Syncing Relations…' : '↻ Sync All Relations'}
                </button>
                {model.isolatedNodes.length > 0 && filters.hideIsolated && (
                  <button
                    type="button"
                    className="d360-btn"
                    onClick={() => handleFiltersChange({ hideIsolated: false })}
                  >
                    Show Unconnected ({model.isolatedNodes.length})
                  </button>
                )}
              </div>
            </div>
          ) : (
            <SchemaMapCanvas
              model={model}
              layout={layout}
              viewport={viewport}
              resolvedLod={cardDetail}
              selectedNodeId={selectedNodeId}
              selectedEdgeId={selectedEdgeId}
              highlightedNodes={focusSets?.highlightedNodes ?? null}
              highlightedEdges={focusSets?.highlightedEdges ?? null}
              hiddenClusters={hiddenClusterSet}
              onToggleClusterVisibility={handleToggleClusterVisibility}
              onViewportChange={handleViewportChange}
              onContainerSizeChange={setContainerSize}
              onSelectNode={handleSelectNode}
              onSelectEdge={handleSelectEdge}
              onDoubleClickNode={handleDoubleClickNode}
              onDragNodePosition={handleDragNodePosition}
              onFitView={fitView}
            />
          )}
        </div>

        {/* Floating Overlay Navigator Drawer — never shifts or shrinks the canvas */}
        {railOpen && (
          <SchemaMapTreeRail
            model={model}
            filters={filters}
            graphs={graphs}
            selectedNodeId={selectedNodeId}
            onFiltersChange={handleFiltersChange}
            onSelectNode={(id, opts) => handleSelectNode(id, opts)}
            onCollapse={() => setRailOpen(false)}
          />
        )}

        {/* Floating Overlay Inspector Drawer — never shifts or shrinks the canvas */}
        {inspectorOpen && (
          <SchemaMapInspector
            model={model}
            graphs={graphs}
            selectedNode={selectedNode}
            selectedEdge={selectedEdge}
            hydratingObject={hydratingObject}
            activeTab={inspectorTab}
            onActiveTabChange={setInspectorTab}
            onSelectNode={(id, opts) => handleSelectNode(id, opts)}
            onSelectEdge={handleSelectEdge}
            onHydrateObject={(name) => void hydrateObjectRelationships(name, { force: true })}
            onOpenSqlInWorkbench={onOpenSqlInWorkbench}
            onOpenJoinBuilder={onOpenJoinBuilder}
            onOpenDataGraphs={onOpenDataGraphs}
            onClose={() => setInspectorOpen(false)}
          />
        )}
      </div>
    </div>
  );
}
