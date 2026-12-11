import ELK, { type ElkExtendedEdge, type ElkNode } from 'elkjs/lib/elk.bundled.js';
import type { SchemaMapNodePosition } from '../../shared/types.ts';
import { clampNumber } from '../ui-utils.ts';
import type {
  SchemaMapClusterId,
  SchemaMapEdgeModel,
  SchemaMapModel,
  SchemaMapNodeModel,
  SchemaMapResolvedLod
} from './schemaGraphModel.ts';

export const CARD_WIDTH = 212;
export const CARD_HEADER_HEIGHT = 44;
export const CARD_ROW_HEIGHT = 22;
export const CARD_FOOTER_HEIGHT = 24;
export const CARD_OVERVIEW_HEIGHT = 68;
export const CLUSTER_PAD_X = 20;
export const CLUSTER_PAD_TOP = 32;
export const CLUSTER_PAD_BOTTOM = 16;
export const EDGE_CORNER_RADIUS = 8;
export const EDGE_STUB_LENGTH = 20;
export const PORT_FAN_SPACING = 12;

const HUB_BALANCE_MIN_INDEGREE = 4;
const RIGHT_WING_CLUSTERS = new Set<SchemaMapClusterId>(['engagement', 'related', 'ci', 'custom']);

export interface LayoutNodeBox {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  clusterId: SchemaMapClusterId;
}

export interface LayoutClusterBox {
  id: SchemaMapClusterId;
  label: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Point2D {
  x: number;
  y: number;
}

export type EdgeAttachSide = 'left' | 'right' | 'top' | 'bottom';

export interface LayoutEdgeGeometry {
  edgeId: string;
  pathD: string;
  points: Point2D[];
  labelX: number;
  labelY: number;
  fromSide: EdgeAttachSide;
  toSide: EdgeAttachSide;
}

export interface SchemaMapLayoutResult {
  nodes: Map<string, LayoutNodeBox>;
  clusters: LayoutClusterBox[];
  edges: LayoutEdgeGeometry[];
  bounds: { width: number; height: number };
}

export interface ElkSchemaLayoutOptions {
  aspectRatio?: number;
}

type ElkCtor = new () => { layout(graph: ElkNode): Promise<ElkNode> };

function createElkInstance(): { layout(graph: ElkNode): Promise<ElkNode> } {
  const mod = ELK as unknown as ElkCtor | { default: ElkCtor };
  const Ctor = typeof mod === 'function' ? mod : mod.default;
  return new Ctor();
}

const elkInstance = createElkInstance();

export function snap4(value: number): number {
  return Math.round(value / 4) * 4;
}

/**
 * Compute deterministic 4px-snapped card dimensions for a Schema Map node at the current detail level.
 */
export function estimateCardSize(
  node: Pick<SchemaMapNodeModel, 'visibleRows' | 'hiddenRowCount'>,
  lod: SchemaMapResolvedLod
): { width: number; height: number } {
  if (lod === 'overview') {
    return { width: CARD_WIDTH, height: CARD_OVERVIEW_HEIGHT };
  }
  const rowsHeight = node.visibleRows.length * CARD_ROW_HEIGHT;
  const footerHeight = node.hiddenRowCount > 0 ? CARD_FOOTER_HEIGHT : 8;
  return {
    width: CARD_WIDTH,
    height: snap4(CARD_HEADER_HEIGHT + rowsHeight + footerHeight)
  };
}

/**
 * Compute the vertical Y coordinate on a node box for a specific field name,
 * falling back to card center when in overview/compact mode or when the field is folded.
 */
export function computeFieldAnchorY(
  box: LayoutNodeBox,
  node: SchemaMapNodeModel | undefined,
  fieldName: string,
  lod: SchemaMapResolvedLod
): number {
  if (!node || lod === 'overview' || node.visibleRows.length === 0) {
    return snap4(box.y + box.height / 2);
  }
  const lower = fieldName.toLowerCase();
  const idx = node.visibleRows.findIndex(
    (r) => r.field.name.toLowerCase() === lower || r.qualifierName?.toLowerCase() === lower
  );
  if (idx === -1) {
    return snap4(box.y + CARD_HEADER_HEIGHT / 2);
  }
  return snap4(box.y + CARD_HEADER_HEIGHT + idx * CARD_ROW_HEIGHT + CARD_ROW_HEIGHT / 2);
}

/**
 * Compute a centered fit-to-viewport transform for a set of laid-out node boxes.
 */
export function computeFitViewportForNodes(
  nodes: ReadonlyMap<string, LayoutNodeBox>,
  containerSize: { width: number; height: number },
  options: { padding?: number; minZoom?: number; maxZoom?: number } = {}
): { x: number; y: number; zoom: number } {
  const padding = options.padding ?? 36;
  const minZoom = options.minZoom ?? 0.25;
  const maxZoom = options.maxZoom ?? 1.15;
  if (nodes.size === 0) {
    return { x: 24, y: 24, zoom: 1 };
  }
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const box of nodes.values()) {
    if (box.x < minX) minX = box.x;
    if (box.y < minY) minY = box.y;
    if (box.x + box.width > maxX) maxX = box.x + box.width;
    if (box.y + box.height > maxY) maxY = box.y + box.height;
  }
  const contentW = Math.max(200, maxX - minX + padding * 2);
  const contentH = Math.max(140, maxY - minY + padding * 2);
  const zoom = clampNumber(
    Math.floor(Math.min(containerSize.width / contentW, containerSize.height / contentH) * 100) / 100,
    minZoom,
    maxZoom
  );
  const centerX = (minX + maxX) / 2;
  const centerY = (minY + maxY) / 2;
  return {
    zoom,
    x: Math.round(containerSize.width / 2 - centerX * zoom),
    y: Math.round(containerSize.height / 2 - centerY * zoom)
  };
}

