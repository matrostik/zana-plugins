import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent
} from 'react';
import { clampNumber } from './ui-utils.ts';

export interface DragDeltaOptions {
  stopPropagation?: boolean;
}

export interface DragDeltaHandlers {
  dragging: boolean;
  onPointerDown: (e: PointerEvent<HTMLDivElement>) => void;
  onMouseDown: (e: MouseEvent<HTMLDivElement>) => void;
}

function trySetPointerCapture(el: HTMLDivElement, pointerId: number | undefined): void {
  if (pointerId === undefined || typeof el.setPointerCapture !== 'function') return;
  try {
    el.setPointerCapture(pointerId);
  } catch {
    // Ignore if capture is unsupported in the current environment.
  }
}

function tryReleasePointerCapture(el: HTMLDivElement, pointerId: number | undefined): void {
  if (pointerId === undefined || typeof el.releasePointerCapture !== 'function') return;
  try {
    el.releasePointerCapture(pointerId);
  } catch {
    // Ignore if already released.
  }
}

/**
 * Shared pointer/mouse drag lifecycle hook for vertical or horizontal resize handles.
 * Handles pointer capture, mouse fallback, document cursor/user-select locking, and cleanup.
 */
export function useDragDelta(
  orientation: 'vertical' | 'horizontal',
  onDelta: (deltaPx: number) => void,
  options: DragDeltaOptions = {}
): DragDeltaHandlers {
  const [dragging, setDragging] = useState(false);
  const onDeltaRef = useRef(onDelta);
  onDeltaRef.current = onDelta;
  const activeCleanupRef = useRef<(() => void) | null>(null);

  const isVertical = orientation === 'vertical';
  const stopPropagation = Boolean(options.stopPropagation);

  const beginDrag = useCallback(
    (el: HTMLDivElement, startPos: number, mode: 'pointer' | 'mouse', pointerId?: number) => {
      if (!Number.isFinite(startPos)) return;
      activeCleanupRef.current?.();

      const ownerDoc = el.ownerDocument;
      const ownerWin = ownerDoc.defaultView ?? window;
      let lastPos = startPos;
      setDragging(true);

      const prevCursor = ownerDoc.body.style.cursor;
      const prevSelect = ownerDoc.body.style.userSelect;
      ownerDoc.body.style.cursor = isVertical ? 'col-resize' : 'row-resize';
      ownerDoc.body.style.userSelect = 'none';

      if (mode === 'pointer') {
        trySetPointerCapture(el, pointerId);
      }

      const handleMove = (moveEvent: globalThis.MouseEvent | globalThis.PointerEvent) => {
        const nextPos = isVertical ? moveEvent.clientX : moveEvent.clientY;
        if (!Number.isFinite(nextPos)) return;
        const delta = nextPos - lastPos;
        if (delta !== 0) {
          lastPos = nextPos;
          onDeltaRef.current(delta);
        }
      };

      const moveEvents: ReadonlyArray<'pointermove' | 'mousemove'> = mode === 'pointer' ? ['pointermove'] : ['mousemove'];
      const endEvents: ReadonlyArray<'pointerup' | 'pointercancel' | 'mouseup'> =
        mode === 'pointer' ? ['pointerup', 'pointercancel'] : ['mouseup'];

      const finishDrag = () => {
        activeCleanupRef.current = null;
        setDragging(false);
        ownerDoc.body.style.cursor = prevCursor;
        ownerDoc.body.style.userSelect = prevSelect;
        for (const ev of moveEvents) ownerWin.removeEventListener(ev, handleMove);
        for (const ev of endEvents) ownerWin.removeEventListener(ev, finishDrag);
        if (mode === 'pointer') {
          tryReleasePointerCapture(el, pointerId);
        }
      };

      activeCleanupRef.current = finishDrag;
      for (const ev of moveEvents) ownerWin.addEventListener(ev, handleMove);
      for (const ev of endEvents) ownerWin.addEventListener(ev, finishDrag);
    },
    [isVertical]
  );

  const onPointerDown = useCallback(
    (e: PointerEvent<HTMLDivElement>) => {
      if (e.button !== 0) return;
      e.preventDefault();
      if (stopPropagation) e.stopPropagation();
      beginDrag(e.currentTarget, isVertical ? e.clientX : e.clientY, 'pointer', e.pointerId);
    },
    [beginDrag, isVertical, stopPropagation]
  );

  const onMouseDown = useCallback(
    (e: MouseEvent<HTMLDivElement>) => {
      if (e.button !== 0 || activeCleanupRef.current) return;
      e.preventDefault();
      if (stopPropagation) e.stopPropagation();
      beginDrag(e.currentTarget, isVertical ? e.clientX : e.clientY, 'mouse');
    },
    [beginDrag, isVertical, stopPropagation]
  );

  useEffect(() => {
    return () => {
      activeCleanupRef.current?.();
    };
  }, []);

  return { dragging, onPointerDown, onMouseDown };
}

export interface ResizeHandleProps {
  orientation: 'vertical' | 'horizontal';
  ariaLabel: string;
  valueNow: number;
  valueMin: number;
  valueMax: number;
  step?: number;
  onDelta: (deltaPx: number) => void;
  onStep: (deltaValue: number) => void;
  onReset: () => void;
}

/**
 * Accessible drag + keyboard splitter handle for resizing panes horizontally or vertically.
 * Supports Pointer Events (with pointer capture for smooth dragging across CodeMirror/tables)
 * as well as Mouse Events fallback and detached-window ownerDocument support.
 */
export function ResizeHandle({
  orientation,
  ariaLabel,
  valueNow,
  valueMin,
  valueMax,
  step = 16,
  onDelta,
  onStep,
  onReset
}: ResizeHandleProps) {
  const isVertical = orientation === 'vertical';
  const { dragging, onPointerDown, onMouseDown } = useDragDelta(orientation, onDelta);

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (isVertical) {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        onStep(-step);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        onStep(step);
      }
    } else {
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        onStep(-step);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        onStep(step);
      }
    }
    if (e.key === 'Home') {
      e.preventDefault();
      onReset();
    }
  };

  return (
    <div
      role="separator"
      tabIndex={0}
      aria-orientation={orientation}
      aria-label={ariaLabel}
      aria-valuenow={Math.round(clampNumber(valueNow, valueMin, valueMax))}
      aria-valuemin={valueMin}
      aria-valuemax={valueMax}
      title={`${ariaLabel} (drag or use arrow keys; double-click to reset)`}
      className={`${isVertical ? 'd360-resizer-v' : 'd360-resizer-h'}${dragging ? ' dragging' : ''}`}
      onPointerDown={onPointerDown}
      onMouseDown={onMouseDown}
      onDoubleClick={onReset}
      onKeyDown={handleKeyDown}
    >
      <span className="d360-resizer-grip" aria-hidden="true" />
    </div>
  );
}
