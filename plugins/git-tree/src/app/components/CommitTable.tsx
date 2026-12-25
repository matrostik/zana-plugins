import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { GitCommitNode, GitGraphGlobalSettings, IssueLinkingRule } from '../../server/types.js';
import type { ColumnName } from '../../shared/settings.js';
import { computeGraphLayout } from '../graph-layout.js';
import type { ColumnWidths } from '../hooks/useColumnWidths.js';
import { CommitRow, columnStyle, type CommitRowProps } from './CommitRow.js';
import { GraphSvg, graphWidth, type RowGap } from './GraphSvg.js';

const INITIAL_DETAILS_HEIGHT = 340;
const DETAILS_MARGIN = 12;
const MIN_DETAILS_WIDTH = 280;

export interface CommitTableProps
  extends Pick<CommitRowProps, 'onClick' | 'onOpenMenu' | 'onCheckoutBranch'> {
  commits: readonly GitCommitNode[];
  headHash: string | null;
  settings: GitGraphGlobalSettings;
  issueRules: readonly IssueLinkingRule[];
  columns: ColumnWidths;
  selectedHash: string | null;
  compareWithHash: string | null;
  matchingRows: ReadonlySet<number>;
  /** Shown below the row of the selected commit; null when details are docked or closed. */
  inlineDetails: React.ReactNode;
  /** Replaces the rows, for example while loading. */
  placeholder: React.ReactNode;
  loadMore: { label: string; onClick: () => void } | null;
  scrollRef: React.RefObject<HTMLDivElement | null>;
}

