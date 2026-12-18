/** Inline stylesheet injected by Draft Studio surfaces. Kept separate so the component file stays focused on behavior. */
// ─── Inline CSS Styles — Docked Panel & Framed Studio Layout ─────────────────
export const SELECTION_CONTEXT_MENU_STYLES = `
  .ds-context-menu {
    --ds-panel-bg: var(--bg-panel, #1c1f26);
    --ds-border-strong: var(--border-strong, #3d4350);
    --ds-text: var(--text-primary, #dde3ec);
    --ds-text-muted: var(--text-muted, #8a93a3);
    --ds-accent: var(--accent, #3b82f6);
    --ds-font: var(--font-sans, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif);
    --ds-radius-sm: 5px;
    --ds-radius-md: 7px;

    position: fixed;
    z-index: 1000;
    min-width: 140px;
    padding: 4px;
    border-radius: var(--ds-radius-md);
    background: var(--ds-panel-bg);
    border: 1px solid var(--ds-border-strong);
    box-shadow: 0 10px 26px rgba(0, 0, 0, 0.48);
    font-family: var(--ds-font);
    display: flex;
    flex-direction: column;
  }

  .ds-context-menu-item {
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
    padding: 6px 10px;
    border: 0;
    border-radius: var(--ds-radius-sm);
    background: transparent;
    color: var(--ds-text);
    font-size: 12.5px;
    font-weight: 500;
    text-align: left;
    cursor: pointer;
    transition: background 0.1s, color 0.1s;
  }
  .ds-context-menu-item:hover {
    background: color-mix(in srgb, var(--ds-accent) 18%, transparent);
    color: var(--ds-text);
  }
  .ds-context-menu-item svg {
    width: 14px;
    height: 14px;
    fill: currentColor;
    color: var(--ds-text-muted);
    flex-shrink: 0;
  }
  .ds-context-menu-item:hover svg {
    color: var(--ds-accent);
  }
`;

