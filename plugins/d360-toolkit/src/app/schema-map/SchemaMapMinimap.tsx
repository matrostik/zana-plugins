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

const MINIMAP_WIDTH = 176;
const MINIMAP_HEIGHT = 116;

export function SchemaMapMinimap({
  layout,
  viewport,
  containerSize,
  selectedNodeId,
  onJumpToPoint
}: SchemaMapMinimapProps) {
  const worldW = Math.max(1, layout.bounds.width);
  const worldH = Math.max(1, layout.bounds.height);
  const scale = Math.min((MINIMAP_WIDTH - 12) / worldW, (MINIMAP_HEIGHT - 12) / worldH);
  const offsetX = (MINIMAP_WIDTH - worldW * scale) / 2;
  const offsetY = (MINIMAP_HEIGHT - worldH * scale) / 2;

  const viewWorldX = -viewport.x / viewport.zoom;
  const viewWorldY = -viewport.y / viewport.zoom;
  const viewWorldW = containerSize.width / viewport.zoom;
  const viewWorldH = containerSize.height / viewport.zoom;

  const handleClick = (e: MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;
    onJumpToPoint((clickX - offsetX) / scale, (clickY - offsetY) / scale);
  };

  const handleKeyDown = (e: KeyboardEvent<SVGSVGElement>) => {
    const centerX = viewWorldX + viewWorldW / 2;
    const centerY = viewWorldY + viewWorldH / 2;
    const stepX = Math.max(40, Math.round(viewWorldW * 0.25));
    const stepY = Math.max(40, Math.round(viewWorldH * 0.25));
    const clamp = (val: number, max: number) => Math.max(0, Math.min(max, val));

    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      onJumpToPoint(clamp(centerX - stepX, worldW), clamp(centerY, worldH));
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      onJumpToPoint(clamp(centerX + stepX, worldW), clamp(centerY, worldH));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      onJumpToPoint(clamp(centerX, worldW), clamp(centerY - stepY, worldH));
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      onJumpToPoint(clamp(centerX, worldW), clamp(centerY + stepY, worldH));
    } else if (e.key === 'Enter' || e.key === ' ' || e.key === 'Home') {
      e.preventDefault();
      onJumpToPoint(worldW / 2, worldH / 2);
    }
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
          {layout.clusters.map((cluster) => (
            <rect
              key={cluster.id}
              x={cluster.x}
              y={cluster.y}
              width={cluster.width}
              height={cluster.height}
              className="d360-sm-minimap-cluster"
              rx="10"
            />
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
            x={viewWorldX}
            y={viewWorldY}
            width={Math.max(40, viewWorldW)}
            height={Math.max(40, viewWorldH)}
            className="d360-sm-minimap-viewport"
            rx="8"
          />
        </g>
      </svg>
    </div>
  );
}
