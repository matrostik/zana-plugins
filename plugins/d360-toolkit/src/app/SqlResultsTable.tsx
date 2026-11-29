import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import type { SqlExecutionResult } from '../shared/types.ts';
import { ErrorAlert } from './ErrorAlert.tsx';
import { useDragDelta } from './ResizeHandle.tsx';
import { clampNumber, copyTextToClipboard } from './ui-utils.ts';

type SqlColumn = SqlExecutionResult['columns'][number];

export const MIN_RESULT_COL_WIDTH = 64;
export const MAX_RESULT_COL_WIDTH = 1200;
const INITIAL_MAX_COL_WIDTH = 320;
const AUTOFIT_MAX_COL_WIDTH = 900;
const CHAR_WIDTH_PX = 7.6;
const CELL_PADDING_PX = 28;
const SAMPLE_ROW_LIMIT = 40;
const COPY_FEEDBACK_MS = 1400;

export interface SqlResultsTableProps {
  result: SqlExecutionResult | null;
}

function getColumnKey(col: SqlColumn, index: number): string {
  return `${col.name}::${index}`;
}

function formatCellText(cell: unknown): string {
  if (cell === null || cell === undefined) return 'null';
  return typeof cell === 'object' ? JSON.stringify(cell) : String(cell);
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

/**
 * Paginated SQL results table with draggable, keyboard-accessible, auto-fitting resizable columns
 * and selectable, copyable cell values (no auto-navigation links).
 */
export function SqlResultsTable({ result }: SqlResultsTableProps) {
  const columns = result?.columns ?? [];
  const rows = result?.rows ?? [];

  const columnSignature = useMemo(
    () => columns.map((c, idx) => `${getColumnKey(c, idx)}:${c.type}`).join('|'),
    [columns]
  );

  const [colWidths, setColWidths] = useState<Record<string, number>>({});
  const [selectedCellKey, setSelectedCellKey] = useState<string | null>(null);
  const [copiedCellKey, setCopiedCellKey] = useState<string | null>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setSelectedCellKey(null);
    setCopiedCellKey(null);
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

  const handleCopyCell = async (cellKey: string, text: string) => {
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    const ok = await copyTextToClipboard(text);
    if (!ok) return;
    setCopiedCellKey(cellKey);
    copyTimerRef.current = setTimeout(() => {
      copyTimerRef.current = null;
      setCopiedCellKey((prev) => (prev === cellKey ? null : prev));
    }, COPY_FEEDBACK_MS);
  };

  const handleCellKeyDown = (e: KeyboardEvent<HTMLTableCellElement>, cellKey: string, text: string) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c') {
      const nativeSelection = typeof window !== 'undefined' ? window.getSelection()?.toString() : '';
      if (!nativeSelection) {
        e.preventDefault();
        void handleCopyCell(cellKey, text);
      }
    }
  };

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
                  const cell = row[colIdx];
                  const isNull = cell === null || cell === undefined;
                  const text = formatCellText(cell);
                  const isSelected = selectedCellKey === cellKey;
                  const isCopied = copiedCellKey === cellKey;

                  return (
                    <td
                      key={colKey}
                      tabIndex={0}
                      title={text}
                      className={isSelected ? 'd360-td-selected' : undefined}
                      onClick={() => setSelectedCellKey(cellKey)}
                      onFocus={() => setSelectedCellKey(cellKey)}
                      onKeyDown={(e) => handleCellKeyDown(e, cellKey, text)}
                    >
                      <div className="d360-cell-content">
                        <span className={`d360-cell-text${isNull ? ' d360-cell-null' : ''}`}>{text}</span>
                        <button
                          type="button"
                          className={`d360-cell-copy-btn${isCopied ? ' copied' : ''}`}
                          aria-label={`Copy ${col.name} value`}
                          title={isCopied ? 'Copied!' : 'Copy cell value'}
                          data-copied={isCopied ? 'true' : undefined}
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedCellKey(cellKey);
                            void handleCopyCell(cellKey, text);
                          }}
                        >
                          {isCopied ? (
                            <svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                              <path
                                d="M3.5 8.5L6.5 11.5L12.5 4.5"
                                stroke="currentColor"
                                strokeWidth="1.8"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            </svg>
                          ) : (
                            <svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                              <rect
                                x="5.5"
                                y="5.5"
                                width="7.5"
                                height="8.5"
                                rx="1.5"
                                stroke="currentColor"
                                strokeWidth="1.4"
                              />
                              <path
                                d="M10.5 5.5V3.5C10.5 2.67 9.83 2 9 2H4C3.17 2 2.5 2.67 2.5 3.5V9.5C2.5 10.33 3.17 11 4 11H5.5"
                                stroke="currentColor"
                                strokeWidth="1.4"
                                strokeLinecap="round"
                              />
                            </svg>
                          )}
                        </button>
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
