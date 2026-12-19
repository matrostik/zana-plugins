import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { copyToClipboard } from './clipboard.ts';

export interface SelectionMenuState {
  x: number;
  y: number;
  text: string;
  openedByPointer?: boolean;
  sourceElement?: HTMLElement | null;
}

const MODIFIER_KEYS = new Set(['Shift', 'Control', 'Alt', 'Meta', 'AltGraph', 'CapsLock', 'NumLock', 'ScrollLock']);

interface SelectionSnapshot {
  kind: 'input' | 'dom' | 'none';
  element?: HTMLInputElement | HTMLTextAreaElement;
  start?: number | null;
  end?: number | null;
  anchorNode?: Node | null;
  anchorOffset?: number;
  focusNode?: Node | null;
  focusOffset?: number;
  text?: string;
}

function snapshotActiveSelection(): SelectionSnapshot {
  const active = typeof document !== 'undefined' ? document.activeElement : null;
  if (active instanceof HTMLTextAreaElement || active instanceof HTMLInputElement) {
    return { kind: 'input', element: active, start: active.selectionStart, end: active.selectionEnd };
  }
  if (typeof window === 'undefined' || typeof window.getSelection !== 'function') {
    return { kind: 'none' };
  }
  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0) return { kind: 'none' };
  return {
    kind: 'dom',
    anchorNode: sel.anchorNode,
    anchorOffset: sel.anchorOffset,
    focusNode: sel.focusNode,
    focusOffset: sel.focusOffset,
    text: sel.toString()
  };
}

function isSameSelectionSnapshot(a: SelectionSnapshot, b: SelectionSnapshot): boolean {
  if (a.kind !== b.kind) return false;
  if (a.kind === 'input') {
    return a.element === b.element && a.start === b.start && a.end === b.end;
  }
  if (a.kind === 'dom') {
    return (
      a.anchorNode === b.anchorNode &&
      a.anchorOffset === b.anchorOffset &&
      a.focusNode === b.focusNode &&
      a.focusOffset === b.focusOffset &&
      a.text === b.text
    );
  }
  return true;
}

function isPointerContextMenuEvent(e: React.MouseEvent<HTMLElement>): boolean {
  const native = e.nativeEvent as MouseEvent & { pointerType?: string };
  if (native.button === 2 || (native.buttons & 2) !== 0) return true;
  if (
    native.pointerType === 'mouse' ||
    native.pointerType === 'touch' ||
    native.pointerType === 'pen'
  ) {
    return true;
  }
  return false;
}

/**
 * Extracts the active selected text from either a form input/textarea or a DOM text container.
 * Returns an empty string when nothing is selected.
 */
export function getSelectedTextFromTarget(
  target: EventTarget | null,
  container?: HTMLElement | null
): string {
  if (target instanceof HTMLTextAreaElement || target instanceof HTMLInputElement) {
    const start = target.selectionStart ?? 0;
    const end = target.selectionEnd ?? 0;
    return start !== end ? target.value.slice(start, end) : '';
  }

  if (typeof window === 'undefined' || typeof window.getSelection !== 'function') {
    return '';
  }

  const selection = window.getSelection();
  if (!selection || selection.isCollapsed || selection.rangeCount === 0) {
    return '';
  }

  const text = selection.toString();
  if (!text) return '';

  if (container) {
    const anchorIn = selection.anchorNode ? container.contains(selection.anchorNode) : false;
    const focusIn = selection.focusNode ? container.contains(selection.focusNode) : false;
    if (!anchorIn && !focusIn) return '';
  }

  return text;
}

function isPointerMenuEntryKey(e: KeyboardEvent): boolean {
  return e.key === 'ArrowDown' || e.key === 'ArrowUp' || (e.key === 'Tab' && !e.shiftKey);
}

function shouldDismissPointerMenuOnKey(
  e: KeyboardEvent,
  focusInMenu: boolean,
  focusInSource: boolean
): boolean {
  if (focusInMenu) return false;
  if (MODIFIER_KEYS.has(e.key)) return false;
  if (focusInSource && isPointerMenuEntryKey(e)) return false;
  return true;
}

