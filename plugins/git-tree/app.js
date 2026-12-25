function Ce(){return globalThis.__ZCC_PLUGIN_RUNTIME__??{}}function et(e){throw new Error(`${e} is not available until the host plugin runtime is installed`)}function tt(e){return{__zccPluginApp:!0,setup:e}}function pe(){return Ce().useRpc?.()??et("useRpc")}function ot(e,t){Ce().useRealtime?.(e,t)}function nt(){return Ce().useZccContext?.()??{projectId:null,threadId:null}}function it(){return Ce().useZccNavigate?.()??et("useZccNavigate")}var rt=`
/* ==========================================================================
   Git Graph \u2014 VS Code Authentic Styling
   ========================================================================== */

:root {
  --gg-bg-base: var(--background-base, #1e1e1e);
  --gg-bg-card: var(--background-card, #252526);
  --gg-bg-hover: var(--background-hover, rgba(255, 255, 255, 0.06));
  --gg-bg-selected: rgba(9, 71, 113, 0.65);
  --gg-border-subtle: var(--border-subtle, rgba(255, 255, 255, 0.08));
  --gg-border-strong: var(--border-strong, rgba(255, 255, 255, 0.16));
  --gg-text-normal: var(--text-normal, #cccccc);
  --gg-text-muted: var(--text-muted, #858585);
  --gg-accent: var(--accent, #007acc);
  --gg-accent-hover: #0098ff;
  --gg-font-sans: var(--font-sans, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif);
  --gg-font-mono: var(--font-mono, ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace);
}

/* --------------------------------------------------------------------------
   Root Container & Layout
   -------------------------------------------------------------------------- */
.gg-root,
.git-graph-root {
  height: 100%;
  width: 100%;
  min-height: 0;
  display: flex;
  flex-direction: column;
  background: var(--gg-bg-base);
  color: var(--gg-text-normal);
  font-family: var(--gg-font-sans);
  font-size: 13px;
  position: relative;
  user-select: none;
  overflow: hidden;
  box-sizing: border-box;
}

.gg-workspace,
.git-graph-workbench {
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  flex-direction: row;
  overflow: hidden;
  position: relative;
  width: 100%;
}

/* --------------------------------------------------------------------------
   Control Bar / Toolbar
   -------------------------------------------------------------------------- */
.gg-control-bar,
.git-graph-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding: 4px 10px;
  background: var(--gg-bg-card);
  border-bottom: 1px solid var(--gg-border-subtle);
  flex-shrink: 0;
  min-height: 36px;
  box-sizing: border-box;
  overflow: visible;
  position: relative;
  z-index: 20;
}

.git-graph-toolbar-left,
.git-graph-toolbar-right {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}

.git-graph-title {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-weight: 600;
  font-size: 12.5px;
  color: var(--gg-text-normal);
  margin-right: 4px;
}

/* Buttons */
.gg-btn,
.git-graph-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  padding: 3px 8px;
  height: 24px;
  border-radius: 4px;
  border: 1px solid var(--gg-border-subtle);
  background: rgba(255, 255, 255, 0.04);
  color: var(--gg-text-normal);
  font-family: var(--gg-font-sans);
  font-size: 12px;
  line-height: 1;
  cursor: pointer;
  box-sizing: border-box;
  transition: background 100ms ease, border-color 100ms ease, color 100ms ease;
  white-space: nowrap;
}

.gg-btn:hover:not(:disabled),
.git-graph-btn:hover:not(:disabled) {
  background: var(--gg-bg-hover);
  border-color: var(--gg-border-strong);
  color: #ffffff;
}

.gg-btn:disabled,
.git-graph-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.gg-btn-primary,
.git-graph-btn--primary {
  background: var(--gg-accent) !important;
  border-color: var(--gg-accent) !important;
  color: #ffffff !important;
}

.gg-btn-primary:hover:not(:disabled),
.git-graph-btn--primary:hover:not(:disabled) {
  filter: brightness(1.15);
}

.gg-btn-danger,
.git-graph-btn--danger {
  background: rgba(239, 68, 68, 0.2) !important;
  border-color: rgba(239, 68, 68, 0.5) !important;
  color: #fca5a5 !important;
}

.gg-btn-danger:hover:not(:disabled) {
  background: rgba(239, 68, 68, 0.35) !important;
}

.git-graph-btn--active,
.gg-btn.active {
  border-color: var(--gg-accent) !important;
  background: rgba(0, 122, 204, 0.25) !important;
  color: #ffffff !important;
}

.gg-btn-icon {
  padding: 0 6px;
  min-width: 24px;
}

/* Selects & Inputs */
.gg-select,
.git-graph-select {
  height: 24px;
  padding: 2px 6px;
  border-radius: 4px;
  border: 1px solid var(--gg-border-subtle);
  background: var(--gg-bg-base);
  color: var(--gg-text-normal);
  font-family: var(--gg-font-sans);
  font-size: 12px;
  cursor: pointer;
  box-sizing: border-box;
  outline: none;
}

.gg-select:focus,
.git-graph-select:focus {
  border-color: var(--gg-accent);
}

.gg-input,
.git-graph-input {
  height: 24px;
  padding: 2px 8px;
  border-radius: 4px;
  border: 1px solid var(--gg-border-subtle);
  background: var(--gg-bg-base);
  color: var(--gg-text-normal);
  font-family: var(--gg-font-sans);
  font-size: 12px;
  box-sizing: border-box;
  outline: none;
}

.gg-input:focus,
.git-graph-input:focus {
  border-color: var(--gg-accent);
}

/* --------------------------------------------------------------------------
   Branch Filter Popover
   -------------------------------------------------------------------------- */
.gg-popover,
.git-graph-popover {
  position: absolute;
  top: calc(100% + 4px);
  left: 0;
  z-index: 100;
  min-width: 260px;
  max-width: 380px;
  max-height: 420px;
  overflow-y: auto;
  padding: 10px;
  border-radius: 6px;
  border: 1px solid var(--gg-border-strong);
  background: #202228;
  color: var(--gg-text-normal);
  box-shadow: 0 12px 36px rgba(0, 0, 0, 0.75);
  display: flex;
  flex-direction: column;
  gap: 8px;
  box-sizing: border-box;
}

.git-graph-checkbox-row {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  cursor: pointer;
  user-select: none;
}

/* --------------------------------------------------------------------------
   Find Widget Bar
   -------------------------------------------------------------------------- */
.gg-find-widget,
.git-graph-find-bar {
  position: absolute;
  top: 6px;
  right: 16px;
  z-index: 40;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 10px;
  border-radius: 6px;
  border: 1px solid var(--gg-border-strong);
  background: #202228;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.55);
}

/* --------------------------------------------------------------------------
   Banners
   -------------------------------------------------------------------------- */
.gg-banner,
.git-graph-banner {
  padding: 6px 12px;
  font-size: 12px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  border-bottom: 1px solid var(--gg-border-subtle);
  flex-shrink: 0;
}

.gg-banner-error,
.git-graph-banner--error {
  background: rgba(239, 68, 68, 0.16);
  color: #fca5a5;
  border-bottom-color: rgba(239, 68, 68, 0.35);
}

.gg-banner-info,
.git-graph-banner--info {
  background: rgba(59, 130, 246, 0.16);
  color: #93c5fd;
  border-bottom-color: rgba(59, 130, 246, 0.35);
}

.gg-banner-operation {
  background: rgba(245, 158, 11, 0.14);
  color: #fcd34d;
  border-bottom-color: rgba(245, 158, 11, 0.35);
  flex-wrap: wrap;
  justify-content: flex-start;
}
.gg-banner-link {
  border: 0;
  padding: 0;
  background: none;
  color: inherit;
  font: inherit;
  text-decoration: underline;
  cursor: pointer;
}
.gg-banner-spacer {
  flex: 1;
}
.gg-file-conflict {
  color: #fca5a5;
  margin-left: 6px;
  font-size: 10px;
}

/* --------------------------------------------------------------------------
   Table Structure (Header & Rows)
   -------------------------------------------------------------------------- */
.gg-table-container,
.git-graph-table-container {
  flex: 1 1 auto;
  min-width: 220px;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  position: relative;
  background: var(--gg-bg-base);
}

.gg-table-header-scroll {
  width: 100%;
  overflow: hidden;
  flex-shrink: 0;
}

.gg-table-header,
.git-graph-header-row {
  display: flex !important;
  flex-direction: row !important;
  align-items: center;
  height: 26px;
  min-height: 26px;
  line-height: 26px;
  background: var(--gg-bg-card);
  border-bottom: 1px solid var(--gg-border-subtle);
  color: var(--gg-text-muted);
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  padding: 0 8px;
  box-sizing: border-box;
  flex-shrink: 0;
  user-select: none;
  min-width: 100%;
  width: max-content;
}

.gg-col-resizer {
  position: relative;
  width: 0px;
  flex: 0 0 0px;
  height: 100%;
  cursor: col-resize;
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 10;
  user-select: none;
}

.gg-col-resizer::before {
  content: '';
  position: absolute;
  top: 0;
  bottom: 0;
  left: -4px;
  width: 9px;
  cursor: col-resize;
}

.gg-col-resizer::after {
  content: '';
  position: absolute;
  top: 4px;
  bottom: 4px;
  left: -1px;
  width: 1px;
  background: var(--gg-border-subtle, rgba(255, 255, 255, 0.12));
  transition: background 120ms ease;
}

.gg-col-resizer:hover::after,
.gg-col-resizer.active::after {
  background: var(--gg-accent, #3b82f6);
  box-shadow: 0 0 4px var(--gg-accent, #3b82f6);
}

.gg-table-scroll,
.git-graph-scroll-body {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: scroll;
  overflow-x: auto;
  position: relative;
  background: var(--gg-bg-base);
}

.gg-rows-wrapper,
.git-graph-body-inner {
  position: relative;
  min-width: 100%;
  width: max-content;
  box-sizing: border-box;
}

/* SVG DAG Overlay */
.gg-svg-overlay,
.git-graph-svg-overlay {
  position: absolute;
  top: 0;
  left: 0;
  pointer-events: none;
  z-index: 2;
}

.gg-svg-vertex,
.git-graph-svg-vertex {
  pointer-events: auto;
  cursor: pointer;
}

/* Commit Row */
.gg-commit-row,
.git-graph-row {
  display: flex !important;
  flex-direction: row !important;
  align-items: center;
  height: 28px;
  min-height: 28px;
  line-height: 28px;
  padding: 0 8px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.03);
  cursor: pointer;
  font-size: 12.5px;
  box-sizing: border-box;
  white-space: nowrap;
  position: relative;
  z-index: 1;
  min-width: 100%;
  width: max-content;
  transition: background 60ms ease;
}

.gg-commit-row:hover,
.git-graph-row:hover {
  background: var(--gg-bg-hover);
}

.gg-commit-row.selected,
.git-graph-row--selected {
  background: var(--gg-bg-selected) !important;
  outline: 1px solid var(--gg-accent);
  outline-offset: -1px;
}

.gg-commit-row.compared,
.git-graph-row--compared {
  background: rgba(106, 50, 159, 0.5) !important;
  outline: 1px solid #a855f7;
  outline-offset: -1px;
}

.gg-commit-row.search-match,
.git-graph-row--match {
  background: rgba(234, 179, 8, 0.18);
  outline: 1px solid rgba(234, 179, 8, 0.5);
  outline-offset: -1px;
}

.gg-commit-row.muted,
.git-graph-row--muted {
  opacity: 0.4;
}

.gg-commit-row.uncommitted {
  font-style: italic;
  color: #93c5fd;
}

/* Columns */
.gg-graph-spacer {
  flex-shrink: 0;
  height: 100%;
}

.gg-commit-desc,
.git-graph-cell--desc {
  display: flex;
  align-items: center;
  gap: 6px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  box-sizing: border-box;
}

.gg-commit-subject {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: #e1e1e1;
  font-size: 12.5px;
  min-width: 0;
  flex: 1 1 auto;
}

.gg-commit-date,
.git-graph-cell--date {
  width: 125px;
  flex-shrink: 0;
  color: var(--gg-text-muted);
  font-size: 11.5px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  padding: 0 6px;
  box-sizing: border-box;
}

.gg-commit-author,
.git-graph-cell--author {
  width: 130px;
  flex-shrink: 0;
  color: #9a9a9a;
  font-size: 11.5px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  padding: 0 6px;
  box-sizing: border-box;
}

.gg-commit-hash,
.git-graph-cell--mono {
  width: 74px;
  flex-shrink: 0;
  font-family: var(--gg-font-mono);
  font-size: 11px;
  color: var(--gg-text-muted);
  text-align: right;
  cursor: pointer;
  padding-left: 6px;
  box-sizing: border-box;
}

.gg-commit-hash:hover {
  text-decoration: underline;
  color: var(--gg-accent-hover);
}

/* --------------------------------------------------------------------------
   Branch, Tag & Stash Pills (Ref Badges)
   -------------------------------------------------------------------------- */
.gg-ref-badge,
.git-graph-ref-badge {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 1.5px 7px;
  border-radius: 4px;
  font-size: 11.5px;
  font-weight: 600;
  line-height: 1.35;
  flex-shrink: 0;
  border: 1px solid transparent;
  cursor: pointer;
  user-select: none;
  box-sizing: border-box;
  transition: filter 100ms ease, background 100ms ease, border-color 100ms ease;
  letter-spacing: 0.015em;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.45);
}

.gg-ref-badge:hover,
.git-graph-ref-badge:hover {
  filter: brightness(1.25);
}

.gg-ref-badge .gg-ref-icon {
  font-size: 11px;
  line-height: 1;
  display: inline-block;
  opacity: 0.95;
}

.gg-ref-badge .gg-ref-name {
  font-weight: 600;
  color: #ffffff !important;
}

/* Local branch (not current HEAD) */
.gg-ref-head,
.git-graph-ref-badge--head {
  background: #0f2744 !important;
  border-color: #3b82f6 !important;
  color: #ffffff !important;
}

.gg-ref-head .gg-ref-icon {
  color: #60a5fa;
}

/* Current HEAD branch */
.gg-ref-head.is-current,
.git-graph-ref-badge--current {
  background: #0284c7 !important;
  border-color: #38bdf8 !important;
  color: #ffffff !important;
  font-weight: 700;
  box-shadow: 0 0 8px rgba(14, 165, 233, 0.65) !important;
}

.gg-ref-head.is-current .gg-ref-icon {
  color: #ffffff;
}

/* Remote branch */
.gg-ref-remote,
.git-graph-ref-badge--remote {
  background: #2b134b !important;
  border-color: #8b5cf6 !important;
  color: #ffffff !important;
}

.gg-ref-remote .gg-ref-icon {
  color: #c084fc;
}

/* Tag */
.gg-ref-tag,
.git-graph-ref-badge--tag {
  background: #3b2204 !important;
  border-color: #f59e0b !important;
  color: #ffffff !important;
}

.gg-ref-tag .gg-ref-icon {
  color: #fbbf24;
}

/* Stash */
.gg-ref-stash,
.git-graph-ref-badge--stash {
  background: #1e293b !important;
  border-color: #64748b !important;
  color: #ffffff !important;
}

.gg-ref-stash .gg-ref-icon {
  color: #cbd5e1;
}

/* --------------------------------------------------------------------------
   Commit Details Pane (Docked & Inline)
   -------------------------------------------------------------------------- */
.gg-details-pane {
  container-type: inline-size;
  position: relative;
}

.gg-details-pane:not(.inline),
.git-graph-details-pane:not(.inline) {
  width: 48%;
  min-width: 300px;
  max-width: 75%;
  border-left: 1px solid var(--gg-border-subtle);
  background: var(--gg-bg-card);
  display: flex;
  flex-direction: column;
  min-height: 0;
  height: 100%;
  overflow: hidden;
  box-sizing: border-box;
  position: relative;
}

.gg-inline-details-wrapper {
  box-sizing: border-box;
  overflow: hidden;
  position: relative;
}

.gg-details-pane.inline,
.gg-details-inline,
.git-graph-details-inline {
  width: 100% !important;
  min-width: 0 !important;
  max-width: 100% !important;
  border-left: none;
  margin: 0;
  border: 1px solid var(--gg-border-strong);
  border-radius: 6px;
  background: #181a20;
  height: clamp(420px, 60vh, 700px);
  max-height: 85vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  box-sizing: border-box;
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.4);
  position: relative;
}

/* Resizers for Commit Details Pane */
.gg-details-top-resizer {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 6px;
  cursor: row-resize;
  z-index: 20;
  user-select: none;
}

.gg-details-top-resizer::after {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 2px;
  background: transparent;
  transition: background-color 0.15s ease;
}

.gg-details-top-resizer:hover::after,
.gg-details-top-resizer:active::after {
  background: var(--accent-color, #4da3ff);
}

.gg-details-bottom-resizer {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  height: 6px;
  cursor: row-resize;
  z-index: 20;
  user-select: none;
}

.gg-details-bottom-resizer::after {
  content: '';
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  height: 2px;
  background: transparent;
  transition: background-color 0.15s ease;
}

.gg-details-bottom-resizer:hover::after,
.gg-details-bottom-resizer:active::after {
  background: var(--accent-color, #4da3ff);
}

.gg-details-left-resizer {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 0;
  width: 6px;
  cursor: col-resize;
  z-index: 20;
  user-select: none;
}

.gg-details-left-resizer::after {
  content: '';
  position: absolute;
  top: 0;
  bottom: 0;
  left: 0;
  width: 2px;
  background: transparent;
  transition: background-color 0.15s ease;
}

.gg-details-left-resizer:hover::after,
.gg-details-left-resizer:active::after {
  background: var(--accent-color, #4da3ff);
}

.gg-details-col-resizer {
  width: 8px;
  cursor: col-resize;
  position: relative;
  flex-shrink: 0;
  z-index: 5;
  user-select: none;
}

.gg-details-col-resizer::after {
  content: '';
  position: absolute;
  top: 0;
  bottom: 0;
  left: 3px;
  width: 1px;
  background: var(--gg-border-subtle);
  transition: background-color 0.15s ease, width 0.15s ease, left 0.15s ease;
}

.gg-details-col-resizer:hover::after,
.gg-details-col-resizer:active::after {
  background: var(--accent-color, #4da3ff);
  width: 2px;
  left: 3px;
}

.gg-details-row-resizer {
  height: 8px;
  cursor: row-resize;
  position: relative;
  flex-shrink: 0;
  z-index: 5;
  user-select: none;
}

.gg-details-row-resizer::after {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  top: 3px;
  height: 1px;
  background: var(--gg-border-subtle);
  transition: background-color 0.15s ease, height 0.15s ease, top 0.15s ease;
}

.gg-details-row-resizer:hover::after,
.gg-details-row-resizer:active::after {
  background: var(--accent-color, #4da3ff);
  height: 2px;
  top: 3px;
}

.gg-details-header,
.git-graph-details-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 12px;
  border-bottom: 1px solid var(--gg-border-subtle);
  background: rgba(255, 255, 255, 0.02);
  flex-shrink: 0;
  max-width: 100%;
  box-sizing: border-box;
  overflow: hidden;
}

.gg-details-header-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 600;
  font-size: 13px;
  min-width: 0;
  overflow: hidden;
}

.gg-details-header-title > span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.gg-details-body,
.git-graph-details-body {
  flex: 1 1 auto;
  min-height: 0;
  overflow: hidden;
  padding: 8px 12px 10px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  user-select: text;
  max-width: 100%;
  box-sizing: border-box;
}

.gg-details-meta {
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
  max-width: 100%;
  box-sizing: border-box;
}

.gg-details-meta-grid,
.git-graph-meta-grid {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  gap: 4px 10px;
  font-size: 12px;
  max-width: 100%;
  box-sizing: border-box;
}

.gg-details-meta-grid > span:last-child {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  word-break: break-all;
}

.gg-details-meta-label,
.git-graph-meta-label {
  color: var(--gg-text-muted);
  font-weight: 500;
}

.gg-parent-link {
  color: var(--gg-accent);
  cursor: pointer;
  font-family: var(--gg-font-mono);
  font-size: 11.5px;
}

.gg-parent-link:hover {
  text-decoration: underline;
}

.gg-details-message,
.git-graph-commit-message {
  white-space: pre-wrap;
  word-break: break-word;
  overflow-wrap: anywhere;
  overflow-x: hidden;
  max-width: 100%;
  box-sizing: border-box;
  padding: 8px 10px;
  border-radius: 4px;
  background: rgba(0, 0, 0, 0.25);
  border: 1px solid var(--gg-border-subtle);
  font-size: 12.5px;
  line-height: 1.45;
}

.gg-details-columns {
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  flex-direction: row;
  overflow: hidden;
  box-sizing: border-box;
}

.gg-details-col-files {
  min-width: 180px;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-height: 0;
  box-sizing: border-box;
  padding-right: 6px;
  overflow: hidden;
}

.gg-details-col-diff {
  flex: 1 1 0;
  min-width: 0;
  display: flex;
  flex-direction: column;
  min-height: 0;
  overflow: hidden;
  box-sizing: border-box;
  padding-left: 6px;
}

.gg-file-list,
.gg-details-files,
.git-graph-details-files {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  border: 1px solid var(--gg-border-subtle);
  border-radius: 4px;
  padding: 4px;
  background: rgba(0, 0, 0, 0.15);
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.gg-files-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-bottom: 4px;
  border-bottom: 1px solid var(--gg-border-subtle);
  font-size: 11.5px;
  font-weight: 600;
  color: var(--gg-text-muted);
}

.gg-folder-row {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 3px 6px;
  border-radius: 4px;
  cursor: pointer;
  font-size: 12px;
  color: var(--gg-text-muted);
  user-select: none;
}

.gg-folder-row:hover {
  background: var(--gg-bg-hover);
  color: var(--gg-text-normal);
}

/* File list & File rows */
.gg-file-row,
.git-graph-file-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 3px 6px;
  border-radius: 4px;
  cursor: pointer;
  font-size: 12px;
  transition: background 80ms ease;
}

.gg-file-row:hover,
.git-graph-file-row:hover {
  background: var(--gg-bg-hover);
}

.gg-file-row.selected,
.git-graph-file-row--active {
  background: rgba(0, 122, 204, 0.25) !important;
  color: #ffffff;
}

.gg-file-status,
.git-graph-status-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  border-radius: 3px;
  font-size: 10.5px;
  font-weight: 700;
  flex-shrink: 0;
}

.gg-file-status-A,
.git-graph-status-A,
.git-graph-status-U {
  background: rgba(16, 185, 129, 0.2);
  color: #6ee7b7;
}

.gg-file-status-M,
.git-graph-status-M {
  background: rgba(245, 158, 11, 0.2);
  color: #fcd34d;
}

.gg-file-status-D,
.git-graph-status-D {
  background: rgba(239, 68, 68, 0.2);
  color: #fca5a5;
}

.gg-file-status-R,
.git-graph-status-R,
.git-graph-status-C {
  background: rgba(139, 92, 246, 0.2);
  color: #c4b5fd;
}

.gg-file-path {
  flex: 1 1 auto;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.gg-file-stat {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  font-family: var(--gg-font-mono);
}

.gg-stat-add {
  color: #6ee7b7;
}

.gg-stat-del {
  color: #fca5a5;
}

/* Diff viewer */
.gg-diff-container,
.git-graph-diff-box {
  border: 1px solid var(--gg-border-subtle);
  border-radius: 4px;
  overflow-x: auto;
  overflow-y: hidden;
  max-width: 100%;
  box-sizing: border-box;
  background: #14161b;
  font-family: var(--gg-font-mono);
  font-size: 11.5px;
}

.gg-diff-hunk-header,
.git-graph-diff-hunk-header {
  padding: 4px 8px;
  background: rgba(59, 130, 246, 0.14);
  color: #93c5fd;
  font-size: 11px;
  border-top: 1px solid rgba(255, 255, 255, 0.06);
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
}

.gg-diff-line,
.git-graph-diff-line {
  display: grid;
  grid-template-columns: 40px 40px minmax(0, 1fr);
  line-height: 1.45;
  white-space: pre-wrap;
  word-break: break-all;
}

.gg-diff-line-split,
.git-graph-diff-line--split {
  display: grid;
  grid-template-columns: 38px minmax(0, 1fr) 38px minmax(0, 1fr);
  line-height: 1.45;
  white-space: pre-wrap;
  word-break: break-all;
}

.gg-diff-num,
.git-graph-diff-ln {
  color: var(--gg-text-muted);
  text-align: right;
  padding: 0 6px;
  user-select: none;
  border-right: 1px solid rgba(255, 255, 255, 0.06);
}

.gg-diff-code,
.git-graph-diff-code {
  padding: 1px 8px;
  font-family: var(--gg-font-mono) !important;
  font-size: 11.5px;
  line-height: 1.45;
  white-space: pre-wrap !important;
  word-break: break-all;
  color: var(--gg-text-normal);
  tab-size: 2;
}

.gg-diff-add,
.git-graph-diff-add {
  background: rgba(16, 185, 129, 0.18);
  color: #a7f3d0;
}

.gg-diff-del,
.git-graph-diff-del {
  background: rgba(239, 68, 68, 0.18);
  color: #fecaca;
}

.gg-diff-viewer {
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
  max-width: 100%;
  box-sizing: border-box;
  overflow: hidden;
}

.gg-diff-toolbar {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 4px 8px;
  background: rgba(255, 255, 255, 0.02);
  border: 1px solid var(--gg-border-subtle);
  border-radius: 4px;
  box-sizing: border-box;
  font-size: 11.5px;
  color: var(--gg-text-muted);
}

.gg-diff-content-scroll {
  flex: 1 1 auto;
  min-height: 0;
  overflow: auto;
  border: 1px solid var(--gg-border-subtle);
  border-radius: 4px;
  background: #14161b;
  box-sizing: border-box;
}

/* Responsive side-by-side to stacked collapse */
.gg-details-columns.stacked {
  flex-direction: column !important;
  overflow: hidden !important;
}

.gg-details-columns.stacked .gg-details-col-resizer {
  display: none !important;
}

.gg-details-columns.stacked .gg-details-col-files {
  width: 100% !important;
  max-width: 100% !important;
  border-right: none !important;
  padding-right: 0 !important;
  padding-bottom: 4px;
  min-height: 80px;
  overflow: hidden !important;
}

.gg-details-columns.stacked .gg-details-col-diff {
  width: 100% !important;
  min-width: 0 !important;
  padding-left: 0 !important;
  padding-top: 4px;
  flex: 1 1 0 !important;
  min-height: 100px !important;
  overflow: hidden !important;
}

.gg-details-columns:not(.stacked) .gg-details-row-resizer {
  display: none !important;
}

@container (max-width: 640px) {
  .gg-details-columns {
    flex-direction: column !important;
    overflow: hidden !important;
  }
  .gg-details-col-resizer {
    display: none !important;
  }
  .gg-details-col-files {
    width: 100% !important;
    max-width: 100% !important;
    border-right: none !important;
    padding-right: 0 !important;
    padding-bottom: 4px;
    min-height: 80px;
    overflow: hidden !important;
  }
  .gg-details-col-diff {
    width: 100% !important;
    min-width: 0 !important;
    padding-left: 0 !important;
    padding-top: 4px;
    flex: 1 1 0 !important;
    min-height: 100px !important;
    overflow: hidden !important;
  }
}

@media (max-width: 640px) {
  .gg-details-columns {
    flex-direction: column !important;
    overflow: hidden !important;
  }
  .gg-details-col-resizer {
    display: none !important;
  }
  .gg-details-col-files {
    width: 100% !important;
    max-width: 100% !important;
    border-right: none !important;
    padding-right: 0 !important;
    padding-bottom: 4px;
    min-height: 80px;
    overflow: hidden !important;
  }
  .gg-details-col-diff {
    width: 100% !important;
    min-width: 0 !important;
    padding-left: 0 !important;
    padding-top: 4px;
    flex: 1 1 0 !important;
    min-height: 100px !important;
    overflow: hidden !important;
  }
}

.gg-diff-table,
.gg-source-table {
  width: 100%;
  border-collapse: collapse;
  font-family: var(--gg-font-mono);
  font-size: 11.5px;
  border: 1px solid var(--gg-border-subtle);
  border-radius: 4px;
  background: #14161b;
  overflow: hidden;
}

.gg-diff-gutter {
  color: var(--gg-text-muted);
  text-align: right;
  padding: 1px 8px;
  width: 44px;
  min-width: 44px;
  user-select: none;
  border-right: 1px solid rgba(255, 255, 255, 0.06);
  font-size: 11px;
  font-family: var(--gg-font-mono) !important;
}

.gg-diff-line-add {
  background: rgba(16, 185, 129, 0.18) !important;
  color: #a7f3d0 !important;
}

.gg-diff-line-del {
  background: rgba(239, 68, 68, 0.18) !important;
  color: #fecaca !important;
}

.gg-source-line:hover {
  background: rgba(255, 255, 255, 0.03);
}

/* --------------------------------------------------------------------------
   Context Menus & Modals
   -------------------------------------------------------------------------- */
.gg-context-menu,
.git-graph-context-menu {
  position: fixed;
  z-index: 100;
  min-width: 220px;
  padding: 4px;
  border-radius: 6px;
  border: 1px solid var(--gg-border-strong);
  background: #202228;
  box-shadow: 0 12px 36px rgba(0, 0, 0, 0.6);
  display: flex;
  flex-direction: column;
  gap: 2px;
  box-sizing: border-box;
}

.gg-context-menu-header {
  padding: 5px 10px;
  font-size: 11px;
  font-weight: 600;
  color: var(--gg-text-muted);
  text-transform: uppercase;
  letter-spacing: 0.04em;
  border-bottom: 1px solid var(--gg-border-subtle);
  margin-bottom: 2px;
}

.gg-context-menu-item,
.git-graph-context-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 5px 10px;
  border: none;
  border-radius: 4px;
  background: transparent;
  color: var(--gg-text-normal);
  font-family: var(--gg-font-sans);
  font-size: 12px;
  text-align: left;
  cursor: pointer;
  box-sizing: border-box;
}

.gg-context-menu-item:hover,
.git-graph-context-item:hover {
  background: var(--gg-accent);
  color: #ffffff;
}

.gg-context-menu-item:disabled,
.git-graph-context-item:disabled {
  opacity: 0.45;
  cursor: not-allowed;
  pointer-events: auto;
}

.gg-context-menu-item:disabled:hover,
.git-graph-context-item:disabled:hover {
  background: transparent;
  color: var(--gg-text-normal);
}

.gg-context-menu-item.danger,
.git-graph-context-item--danger {
  color: #fca5a5;
}

.gg-context-menu-item.danger:hover {
  background: rgba(239, 68, 68, 0.8);
  color: #ffffff;
}

.gg-context-menu-sep,
.git-graph-context-sep {
  height: 1px;
  margin: 3px 4px;
  background: var(--gg-border-subtle);
}

/* Modals */
.gg-modal-backdrop,
.git-graph-modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 100;
  background: rgba(0, 0, 0, 0.65);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  box-sizing: border-box;
}

.gg-modal,
.git-graph-modal {
  width: 100%;
  max-width: 520px;
  max-height: 85vh;
  overflow-y: auto;
  border-radius: 8px;
  border: 1px solid var(--gg-border-strong);
  background: #202228;
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.7);
  padding: 18px;
  display: flex;
  flex-direction: column;
  gap: 14px;
  box-sizing: border-box;
}

.gg-modal-header {
  font-size: 14px;
  font-weight: 600;
  color: #ffffff;
  border-bottom: 1px solid var(--gg-border-subtle);
  padding-bottom: 8px;
}

.gg-modal-body {
  display: flex;
  flex-direction: column;
  gap: 10px;
  font-size: 12.5px;
}

.gg-modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  padding-top: 8px;
  border-top: 1px solid var(--gg-border-subtle);
}

.git-graph-form-row {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 12px;
}

/* Empty states */
.gg-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  padding: 40px;
  color: var(--gg-text-muted);
  font-size: 13px;
  text-align: center;
}
/* Utility & component layout classes (avoids inline styles) */
.gg-flex-row {
  display: flex;
  align-items: center;
}
.gg-flex-col {
  display: flex;
  flex-direction: column;
}
.gg-gap-4 { gap: 4px; }
.gg-gap-6 { gap: 6px; }
.gg-gap-8 { gap: 8px; }
.gg-gap-16 { gap: 16px; }
.gg-margin-0 { margin: 0; }
.gg-margin-top-6 { margin-top: 6px; }
.gg-font-10 { font-size: 10px; }
.gg-font-11 { font-size: 11px; }
.gg-font-12 { font-size: 12px; }
.gg-font-13 { font-size: 13px; }
.gg-text-muted { color: var(--gg-text-muted); }
.gg-text-secondary { color: var(--text-secondary, var(--gg-text-muted)); }
.gg-ellipsis {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.gg-overflow-hidden { overflow: hidden; }
.gg-flex-shrink-0 { flex-shrink: 0; }
.gg-flex-1 { flex: 1; }
.gg-pad-12 { padding: 12px; }
.gg-pad-16 { padding: 16px; }
.gg-diff-half-width { width: 50%; }
.gg-find-input-width { width: 230px; }
.gg-find-count-badge {
  font-size: 11px;
  color: var(--gg-text-muted);
  min-width: 52px;
  text-align: center;
}
.gg-modal-width-settings { width: 560px; }
.gg-remote-name-width { width: 110px; }
.gg-issue-prefix-width { width: 150px; }
.gg-remote-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 6px 8px;
  background: var(--bg-secondary, #0f1318);
  border-radius: 4px;
  border: 1px solid var(--border-color, #252b35);
}
.gg-issue-rule-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 11px;
}
.gg-file-badge {
  opacity: 0.6;
  margin-left: 6px;
  font-size: 10px;
}
.gg-file-row-content {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
}
.gg-btn-compact-10 {
  padding: 1px 4px;
  font-size: 10px;
}
.gg-btn-compact-11 {
  padding: 2px 6px;
  font-size: 11px;
}
.gg-btn-pad-8 {
  padding: 2px 8px;
  font-size: 11px;
}
.gg-branch-scroll-list {
  max-height: 160px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.gg-branch-filter-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.gg-control-project-label {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.gg-control-muted-label {
  color: var(--text-muted, var(--gg-text-muted));
  font-size: 11px;
}
.gg-commit-hash-auto { width: auto; }
.gg-context-overlay-fixed {
  position: fixed;
  inset: 0;
  z-index: 99;
}
`;var M=globalThis.__ZCC_HOST_REACT__,oe=M,dn=M.Children,gn=M.Component,pn=M.Fragment,mn=M.StrictMode,un=M.Suspense,hn=M.cloneElement,fn=M.createContext,bn=M.createElement,xn=M.createRef,vn=M.forwardRef,wn=M.isValidElement,yn=M.lazy,Cn=M.memo,kn=M.startTransition,K=M.useCallback,Rn=M.useContext,Sn=M.useDebugValue,Nn=M.useDeferredValue,W=M.useEffect,Dn=M.useId,Tn=M.useImperativeHandle,Pn=M.useInsertionEffect,at=M.useLayoutEffect,Q=M.useMemo,Gn=M.useReducer,H=M.useRef,m=M.useState,An=M.useSyncExternalStore,Mn=M.useTransition,Ln=M.version;function ko(e){if(typeof document>"u")return!1;let t=document.createElement("textarea");t.value=e,t.style.position="fixed",t.style.top="-9999px",t.setAttribute("readonly",""),document.body.appendChild(t);try{return t.select(),document.execCommand("copy")}catch{return!1}finally{document.body.removeChild(t)}}async function st(e){try{if(navigator.clipboard?.writeText)return await navigator.clipboard.writeText(e),!0}catch{}return ko(e)}var lt=["#0085d9","#d9008f","#00d90a","#d98500","#a300d9","#ff0000","#00d9cc","#e138e8","#85d900","#dc5b23","#6f24d6","#ffcc00"];function ct(e,t,n=lt){let i=n.length>0?n:lt,a=new Map;e.forEach((f,u)=>a.set(f.hash,u));let l=new Set;if(t&&a.has(t)){let f=[t],u=0;for(l.add(t);u<f.length;){let y=f[u++],C=a.get(y);if(C!==void 0)for(let A of e[C].parents)l.has(A)||(l.add(A),a.has(A)&&f.push(A))}}let r=[],d=[],c=[],b=0,p=0,h=()=>{let f=i[b%i.length];return b+=1,f},v=f=>{let u=r.findIndex(C=>C===null);if(u>=0)return r[u]=f,u>p&&(p=u),u;let y=r.length;return r.push(f),y>p&&(p=y),y};for(let f=0;f<e.length;f++){let u=e[f],y=[];for(let N=0;N<r.length;N++)r[N]?.targetHash===u.hash&&y.push(N);let C,A;if(y.length>0){C=y[0],A=u.isUncommitted?"#8a94a6":r[C].color;for(let N of y){let z=r[N];c.push({fromRow:z.fromRow,fromLane:z.fromLane,toRow:f,toLane:C,color:z.color,isUncommitted:z.isUncommitted}),r[N]=null}}else A=u.isUncommitted?"#8a94a6":h(),C=v({targetHash:u.hash,color:A,fromRow:f,fromLane:0,isUncommitted:u.isUncommitted}),r[C]=null;d.push({commit:u,row:f,lane:C,color:A,isAncestorOfHead:u.isUncommitted||(t?l.has(u.hash):!0),isMerge:u.parents.length>1}),u.parents.filter(N=>a.has(N)).forEach((N,z)=>{if(z===0)r[C]={targetHash:N,color:u.isUncommitted?h():A,fromRow:f,fromLane:C,isUncommitted:u.isUncommitted};else{let B=r.findIndex(L=>L?.targetHash===N),q=B>=0?r[B].color:h();v({targetHash:N,color:q,fromRow:f,fromLane:C})}})}return{nodes:d,segments:c,maxLane:p}}function dt(e){let{segment:t,rowHeight:n,laneWidth:i,padX:a,style:l,expandedRow:r=-1,detailsHeight:d=0}=e,c=u=>r>=0&&d>0&&u>r?u*n+d+n/2:u*n+n/2,b=a+t.fromLane*i,p=c(t.fromRow),h=a+t.toLane*i,v=c(t.toRow);if(b===h)return`M ${b} ${p} L ${h} ${v}`;if(l==="angular"){let u=p+n*.5;return u>=v?`M ${b} ${p} L ${h} ${v}`:`M ${b} ${p} L ${b} ${u} L ${h} ${v}`}if(t.toRow-t.fromRow<=1){if(r>=0&&d>0&&t.fromRow<=r&&t.toRow>r){let C=p+n,A=p+n*.45,w=C-n*.45;return`M ${b} ${p} C ${b} ${A}, ${h} ${w}, ${h} ${C} L ${h} ${v}`}let u=p+n*.5,y=v-n*.5;return`M ${b} ${p} C ${b} ${u}, ${h} ${y}, ${h} ${v}`}if(t.toLane>t.fromLane){let u=p+n,y=p+n*.45,C=u-n*.45;return`M ${b} ${p} C ${b} ${y}, ${h} ${C}, ${h} ${u} L ${h} ${v}`}else{let u=v-n,y=u+n*.45,C=v-n*.45;return`M ${b} ${p} L ${b} ${u} C ${b} ${y}, ${h} ${C}, ${h} ${v}`}}var Ro={":art:":"\u{1F3A8}",":zap:":"\u26A1",":fire:":"\u{1F525}",":bug:":"\u{1F41B}",":ambulance:":"\u{1F691}\uFE0F",":sparkles:":"\u2728",":memo:":"\u{1F4DD}",":rocket:":"\u{1F680}",":lipstick:":"\u{1F484}",":tada:":"\u{1F389}",":white_check_mark:":"\u2705",":lock:":"\u{1F512}\uFE0F",":bookmark:":"\u{1F516}",":rotating_light:":"\u{1F6A8}",":construction:":"\u{1F6A7}",":green_heart:":"\u{1F49A}",":arrow_down:":"\u2B07\uFE0F",":arrow_up:":"\u2B06\uFE0F",":pushpin:":"\u{1F4CC}",":construction_worker:":"\u{1F477}",":chart_with_upwards_trend:":"\u{1F4C8}",":recycle:":"\u267B\uFE0F",":heavy_plus_sign:":"\u2795",":heavy_minus_sign:":"\u2796",":wrench:":"\u{1F527}",":hammer:":"\u{1F528}",":globe_with_meridians:":"\u{1F310}",":pencil2:":"\u270F\uFE0F",":rewind:":"\u23EA\uFE0F",":twisted_rightwards_arrows:":"\u{1F500}",":package:":"\u{1F4E6}\uFE0F",":alien:":"\u{1F47D}\uFE0F",":truck:":"\u{1F69A}",":page_facing_up:":"\u{1F4C4}",":boom:":"\u{1F4A5}",":bento:":"\u{1F371}",":wheelchair:":"\u267F\uFE0F",":bulb:":"\u{1F4A1}",":speech_balloon:":"\u{1F4AC}",":card_file_box:":"\u{1F5C3}\uFE0F",":loud_sound:":"\u{1F50A}",":mute:":"\u{1F507}",":Coffin:":"\u26B0\uFE0F",":test_tube:":"\u{1F9EA}",":necktie:":"\u{1F454}",":stethoscope:":"\u{1FA7A}",":bricks:":"\u{1F9F1}"};function So(e){return e.replace(/:[a-z0-9_+-]+:/gi,t=>{let n=t.toLowerCase();return Ro[n]??t})}function No(e){return/^https?:\/\//i.test(e.trim())}var Do=4096,Le=new Map;function To(e){if(Le.has(e))return Le.get(e)??null;let t;try{t=new RegExp(e,"g")}catch{t=null}return Le.set(e,t),t}function ke(e,t=[]){let n=So(e),i=[],a=/(`[^`]+`|https?:\/\/[^\s)]+)/g,l=0,r,d=c=>{if(c){if(t.length===0){i.push({kind:"text",text:c});return}if(c.length>Do){i.push({kind:"text",text:c});return}for(let b of t){let p=To(b.pattern);if(!p)continue;p.lastIndex=0;let h=0,v,f=[];for(;(v=p.exec(c))!==null;){v.index>h&&f.push({kind:"text",text:c.slice(h,v.index)});let u=b.urlTemplate;if(v.forEach((y,C)=>{y!==void 0&&(u=u.replace(new RegExp(`\\$${C}`,"g"),y))}),No(u)?f.push({kind:"link",text:v[0],href:u}):f.push({kind:"text",text:v[0]}),h=v.index+v[0].length,v[0].length===0)break}if(f.length>0){h<c.length&&f.push({kind:"text",text:c.slice(h)}),i.push(...f);return}}i.push({kind:"text",text:c})}};for(;(r=a.exec(n))!==null;){r.index>l&&d(n.slice(l,r.index));let c=r[0];c.startsWith("`")&&c.endsWith("`")?i.push({kind:"code",text:c.slice(1,-1)}):i.push({kind:"link",text:c,href:c}),l=r.index+c.length}return l<n.length&&d(n.slice(l)),i.length>0?i:[{kind:"text",text:n}]}function gt(e,t){let n={name:"",path:"",kind:"folder",children:[]};for(let a of e){let l=a.newPath.split("/").filter(Boolean),r=n,d="";for(let c=0;c<l.length;c++){let b=l[c];if(d=d?`${d}/${b}`:b,c===l.length-1)r.children.push({name:b,path:a.newPath,kind:"file",children:[],fileChange:a});else{let h=r.children.find(v=>v.kind==="folder"&&v.name===b);h||(h={name:b,path:d,kind:"folder",children:[]},r.children.push(h)),r=h}}}function i(a){return a.map(r=>{if(r.kind==="file")return r;let d={...r,children:i(r.children)};for(;t&&d.children.length===1&&d.children[0].kind==="folder";){let c=d.children[0];d={name:`${d.name}/${c.name}`,path:c.path,kind:"folder",children:c.children}}return d}).sort((r,d)=>r.kind!==d.kind?r.kind==="folder"?-1:1:r.name.localeCompare(d.name))}return i(n.children)}function pt(e){let t=[],n=0,i=e.lines;for(;n<i.length;){let a=i[n];if(a.type==="context"){t.push({leftLineNumber:a.oldLineNumber,leftContent:a.content,leftType:"context",rightLineNumber:a.newLineNumber,rightContent:a.content,rightType:"context"}),n+=1;continue}if(a.type==="meta"){t.push({leftLineNumber:null,leftContent:a.content,leftType:"meta",rightLineNumber:null,rightContent:a.content,rightType:"meta"}),n+=1;continue}let l=[],r=[];for(;n<i.length&&i[n].type==="del";)l.push(i[n]),n+=1;for(;n<i.length&&i[n].type==="add";)r.push(i[n]),n+=1;let d=Math.max(l.length,r.length);for(let c=0;c<d;c++){let b=l[c],p=r[c];t.push({leftLineNumber:b?b.oldLineNumber:null,leftContent:b?b.content:"",leftType:b?"del":"empty",rightLineNumber:p?p.newLineNumber:null,rightContent:p?p.content:"",rightType:p?"add":"empty"})}}return t}function fe(e,t,n=Date.now()){if(!e)return"";let i=new Date(e*1e3);if(t==="iso")return i.toISOString().slice(0,16).replace("T"," ");if(t==="datetime")return i.toLocaleString();let a=Math.max(0,Math.floor((n-e*1e3)/1e3));if(a<60)return"just now";let l=Math.floor(a/60);if(l<60)return`${l}m ago`;let r=Math.floor(l/60);if(r<24)return`${r}h ago`;let d=Math.floor(r/24);if(d<30)return`${d}d ago`;let c=Math.floor(d/30);return c<12?`${c}mo ago`:`${Math.floor(d/365)}y ago`}var be={date:125,author:130,commit:74},mt={description:{min:150,max:1200},date:{min:60,max:500},author:{min:60,max:500},commit:{min:50,max:500}};var Po=["#0085d9","#d9008f","#00d90a","#d98500","#a300d9","#ff0000","#00d9cc","#e138e8","#85d900","#dc5b23","#6f24d6","#ffcc00"],$e={graphStyle:"rounded",initialLoadCommits:300,loadMoreCommits:100,muteNonAncestors:!1,muteMergeCommits:!0,commitDetailsLocation:"docked",fileViewType:"tree",compactFolders:!0,diffViewMode:"unified",maxDepthOfRepoSearch:2,dateType:"author",dateFormat:"relative",fetchAndPrune:!1,fetchAndPruneTags:!1,signCommits:!1,signTags:!1,useMailmap:!0,graphColors:Po,columnWidths:be},ut={selectedBranches:[],showRemoteBranches:!0,showStashes:!0,showTags:!0,showUncommittedChanges:!0,showUntrackedFiles:!0,onlyFollowFirstParent:!1,commitOrdering:"date",issueLinkingRules:[],pullRequestConfig:{provider:"github",remoteName:"origin",targetBranch:"main"}};function ht(e,t){return Math.max(t.min,Math.min(t.max,e))}function Re(){let e=H(null);return W(()=>()=>e.current?.(),[]),K((t,n)=>{let{axis:i,startSize:a,edge:l,limits:r,onResize:d,onEnd:c}=n;t.preventDefault(),e.current?.();let b=w=>i==="x"?w.clientX:w.clientY,p=b(t),h=l==="end"?1:-1,v=a,{cursor:f,userSelect:u}=document.body.style;document.body.style.cursor=i==="x"?"col-resize":"row-resize",document.body.style.userSelect="none";let y=w=>{v=ht(Math.round(a+h*(b(w)-p)),r()),d(v)},C=()=>{window.removeEventListener("mousemove",y),window.removeEventListener("mouseup",A),document.body.style.cursor=f,document.body.style.userSelect=u,e.current=null},A=()=>{C(),c(v)};e.current=C,window.addEventListener("mousemove",y),window.addEventListener("mouseup",A)},[])}var ft=globalThis.__ZCC_HOST_REACT__,ne=ft.Fragment;function o(e,t,n){return ft.createElement(e,n===void 0?t:{...t,key:n})}var s=o;var bt="zcc.gitTree.commitDetailsFilesWidth",xt="zcc.gitTree.commitDetailsFilesHeight",Ie="zcc.gitTree.commitDetailsHeight",_e="zcc.gitTree.commitDetailsWidth",Fe=200,Se=100,Go=260,Ao=320;function vt(e){try{if(typeof localStorage>"u")return null;let t=Number(localStorage.getItem(e));return Number.isFinite(t)&&t>0?t:null}catch{return null}}function se(e,t){try{if(typeof localStorage>"u")return;t===null?localStorage.removeItem(e):localStorage.setItem(e,String(t))}catch{}}function wt(e,t){if(!e.length)return 290;let n=0;for(let i of e){let a=t==="list"?i.oldPath!==i.newPath?`${i.oldPath} \u2192 ${i.newPath}`:i.newPath:i.newPath.split("/").pop()||i.newPath;a.length>n&&(n=a.length)}return Math.max(260,Math.min(650,Math.round(n*7.8+120)))}function yt({mode:e,details:t,comparison:n,loading:i,inline:a,fileViewType:l,compactFolders:r,diffViewMode:d,dateFormat:c,issueRules:b,codeReview:p,selectedFilePath:h,fileDiff:v,loadingDiff:f,fileContent:u,loadingContent:y,onSelectFile:C,onLoadFileContent:A,onMarkResolved:w,onChangeFileViewType:N,onToggleCompactFolders:z,onChangeDiffViewMode:B,onStartCodeReview:q,onToggleReviewedFile:L,onEndCodeReview:I,onSelectParentHash:V,onAskAgent:E,onCopyText:O,onClose:_}){let[X,J]=m({}),[k,Z]=m("diff"),de=H(null),ie=H(null),ee=H(null),P=H(null),T=Q(()=>e==="comparison"?n?.fileChanges??[]:t?.fileChanges??[],[e,t,n]),g=e==="comparison"?`${n?.fromHash??""}..${n?.toHash??""}`:t?.hash??"",[G,j]=m(()=>vt(Ie)),[re,xe]=m(()=>vt(_e)),[ue,po]=m(!1),[We,De]=m(!1),[Te,Ue]=m(()=>wt(T,l)),[qe,Pe]=m(!1),[Ge,Ve]=m(()=>{let x=T.length*28+48;return Math.min(260,Math.max(Se,x))}),Ke=H(g);W(()=>{Ke.current!==g&&(Ke.current=g,De(!1),Pe(!1))},[g]);let ve=Re();W(()=>{let x=ee.current;if(!x)return;let R=()=>{x&&x.clientWidth>0&&po(x.clientWidth<=640)};if(R(),window.addEventListener("resize",R),typeof ResizeObserver<"u"){let S=new ResizeObserver(R);return S.observe(x),()=>{window.removeEventListener("resize",R),S.disconnect()}}return()=>window.removeEventListener("resize",R)},[]),at(()=>{if(T.length===0)return;let x=()=>{let S=P.current,F=ee.current;if(!(!S||!F))if(ue){if(qe)return;let Y=F.clientHeight>0?F.clientHeight:500,te=Math.floor(Y*.5),ae=0,we=S.querySelectorAll(".gg-file-row, .gg-folder-row");we.length>0?(we.forEach(Me=>{ae+=(Me.offsetHeight||26)+2}),ae+=8):ae=T.length*26+8;let ye=Math.max(S.scrollHeight+48,ae+48),ge=ye>te?te:Math.max(Se,ye),he=Math.max(Se,Math.min(Math.floor(Y*.8),ge));Ve(he)}else{if(We)return;let Y=0;S.querySelectorAll(".gg-file-row, .gg-folder-row").forEach(ge=>{let he=ge.querySelector(".gg-file-path");if(he){let Me=Math.max(0,he.scrollWidth-he.clientWidth),Qe=ge.offsetWidth+Me;Qe>Y&&(Y=Qe)}else ge.scrollWidth>Y&&(Y=ge.scrollWidth)});let ae=Y>0?Y+24:0;ae<=0&&(ae=wt(T,l));let we=F.clientWidth>0?Math.floor(F.clientWidth*.6):650,ye=Math.max(Fe,Math.min(Math.max(Fe,we),ae));Ue(ye)}};x();let R=requestAnimationFrame(x);return()=>cancelAnimationFrame(R)},[T,l,r,We,qe,ue]);let mo=x=>ve(x,{axis:"y",edge:"end",startSize:Ge,limits:()=>({min:Se,max:Math.floor((ee.current?.clientHeight||600)*.8)}),onResize:R=>{Ve(R),Pe(!0)},onEnd:R=>se(xt,R)}),uo=()=>{Pe(!1),se(xt,null)},ho=x=>ve(x,{axis:"x",edge:"end",startSize:Te,limits:()=>{let R=ee.current?.clientWidth;return{min:Fe,max:R?Math.floor(R*.75):800}},onResize:R=>{Ue(R),De(!0)},onEnd:R=>se(bt,R)}),fo=()=>{De(!1),se(bt,null)},Xe=(x,R)=>ve(x,{axis:"y",edge:R,startSize:ie.current?.offsetHeight??(G||480),limits:()=>({min:Go,max:Math.round(window.innerHeight*.88)}),onResize:j,onEnd:S=>se(Ie,S)}),Ye=()=>{j(null),se(Ie,null)},bo=x=>ve(x,{axis:"x",edge:"start",startSize:ie.current?.offsetWidth??(re||500),limits:()=>({min:Ao,max:Math.round(window.innerWidth*.8)}),onResize:xe,onEnd:R=>se(_e,R)}),xo=()=>{xe(null),se(_e,null)},vo=Q(()=>{let x={};return G&&(x.height=`${G}px`,x.maxHeight="88vh"),!a&&re&&(x.width=`${re}px`,x.maxWidth="80%"),Object.keys(x).length>0?x:void 0},[a,G,re]);W(()=>{h&&de.current&&de.current?.scrollIntoView?.({behavior:"smooth",block:"nearest"})},[h]);let wo=Q(()=>gt(T,r),[T,r]),Ae=Q(()=>new Set(p?.reviewedFiles??[]),[p]),yo=x=>{J(R=>({...R,[x]:!R[x]}))},Co=x=>ke(x,b).map((S,F)=>S.kind==="code"?o("code",{children:S.text},F):S.kind==="link"&&S.href?o("a",{href:S.href,target:"_blank",rel:"noreferrer",children:S.text},F):o(oe.Fragment,{children:S.text},F)),Ze=(x,R,S=0)=>{let F=h===x.newPath,Y=Ae.has(x.newPath);return s("div",{className:`gg-file-row ${F?"selected":""}`,style:{paddingLeft:`${12+S*14}px`},onClick:()=>{C(x),k==="source"&&A?.(x.newPath)},"data-testid":`gg-file-row-${x.newPath}`,children:[p&&o("input",{type:"checkbox",checked:Y,onClick:te=>te.stopPropagation(),onChange:te=>L(x.newPath,te.target.checked),title:"Mark file as reviewed"}),o("span",{className:`gg-file-status gg-file-status-${x.status}`,children:x.conflicted?"!":x.status}),s("span",{className:"gg-file-path",style:{textDecoration:Y?"line-through":void 0,opacity:Y?.65:1},title:x.oldPath!==x.newPath?`${x.oldPath} \u2192 ${x.newPath}`:x.newPath,children:[R,x.conflicted&&o("span",{className:"gg-file-conflict",children:"(conflict)"}),x.staged!==void 0&&s("span",{className:"gg-file-badge",children:["(",x.staged?"staged":"unstaged",")"]})]}),s("span",{className:"gg-file-stat",children:[x.additions!==null&&x.additions>0&&s("span",{className:"gg-stat-add",children:["+",x.additions]}),x.deletions!==null&&x.deletions>0&&s("span",{className:"gg-stat-del",children:["-",x.deletions]})]}),x.conflicted&&w&&o("button",{type:"button",className:"gg-btn gg-btn-compact-10",title:"Stage this file as resolved",onClick:te=>{te.stopPropagation(),w(x.newPath)},children:"Mark resolved"}),o("button",{type:"button",className:"gg-btn gg-btn-icon gg-btn-compact-10",title:"Copy File Path",onClick:te=>{te.stopPropagation(),O(x.newPath,"File path")},children:"\u{1F4CB}"})]},`${x.newPath}:${x.staged?"staged":"work"}`)},Je=(x,R=0)=>x.map(S=>{if(S.kind==="file"&&S.fileChange)return Ze(S.fileChange,S.name,R);let F=!!X[S.path];return s(oe.Fragment,{children:[s("div",{className:"gg-folder-row",style:{paddingLeft:`${12+R*14}px`},onClick:()=>yo(S.path),children:[o("span",{children:F?"\u25B8":"\u25BE"}),s("span",{children:["\u{1F4C1} ",S.name]})]}),!F&&Je(S.children,R+1)]},`folder:${S.path}`)});return s("div",{ref:ie,className:`gg-details-pane ${a?"gg-details-inline inline":""}`,style:vo,"data-testid":"gg-details-pane",children:[o("div",{className:"gg-details-top-resizer",onMouseDown:x=>Xe(x,"start"),onDoubleClick:Ye,title:"Drag to resize height \xB7 Double-click to reset","data-testid":"gg-details-top-resizer"}),a&&o("div",{className:"gg-details-bottom-resizer",onMouseDown:x=>Xe(x,"end"),onDoubleClick:Ye,title:"Drag to resize height \xB7 Double-click to reset","data-testid":"gg-details-bottom-resizer"}),!a&&o("div",{className:"gg-details-left-resizer",onMouseDown:bo,onDoubleClick:xo,title:"Drag to resize pane width \xB7 Double-click to reset","data-testid":"gg-details-left-resizer"}),s("div",{className:"gg-details-header",children:[o("div",{className:"gg-details-header-title",children:e==="comparison"&&n?s(ne,{children:[o("span",{children:"Comparing"}),o("span",{className:"gg-commit-hash gg-commit-hash-auto",children:n.fromHash.slice(0,7)}),o("span",{children:"\u2194"}),o("span",{className:"gg-commit-hash gg-commit-hash-auto",children:n.toHash.slice(0,7)})]}):t?s(ne,{children:[o("span",{children:t.hash==="*"?"Uncommitted Changes":`Commit ${t.abbreviatedHash}`}),t.signature&&s("span",{className:"gg-ref-badge gg-ref-tag",title:t.signature.signer||t.signature.label,children:["\u{1F512} ",t.signature.label]})]}):o("span",{children:"Commit Details"})}),s("div",{className:"gg-flex-row gg-gap-4 gg-flex-shrink-0",children:[o("button",{type:"button",className:"gg-btn gg-btn-primary",onClick:()=>E(h??void 0),title:"Spawn a Zana Agent thread with this commit and diff context","data-testid":"gg-ask-agent-btn",children:"\u2728 Ask Agent"}),p?s("button",{type:"button",className:"gg-btn",onClick:I,title:"End Code Review","data-testid":"gg-end-review-btn",children:["\u2713 End Review (",Ae.size,"/",T.length,")"]}):o("button",{type:"button",className:"gg-btn",onClick:q,title:"Start Persistent Code Review","data-testid":"gg-start-review-btn",children:"\u{1F441} Code Review"}),o("button",{type:"button",className:"gg-btn gg-btn-icon",onClick:_,title:"Close Details (Esc)","data-testid":"gg-close-details-btn",children:"\u2715"})]})]}),i?o("div",{className:"gg-empty",children:"Loading commit details\u2026"}):s("div",{className:"gg-details-body",children:[e==="single"&&t&&t.hash!=="*"&&s("div",{className:"gg-details-meta",children:[s("div",{className:"gg-details-meta-grid",children:[o("span",{className:"gg-details-meta-label",children:"Commit:"}),s("span",{children:[o("code",{children:t.hash})," ",o("button",{type:"button",className:"gg-btn gg-btn-icon gg-btn-compact-10",onClick:()=>O(t.hash,"Commit hash"),children:"Copy"})]}),o("span",{className:"gg-details-meta-label",children:"Parents:"}),o("span",{children:t.parents.length===0?"None (root commit)":t.parents.map((x,R)=>s(oe.Fragment,{children:[R>0&&", ",o("span",{className:"gg-parent-link",onClick:()=>V(x),children:x.slice(0,8)})]},x))}),o("span",{className:"gg-details-meta-label",children:"Author:"}),s("span",{children:[t.authorName," <",t.authorEmail,"> (",fe(t.authorDate,c),")"]}),o("span",{className:"gg-details-meta-label",children:"Committer:"}),s("span",{children:[t.committerName," <",t.committerEmail,"> (",fe(t.commitDate,c),")"]})]}),s("div",{className:"gg-details-message",children:[o("strong",{children:Co(t.subject)}),t.body?`

${t.body}`:""]})]}),s("div",{ref:ee,className:`gg-details-columns ${ue?"stacked":"side-by-side"}`,"data-testid":"gg-details-columns",children:[s("div",{className:"gg-details-col-files",style:ue?{height:`${Ge}px`,flexBasis:`${Ge}px`,width:"100%"}:{width:`${Te}px`,flexBasis:`${Te}px`},children:[s("div",{className:"gg-files-toolbar",children:[s("span",{children:["Changed Files (",T.length,")",p?` \u2022 Reviewed ${Ae.size}/${T.length}`:""]}),s("div",{className:"gg-flex-row gg-gap-4",children:[o("button",{type:"button",className:`gg-btn gg-btn-compact-11 ${l==="tree"?"gg-btn-active":""}`,onClick:()=>N("tree"),"data-testid":"gg-view-tree-btn",children:"Tree"}),o("button",{type:"button",className:`gg-btn gg-btn-compact-11 ${l==="list"?"gg-btn-active":""}`,onClick:()=>N("list"),"data-testid":"gg-view-list-btn",children:"List"}),l==="tree"&&o("button",{type:"button",className:`gg-btn gg-btn-compact-11 ${r?"gg-btn-active":""}`,onClick:z,title:"Compact single-child folders",children:"Compact"})]})]}),o("div",{ref:P,className:"gg-file-list","data-testid":"gg-file-list",children:T.length===0?o("div",{className:"gg-empty gg-pad-12",children:"No file changes in this commit."}):l==="tree"?Je(wo):T.map(x=>Ze(x,x.oldPath!==x.newPath?`${x.oldPath} \u2192 ${x.newPath}`:x.newPath,0))})]}),ue?o("div",{className:"gg-details-row-resizer",onMouseDown:mo,onDoubleClick:uo,title:"Drag to resize \xB7 Double-click to auto-split","data-testid":"gg-details-row-resizer"}):o("div",{className:"gg-details-col-resizer",onMouseDown:ho,onDoubleClick:fo,title:"Drag to resize column \xB7 Double-click to auto-fit","data-testid":"gg-details-col-resizer"}),o("div",{className:"gg-details-col-diff",children:h?s("div",{className:"gg-diff-viewer","data-testid":"gg-diff-viewer",ref:de,children:[s("div",{className:"gg-diff-toolbar",children:[o("span",{style:{fontFamily:"var(--font-mono, monospace)",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",fontWeight:600},title:h,children:h}),s("div",{className:"gg-flex-row gg-gap-4",children:[o("button",{type:"button",className:`gg-btn gg-btn-pad-8 ${k==="diff"?"gg-btn-active":""}`,onClick:()=>Z("diff"),"data-testid":"gg-view-diff-btn",title:"View diff changes",children:"Diff"}),o("button",{type:"button",className:`gg-btn gg-btn-pad-8 ${k==="source"?"gg-btn-active":""}`,onClick:()=>{Z("source"),h&&!u&&A?.(h)},"data-testid":"gg-view-source-btn",title:"View full source code",children:"Source Code"}),k==="diff"&&s(ne,{children:[o("button",{type:"button",className:`gg-btn gg-btn-compact-11 ${d==="unified"?"gg-btn-active":""}`,onClick:()=>B("unified"),"data-testid":"gg-diff-unified-btn",children:"Unified"}),o("button",{type:"button",className:`gg-btn gg-btn-compact-11 ${d==="split"?"gg-btn-active":""}`,onClick:()=>B("split"),"data-testid":"gg-diff-split-btn",children:"Split"})]}),o("button",{type:"button",className:"gg-btn gg-btn-icon gg-btn-compact-11",title:k==="source"?"Copy file content":"Copy diff",onClick:()=>O(k==="source"?u?.content??"":v?.rawDiff??"",k==="source"?"Source code":"Diff"),children:"\u{1F4CB}"})]})]}),o("div",{className:"gg-diff-content-scroll",children:k==="source"?y?o("div",{className:"gg-empty gg-pad-16",children:"Loading source code\u2026"}):u?u.isBinary?o("div",{className:"gg-empty gg-pad-16",children:"Binary file \u2014 cannot display text content."}):o("table",{className:"gg-source-table","data-testid":"gg-source-code-table",children:o("tbody",{children:u.content.split(/\r?\n/).map((x,R)=>s("tr",{className:"gg-source-line",children:[o("td",{className:"gg-diff-gutter",children:R+1}),o("td",{className:"gg-diff-code",children:x||" "})]},R))})}):o("div",{className:"gg-empty gg-pad-16",children:"No source code available for this file."}):f?o("div",{className:"gg-empty gg-pad-16",children:"Loading diff\u2026"}):v?v.isBinary?o("div",{className:"gg-empty gg-pad-16",children:"Binary file changed \u2014 inline text diff not available."}):v.hunks.length===0?o("div",{className:"gg-empty gg-pad-16",children:"No textual diff hunks (empty file or mode-only change)."}):d==="unified"?o("table",{className:"gg-diff-table","data-testid":"gg-diff-unified-table",children:o("tbody",{children:v.hunks.map((x,R)=>s(oe.Fragment,{children:[o("tr",{className:"gg-diff-hunk-header",children:o("td",{colSpan:3,className:"gg-diff-code",children:x.header})}),x.lines.map((S,F)=>s("tr",{className:S.type==="add"?"gg-diff-line-add":S.type==="del"?"gg-diff-line-del":"",children:[o("td",{className:"gg-diff-gutter",children:S.oldLineNumber??""}),o("td",{className:"gg-diff-gutter",children:S.newLineNumber??""}),o("td",{className:"gg-diff-code",children:S.type==="add"?`+${S.content}`:S.type==="del"?`-${S.content}`:` ${S.content}`})]},`${R}-${F}`))]},R))})}):o("table",{className:"gg-diff-table","data-testid":"gg-diff-split-table",children:o("tbody",{children:v.hunks.map((x,R)=>{let S=pt(x);return s(oe.Fragment,{children:[o("tr",{className:"gg-diff-hunk-header",children:o("td",{colSpan:4,className:"gg-diff-code",children:x.header})}),S.map((F,Y)=>s("tr",{children:[o("td",{className:`gg-diff-gutter ${F.leftType==="del"?"gg-diff-line-del":""}`,children:F.leftLineNumber??""}),o("td",{className:`gg-diff-code gg-diff-half-width ${F.leftType==="del"?"gg-diff-line-del":""}`,children:F.leftContent}),o("td",{className:`gg-diff-gutter ${F.rightType==="add"?"gg-diff-line-add":""}`,children:F.rightLineNumber??""}),o("td",{className:`gg-diff-code gg-diff-half-width ${F.rightType==="add"?"gg-diff-line-add":""}`,children:F.rightContent})]},`${R}-${Y}`))]},R)})})}):o("div",{className:"gg-empty gg-pad-16",children:"Select a file to inspect its diff."})})]}):o("div",{className:"gg-empty",style:{height:"100%",display:"flex",alignItems:"center",justifyContent:"center",padding:"24px"},children:"Select a file from the list to inspect changes."})})]})]})]})}function Mo(e){switch(e.type){case"head":return{className:`gg-ref-head ${e.isHead?"is-current":""}`,icon:e.isHead?"\u25CF":"\u2442",name:e.name,title:e.isHead?`Current branch: ${e.name}`:`Branch: ${e.name} (Double-click to checkout)`};case"remote":{let t=e.remote?`${e.remote}/${e.name}`:e.name;return{className:"gg-ref-remote",icon:"\u2601",name:t,title:`Remote branch: ${t}`}}case"tag":return{className:"gg-ref-tag",icon:"\u{1F3F7}",name:e.name,title:`Tag: ${e.name}`};case"stash":return{className:"gg-ref-stash",icon:"\u{1F4E6}",name:e.name,title:`Stash: ${e.name}`}}}function Lo(e,t,n){switch(t.type){case"head":return{kind:"branch",commit:e,ref:t,...n};case"remote":return{kind:"remote-branch",commit:e,ref:t,...n};case"tag":return{kind:"tag",commit:e,ref:t,...n};case"stash":return{kind:"stash",commit:e,selector:t.selector||t.name,...n}}}function Ct({commit:e,gitRef:t,onOpenMenu:n,onCheckoutBranch:i}){let{className:a,icon:l,name:r,title:d}=Mo(t);return s("span",{className:`gg-ref-badge ${a}`,title:d,onContextMenu:c=>{c.preventDefault(),c.stopPropagation(),n(Lo(e,t,{x:c.clientX,y:c.clientY}))},onDoubleClick:c=>{c.stopPropagation(),t.type==="head"&&!t.isHead&&i(t.name)},children:[o("span",{className:"gg-ref-icon",children:l}),o("span",{className:"gg-ref-name",children:r})]})}function le(e,t){return{...e===void 0?{flex:"1 1 0px",minWidth:"150px"}:{width:`${e}px`,minWidth:`${e}px`,maxWidth:`${e}px`,flex:`0 0 ${e}px`},padding:t,boxSizing:"border-box"}}function Eo({text:e,rules:t}){return ke(e,t).map((n,i)=>n.kind==="code"?o("code",{style:{background:"rgba(255,255,255,0.08)",padding:"0 4px",borderRadius:"3px",fontSize:"11px"},children:n.text},i):n.kind==="link"&&n.href?o("a",{href:n.href,target:"_blank",rel:"noreferrer",onClick:a=>a.stopPropagation(),style:{color:"var(--accent-color, #4da3ff)"},children:n.text},i):o(oe.Fragment,{children:n.text},i))}function $o(e,t,n){let{commit:i}=e;return i.isUncommitted?{kind:"uncommitted",commit:i,x:t,y:n}:i.isStash&&i.stashSelector?{kind:"stash",commit:i,selector:i.stashSelector,x:t,y:n}:{kind:"commit",commit:i,x:t,y:n}}function kt({node:e,graphWidth:t,widths:n,settings:i,issueRules:a,isSelected:l,isCompared:r,isMatch:d,onClick:c,onOpenMenu:b,onCheckoutBranch:p}){let{commit:h}=e,v=i.muteNonAncestors&&!e.isAncestorOfHead||i.muteMergeCommits&&e.isMerge,f=i.dateType==="commit"?h.commitDate:h.authorDate,u=["gg-commit-row",l&&"selected",r&&"compared",v&&"muted",d&&"search-match",h.isUncommitted&&"uncommitted"].filter(Boolean).join(" ");return s("div",{className:u,onClick:y=>c(h.hash,y.ctrlKey||y.metaKey),onContextMenu:y=>{y.preventDefault(),b($o(e,y.clientX,y.clientY))},"data-testid":`gg-commit-row-${h.abbreviatedHash}`,children:[o("div",{className:"gg-graph-spacer",style:le(t,"0")}),s("div",{className:"gg-commit-desc",style:le(n.description,"0 8px"),children:[h.refs.map((y,C)=>o(Ct,{commit:h,gitRef:y,onOpenMenu:b,onCheckoutBranch:p},`${y.type}:${y.remote??""}:${y.name}:${C}`)),o("span",{className:"gg-commit-subject",children:o(Eo,{text:h.subject,rules:a})})]}),o("div",{className:"gg-commit-date",style:le(n.date,"0 6px"),children:h.isUncommitted?"Working Tree":fe(f,i.dateFormat)}),o("div",{className:"gg-commit-author",style:le(n.author,"0 6px"),title:h.authorEmail,children:h.authorName}),o("div",{className:"gg-commit-hash",style:{...le(n.commit,"0 6px"),textAlign:"right"},children:h.abbreviatedHash})]})}var me=28,He=14,ze=14,Io=48,Rt="var(--bg-primary, #12151a)",St="#ffffff";function Oe(e){return Math.max(Io,ze*2+(e.maxLane+1)*He)}function Nt({layout:e,style:t,selectedHash:n,gap:i}){return s("svg",{className:"gg-svg-overlay",width:Oe(e),height:e.nodes.length*me+(i?.height??0),"data-testid":"gg-svg-dag",children:[e.segments.map((a,l)=>o("path",{d:dt({segment:a,rowHeight:me,laneWidth:He,padX:ze,style:t,expandedRow:i?.row,detailsHeight:i?.height}),fill:"none",stroke:a.color,strokeWidth:2,strokeDasharray:a.isUncommitted?"3 3":void 0},l)),e.nodes.map(a=>o(_o,{node:a,isSelected:n===a.commit.hash,offsetY:i&&a.row>i.row?i.height:0},a.commit.hash))]})}function _o(e){let{node:t,isSelected:n,offsetY:i}=e,{commit:a,color:l}=t,r=ze+t.lane*He,d=t.row*me+i+me/2,c={fill:Rt,strokeWidth:n?2.5:2},b=n?5.5:4.5;if(a.isUncommitted)return o("circle",{cx:r,cy:d,r:b,stroke:l,strokeDasharray:"2 2",...c});if(a.isStash){let p=n?5:4;return o("rect",{x:r-p,y:d-p,width:p*2,height:p*2,rx:2,stroke:l,...c})}return t.isMerge?s("g",{children:[o("circle",{cx:r,cy:d,r:b,stroke:n?St:l,...c}),o("circle",{cx:r,cy:d,r:2,fill:l})]}):o("circle",{cx:r,cy:d,r:n?5.5:a.isHead?5:4,fill:l,stroke:n||a.isHead?St:Rt,strokeWidth:n?2:a.isHead?1.5:1})}var Fo=340,Ho=12,zo=280;function Dt(e){let{commits:t,settings:n,columns:i,selectedHash:a,compareWithHash:l,inlineDetails:r}=e,{scrollRef:d,placeholder:c,loadMore:b}=e,p=H(null),[h,v]=m(Fo),f=jo(d,[t,!!c]),u=Q(()=>ct(t,e.headHash,n.graphColors),[t,e.headHash,n.graphColors]),y=Oe(u),C=r?l??a:null,A=C?t.findIndex(N=>N.hash===C):-1,w=A>=0?{row:A,height:h+Ho}:null;return s("div",{className:"gg-table-container",children:[o("div",{className:"gg-table-header-scroll",ref:p,children:o(Bo,{graphColumnWidth:y,columns:i})}),c||s("div",{className:"gg-table-scroll",ref:d,onScroll:N=>{let{scrollLeft:z}=N.currentTarget;f.setScrollLeft(z),p.current&&(p.current.scrollLeft=z)},children:[s("div",{className:"gg-rows-wrapper",children:[o(Nt,{layout:u,style:n.graphStyle,selectedHash:a,gap:w}),u.nodes.map(N=>s(oe.Fragment,{children:[o(kt,{node:N,graphWidth:y,widths:i.widths,settings:n,issueRules:e.issueRules,isSelected:a===N.commit.hash,isCompared:l===N.commit.hash,isMatch:e.matchingRows.has(N.row),onClick:e.onClick,onOpenMenu:e.onOpenMenu,onCheckoutBranch:e.onCheckoutBranch}),C===N.commit.hash&&o(Wo,{graphColumnWidth:y,viewport:f,onHeight:v,children:r})]},N.commit.hash))]}),b&&o("div",{className:"gg-load-more-row",children:o("button",{type:"button",className:"gg-btn",onClick:b.onClick,"data-testid":"gg-load-more-btn",children:b.label})})]})]})}var Oo=[{name:"description",label:"Description",resetHint:"auto-fit"},{name:"date",label:"Date",resetHint:"reset"},{name:"author",label:"Author",resetHint:"reset"},{name:"commit",label:"Commit",resetHint:"reset"}];function Bo(e){let{widths:t,activeColumn:n,descriptionRef:i,startResize:a,resetColumn:l}=e.columns;return s("div",{className:"gg-table-header",children:[o("div",{style:le(e.graphColumnWidth,"0 0 0 8px"),children:"Graph"}),Oo.map(({name:r,label:d,resetHint:c})=>s(oe.Fragment,{children:[o("div",{ref:r==="description"?i:void 0,style:{...le(t[r],r==="description"?"0 8px":"0 6px"),textAlign:r==="commit"?"right":void 0},children:d}),o("div",{className:`gg-col-resizer ${n===r?"active":""}`,title:`Resize ${d} \xB7 Double-click to ${c}`,"data-testid":`gg-col-resizer-${r}`,onMouseDown:b=>a(b,r),onDoubleClick:()=>l(r)})]},r))]})}function jo(e,t){let[n,i]=m(0),[a,l]=m(0);return W(()=>{let r=e.current;if(r)return Tt(r,()=>{i(r.clientWidth),l(r.scrollLeft)})},t),{width:n,scrollLeft:a,setScrollLeft:l}}function Tt(e,t){if(t(),typeof ResizeObserver>"u")return;let n=new ResizeObserver(t);return n.observe(e),()=>n.disconnect()}function Wo(e){let{graphColumnWidth:t,viewport:n,onHeight:i}=e,a=H(null);W(()=>{let d=a.current;if(d)return Tt(d,()=>{d.offsetHeight>0&&i(d.offsetHeight)})},[e.children,i]);let l=Math.max(t,n.scrollLeft)+8,r=n.width>0?Math.max(zo,n.scrollLeft+n.width-l-16):void 0;return o("div",{ref:a,className:"gg-inline-details-wrapper",style:{marginLeft:`${l}px`,width:r!==void 0?`${r}px`:void 0,maxWidth:r!==void 0?`${r}px`:"100%",marginBottom:"8px",boxSizing:"border-box"},children:e.children})}function Uo({ref:e},t){let n=e.name,i=n!==t.currentBranch;return{header:`Branch: ${n}`,entries:[i&&{label:"Checkout Branch",onSelect:()=>t.onRunAction({kind:"checkout-branch",branchName:n})},{label:"Rename Branch\u2026",onSelect:()=>t.onOpenDialog({kind:"rename-branch",branchName:n})},i&&{label:"Merge into Current Branch\u2026",onSelect:()=>t.onOpenDialog({kind:"merge-branch",branchName:n})},i&&{label:`Rebase Current Branch onto ${n}\u2026`,onSelect:()=>t.onOpenDialog({kind:"rebase-branch",ontoBranch:n})},{label:"Push Branch\u2026",onSelect:()=>t.onOpenDialog({kind:"push-branch",branchName:n})},{label:"Pull into Branch\u2026",onSelect:()=>t.onOpenDialog({kind:"pull-branch",branchName:n})},{label:"Create Pull Request\u2026",onSelect:()=>t.onOpenPullRequest(n)},"separator",{label:"Copy Branch Name",onSelect:()=>t.onCopyText(n,"Branch name")},i&&{label:"Delete Branch\u2026",danger:!0,onSelect:()=>t.onOpenDialog({kind:"delete-branch",branchName:n})}]}}function qo({ref:e},t){let n=e.remote||"origin",i=e.name,a=`${e.remote}/${i}`;return{header:`Remote Branch: ${a}`,entries:[{label:`Checkout Branch (Track ${a})`,onSelect:()=>t.onRunAction({kind:"checkout-branch",branchName:i,createAndTrackFrom:a})},{label:`Fetch into Local Branch (${i})`,onSelect:()=>t.onRunAction({kind:"fetch-into-local-branch",remote:n,remoteBranch:i,localBranch:i,force:!1})},{label:"Merge into Current Branch\u2026",onSelect:()=>t.onOpenDialog({kind:"merge-branch",branchName:a})},"separator",{label:"Copy Remote Branch Name",onSelect:()=>t.onCopyText(a,"Remote branch name")},{label:"Delete Remote Branch\u2026",danger:!0,onSelect:()=>t.onOpenDialog({kind:"confirm-action",title:`Delete Remote Branch ${n}/${i}?`,message:`This deletes the branch on ${n} for everyone who uses that remote.`,confirmLabel:"Delete Remote Branch",action:{kind:"delete-remote-branch",remote:n,branchName:i}})}]}}function Vo({ref:e},t){let n=e.name;return{header:`Tag: ${n}`,entries:[{label:"View Tag Details",onSelect:()=>t.onViewTagDetails(n)},{label:"Push Tag to origin",onSelect:()=>t.onRunAction({kind:"push-tag",tagName:n,remote:"origin"})},{label:"Copy Tag Name",onSelect:()=>t.onCopyText(n,"Tag name")},"separator",{label:"Delete Tag\u2026",danger:!0,onSelect:()=>t.onOpenDialog({kind:"confirm-action",title:`Delete Tag ${n}?`,message:"This deletes the local tag. Copies on remotes are kept.",confirmLabel:"Delete Tag",action:{kind:"delete-tag",tagName:n,deleteFromRemote:null}})}]}}function Ko({selector:e,commit:t},n){return{header:`Stash: ${e}`,entries:[{label:"Apply Stash",onSelect:()=>n.onRunAction({kind:"stash-apply",selector:e,reinstateIndex:!1})},{label:"Pop Stash",onSelect:()=>n.onRunAction({kind:"stash-pop",selector:e,reinstateIndex:!1})},{label:"Create Branch from Stash\u2026",onSelect:()=>n.onOpenDialog({kind:"stash-branch",selector:e})},"separator",{label:"Drop Stash\u2026",danger:!0,onSelect:()=>n.onOpenDialog({kind:"confirm-action",title:`Drop ${e}?`,message:`This permanently deletes the stashed changes: ${t.subject}`,confirmLabel:"Drop Stash",action:{kind:"stash-drop",selector:e}})}]}}function Xo(e){return{header:"Uncommitted Changes",entries:[{label:"Commit\u2026",onSelect:()=>e.onOpenDialog({kind:"commit-uncommitted"})},{label:"Stash Uncommitted Changes\u2026",disabledReason:e.hasCommits===!1?"Cannot stash: Git requires an initial commit before stashing":void 0,onSelect:()=>e.onOpenDialog({kind:"stash-push"})},{label:"Discard All Changes\u2026",danger:!0,onSelect:()=>e.onOpenDialog({kind:"discard-all"})},{label:"\u2728 Ask Agent to Review Working Tree\u2026",onSelect:()=>e.onAskAgent?.("*")},"separator",{label:"Reset Working Tree (Hard)\u2026",danger:!0,onSelect:()=>e.onOpenDialog({kind:"confirm-action",title:"Reset Working Tree?",message:"This discards every staged and unstaged change to tracked files. Untracked files are kept. This cannot be undone.",confirmLabel:"Reset (Hard)",action:{kind:"reset-uncommitted",mode:"hard"}})},{label:"Clean Untracked Files\u2026",danger:!0,onSelect:()=>e.onOpenDialog({kind:"clean-untracked"})}]}}function Yo({commit:e},t){return{header:`Commit: ${e.abbreviatedHash}`,entries:[{label:"Create Branch\u2026",onSelect:()=>t.onOpenDialog({kind:"create-branch",commit:e})},{label:"Add Tag\u2026",onSelect:()=>t.onOpenDialog({kind:"add-tag",commit:e})},{label:"Checkout Commit (Detached HEAD)",onSelect:()=>t.onRunAction({kind:"checkout-commit",commitHash:e.hash})},"separator",{label:"Cherry-Pick Commit\u2026",onSelect:()=>t.onOpenDialog({kind:"cherry-pick",commit:e})},{label:"Revert Commit\u2026",onSelect:()=>t.onOpenDialog({kind:"revert-commit",commit:e})},{label:"Reset Current Branch to Here\u2026",onSelect:()=>t.onOpenDialog({kind:"reset-commit",commit:e,defaultMode:"mixed"})},{label:"Drop Commit\u2026",danger:!0,disabledReason:e.parents.length===0?"Cannot drop the initial (root) commit":void 0,onSelect:()=>t.onOpenDialog({kind:"drop-commit",commit:e})},"separator",{label:"\u2728 Ask Agent about Commit\u2026",onSelect:()=>t.onAskAgent?.(e.hash)},{label:"Copy Commit Hash",onSelect:()=>t.onCopyText(e.hash,"Commit hash")},{label:"Copy Commit Subject",onSelect:()=>t.onCopyText(e.subject,"Commit subject")}]}}function Zo(e,t){switch(e.kind){case"branch":return Uo(e,t);case"remote-branch":return qo(e,t);case"tag":return Vo(e,t);case"stash":return Ko(e,t);case"uncommitted":return Xo(t);case"commit":return Yo(e,t)}}function Pt({target:e,onClose:t,...n}){if(!e)return null;let{header:i,entries:a}=Zo(e,n),l={left:`${Math.min(e.x,window.innerWidth-220)}px`,top:`${Math.min(e.y,window.innerHeight-320)}px`};return o("div",{className:"gg-context-overlay-fixed",onClick:t,onContextMenu:r=>{r.preventDefault(),t()},children:s("div",{className:"gg-context-menu",style:l,onClick:r=>r.stopPropagation(),"data-testid":"gg-context-menu",children:[o("div",{className:"gg-context-menu-header",children:i}),a.map((r,d)=>r?r==="separator"?o("div",{className:"gg-context-menu-sep"},d):o("button",{type:"button",className:`gg-context-menu-item${r.danger?" danger":""}`,disabled:!!r.disabledReason,title:r.disabledReason,onClick:()=>{t(),r.onSelect()},children:r.label},r.label):null)]})})}function Gt(e){let[t,n]=m(!1),[i,a]=m(""),{repos:l,selectedRepoRelPath:r,onSelectRepo:d,branches:c,remoteBranches:b,repoSettings:p,globalSettings:h,onUpdateRepoSettings:v,onUpdateGlobalSettings:f,onFetch:u,onPush:y,canPush:C,onScrollToHead:A,onToggleFind:w,findOpen:N,onOpenRepoSettings:z,onRefresh:B,projects:q,selectedProjectId:L,onSelectProject:I,loading:V,headerActions:E}=e,O=p.selectedBranches,_=O.length===0,X=[...c,...p.showRemoteBranches?b.map(k=>`remotes/${k}`):[]].filter(k=>!i.trim()||k.toLowerCase().includes(i.trim().toLowerCase())),J=k=>{let Z=new Set(O);Z.has(k)?Z.delete(k):Z.add(k),v({selectedBranches:[...Z]})};return s("header",{className:"gg-control-bar git-graph-toolbar",role:"toolbar","aria-label":"Git Tree controls",children:[s("div",{className:"git-graph-toolbar-left",children:[o("span",{className:"git-graph-title",children:"\u2442 Git Tree"}),q&&q.length>1&&s("label",{className:"gg-control-project-label",children:[o("span",{className:"gg-control-muted-label",children:"Project:"}),o("select",{"aria-label":"Select project",className:"gg-select git-graph-select",value:L,onChange:k=>I?.(k.target.value),children:q.map(k=>o("option",{value:k.id,children:k.name},k.id))})]}),l.length>1&&s("label",{className:"gg-control-project-label",children:[o("span",{className:"gg-control-muted-label",children:"Repo:"}),o("select",{"aria-label":"Select repository",className:"gg-select git-graph-select",value:r,onChange:k=>d(k.target.value),children:l.map(k=>s("option",{value:k.relPath,children:[k.label," ",k.currentBranch?`(${k.currentBranch})`:""]},k.relPath||"root"))})]}),s("div",{style:{position:"relative",zIndex:t?100:1},children:[o("button",{type:"button",className:`gg-btn git-graph-btn ${_?"":"git-graph-btn--active"}`,"aria-label":"Filter branches","aria-expanded":t,onClick:()=>n(k=>!k),"data-testid":"gg-branches-filter-btn",children:s("span",{children:["\u2442 Branches:"," ",_?"Show All":O.length===1?O[0]:`${O.length} selected`," \u25BE"]})}),t&&s(ne,{children:[o("div",{className:"gg-context-overlay-fixed",onClick:()=>n(!1)}),s("div",{className:"gg-popover git-graph-popover",role:"dialog","aria-label":"Branch filter","data-testid":"gg-branches-popover",children:[s("div",{className:"gg-branch-filter-header",children:[o("strong",{className:"gg-font-12",children:"Filter Branches"}),o("button",{type:"button",className:"gg-btn git-graph-btn",onClick:()=>n(!1),children:"Close"})]}),o("input",{type:"search",className:"git-graph-input",placeholder:"Filter branch list...",value:i,onChange:k=>a(k.target.value)}),s("label",{className:"git-graph-checkbox-row",children:[o("input",{type:"checkbox",checked:_,onChange:()=>v({selectedBranches:[]})}),o("span",{children:"Show All Branches"})]}),s("label",{className:"git-graph-checkbox-row",children:[o("input",{type:"checkbox",checked:p.showRemoteBranches,onChange:k=>v({showRemoteBranches:k.target.checked})}),o("span",{children:"Show Remote Branches"})]}),s("label",{className:"git-graph-checkbox-row",children:[o("input",{type:"checkbox",checked:p.showTags,onChange:k=>v({showTags:k.target.checked})}),o("span",{children:"Show Tags"})]}),s("label",{className:"git-graph-checkbox-row",children:[o("input",{type:"checkbox",checked:p.showStashes,onChange:k=>v({showStashes:k.target.checked})}),o("span",{children:"Show Stashes"})]}),s("label",{className:"git-graph-checkbox-row",children:[o("input",{type:"checkbox",checked:p.onlyFollowFirstParent,onChange:k=>v({onlyFollowFirstParent:k.target.checked})}),o("span",{children:"Only Follow First Parent"})]}),o("div",{className:"git-graph-context-sep"}),o("div",{className:"gg-branch-scroll-list",children:X.map(k=>s("label",{className:"git-graph-checkbox-row",children:[o("input",{type:"checkbox",checked:O.includes(k),onChange:()=>J(k)}),o("span",{className:"gg-ellipsis",children:k})]},k))})]})]})]}),s("select",{"aria-label":"Commit ordering",className:"gg-select git-graph-select",value:p.commitOrdering,onChange:k=>v({commitOrdering:k.target.value}),title:"Commit order",children:[o("option",{value:"date",children:"Order: Commit Date"}),o("option",{value:"author-date",children:"Order: Author Date"}),o("option",{value:"topo",children:"Order: Topological"})]}),s("button",{type:"button",className:"gg-btn git-graph-btn",title:"Toggle rounded or angular graph lines",onClick:()=>f({graphStyle:h.graphStyle==="rounded"?"angular":"rounded"}),children:["Style: ",h.graphStyle==="rounded"?"Rounded":"Angular"]}),s("button",{type:"button",className:"gg-btn git-graph-btn",title:"Toggle Commit Details location (Docked split vs Inline row)",onClick:()=>f({commitDetailsLocation:h.commitDetailsLocation==="docked"?"inline":"docked"}),children:["Details: ",h.commitDetailsLocation==="docked"?"Docked":"Inline"]})]}),s("div",{className:"git-graph-toolbar-right",children:[o("button",{type:"button",className:"gg-btn git-graph-btn",onClick:u,disabled:V,title:"Fetch from Remote(s)",children:"\u2B07 Fetch"}),o("button",{type:"button",className:"gg-btn git-graph-btn",onClick:y,disabled:V||!C,title:"Push current branch to remote",children:"\u2B06 Push"}),o("button",{type:"button",className:"gg-btn git-graph-btn",onClick:A,title:"Scroll to HEAD (Ctrl/Cmd+H)",children:"\u2316 HEAD"}),o("button",{type:"button",className:`gg-btn git-graph-btn ${N?"git-graph-btn--active active":""}`,onClick:w,title:"Find commits, branches, or tags (Ctrl/Cmd+F)","data-testid":"gg-find-btn",children:"\u{1F50D} Find"}),o("button",{type:"button",className:"gg-btn git-graph-btn",onClick:z,title:"Repository Settings (Remotes, Issue Linking, Pull Requests)","data-testid":"gg-repo-settings-btn",children:"\u2699 Settings"}),s("button",{type:"button",className:"gg-btn git-graph-btn",onClick:B,disabled:V,title:"Refresh Git Tree (Ctrl/Cmd+R)",children:["\u21BB ",V?"Loading\u2026":"Refresh"]}),E]})]})}function Be({focusWindow:e,bringBack:t}){return o("div",{className:"gg-root","data-testid":"gg-detached-placeholder",children:s("div",{className:"gg-empty",style:{gap:"12px"},children:[o("div",{style:{fontSize:"14px",fontWeight:600},children:"Git Tree is open in its own window"}),s("div",{style:{display:"flex",gap:"8px"},children:[o("button",{type:"button",className:"gg-btn gg-btn-primary",onClick:e,children:"Focus Window"}),o("button",{type:"button",className:"gg-btn",onClick:t,children:"Bring Back Here"})]})]})})}function D({kind:e,host:t,title:n,children:i,submit:a}){let{onClose:l,onRunAction:r}=t;return o("div",{className:"gg-modal-backdrop",onClick:l,children:s("div",{className:"gg-modal",onClick:d=>d.stopPropagation(),"data-testid":`gg-dialog-${e}`,children:[s("div",{className:"gg-modal-header",children:[o("span",{children:n}),o("button",{type:"button",className:"gg-btn gg-btn-icon",onClick:l,children:"\u2715"})]}),o("div",{className:"gg-modal-body",children:i}),s("div",{className:"gg-modal-footer",children:[o("button",{type:"button",className:"gg-btn",onClick:l,children:a?"Cancel":"Close"}),a&&o("button",{type:"button",className:`gg-btn ${a.danger?"gg-btn-danger":"gg-btn-primary"}`,"data-testid":a.testId,disabled:a.disabled,onClick:()=>{r(a.action),l()},children:a.label})]})]})})}function U(e){return s("div",{className:"gg-field",children:[o("label",{className:"gg-field-label",children:e.label}),o("input",{type:"text",className:"gg-input",placeholder:e.placeholder,value:e.value,onChange:t=>e.onChange(t.target.value),autoFocus:e.autoFocus})]})}function $(e){return s("label",{className:"gg-checkbox-row",children:[o("input",{type:"checkbox",checked:e.checked,onChange:t=>e.onChange(t.target.checked)}),o("span",{children:e.label})]})}function At({dialog:e,host:t,defaultRemote:n}){let[i,a]=m(""),[l,r]=m(""),[d,c]=m(!0),[b,p]=m(!1);return s(D,{kind:"add-tag",host:t,title:`Add Tag at ${e.commit.abbreviatedHash}`,submit:{label:"Create Tag",disabled:!i.trim(),action:{kind:"create-tag",tagName:i.trim(),commitHash:e.commit.hash,annotated:d,message:l.trim()||i.trim(),pushToRemote:b?n:null}},children:[o(U,{label:"Tag Name",placeholder:"v1.0.0",value:i,onChange:a,autoFocus:!0}),o($,{label:"Annotated Tag (-a)",checked:d,onChange:c}),d&&o(U,{label:"Tag Message",placeholder:"Release v1.0.0",value:l,onChange:r}),o($,{label:`Push tag to ${n} immediately`,checked:b,onChange:p})]})}function Ne(e){return e.parents.length>1?1:void 0}function Mt({dialog:e,host:t}){let[n,i]=m(!0),[a,l]=m(!1);return s(D,{kind:"cherry-pick",host:t,title:`Cherry-Pick Commit ${e.commit.abbreviatedHash}`,submit:{label:"Cherry-Pick",action:{kind:"cherry-pick",commitHash:e.commit.hash,parentIndex:Ne(e.commit),recordOrigin:n,noCommit:a}},children:[o($,{label:"Record origin commit hash in message (-x)",checked:n,onChange:i}),o($,{label:"Stage changes without committing (--no-commit)",checked:a,onChange:l})]})}function Lt({host:e}){let[t,n]=m(!0);return o(D,{kind:"clean-untracked",host:e,title:"Clean Untracked Files",submit:{label:"Clean Files",action:{kind:"clean-untracked",includeDirectories:t}},children:o($,{label:"Include untracked directories (-d)",checked:t,onChange:n})})}function Et({host:e}){let[t,n]=m("");return o(D,{kind:"commit-uncommitted",host:e,title:"Commit Uncommitted Changes",submit:{label:"Commit",disabled:!t.trim(),action:{kind:"commit-uncommitted",message:t.trim()}},children:o(U,{label:"Commit Message",placeholder:"Describe your changes",value:t,onChange:n,autoFocus:!0})})}function $t({dialog:e,host:t}){return o(D,{kind:"confirm-action",host:t,title:e.title,submit:{label:e.confirmLabel,action:e.action,danger:!0,testId:"gg-confirm-action"},children:o("p",{children:e.message})})}function It({dialog:e,host:t}){let[n,i]=m(""),[a,l]=m(!0);return s(D,{kind:"create-branch",host:t,title:`Create Branch at ${e.commit.abbreviatedHash}`,submit:{label:"Create Branch",disabled:!n.trim(),action:{kind:"create-branch",branchName:n.trim(),startPoint:e.commit.hash,checkout:a}},children:[o(U,{label:"Branch Name",placeholder:"feature/my-branch",value:n,onChange:i,autoFocus:!0}),o($,{label:"Check out branch after creation",checked:a,onChange:l})]})}function _t({dialog:e,host:t}){let[n,i]=m(!1);return o(D,{kind:"delete-branch",host:t,title:`Delete Branch ${e.branchName}`,submit:{label:"Delete Branch",action:{kind:"delete-branch",branchName:e.branchName,force:n}},children:o($,{label:"Force delete (-D) even if unmerged",checked:n,onChange:i})})}function Ft({host:e}){return o(D,{kind:"discard-all",host:e,title:"Discard All Changes",submit:{label:"Discard All",action:{kind:"discard-all"},danger:!0},children:o("p",{children:"This resets all tracked files to HEAD and deletes all untracked files and directories. This cannot be undone."})})}function Ht({dialog:e,host:t,currentBranch:n}){return o(D,{kind:"drop-commit",host:t,title:`Drop Commit ${e.commit.abbreviatedHash}?`,submit:{label:"Drop Commit",action:{kind:"drop-commit",commitHash:e.commit.hash,branch:n??void 0}},children:s("p",{className:"gg-margin-0 gg-font-12",children:["This will rebase ",o("code",{children:"HEAD"})," onto the parent of"," ",o("code",{children:e.commit.abbreviatedHash}),", removing this commit from the current branch history."]})})}function zt({dialog:e,host:t}){let[n,i]=m(!1),[a,l]=m(!1);return s(D,{kind:"merge-branch",host:t,title:`Merge ${e.branchName} into Current Branch`,submit:{label:"Merge",action:{kind:"merge",target:e.branchName,noFastForward:n,squash:a,noCommit:!1}},children:[o($,{label:"Create a new commit even if fast-forward is possible (--no-ff)",checked:n,onChange:i}),o($,{label:"Squash commits (--squash)",checked:a,onChange:l})]})}function Ot({dialog:e,host:t,defaultRemote:n,currentBranch:i}){let[a,l]=m(""),r=a||n,[d,c]=m(!1);return s(D,{kind:"pull-branch",host:t,title:`Pull Branch ${e.branchName}`,submit:{label:"Pull",action:{kind:"pull-branch",remote:r.trim(),branchName:e.branchName,noFastForward:!1,squash:!1,rebase:d}},children:[o(U,{label:"Remote",value:r,onChange:l}),e.branchName===i?o($,{label:"Rebase instead of merge (--rebase)",checked:d,onChange:c}):s("p",{className:"gg-margin-0 gg-font-12",children:[o("code",{children:e.branchName})," is not checked out, so it will only be fast-forwarded. Your current branch is not changed."]})]})}function Bt({dialog:e,host:t,defaultRemote:n}){let[i,a]=m(""),l=i||n,[r,d]=m(!0),[c,b]=m(!1);return s(D,{kind:"push-branch",host:t,title:`Push Branch ${e.branchName}`,submit:{label:"Push",action:{kind:"push-branch",branchName:e.branchName,remote:l.trim(),setUpstream:r,forceMode:c?"force-with-lease":"none"}},children:[o(U,{label:"Remote",value:l,onChange:a}),o($,{label:"Set upstream (-u)",checked:r,onChange:d}),o($,{label:"Force with lease (--force-with-lease)",checked:c,onChange:b})]})}function jt({dialog:e,host:t}){let[n,i]=m(!0);return o(D,{kind:"rebase-branch",host:t,title:`Rebase Current Branch onto ${e.ontoBranch}`,submit:{label:"Rebase",action:{kind:"rebase",onto:e.ontoBranch,autostash:n}},children:o($,{label:"Auto-stash uncommitted changes before rebase (--autostash)",checked:n,onChange:i})})}function Wt({dialog:e,host:t}){let[n,i]=m("");return o(D,{kind:"rename-branch",host:t,title:`Rename Branch ${e.branchName}`,submit:{label:"Rename",disabled:!n.trim(),action:{kind:"rename-branch",oldName:e.branchName,newName:n.trim()}},children:o(U,{label:"New Branch Name",placeholder:e.branchName,value:n,onChange:i,autoFocus:!0})})}function Ut({dialog:e,host:t}){let[n,i]=m(e.defaultMode);return o(D,{kind:"reset-commit",host:t,title:`Reset Current Branch to ${e.commit.abbreviatedHash}`,submit:{label:`Reset (${n})`,action:{kind:"reset-to-commit",commitHash:e.commit.hash,mode:n}},children:s("div",{className:"gg-field",children:[o("label",{className:"gg-field-label",children:"Reset Mode"}),s("select",{className:"gg-select",value:n,onChange:a=>i(a.target.value),children:[o("option",{value:"soft",children:"Soft \u2014 Keep all changes staged"}),o("option",{value:"mixed",children:"Mixed \u2014 Keep working tree, unstage index"}),o("option",{value:"hard",children:"Hard \u2014 Discard all uncommitted changes"})]})]})})}function qt({dialog:e,host:t}){let[n,i]=m(!1);return o(D,{kind:"revert-commit",host:t,title:`Revert Commit ${e.commit.abbreviatedHash}`,submit:{label:"Revert",action:{kind:"revert-commit",commitHash:e.commit.hash,parentIndex:Ne(e.commit),noCommit:n}},children:o($,{label:"Stage revert changes without committing (--no-commit)",checked:n,onChange:i})})}function Vt({dialog:e,host:t}){let[n,i]=m("");return o(D,{kind:"stash-branch",host:t,title:`Create Branch from ${e.selector}`,submit:{label:"Create Branch",disabled:!n.trim(),action:{kind:"stash-branch",selector:e.selector,branchName:n.trim()}},children:o(U,{label:"Branch Name",placeholder:"stash-recovery",value:n,onChange:i,autoFocus:!0})})}function Kt({host:e}){let[t,n]=m(""),[i,a]=m(!0);return s(D,{kind:"stash-push",host:e,title:"Stash Uncommitted Changes",submit:{label:"Stash Changes",action:{kind:"stash-push",message:t.trim()||void 0,includeUntracked:i}},children:[o(U,{label:"Stash Message (optional)",placeholder:"WIP: feature changes",value:t,onChange:n,autoFocus:!0}),o($,{label:"Include untracked files (-u)",checked:i,onChange:a})]})}function Xt({dialog:e,host:t}){let{details:n}=e;return o(D,{kind:"tag-details",host:t,title:`Tag Details: ${e.tagName}`,children:n?s("div",{className:"gg-details-meta-grid",children:[o("span",{className:"gg-details-meta-label",children:"Name:"}),o("span",{children:n.name}),o("span",{className:"gg-details-meta-label",children:"Type:"}),o("span",{children:n.isAnnotated?"Annotated":"Lightweight"}),o("span",{className:"gg-details-meta-label",children:"Target:"}),o("code",{children:n.hash}),n.taggerName&&s(ne,{children:[o("span",{className:"gg-details-meta-label",children:"Tagger:"}),s("span",{children:[n.taggerName," <",n.taggerEmail,">"]})]}),n.message&&s(ne,{children:[o("span",{className:"gg-details-meta-label",children:"Message:"}),o("span",{children:n.message})]})]}):o("div",{children:"Loading tag details\u2026"})})}var Jo={"create-branch":It,"rename-branch":Wt,"delete-branch":_t,"merge-branch":zt,"rebase-branch":jt,"push-branch":Bt,"pull-branch":Ot,"cherry-pick":Mt,"revert-commit":qt,"reset-commit":Ut,"drop-commit":Ht,"add-tag":At,"tag-details":Xt,"stash-push":Kt,"commit-uncommitted":Et,"stash-branch":Vt,"clean-untracked":Lt,"discard-all":Ft,"confirm-action":$t};function Yt({dialog:e,remotes:t,currentBranch:n=null,onClose:i,onRunAction:a}){if(!e)return null;let l=Jo[e.kind];return o(l,{dialog:e,host:{onClose:i,onRunAction:a},defaultRemote:t[0]?.name??"origin",currentBranch:n})}function Zt(e){let{query:t,onChangeQuery:n,matchCount:i,activeMatchIndex:a,onPrev:l,onNext:r,onClose:d}=e;return s("div",{className:"git-graph-find-bar",role:"search","aria-label":"Find in Git Tree","data-testid":"gg-find-widget",children:[o("input",{type:"search",className:"git-graph-input gg-find-input-width","aria-label":"Find commits",placeholder:"Find commit, hash, author, branch, tag...",value:t,autoFocus:!0,onChange:c=>n(c.target.value),onKeyDown:c=>{c.key==="Enter"?(c.preventDefault(),c.shiftKey?l():r()):c.key==="Escape"&&(c.preventDefault(),d())},"data-testid":"gg-find-input"}),o("span",{className:"gg-find-count-badge",children:t.trim()?i>0?`${a+1} / ${i}`:"0 / 0":""}),o("button",{type:"button",className:"git-graph-btn",disabled:i===0,onClick:l,title:"Previous match (Shift+Enter)","data-testid":"gg-find-prev",children:"\u2191"}),o("button",{type:"button",className:"git-graph-btn",disabled:i===0,onClick:r,title:"Next match (Enter)","data-testid":"gg-find-next",children:"\u2193"}),o("button",{type:"button",className:"git-graph-btn",onClick:d,"aria-label":"Close find widget",children:"\u2715"})]})}var Jt={merge:"Merge",rebase:"Rebase","cherry-pick":"Cherry-pick",revert:"Revert"};function Qt(e){let{state:t,onShowFiles:n,onAskAgent:i}=e;if(!t)return null;let{kind:a,conflictedFiles:l}=t,r=l.length;return s("div",{className:"gg-banner gg-banner-operation",role:"status","data-testid":"gg-operation-banner",children:[o("strong",{children:a?`${Jt[a]} in progress`:"Unresolved conflicts"}),r>0?s("button",{type:"button",className:"gg-banner-link",title:"Show the uncommitted changes",onClick:n,children:[r," conflicted ",r===1?"file":"files"]}):o("span",{children:"No unresolved conflicts"}),o("span",{className:"gg-banner-spacer"}),r>0&&o("button",{type:"button",className:"gg-btn",onClick:i,children:"\u2728 Ask agent to resolve"}),a&&o(Qo,{...e,operation:a,hasConflicts:r>0})]})}function Qo({operation:e,hasConflicts:t,onRunAction:n,onOpenDialog:i}){let a=Jt[e];return s(ne,{children:[o("button",{type:"button",className:"gg-btn gg-btn-primary",disabled:t,title:t?"Mark every conflicted file as resolved first":void 0,onClick:()=>n({kind:"operation-continue",operation:e}),children:"Continue"}),e!=="merge"&&o("button",{type:"button",className:"gg-btn",title:"Leave out the commit that stopped",onClick:()=>i({kind:"confirm-action",title:"Skip This Commit?",message:`The ${e} leaves out the commit it stopped on and discards the changes made while resolving it.`,confirmLabel:"Skip Commit",action:{kind:"operation-skip",operation:e}}),children:"Skip Commit\u2026"}),o("button",{type:"button",className:"gg-btn gg-btn-danger",onClick:()=>i({kind:"confirm-action",title:`Abort ${a}?`,message:`This returns the branch to its state before the ${e} and discards the conflict resolutions made so far.`,confirmLabel:`Abort ${a}`,action:{kind:"operation-abort",operation:e}}),children:"Abort\u2026"})]})}function eo({open:e,remotes:t,repoSettings:n,globalSettings:i,onClose:a,onRunGitAction:l,onOpenDialog:r,onUpdateRepoSettings:d,onUpdateGlobalSettings:c,onExportRepoConfig:b}){let[p,h]=m(""),[v,f]=m(""),[u,y]=m(""),[C,A]=m("");return e?o("div",{className:"gg-modal-backdrop",onClick:a,children:s("div",{className:"gg-modal gg-modal-width-settings",onClick:w=>w.stopPropagation(),"data-testid":"gg-repo-settings-modal",children:[s("div",{className:"gg-modal-header",children:[o("span",{children:"Repository & Graph Settings"}),o("button",{type:"button",className:"gg-btn gg-btn-icon",onClick:a,children:"\u2715"})]}),s("div",{className:"gg-modal-body gg-gap-16",children:[s("div",{className:"gg-field",children:[s("label",{className:"gg-field-label",children:["Git Remotes (",t.length,")"]}),s("div",{className:"gg-flex-col gg-gap-6",children:[t.map(w=>s("div",{className:"gg-remote-card",children:[s("div",{className:"gg-overflow-hidden",children:[o("strong",{children:w.name}),o("div",{className:"gg-font-11 gg-text-secondary gg-ellipsis",children:w.fetchUrl})]}),s("div",{className:"gg-flex-row gg-gap-4 gg-flex-shrink-0",children:[o("button",{type:"button",className:"gg-btn",onClick:()=>l({kind:"remote-prune",name:w.name}),title:"Prune stale remote-tracking branches",children:"Prune"}),o("button",{type:"button",className:"gg-btn",onClick:()=>r({kind:"confirm-action",title:`Remove Remote ${w.name}?`,message:`This removes ${w.name} and its remote-tracking branches from this repository. Nothing is deleted on the server.`,confirmLabel:"Remove Remote",action:{kind:"remote-delete",name:w.name}}),title:"Remove Remote",children:"Delete"})]})]},w.name)),s("div",{className:"gg-flex-row gg-gap-6",children:[o("input",{type:"text",className:"gg-input gg-remote-name-width",placeholder:"upstream",value:p,onChange:w=>h(w.target.value)}),o("input",{type:"text",className:"gg-input gg-flex-1",placeholder:"https://github.com/org/repo.git",value:v,onChange:w=>f(w.target.value)}),o("button",{type:"button",className:"gg-btn gg-btn-primary",disabled:!p.trim()||!v.trim(),onClick:()=>{l({kind:"remote-add",name:p.trim(),url:v.trim(),fetch:!0}),h(""),f("")},children:"Add Remote"})]})]})]}),s("div",{className:"gg-field",children:[o("label",{className:"gg-field-label",children:"Pull Request Creation"}),s("div",{style:{display:"flex",gap:"8px"},children:[s("select",{className:"gg-select",value:n.pullRequestConfig.provider,onChange:w=>d({pullRequestConfig:{...n.pullRequestConfig,provider:w.target.value}}),children:[o("option",{value:"github",children:"GitHub"}),o("option",{value:"gitlab",children:"GitLab"}),o("option",{value:"bitbucket",children:"Bitbucket"}),o("option",{value:"custom",children:"Custom URL Template"})]}),o("input",{type:"text",className:"gg-input",placeholder:"Remote (origin)",value:n.pullRequestConfig.remoteName,onChange:w=>d({pullRequestConfig:{...n.pullRequestConfig,remoteName:w.target.value}})}),o("input",{type:"text",className:"gg-input",placeholder:"Target branch (main)",value:n.pullRequestConfig.targetBranch,onChange:w=>d({pullRequestConfig:{...n.pullRequestConfig,targetBranch:w.target.value}})})]})]}),s("div",{className:"gg-field",children:[s("label",{className:"gg-field-label",children:["Issue Linking Rules (",n.issueLinkingRules.length,")"]}),s("div",{className:"gg-flex-col gg-gap-6",children:[n.issueLinkingRules.map(w=>s("div",{className:"gg-issue-rule-row",children:[s("code",{children:["/",w.pattern,"/ \u2192 ",w.urlTemplate]}),o("button",{type:"button",className:"gg-btn",onClick:()=>d({issueLinkingRules:n.issueLinkingRules.filter(N=>N.id!==w.id)}),children:"Remove"})]},w.id)),s("div",{className:"gg-flex-row gg-gap-6",children:[o("input",{type:"text",className:"gg-input gg-issue-prefix-width",placeholder:"#(\\d+)",value:u,onChange:w=>y(w.target.value)}),o("input",{type:"text",className:"gg-input gg-flex-1",placeholder:"https://github.com/org/repo/issues/$1",value:C,onChange:w=>A(w.target.value)}),o("button",{type:"button",className:"gg-btn",disabled:!u.trim()||!C.trim(),onClick:()=>{let w={id:`rule-${Date.now()}`,pattern:u.trim(),urlTemplate:C.trim()};d({issueLinkingRules:[...n.issueLinkingRules,w]}),y(""),A("")},children:"Add Rule"})]})]})]}),s("div",{className:"gg-field",children:[o("label",{className:"gg-field-label",children:"Graph Display & Muting"}),s("label",{className:"gg-checkbox-row",children:[o("input",{type:"checkbox",checked:i.muteNonAncestors,onChange:w=>c({muteNonAncestors:w.target.checked})}),o("span",{children:"Dim commits that are not ancestors of HEAD"})]}),s("label",{className:"gg-checkbox-row",children:[o("input",{type:"checkbox",checked:i.muteMergeCommits,onChange:w=>c({muteMergeCommits:w.target.checked})}),o("span",{children:"Dim merge commits (commits with >1 parent)"})]}),s("div",{className:"gg-flex-row gg-gap-8 gg-margin-top-6",children:[s("select",{className:"gg-select",value:i.dateFormat,onChange:w=>c({dateFormat:w.target.value}),children:[o("option",{value:"relative",children:"Date Format: Relative"}),o("option",{value:"iso",children:"Date Format: ISO"}),o("option",{value:"datetime",children:"Date Format: Local Date/Time"})]}),s("select",{className:"gg-select",value:i.dateType,onChange:w=>c({dateType:w.target.value}),children:[o("option",{value:"author",children:"Show Author Date"}),o("option",{value:"commit",children:"Show Commit Date"})]})]})]})]}),s("div",{className:"gg-modal-footer",children:[o("button",{type:"button",className:"gg-btn",onClick:b,title:"Write .git-tree.json into the repository root",children:"Export .git-tree.json"}),o("button",{type:"button",className:"gg-btn gg-btn-primary",onClick:a,children:"Done"})]})]})}):null}function en(){try{return it()}catch{return null}}function to(e,t,n){let i=en();return async a=>{await n.attempt(async()=>{n.info("Preparing agent draft\u2026");let l={...a},{prompt:r,title:d}=await t("draftAgentAboutCommit",l),{commitHash:c,filePath:b}=a;if(i?.openPanelAgent?.({draft:{prompt:r,view:b?`${c}:${b}`:c,...e?{projectId:e}:{}},title:d})){n.info(`Draft opened in side panel: ${d}`);return}let h=await t("askAgentAboutCommit",l);n.info(`Spawned Agent thread: ${h.title}`),i?.toThread?.(h.threadId)})}}var tn=260;function oo(e,t){let[n,i]=m({...be,...e}),[a,l]=m(null),r=H(n);r.current=n;let d=Re(),c=H(!1),b=H(null);W(()=>{c.current||i({...be,...e})},[e]);let p=K((v,f)=>{v.stopPropagation(),c.current=!0,l(f),d(v,{axis:"x",edge:"end",startSize:r.current[f]??b.current?.getBoundingClientRect().width??tn,limits:()=>mt[f],onResize:u=>i(y=>({...y,[f]:u})),onEnd:u=>{c.current=!1,l(null),t({...r.current,[f]:u})}})},[d,t]),h=K(v=>{let{description:f,...u}=r.current,y=v==="description"?u:{...r.current,[v]:be[v]};i(y),t(y)},[t]);return{widths:n,activeColumn:a,descriptionRef:b,startResize:p,resetColumn:h}}function on(e,t){let n=t.trim().toLowerCase();return n?e.flatMap((i,a)=>[i.hash,i.abbreviatedHash,i.subject,i.authorName,i.authorEmail,...i.refs.map(r=>r.remote?`${r.remote}/${r.name}`:r.name)].join(" ").toLowerCase().includes(n)?[a]:[]):[]}function no(e,t){let[n,i]=m(!1),[a,l]=m(""),[r,d]=m(0),c=Q(()=>on(e,a),[e,a]),b=Q(()=>new Set(c),[c]),p=h=>{if(c.length===0)return;let v=(r+h+c.length)%c.length;d(v),t(c[v])};return{open:n,setOpen:i,query:a,matchCount:c.length,activeIndex:r,matchingRows:b,changeQuery:h=>{l(h),d(0)},next:()=>p(1),previous:()=>p(-1)}}function io(e,t,n){let[i,a]=m(null),[l,r]=m(null),[d,c]=m(null),[b,p]=m(null),[h,v]=m(!1),[f,u]=m(null),[y,C]=m(null),[A,w]=m(null),[N,z]=m(!1),[B,q]=m(null),[L,I]=m(!1),V=H(0),E=H(0),O=H(null),_=l??i,X=l?i:null,J=async P=>{if(!_)return;let T=++E.current,g=()=>T!==E.current;I(!0),await t.attempt(async()=>{let G=await e("getFileContent",{commitHash:_,filePath:P});g()||q(G)},g),g()||I(!1)},k=async P=>{if(!_)return;let T=++V.current,g=()=>T!==V.current;C(P.newPath),z(!0),q(null),J(P.newPath),await t.attempt(async()=>{let G=await e("getFileDiff",{commitHash:_,fromHash:X??void 0,filePath:P.newPath,oldPath:P.oldPath!==P.newPath?P.oldPath:void 0,staged:P.staged,untracked:P.untracked});g()||w(G)},g),g()||z(!1)},Z=async P=>{if(X&&X!==_){let g=await e("compareCommits",{fromHash:X,toHash:_});return P()?[]:(p(g.comparison),c(null),u(g.codeReview),g.comparison.fileChanges)}let T=await e("getCommitDetails",{commitHash:i});return P()?[]:(c(T.details),p(null),u(T.codeReview),T.details.fileChanges)};W(()=>{let P={callRepo:e,selection:`${i}..${l}`},T=O.current?.callRepo===e&&O.current.selection===P.selection;if(O.current=P,T||(V.current+=1,E.current+=1,z(!1),I(!1),C(null),w(null),q(null)),!i){c(null),p(null),u(null);return}let g=!1,G=()=>g;return T||v(!0),t.attempt(async()=>{let j=await Z(G);if(g)return;let re=j.find(xe=>T&&xe.newPath===y)??j[0];re?k(re):T&&ee(null)},G).then(()=>{g||v(!1)}),()=>{g=!0}},[e,i,l,i==="*"||l==="*"?n:null]);let ie=async(P,T,g)=>{i&&await t.attempt(async()=>g(await e(P,{fromHash:X,toHash:_,...T})))},ee=K(P=>{a(P),r(null)},[]);return{selectedHash:i,compareWithHash:l,fromHash:X,toHash:_,details:d,comparison:b,loadingDetails:h,codeReview:f,selectedFilePath:y,fileDiff:A,loadingDiff:N,fileContent:B,loadingContent:L,select:ee,moveTo:a,click:(P,T)=>{T&&i&&i!==P?r(P):ee(i===P&&!l?null:P)},selectFile:k,loadFileContent:J,startReview:()=>ie("codeReviewStart",{},u),toggleReviewedFile:(P,T)=>ie("codeReviewToggleFile",{filePath:P,reviewed:T},u),endReview:()=>ie("codeReviewEnd",{},()=>u(null))}}function ro(e,t){let n=pe(),{callRepo:i,origin:a,reload:l,applyGlobalSettings:r}=e,[d,c]=m(!1),b=K(async p=>{await t.attempt(async()=>{await n.call("updateGlobalSettings",{patch:p}),r(p)})},[n,t,r]);return{initializing:d,updateGlobalSettings:b,run:async p=>{t.clear(),await t.attempt(async()=>{try{let h=await i("runGitAction",{origin:a,action:p});h?.notice&&t.info(h.notice)}finally{await l()}})},initRepo:async()=>{!e.projectId||d||(c(!0),t.clear(),await t.attempt(async()=>{await i("runGitAction",{subRepoRelPath:"",origin:a,action:"init"}),await e.rediscover()}),c(!1))},updateRepoSettings:async p=>{await t.attempt(async()=>{await i("updateRepoSettings",{origin:a,patch:p}),await l()})},exportRepoConfig:async()=>{await t.attempt(async()=>{let p=await i("exportRepoConfig");t.info(`Exported repository config to ${p.filePath}`)})},openPullRequest:async p=>{await t.attempt(async()=>{let h=await i("buildPullRequestUrl",{sourceBranch:p});h.url?window.open(h.url,"_blank","noopener,noreferrer"):t.error("Could not derive a Pull Request URL from the configured remote.")})}}}function je(e){return e instanceof Error?e.message:String(e)}function ao(){let[e,t]=m(null),n=Q(()=>({info:i=>t({kind:"info",text:i}),error:i=>t({kind:"error",text:i}),clear:()=>t(null),async attempt(i,a){try{await i()}catch(l){a?.()||t({kind:"error",text:je(l)})}}}),[]);return{banner:e,notifier:n}}function nn(){try{return nt().projectId}catch{return null}}function so(e){let t=pe(),n=nn(),[i,a]=m([]),[l,r]=m(e||n||"");return W(()=>{e||l||t.call("listProjects").then(d=>{let c=Array.isArray(d)?d:[];a(c),c.length>0&&r(c[0].id)}).catch(()=>{})},[e,l,t]),{projects:i,projectId:e||l||n||"",selectProject:r}}var rn=[];function lo(e){let t=pe(),[n,i]=m([]),[a,l]=m(""),[r,d]=m(null),[c,b]=m(void 0),[p,h]=m(!0),[v,f]=m(null),u=H(0),y=H(`tab-${Math.random().toString(36).slice(2)}`),C=K(async(L={})=>{let I=L.projectId??e;if(!I){h(!1);return}let V=++u.current,E=()=>V!==u.current;h(!0),f(null);try{let O=await t.call("discoverRepos",{projectId:I});if(E())return;let _=Array.isArray(O)?O:O?.repos??[];if(i(_),_.length===0){d(null);return}let X=_.some(Z=>Z.relPath===a),J=L.relPath??(X?a:_[0].relPath);l(J);let k=await t.call("loadGraph",{projectId:I,subRepoRelPath:J,maxCommits:L.maxCommits??c});E()||d(k)}catch(O){E()||f(je(O))}finally{E()||h(!1)}},[e,t,a,c]),A=K(()=>C({relPath:a}),[C,a]);W(()=>{C()},[e]),ot("git-tree:changed",L=>{let I=L;I?.origin&&I.origin===y.current||(!I?.projectId||I.projectId===e)&&A()});let w=H(t);w.current=t;let N=K(async(L,I={})=>await w.current.call(L,{projectId:e,subRepoRelPath:a,...I}),[e,a]),z=r?.globalSettings??$e,B=c??z.initialLoadCommits,q=z.loadMoreCommits||$e.loadMoreCommits;return{projectId:e,repos:n,relPath:a,graph:r,commits:r?.commits??rn,globalSettings:z,repoSettings:r?.repoSettings??ut,loading:p,loadError:v,origin:y.current,callRepo:N,reload:A,loadProject:L=>C({projectId:L}),selectRepo:L=>(l(L),C({relPath:L})),rediscover:()=>C(),canLoadMore:!!r?.hasMore&&B<2e3,pageSize:q,loadMore:()=>{let L=Math.min(2e3,B+q);return b(L),C({relPath:a,maxCommits:L})},applyGlobalSettings:K(L=>{d(I=>I&&{...I,globalSettings:{...I.globalSettings,...L}})},[])}}function an(e,t){return e.loading&&!e.graph?o("div",{className:"gg-empty",children:"Loading Git Tree\u2026"}):e.loadError?s("div",{className:"gg-empty",children:[s("div",{children:["Failed to load Git Tree: ",e.loadError]}),o("button",{type:"button",className:"gg-btn",style:{marginTop:"8px"},onClick:()=>{e.reload()},children:"Retry"})]}):e.repos.length===0?s("div",{className:"gg-empty",style:{gap:"12px"},children:[o("div",{children:"No Git repositories found in this project."}),o("button",{type:"button",className:"gg-btn gg-btn-primary","data-testid":"gg-init-repo-btn",disabled:t.initializing,onClick:()=>{t.initRepo()},children:t.initializing?"Initializing\u2026":"Initialize Git Repository"})]}):e.commits.length===0?o("div",{className:"gg-empty",children:e.graph?.headHash?"No commits match the current branch filters.":"Repository initialized with no commits or uncommitted changes yet."}):null}function co({projectId:e,headerActions:t}){let{projects:n,projectId:i,selectProject:a}=so(e),{banner:l,notifier:r}=ao(),d=lo(i),{graph:c,commits:b,globalSettings:p,repoSettings:h,callRepo:v}=d,f=io(v,r,b),u=ro(d,r),y=to(i,v,r),{updateGlobalSettings:C}=u,A=oo(p.columnWidths,K(g=>{C({columnWidths:g})},[C])),[w,N]=m(null),[z,B]=m(null),[q,L]=m(!1),I=H(null),V=g=>{let G=I.current;if(!G)return;let j=Math.max(0,g*me-G.clientHeight/3);G.scrollTo?.({top:j,behavior:"smooth"})},E=no(b,g=>{f.moveTo(b[g].hash),V(g)}),O=c?.headHash??null,_=c?.currentBranch??null,X=c?.remotes??[],J=()=>{let g=b.findIndex(G=>G.hash===O);g<0||(f.select(O),V(g))},k=async(g,G)=>{g?await st(g)?r.info(`${G} copied to clipboard.`):r.error(`Could not copy ${G.toLowerCase()}.`):r.info(`Nothing to copy: ${G} is empty.`)},Z=async g=>{B({kind:"tag-details",tagName:g,details:null}),await r.attempt(async()=>{let G=await v("getTagDetails",{tagName:g});B(j=>j?.kind==="tag-details"&&j.tagName===g?{...j,details:G}:j)})},de=()=>{w?N(null):z?B(null):E.open?E.setOpen(!1):f.selectedHash&&f.select(null)},ie=g=>{let G=b.findIndex(re=>re.hash===f.selectedHash),j=Math.max(0,Math.min(b.length-1,G+g));f.select(b[j].hash)},ee=g=>{let G={f:()=>E.setOpen(!0),h:J,r:()=>{d.reload()}},j=g.ctrlKey||g.metaKey?G[g.key.toLowerCase()]:void 0;j?(g.preventDefault(),j()):g.key==="Escape"?de():(g.key==="ArrowDown"||g.key==="ArrowUp")&&b.length>0&&(g.preventDefault(),ie(g.key==="ArrowDown"?1:-1))},P=p.commitDetailsLocation==="inline",T=f.selectedHash?o(yt,{mode:f.compareWithHash?"comparison":"single",details:f.details,comparison:f.comparison,loading:f.loadingDetails,inline:P,fileViewType:p.fileViewType,compactFolders:p.compactFolders,diffViewMode:p.diffViewMode,dateFormat:p.dateFormat,issueRules:h.issueLinkingRules,codeReview:f.codeReview,selectedFilePath:f.selectedFilePath,fileDiff:f.fileDiff,loadingDiff:f.loadingDiff,fileContent:f.fileContent,loadingContent:f.loadingContent,onSelectFile:g=>{f.selectFile(g)},onLoadFileContent:g=>{f.loadFileContent(g)},onMarkResolved:g=>{u.run({kind:"mark-resolved",filePath:g})},onChangeFileViewType:g=>{C({fileViewType:g})},onToggleCompactFolders:()=>{C({compactFolders:!p.compactFolders})},onChangeDiffViewMode:g=>{C({diffViewMode:g})},onStartCodeReview:()=>{f.startReview()},onToggleReviewedFile:(g,G)=>{f.toggleReviewedFile(g,G)},onEndCodeReview:()=>{f.endReview()},onSelectParentHash:g=>{f.select(g);let G=b.findIndex(j=>j.hash===g);G>=0&&V(G)},onAskAgent:g=>{y({commitHash:f.toHash??"*",fromHash:f.fromHash??void 0,filePath:g})},onCopyText:k,onClose:()=>f.select(null)}):null;return s("div",{className:"gg-root",tabIndex:0,onKeyDown:ee,"data-testid":"gg-project-tab",children:[o(Gt,{projects:n,selectedProjectId:i,onSelectProject:g=>{a(g),f.select(null),d.loadProject(g)},repos:d.repos,selectedRepoRelPath:d.relPath,onSelectRepo:g=>{f.select(null),d.selectRepo(g)},branches:c?.branches??[],remoteBranches:c?.remoteBranches??[],repoSettings:h,globalSettings:p,loading:d.loading,findOpen:E.open,headerActions:t,onUpdateRepoSettings:g=>{u.updateRepoSettings(g)},onUpdateGlobalSettings:g=>{C(g)},onFetch:()=>{u.run({kind:"fetch",prune:p.fetchAndPrune,pruneTags:p.fetchAndPruneTags})},onPush:()=>{_&&B({kind:"push-branch",branchName:_})},canPush:!!_,onScrollToHead:J,onToggleFind:()=>E.setOpen(g=>!g),onOpenRepoSettings:()=>L(!0),onRefresh:()=>{d.reload()}}),l&&s("div",{className:`gg-banner ${l.kind==="error"?"gg-banner-error":"gg-banner-info"}`,"data-testid":"gg-banner",children:[o("span",{children:l.text}),o("button",{type:"button",className:"gg-btn gg-btn-icon",onClick:r.clear,children:"\u2715"})]}),o(Qt,{state:c?.operation??null,onRunAction:g=>{u.run(g)},onOpenDialog:B,onShowFiles:()=>f.select("*"),onAskAgent:()=>{y({commitHash:"*",topic:"conflicts"})}}),s("div",{className:"gg-workspace",children:[E.open&&o(Zt,{query:E.query,matchCount:E.matchCount,activeMatchIndex:E.activeIndex,onChangeQuery:E.changeQuery,onNext:E.next,onPrev:E.previous,onClose:()=>E.setOpen(!1)}),o(Dt,{commits:b,headHash:O,settings:p,issueRules:h.issueLinkingRules,columns:A,selectedHash:f.selectedHash,compareWithHash:f.compareWithHash,matchingRows:E.matchingRows,inlineDetails:P?T:null,placeholder:an(d,u),loadMore:d.canLoadMore?{label:`Load ${d.pageSize} More Commits`,onClick:()=>{d.loadMore()}}:null,scrollRef:I,onClick:f.click,onOpenMenu:N,onCheckoutBranch:g=>{u.run({kind:"checkout-branch",branchName:g})}}),!P&&T]}),o(Pt,{target:w,currentBranch:_,hasCommits:b.some(g=>!g.isUncommitted),onClose:()=>N(null),onRunAction:g=>{u.run(g)},onOpenDialog:B,onOpenPullRequest:g=>{u.openPullRequest(g)},onViewTagDetails:g=>{Z(g)},onCopyText:k,onAskAgent:(g,G)=>{y({commitHash:g,filePath:G})}}),o(eo,{open:q,remotes:X,repoSettings:h,globalSettings:p,onClose:()=>L(!1),onRunGitAction:g=>{u.run(g)},onOpenDialog:B,onUpdateRepoSettings:g=>{u.updateRepoSettings(g)},onUpdateGlobalSettings:g=>{C(g)},onExportRepoConfig:()=>{u.exportRepoConfig()}}),o(Yt,{dialog:z,remotes:X,currentBranch:_,onClose:()=>B(null),onRunAction:g=>{u.run(g)}})]})}var go="zcc-ext-git-tree-styles";function sn(){if(typeof document>"u"||document.getElementById(go))return;let e=document.createElement("style");e.id=go,e.textContent=rt,document.head.appendChild(e)}var fs=tt(e=>{sn(),e.slots.projectTab({id:"git-tree",label:"Git Tree",icon:"GitBranch",order:40,global:!1,header:"custom",detachable:!0,component:co,detachedPlaceholder:Be}),e.slots.commandPaletteAction({id:"open-git-tree",title:"Git Tree: View Git Tree",isAvailable:t=>!!t.projectId,run:t=>{t.projectId&&t.toProject(t.projectId,{tabId:"git-tree"})}})});export{fs as default};
