import { useCallback, useEffect, useRef, useState, type MouseEvent as ReactMouseEvent } from 'react';
import type { GitGraphColumnWidths } from '../../server/types.js';
import {
  COLUMN_WIDTH_LIMITS,
  DEFAULT_COLUMN_WIDTHS,
  type ColumnName
} from '../../shared/settings.js';
import { useDragResize } from './useDragResize.js';

/** Used only when the auto-fitted description column cannot be measured. */
const FALLBACK_DESCRIPTION_WIDTH = 260;

export type ColumnWidths = ReturnType<typeof useColumnWidths>;

/** Column widths that follow the pointer while dragging and are saved when it is released. */
export function useColumnWidths(
  saved: GitGraphColumnWidths | undefined,
  onSave: (widths: GitGraphColumnWidths) => void
) {
  const [widths, setWidths] = useState<GitGraphColumnWidths>({ ...DEFAULT_COLUMN_WIDTHS, ...saved });
  const [activeColumn, setActiveColumn] = useState<ColumnName | null>(null);
  const widthsRef = useRef(widths);
  widthsRef.current = widths;
  const startDrag = useDragResize();
  const isResizingRef = useRef(false);
  const descriptionRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isResizingRef.current) setWidths({ ...DEFAULT_COLUMN_WIDTHS, ...saved });
  }, [saved]);

  const startResize = useCallback(
    (e: ReactMouseEvent, column: ColumnName) => {
      e.stopPropagation();
      isResizingRef.current = true;
      setActiveColumn(column);
      startDrag(e, {
        axis: 'x',
        edge: 'end',
        startSize:
          widthsRef.current[column] ??
          descriptionRef.current?.getBoundingClientRect().width ??
          FALLBACK_DESCRIPTION_WIDTH,
        limits: () => COLUMN_WIDTH_LIMITS[column],
        onResize: (width) => setWidths((prev) => ({ ...prev, [column]: width })),
        onEnd: (width) => {
          isResizingRef.current = false;
          setActiveColumn(null);
          onSave({ ...widthsRef.current, [column]: width });
        }
      });
    },
    [startDrag, onSave]
  );

  /** Restores a column's default; the description goes back to filling the free space. */
  const resetColumn = useCallback(
    (column: ColumnName) => {
      const { description, ...fixed } = widthsRef.current;
      const next =
        column === 'description'
          ? fixed
          : { ...widthsRef.current, [column]: DEFAULT_COLUMN_WIDTHS[column] };
      setWidths(next);
      onSave(next);
    },
    [onSave]
  );

  return { widths, activeColumn, descriptionRef, startResize, resetColumn };
}
