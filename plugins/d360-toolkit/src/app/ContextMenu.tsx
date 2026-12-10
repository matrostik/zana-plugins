import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type RefObject
} from 'react';

const VIEWPORT_MARGIN_PX = 8;
const DEFAULT_MENU_WIDTH_PX = 196;
const DEFAULT_MENU_HEIGHT_PX = 140;
const PROGRAMMATIC_SCROLL_GRACE_MS = 60;

let suppressScrollDismissUntil = 0;

/**
 * Runs a programmatic scroll (such as search scrollIntoView) without dismissing an open context menu.
 */
export function runWithSuppressedMenuScroll(action: () => void): void {
  suppressScrollDismissUntil = Date.now() + PROGRAMMATIC_SCROLL_GRACE_MS;
  action();
}

export interface ContextMenuItem {
  id: string;
  label: string;
  onSelect: () => void;
}

export interface ContextMenuProps {
  x: number;
  y: number;
  items: readonly ContextMenuItem[];
  ariaLabel?: string;
  onClose: () => void;
}

/**
 * Returns the active browser text selection if it starts and ends inside `container`.
 */
export function getSelectedTextInContainer(container: HTMLElement | null): string {
  if (!container || typeof window === 'undefined' || typeof window.getSelection !== 'function') {
    return '';
  }
  const selection = window.getSelection();
  if (!selection || selection.isCollapsed) return '';
  const text = selection.toString();
  if (!text) return '';
  const { anchorNode, focusNode } = selection;
  if (!anchorNode || !container.contains(anchorNode)) return '';
  if (focusNode && !container.contains(focusNode)) return '';
  return text;
}

function clampPosition(x: number, y: number, width: number, height: number): { left: number; top: number } {
  if (typeof window === 'undefined') return { left: x, top: y };
  const maxLeft = Math.max(VIEWPORT_MARGIN_PX, window.innerWidth - width - VIEWPORT_MARGIN_PX);
  const maxTop = Math.max(VIEWPORT_MARGIN_PX, window.innerHeight - height - VIEWPORT_MARGIN_PX);
  return {
    left: Math.min(Math.max(VIEWPORT_MARGIN_PX, x), maxLeft),
    top: Math.min(Math.max(VIEWPORT_MARGIN_PX, y), maxTop)
  };
}

function useClampedMenuPosition(
  menuRef: RefObject<HTMLDivElement | null>,
  x: number,
  y: number,
  itemCount: number
): { left: number; top: number } {
  const [pos, setPos] = useState(() => clampPosition(x, y, DEFAULT_MENU_WIDTH_PX, DEFAULT_MENU_HEIGHT_PX));

  useLayoutEffect(() => {
    const rect = menuRef.current?.getBoundingClientRect();
    const width = rect && rect.width > 0 ? rect.width : DEFAULT_MENU_WIDTH_PX;
    const height = rect && rect.height > 0 ? rect.height : DEFAULT_MENU_HEIGHT_PX;
    setPos(clampPosition(x, y, width, height));
  }, [menuRef, x, y, itemCount]);

  return pos;
}

function useContextMenuDismissal(
  menuRef: RefObject<HTMLDivElement | null>,
  onDismiss: (restoreFocus: boolean) => void
): void {
  useEffect(() => {
    const handlePointerDown = (e: MouseEvent) => {
      if (menuRef.current && e.target instanceof Node && menuRef.current.contains(e.target)) return;
      onDismiss(false);
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onDismiss(true);
      }
    };
    const handleScroll = () => {
      if (Date.now() <= suppressScrollDismissUntil) return;
      onDismiss(false);
    };
    const handleBlur = () => onDismiss(false);

    document.addEventListener('mousedown', handlePointerDown, true);
    document.addEventListener('keydown', handleKeyDown, true);
    window.addEventListener('blur', handleBlur);
    window.addEventListener('scroll', handleScroll, true);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown, true);
      document.removeEventListener('keydown', handleKeyDown, true);
      window.removeEventListener('blur', handleBlur);
      window.removeEventListener('scroll', handleScroll, true);
    };
  }, [menuRef, onDismiss]);
}

/** True for the keyboard gestures that open a context menu (the Menu key or Shift+F10). */
export function isContextMenuKey(e: { key: string; shiftKey: boolean }): boolean {
  return e.key === 'ContextMenu' || (e.shiftKey && e.key === 'F10');
}