/**
 * Convert an orthogonal polyline into an SVG path string with crisp rounded corners (`r = 8`).
 */
export function buildRoundedOrthogonalPath(points: readonly Point2D[], radius = EDGE_CORNER_RADIUS): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;

  const clean: Point2D[] = [];
  for (const pt of points) {
    const prev = clean[clean.length - 1];
    if (prev && prev.x === pt.x && prev.y === pt.y) continue;
    clean.push(pt);
  }
  if (clean.length < 2) return `M ${clean[0].x} ${clean[0].y}`;

  const simplified: Point2D[] = [clean[0]];
  for (let i = 1; i < clean.length - 1; i += 1) {
    const a = simplified[simplified.length - 1];
    const b = clean[i];
    const c = clean[i + 1];
    const sameX = a.x === b.x && b.x === c.x;
    const sameY = a.y === b.y && b.y === c.y;
    if (!sameX && !sameY) simplified.push(b);
  }
  simplified.push(clean[clean.length - 1]);

  let d = `M ${simplified[0].x} ${simplified[0].y}`;
  for (let i = 1; i < simplified.length - 1; i += 1) {
    const prev = simplified[i - 1];
    const curr = simplified[i];
    const next = simplified[i + 1];
    const dx1 = curr.x - prev.x;
    const dy1 = curr.y - prev.y;
    const dx2 = next.x - curr.x;
    const dy2 = next.y - curr.y;
    const len1 = Math.hypot(dx1, dy1);
    const len2 = Math.hypot(dx2, dy2);
    const r = Math.min(radius, len1 / 2, len2 / 2);
    if (r < 1) {
      d += ` L ${curr.x} ${curr.y}`;
      continue;
    }
    const p1x = curr.x - (dx1 / len1) * r;
    const p1y = curr.y - (dy1 / len1) * r;
    const p2x = curr.x + (dx2 / len2) * r;
    const p2y = curr.y + (dy2 / len2) * r;
    d += ` L ${p1x} ${p1y} Q ${curr.x} ${curr.y} ${p2x} ${p2y}`;
  }
  const last = simplified[simplified.length - 1];
  d += ` L ${last.x} ${last.y}`;
  return d;
}

