// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { SelectionContextMenu, useSelectionContextMenu } from '../app/SelectionContextMenu.tsx';
import { HISTORY_VIEW_STYLES } from '../app/HistoryView.tsx';
import { DRAFT_STUDIO_STYLES, SELECTION_CONTEXT_MENU_STYLES } from '../app/studioStyles.ts';

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

function TestHarness({
  onCopied,
  onCopyFailed
}: {
  onCopied?: () => void;
  onCopyFailed?: () => void;
}) {
  const selectionMenu = useSelectionContextMenu({ onCopied, onCopyFailed });
  return (
    <div className="ds-container" data-testid="contained-parent">
      <button type="button">Before</button>
      <textarea
        aria-label="Contained input"
        defaultValue="Hello portal world"
        onContextMenu={selectionMenu.handleContextMenu}
      />
      <button type="button">After</button>
      <SelectionContextMenu
        menu={selectionMenu.menu}
        menuRef={selectionMenu.menuRef}
        onCopy={() => void selectionMenu.handleCopySelection()}
      />
    </div>
  );
}

describe('SelectionContextMenu', () => {
  it('portals the menu to document.body outside .ds-container and dismisses on blur, scroll, and outside mousedown', async () => {
    render(<TestHarness />);

    const input = screen.getByLabelText('Contained input') as HTMLTextAreaElement;
    input.setSelectionRange(6, 12);
    fireEvent.contextMenu(input, { clientX: 120, clientY: 160 });

    const menu = screen.getByRole('menu', { name: /selection actions/i });
    const containedParent = screen.getByTestId('contained-parent');
    expect(menu.parentElement).toBe(document.body);
    expect(containedParent.contains(menu)).toBe(false);

    // Inside mousedown does not dismiss
    fireEvent.mouseDown(menu);
    expect(screen.getByRole('menu', { name: /selection actions/i })).toBeTruthy();

    // Outside mousedown dismisses
    fireEvent.mouseDown(containedParent);
    expect(screen.queryByRole('menu', { name: /selection actions/i })).toBeNull();

    // Reopen and dismiss on window scroll
    fireEvent.contextMenu(input, { clientX: 120, clientY: 160 });
    expect(screen.getByRole('menu', { name: /selection actions/i })).toBeTruthy();
    fireEvent(window, new Event('scroll'));
    expect(screen.queryByRole('menu', { name: /selection actions/i })).toBeNull();

    // Reopen and dismiss on window blur
    fireEvent.contextMenu(input, { clientX: 120, clientY: 160 });
    expect(screen.getByRole('menu', { name: /selection actions/i })).toBeTruthy();
    fireEvent(window, new Event('blur'));
    expect(screen.queryByRole('menu', { name: /selection actions/i })).toBeNull();
  });

  it('keeps focus and selection highlight on the source element when opened by right-click and moves focus on ArrowDown/Tab', async () => {
    const mockClipboard = { writeText: vi.fn().mockResolvedValue(undefined) };
    Object.defineProperty(navigator, 'clipboard', {
      value: mockClipboard,
      writable: true,
      configurable: true
    });

    render(<TestHarness />);
    const input = screen.getByLabelText('Contained input') as HTMLTextAreaElement;
    input.focus();
    input.setSelectionRange(6, 12);

    fireEvent.contextMenu(input, { button: 2, clientX: 80, clientY: 80 });
    const copyItem = screen.getByRole('menuitem', { name: /copy/i });
    expect(document.activeElement).toBe(input);
    expect(input.selectionStart).toBe(6);
    expect(input.selectionEnd).toBe(12);

    // ArrowDown moves focus into the menu for keyboard users
    fireEvent.keyDown(document, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(copyItem);

    // Escape closes and restores focus to input
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('menu', { name: /selection actions/i })).toBeNull();
    expect(document.activeElement).toBe(input);

    // Reopen with pointer event (e.g. macOS Ctrl+click / PointerEvent mouse) and click Copy
    const pointerCtx = new MouseEvent('contextmenu', {
      bubbles: true,
      cancelable: true,
      clientX: 80,
      clientY: 80,
      button: 0
    });
    Object.defineProperty(pointerCtx, 'pointerType', { value: 'mouse' });
    await act(async () => {
      input.dispatchEvent(pointerCtx);
    });
    expect(document.activeElement).toBe(input);

    await act(async () => {
      fireEvent.mouseDown(screen.getByRole('menuitem', { name: /copy/i }));
      fireEvent.click(screen.getByRole('menuitem', { name: /copy/i }));
    });
    expect(mockClipboard.writeText).toHaveBeenCalledWith('portal');
    expect(document.activeElement).toBe(input);
    expect(input.selectionStart).toBe(6);
    expect(input.selectionEnd).toBe(12);
  });

  it('limits pointer-menu Tab entry to the source element, dismisses on focus leave, and allows forward and reverse Tab navigation', () => {
    render(<TestHarness />);
    const input = screen.getByLabelText('Contained input') as HTMLTextAreaElement;
    const beforeBtn = screen.getByRole('button', { name: 'Before' });
    const afterBtn = screen.getByRole('button', { name: 'After' });

    const reopenByPointer = () => {
      input.focus();
      input.setSelectionRange(6, 12);
      fireEvent.contextMenu(input, { button: 2, clientX: 80, clientY: 80 });
      expect(screen.getByRole('menu', { name: /selection actions/i })).toBeTruthy();
    };

    // Forward Tab from source element enters Copy
    reopenByPointer();
    const copyItem = screen.getByRole('menuitem', { name: /copy/i });
    const forwardTab = fireEvent.keyDown(input, { key: 'Tab', shiftKey: false });
    expect(forwardTab).toBe(false); // prevented to move focus into Copy
    expect(document.activeElement).toBe(copyItem);

    // Moving focus to another control dismisses the menu; next Tab is NOT redirected back to Copy
    act(() => {
      afterBtn.focus();
    });
    expect(screen.queryByRole('menu', { name: /selection actions/i })).toBeNull();
    const nextTab = fireEvent.keyDown(afterBtn, { key: 'Tab', shiftKey: false });
    expect(nextTab).toBe(true);
    expect(document.activeElement).toBe(afterBtn);

    // Reverse Shift+Tab from source element is NOT intercepted into Copy and dismisses the menu
    reopenByPointer();
    const reverseTab = fireEvent.keyDown(input, { key: 'Tab', shiftKey: true });
    expect(reverseTab).toBe(true);
    expect(screen.queryByRole('menu', { name: /selection actions/i })).toBeNull();
    expect(document.activeElement).toBe(input);

    // Moving focus to an unrelated control dismisses the menu and Tab does NOT pull focus back into Copy
    reopenByPointer();
    act(() => {
      beforeBtn.focus();
    });
    expect(screen.queryByRole('menu', { name: /selection actions/i })).toBeNull();
    expect(fireEvent.keyDown(beforeBtn, { key: 'Tab' })).toBe(true);
    expect(document.activeElement).toBe(beforeBtn);
  });

  it('dismisses a pointer-opened menu when editing, moving caret, or changing selection outside the menu', () => {
    render(<TestHarness />);
    const input = screen.getByLabelText('Contained input') as HTMLTextAreaElement;

    const reopenByPointer = () => {
      input.focus();
      input.setSelectionRange(6, 12);
      fireEvent.contextMenu(input, { button: 2, clientX: 80, clientY: 80 });
      expect(screen.getByRole('menu', { name: /selection actions/i })).toBeTruthy();
    };

    // Pure modifier keys keep the menu open
    reopenByPointer();
    fireEvent.keyDown(input, { key: 'Shift' });
    fireEvent.keyDown(input, { key: 'Control' });
    expect(screen.getByRole('menu', { name: /selection actions/i })).toBeTruthy();

    // Typing, Backspace, Enter, and horizontal caret movement dismiss the menu
    for (const key of ['a', 'Backspace', 'Enter', 'ArrowLeft', 'ArrowRight']) {
      reopenByPointer();
      fireEvent.keyDown(input, { key });
      expect(screen.queryByRole('menu', { name: /selection actions/i })).toBeNull();
    }

    // Input events dismiss the menu when focus is outside the menu
    reopenByPointer();
    fireEvent.input(input, { target: { value: 'Hello edited world' } });
    expect(screen.queryByRole('menu', { name: /selection actions/i })).toBeNull();

    // An async selectionchange with the same range (e.g. macOS right-click) keeps the menu open,
    // while an actual selection change dismisses it.
    reopenByPointer();
    fireEvent(document, new Event('selectionchange'));
    expect(screen.getByRole('menu', { name: /selection actions/i })).toBeTruthy();
    input.setSelectionRange(0, 5);
    fireEvent(document, new Event('selectionchange'));
    expect(screen.queryByRole('menu', { name: /selection actions/i })).toBeNull();

    // Once focus enters the menu via ArrowDown, Enter on the menu item does not prematurely dismiss it
    reopenByPointer();
    fireEvent.keyDown(document, { key: 'ArrowDown' });
    const copyItem = screen.getByRole('menuitem', { name: /copy/i });
    expect(document.activeElement).toBe(copyItem);
    fireEvent.keyDown(copyItem, { key: 'Enter' });
    expect(screen.getByRole('menu', { name: /selection actions/i })).toBeTruthy();
  });

  it('focuses Copy menuitem on open and restores focus to triggering element on Escape and Copy', async () => {
    const mockClipboard = { writeText: vi.fn().mockResolvedValue(undefined) };
    Object.defineProperty(navigator, 'clipboard', {
      value: mockClipboard,
      writable: true,
      configurable: true
    });

    render(<TestHarness />);
    const input = screen.getByLabelText('Contained input') as HTMLTextAreaElement;
    input.focus();
    input.setSelectionRange(0, 5);

    fireEvent.contextMenu(input, { clientX: 80, clientY: 80 });
    const copyItem = screen.getByRole('menuitem', { name: /copy/i });
    expect(document.activeElement).toBe(copyItem);

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('menu', { name: /selection actions/i })).toBeNull();
    expect(document.activeElement).toBe(input);

    fireEvent.contextMenu(input, { clientX: 80, clientY: 80 });
    await act(async () => {
      fireEvent.click(screen.getByRole('menuitem', { name: /copy/i }));
    });
    expect(mockClipboard.writeText).toHaveBeenCalledWith('Hello');
    expect(document.activeElement).toBe(input);
  });

  it('calls onCopyFailed when clipboard write rejects', async () => {
    const mockClipboard = {
      writeText: vi.fn().mockRejectedValue(new Error('denied'))
    };
    Object.defineProperty(navigator, 'clipboard', {
      value: mockClipboard,
      writable: true,
      configurable: true
    });

    const onCopyFailed = vi.fn();
    render(<TestHarness onCopyFailed={onCopyFailed} />);
    const input = screen.getByLabelText('Contained input') as HTMLTextAreaElement;
    input.setSelectionRange(0, 5);
    fireEvent.contextMenu(input, { clientX: 40, clientY: 40 });

    await act(async () => {
      fireEvent.click(screen.getByRole('menuitem', { name: /copy/i }));
    });
    expect(onCopyFailed).toHaveBeenCalledTimes(1);
  });

  it('shares identical context menu styles across Studio and History without conflicting accent fallbacks', () => {
    expect(DRAFT_STUDIO_STYLES).toContain(SELECTION_CONTEXT_MENU_STYLES);
    expect(HISTORY_VIEW_STYLES).toContain(SELECTION_CONTEXT_MENU_STYLES);
    expect(SELECTION_CONTEXT_MENU_STYLES).not.toContain('#46c2ad');
    expect(SELECTION_CONTEXT_MENU_STYLES).toContain('--ds-accent: var(--accent, #3b82f6)');
  });
});