function attachPointerDismissListeners(
  initialSelection: SelectionSnapshot,
  isFocusInsideMenu: () => boolean,
  onDismiss: (restoreFocus?: boolean) => void
): () => void {
  const handleOutsideInput = () => {
    if (!isFocusInsideMenu()) onDismiss(false);
  };
  const handleSelectionChange = () => {
    if (isFocusInsideMenu()) return;
    // Ignore asynchronous selectionchange queued by the opening right-click itself (e.g. macOS).
    if (isSameSelectionSnapshot(initialSelection, snapshotActiveSelection())) return;
    onDismiss(false);
  };

  document.addEventListener('input', handleOutsideInput, true);
  document.addEventListener('selectionchange', handleSelectionChange);
  return () => {
    document.removeEventListener('input', handleOutsideInput, true);
    document.removeEventListener('selectionchange', handleSelectionChange);
  };
}

function attachMenuDismissListeners(
  menuRef: React.RefObject<HTMLDivElement | null>,
  onDismiss: (restoreFocus?: boolean) => void,
  openedByPointer: boolean,
  sourceElementRef?: React.RefObject<HTMLElement | null>
): () => void {
  const isFocusInsideMenu = () => Boolean(menuRef.current?.contains(document.activeElement));
  const isFocusInsideSource = () => Boolean(sourceElementRef?.current?.contains(document.activeElement));

  const handlePointerDown = (e: MouseEvent) => {
    if (menuRef.current && !menuRef.current.contains(e.target as Node)) onDismiss(false);
  };
  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onDismiss(true);
    } else if (openedByPointer && shouldDismissPointerMenuOnKey(e, isFocusInsideMenu(), isFocusInsideSource())) {
      onDismiss(false);
    }
  };
  const handleFocusIn = (e: FocusEvent) => {
    const target = e.target as Node | null;
    if (!target || menuRef.current?.contains(target) || sourceElementRef?.current?.contains(target)) return;
    onDismiss(false);
  };
  const handlePassiveDismiss = () => onDismiss(false);

  document.addEventListener('mousedown', handlePointerDown);
  document.addEventListener('keydown', handleKeyDown);
  document.addEventListener('focusin', handleFocusIn);
  window.addEventListener('scroll', handlePassiveDismiss, true);
  window.addEventListener('blur', handlePassiveDismiss);
  const detachPointer = openedByPointer
    ? attachPointerDismissListeners(snapshotActiveSelection(), isFocusInsideMenu, onDismiss)
    : undefined;

  return () => {
    document.removeEventListener('mousedown', handlePointerDown);
    document.removeEventListener('keydown', handleKeyDown);
    document.removeEventListener('focusin', handleFocusIn);
    window.removeEventListener('scroll', handlePassiveDismiss, true);
    window.removeEventListener('blur', handlePassiveDismiss);
    detachPointer?.();
  };
}

export function useMenuDismissListeners(
  isOpen: boolean,
  menuRef: React.RefObject<HTMLDivElement | null>,
  onDismiss: (restoreFocus?: boolean) => void,
  openedByPointer = false,
  sourceElementRef?: React.RefObject<HTMLElement | null>
): void {
  useEffect(() => {
    if (!isOpen) return;
    return attachMenuDismissListeners(menuRef, onDismiss, openedByPointer, sourceElementRef);
  }, [isOpen, menuRef, onDismiss, openedByPointer, sourceElementRef]);
}

function restoreElementFocus(el: HTMLElement | null): void {
  if (el && el.isConnected && typeof el.focus === 'function') {
    el.focus({ preventScroll: true });
  }
}