export const DRAFT_STUDIO_STYLES = `
  .ds-container {
    --ds-bg: var(--bg-base, #15171c);
    --ds-panel-bg: var(--bg-panel, #1c1f26);
    --ds-panel-elevated: color-mix(in srgb, var(--ds-panel-bg) 94%, #ffffff);
    --ds-input-bg: var(--bg-input, #101216);
    --ds-hover-bg: var(--bg-hover, rgba(255, 255, 255, 0.05));
    --ds-border: var(--border, #2b2f38);
    --ds-border-strong: var(--border-strong, #3d4350);
    --ds-text: var(--text-primary, #dde3ec);
    --ds-text-muted: var(--text-muted, #8a93a3);
    --ds-text-subtle: var(--text-subtle, #64748b);
    --ds-accent: var(--accent, #3b82f6);
    --ds-accent-hover: var(--accent-hover, color-mix(in srgb, var(--ds-accent) 88%, #ffffff));
    --ds-accent-ink: var(--accent-foreground, #ffffff);
    --ds-danger: var(--danger, #ef7a6b);
    --ds-success: var(--success, #46c2ad);
    --ds-warning: #eab308;
    --ds-focus: var(--focus-ring, var(--ds-accent));
    --ds-font: var(--font-sans, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif);
    --ds-mono: var(--font-mono, ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace);
    --ds-radius-sm: 5px;
    --ds-radius-md: 7px;
    --ds-radius-lg: 12px;

    display: flex;
    flex-direction: column;
    height: 100%;
    width: 100%;
    min-width: 0;
    background-color: var(--ds-bg);
    color: var(--ds-text);
    font-family: var(--ds-font);
    font-size: 13px;
    line-height: 1.5;
    overflow: hidden;
    box-sizing: border-box;
    container-type: inline-size;
    container-name: ds-studio;
  }

  .ds-container *,
  .ds-container *::before,
  .ds-container *::after {
    box-sizing: border-box;
  }

  .ds-container :where(button, select, input, textarea) {
    font-family: inherit;
    color: inherit;
  }

  .ds-container :focus-visible {
    outline: 2px solid var(--ds-focus);
    outline-offset: 1px;
  }

  /* ─── Header ─────────────────────────────────────────────────────────────── */
  .ds-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 8px 16px;
    border-bottom: 1px solid var(--ds-border);
    background-color: var(--ds-bg);
    flex-shrink: 0;
    gap: 12px;
    min-width: 0;
  }

  .ds-header-left {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
  }

  .ds-header-title {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    font-size: 13.5px;
    font-weight: 700;
    color: var(--ds-accent);
    letter-spacing: -0.015em;
    white-space: nowrap;
  }

  .ds-header-title-mark {
    width: 21px;
    height: 21px;
    border-radius: 6px;
    display: inline-grid;
    place-items: center;
    background: color-mix(in srgb, var(--ds-accent) 16%, transparent);
    border: 1px solid color-mix(in srgb, var(--ds-accent) 38%, transparent);
    color: var(--ds-accent);
    flex-shrink: 0;
  }

  .ds-header-title-mark svg {
    width: 12px;
    height: 12px;
    fill: currentColor;
  }

  .ds-header-divider {
    width: 1px;
    height: 18px;
    background: var(--ds-border-strong);
    flex-shrink: 0;
    margin: 0 2px;
  }

  .ds-header-nav {
    display: inline-flex;
    align-items: center;
    gap: 3px;
    padding: 3px;
    background: var(--ds-input-bg);
    border: 1px solid var(--ds-border);
    border-radius: 8px;
  }

  .ds-header-tab {
    border: 1px solid transparent;
    background: transparent;
    color: var(--ds-text-muted);
    font-size: 12px;
    font-weight: 500;
    padding: 4px 12px;
    border-radius: 5px;
    cursor: pointer;
    transition: background 0.12s, color 0.12s, border-color 0.12s, box-shadow 0.12s;
  }
  .ds-header-tab:hover {
    color: var(--ds-text);
    background: var(--ds-hover-bg);
  }
  .ds-header-tab.active {
    background: var(--ds-panel-bg);
    border-color: color-mix(in srgb, var(--ds-accent) 45%, var(--ds-border-strong));
    color: var(--ds-text);
    font-weight: 600;
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.28);
  }

  .ds-badge {
    font-size: 11px;
    padding: 2px 7px;
    border-radius: var(--ds-radius-sm);
    background: var(--ds-panel-bg);
    border: 1px solid var(--ds-border);
    color: var(--ds-text-muted);
    font-weight: 500;
    white-space: nowrap;
  }

  .ds-badge-project {
    color: var(--ds-text-muted);
  }

  .ds-header-actions {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-shrink: 0;
  }

  /* ─── Buttons ────────────────────────────────────────────────────────────── */
  .ds-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    padding: 5px 10px;
    border-radius: var(--ds-radius-md);
    font-size: 12px;
    font-weight: 500;
    cursor: pointer;
    border: 1px solid var(--ds-border);
    background: transparent;
    color: var(--ds-text);
    transition: background 0.12s, border-color 0.12s, color 0.12s;
    user-select: none;
    white-space: nowrap;
  }
  .ds-btn:hover:not(:disabled) {
    background: var(--ds-panel-bg);
    border-color: var(--ds-border-strong);
  }
  .ds-btn:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }

  .ds-btn-ghost {
    border-color: transparent;
    background: transparent;
    color: var(--ds-text-muted);
    padding: 4px 8px;
  }
  .ds-btn-ghost:hover:not(:disabled) {
    background: var(--ds-hover-bg);
    border-color: transparent;
    color: var(--ds-text);
  }
  .ds-btn-ghost[aria-pressed="true"] {
    background: var(--ds-panel-bg);
    color: var(--ds-text);
  }

  .ds-container .ds-btn-primary {
    background: var(--ds-accent);
    color: var(--ds-accent-ink);
    border-color: var(--ds-accent);
    font-weight: 600;
  }
  .ds-container .ds-btn-primary:hover:not(:disabled) {
    background: var(--ds-accent-hover);
    border-color: var(--ds-accent-hover);
    color: var(--ds-accent-ink);
  }

  .ds-btn-danger {
    color: var(--ds-danger);
    border-color: color-mix(in srgb, var(--ds-danger) 45%, transparent);
  }
  .ds-btn-danger:hover:not(:disabled) {
    background: color-mix(in srgb, var(--ds-danger) 12%, transparent);
    border-color: var(--ds-danger);
  }

  .ds-btn-insert {
    width: 100%;
    height: 34px;
    background: var(--ds-panel-bg);
    border-color: var(--ds-border-strong);
    color: var(--ds-text);
    font-weight: 600;
    border-radius: 8px;
  }
  .ds-btn-insert:hover:not(:disabled) {
    border-color: var(--ds-accent);
    background: var(--ds-panel-elevated);
  }

  /* ─── Banners ────────────────────────────────────────────────────────────── */
  .ds-overwrite-banner {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 8px 16px;
    background: color-mix(in srgb, var(--ds-accent) 12%, var(--ds-panel-bg));
    border-bottom: 1px solid color-mix(in srgb, var(--ds-accent) 35%, var(--ds-border));
    font-size: 12px;
    flex-shrink: 0;
  }
  .ds-overwrite-actions {
    display: flex;
    gap: 6px;
  }

  .ds-banner-stack {
    display: flex;
    flex-direction: column;
    gap: 6px;
    flex-shrink: 0;
  }

  .ds-banner {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 7px 10px;
    border-radius: var(--ds-radius-md);
    font-size: 12px;
    line-height: 1.4;
  }
  .ds-banner-error {
    background: color-mix(in srgb, var(--ds-danger) 12%, var(--ds-panel-bg));
    border: 1px solid color-mix(in srgb, var(--ds-danger) 35%, transparent);
    color: var(--ds-danger);
  }
  .ds-banner-warn {
    background: color-mix(in srgb, var(--ds-warning) 10%, var(--ds-panel-bg));
    border: 1px solid color-mix(in srgb, var(--ds-warning) 30%, transparent);
    color: #fde047;
  }

  /* ─── Main Studio Split: Framed Stage + Docked Control Panel ─────────────── */
  .ds-studio-workspace {
    flex: 1;
    display: grid;
    grid-template-columns: minmax(0, 1fr) 304px;
    min-height: 0;
    min-width: 0;
    overflow: hidden;
  }

  .ds-stage {
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding: 16px 20px;
    min-height: 0;
    min-width: 0;
    background:
      radial-gradient(900px 420px at 50% 0%, color-mix(in srgb, var(--ds-accent) 6%, transparent), transparent 70%),
      var(--ds-bg);
    overflow: hidden;
  }

  /* Framed Stage Panels */
  .ds-panel {
    flex: 1;
    min-height: 0;
    min-width: 0;
    display: flex;
    flex-direction: column;
    border-radius: var(--ds-radius-lg);
    border: 1px solid var(--ds-border);
    background: var(--ds-panel-bg);
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.24);
    overflow: hidden;
    transition: border-color 0.15s ease;
  }

  .ds-panel-draft {
    flex: 0.88;
    background: var(--ds-input-bg);
  }
  .ds-panel-draft:focus-within {
    border-color: var(--ds-border-strong);
  }

  .ds-panel-result {
    flex: 1.12;
    background: var(--ds-panel-elevated);
    border-color: color-mix(in srgb, var(--ds-accent) 26%, var(--ds-border));
    box-shadow:
      inset 0 1px 0 rgba(255, 255, 255, 0.04),
      0 10px 28px rgba(0, 0, 0, 0.3);
  }
  .ds-panel-result:focus-within {
    border-color: color-mix(in srgb, var(--ds-accent) 44%, var(--ds-border-strong));
  }

  .ds-panel-head {
    height: 40px;
    padding: 0 14px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    border-bottom: 1px solid var(--ds-border);
    background: rgba(255, 255, 255, 0.02);
    flex-shrink: 0;
    min-width: 0;
  }

  .ds-panel-title-group {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
  }

  .ds-panel-dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: var(--ds-text-subtle);
    flex-shrink: 0;
  }
  .ds-panel-result .ds-panel-dot {
    background: var(--ds-accent);
    box-shadow: 0 0 8px color-mix(in srgb, var(--ds-accent) 60%, transparent);
  }

  .ds-word-pill {
    font-size: 11px;
    color: var(--ds-text-muted);
    font-variant-numeric: tabular-nums;
    padding: 1px 7px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.04);
    border: 1px solid var(--ds-border);
    white-space: nowrap;
  }

  .ds-panel-foot {
    height: 36px;
    padding: 0 14px;
    border-top: 1px solid var(--ds-border);
    background: rgba(0, 0, 0, 0.14);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    flex-shrink: 0;
    min-width: 0;
  }

  .ds-foot-status {
    font-size: 11.5px;
    color: var(--ds-text-muted);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .ds-foot-hint {
    font-size: 11px;
    color: var(--ds-text-subtle);
    white-space: nowrap;
    flex-shrink: 0;
  }

  .ds-pipeline-bridge {
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    height: 22px;
    position: relative;
  }
  .ds-pipeline-bridge::before {
    content: "";
    position: absolute;
    left: 16px;
    right: 16px;
    height: 1px;
    background: linear-gradient(90deg, transparent, var(--ds-border), transparent);
    z-index: 0;
  }
  .ds-pipeline-chip {
    position: relative;
    z-index: 1;
    display: inline-flex;
    align-items: center;
    gap: 7px;
    padding: 2px 11px;
    border-radius: 999px;
    background: var(--ds-panel-bg);
    border: 1px solid var(--ds-border-strong);
    font-size: 11.5px;
    color: var(--ds-text-muted);
    white-space: nowrap;
  }

  /* Generic .ds-pane (preserved for HistoryDetailPane and LocalWhisperSettings) */
  .ds-pane {
    flex: 1;
    display: flex;
    flex-direction: column;
    min-height: 0;
    min-width: 0;
    border: 1px solid var(--ds-border);
    border-radius: 8px;
    background: var(--ds-panel-bg);
    overflow: hidden;
  }

  .ds-pane-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 8px 14px;
    border-bottom: 1px solid var(--ds-border);
    background: rgba(255, 255, 255, 0.02);
    color: var(--ds-text-muted);
    flex-shrink: 0;
    min-width: 0;
  }

  .ds-pane-title {
    font-size: 12.5px;
    font-weight: 600;
    color: var(--ds-text);
    margin: 0;
    white-space: nowrap;
  }

  .ds-pane-meta {
    font-size: 12px;
    color: var(--ds-text-muted);
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
  }

  .ds-pane-actions {
    display: flex;
    align-items: center;
    gap: 4px;
    margin-left: auto;
    flex-wrap: wrap;
    justify-content: flex-end;
  }

  .ds-seg {
    display: inline-flex;
    padding: 2px;
    background: var(--ds-input-bg);
    border: 1px solid var(--ds-border);
    border-radius: var(--ds-radius-md);
    margin-right: 4px;
  }
  .ds-seg button {
    background: transparent;
    border: 0;
    padding: 3px 9px;
    border-radius: 5px;
    font-size: 11.5px;
    font-weight: 500;
    cursor: pointer;
    color: var(--ds-text-muted);
    transition: background 0.12s, color 0.12s;
  }
  .ds-seg button:hover:not(:disabled) {
    color: var(--ds-text);
  }
  .ds-seg button[aria-pressed="true"] {
    background: var(--ds-panel-elevated);
    color: var(--ds-text);
    font-weight: 600;
  }
  .ds-seg button:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }

  .ds-textarea {
    flex: 1;
    width: 100%;
    background: transparent;
    border: none;
    padding: 14px 18px;
    color: var(--ds-text);
    font-family: var(--ds-mono);
    font-size: 13.5px;
    line-height: 1.7;
    resize: none;
    outline: none;
    overflow-y: auto;
  }
  .ds-textarea.ds-result-textarea {
    font-family: var(--ds-font);
    font-size: 14.5px;
    line-height: 1.68;
  }
  .ds-textarea::placeholder {
    color: var(--ds-text-subtle);
  }
  .ds-textarea:focus-visible {
    outline: none;
  }

  .ds-output-view {
    flex: 1;
    width: 100%;
    padding: 14px 18px;
    color: var(--ds-text);
    font-family: var(--ds-mono);
    font-size: 13.5px;
    line-height: 1.7;
    overflow-y: auto;
    white-space: pre-wrap;
    word-break: break-word;
    user-select: text;
  }

  .ds-diff-added {
    background-color: color-mix(in srgb, var(--ds-success) 16%, transparent);
    color: var(--ds-success);
    border-radius: 3px;
    padding: 1px 2px;
  }

  .ds-diff-removed {
    background-color: color-mix(in srgb, var(--ds-danger) 14%, transparent);
    color: var(--ds-danger);
    text-decoration: line-through;
    border-radius: 3px;
    padding: 1px 2px;
  }

  .ds-diff-unchanged {
    color: inherit;
  }

  /* ─── Right Docked Control Panel (Inspector) ─────────────────────────────── */
  .ds-inspector {
    display: flex;
    flex-direction: column;
    background: color-mix(in srgb, var(--ds-panel-bg) 52%, var(--ds-bg));
    border-left: 1px solid var(--ds-border);
    min-height: 0;
    min-width: 0;
    overflow: hidden;
  }

  .ds-inspector-scroll {
    flex: 1;
    overflow-y: auto;
    padding: 14px;
    display: flex;
    flex-direction: column;
    gap: 16px;
    min-height: 0;
  }

  .ds-ins-section {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .ds-ins-label-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }

  .ds-ins-label {
    font-size: 11.5px;
    font-weight: 600;
    color: var(--ds-text-muted);
  }

  .ds-ins-substatus {
    font-size: 11px;
    color: var(--ds-text-subtle);
  }

  .ds-voice-card {
    padding: 10px;
    border-radius: 10px;
    background: var(--ds-panel-bg);
    border: 1px solid var(--ds-border);
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .ds-mic-trigger {
    width: 100%;
    height: 36px;
    border-radius: 8px;
    border: 1px solid color-mix(in srgb, var(--ds-danger) 40%, var(--ds-border-strong));
    background: color-mix(in srgb, var(--ds-danger) 10%, var(--ds-input-bg));
    color: #fca5a5;
    font-size: 12.5px;
    font-weight: 600;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    cursor: pointer;
    transition: background 0.14s, border-color 0.14s, color 0.14s, box-shadow 0.14s;
  }
  .ds-mic-trigger:hover:not(:disabled) {
    background: color-mix(in srgb, var(--ds-danger) 18%, var(--ds-input-bg));
    border-color: var(--ds-danger);
    color: #ffffff;
  }
  .ds-mic-trigger:disabled {
    opacity: 0.55;
    cursor: not-allowed;
  }
  .ds-mic-trigger.live {
    background: var(--ds-danger);
    border-color: var(--ds-danger);
    color: #ffffff;
    box-shadow: 0 0 16px color-mix(in srgb, var(--ds-danger) 38%, transparent);
  }
  .ds-mic-trigger svg {
    width: 15px;
    height: 15px;
    fill: currentColor;
    flex-shrink: 0;
  }

  .ds-recline {
    display: flex;
    align-items: center;
    gap: 8px;
    color: var(--ds-danger);
    font-size: 11.5px;
    font-variant-numeric: tabular-nums;
  }

  .ds-meter-bar {
    flex: 1;
    height: 5px;
    background: var(--ds-input-bg);
    border-radius: 99px;
    overflow: hidden;
    min-width: 0;
  }

  .ds-meter-fill {
    height: 100%;
    background: var(--ds-danger);
    border-radius: 99px;
    transition: width 0.08s ease;
  }

  .ds-transcribing-line {
    display: flex;
    align-items: center;
    gap: 8px;
    color: var(--ds-text-muted);
    font-size: 11.5px;
  }

  .ds-popover-hint {
    font-size: 11px;
    color: var(--ds-text-muted);
    line-height: 1.4;
  }

  .ds-preset-list {
    display: flex;
    flex-direction: column;
    gap: 5px;
  }

  .ds-preset-card {
    width: 100%;
    text-align: left;
    padding: 8px 10px;
    border-radius: 9px;
    border: 1px solid var(--ds-border);
    background: var(--ds-input-bg);
    cursor: pointer;
    display: flex;
    align-items: flex-start;
    gap: 9px;
    transition: background 0.12s, border-color 0.12s;
  }
  .ds-preset-card:hover:not(:disabled) {
    background: var(--ds-panel-bg);
    border-color: var(--ds-border-strong);
  }
  .ds-preset-card:disabled {
    opacity: 0.55;
    cursor: not-allowed;
  }
  .ds-preset-card.active {
    background: color-mix(in srgb, var(--ds-accent) 12%, var(--ds-panel-bg));
    border-color: color-mix(in srgb, var(--ds-accent) 55%, var(--ds-border));
  }

  .ds-preset-icon {
    width: 24px;
    height: 24px;
    border-radius: 6px;
    background: rgba(255, 255, 255, 0.04);
    display: grid;
    place-items: center;
    font-size: 12px;
    flex-shrink: 0;
    margin-top: 1px;
  }
  .ds-preset-card.active .ds-preset-icon {
    background: color-mix(in srgb, var(--ds-accent) 18%, transparent);
  }

  .ds-preset-title {
    font-size: 12.5px;
    font-weight: 600;
    color: var(--ds-text);
    line-height: 1.3;
  }
  .ds-preset-desc {
    font-size: 11px;
    color: var(--ds-text-muted);
    line-height: 1.35;
    margin-top: 2px;
  }

  .ds-tone-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 5px;
  }

  .ds-tone-chip {
    padding: 6px 8px;
    border-radius: 7px;
    border: 1px solid var(--ds-border);
    background: var(--ds-input-bg);
    color: var(--ds-text-muted);
    font-size: 11.5px;
    font-weight: 500;
    cursor: pointer;
    text-align: center;
    transition: background 0.12s, border-color 0.12s, color 0.12s;
  }
  .ds-tone-chip:hover:not(:disabled) {
    color: var(--ds-text);
    border-color: var(--ds-border-strong);
  }
  .ds-tone-chip:disabled {
    opacity: 0.55;
    cursor: not-allowed;
  }
  .ds-tone-chip.active {
    background: color-mix(in srgb, var(--ds-accent) 14%, var(--ds-panel-bg));
    border-color: color-mix(in srgb, var(--ds-accent) 50%, var(--ds-border));
    color: var(--ds-text);
    font-weight: 600;
  }

  .ds-model-row {
    display: flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
  }

  .ds-refresh-btn {
    width: 30px;
    height: 30px;
    border-radius: var(--ds-radius-md);
    border: 1px solid var(--ds-border);
    background: var(--ds-input-bg);
    color: var(--ds-text-muted);
    cursor: pointer;
    display: inline-grid;
    place-items: center;
    font-size: 13px;
    flex-shrink: 0;
    transition: background 0.12s, border-color 0.12s, color 0.12s;
  }
  .ds-refresh-btn:hover:not(:disabled) {
    background: var(--ds-panel-bg);
    border-color: var(--ds-border-strong);
    color: var(--ds-text);
  }
  .ds-refresh-btn:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }

  .ds-custom-prompt-input {
    width: 100%;
    min-height: 68px;
    padding: 8px 10px;
    border-radius: 8px;
    border: 1px solid var(--ds-border);
    background: var(--ds-input-bg);
    color: var(--ds-text);
    font-size: 12px;
    line-height: 1.5;
    resize: vertical;
    outline: none;
  }
  .ds-custom-prompt-input:focus {
    border-color: var(--ds-accent);
  }
  .ds-custom-prompt-input::placeholder {
    color: var(--ds-text-subtle);
  }

  .ds-autoclean-toggle {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    cursor: pointer;
    user-select: none;
    font-size: 12px;
    color: var(--ds-text-muted);
  }
  .ds-autoclean-toggle:hover {
    color: var(--ds-text);
  }
  .ds-autoclean-toggle input {
    margin: 0;
    cursor: pointer;
    accent-color: var(--ds-accent);
  }

  .ds-inspector-foot {
    padding: 12px 14px;
    border-top: 1px solid var(--ds-border);
    background: var(--ds-bg);
    display: flex;
    flex-direction: column;
    gap: 8px;
    flex-shrink: 0;
  }

  .ds-run-btn {
    position: relative;
    overflow: hidden;
    flex-shrink: 0;
    width: 100%;
    height: 36px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    padding: 0 14px;
    border-radius: 9px;
    font-size: 12.5px;
  }

  .ds-container .ds-btn-primary.ds-run-btn.is-loading:disabled {
    opacity: 1;
    cursor: progress;
    box-shadow: 0 0 0 1px color-mix(in srgb, var(--ds-accent) 45%, transparent), 0 0 14px color-mix(in srgb, var(--ds-accent) 28%, transparent);
    animation: ds-btn-pulse 1.5s ease-in-out infinite;
  }

  .ds-run-btn.is-loading::after {
    content: "";
    position: absolute;
    inset: 0;
    background: linear-gradient(
      110deg,
      transparent 20%,
      rgba(255, 255, 255, 0.24) 50%,
      transparent 80%
    );
    transform: translateX(-100%);
    animation: ds-btn-shimmer 1.4s ease-in-out infinite;
    pointer-events: none;
  }

  .ds-run-spinner {
    width: 13px;
    height: 13px;
    border-radius: 50%;
    border: 2px solid currentColor;
    border-right-color: transparent;
    display: inline-block;
    flex-shrink: 0;
    animation: ds-spin-anim 0.75s linear infinite;
  }

  @keyframes ds-btn-shimmer {
    from { transform: translateX(-100%); }
    to { transform: translateX(100%); }
  }

  @keyframes ds-btn-pulse {
    0%, 100% { filter: brightness(1); }
    50% { filter: brightness(1.08); }
  }

  .ds-container .ds-kbd {
    font-family: var(--ds-mono);
    font-size: 11px;
    font-weight: 500;
    background: color-mix(in srgb, currentColor 16%, transparent);
    border: 1px solid color-mix(in srgb, currentColor 32%, transparent);
    border-bottom-width: 2px;
    border-radius: 4px;
    box-shadow: none;
    padding: 0 5px;
    color: inherit;
    line-height: 1.4;
  }

  .ds-notice {
    color: var(--ds-accent);
    font-weight: 500;
  }
  .ds-notice-success {
    color: var(--ds-success);
    font-weight: 500;
  }

  /* ─── Selection Context Menu ─────────────────────────────────────────────── */
${SELECTION_CONTEXT_MENU_STYLES}

  /* ─── Form Controls (Inspector / Settings compatibility) ─────────────────── */
  .ds-field-group {
    display: flex;
    flex-direction: column;
    gap: 4px;
    width: 100%;
  }

  .ds-field-label {
    font-size: 11px;
    font-weight: 500;
    color: var(--ds-text-muted);
  }

  .ds-select {
    width: 100%;
    padding: 6px 8px;
    background-color: var(--ds-input-bg);
    border: 1px solid var(--ds-border);
    border-radius: var(--ds-radius-md);
    color: var(--ds-text);
    font-size: 12px;
    outline: none;
    cursor: pointer;
    transition: border-color 0.12s;
    min-width: 0;
  }
  .ds-select:hover:not(:disabled) {
    border-color: var(--ds-border-strong);
  }
  .ds-select:focus {
    border-color: var(--ds-accent);
  }
  .ds-select:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
  .ds-select option,
  .ds-select optgroup {
    background-color: var(--ds-panel-bg);
    color: var(--ds-text);
  }

  /* ─── Settings View — Flat Console with Sticky Nav ───────────────────────── */
  .ds-settings-shell {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-height: 0;
    min-width: 0;
    width: 100%;
    background: var(--ds-bg);
    overflow: hidden;
  }

  .ds-settings-topbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    padding: 14px 24px;
    border-bottom: 1px solid var(--ds-border);
    background: var(--ds-bg);
    flex-shrink: 0;
  }

  .ds-settings-heading-group {
    display: flex;
    align-items: baseline;
    flex-wrap: wrap;
    gap: 6px 12px;
    min-width: 0;
  }

  .ds-settings-title {
    margin: 0;
    font-size: 16px;
    font-weight: 600;
    color: var(--ds-text);
    letter-spacing: -0.015em;
  }

  .ds-settings-subtitle {
    font-size: 12.5px;
    color: var(--ds-text-muted);
  }

  .ds-settings-topbar-right {
    display: flex;
    align-items: center;
    gap: 10px;
    flex-shrink: 0;
  }

  .ds-settings-status {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    font-size: 12px;
    color: var(--ds-text-muted);
  }

  .ds-settings-body {
    display: grid;
    grid-template-columns: 210px minmax(0, 1fr);
    flex: 1;
    min-height: 0;
    min-width: 0;
    overflow: hidden;
  }

  .ds-settings-nav {
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding: 16px 12px;
    border-right: 1px solid var(--ds-border);
    background: var(--ds-bg);
    overflow-y: auto;
  }

  .ds-settings-nav-item {
    display: flex;
    align-items: center;
    width: 100%;
    text-align: left;
    background: transparent;
    border: 0;
    border-radius: var(--ds-radius-md);
    padding: 6px 10px;
    font-size: 12.5px;
    font-weight: 500;
    color: var(--ds-text-muted);
    cursor: pointer;
    transition: background 0.12s, color 0.12s;
  }
  .ds-settings-nav-item:hover {
    background: var(--ds-hover-bg);
    color: var(--ds-text);
  }
  .ds-settings-nav-item[aria-current="true"] {
    background: var(--ds-panel-bg);
    color: var(--ds-text);
    font-weight: 600;
    box-shadow: inset 2px 0 0 var(--ds-accent);
  }

  .ds-settings-scroll {
    flex: 1;
    min-width: 0;
    overflow-y: auto;
    scroll-behavior: smooth;
    padding: 4px 32px 48px;
  }

  .ds-settings-content {
    width: 100%;
    display: flex;
    flex-direction: column;
  }

  .ds-settings-section {
    padding: 24px 0;
    border-bottom: 1px solid var(--ds-border);
    display: flex;
    flex-direction: column;
    gap: 4px;
    scroll-margin-top: 8px;
  }
  .ds-settings-section:last-child {
    border-bottom: 0;
  }

  .ds-settings-section-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding-bottom: 8px;
  }

  .ds-settings-section-title {
    margin: 0;
    font-size: 14.5px;
    font-weight: 600;
    color: var(--ds-text);
    letter-spacing: -0.01em;
  }

  .ds-settings-row {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(240px, 340px);
    gap: 8px 32px;
    align-items: start;
    padding: 12px 0;
  }
  .ds-settings-row + .ds-settings-row {
    border-top: 1px solid color-mix(in srgb, var(--ds-border) 55%, transparent);
  }
  .ds-settings-row.stacked {
    grid-template-columns: minmax(0, 1fr);
    gap: 10px;
  }

  .ds-settings-row-info {
    display: flex;
    flex-direction: column;
    gap: 3px;
    min-width: 0;
    max-width: 60ch;
  }

  .ds-settings-row-label {
    font-size: 13px;
    font-weight: 500;
    color: var(--ds-text);
    line-height: 1.4;
  }

  .ds-settings-row-help {
    font-size: 12px;
    color: var(--ds-text-muted);
    line-height: 1.45;
  }

  .ds-settings-row-control {
    display: flex;
    flex-direction: column;
    gap: 6px;
    min-width: 0;
    justify-self: stretch;
  }
  .ds-settings-row-control.end {
    align-items: flex-end;
    justify-content: center;
  }
  .ds-settings-row-control.inline-end {
    flex-direction: row;
    align-items: center;
    justify-content: flex-end;
    gap: 10px;
  }
  .ds-settings-row-control.disabled {
    opacity: 0.5;
  }

  .ds-settings-note {
    margin: 0;
    font-size: 12.5px;
    color: var(--ds-text-muted);
    max-width: 60ch;
    line-height: 1.5;
  }

  .ds-settings-confirm {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 10px 12px;
    border-radius: var(--ds-radius-md);
    background: color-mix(in srgb, var(--ds-danger) 10%, var(--ds-panel-bg));
    border: 1px solid color-mix(in srgb, var(--ds-danger) 35%, transparent);
  }

  /* Flatten embedded card markup (LocalWhisperSettings, VisibilitySettingsSection, toggle/volume cards) */
  .ds-settings-content .ds-pane {
    border: 0;
    border-radius: 0;
    background: transparent;
    padding: 0;
    overflow: visible;
  }
  .ds-settings-content .ds-pane-header {
    padding: 0 0 12px;
    border-bottom: 0;
    background: transparent;
  }
  .ds-settings-content .ds-pane-title {
    font-size: 14.5px;
    font-weight: 600;
    color: var(--ds-text);
    letter-spacing: -0.01em;
  }
  .ds-settings-content .ds-pane > div {
    padding-left: 0 !important;
    padding-right: 0 !important;
  }
  .ds-settings-content .ds-toggle-card,
  .ds-settings-content .ds-volume-card {
    background: transparent;
    border: 0;
    border-radius: 0;
    padding: 0;
  }
  .ds-settings-content .ds-custom-prompt-input {
    background: var(--ds-input-bg);
    border: 1px solid var(--ds-border);
    border-radius: var(--ds-radius-md);
    padding: 8px 10px;
    min-height: 76px;
    resize: vertical;
    width: 100%;
    font-family: var(--ds-mono);
    font-size: 12.5px;
    line-height: 1.55;
  }
  .ds-settings-content .ds-custom-prompt-input:focus {
    border-color: var(--ds-accent);
  }

  @container ds-studio (max-width: 820px) {
    .ds-studio-workspace {
      grid-template-columns: minmax(0, 1fr);
      grid-template-rows: minmax(0, 1fr) auto;
    }
    .ds-stage {
      padding: 12px;
      gap: 10px;
    }
    .ds-inspector {
      border-left: 0;
      border-top: 1px solid var(--ds-border);
      max-height: 44%;
    }
  }

  @container ds-studio (max-width: 780px) {
    .ds-settings-topbar {
      padding: 12px 16px;
      flex-wrap: wrap;
    }
    .ds-settings-body {
      grid-template-columns: minmax(0, 1fr);
      grid-template-rows: auto minmax(0, 1fr);
    }
    .ds-settings-nav {
      flex-direction: row;
      align-items: center;
      border-right: 0;
      border-bottom: 1px solid var(--ds-border);
      padding: 8px 12px;
      overflow-x: auto;
      overflow-y: hidden;
      gap: 4px;
    }
    .ds-settings-nav-item {
      width: auto;
      white-space: nowrap;
      flex-shrink: 0;
    }
    .ds-settings-nav-item[aria-current="true"] {
      box-shadow: inset 0 -2px 0 var(--ds-accent);
    }
    .ds-settings-scroll {
      padding: 4px 16px 32px;
    }
    .ds-settings-row {
      grid-template-columns: minmax(0, 1fr);
      gap: 8px;
    }
    .ds-settings-row-control.end,
    .ds-settings-row-control.inline-end {
      align-items: flex-start;
      justify-content: flex-start;
    }
  }

  @media (max-width: 820px) {
    .ds-studio-workspace {
      grid-template-columns: minmax(0, 1fr);
      grid-template-rows: minmax(0, 1fr) auto;
    }
    .ds-stage {
      padding: 12px;
      gap: 10px;
    }
    .ds-inspector {
      border-left: 0;
      border-top: 1px solid var(--ds-border);
      max-height: 44%;
    }
  }

  @media (max-width: 780px) {
    .ds-settings-topbar {
      padding: 12px 16px;
      flex-wrap: wrap;
    }
    .ds-settings-body {
      grid-template-columns: minmax(0, 1fr);
      grid-template-rows: auto minmax(0, 1fr);
    }
    .ds-settings-nav {
      flex-direction: row;
      align-items: center;
      border-right: 0;
      border-bottom: 1px solid var(--ds-border);
      padding: 8px 12px;
      overflow-x: auto;
      overflow-y: hidden;
      gap: 4px;
    }
    .ds-settings-nav-item {
      width: auto;
      white-space: nowrap;
      flex-shrink: 0;
    }
    .ds-settings-nav-item[aria-current="true"] {
      box-shadow: inset 0 -2px 0 var(--ds-accent);
    }
    .ds-settings-scroll {
      padding: 4px 16px 32px;
    }
    .ds-settings-row {
      grid-template-columns: minmax(0, 1fr);
      gap: 8px;
    }
    .ds-settings-row-control.end,
    .ds-settings-row-control.inline-end {
      align-items: flex-start;
      justify-content: flex-start;
    }
  }

  .ds-history-tab-panel {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-height: 0;
    overflow: hidden;
  }

  /* ─── Shared Layout & Pill Helpers (used by History view) ────────────────── */
  .ds-workspace {
    display: flex;
    flex: 1;
    min-height: 0;
    overflow: hidden;
  }

  .ds-editor-canvas {
    flex: 1;
    display: flex;
    flex-direction: column;
    min-width: 0;
    overflow: hidden;
    background: var(--ds-bg);
    padding: 16px 20px;
    gap: 12px;
  }

  .ds-pill {
    padding: 2px 6px;
    border-radius: 4px;
    background: var(--ds-hover-bg);
    font-size: 10px;
  }

  /* ─── Empty / Detached / Hidden States ───────────────────────────────────── */
  .ds-empty-state {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-align: center;
    padding: 32px 24px;
    gap: 12px;
  }

  .ds-empty-card {
    max-width: 420px;
    padding: 22px 24px;
    border-radius: var(--ds-radius-lg);
    border: 1px solid var(--ds-border);
    background: var(--ds-panel-bg);
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 10px;
  }

  .ds-empty-icon {
    width: 36px;
    height: 36px;
    border-radius: 8px;
    background: var(--ds-input-bg);
    border: 1px solid var(--ds-border);
    color: var(--ds-text-muted);
    display: grid;
    place-items: center;
  }
  .ds-empty-icon svg {
    width: 18px;
    height: 18px;
    fill: currentColor;
  }

  @keyframes ds-spin-anim {
    from { transform: rotate(0deg); }
    to { transform: rotate(360deg); }
  }

  .ds-spin {
    display: inline-block;
    animation: ds-spin-anim 1.2s linear infinite;
  }

  @media (prefers-reduced-motion: reduce) {
    .ds-meter-fill,
    .ds-btn,
    .ds-header-tab,
    .ds-mic-trigger,
    .ds-preset-card,
    .ds-tone-chip,
    .ds-panel {
      transition: none;
    }
    .ds-spin,
    .ds-run-spinner,
    .ds-container .ds-btn-primary.ds-run-btn.is-loading:disabled,
    .ds-run-btn.is-loading::after {
      animation: none;
    }
  }
`;