function buildClusterBoxes(
  model: SchemaMapModel,
  nodes: ReadonlyMap<string, LayoutNodeBox>
): LayoutClusterBox[] {
  const boxes: LayoutClusterBox[] = [];
  for (const cluster of model.clusters) {
    const memberBoxes = cluster.nodeIds
      .map((id) => nodes.get(id))
      .filter((b): b is LayoutNodeBox => Boolean(b));
    if (memberBoxes.length === 0) continue;
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const b of memberBoxes) {
      if (b.x < minX) minX = b.x;
      if (b.y < minY) minY = b.y;
      if (b.x + b.width > maxX) maxX = b.x + b.width;
      if (b.y + b.height > maxY) maxY = b.y + b.height;
    }
    boxes.push({
      id: cluster.id,
      label: cluster.label,
      x: snap4(minX - CLUSTER_PAD_X),
      y: snap4(minY - CLUSTER_PAD_TOP),
      width: snap4(maxX - minX + CLUSTER_PAD_X * 2),
      height: snap4(maxY - minY + CLUSTER_PAD_TOP + CLUSTER_PAD_BOTTOM)
    });
  }
  return boxes;
}

function computeCanvasBounds(
  nodes: ReadonlyMap<string, LayoutNodeBox>,
  clusters: readonly LayoutClusterBox[],
  edges: readonly LayoutEdgeGeometry[] = []
): { width: number; height: number } {
  let maxX = 640;
  let maxY = 420;
  for (const b of nodes.values()) {
    maxX = Math.max(maxX, b.x + b.width + 48);
    maxY = Math.max(maxY, b.y + b.height + 48);
  }
  for (const c of clusters) {
    maxX = Math.max(maxX, c.x + c.width + 32);
    maxY = Math.max(maxY, c.y + c.height + 32);
  }
  for (const e of edges) {
    for (const pt of e.points) {
      maxX = Math.max(maxX, pt.x + 36);
      maxY = Math.max(maxY, pt.y + 36);
    }
  }
  return { width: snap4(maxX), height: snap4(maxY) };
}