function resolveMenuNavigationIndex(key: string, itemCount: number, currentIndex: number): number | null {
  if (itemCount === 0) return null;
  if (key === 'Home') return 0;
  if (key === 'End') return itemCount - 1;
  if (key === 'ArrowDown') return currentIndex < 0 ? 0 : (currentIndex + 1) % itemCount;
  if (key === 'ArrowUp') return currentIndex < 0 ? 0 : (currentIndex - 1 + itemCount) % itemCount;
  return null;
}

/**
 * Roving focus, activation and focus restoration for an open menu. Captures the element that was
 * focused when the menu opened so closing via keyboard (Escape, Tab, activation) returns focus there.
 */
function useMenuKeyboard(
  menuRef: RefObject<HTMLDivElement | null>,
  items: readonly ContextMenuItem[],
  onClose: () => void
) {
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const previousFocusRef = useRef<HTMLElement | null>(
    typeof document !== 'undefined' && document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null
  );
  const [activeIndex, setActiveIndex] = useState<number>(items.length > 0 ? 0 : -1);

  const closeMenu = useCallback(
    (restoreFocus: boolean) => {
      onClose();
      if (restoreFocus && previousFocusRef.current?.isConnected) {
        previousFocusRef.current.focus({ preventScroll: true });
      }
    },
    [onClose]
  );

  useContextMenuDismissal(menuRef, closeMenu);

  useEffect(() => {
    const target = activeIndex >= 0 ? itemRefs.current[activeIndex] : null;
    (target ?? menuRef.current)?.focus({ preventScroll: true });
  }, [menuRef, activeIndex, items.length]);

  const activateItem = (item: ContextMenuItem | undefined) => {
    if (!item) return;
    closeMenu(true);
    item.onSelect();
  };

  const handleMenuKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    const nextIdx = resolveMenuNavigationIndex(e.key, items.length, activeIndex);
    if (nextIdx !== null) {
      e.preventDefault();
      setActiveIndex(nextIdx);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      activateItem(items[activeIndex]);
    } else if (e.key === 'Tab') {
      // ARIA menu pattern: Tab leaves the menu, so close it instead of leaving it floating.
      e.preventDefault();
      closeMenu(true);
    }
  };

  return { itemRefs, activeIndex, setActiveIndex, activateItem, handleMenuKeyDown };
}

function ContextMenuItemButton({
  item,
  active,
  buttonRef,
  onActivate,
  onHighlight
}: {
  item: ContextMenuItem;
  active: boolean;
  buttonRef: (el: HTMLButtonElement | null) => void;
  onActivate: () => void;
  onHighlight: () => void;
}) {
  return (
    <button
      ref={buttonRef}
      type="button"
      role="menuitem"
      tabIndex={active ? 0 : -1}
      className={`d360-context-menu-item${active ? ' active' : ''}`}
      onFocus={onHighlight}
      onMouseEnter={onHighlight}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onActivate}
    >
      <span>{item.label}</span>
    </button>
  );
}

/**
 * Lightweight, accessible floating context menu with roving keyboard focus and focus restoration.
 */
export function ContextMenu({ x, y, items, ariaLabel = 'Context menu', onClose }: ContextMenuProps) {
  const menuRef = useRef<HTMLDivElement | null>(null);
  const pos = useClampedMenuPosition(menuRef, x, y, items.length);
  const { itemRefs, activeIndex, setActiveIndex, activateItem, handleMenuKeyDown } = useMenuKeyboard(
    menuRef,
    items,
    onClose
  );

  if (items.length === 0) return null;

  return (
    <div
      ref={menuRef}
      role="menu"
      tabIndex={-1}
      aria-label={ariaLabel}
      className="d360-context-menu"
      data-testid="d360-context-menu"
      style={{ left: `${pos.left}px`, top: `${pos.top}px` }}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={handleMenuKeyDown}
    >
      {items.map((item, idx) => (
        <ContextMenuItemButton
          key={item.id}
          item={item}
          active={idx === activeIndex}
          buttonRef={(el) => {
            itemRefs.current[idx] = el;
          }}
          onActivate={() => activateItem(item)}
          onHighlight={() => setActiveIndex(idx)}
        />
      ))}
    </div>
  );
}
