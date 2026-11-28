import { useEffect, useMemo, useState, type KeyboardEvent } from 'react';
import type { SqlExecutionResult } from '../shared/types.ts';
import { ErrorAlert } from './ErrorAlert.tsx';
import { useDragDelta } from './ResizeHandle.tsx';
import { clampNumber } from './ui-utils.ts';

type SqlColumn = SqlExecutionResult['columns'][number];

const ID_COLUMN_HINT = /(^id$|_id__c$|individualid|ssot__id__c)/i;
export const MIN_RESULT_COL_WIDTH = 64;
export const MAX_RESULT_COL_WIDTH = 1200;
const INITIAL_MAX_COL_WIDTH = 320;
const AUTOFIT_MAX_COL_WIDTH = 900;
const CHAR_WIDTH_PX = 7.6;
const CELL_PADDING_PX = 28;
const SAMPLE_ROW_LIMIT = 40;

export interface SqlResultsTableProps {
  result: SqlExecutionResult | null;
  onInspectIdInGraph: (id: string) => void;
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
 * Paginated SQL results table with draggable, keyboard-accessible, auto-fitting resizable columns.
 */
export function SqlResultsTable({ result, onInspectIdInGraph }: SqlResultsTableProps) {
  const columns = result?.columns ?? [];
  const rows = result?.rows ?? [];

  const columnSignature = useMemo(
    () => columns.map((c, idx) => `${getColumnKey(c, idx)}:${c.type}`).join('|'),
    [columns]
  );

  const [colWidths, setColWidths] = useState<Record<string, number>>({});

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
                  const cell = row[colIdx];
                  if (cell === null || cell === undefined) {
                    return (
                      <td key={colKey} style={{ opacity: 0.5, fontStyle: 'italic' }}>
                        null
                      </td>
                    );
                  }
                  const text = formatCellText(cell);
                  const isIdCol = ID_COLUMN_HINT.test(col.name) && text.length > 0 && text.length <= 128;
                  return (
                    <td key={colKey} title={text}>
                      {isIdCol ? (
                        <button
                          className="d360-link-btn"
                          title="Inspect this ID in Data Graph Explorer"
                          onClick={() => onInspectIdInGraph(text)}
                        >
                          {text}
                        </button>
                      ) : (
                        text
                      )}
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