function routeSingleEdge(params: {
  edge: SchemaMapEdgeModel;
  fromBox: LayoutNodeBox;
  toBox: LayoutNodeBox;
  fromY: number;
  toY: number;
  fanIndex: number;
  useHorizontalAnchors: boolean;
}): LayoutEdgeGeometry {
  const { edge, fromBox, toBox, fromY, toY, fanIndex, useHorizontalAnchors } = params;

  // Self-referential relationship: route a crisp rounded orthogonal loop off the right side of the card.
  if (edge.fromObject === edge.toObject) {
    const startX = fromBox.x + fromBox.width;
    const loopX = snap4(startX + EDGE_STUB_LENGTH + 12 + fanIndex * 16);
    const minY = fromBox.y + 12;
    const maxY = fromBox.y + fromBox.height - 12;
    let y1 = snap4(clampNumber(fromY, minY, maxY));
    let y2 = snap4(clampNumber(toY, minY, maxY));
    if (Math.abs(y2 - y1) < 16) {
      y1 = snap4(clampNumber(fromBox.y + fromBox.height * 0.35, minY, maxY));
      y2 = snap4(clampNumber(fromBox.y + fromBox.height * 0.72, minY, maxY));
      if (Math.abs(y2 - y1) < 12) {
        y1 = minY;
        y2 = Math.max(minY + 12, maxY);
      }
    }
    const points: Point2D[] = [
      { x: startX, y: y1 },
      { x: loopX, y: y1 },
      { x: loopX, y: y2 },
      { x: startX, y: y2 }
    ];
    return {
      edgeId: edge.id,
      pathD: buildRoundedOrthogonalPath(points, EDGE_CORNER_RADIUS),
      points,
      labelX: loopX,
      labelY: snap4((y1 + y2) / 2),
      fromSide: 'right',
      toSide: 'right'
    };
  }
  const fromCenterX = fromBox.x + fromBox.width / 2;
  const toCenterX = toBox.x + toBox.width / 2;
  const fromCenterY = fromBox.y + fromBox.height / 2;
  const toCenterY = toBox.y + toBox.height / 2;
  const dx = toCenterX - fromCenterX;
  const dy = toCenterY - fromCenterY;

  const fanShift = fanIndex === 0 ? 0 : (fanIndex % 2 === 1 ? 1 : -1) * Math.ceil(fanIndex / 2) * PORT_FAN_SPACING;

  // Use vertical top/bottom routing when cards are stacked vertically and not pinned to field rows.
  if (!useHorizontalAnchors && Math.abs(dy) > Math.abs(dx) * 1.15 && Math.abs(dx) < fromBox.width * 0.85) {
    const goesDown = dy >= 0;
    const fromSide: EdgeAttachSide = goesDown ? 'bottom' : 'top';
    const toSide: EdgeAttachSide = goesDown ? 'top' : 'bottom';
    const sx = snap4(clampNumber(fromCenterX + fanShift, fromBox.x + 20, fromBox.x + fromBox.width - 20));
    const sy = goesDown ? fromBox.y + fromBox.height : fromBox.y;
    const ex = snap4(clampNumber(toCenterX + fanShift, toBox.x + 20, toBox.x + toBox.width - 20));
    const ey = goesDown ? toBox.y : toBox.y + toBox.height;
    const curve = Math.max(24, Math.min(72, Math.abs(ey - sy) * 0.45));
    const c1y = goesDown ? sy + curve : sy - curve;
    const c2y = goesDown ? ey - curve : ey + curve;
    return {
      edgeId: edge.id,
      pathD: `M ${sx} ${sy} C ${sx} ${c1y}, ${ex} ${c2y}, ${ex} ${ey}`,
      points: [
        { x: sx, y: sy },
        { x: ex, y: ey }
      ],
      labelX: snap4((sx + ex) / 2),
      labelY: snap4((sy + ey) / 2),
      fromSide,
      toSide
    };
  }

  const goesRight = dx >= 0;
  const fromSide: EdgeAttachSide = goesRight ? 'right' : 'left';
  const toSide: EdgeAttachSide = goesRight ? 'left' : 'right';
  const startX = goesRight ? fromBox.x + fromBox.width : fromBox.x;
  const endX = goesRight ? toBox.x : toBox.x + toBox.width;
  const gapX = Math.abs(endX - startX);

  if (gapX >= EDGE_STUB_LENGTH) {
    const curve = Math.max(28, Math.min(110, gapX * 0.42));
    const c1x = goesRight ? startX + curve : startX - curve;
    const c2x = goesRight ? endX - curve : endX + curve;
    return {
      edgeId: edge.id,
      pathD: `M ${startX} ${fromY} C ${c1x} ${fromY}, ${c2x} ${toY}, ${endX} ${toY}`,
      points: [
        { x: startX, y: fromY },
        { x: endX, y: toY }
      ],
      labelX: snap4((startX + endX) / 2),
      labelY: snap4((fromY + toY) / 2),
      fromSide,
      toSide
    };
  }

  // Cards overlapping horizontally: arc cleanly around the outer side.
  const outerX = snap4(
    goesRight
      ? Math.max(fromBox.x + fromBox.width, toBox.x + toBox.width) + EDGE_STUB_LENGTH + Math.abs(fanShift)
      : Math.min(fromBox.x, toBox.x) - EDGE_STUB_LENGTH - Math.abs(fanShift)
  );
  const points: Point2D[] = [
    { x: startX, y: fromY },
    { x: outerX, y: fromY },
    { x: outerX, y: toY },
    { x: endX, y: toY }
  ];
  return {
    edgeId: edge.id,
    pathD: buildRoundedOrthogonalPath(points, EDGE_CORNER_RADIUS),
    points,
    labelX: outerX,
    labelY: snap4((fromY + toY) / 2),
    fromSide,
    toSide
  };
}