export function useSelectionContextMenu(options?: {
  onCopied?: () => void;
  onCopyFailed?: () => void;
}) {
  const [menu, setMenu] = useState<SelectionMenuState | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const triggerElementRef = useRef<HTMLElement | null>(null);
  const onCopiedRef = useRef(options?.onCopied);
  const onCopyFailedRef = useRef(options?.onCopyFailed);
  onCopiedRef.current = options?.onCopied;
  onCopyFailedRef.current = options?.onCopyFailed;

  const closeMenu = useCallback((restoreFocus = false) => {
    const trigger = triggerElementRef.current;
    triggerElementRef.current = null;
    setMenu(null);
    if (restoreFocus) restoreElementFocus(trigger);
  }, []);

  const handleContextMenu = useCallback((e: React.MouseEvent<HTMLElement>) => {
    const selected = getSelectedTextFromTarget(e.target, e.currentTarget);
    if (!selected) {
      triggerElementRef.current = null;
      setMenu(null);
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    const active = typeof document !== 'undefined' ? document.activeElement : null;
    const sourceElement =
      active instanceof HTMLElement && active !== document.body
        ? active
        : e.target instanceof HTMLElement
          ? e.target
          : e.currentTarget;
    triggerElementRef.current = sourceElement;
    setMenu({
      x: e.clientX,
      y: e.clientY,
      text: selected,
      openedByPointer: isPointerContextMenuEvent(e),
      sourceElement
    });
  }, []);

  const handleCopySelection = useCallback(async () => {
    if (!menu) return;
    const textToCopy = menu.text;
    closeMenu(true);
    const ok = await copyToClipboard(textToCopy);
    if (ok) onCopiedRef.current?.();
    else onCopyFailedRef.current?.();
  }, [closeMenu, menu]);

  useMenuDismissListeners(Boolean(menu), menuRef, closeMenu, Boolean(menu?.openedByPointer), triggerElementRef);

  return { menu, menuRef, closeMenu, handleContextMenu, handleCopySelection };
}

const MENU_VIEWPORT_MARGIN = 8;
const MENU_ESTIMATED_WIDTH = 156;
const MENU_ESTIMATED_HEIGHT = 44;
const DEFAULT_VIEWPORT_WIDTH = 1024;
const DEFAULT_VIEWPORT_HEIGHT = 768;

function getClampedMenuPosition(menu: SelectionMenuState): { left: number; top: number } {
  const viewportWidth =
    typeof window !== 'undefined' && window.innerWidth > 0 ? window.innerWidth : DEFAULT_VIEWPORT_WIDTH;
  const viewportHeight =
    typeof window !== 'undefined' && window.innerHeight > 0 ? window.innerHeight : DEFAULT_VIEWPORT_HEIGHT;
  return {
    left: Math.max(MENU_VIEWPORT_MARGIN, Math.min(menu.x, viewportWidth - MENU_ESTIMATED_WIDTH)),
    top: Math.max(MENU_VIEWPORT_MARGIN, Math.min(menu.y, viewportHeight - MENU_ESTIMATED_HEIGHT))
  };
}

function CopyMenuButton({
  buttonRef,
  onCopy
}: {
  buttonRef: React.RefObject<HTMLButtonElement | null>;
  onCopy: () => void;
}): React.ReactElement {
  return (
    <button
      ref={buttonRef}
      type="button"
      role="menuitem"
      className="ds-context-menu-item"
      onClick={onCopy}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M16 1H4a2 2 0 0 0-2 2v14h2V3h12V1Zm3 4H8a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2Zm0 16H8V7h11v14Z" />
      </svg>
      <span>Copy</span>
    </button>
  );
}

export function SelectionContextMenu({
  menu,
  menuRef,
  onCopy
}: {
  menu: SelectionMenuState | null;
  menuRef: React.RefObject<HTMLDivElement | null>;
  onCopy: () => void;
}): React.ReactNode {
  const copyButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!menu) return;
    if (!menu.openedByPointer) {
      copyButtonRef.current?.focus({ preventScroll: true });
      return;
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isPointerMenuEntryKey(e)) return;
      if (menuRef.current && menuRef.current.contains(document.activeElement)) return;
      if (!menu.sourceElement || !menu.sourceElement.contains(document.activeElement)) return;
      e.preventDefault();
      copyButtonRef.current?.focus({ preventScroll: true });
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [menu, menuRef]);

  if (!menu) return null;

  const { left, top } = getClampedMenuPosition(menu);
  const menuNode = (
    <div
      ref={menuRef}
      className="ds-context-menu"
      role="menu"
      aria-label="Selection actions"
      style={{ left, top }}
      onMouseDown={(e) => e.preventDefault()}
    >
      <CopyMenuButton buttonRef={copyButtonRef} onCopy={onCopy} />
    </div>
  );

  if (typeof createPortal === 'function' && typeof document !== 'undefined' && document.body) {
    return createPortal(menuNode, document.body);
  }
  return menuNode;
}
