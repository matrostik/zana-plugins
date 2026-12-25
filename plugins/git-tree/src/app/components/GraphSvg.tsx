import type { GraphStyle } from '../../server/types.js';
import {
  buildSegmentSvgPath,
  type ComputedGraphLayout,
  type PositionedCommit
} from '../graph-layout.js';

export const ROW_HEIGHT = 28;
const LANE_WIDTH = 14;
const PAD_X = 14;
const MIN_WIDTH = 48;
const BACKGROUND = 'var(--bg-primary, #12151a)';
const HIGHLIGHT = '#ffffff';

/** Space opened below a row for inline commit details. */
export interface RowGap {
  row: number;
  height: number;
}

export function graphWidth(layout: ComputedGraphLayout): number {
  return Math.max(MIN_WIDTH, PAD_X * 2 + (layout.maxLane + 1) * LANE_WIDTH);
}

export interface GraphSvgProps {
  layout: ComputedGraphLayout;
  style: GraphStyle;
  selectedHash: string | null;
  gap: RowGap | null;
}

/** The commit graph drawn behind the table rows. */
export function GraphSvg({ layout, style, selectedHash, gap }: GraphSvgProps) {
  return (
    <svg
      className="gg-svg-overlay"
      width={graphWidth(layout)}
      height={layout.nodes.length * ROW_HEIGHT + (gap?.height ?? 0)}
      data-testid="gg-svg-dag"
    >
      {layout.segments.map((segment, idx) => (
        <path
          key={idx}
          d={buildSegmentSvgPath({
            segment,
            rowHeight: ROW_HEIGHT,
            laneWidth: LANE_WIDTH,
            padX: PAD_X,
            style,
            expandedRow: gap?.row,
            detailsHeight: gap?.height
          })}
          fill="none"
          stroke={segment.color}
          strokeWidth={2}
          strokeDasharray={segment.isUncommitted ? '3 3' : undefined}
        />
      ))}
      {layout.nodes.map((node) => (
        <GraphNode
          key={node.commit.hash}
          node={node}
          isSelected={selectedHash === node.commit.hash}
          offsetY={gap && node.row > gap.row ? gap.height : 0}
        />
      ))}
    </svg>
  );
}

/** The marker's shape tells uncommitted changes, stashes, merges, and plain commits apart. */
function GraphNode(props: { node: PositionedCommit; isSelected: boolean; offsetY: number }) {
  const { node, isSelected, offsetY } = props;
  const { commit, color } = node;
  const cx = PAD_X + node.lane * LANE_WIDTH;
  const cy = node.row * ROW_HEIGHT + offsetY + ROW_HEIGHT / 2;
  const outline = { fill: BACKGROUND, strokeWidth: isSelected ? 2.5 : 2 };
  const outlineRadius = isSelected ? 5.5 : 4.5;

  if (commit.isUncommitted) {
    return (
      <circle cx={cx} cy={cy} r={outlineRadius} stroke={color} strokeDasharray="2 2" {...outline} />
    );
  }
  if (commit.isStash) {
    const half = isSelected ? 5 : 4;
    return (
      <rect
        x={cx - half}
        y={cy - half}
        width={half * 2}
        height={half * 2}
        rx={2}
        stroke={color}
        {...outline}
      />
    );
  }
  if (node.isMerge) {
    return (
      <g>
        <circle
          cx={cx}
          cy={cy}
          r={outlineRadius}
          stroke={isSelected ? HIGHLIGHT : color}
          {...outline}
        />
        <circle cx={cx} cy={cy} r={2} fill={color} />
      </g>
    );
  }
  return (
    <circle
      cx={cx}
      cy={cy}
      r={isSelected ? 5.5 : commit.isHead ? 5 : 4}
      fill={color}
      stroke={isSelected || commit.isHead ? HIGHLIGHT : BACKGROUND}
      strokeWidth={isSelected ? 2 : commit.isHead ? 1.5 : 1}
    />
  );
}