/**
 * Route clean directional edges with column-level anchor Y positions (when keys/fields are shown)
 * and fanned attach spacing so parallel connectors stay visually separate.
 */
export function routeSchemaEdges(
  model: SchemaMapModel,
  nodes: ReadonlyMap<string, LayoutNodeBox>,
  lod: SchemaMapResolvedLod
): LayoutEdgeGeometry[] {
  const portUsage = new Map<string, number>();
  const allocFanY = (nodeId: string, baseY: number, box: LayoutNodeBox): { y: number; index: number } => {
    const key = `${nodeId}:${Math.round(baseY / 8)}`;
    const count = portUsage.get(key) ?? 0;
    portUsage.set(key, count + 1);
    const offset = count === 0 ? 0 : (count % 2 === 1 ? 1 : -1) * Math.ceil(count / 2) * PORT_FAN_SPACING;
    const clamped = Math.max(box.y + 12, Math.min(box.y + box.height - 12, baseY + offset));
    return { y: snap4(clamped), index: count };
  };

  const useHorizontalAnchors = lod !== 'overview';
  const geometries: LayoutEdgeGeometry[] = [];
  for (const edge of model.edges) {
    const fromBox = nodes.get(edge.fromObject);
    const toBox = nodes.get(edge.toObject);
    if (!fromBox || !toBox) continue;
    const fromBaseY = computeFieldAnchorY(fromBox, model.nodeById.get(edge.fromObject), edge.fromField, lod);
    const toBaseY = computeFieldAnchorY(toBox, model.nodeById.get(edge.toObject), edge.toField, lod);
    const fromSlot = allocFanY(edge.fromObject, fromBaseY, fromBox);
    const toSlot = allocFanY(edge.toObject, toBaseY, toBox);
    geometries.push(
      routeSingleEdge({
        edge,
        fromBox,
        toBox,
        fromY: fromSlot.y,
        toY: toSlot.y,
        fanIndex: Math.max(fromSlot.index, toSlot.index),
        useHorizontalAnchors
      })
    );
  }
  return geometries;
}

/**
 * Deterministic compact synchronous grid layout — used as an instant initial layout
 * before ELK resolves or as a fallback if async ELK fails.
 */
export function computeFallbackGridLayout(
  model: SchemaMapModel,
  lod: SchemaMapResolvedLod,
  manualPositions: Readonly<Record<string, SchemaMapNodePosition>> = {}
): SchemaMapLayoutResult {
  const nodes = new Map<string, LayoutNodeBox>();
  const orderedIds = model.clusters.flatMap((c) => c.nodeIds);
  const cols = Math.max(2, Math.min(5, Math.ceil(Math.sqrt(orderedIds.length * 1.4))));
  const gapX = 48;
  const gapY = 20;

  let col = 0;
  let cursorX = 24;
  let cursorY = 24;
  let rowMaxHeight = CARD_OVERVIEW_HEIGHT;

  for (const id of orderedIds) {
    const node = model.nodeById.get(id);
    if (!node) continue;
    const size = estimateCardSize(node, lod);
    const override = manualPositions[id];
    const x = snap4(override ? override.x : cursorX);
    const y = snap4(override ? override.y : cursorY);
    nodes.set(id, { id, x, y, width: size.width, height: size.height, clusterId: node.clusterId });

    rowMaxHeight = Math.max(rowMaxHeight, size.height);
    col += 1;
    if (col >= cols) {
      col = 0;
      cursorX = 24;
      cursorY += rowMaxHeight + gapY;
      rowMaxHeight = CARD_OVERVIEW_HEIGHT;
    } else {
      cursorX += size.width + gapX;
    }
  }

  const clusters = buildClusterBoxes(model, nodes);
  const edges = routeSchemaEdges(model, nodes, lod);
  return { nodes, clusters, edges, bounds: computeCanvasBounds(nodes, clusters, edges) };
}

