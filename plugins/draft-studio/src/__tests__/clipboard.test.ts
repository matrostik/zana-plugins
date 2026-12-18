// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { copyToClipboard, getPasteShortcutLabel, readFromClipboard } from '../app/clipboard.ts';

describe('copyToClipboard', () => {
  const originalClipboard = navigator.clipboard;
  const originalExecCommand = document.execCommand;

  afterEach(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: originalClipboard,
      configurable: true,
      writable: true
    });
    document.execCommand = originalExecCommand;
    document.body.innerHTML = '';
    vi.restoreAllMocks();
  });

  it('uses navigator.clipboard.writeText when available', async () => {
    const writeText = vi.fn(async () => undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true
    });

    await expect(copyToClipboard('hello world')).resolves.toBe(true);
    expect(writeText).toHaveBeenCalledWith('hello world');
  });

  it('falls back to document.execCommand and cleans up the temporary textarea on success', async () => {
    Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true });
    const execCommand = vi.fn(() => true);
    document.execCommand = execCommand;

    await expect(copyToClipboard('fallback text')).resolves.toBe(true);
    expect(execCommand).toHaveBeenCalledWith('copy');
    expect(document.body.querySelector('textarea')).toBeNull();
  });

  it('removes the temporary textarea even if document.execCommand throws', async () => {
    Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true });
    document.execCommand = vi.fn(() => {
      throw new Error('execCommand blocked');
    });

    await expect(copyToClipboard('secret draft')).resolves.toBe(false);
    expect(document.body.querySelector('textarea')).toBeNull();
  });

  it('returns false for empty text without touching the clipboard or DOM', async () => {
    const writeText = vi.fn(async () => undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });

    await expect(copyToClipboard('')).resolves.toBe(false);
    expect(writeText).not.toHaveBeenCalled();
    expect(document.body.querySelector('textarea')).toBeNull();
  });
});

describe('readFromClipboard', () => {
  const originalClipboard = navigator.clipboard;
  const originalExecCommand = document.execCommand;

  afterEach(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: originalClipboard,
      configurable: true,
      writable: true
    });
    document.execCommand = originalExecCommand;
    document.body.innerHTML = '';
    vi.restoreAllMocks();
  });

  it('uses navigator.clipboard.readText when available', async () => {
    const readText = vi.fn(async () => 'clipboard text');
    Object.defineProperty(navigator, 'clipboard', {
      value: { readText },
      configurable: true
    });

    await expect(readFromClipboard()).resolves.toEqual({ status: 'ok', text: 'clipboard text' });
    expect(readText).toHaveBeenCalledTimes(1);
  });

  it('returns empty when navigator.clipboard.readText resolves to whitespace', async () => {
    const readText = vi.fn(async () => '   \n\t ');
    Object.defineProperty(navigator, 'clipboard', {
      value: { readText },
      configurable: true
    });

    await expect(readFromClipboard()).resolves.toEqual({ status: 'empty' });
  });

  it('falls back to execCommand paste reading textarea value when readText rejects', async () => {
    const readText = vi.fn(async () => {
      throw new Error('NotAllowedError');
    });
    Object.defineProperty(navigator, 'clipboard', {
      value: { readText },
      configurable: true
    });
    const execCommand = vi.fn((cmd: string) => {
      if (cmd === 'paste' && document.activeElement instanceof HTMLTextAreaElement) {
        document.activeElement.value = 'pasted via execCommand';
        return true;
      }
      return false;
    });
    document.execCommand = execCommand;

    await expect(readFromClipboard()).resolves.toEqual({ status: 'ok', text: 'pasted via execCommand' });
    expect(readText).toHaveBeenCalledTimes(1);
    expect(execCommand).toHaveBeenCalledWith('paste');
    expect(document.body.querySelector('textarea')).toBeNull();
  });

  it('falls back to paste event clipboardData when navigator.clipboard is unavailable', async () => {
    Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true });
    document.execCommand = vi.fn((cmd: string) => {
      if (cmd === 'paste' && document.activeElement instanceof HTMLTextAreaElement) {
        const event = new Event('paste', { bubbles: true, cancelable: true }) as ClipboardEvent;
        Object.defineProperty(event, 'clipboardData', {
          value: { getData: (type: string) => (type === 'text/plain' ? 'from paste event' : '') }
        });
        document.activeElement.dispatchEvent(event);
        return true;
      }
      return false;
    });

    await expect(readFromClipboard()).resolves.toEqual({ status: 'ok', text: 'from paste event' });
    expect(document.body.querySelector('textarea')).toBeNull();
  });

  it('returns empty when execCommand paste fires a paste event with empty text', async () => {
    Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true });
    document.execCommand = vi.fn((cmd: string) => {
      if (cmd === 'paste' && document.activeElement instanceof HTMLTextAreaElement) {
        const event = new Event('paste', { bubbles: true, cancelable: true }) as ClipboardEvent;
        Object.defineProperty(event, 'clipboardData', {
          value: { getData: () => '   ' }
        });
        document.activeElement.dispatchEvent(event);
        return true;
      }
      return false;
    });

    await expect(readFromClipboard()).resolves.toEqual({ status: 'empty' });
    expect(document.body.querySelector('textarea')).toBeNull();
  });

  it('returns unavailable when execCommand paste returns false or throws and cleans up', async () => {
    Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true });
    document.execCommand = vi.fn(() => false);
    await expect(readFromClipboard()).resolves.toEqual({ status: 'unavailable' });
    expect(document.body.querySelector('textarea')).toBeNull();

    document.execCommand = vi.fn(() => {
      throw new Error('blocked');
    });
    await expect(readFromClipboard()).resolves.toEqual({ status: 'unavailable' });
    expect(document.body.querySelector('textarea')).toBeNull();
  });

  it('returns a valid shortcut label', () => {
    const label = getPasteShortcutLabel();
    expect(['Ctrl+V', '⌘V']).toContain(label);
  });
});