/** The commit graph with its resizable columns and, in inline mode, the open commit's details. */
export function CommitTable(props: CommitTableProps) {
  const { commits, settings, columns, selectedHash, compareWithHash, inlineDetails } = props;
  const { scrollRef, placeholder, loadMore } = props;
  const headerScrollRef = useRef<HTMLDivElement | null>(null);
  const [detailsHeight, setDetailsHeight] = useState(INITIAL_DETAILS_HEIGHT);
  const viewport = useScrollViewport(scrollRef, [commits, Boolean(placeholder)]);

  const layout = useMemo(
    () => computeGraphLayout(commits, props.headHash, settings.graphColors),
    [commits, props.headHash, settings.graphColors]
  );
  const graphColumnWidth = graphWidth(layout);
  const expandedHash = inlineDetails ? (compareWithHash ?? selectedHash) : null;
  const expandedRow = expandedHash ? commits.findIndex((c) => c.hash === expandedHash) : -1;
  const gap: RowGap | null =
    expandedRow >= 0 ? { row: expandedRow, height: detailsHeight + DETAILS_MARGIN } : null;

  return (
    <div className="gg-table-container">
      <div className="gg-table-header-scroll" ref={headerScrollRef}>
        <TableHeader graphColumnWidth={graphColumnWidth} columns={columns} />
      </div>

      {placeholder || (
        <div
          className="gg-table-scroll"
          ref={scrollRef}
          onScroll={(e) => {
            const { scrollLeft } = e.currentTarget;
            viewport.setScrollLeft(scrollLeft);
            if (headerScrollRef.current) headerScrollRef.current.scrollLeft = scrollLeft;
          }}
        >
          <div className="gg-rows-wrapper">
            <GraphSvg
              layout={layout}
              style={settings.graphStyle}
              selectedHash={selectedHash}
              gap={gap}
            />
            {layout.nodes.map((node) => (
              <React.Fragment key={node.commit.hash}>
                <CommitRow
                  node={node}
                  graphWidth={graphColumnWidth}
                  widths={columns.widths}
                  settings={settings}
                  issueRules={props.issueRules}
                  isSelected={selectedHash === node.commit.hash}
                  isCompared={compareWithHash === node.commit.hash}
                  isMatch={props.matchingRows.has(node.row)}
                  onClick={props.onClick}
                  onOpenMenu={props.onOpenMenu}
                  onCheckoutBranch={props.onCheckoutBranch}
                />
                {expandedHash === node.commit.hash && (
                  <InlineDetails
                    graphColumnWidth={graphColumnWidth}
                    viewport={viewport}
                    onHeight={setDetailsHeight}
                  >
                    {inlineDetails}
                  </InlineDetails>
                )}
              </React.Fragment>
            ))}
          </div>

          {loadMore && (
            <div className="gg-load-more-row">
              <button
                type="button"
                className="gg-btn"
                onClick={loadMore.onClick}
                data-testid="gg-load-more-btn"
              >
                {loadMore.label}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

const RESIZABLE_COLUMNS: Array<{ name: ColumnName; label: string; resetHint: string }> = [
  { name: 'description', label: 'Description', resetHint: 'auto-fit' },
  { name: 'date', label: 'Date', resetHint: 'reset' },
  { name: 'author', label: 'Author', resetHint: 'reset' },
  { name: 'commit', label: 'Commit', resetHint: 'reset' }
];

function TableHeader(props: { graphColumnWidth: number; columns: ColumnWidths }) {
  const { widths, activeColumn, descriptionRef, startResize, resetColumn } = props.columns;
  return (
    <div className="gg-table-header">
      <div style={columnStyle(props.graphColumnWidth, '0 0 0 8px')}>Graph</div>
      {RESIZABLE_COLUMNS.map(({ name, label, resetHint }) => (
        <React.Fragment key={name}>
          <div
            ref={name === 'description' ? descriptionRef : undefined}
            style={{
              ...columnStyle(widths[name], name === 'description' ? '0 8px' : '0 6px'),
              textAlign: name === 'commit' ? 'right' : undefined
            }}
          >
            {label}
          </div>
          <div
            className={`gg-col-resizer ${activeColumn === name ? 'active' : ''}`}
            title={`Resize ${label} · Double-click to ${resetHint}`}
            data-testid={`gg-col-resizer-${name}`}
            onMouseDown={(e) => startResize(e, name)}
            onDoubleClick={() => resetColumn(name)}
          />
        </React.Fragment>
      ))}
    </div>
  );
}

interface ScrollViewport {
  width: number;
  scrollLeft: number;
  setScrollLeft: (value: number) => void;
}

/** Tracks the visible part of the table, so inline details stay in view when scrolling sideways. */
function useScrollViewport(
  scrollRef: React.RefObject<HTMLDivElement | null>,
  remeasureOn: React.DependencyList
): ScrollViewport {
  const [width, setWidth] = useState(0);
  const [scrollLeft, setScrollLeft] = useState(0);
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    return observeSize(el, () => {
      setWidth(el.clientWidth);
      setScrollLeft(el.scrollLeft);
    });
  }, remeasureOn);
  return { width, scrollLeft, setScrollLeft };
}

/** Measures now and on every later size change. Returns a cleanup function. */
function observeSize(el: HTMLElement, measure: () => void): (() => void) | undefined {
  measure();
  if (typeof ResizeObserver === 'undefined') return undefined;
  const observer = new ResizeObserver(measure);
  observer.observe(el);
  return () => observer.disconnect();
}

function InlineDetails(props: {
  graphColumnWidth: number;
  viewport: ScrollViewport;
  onHeight: (height: number) => void;
  children: React.ReactNode;
}) {
  const { graphColumnWidth, viewport, onHeight } = props;
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    return observeSize(el, () => {
      if (el.offsetHeight > 0) onHeight(el.offsetHeight);
    });
  }, [props.children, onHeight]);

  const marginLeft = Math.max(graphColumnWidth, viewport.scrollLeft) + 8;
  const width =
    viewport.width > 0
      ? Math.max(MIN_DETAILS_WIDTH, viewport.scrollLeft + viewport.width - marginLeft - 16)
      : undefined;
  return (
    <div
      ref={ref}
      className="gg-inline-details-wrapper"
      style={{
        marginLeft: `${marginLeft}px`,
        width: width !== undefined ? `${width}px` : undefined,
        maxWidth: width !== undefined ? `${width}px` : '100%',
        marginBottom: '8px',
        boxSizing: 'border-box'
      }}
    >
      {props.children}
    </div>
  );
}
