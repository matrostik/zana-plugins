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
      <textarea
        aria-label="Contained input"
        defaultValue="Hello portal world"
        onContextMenu={selectionMenu.handleContextMenu}
      />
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