/**
 * Orient ELK layout edges symmetrically around high-degree star hubs (e.g. Individual)
 * so child DMOs split across left and right wings instead of stacking into one tall column.
 * Actual rendered edges always preserve true `fromObject -> toObject` FK direction.
 */
function buildHubBalancedElkEdges(model: SchemaMapModel): ElkExtendedEdge[] {
  const crossNodeEdges = model.edges.filter((edge) => edge.fromObject !== edge.toObject);
  const incomingByTarget = new Map<string, SchemaMapEdgeModel[]>();
  for (const edge of crossNodeEdges) {
    const list = incomingByTarget.get(edge.toObject) ?? [];
    list.push(edge);
    incomingByTarget.set(edge.toObject, list);
  }

  const flipEdgeIds = new Set<string>();
  const rightWingNodes = new Set<string>();

  for (const [hubId, incoming] of incomingByTarget.entries()) {
    if (incoming.length < HUB_BALANCE_MIN_INDEGREE) continue;
    const leftBucket: SchemaMapEdgeModel[] = [];
    const rightBucket: SchemaMapEdgeModel[] = [];
    for (const edge of incoming) {
      const srcNode = model.nodeById.get(edge.fromObject);
      if (srcNode && RIGHT_WING_CLUSTERS.has(srcNode.clusterId)) {
        rightBucket.push(edge);
      } else {
        leftBucket.push(edge);
      }
    }
    const maxPerSide = Math.ceil(incoming.length / 2);
    while (leftBucket.length > maxPerSide + 1) {
      const moved = leftBucket.pop();
      if (moved) rightBucket.push(moved);
    }
    while (rightBucket.length > maxPerSide + 1) {
      const moved = rightBucket.pop();
      if (moved) leftBucket.push(moved);
    }
    for (const edge of rightBucket) {
      flipEdgeIds.add(edge.id);
      if ((incomingByTarget.get(edge.fromObject)?.length ?? 0) < HUB_BALANCE_MIN_INDEGREE) {
        rightWingNodes.add(edge.fromObject);
      }
    }
    // Ensure the hub itself is never treated as a flipped leaf.
    rightWingNodes.delete(hubId);
  }

  // Cascade rightward flow for chains attached to right-wing objects (e.g., SalesOrder <- SalesOrderProduct).
  for (const edge of crossNodeEdges) {
    if (
      !flipEdgeIds.has(edge.id) &&
      rightWingNodes.has(edge.toObject) &&
      !rightWingNodes.has(edge.fromObject) &&
      (incomingByTarget.get(edge.toObject)?.length ?? 0) < HUB_BALANCE_MIN_INDEGREE
    ) {
      flipEdgeIds.add(edge.id);
    }
  }

  return crossNodeEdges.map((edge) =>
    flipEdgeIds.has(edge.id)
      ? { id: edge.id, sources: [edge.toObject], targets: [edge.fromObject] }
      : { id: edge.id, sources: [edge.fromObject], targets: [edge.toObject] }
  );
}

