/** Copies text to the clipboard using the async Clipboard API with an execCommand fallback. */
export async function copyToClipboard(text: string): Promise<boolean> {
  if (!text) return false;

  if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Async clipboard failed or permission denied; fall through to execCommand.
    }
  }

  if (typeof document !== 'undefined') {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '-9999px';
    textarea.style.left = '-9999px';
    textarea.style.opacity = '0';
    try {
      document.body.appendChild(textarea);
      textarea.focus();
      textarea.select();
      if (document.execCommand('copy')) return true;
    } catch {
      // execCommand failed
    } finally {
      if (textarea.parentNode) {
        textarea.parentNode.removeChild(textarea);
      }
    }
  }

  return false;
}

export type ClipboardReadResult =
  | { status: 'ok'; text: string }
  | { status: 'empty' }
  | { status: 'unavailable' };

/** Returns the platform-appropriate paste shortcut label for fallback hints. */
export function getPasteShortcutLabel(): string {
  if (typeof navigator === 'undefined') return 'Ctrl+V';
  const nav = navigator as Navigator & { userAgentData?: { platform?: string } };
  const platform = nav.userAgentData?.platform || nav.platform || nav.userAgent || '';
  return /mac|iphone|ipad|ipod/i.test(platform) ? '⌘V' : 'Ctrl+V';
}

function focusElementSafely(el: HTMLElement): void {
  try {
    el.focus({ preventScroll: true });
  } catch {
    el.focus();
  }
}

function readViaExecCommand(): ClipboardReadResult {
  if (typeof document === 'undefined' || typeof document.execCommand !== 'function' || !document.body) {
    return { status: 'unavailable' };
  }

  const textarea = document.createElement('textarea');
  textarea.setAttribute('aria-hidden', 'true');
  textarea.tabIndex = -1;
  textarea.style.position = 'fixed';
  textarea.style.top = '-9999px';
  textarea.style.left = '-9999px';
  textarea.style.opacity = '0';

  let pasteEventFired = false;
  let capturedText = '';
  const handlePaste = (e: ClipboardEvent) => {
    pasteEventFired = true;
    capturedText = e.clipboardData?.getData('text/plain') || e.clipboardData?.getData('text') || '';
  };

  const prevActive = document.activeElement;
  try {
    textarea.addEventListener('paste', handlePaste, { once: true });
    document.body.appendChild(textarea);
    focusElementSafely(textarea);
    const ok = document.execCommand('paste');
    const text = textarea.value || capturedText;
    if (text && text.trim()) {
      return { status: 'ok', text };
    }
    if (ok && pasteEventFired) {
      return { status: 'empty' };
    }
    return { status: 'unavailable' };
  } catch {
    return { status: 'unavailable' };
  } finally {
    textarea.removeEventListener('paste', handlePaste);
    if (textarea.parentNode) {
      textarea.parentNode.removeChild(textarea);
    }
    if (prevActive instanceof HTMLElement && prevActive !== textarea && prevActive.isConnected) {
      try {
        prevActive.focus({ preventScroll: true });
      } catch {
        // Ignore focus restoration errors in restricted webviews.
      }
    }
  }
}

/**
 * Reads plain text from the clipboard using the async Clipboard API, falling back to
 * `document.execCommand('paste')` on a temporary editable textarea for restricted webviews.
 */
export async function readFromClipboard(): Promise<ClipboardReadResult> {
  if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.readText === 'function') {
    try {
      const text = await navigator.clipboard.readText();
      if (text && text.trim()) {
        return { status: 'ok', text };
      }
      return { status: 'empty' };
    } catch {
      // Async clipboard read failed or permission denied; fall through to execCommand.
    }
  }

  return readViaExecCommand();
}
