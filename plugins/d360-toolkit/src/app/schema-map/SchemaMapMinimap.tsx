import type { KeyboardEvent, MouseEvent } from 'react';
import type { SchemaMapLayoutResult } from './elkLayout.ts';

export interface SchemaMapViewport {
  x: number;
  y: number;
  zoom: number;
}

export interface SchemaMapMinimapProps {
  layout: SchemaMapLayoutResult;
  viewport: SchemaMapViewport;
  containerSize: { width: number; height: number };
  selectedNodeId: string | null;
  onJumpToPoint: (worldX: number, worldY: number) => void;
}

interface MinimapWorldRect {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  width: number;
  height: number;
}

const MINIMAP_WIDTH = 176;
const MINIMAP_HEIGHT = 116;

function computeMinimapWorldRect(layout: SchemaMapLayoutResult): MinimapWorldRect {
  let minX = 0;
  let minY = 0;
  let maxX = layout.bounds.width;
  let maxY = layout.bounds.height;
  for (const cluster of layout.clusters) {
    minX = Math.min(minX, cluster.x);
    minY = Math.min(minY, cluster.y);
    maxX = Math.max(maxX, cluster.x + cluster.width);
    maxY = Math.max(maxY, cluster.y + cluster.height);
  }
  for (const box of layout.nodes.values()) {
    minX = Math.min(minX, box.x);
    minY = Math.min(minY, box.y);
    maxX = Math.max(maxX, box.x + box.width);
    maxY = Math.max(maxY, box.y + box.height);
  }
  return {
    minX,
    minY,
    maxX,
    maxY,
    width: Math.max(1, maxX - minX),
    height: Math.max(1, maxY - minY)
  };
}

function computeKeyboardPanTarget(
  key: string,
  world: MinimapWorldRect,
  viewRect: { x: number; y: number; width: number; height: number }
): { x: number; y: number } | null {
  const centerX = viewRect.x + viewRect.width / 2;
  const centerY = viewRect.y + viewRect.height / 2;
  const stepX = Math.max(40, Math.round(viewRect.width * 0.25));
  const stepY = Math.max(40, Math.round(viewRect.height * 0.25));
  const clamp = (val: number, min: number, max: number) => Math.max(min, Math.min(max, val));

  if (key === 'ArrowLeft') return { x: clamp(centerX - stepX, world.minX, world.maxX), y: clamp(centerY, world.minY, world.maxY) };
  if (key === 'ArrowRight') return { x: clamp(centerX + stepX, world.minX, world.maxX), y: clamp(centerY, world.minY, world.maxY) };
  if (key === 'ArrowUp') return { x: clamp(centerX, world.minX, world.maxX), y: clamp(centerY - stepY, world.minY, world.maxY) };
  if (key === 'ArrowDown') return { x: clamp(centerX, world.minX, world.maxX), y: clamp(centerY + stepY, world.minY, world.maxY) };
  if (key === 'Enter' || key === ' ' || key === 'Home') {
    return { x: world.minX + world.width / 2, y: world.minY + world.height / 2 };
  }
  return null;
}

export function SchemaMapMinimap({
  layout,
  viewport,
  containerSize,
  selectedNodeId,
  onJumpToPoint
}: SchemaMapMinimapProps) {
  const world = computeMinimapWorldRect(layout);
  const scale = Math.min((MINIMAP_WIDTH - 12) / world.width, (MINIMAP_HEIGHT - 12) / world.height);
  const offsetX = (MINIMAP_WIDTH - world.width * scale) / 2 - world.minX * scale;
  const offsetY = (MINIMAP_HEIGHT - world.height * scale) / 2 - world.minY * scale;

  const viewRect = {
    x: -viewport.x / viewport.zoom,
    y: -viewport.y / viewport.zoom,
    width: containerSize.width / viewport.zoom,
    height: containerSize.height / viewport.zoom
  };

  const handleClick = (e: MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    onJumpToPoint((e.clientX - rect.left - offsetX) / scale, (e.clientY - rect.top - offsetY) / scale);
  };

  const handleKeyDown = (e: KeyboardEvent<SVGSVGElement>) => {
    const next = computeKeyboardPanTarget(e.key, world, viewRect);
    if (!next) return;
    e.preventDefault();
    onJumpToPoint(next.x, next.y);
  };

  return (
    <div className="d360-sm-minimap" aria-label="Schema Map minimap">
      <svg
        width={MINIMAP_WIDTH}
        height={MINIMAP_HEIGHT}
        viewBox={`0 0 ${MINIMAP_WIDTH} ${MINIMAP_HEIGHT}`}
        onClick={handleClick}
        onKeyDown={handleKeyDown}
        role="button"
        tabIndex={0}
        aria-label="Minimap viewport control — click or use arrow keys to pan, Enter or Home to center"
      >
        <rect width={MINIMAP_WIDTH} height={MINIMAP_HEIGHT} className="d360-sm-minimap-bg" rx="5" />
        <g transform={`translate(${offsetX}, ${offsetY}) scale(${scale})`}>
          {layout.clusters.map((c) => (
            <rect key={c.id} x={c.x} y={c.y} width={c.width} height={c.height} className="d360-sm-minimap-cluster" rx="10" />
          ))}
          {Array.from(layout.nodes.values()).map((box) => (
            <rect
              key={box.id}
              x={box.x}
              y={box.y}
              width={box.width}
              height={box.height}
              className={box.id === selectedNodeId ? 'd360-sm-minimap-node selected' : 'd360-sm-minimap-node'}
              rx="6"
            />
          ))}
          <rect
            x={viewRect.x}
            y={viewRect.y}
            width={Math.max(40, viewRect.width)}
            height={Math.max(40, viewRect.height)}
            className="d360-sm-minimap-viewport"
            rx="8"
          />
        </g>
      </svg>
    </div>
  );
}
