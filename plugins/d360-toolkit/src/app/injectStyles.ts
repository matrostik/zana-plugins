import styles from '../../styles.css';

const STYLE_ELEMENT_ID = 'zcc-ext-d360-toolkit-styles';

export function ensureStylesInjected(): void {
  if (typeof document === 'undefined') return;
  if (document.getElementById(STYLE_ELEMENT_ID)) return;
  const el = document.createElement('style');
  el.id = STYLE_ELEMENT_ID;
  el.textContent = styles;
  document.head.appendChild(el);
}
