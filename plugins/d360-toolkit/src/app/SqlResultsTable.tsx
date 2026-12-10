import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type ReactNode
} from 'react';
import type { SqlExecutionResult } from '../shared/types.ts';
import {
  ContextMenu,
  getSelectedTextInContainer,
  isContextMenuKey,
  runWithSuppressedMenuScroll,
  type ContextMenuItem
} from './ContextMenu.tsx';
import { ErrorAlert } from './ErrorAlert.tsx';
import {
  compileSearchMatcher,
  createMatchCounter,
  renderTextWithSearchMarks,
  type SearchMatchSummary
} from './payload-search.tsx';
import { useDragDelta } from './ResizeHandle.tsx';
import { clampNumber, copyTextToClipboard } from './ui-utils.ts';

type SqlColumn = SqlExecutionResult['columns'][number];
type CellCoord = { rowIdx: number; colIdx: number };

export const MIN_RESULT_COL_WIDTH = 64;
export const MAX_RESULT_COL_WIDTH = 1200;
const INITIAL_MAX_COL_WIDTH = 320;
const AUTOFIT_MAX_COL_WIDTH = 900;
const CHAR_WIDTH_PX = 7.6;
const CELL_PADDING_PX = 28;
const SAMPLE_ROW_LIMIT = 40;
const COPY_FEEDBACK_MS = 1400;
const EMPTY_MATCH_SUMMARY: SearchMatchSummary = { totalMatches: 0, truncated: false };

export interface SqlResultsTableProps {
  result: SqlExecutionResult | null;
  searchQuery?: string;
  activeMatchIndex?: number;
  onMatchSummaryChange?: (summary: SearchMatchSummary) => void;
}

function getColumnKey(col: SqlColumn, index: number): string {
  return `${col.name}::${index}`;
}

function formatCellText(cell: unknown): string {
  if (cell === null || cell === undefined) return 'null';
  return typeof cell === 'object' ? JSON.stringify(cell) : String(cell);
}

function hasNativeSelectionInside(container: HTMLElement): boolean {
  if (typeof window === 'undefined' || typeof window.getSelection !== 'function') return false;
  const selection = window.getSelection();
  if (!selection || selection.isCollapsed || !selection.toString()) return false;
  const { anchorNode, focusNode } = selection;
  if (!anchorNode || !container.contains(anchorNode)) return false;
  return !focusNode || container.contains(focusNode);
}

export function estimateColumnWidth(
  col: SqlColumn,
  colIdx: number,
  rows: unknown[][],
  maxWidth: number = INITIAL_MAX_COL_WIDTH
): number {
  const headerLen = col.name.length + (col.type ? col.type.length + 1 : 0);
  let maxLen = headerLen;
  const limit = Math.min(rows.length, SAMPLE_ROW_LIMIT);
  for (let i = 0; i < limit; i += 1) {
    const text = formatCellText(rows[i]?.[colIdx]);
    if (text.length > maxLen) maxLen = text.length;
  }
  return Math.round(clampNumber(maxLen * CHAR_WIDTH_PX + CELL_PADDING_PX, MIN_RESULT_COL_WIDTH, maxWidth));
}

function ColumnResizeHandle({
  columnName,
  width,
  onDelta,
  onStep,
  onAutoFit
}: {
  columnName: string;
  width: number;
  onDelta: (deltaPx: number) => void;
  onStep: (deltaPx: number) => void;
  onAutoFit: () => void;
}) {
  const { dragging, onPointerDown, onMouseDown } = useDragDelta('vertical', onDelta, {
    stopPropagation: true
  });

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      onStep(-16);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      onStep(16);
    } else if (e.key === 'Home') {
      e.preventDefault();
      onAutoFit();
    }
  };

  return (
    <div
      role="separator"
      tabIndex={0}
      aria-orientation="vertical"
      aria-label={`Resize column ${columnName}`}
      aria-valuenow={Math.round(clampNumber(width, MIN_RESULT_COL_WIDTH, MAX_RESULT_COL_WIDTH))}
      aria-valuemin={MIN_RESULT_COL_WIDTH}
      aria-valuemax={MAX_RESULT_COL_WIDTH}
      title={`Drag to resize "${columnName}" (double-click to auto-fit)`}
      className={`d360-col-resizer${dragging ? ' dragging' : ''}`}
      onPointerDown={onPointerDown}
      onMouseDown={onMouseDown}
      onDoubleClick={(e) => {
        e.stopPropagation();
        onAutoFit();
      }}
      onKeyDown={handleKeyDown}
    />
  );
}