function buildElkInputGraph(model: SchemaMapModel, lod: SchemaMapResolvedLod, aspectRatio: number): ElkNode {
  const safeAspect = clampNumber(aspectRatio, 1.1, 2.4).toFixed(2);
  const children: ElkNode[] = model.nodes.map((node) => {
    const size = estimateCardSize(node, lod);
    return { id: node.id, width: size.width, height: size.height };
  });

  return {
    id: 'root',
    layoutOptions: {
      'elk.algorithm': 'layered',
      'elk.direction': 'RIGHT',
      'elk.aspectRatio': safeAspect,
      'elk.separateConnectedComponents': 'true',
      'elk.spacing.nodeNode': '18',
      'elk.layered.spacing.nodeNodeBetweenLayers': '52',
      'elk.spacing.edgeNode': '16',
      'elk.spacing.edgeEdge': '12',
      'elk.spacing.componentComponent': '28',
      'elk.layered.nodePlacement.strategy': 'NETWORK_SIMPLEX',
      'elk.layered.compaction.postCompaction.strategy': 'EDGE_LENGTH',
      'elk.padding': '[top=24,left=24,bottom=24,right=24]'
    },
    children,
    edges: buildHubBalancedElkEdges(model)
  };
}

function extractElkPositions(
  laidOut: ElkNode,
  model: SchemaMapModel,
  lod: SchemaMapResolvedLod,
  manualPositions: Readonly<Record<string, SchemaMapNodePosition>>
): Map<string, LayoutNodeBox> {
  const boxes = new Map<string, LayoutNodeBox>();
  for (const child of laidOut.children ?? []) {
    const modelNode = model.nodeById.get(child.id);
    if (!modelNode) continue;
    const size = estimateCardSize(modelNode, lod);
    const override = manualPositions[child.id];
    const x = snap4(override ? override.x : child.x ?? 0);
    const y = snap4(override ? override.y : child.y ?? 0);
    boxes.set(child.id, {
      id: child.id,
      x,
      y,
      width: size.width,
      height: size.height,
      clusterId: modelNode.clusterId
    });
  }
  return boxes;
}

/**
 * Compute a compact, hub-balanced, viewport-aspect-ratio-aware layered ERD layout with `elkjs`,
 * snap to 4px grid, merge persisted manual drags, and route smooth directional connectors.
 */
export async function computeElkSchemaLayout(
  model: SchemaMapModel,
  lod: SchemaMapResolvedLod,
  manualPositions: Readonly<Record<string, SchemaMapNodePosition>> = {},
  options: ElkSchemaLayoutOptions = {}
): Promise<SchemaMapLayoutResult> {
  if (model.nodes.length === 0) {
    return { nodes: new Map(), clusters: [], edges: [], bounds: { width: 640, height: 420 } };
  }
  try {
    const graph = buildElkInputGraph(model, lod, options.aspectRatio ?? 1.7);
    const laidOut = await elkInstance.layout(graph);
    const nodes = extractElkPositions(laidOut, model, lod, manualPositions);
    const clusters = buildClusterBoxes(model, nodes);
    const edges = routeSchemaEdges(model, nodes, lod);
    return { nodes, clusters, edges, bounds: computeCanvasBounds(nodes, clusters, edges) };
  } catch {
    return computeFallbackGridLayout(model, lod, manualPositions);
  }
}

/**
 * Re-apply manual position overrides onto an existing layout synchronously during drag operations
 * so card dragging runs smoothly at 60fps without re-invoking ELK.
 */
export function applyManualOverridesToLayout(
  base: SchemaMapLayoutResult,
  model: SchemaMapModel,
  lod: SchemaMapResolvedLod,
  manualPositions: Readonly<Record<string, SchemaMapNodePosition>>
): SchemaMapLayoutResult {
  const nodes = new Map<string, LayoutNodeBox>();
  for (const [id, box] of base.nodes.entries()) {
    const override = manualPositions[id];
    nodes.set(id, override ? { ...box, x: snap4(override.x), y: snap4(override.y) } : box);
  }
  const clusters = buildClusterBoxes(model, nodes);
  const edges = routeSchemaEdges(model, nodes, lod);
  return { nodes, clusters, edges, bounds: computeCanvasBounds(nodes, clusters, edges) };
}
