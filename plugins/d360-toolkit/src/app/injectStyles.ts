import styles from '../../styles.css';

export const STYLE_ELEMENT_ID = 'zcc-ext-d360-toolkit-styles';

export function ensureStylesInjected(cssText: string = styles): void {
  if (typeof document === 'undefined') return;
  let el = document.getElementById(STYLE_ELEMENT_ID) as HTMLStyleElement | null;
  if (!el) {
    el = document.createElement('style');
    el.id = STYLE_ELEMENT_ID;
    document.head.appendChild(el);
  }
  // Always keep styles in sync across plugin reloads within the same host window.
  if (el.textContent !== cssText) {
    el.textContent = cssText;
  }
}
