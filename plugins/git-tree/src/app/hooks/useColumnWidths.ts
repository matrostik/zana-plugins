import { useCallback, useEffect, useRef, useState, type MouseEvent as ReactMouseEvent } from 'react';
import type { GitGraphColumnWidths } from '../../server/types.js';
import {
  COLUMN_WIDTH_LIMITS,
  DEFAULT_COLUMN_WIDTHS,
  clamp,
  type ColumnName
} from '../../shared/settings.js';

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
  const isResizingRef = useRef(false);
  const descriptionRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isResizingRef.current) setWidths({ ...DEFAULT_COLUMN_WIDTHS, ...saved });
  }, [saved]);

  const startResize = useCallback(
    (e: ReactMouseEvent, column: ColumnName) => {
      e.preventDefault();
      e.stopPropagation();
      isResizingRef.current = true;
      setActiveColumn(column);
      const startX = e.clientX;
      const startWidth =
        widthsRef.current[column] ??
        descriptionRef.current?.getBoundingClientRect().width ??
        FALLBACK_DESCRIPTION_WIDTH;
      let latestWidth = startWidth;
      const { userSelect, cursor } = document.body.style;
      document.body.style.userSelect = 'none';
      document.body.style.cursor = 'col-resize';

      const onMove = (move: MouseEvent) => {
        latestWidth = clamp(
          Math.round(startWidth + move.clientX - startX),
          COLUMN_WIDTH_LIMITS[column]
        );
        setWidths((prev) => ({ ...prev, [column]: latestWidth }));
      };
      const onUp = () => {
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('mouseup', onUp);
        document.body.style.userSelect = userSelect;
        document.body.style.cursor = cursor;
        isResizingRef.current = false;
        setActiveColumn(null);
        onSave({ ...widthsRef.current, [column]: latestWidth });
      };
      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', onUp);
    },
    [onSave]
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
