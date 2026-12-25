import { useCallback, useEffect, useRef, type MouseEvent as ReactMouseEvent } from 'react';
import { clamp } from '../../shared/settings.js';

export interface DragResizeOptions {
  axis: 'x' | 'y';
  startSize: number;
  /** Which edge is dragged. Pulling a `start` edge (left or top) outwards moves it backwards. */
  edge: 'start' | 'end';
  /** Read on every move, because the available space can change during a drag. */
  limits: () => { min: number; max: number };
  onResize: (size: number) => void;
  /** Called with the final size on release; not called if the drag is interrupted. */
  onEnd: (size: number) => void;
}

export type StartDrag = (event: ReactMouseEvent, options: DragResizeOptions) => void;

/**
 * Returns a function that starts resizing from a mouse-down. Listeners and the page cursor are
 * restored on release, and also when the component unmounts during a drag.
 */
export function useDragResize(): StartDrag {
  const stopRef = useRef<(() => void) | null>(null);
  useEffect(() => () => stopRef.current?.(), []);

  return useCallback((event, options) => {
    const { axis, startSize, edge, limits, onResize, onEnd } = options;
    event.preventDefault();
    stopRef.current?.();

    const pointer = (e: { clientX: number; clientY: number }) =>
      axis === 'x' ? e.clientX : e.clientY;
    const start = pointer(event);
    const direction = edge === 'end' ? 1 : -1;
    let size = startSize;

    const { cursor, userSelect } = document.body.style;
    document.body.style.cursor = axis === 'x' ? 'col-resize' : 'row-resize';
    document.body.style.userSelect = 'none';

    const onMouseMove = (move: MouseEvent) => {
      size = clamp(Math.round(startSize + direction * (pointer(move) - start)), limits());
      onResize(size);
    };
    const stop = () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      document.body.style.cursor = cursor;
      document.body.style.userSelect = userSelect;
      stopRef.current = null;
    };
    const onMouseUp = () => {
      stop();
      onEnd(size);
    };

    stopRef.current = stop;
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  }, []);
}