function CellCopyIcon({ copied }: { copied: boolean }) {
  if (copied) {
    return (
      <svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <path
          d="M3.5 8.5L6.5 11.5L12.5 4.5"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  return (
    <svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <rect x="5.5" y="5.5" width="7.5" height="8.5" rx="1.5" stroke="currentColor" strokeWidth="1.4" />
      <path
        d="M10.5 5.5V3.5C10.5 2.67 9.83 2 9 2H4C3.17 2 2.5 2.67 2.5 3.5V9.5C2.5 10.33 3.17 11 4 11H5.5"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

function SqlResultCell({
  rowIdx,
  colIdx,
  columnName,
  cell,
  renderedText,
  isSelected,
  isTabStop,
  isCopied,
  onSelect,
  onCopy,
  onKeyDown,
  onContextMenu
}: {
  rowIdx: number;
  colIdx: number;
  columnName: string;
  cell: unknown;
  renderedText?: ReactNode;
  isSelected: boolean;
  isTabStop: boolean;
  isCopied: boolean;
  onSelect: () => void;
  onCopy: (copyValue: string) => void;
  onKeyDown: (e: KeyboardEvent<HTMLTableCellElement>, copyValue: string) => void;
  onContextMenu: (e: ReactMouseEvent<HTMLTableCellElement>, copyValue: string) => void;
}) {
  const isNull = cell === null || cell === undefined;
  const displayText = formatCellText(cell);
  const copyValue = isNull ? '' : displayText;

  return (
    <td
      data-cell-coord={`${rowIdx}:${colIdx}`}
      tabIndex={isTabStop ? 0 : -1}
      title={displayText}
      className={isSelected ? 'd360-td-selected' : undefined}
      onClick={onSelect}
      onFocus={onSelect}
      onKeyDown={(e) => onKeyDown(e, copyValue)}
      onContextMenu={(e) => onContextMenu(e, copyValue)}
    >
      <div className="d360-cell-content">
        <span className={`d360-cell-text${isNull ? ' d360-cell-null' : ''}`}>
          {renderedText !== undefined ? renderedText : displayText}
        </span>
        <button
          type="button"
          tabIndex={-1}
          className={`d360-cell-copy-btn${isCopied ? ' copied' : ''}`}
          aria-label={`Copy ${columnName} value`}
          title={isCopied ? 'Copied!' : 'Copy cell value'}
          data-copied={isCopied ? 'true' : undefined}
          onMouseDown={(e) => e.preventDefault()}
          onClick={(e) => {
            e.stopPropagation();
            onSelect();
            onCopy(copyValue);
          }}
        >
          <CellCopyIcon copied={isCopied} />
        </button>
      </div>
    </td>
  );
}

/**
 * Paginated SQL results table with draggable, keyboard-accessible, auto-fitting resizable columns,
 * roving-tabindex keyboard navigation, highlighted output search with auto-scroll, and
 * selectable, right-click copyable cell values.
 */
export function SqlResultsTable({
  result,
  searchQuery = '',
  activeMatchIndex = 0,
  onMatchSummaryChange
}: SqlResultsTableProps) {
  const columns = result?.columns ?? [];
  const rows = result?.rows ?? [];

  const columnSignature = useMemo(
    () => columns.map((c, idx) => `${getColumnKey(c, idx)}:${c.type}`).join('|'),
    [columns]
  );

  const [colWidths, setColWidths] = useState<Record<string, number>>({});
  const [selectedCoord, setSelectedCoord] = useState<CellCoord | null>(null);
  const [copiedCellKey, setCopiedCellKey] = useState<string | null>(null);
  const [copyFeedback, setCopyFeedback] = useState<{ message: string; isError: boolean } | null>(null);
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    items: ContextMenuItem[];
    openSeq: number;
  } | null>(null);
  const contextMenuSeqRef = useRef(0);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tableRef = useRef<HTMLTableElement | null>(null);
  const lastSummaryRef = useRef<SearchMatchSummary | null>(null);

  const effectiveSearch = searchQuery.trim();
  const { renderedCellNodes, matchSummary } = useMemo<{
    renderedCellNodes: ReactNode[][] | null;
    matchSummary: SearchMatchSummary;
  }>(() => {
    if (!result || result.error || columns.length === 0 || rows.length === 0 || !effectiveSearch) {
      return { renderedCellNodes: null, matchSummary: EMPTY_MATCH_SUMMARY };
    }
    const matcher = compileSearchMatcher(effectiveSearch);
    if (!matcher) {
      return { renderedCellNodes: null, matchSummary: EMPTY_MATCH_SUMMARY };
    }
    const counter = createMatchCounter();
    const matrix: ReactNode[][] = rows.map((row, rowIdx) =>
      columns.map((_, colIdx) => {
        const displayText = formatCellText(row[colIdx]);
        return renderTextWithSearchMarks(displayText, matcher, counter, `r${rowIdx}-c${colIdx}`);
      })
    );
    return {
      renderedCellNodes: matrix,
      matchSummary: { totalMatches: counter.count, truncated: counter.truncated }
    };
  }, [result, columns, rows, effectiveSearch]);

  useEffect(() => {
    if (!onMatchSummaryChange) return;
    const prev = lastSummaryRef.current;
    if (prev && prev.totalMatches === matchSummary.totalMatches && prev.truncated === matchSummary.truncated) {
      return;
    }
    lastSummaryRef.current = matchSummary;
    onMatchSummaryChange(matchSummary);
  }, [matchSummary, onMatchSummaryChange]);

  useLayoutEffect(() => {
    const table = tableRef.current;
    if (!table) return;
    table.querySelectorAll<HTMLElement>('.d360-search-mark-active').forEach((el) => {
      el.classList.remove('d360-search-mark-active');
    });
    if (!effectiveSearch || matchSummary.totalMatches === 0) return;

    const clampedIdx = clampNumber(activeMatchIndex, 0, matchSummary.totalMatches - 1);
    const activeMarks = table.querySelectorAll<HTMLElement>(`[data-search-match-index="${clampedIdx}"]`);
    activeMarks.forEach((el) => el.classList.add('d360-search-mark-active'));
    const first = activeMarks[0];
    if (first && typeof first.scrollIntoView === 'function') {
      runWithSuppressedMenuScroll(() => {
        first.scrollIntoView({ block: 'center', inline: 'center' });
      });
    }
  }, [result, effectiveSearch, activeMatchIndex, matchSummary.totalMatches]);

  useEffect(() => {
    setSelectedCoord(null);
    setCopiedCellKey(null);
    setCopyFeedback(null);
    setContextMenu(null);
  }, [result]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  // Initialize widths for any newly appearing columns while preserving user-resized widths across pagination.
  useEffect(() => {
    if (columns.length === 0) return;
    setColWidths((prev) => {
      const next: Record<string, number> = {};
      let changed = Object.keys(prev).length !== columns.length;
      columns.forEach((col, idx) => {
        const key = getColumnKey(col, idx);
        if (prev[key] !== undefined) {
          next[key] = prev[key];
        } else {
          next[key] = estimateColumnWidth(col, idx, rows);
          changed = true;
        }
      });
      return changed ? next : prev;
    });
  }, [columnSignature]);

  const resolvedWidths = useMemo(
    () =>
      columns.map((col, idx) => {
        const key = getColumnKey(col, idx);
        return colWidths[key] ?? estimateColumnWidth(col, idx, rows);
      }),
    [columns, rows, colWidths]
  );

  const totalWidth = useMemo(
    () => resolvedWidths.reduce((sum, w) => sum + w, 0),
    [resolvedWidths]
  );

  const resizeColumn = (colKey: string, fallbackWidth: number, deltaPx: number) => {
    setColWidths((prev) => {
      const current = prev[colKey] ?? fallbackWidth;
      const next = Math.round(clampNumber(current + deltaPx, MIN_RESULT_COL_WIDTH, MAX_RESULT_COL_WIDTH));
      if (next === current && prev[colKey] !== undefined) return prev;
      return { ...prev, [colKey]: next };
    });
  };

  const autoFitColumn = (col: SqlColumn, colIdx: number) => {
    const colKey = getColumnKey(col, colIdx);
    const fitted = estimateColumnWidth(col, colIdx, rows, AUTOFIT_MAX_COL_WIDTH);
    setColWidths((prev) => ({ ...prev, [colKey]: fitted }));
  };

  const showCopyFeedback = (message: string, isError: boolean, cellKey: string | null = null) => {
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    setCopiedCellKey(cellKey);
    setCopyFeedback({ message, isError });
    copyTimerRef.current = setTimeout(() => {
      copyTimerRef.current = null;
      setCopiedCellKey((prev) => (prev === cellKey ? null : prev));
      setCopyFeedback(null);
    }, COPY_FEEDBACK_MS);
  };

  const handleCopyCell = async (cellKey: string, copyValue: string) => {
    const ok = await copyTextToClipboard(copyValue);
    if (!ok) {
      showCopyFeedback('Copy failed', true, null);
      return;
    }
    showCopyFeedback('Copied cell value', false, cellKey);
  };

  const handleCopySelection = async (selectedText: string) => {
    const ok = await copyTextToClipboard(selectedText);
    showCopyFeedback(ok ? 'Copied selection' : 'Copy failed', !ok, null);
  };

  const openCellContextMenu = (
    x: number,
    y: number,
    rowIdx: number,
    colIdx: number,
    cellKey: string,
    copyValue: string
  ) => {
    setSelectedCoord({ rowIdx, colIdx });
    const selectedText = getSelectedTextInContainer(tableRef.current);
    const items: ContextMenuItem[] = [
      {
        id: 'copy',
        label: 'Copy',
        onSelect: () => {
          if (selectedText) {
            void handleCopySelection(selectedText);
          } else {
            void handleCopyCell(cellKey, copyValue);
          }
        }
      }
    ];
    contextMenuSeqRef.current += 1;
    setContextMenu({ x, y, items, openSeq: contextMenuSeqRef.current });
  };

  const moveFocusTo = (nextRow: number, nextCol: number) => {
    if (rows.length === 0 || columns.length === 0) return;
    const rowIdx = clampNumber(nextRow, 0, rows.length - 1);
    const colIdx = clampNumber(nextCol, 0, columns.length - 1);
    setSelectedCoord({ rowIdx, colIdx });
    const target = tableRef.current?.querySelector<HTMLTableCellElement>(
      `td[data-cell-coord="${rowIdx}:${colIdx}"]`
    );
    target?.focus();
  };

  const handleCellKeyDown = (
    e: KeyboardEvent<HTMLTableCellElement>,
    rowIdx: number,
    colIdx: number,
    cellKey: string,
    copyValue: string
  ) => {
    if (isContextMenuKey(e)) {
      e.preventDefault();
      const rect = e.currentTarget.getBoundingClientRect();
      openCellContextMenu(rect.left + 12, rect.bottom - 4, rowIdx, colIdx, cellKey, copyValue);
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c') {
      if (!hasNativeSelectionInside(e.currentTarget)) {
        e.preventDefault();
        void handleCopyCell(cellKey, copyValue);
      }
      return;
    }
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      moveFocusTo(rowIdx, colIdx + 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      moveFocusTo(rowIdx, colIdx - 1);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      moveFocusTo(rowIdx + 1, colIdx);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      moveFocusTo(rowIdx - 1, colIdx);
    } else if (e.key === 'Home') {
      e.preventDefault();
      moveFocusTo(rowIdx, 0);
    } else if (e.key === 'End') {
      e.preventDefault();
      moveFocusTo(rowIdx, columns.length - 1);
    }
  };

  const handleCellContextMenu = (
    e: ReactMouseEvent<HTMLTableCellElement>,
    rowIdx: number,
    colIdx: number,
    cellKey: string,
    copyValue: string
  ) => {
    e.preventDefault();
    openCellContextMenu(e.clientX, e.clientY, rowIdx, colIdx, cellKey, copyValue);
  };

  const tabStopCoord = selectedCoord ?? { rowIdx: 0, colIdx: 0 };

  return (
    <div className="d360-table-wrap">
      {result?.error ? (
        <div className="d360-results-error-wrap">
          <ErrorAlert variant="box" prefix="Query error: " message={result.error} />
        </div>
      ) : !result || columns.length === 0 ? (
        <div className="d360-empty">No rows to display yet.</div>
      ) : (
        <table
          ref={tableRef}
          className="d360-table"
          data-testid="d360-results-table"
          style={{ width: `${totalWidth}px` }}
        >
          <colgroup>
            {columns.map((col, idx) => (
              <col key={getColumnKey(col, idx)} style={{ width: `${resolvedWidths[idx]}px` }} />
            ))}
          </colgroup>
          <thead>
            <tr>
              {columns.map((col, idx) => {
                const colKey = getColumnKey(col, idx);
                const width = resolvedWidths[idx];
                return (
                  <th
                    key={colKey}
                    style={{ width: `${width}px` }}
                    title={col.type ? `${col.name} (${col.type})` : col.name}
                  >
                    <div className="d360-th-content">
                      <span>{col.name}</span>
                      {col.type && <span className="d360-th-type">{col.type}</span>}
                    </div>
                    <ColumnResizeHandle
                      columnName={col.name}
                      width={width}
                      onDelta={(deltaPx) => resizeColumn(colKey, width, deltaPx)}
                      onStep={(deltaPx) => resizeColumn(colKey, width, deltaPx)}
                      onAutoFit={() => autoFitColumn(col, idx)}
                    />
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, rowIdx) => (
              <tr key={rowIdx}>
                {columns.map((col, colIdx) => {
                  const colKey = getColumnKey(col, colIdx);
                  const cellKey = `${rowIdx}::${colKey}`;
                  const isSelected = selectedCoord?.rowIdx === rowIdx && selectedCoord?.colIdx === colIdx;
                  const isTabStop = tabStopCoord.rowIdx === rowIdx && tabStopCoord.colIdx === colIdx;

                  return (
                    <SqlResultCell
                      key={colKey}
                      rowIdx={rowIdx}
                      colIdx={colIdx}
                      columnName={col.name}
                      cell={row[colIdx]}
                      renderedText={renderedCellNodes ? renderedCellNodes[rowIdx]?.[colIdx] : undefined}
                      isSelected={isSelected}
                      isTabStop={isTabStop}
                      isCopied={copiedCellKey === cellKey}
                      onSelect={() => setSelectedCoord({ rowIdx, colIdx })}
                      onCopy={(copyValue) => void handleCopyCell(cellKey, copyValue)}
                      onKeyDown={(e, copyValue) => handleCellKeyDown(e, rowIdx, colIdx, cellKey, copyValue)}
                      onContextMenu={(e, copyValue) =>
                        handleCellContextMenu(e, rowIdx, colIdx, cellKey, copyValue)
                      }
                    />
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {!result?.error && result && columns.length > 0 && rows.length === 0 && result.status === 'FINISHED' && (
        <div className="d360-empty-rows">Query returned 0 rows.</div>
      )}
      {copyFeedback && (
        <div
          role="status"
          aria-live="polite"
          data-testid="d360-sql-copy-feedback"
          className={`d360-copy-toast${copyFeedback.isError ? ' d360-copy-toast-error' : ''}`}
        >
          {copyFeedback.message}
        </div>
      )}
      {contextMenu && (
        <ContextMenu
          key={contextMenu.openSeq}
          x={contextMenu.x}
          y={contextMenu.y}
          items={contextMenu.items}
          ariaLabel="SQL result cell actions"
          onClose={() => setContextMenu(null)}
        />
      )}
    </div>
  );
}
