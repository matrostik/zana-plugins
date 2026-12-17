/** Inline stylesheet injected by Draft Studio surfaces. Kept separate so the component file stays focused on behavior. */
// ─── Inline CSS Styles for Native Look & Feel ──────────────────────────────────
export const DRAFT_STUDIO_STYLES = `
  .ds-container {
    display: flex;
    flex-direction: column;
    height: 100%;
    width: 100%;
    background-color: var(--bg-base, #121417);
    color: var(--text-primary, #e2e8f0);
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    overflow: hidden;
    box-sizing: border-box;
    --ds-border: var(--border, #2a2e37);
    --ds-panel-bg: var(--bg-panel, #181b20);
    --ds-input-bg: var(--bg-input, #0f1115);
    --ds-accent: var(--accent, #3b82f6);
    --ds-accent-hover: var(--accent-hover, #2563eb);
    --ds-text-muted: var(--text-muted, #94a3b8);
    --ds-text-subtle: var(--text-subtle, #64748b);
  }

  .ds-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 10px 16px;
    border-bottom: 1px solid var(--ds-border);
    background-color: var(--ds-panel-bg);
    flex-shrink: 0;
    gap: 12px;
  }

  .ds-header-left {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
  }

  .ds-header-nav {
    display: inline-flex;
    align-items: center;
    background: var(--ds-input-bg);
    border: 1px solid var(--ds-border);
    border-radius: 6px;
    padding: 2px;
    gap: 2px;
  }

  .ds-header-tab {
    border: none;
    background: transparent;
    color: var(--ds-text-muted);
    font-size: 12px;
    font-weight: 500;
    padding: 4px 12px;
    border-radius: 4px;
    cursor: pointer;
    transition: background 0.15s, color 0.15s;
  }
  .ds-header-tab:hover {
    color: var(--text-primary, #e2e8f0);
  }
  .ds-header-tab.active {
    background: rgba(59, 130, 246, 0.22);
    color: var(--text-primary, #e2e8f0);
    font-weight: 600;
  }

  .ds-header-title {
    font-size: 14px;
    font-weight: 600;
    color: var(--text-primary, #e2e8f0);
    letter-spacing: -0.2px;
  }

  .ds-badge {
    font-size: 11px;
    padding: 2px 7px;
    border-radius: 4px;
    background: rgba(59, 130, 246, 0.15);
    color: var(--ds-accent);
    font-weight: 500;
  }

  .ds-badge-project {
    background: rgba(34, 197, 94, 0.14);
    color: #86efac;
  }

  .ds-header-actions {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .ds-overwrite-banner {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 10px 16px;
    background: rgba(59, 130, 246, 0.12);
    border-bottom: 1px solid rgba(59, 130, 246, 0.35);
    font-size: 12px;
    flex-shrink: 0;
  }

  .ds-btn {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 6px 12px;
    border-radius: 6px;
    font-size: 12px;
    font-weight: 500;
    cursor: pointer;
    border: 1px solid var(--ds-border);
    background: var(--ds-panel-bg);
    color: var(--text-primary, #e2e8f0);
    transition: background 0.15s, border-color 0.15s;
    user-select: none;
  }
  .ds-btn:hover:not(:disabled) {
    background: rgba(255, 255, 255, 0.05);
    border-color: var(--text-subtle, #64748b);
  }
  .ds-btn:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .ds-btn-primary {
    background: var(--ds-accent);
    color: #ffffff;
    border-color: var(--ds-accent);
  }
  .ds-btn-primary:hover:not(:disabled) {
    background: var(--ds-accent-hover);
    border-color: var(--ds-accent-hover);
  }

  .ds-btn-danger {
    color: #f87171;
  }
  .ds-btn-danger:hover:not(:disabled) {
    background: rgba(248, 113, 113, 0.1);
    border-color: #f87171;
  }

  .ds-workspace {
    display: flex;
    flex: 1;
    overflow: hidden;
  }

  .ds-sidebar {
    width: 280px;
    border-right: 1px solid var(--ds-border);
    background: var(--ds-panel-bg);
    display: flex;
    flex-direction: column;
    padding: 14px;
    gap: 16px;
    overflow-y: auto;
    flex-shrink: 0;
  }

  .ds-section {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .ds-section-title {
    font-size: 11px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    color: var(--ds-text-subtle);
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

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
    padding: 7px 10px;
    background-color: var(--ds-input-bg);
    border: 1px solid var(--ds-border);
    border-radius: 6px;
    color: var(--text-primary, #e2e8f0);
    font-size: 12px;
    outline: none;
    cursor: pointer;
    color-scheme: dark;
    transition: border-color 0.15s, box-shadow 0.15s;
  }
  .ds-select:hover:not(:disabled) {
    border-color: var(--text-subtle, #64748b);
  }
  .ds-select:focus {
    border-color: var(--ds-accent, #3b82f6);
    box-shadow: 0 0 0 1px var(--ds-accent, #3b82f6);
  }
  .ds-select:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
  .ds-select option {
    background-color: #181b20;
    color: #e2e8f0;
    padding: 6px 8px;
  }

  .ds-dictation-card {
    background: var(--ds-input-bg);
    border: 1px solid var(--ds-border);
    border-radius: 8px;
    padding: 10px;
    display: flex;
    flex-direction: column;
    gap: 8px;
    align-items: center;
    text-align: center;
  }

  .ds-meter-bar {
    width: 100%;
    height: 4px;
    background: rgba(255, 255, 255, 0.1);
    border-radius: 2px;
    overflow: hidden;
  }

  .ds-meter-fill {
    height: 100%;
    background: var(--ds-accent);
    transition: width 0.08s ease;
  }

  .ds-presets-list {
    display: flex;
    flex-direction: column;
    gap: 6px;
    width: 100%;
  }

  .ds-preset-btn {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    padding: 8px 10px;
    border-radius: 6px;
    border: 1px solid var(--ds-border);
    background: var(--ds-input-bg);
    color: var(--text-primary, #e2e8f0);
    cursor: pointer;
    font-size: 11px;
    text-align: left;
    transition: border-color 0.15s, background 0.15s;
    width: 100%;
    box-sizing: border-box;
  }
  .ds-preset-btn:hover {
    background: rgba(255, 255, 255, 0.05);
    border-color: var(--text-subtle);
  }
  .ds-preset-btn.active {
    border-color: var(--ds-accent);
    background: rgba(59, 130, 246, 0.12);
  }
  .ds-preset-btn .preset-title {
    font-weight: 600;
    margin-bottom: 2px;
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 11.5px;
  }
  .ds-preset-btn .preset-desc {
    font-size: 10.5px;
    color: var(--ds-text-muted);
    line-height: 1.3;
  }

  .ds-tone-panel {
    margin-top: 2px;
    padding: 8px 9px;
    border-radius: 6px;
    border: 1px solid rgba(59, 130, 246, 0.35);
    background: rgba(59, 130, 246, 0.06);
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .ds-tone-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 10.5px;
    color: var(--ds-text-muted);
  }
  .ds-tone-hint {
    font-size: 10px;
    color: var(--ds-text-muted);
    line-height: 1.3;
  }

  .ds-custom-prompt-input {
    width: 100%;
    background: var(--ds-input-bg);
    border: 1px solid var(--ds-border);
    border-radius: 6px;
    padding: 8px;
    color: var(--text-primary, #e2e8f0);
    font-size: 12px;
    resize: vertical;
    min-height: 54px;
    box-sizing: border-box;
    outline: none;
    font-family: inherit;
    color-scheme: dark;
  }
  .ds-custom-prompt-input:focus {
    border-color: var(--ds-accent);
  }

  .ds-editor-canvas {
    flex: 1;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    background: var(--bg-base, #121417);
    padding: 12px 16px;
    gap: 12px;
  }

  .ds-pane {
    flex: 1;
    display: flex;
    flex-direction: column;
    border: 1px solid var(--ds-border);
    border-radius: 8px;
    background: var(--ds-panel-bg);
    overflow: hidden;
    min-height: 0;
  }

  .ds-pane-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 8px 12px;
    border-bottom: 1px solid var(--ds-border);
    background: rgba(255, 255, 255, 0.02);
    flex-shrink: 0;
  }

  .ds-pane-title {
    font-size: 12px;
    font-weight: 600;
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .ds-textarea {
    flex: 1;
    width: 100%;
    background: transparent;
    border: none;
    padding: 12px;
    color: var(--text-primary, #e2e8f0);
    font-size: 13px;
    line-height: 1.6;
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace;
    resize: none;
    outline: none;
    box-sizing: border-box;
    overflow-y: auto;
    color-scheme: dark;
  }

  .ds-output-view {
    flex: 1;
    width: 100%;
    padding: 12px;
    color: var(--text-primary, #e2e8f0);
    font-size: 13px;
    line-height: 1.6;
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace;
    overflow-y: auto;
    box-sizing: border-box;
    white-space: pre-wrap;
    word-break: break-word;
  }

  .ds-diff-added {
    background-color: rgba(34, 197, 94, 0.25);
    color: #86efac;
    border-radius: 2px;
    padding: 0 2px;
  }

  .ds-diff-removed {
    background-color: rgba(239, 68, 68, 0.25);
    color: #fca5a5;
    text-decoration: line-through;
    border-radius: 2px;
    padding: 0 2px;
  }

  .ds-diff-unchanged {
    color: inherit;
  }

  .ds-action-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 8px 12px;
    background: var(--ds-panel-bg);
    border: 1px solid var(--ds-border);
    border-radius: 8px;
    flex-shrink: 0;
    gap: 8px;
  }

  .ds-status-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 4px 16px;
    background: var(--ds-panel-bg);
    border-top: 1px solid var(--ds-border);
    font-size: 11px;
    color: var(--ds-text-subtle);
    flex-shrink: 0;
  }

  .ds-pill {
    padding: 2px 6px;
    border-radius: 4px;
    background: rgba(255, 255, 255, 0.06);
    font-size: 10px;
  }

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
    max-width: 440px;
    padding: 20px 24px;
    border-radius: 10px;
    border: 1px solid var(--ds-border);
    background: var(--ds-panel-bg);
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 10px;
  }

  @keyframes ds-spin-anim {
    from { transform: rotate(0deg); }
    to { transform: rotate(360deg); }
  }

  .ds-spin {
    display: inline-block;
    animation: ds-spin-anim 1.2s linear infinite;
  }
`;

