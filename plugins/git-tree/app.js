function dt(){return globalThis.__ZCC_PLUGIN_RUNTIME__??{}}function _t(o){throw new Error(`${o} is not available until the host plugin runtime is installed`)}function Ft(o){return{__zccPluginApp:!0,setup:o}}function It(){return dt().useRpc?.()??_t("useRpc")}function Ht(o,s){dt().useRealtime?.(o,s)}function Bt(){return dt().useZccContext?.()??{projectId:null,threadId:null}}function jt(){return dt().useZccNavigate?.()??_t("useZccNavigate")}var Wt=`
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
`;var H=globalThis.__ZCC_HOST_REACT__,ve=H,Gn=H.Children,_n=H.Component,Fn=H.Fragment,In=H.StrictMode,Hn=H.Suspense,Bn=H.cloneElement,jn=H.createContext,Wn=H.createElement,Un=H.createRef,On=H.forwardRef,qn=H.isValidElement,Vn=H.lazy,Xn=H.memo,Yn=H.startTransition,X=H.useCallback,Kn=H.useContext,Zn=H.useDebugValue,Jn=H.useDeferredValue,le=H.useEffect,Qn=H.useId,eo=H.useImperativeHandle,to=H.useInsertionEffect,Ut=H.useLayoutEffect,me=H.useMemo,no=H.useReducer,Y=H.useRef,w=H.useState,oo=H.useSyncExternalStore,io=H.useTransition,ao=H.version;var Ot=["#0085d9","#d9008f","#00d90a","#d98500","#a300d9","#ff0000","#00d9cc","#e138e8","#85d900","#dc5b23","#6f24d6","#ffcc00"];function qt(o,s,r=Ot){let a=r.length>0?r:Ot,u=new Map;o.forEach((T,b)=>u.set(T.hash,b));let h=new Set;if(s&&u.has(s)){let T=[s],b=0;for(h.add(s);b<T.length;){let _=T[b++],R=u.get(_);if(R!==void 0)for(let O of o[R].parents)h.has(O)||(h.add(O),u.has(O)&&T.push(O))}}let g=[],y=[],l=[],N=0,f=0,x=()=>{let T=a[N%a.length];return N+=1,T},d=T=>{let b=g.findIndex(R=>R===null);if(b>=0)return g[b]=T,b>f&&(f=b),b;let _=g.length;return g.push(T),_>f&&(f=_),_};for(let T=0;T<o.length;T++){let b=o[T],_=[];for(let q=0;q<g.length;q++)g[q]?.targetHash===b.hash&&_.push(q);let R,O;if(_.length>0){R=_[0],O=b.isUncommitted?"#8a94a6":g[R].color;for(let q of _){let oe=g[q];l.push({fromRow:oe.fromRow,fromLane:oe.fromLane,toRow:T,toLane:R,color:oe.color,isUncommitted:oe.isUncommitted}),g[q]=null}}else O=b.isUncommitted?"#8a94a6":x(),R=d({targetHash:b.hash,color:O,fromRow:T,fromLane:0,isUncommitted:b.isUncommitted}),g[R]=null;y.push({commit:b,row:T,lane:R,color:O,isAncestorOfHead:b.isUncommitted||(s?h.has(b.hash):!0),isMerge:b.parents.length>1}),b.parents.filter(q=>u.has(q)).forEach((q,oe)=>{if(oe===0)g[R]={targetHash:q,color:b.isUncommitted?x():O,fromRow:T,fromLane:R,isUncommitted:b.isUncommitted};else{let he=g.findIndex(F=>F?.targetHash===q),ce=he>=0?g[he].color:x();d({targetHash:q,color:ce,fromRow:T,fromLane:R})}})}return{nodes:y,segments:l,maxLane:f}}function Vt(o){let{segment:s,rowHeight:r,laneWidth:a,padX:u,style:h,expandedRow:g=-1,detailsHeight:y=0}=o,l=b=>g>=0&&y>0&&b>g?b*r+y+r/2:b*r+r/2,N=u+s.fromLane*a,f=l(s.fromRow),x=u+s.toLane*a,d=l(s.toRow);if(N===x)return`M ${N} ${f} L ${x} ${d}`;if(h==="angular"){let b=f+r*.5;return b>=d?`M ${N} ${f} L ${x} ${d}`:`M ${N} ${f} L ${N} ${b} L ${x} ${d}`}if(s.toRow-s.fromRow<=1){if(g>=0&&y>0&&s.fromRow<=g&&s.toRow>g){let R=f+r,O=f+r*.45,c=R-r*.45;return`M ${N} ${f} C ${N} ${O}, ${x} ${c}, ${x} ${R} L ${x} ${d}`}let b=f+r*.5,_=d-r*.5;return`M ${N} ${f} C ${N} ${b}, ${x} ${_}, ${x} ${d}`}if(s.toLane>s.fromLane){let b=f+r,_=f+r*.45,R=b-r*.45;return`M ${N} ${f} C ${N} ${_}, ${x} ${R}, ${x} ${b} L ${x} ${d}`}else{let b=d-r,_=b+r*.45,R=d-r*.45;return`M ${N} ${f} L ${N} ${b} C ${N} ${_}, ${x} ${R}, ${x} ${d}`}}var Rn={":art:":"\u{1F3A8}",":zap:":"\u26A1",":fire:":"\u{1F525}",":bug:":"\u{1F41B}",":ambulance:":"\u{1F691}\uFE0F",":sparkles:":"\u2728",":memo:":"\u{1F4DD}",":rocket:":"\u{1F680}",":lipstick:":"\u{1F484}",":tada:":"\u{1F389}",":white_check_mark:":"\u2705",":lock:":"\u{1F512}\uFE0F",":bookmark:":"\u{1F516}",":rotating_light:":"\u{1F6A8}",":construction:":"\u{1F6A7}",":green_heart:":"\u{1F49A}",":arrow_down:":"\u2B07\uFE0F",":arrow_up:":"\u2B06\uFE0F",":pushpin:":"\u{1F4CC}",":construction_worker:":"\u{1F477}",":chart_with_upwards_trend:":"\u{1F4C8}",":recycle:":"\u267B\uFE0F",":heavy_plus_sign:":"\u2795",":heavy_minus_sign:":"\u2796",":wrench:":"\u{1F527}",":hammer:":"\u{1F528}",":globe_with_meridians:":"\u{1F310}",":pencil2:":"\u270F\uFE0F",":rewind:":"\u23EA\uFE0F",":twisted_rightwards_arrows:":"\u{1F500}",":package:":"\u{1F4E6}\uFE0F",":alien:":"\u{1F47D}\uFE0F",":truck:":"\u{1F69A}",":page_facing_up:":"\u{1F4C4}",":boom:":"\u{1F4A5}",":bento:":"\u{1F371}",":wheelchair:":"\u267F\uFE0F",":bulb:":"\u{1F4A1}",":speech_balloon:":"\u{1F4AC}",":card_file_box:":"\u{1F5C3}\uFE0F",":loud_sound:":"\u{1F50A}",":mute:":"\u{1F507}",":Coffin:":"\u26B0\uFE0F",":test_tube:":"\u{1F9EA}",":necktie:":"\u{1F454}",":stethoscope:":"\u{1FA7A}",":bricks:":"\u{1F9F1}"};function Sn(o){return o.replace(/:[a-z0-9_+-]+:/gi,s=>{let r=s.toLowerCase();return Rn[r]??s})}function Tn(o){return/^https?:\/\//i.test(o.trim())}var Pn=4096,vt=new Map;function An(o){if(vt.has(o))return vt.get(o)??null;let s;try{s=new RegExp(o,"g")}catch{s=null}return vt.set(o,s),s}function gt(o,s=[]){let r=Sn(o),a=[],u=/(`[^`]+`|https?:\/\/[^\s)]+)/g,h=0,g,y=l=>{if(l){if(s.length===0){a.push({kind:"text",text:l});return}if(l.length>Pn){a.push({kind:"text",text:l});return}for(let N of s){let f=An(N.pattern);if(!f)continue;f.lastIndex=0;let x=0,d,T=[];for(;(d=f.exec(l))!==null;){d.index>x&&T.push({kind:"text",text:l.slice(x,d.index)});let b=N.urlTemplate;if(d.forEach((_,R)=>{_!==void 0&&(b=b.replace(new RegExp(`\\$${R}`,"g"),_))}),Tn(b)?T.push({kind:"link",text:d[0],href:b}):T.push({kind:"text",text:d[0]}),x=d.index+d[0].length,d[0].length===0)break}if(T.length>0){x<l.length&&T.push({kind:"text",text:l.slice(x)}),a.push(...T);return}}a.push({kind:"text",text:l})}};for(;(g=u.exec(r))!==null;){g.index>h&&y(r.slice(h,g.index));let l=g[0];l.startsWith("`")&&l.endsWith("`")?a.push({kind:"code",text:l.slice(1,-1)}):a.push({kind:"link",text:l,href:l}),h=g.index+l.length}return h<r.length&&y(r.slice(h)),a.length>0?a:[{kind:"text",text:r}]}function Xt(o,s){let r={name:"",path:"",kind:"folder",children:[]};for(let u of o){let h=u.newPath.split("/").filter(Boolean),g=r,y="";for(let l=0;l<h.length;l++){let N=h[l];if(y=y?`${y}/${N}`:N,l===h.length-1)g.children.push({name:N,path:u.newPath,kind:"file",children:[],fileChange:u});else{let x=g.children.find(d=>d.kind==="folder"&&d.name===N);x||(x={name:N,path:y,kind:"folder",children:[]},g.children.push(x)),g=x}}}function a(u){return u.map(g=>{if(g.kind==="file")return g;let y={...g,children:a(g.children)};for(;s&&y.children.length===1&&y.children[0].kind==="folder";){let l=y.children[0];y={name:`${y.name}/${l.name}`,path:l.path,kind:"folder",children:l.children}}return y}).sort((g,y)=>g.kind!==y.kind?g.kind==="folder"?-1:1:g.name.localeCompare(y.name))}return a(r.children)}function Yt(o){let s=[],r=0,a=o.lines;for(;r<a.length;){let u=a[r];if(u.type==="context"){s.push({leftLineNumber:u.oldLineNumber,leftContent:u.content,leftType:"context",rightLineNumber:u.newLineNumber,rightContent:u.content,rightType:"context"}),r+=1;continue}if(u.type==="meta"){s.push({leftLineNumber:null,leftContent:u.content,leftType:"meta",rightLineNumber:null,rightContent:u.content,rightType:"meta"}),r+=1;continue}let h=[],g=[];for(;r<a.length&&a[r].type==="del";)h.push(a[r]),r+=1;for(;r<a.length&&a[r].type==="add";)g.push(a[r]),r+=1;let y=Math.max(h.length,g.length);for(let l=0;l<y;l++){let N=h[l],f=g[l];s.push({leftLineNumber:N?N.oldLineNumber:null,leftContent:N?N.content:"",leftType:N?"del":"empty",rightLineNumber:f?f.newLineNumber:null,rightContent:f?f.content:"",rightType:f?"add":"empty"})}}return s}function nt(o,s,r=Date.now()){if(!o)return"";let a=new Date(o*1e3);if(s==="iso")return a.toISOString().slice(0,16).replace("T"," ");if(s==="datetime")return a.toLocaleString();let u=Math.max(0,Math.floor((r-o*1e3)/1e3));if(u<60)return"just now";let h=Math.floor(u/60);if(h<60)return`${h}m ago`;let g=Math.floor(h/60);if(g<24)return`${g}h ago`;let y=Math.floor(g/24);if(y<30)return`${y}d ago`;let l=Math.floor(y/30);return l<12?`${l}mo ago`:`${Math.floor(y/365)}y ago`}var Kt=globalThis.__ZCC_HOST_REACT__,z=Kt.Fragment;function e(o,s,r){return Kt.createElement(o,r===void 0?s:{...s,key:r})}var t=e;function Zt(o){let[s,r]=w(!1),[a,u]=w(""),{repos:h,selectedRepoRelPath:g,onSelectRepo:y,branches:l,remoteBranches:N,repoSettings:f,globalSettings:x,onUpdateRepoSettings:d,onUpdateGlobalSettings:T,onFetch:b,onPush:_,canPush:R,onScrollToHead:O,onToggleFind:c,findOpen:q,onOpenRepoSettings:oe,onRefresh:he,projects:ce,selectedProjectId:F,onSelectProject:A,loading:Z,headerActions:$}=o,K=f.selectedBranches,be=K.length===0,Pe=[...l,...f.showRemoteBranches?N.map(S=>`remotes/${S}`):[]].filter(S=>!a.trim()||S.toLowerCase().includes(a.trim().toLowerCase())),ie=S=>{let se=new Set(K);se.has(S)?se.delete(S):se.add(S),d({selectedBranches:[...se]})};return t("header",{className:"gg-control-bar git-graph-toolbar",role:"toolbar","aria-label":"Git Tree controls",children:[t("div",{className:"git-graph-toolbar-left",children:[e("span",{className:"git-graph-title",children:"\u2442 Git Tree"}),ce&&ce.length>1&&t("label",{className:"gg-control-project-label",children:[e("span",{className:"gg-control-muted-label",children:"Project:"}),e("select",{"aria-label":"Select project",className:"gg-select git-graph-select",value:F,onChange:S=>A?.(S.target.value),children:ce.map(S=>e("option",{value:S.id,children:S.name},S.id))})]}),h.length>1&&t("label",{className:"gg-control-project-label",children:[e("span",{className:"gg-control-muted-label",children:"Repo:"}),e("select",{"aria-label":"Select repository",className:"gg-select git-graph-select",value:g,onChange:S=>y(S.target.value),children:h.map(S=>t("option",{value:S.relPath,children:[S.label," ",S.currentBranch?`(${S.currentBranch})`:""]},S.relPath||"root"))})]}),t("div",{style:{position:"relative",zIndex:s?100:1},children:[e("button",{type:"button",className:`gg-btn git-graph-btn ${be?"":"git-graph-btn--active"}`,"aria-label":"Filter branches","aria-expanded":s,onClick:()=>r(S=>!S),"data-testid":"gg-branches-filter-btn",children:t("span",{children:["\u2442 Branches:"," ",be?"Show All":K.length===1?K[0]:`${K.length} selected`," \u25BE"]})}),s&&t(z,{children:[e("div",{className:"gg-context-overlay-fixed",onClick:()=>r(!1)}),t("div",{className:"gg-popover git-graph-popover",role:"dialog","aria-label":"Branch filter","data-testid":"gg-branches-popover",children:[t("div",{className:"gg-branch-filter-header",children:[e("strong",{className:"gg-font-12",children:"Filter Branches"}),e("button",{type:"button",className:"gg-btn git-graph-btn",onClick:()=>r(!1),children:"Close"})]}),e("input",{type:"search",className:"git-graph-input",placeholder:"Filter branch list...",value:a,onChange:S=>u(S.target.value)}),t("label",{className:"git-graph-checkbox-row",children:[e("input",{type:"checkbox",checked:be,onChange:()=>d({selectedBranches:[]})}),e("span",{children:"Show All Branches"})]}),t("label",{className:"git-graph-checkbox-row",children:[e("input",{type:"checkbox",checked:f.showRemoteBranches,onChange:S=>d({showRemoteBranches:S.target.checked})}),e("span",{children:"Show Remote Branches"})]}),t("label",{className:"git-graph-checkbox-row",children:[e("input",{type:"checkbox",checked:f.showTags,onChange:S=>d({showTags:S.target.checked})}),e("span",{children:"Show Tags"})]}),t("label",{className:"git-graph-checkbox-row",children:[e("input",{type:"checkbox",checked:f.showStashes,onChange:S=>d({showStashes:S.target.checked})}),e("span",{children:"Show Stashes"})]}),t("label",{className:"git-graph-checkbox-row",children:[e("input",{type:"checkbox",checked:f.onlyFollowFirstParent,onChange:S=>d({onlyFollowFirstParent:S.target.checked})}),e("span",{children:"Only Follow First Parent"})]}),e("div",{className:"git-graph-context-sep"}),e("div",{className:"gg-branch-scroll-list",children:Pe.map(S=>t("label",{className:"git-graph-checkbox-row",children:[e("input",{type:"checkbox",checked:K.includes(S),onChange:()=>ie(S)}),e("span",{className:"gg-ellipsis",children:S})]},S))})]})]})]}),t("select",{"aria-label":"Commit ordering",className:"gg-select git-graph-select",value:f.commitOrdering,onChange:S=>d({commitOrdering:S.target.value}),title:"Commit order",children:[e("option",{value:"date",children:"Order: Commit Date"}),e("option",{value:"author-date",children:"Order: Author Date"}),e("option",{value:"topo",children:"Order: Topological"})]}),t("button",{type:"button",className:"gg-btn git-graph-btn",title:"Toggle rounded or angular graph lines",onClick:()=>T({graphStyle:x.graphStyle==="rounded"?"angular":"rounded"}),children:["Style: ",x.graphStyle==="rounded"?"Rounded":"Angular"]}),t("button",{type:"button",className:"gg-btn git-graph-btn",title:"Toggle Commit Details location (Docked split vs Inline row)",onClick:()=>T({commitDetailsLocation:x.commitDetailsLocation==="docked"?"inline":"docked"}),children:["Details: ",x.commitDetailsLocation==="docked"?"Docked":"Inline"]})]}),t("div",{className:"git-graph-toolbar-right",children:[e("button",{type:"button",className:"gg-btn git-graph-btn",onClick:b,disabled:Z,title:"Fetch from Remote(s)",children:"\u2B07 Fetch"}),e("button",{type:"button",className:"gg-btn git-graph-btn",onClick:_,disabled:Z||!R,title:"Push current branch to remote",children:"\u2B06 Push"}),e("button",{type:"button",className:"gg-btn git-graph-btn",onClick:O,title:"Scroll to HEAD (Ctrl/Cmd+H)",children:"\u2316 HEAD"}),e("button",{type:"button",className:`gg-btn git-graph-btn ${q?"git-graph-btn--active active":""}`,onClick:c,title:"Find commits, branches, or tags (Ctrl/Cmd+F)","data-testid":"gg-find-btn",children:"\u{1F50D} Find"}),e("button",{type:"button",className:"gg-btn git-graph-btn",onClick:oe,title:"Repository Settings (Remotes, Issue Linking, Pull Requests)","data-testid":"gg-repo-settings-btn",children:"\u2699 Settings"}),t("button",{type:"button",className:"gg-btn git-graph-btn",onClick:he,disabled:Z,title:"Refresh Git Tree (Ctrl/Cmd+R)",children:["\u21BB ",Z?"Loading\u2026":"Refresh"]}),$]})]})}function Jt(o){let{query:s,onChangeQuery:r,matchCount:a,activeMatchIndex:u,onPrev:h,onNext:g,onClose:y}=o;return t("div",{className:"git-graph-find-bar",role:"search","aria-label":"Find in Git Tree","data-testid":"gg-find-widget",children:[e("input",{type:"search",className:"git-graph-input gg-find-input-width","aria-label":"Find commits",placeholder:"Find commit, hash, author, branch, tag...",value:s,autoFocus:!0,onChange:l=>r(l.target.value),onKeyDown:l=>{l.key==="Enter"?(l.preventDefault(),l.shiftKey?h():g()):l.key==="Escape"&&(l.preventDefault(),y())},"data-testid":"gg-find-input"}),e("span",{className:"gg-find-count-badge",children:s.trim()?a>0?`${u+1} / ${a}`:"0 / 0":""}),e("button",{type:"button",className:"git-graph-btn",disabled:a===0,onClick:h,title:"Previous match (Shift+Enter)","data-testid":"gg-find-prev",children:"\u2191"}),e("button",{type:"button",className:"git-graph-btn",disabled:a===0,onClick:g,title:"Next match (Enter)","data-testid":"gg-find-next",children:"\u2193"}),e("button",{type:"button",className:"git-graph-btn",onClick:y,"aria-label":"Close find widget",children:"\u2715"})]})}var Qt="zcc.gitTree.commitDetailsFilesWidth",en="zcc.gitTree.commitDetailsFilesHeight",mt="zcc.gitTree.commitDetailsHeight",yt="zcc.gitTree.commitDetailsWidth",wt=200,pt=100,tn=260,En=320;function nn(o){try{if(typeof localStorage>"u")return null;let s=Number(localStorage.getItem(o));return Number.isFinite(s)&&s>0?s:null}catch{return null}}function ye(o,s){try{if(typeof localStorage>"u")return;s===null?localStorage.removeItem(o):localStorage.setItem(o,String(s))}catch{}}function on(o,s){if(!o.length)return 290;let r=0;for(let a of o){let u=s==="list"?a.oldPath!==a.newPath?`${a.oldPath} \u2192 ${a.newPath}`:a.newPath:a.newPath.split("/").pop()||a.newPath;u.length>r&&(r=u.length)}return Math.max(260,Math.min(650,Math.round(r*7.8+120)))}function kt({mode:o,details:s,comparison:r,loading:a,inline:u,fileViewType:h,compactFolders:g,diffViewMode:y,dateFormat:l,issueRules:N,codeReview:f,selectedFilePath:x,fileDiff:d,loadingDiff:T,fileContent:b,loadingContent:_,onSelectFile:R,onLoadFileContent:O,onChangeFileViewType:c,onToggleCompactFolders:q,onChangeDiffViewMode:oe,onStartCodeReview:he,onToggleReviewedFile:ce,onEndCodeReview:F,onSelectParentHash:A,onAskAgent:Z,onCopyText:$,onClose:K}){let[be,Pe]=w({}),[ie,S]=w("diff"),se=Y(null),Ae=Y(null),we=Y(null),fe=Y(null),ee=me(()=>o==="comparison"?r?.fileChanges??[]:s?.fileChanges??[],[o,s,r]),ke=o==="comparison"?`${r?.fromHash??""}..${r?.toHash??""}`:s?.hash??"",[xe,Ee]=w(()=>nn(mt)),[Ce,He]=w(()=>nn(yt)),[Ne,Be]=w(!1),[Xe,De]=w(!1),[Re,$e]=w(()=>on(ee,h)),[Le,Ye]=w(!1),[Me,je]=w(()=>{let m=ee.length*28+48;return Math.min(260,Math.max(pt,m))}),We=Y(ke);le(()=>{We.current!==ke&&(We.current=ke,De(!1),Ye(!1))},[ke]);let ae=Y(null),ze=Y(null),re=Y(null),Ke=Y(null);le(()=>()=>{ae.current?.(),ze.current?.(),re.current?.(),Ke.current?.(),document.body.style.cursor="",document.body.style.userSelect=""},[]),le(()=>{let m=we.current;if(!m)return;let E=()=>{m&&m.clientWidth>0&&Be(m.clientWidth<=640)};if(E(),window.addEventListener("resize",E),typeof ResizeObserver<"u"){let v=new ResizeObserver(E);return v.observe(m),()=>{window.removeEventListener("resize",E),v.disconnect()}}return()=>window.removeEventListener("resize",E)},[]),Ut(()=>{if(ee.length===0)return;let m=()=>{let v=fe.current,k=we.current;if(!(!v||!k))if(Ne){if(Le)return;let M=k.clientHeight>0?k.clientHeight:500,W=Math.floor(M*.5),j=0,te=v.querySelectorAll(".gg-file-row, .gg-folder-row");te.length>0?(te.forEach(ue=>{j+=(ue.offsetHeight||26)+2}),j+=8):j=ee.length*26+8;let Q=Math.max(v.scrollHeight+48,j+48),G=Q>W?W:Math.max(pt,Q),P=Math.max(pt,Math.min(Math.floor(M*.8),G));je(P)}else{if(Xe)return;let M=0;v.querySelectorAll(".gg-file-row, .gg-folder-row").forEach(G=>{let P=G.querySelector(".gg-file-path");if(P){let ue=Math.max(0,P.scrollWidth-P.clientWidth),_e=G.offsetWidth+ue;_e>M&&(M=_e)}else G.scrollWidth>M&&(M=G.scrollWidth)});let j=M>0?M+24:0;j<=0&&(j=on(ee,h));let te=k.clientWidth>0?Math.floor(k.clientWidth*.6):650,Q=Math.max(wt,Math.min(Math.max(wt,te),j));$e(Q)}};m();let E=requestAnimationFrame(m);return()=>cancelAnimationFrame(E)},[ee,h,g,Xe,Le,Ne]);let ot=m=>{m.preventDefault(),document.body.style.cursor="row-resize",document.body.style.userSelect="none";let E=m.clientY,v=Me,k=v,M=te=>{let Q=te.clientY-E,G=we.current,P=G&&G.clientHeight>0?G.clientHeight:600,ue=Math.floor(P*.8);k=Math.max(pt,Math.min(ue,Math.round(v+Q))),je(k),Ye(!0)},W=()=>{document.body.style.cursor="",document.body.style.userSelect="",window.removeEventListener("mousemove",M),window.removeEventListener("mouseup",j),ze.current=null},j=()=>{W(),ye(en,k)};ze.current=W,window.addEventListener("mousemove",M),window.addEventListener("mouseup",j)},Ue=()=>{Ye(!1),ye(en,null)},it=m=>{m.preventDefault(),document.body.style.cursor="col-resize",document.body.style.userSelect="none";let E=m.clientX,v=Re,k=v,M=te=>{let Q=te.clientX-E,G=we.current,P=G&&G.clientWidth>0?Math.floor(G.clientWidth*.75):800;k=Math.max(wt,Math.min(P,Math.round(v+Q))),$e(k),De(!0)},W=()=>{document.body.style.cursor="",document.body.style.userSelect="",window.removeEventListener("mousemove",M),window.removeEventListener("mouseup",j),ae.current=null},j=()=>{W(),ye(Qt,k)};ae.current=W,window.addEventListener("mousemove",M),window.addEventListener("mouseup",j)},at=()=>{De(!1),ye(Qt,null)},Ze=m=>{m.preventDefault(),document.body.style.cursor="row-resize",document.body.style.userSelect="none";let E=m.clientY,v=Ae.current?.offsetHeight??(xe||480),k=v,M=te=>{let Q=E-te.clientY,G=typeof window<"u"?Math.round(window.innerHeight*.88):900;k=Math.max(tn,Math.min(G,Math.round(v+Q))),Ee(k)},W=()=>{document.body.style.cursor="",document.body.style.userSelect="",window.removeEventListener("mousemove",M),window.removeEventListener("mouseup",j),re.current=null},j=()=>{W(),ye(mt,k)};re.current=W,window.addEventListener("mousemove",M),window.addEventListener("mouseup",j)},Je=m=>{m.preventDefault(),document.body.style.cursor="row-resize",document.body.style.userSelect="none";let E=m.clientY,v=Ae.current?.offsetHeight??(xe||480),k=v,M=te=>{let Q=te.clientY-E,G=typeof window<"u"?Math.round(window.innerHeight*.88):900;k=Math.max(tn,Math.min(G,Math.round(v+Q))),Ee(k)},W=()=>{document.body.style.cursor="",document.body.style.userSelect="",window.removeEventListener("mousemove",M),window.removeEventListener("mouseup",j),re.current=null},j=()=>{W(),ye(mt,k)};re.current=W,window.addEventListener("mousemove",M),window.addEventListener("mouseup",j)},Ge=()=>{Ee(null),ye(mt,null)},Qe=m=>{m.preventDefault(),document.body.style.cursor="col-resize",document.body.style.userSelect="none";let E=m.clientX,v=Ae.current?.offsetWidth??(Ce||500),k=v,M=te=>{let Q=E-te.clientX,G=typeof window<"u"?Math.round(window.innerWidth*.8):1e3;k=Math.max(En,Math.min(G,Math.round(v+Q))),He(k)},W=()=>{document.body.style.cursor="",document.body.style.userSelect="",window.removeEventListener("mousemove",M),window.removeEventListener("mouseup",j),Ke.current=null},j=()=>{W(),ye(yt,k)};Ke.current=W,window.addEventListener("mousemove",M),window.addEventListener("mouseup",j)},et=()=>{He(null),ye(yt,null)},J=me(()=>{let m={};return xe&&(m.height=`${xe}px`,m.maxHeight="88vh"),!u&&Ce&&(m.width=`${Ce}px`,m.maxWidth="80%"),Object.keys(m).length>0?m:void 0},[u,xe,Ce]);le(()=>{x&&se.current&&se.current?.scrollIntoView?.({behavior:"smooth",block:"nearest"})},[x]);let Rt=me(()=>Xt(ee,g),[ee,g]),Se=me(()=>new Set(f?.reviewedFiles??[]),[f]),Oe=m=>{Pe(E=>({...E,[m]:!E[m]}))},V=m=>gt(m,N).map((v,k)=>v.kind==="code"?e("code",{children:v.text},k):v.kind==="link"&&v.href?e("a",{href:v.href,target:"_blank",rel:"noreferrer",children:v.text},k):e(ve.Fragment,{children:v.text},k)),pe=(m,E,v=0)=>{let k=x===m.newPath,M=Se.has(m.newPath);return t("div",{className:`gg-file-row ${k?"selected":""}`,style:{paddingLeft:`${12+v*14}px`},onClick:()=>{R(m),ie==="source"&&O?.(m.newPath)},"data-testid":`gg-file-row-${m.newPath}`,children:[f&&e("input",{type:"checkbox",checked:M,onClick:W=>W.stopPropagation(),onChange:W=>ce(m.newPath,W.target.checked),title:"Mark file as reviewed"}),e("span",{className:`gg-file-status gg-file-status-${m.status}`,children:m.status}),t("span",{className:"gg-file-path",style:{textDecoration:M?"line-through":void 0,opacity:M?.65:1},title:m.oldPath!==m.newPath?`${m.oldPath} \u2192 ${m.newPath}`:m.newPath,children:[E,m.staged!==void 0&&t("span",{className:"gg-file-badge",children:["(",m.staged?"staged":"unstaged",")"]})]}),t("span",{className:"gg-file-stat",children:[m.additions!==null&&m.additions>0&&t("span",{className:"gg-stat-add",children:["+",m.additions]}),m.deletions!==null&&m.deletions>0&&t("span",{className:"gg-stat-del",children:["-",m.deletions]})]}),e("button",{type:"button",className:"gg-btn gg-btn-icon gg-btn-compact-10",title:"Copy File Path",onClick:W=>{W.stopPropagation(),$(m.newPath,"File path")},children:"\u{1F4CB}"})]},`${m.newPath}:${m.staged?"staged":"work"}`)},L=(m,E=0)=>m.map(v=>{if(v.kind==="file"&&v.fileChange)return pe(v.fileChange,v.name,E);let k=!!be[v.path];return t(ve.Fragment,{children:[t("div",{className:"gg-folder-row",style:{paddingLeft:`${12+E*14}px`},onClick:()=>Oe(v.path),children:[e("span",{children:k?"\u25B8":"\u25BE"}),t("span",{children:["\u{1F4C1} ",v.name]})]}),!k&&L(v.children,E+1)]},`folder:${v.path}`)});return t("div",{ref:Ae,className:`gg-details-pane ${u?"gg-details-inline inline":""}`,style:J,"data-testid":"gg-details-pane",children:[e("div",{className:"gg-details-top-resizer",onMouseDown:Ze,onDoubleClick:Ge,title:"Drag to resize height \xB7 Double-click to reset","data-testid":"gg-details-top-resizer"}),u&&e("div",{className:"gg-details-bottom-resizer",onMouseDown:Je,onDoubleClick:Ge,title:"Drag to resize height \xB7 Double-click to reset","data-testid":"gg-details-bottom-resizer"}),!u&&e("div",{className:"gg-details-left-resizer",onMouseDown:Qe,onDoubleClick:et,title:"Drag to resize pane width \xB7 Double-click to reset","data-testid":"gg-details-left-resizer"}),t("div",{className:"gg-details-header",children:[e("div",{className:"gg-details-header-title",children:o==="comparison"&&r?t(z,{children:[e("span",{children:"Comparing"}),e("span",{className:"gg-commit-hash gg-commit-hash-auto",children:r.fromHash.slice(0,7)}),e("span",{children:"\u2194"}),e("span",{className:"gg-commit-hash gg-commit-hash-auto",children:r.toHash.slice(0,7)})]}):s?t(z,{children:[e("span",{children:s.hash==="*"?"Uncommitted Changes":`Commit ${s.abbreviatedHash}`}),s.signature&&t("span",{className:"gg-ref-badge gg-ref-tag",title:s.signature.signer||s.signature.label,children:["\u{1F512} ",s.signature.label]})]}):e("span",{children:"Commit Details"})}),t("div",{className:"gg-flex-row gg-gap-4 gg-flex-shrink-0",children:[e("button",{type:"button",className:"gg-btn gg-btn-primary",onClick:()=>Z(x??void 0),title:"Spawn a Zana Agent thread with this commit and diff context","data-testid":"gg-ask-agent-btn",children:"\u2728 Ask Agent"}),f?t("button",{type:"button",className:"gg-btn",onClick:F,title:"End Code Review","data-testid":"gg-end-review-btn",children:["\u2713 End Review (",Se.size,"/",ee.length,")"]}):e("button",{type:"button",className:"gg-btn",onClick:he,title:"Start Persistent Code Review","data-testid":"gg-start-review-btn",children:"\u{1F441} Code Review"}),e("button",{type:"button",className:"gg-btn gg-btn-icon",onClick:K,title:"Close Details (Esc)","data-testid":"gg-close-details-btn",children:"\u2715"})]})]}),a?e("div",{className:"gg-empty",children:"Loading commit details\u2026"}):t("div",{className:"gg-details-body",children:[o==="single"&&s&&s.hash!=="*"&&t("div",{className:"gg-details-meta",children:[t("div",{className:"gg-details-meta-grid",children:[e("span",{className:"gg-details-meta-label",children:"Commit:"}),t("span",{children:[e("code",{children:s.hash})," ",e("button",{type:"button",className:"gg-btn gg-btn-icon gg-btn-compact-10",onClick:()=>$(s.hash,"Commit hash"),children:"Copy"})]}),e("span",{className:"gg-details-meta-label",children:"Parents:"}),e("span",{children:s.parents.length===0?"None (root commit)":s.parents.map((m,E)=>t(ve.Fragment,{children:[E>0&&", ",e("span",{className:"gg-parent-link",onClick:()=>A(m),children:m.slice(0,8)})]},m))}),e("span",{className:"gg-details-meta-label",children:"Author:"}),t("span",{children:[s.authorName," <",s.authorEmail,"> (",nt(s.authorDate,l),")"]}),e("span",{className:"gg-details-meta-label",children:"Committer:"}),t("span",{children:[s.committerName," <",s.committerEmail,"> (",nt(s.commitDate,l),")"]})]}),t("div",{className:"gg-details-message",children:[e("strong",{children:V(s.subject)}),s.body?`

${s.body}`:""]})]}),t("div",{ref:we,className:`gg-details-columns ${Ne?"stacked":"side-by-side"}`,"data-testid":"gg-details-columns",children:[t("div",{className:"gg-details-col-files",style:Ne?{height:`${Me}px`,flexBasis:`${Me}px`,width:"100%"}:{width:`${Re}px`,flexBasis:`${Re}px`},children:[t("div",{className:"gg-files-toolbar",children:[t("span",{children:["Changed Files (",ee.length,")",f?` \u2022 Reviewed ${Se.size}/${ee.length}`:""]}),t("div",{className:"gg-flex-row gg-gap-4",children:[e("button",{type:"button",className:`gg-btn gg-btn-compact-11 ${h==="tree"?"gg-btn-active":""}`,onClick:()=>c("tree"),"data-testid":"gg-view-tree-btn",children:"Tree"}),e("button",{type:"button",className:`gg-btn gg-btn-compact-11 ${h==="list"?"gg-btn-active":""}`,onClick:()=>c("list"),"data-testid":"gg-view-list-btn",children:"List"}),h==="tree"&&e("button",{type:"button",className:`gg-btn gg-btn-compact-11 ${g?"gg-btn-active":""}`,onClick:q,title:"Compact single-child folders",children:"Compact"})]})]}),e("div",{ref:fe,className:"gg-file-list","data-testid":"gg-file-list",children:ee.length===0?e("div",{className:"gg-empty gg-pad-12",children:"No file changes in this commit."}):h==="tree"?L(Rt):ee.map(m=>pe(m,m.oldPath!==m.newPath?`${m.oldPath} \u2192 ${m.newPath}`:m.newPath,0))})]}),Ne?e("div",{className:"gg-details-row-resizer",onMouseDown:ot,onDoubleClick:Ue,title:"Drag to resize \xB7 Double-click to auto-split","data-testid":"gg-details-row-resizer"}):e("div",{className:"gg-details-col-resizer",onMouseDown:it,onDoubleClick:at,title:"Drag to resize column \xB7 Double-click to auto-fit","data-testid":"gg-details-col-resizer"}),e("div",{className:"gg-details-col-diff",children:x?t("div",{className:"gg-diff-viewer","data-testid":"gg-diff-viewer",ref:se,children:[t("div",{className:"gg-diff-toolbar",children:[e("span",{style:{fontFamily:"var(--font-mono, monospace)",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",fontWeight:600},title:x,children:x}),t("div",{className:"gg-flex-row gg-gap-4",children:[e("button",{type:"button",className:`gg-btn gg-btn-pad-8 ${ie==="diff"?"gg-btn-active":""}`,onClick:()=>S("diff"),"data-testid":"gg-view-diff-btn",title:"View diff changes",children:"Diff"}),e("button",{type:"button",className:`gg-btn gg-btn-pad-8 ${ie==="source"?"gg-btn-active":""}`,onClick:()=>{S("source"),x&&!b&&O?.(x)},"data-testid":"gg-view-source-btn",title:"View full source code",children:"Source Code"}),ie==="diff"&&t(z,{children:[e("button",{type:"button",className:`gg-btn gg-btn-compact-11 ${y==="unified"?"gg-btn-active":""}`,onClick:()=>oe("unified"),"data-testid":"gg-diff-unified-btn",children:"Unified"}),e("button",{type:"button",className:`gg-btn gg-btn-compact-11 ${y==="split"?"gg-btn-active":""}`,onClick:()=>oe("split"),"data-testid":"gg-diff-split-btn",children:"Split"})]}),e("button",{type:"button",className:"gg-btn gg-btn-icon gg-btn-compact-11",title:ie==="source"?"Copy file content":"Copy diff",onClick:()=>$(ie==="source"?b?.content??"":d?.rawDiff??"",ie==="source"?"Source code":"Diff"),children:"\u{1F4CB}"})]})]}),e("div",{className:"gg-diff-content-scroll",children:ie==="source"?_?e("div",{className:"gg-empty gg-pad-16",children:"Loading source code\u2026"}):b?b.isBinary?e("div",{className:"gg-empty gg-pad-16",children:"Binary file \u2014 cannot display text content."}):e("table",{className:"gg-source-table","data-testid":"gg-source-code-table",children:e("tbody",{children:b.content.split(/\r?\n/).map((m,E)=>t("tr",{className:"gg-source-line",children:[e("td",{className:"gg-diff-gutter",children:E+1}),e("td",{className:"gg-diff-code",children:m||" "})]},E))})}):e("div",{className:"gg-empty gg-pad-16",children:"No source code available for this file."}):T?e("div",{className:"gg-empty gg-pad-16",children:"Loading diff\u2026"}):d?d.isBinary?e("div",{className:"gg-empty gg-pad-16",children:"Binary file changed \u2014 inline text diff not available."}):d.hunks.length===0?e("div",{className:"gg-empty gg-pad-16",children:"No textual diff hunks (empty file or mode-only change)."}):y==="unified"?e("table",{className:"gg-diff-table","data-testid":"gg-diff-unified-table",children:e("tbody",{children:d.hunks.map((m,E)=>t(ve.Fragment,{children:[e("tr",{className:"gg-diff-hunk-header",children:e("td",{colSpan:3,className:"gg-diff-code",children:m.header})}),m.lines.map((v,k)=>t("tr",{className:v.type==="add"?"gg-diff-line-add":v.type==="del"?"gg-diff-line-del":"",children:[e("td",{className:"gg-diff-gutter",children:v.oldLineNumber??""}),e("td",{className:"gg-diff-gutter",children:v.newLineNumber??""}),e("td",{className:"gg-diff-code",children:v.type==="add"?`+${v.content}`:v.type==="del"?`-${v.content}`:` ${v.content}`})]},`${E}-${k}`))]},E))})}):e("table",{className:"gg-diff-table","data-testid":"gg-diff-split-table",children:e("tbody",{children:d.hunks.map((m,E)=>{let v=Yt(m);return t(ve.Fragment,{children:[e("tr",{className:"gg-diff-hunk-header",children:e("td",{colSpan:4,className:"gg-diff-code",children:m.header})}),v.map((k,M)=>t("tr",{children:[e("td",{className:`gg-diff-gutter ${k.leftType==="del"?"gg-diff-line-del":""}`,children:k.leftLineNumber??""}),e("td",{className:`gg-diff-code gg-diff-half-width ${k.leftType==="del"?"gg-diff-line-del":""}`,children:k.leftContent}),e("td",{className:`gg-diff-gutter ${k.rightType==="add"?"gg-diff-line-add":""}`,children:k.rightLineNumber??""}),e("td",{className:`gg-diff-code gg-diff-half-width ${k.rightType==="add"?"gg-diff-line-add":""}`,children:k.rightContent})]},`${E}-${M}`))]},E)})})}):e("div",{className:"gg-empty gg-pad-16",children:"Select a file to inspect its diff."})})]}):e("div",{className:"gg-empty",style:{height:"100%",display:"flex",alignItems:"center",justifyContent:"center",padding:"24px"},children:"Select a file from the list to inspect changes."})})]})]})]})}function Dn(o){if(typeof document>"u")return!1;let s=document.createElement("textarea");s.value=o,s.style.position="fixed",s.style.top="-9999px",s.setAttribute("readonly",""),document.body.appendChild(s);try{return s.select(),document.execCommand("copy")}catch{return!1}finally{document.body.removeChild(s)}}async function an(o){try{if(navigator.clipboard?.writeText)return await navigator.clipboard.writeText(o),!0}catch{}return Dn(o)}function rn({target:o,currentBranch:s,hasCommits:r=!0,onClose:a,onRunAction:u,onOpenDialog:h,onOpenPullRequest:g,onViewTagDetails:y,onCopyText:l,onAskAgent:N}){if(!o)return null;let f={left:`${Math.min(o.x,window.innerWidth-220)}px`,top:`${Math.min(o.y,window.innerHeight-320)}px`};return e("div",{className:"gg-context-overlay-fixed",onClick:a,onContextMenu:x=>{x.preventDefault(),a()},children:t("div",{className:"gg-context-menu",style:f,onClick:x=>x.stopPropagation(),"data-testid":"gg-context-menu",children:[o.kind==="branch"&&t(z,{children:[t("div",{className:"gg-context-menu-header",children:["Branch: ",o.ref.name]}),o.ref.name!==s&&e("button",{type:"button",className:"gg-context-menu-item",onClick:()=>{a(),u({kind:"checkout-branch",branchName:o.ref.name})},children:"Checkout Branch"}),e("button",{type:"button",className:"gg-context-menu-item",onClick:()=>{a(),h({kind:"rename-branch",branchName:o.ref.name})},children:"Rename Branch\u2026"}),o.ref.name!==s&&t(z,{children:[e("button",{type:"button",className:"gg-context-menu-item",onClick:()=>{a(),h({kind:"merge-branch",branchName:o.ref.name})},children:"Merge into Current Branch\u2026"}),t("button",{type:"button",className:"gg-context-menu-item",onClick:()=>{a(),h({kind:"rebase-branch",ontoBranch:o.ref.name})},children:["Rebase Current Branch onto ",o.ref.name,"\u2026"]})]}),e("button",{type:"button",className:"gg-context-menu-item",onClick:()=>{a(),h({kind:"push-branch",branchName:o.ref.name})},children:"Push Branch\u2026"}),e("button",{type:"button",className:"gg-context-menu-item",onClick:()=>{a(),h({kind:"pull-branch",branchName:o.ref.name})},children:"Pull into Branch\u2026"}),e("button",{type:"button",className:"gg-context-menu-item",onClick:()=>{a(),g(o.ref.name)},children:"Create Pull Request\u2026"}),e("div",{className:"gg-context-menu-sep"}),e("button",{type:"button",className:"gg-context-menu-item",onClick:()=>{a(),l(o.ref.name,"Branch name")},children:"Copy Branch Name"}),o.ref.name!==s&&e("button",{type:"button",className:"gg-context-menu-item danger",onClick:()=>{a(),h({kind:"delete-branch",branchName:o.ref.name})},children:"Delete Branch\u2026"})]}),o.kind==="remote-branch"&&t(z,{children:[t("div",{className:"gg-context-menu-header",children:["Remote Branch: ",o.ref.remote,"/",o.ref.name]}),t("button",{type:"button",className:"gg-context-menu-item",onClick:()=>{a(),u({kind:"checkout-branch",branchName:o.ref.name,createAndTrackFrom:`${o.ref.remote}/${o.ref.name}`})},children:["Checkout Branch (Track ",o.ref.remote,"/",o.ref.name,")"]}),t("button",{type:"button",className:"gg-context-menu-item",onClick:()=>{a(),u({kind:"fetch-into-local-branch",remote:o.ref.remote||"origin",remoteBranch:o.ref.name,localBranch:o.ref.name,force:!1})},children:["Fetch into Local Branch (",o.ref.name,")"]}),e("button",{type:"button",className:"gg-context-menu-item",onClick:()=>{a(),h({kind:"merge-branch",branchName:`${o.ref.remote}/${o.ref.name}`})},children:"Merge into Current Branch\u2026"}),e("div",{className:"gg-context-menu-sep"}),e("button",{type:"button",className:"gg-context-menu-item",onClick:()=>{a(),l(`${o.ref.remote}/${o.ref.name}`,"Remote branch name")},children:"Copy Remote Branch Name"}),e("button",{type:"button",className:"gg-context-menu-item danger",onClick:()=>{a();let x=o.ref.remote||"origin";h({kind:"confirm-action",title:`Delete Remote Branch ${x}/${o.ref.name}?`,message:`This deletes the branch on ${x} for everyone who uses that remote.`,confirmLabel:"Delete Remote Branch",action:{kind:"delete-remote-branch",remote:x,branchName:o.ref.name}})},children:"Delete Remote Branch\u2026"})]}),o.kind==="tag"&&t(z,{children:[t("div",{className:"gg-context-menu-header",children:["Tag: ",o.ref.name]}),e("button",{type:"button",className:"gg-context-menu-item",onClick:()=>{a(),y(o.ref.name)},children:"View Tag Details"}),e("button",{type:"button",className:"gg-context-menu-item",onClick:()=>{a(),u({kind:"push-tag",tagName:o.ref.name,remote:"origin"})},children:"Push Tag to origin"}),e("button",{type:"button",className:"gg-context-menu-item",onClick:()=>{a(),l(o.ref.name,"Tag name")},children:"Copy Tag Name"}),e("div",{className:"gg-context-menu-sep"}),e("button",{type:"button",className:"gg-context-menu-item danger",onClick:()=>{a(),h({kind:"confirm-action",title:`Delete Tag ${o.ref.name}?`,message:"This deletes the local tag. Copies on remotes are kept.",confirmLabel:"Delete Tag",action:{kind:"delete-tag",tagName:o.ref.name,deleteFromRemote:null}})},children:"Delete Tag\u2026"})]}),o.kind==="stash"&&t(z,{children:[t("div",{className:"gg-context-menu-header",children:["Stash: ",o.selector]}),e("button",{type:"button",className:"gg-context-menu-item",onClick:()=>{a(),u({kind:"stash-apply",selector:o.selector,reinstateIndex:!1})},children:"Apply Stash"}),e("button",{type:"button",className:"gg-context-menu-item",onClick:()=>{a(),u({kind:"stash-pop",selector:o.selector,reinstateIndex:!1})},children:"Pop Stash"}),e("button",{type:"button",className:"gg-context-menu-item",onClick:()=>{a(),h({kind:"stash-branch",selector:o.selector})},children:"Create Branch from Stash\u2026"}),e("div",{className:"gg-context-menu-sep"}),e("button",{type:"button",className:"gg-context-menu-item danger",onClick:()=>{a(),h({kind:"confirm-action",title:`Drop ${o.selector}?`,message:`This permanently deletes the stashed changes: ${o.commit.subject}`,confirmLabel:"Drop Stash",action:{kind:"stash-drop",selector:o.selector}})},children:"Drop Stash\u2026"})]}),o.kind==="uncommitted"&&t(z,{children:[e("div",{className:"gg-context-menu-header",children:"Uncommitted Changes"}),e("button",{type:"button",className:"gg-context-menu-item",onClick:()=>{a(),h({kind:"commit-uncommitted"})},children:"Commit\u2026"}),e("button",{type:"button",className:"gg-context-menu-item",disabled:!r,title:r?void 0:"Cannot stash: Git requires an initial commit before stashing",onClick:()=>{r&&(a(),h({kind:"stash-push"}))},children:"Stash Uncommitted Changes\u2026"}),e("button",{type:"button",className:"gg-context-menu-item danger",onClick:()=>{a(),h({kind:"discard-all"})},children:"Discard All Changes\u2026"}),e("button",{type:"button",className:"gg-context-menu-item",onClick:()=>{a(),N?.("*")},children:"\u2728 Ask Agent to Review Working Tree\u2026"}),e("div",{className:"gg-context-menu-sep"}),e("button",{type:"button",className:"gg-context-menu-item danger",onClick:()=>{a(),h({kind:"confirm-action",title:"Reset Working Tree?",message:"This discards every staged and unstaged change to tracked files. Untracked files are kept. This cannot be undone.",confirmLabel:"Reset (Hard)",action:{kind:"reset-uncommitted",mode:"hard"}})},children:"Reset Working Tree (Hard)\u2026"}),e("button",{type:"button",className:"gg-context-menu-item danger",onClick:()=>{a(),h({kind:"clean-untracked"})},children:"Clean Untracked Files\u2026"})]}),o.kind==="commit"&&t(z,{children:[t("div",{className:"gg-context-menu-header",children:["Commit: ",o.commit.abbreviatedHash]}),e("button",{type:"button",className:"gg-context-menu-item",onClick:()=>{a(),h({kind:"create-branch",commit:o.commit})},children:"Create Branch\u2026"}),e("button",{type:"button",className:"gg-context-menu-item",onClick:()=>{a(),h({kind:"add-tag",commit:o.commit})},children:"Add Tag\u2026"}),e("button",{type:"button",className:"gg-context-menu-item",onClick:()=>{a(),u({kind:"checkout-commit",commitHash:o.commit.hash})},children:"Checkout Commit (Detached HEAD)"}),e("div",{className:"gg-context-menu-sep"}),e("button",{type:"button",className:"gg-context-menu-item",onClick:()=>{a(),h({kind:"cherry-pick",commit:o.commit})},children:"Cherry-Pick Commit\u2026"}),e("button",{type:"button",className:"gg-context-menu-item",onClick:()=>{a(),h({kind:"revert-commit",commit:o.commit})},children:"Revert Commit\u2026"}),e("button",{type:"button",className:"gg-context-menu-item",onClick:()=>{a(),h({kind:"reset-commit",commit:o.commit,defaultMode:"mixed"})},children:"Reset Current Branch to Here\u2026"}),e("button",{type:"button",className:"gg-context-menu-item danger",disabled:o.commit.parents.length===0,title:o.commit.parents.length===0?"Cannot drop the initial (root) commit":void 0,onClick:()=>{o.commit.parents.length!==0&&(a(),h({kind:"drop-commit",commit:o.commit}))},children:"Drop Commit\u2026"}),e("div",{className:"gg-context-menu-sep"}),e("button",{type:"button",className:"gg-context-menu-item",onClick:()=>{a(),N?.(o.commit.hash)},children:"\u2728 Ask Agent about Commit\u2026"}),e("button",{type:"button",className:"gg-context-menu-item",onClick:()=>{a(),l(o.commit.hash,"Commit hash")},children:"Copy Commit Hash"}),e("button",{type:"button",className:"gg-context-menu-item",onClick:()=>{a(),l(o.commit.subject,"Commit subject")},children:"Copy Commit Subject"})]})]})})}function sn({dialog:o,...s}){return o?e($n,{dialog:o,...s},o.kind):null}function $n({dialog:o,remotes:s,currentBranch:r,onClose:a,onRunAction:u}){let h=s[0]?.name??"origin",[g,y]=w(""),[l,N]=w(""),[f,x]=w(!0),[d,T]=w(!1),[b,_]=w(!1),[R,O]=w(o.kind==="reset-commit"?o.defaultMode:"mixed");return e("div",{className:"gg-modal-backdrop",onClick:a,children:t("div",{className:"gg-modal",onClick:c=>c.stopPropagation(),"data-testid":`gg-dialog-${o.kind}`,children:[o.kind==="create-branch"&&t(z,{children:[t("div",{className:"gg-modal-header",children:[t("span",{children:["Create Branch at ",o.commit.abbreviatedHash]}),e("button",{type:"button",className:"gg-btn gg-btn-icon",onClick:a,children:"\u2715"})]}),t("div",{className:"gg-modal-body",children:[t("div",{className:"gg-field",children:[e("label",{className:"gg-field-label",children:"Branch Name"}),e("input",{type:"text",className:"gg-input",placeholder:"feature/my-branch",value:g,onChange:c=>y(c.target.value),autoFocus:!0})]}),t("label",{className:"gg-checkbox-row",children:[e("input",{type:"checkbox",checked:f,onChange:c=>x(c.target.checked)}),e("span",{children:"Check out branch after creation"})]})]}),t("div",{className:"gg-modal-footer",children:[e("button",{type:"button",className:"gg-btn",onClick:a,children:"Cancel"}),e("button",{type:"button",className:"gg-btn gg-btn-primary",disabled:!g.trim(),onClick:()=>{u({kind:"create-branch",branchName:g.trim(),startPoint:o.commit.hash,checkout:f}),a()},children:"Create Branch"})]})]}),o.kind==="rename-branch"&&t(z,{children:[t("div",{className:"gg-modal-header",children:[t("span",{children:["Rename Branch ",o.branchName]}),e("button",{type:"button",className:"gg-btn gg-btn-icon",onClick:a,children:"\u2715"})]}),e("div",{className:"gg-modal-body",children:t("div",{className:"gg-field",children:[e("label",{className:"gg-field-label",children:"New Branch Name"}),e("input",{type:"text",className:"gg-input",value:g,placeholder:o.branchName,onChange:c=>y(c.target.value),autoFocus:!0})]})}),t("div",{className:"gg-modal-footer",children:[e("button",{type:"button",className:"gg-btn",onClick:a,children:"Cancel"}),e("button",{type:"button",className:"gg-btn gg-btn-primary",disabled:!g.trim(),onClick:()=>{u({kind:"rename-branch",oldName:o.branchName,newName:g.trim()}),a()},children:"Rename"})]})]}),o.kind==="delete-branch"&&t(z,{children:[t("div",{className:"gg-modal-header",children:[t("span",{children:["Delete Branch ",o.branchName]}),e("button",{type:"button",className:"gg-btn gg-btn-icon",onClick:a,children:"\u2715"})]}),e("div",{className:"gg-modal-body",children:t("label",{className:"gg-checkbox-row",children:[e("input",{type:"checkbox",checked:d,onChange:c=>T(c.target.checked)}),e("span",{children:"Force delete (-D) even if unmerged"})]})}),t("div",{className:"gg-modal-footer",children:[e("button",{type:"button",className:"gg-btn",onClick:a,children:"Cancel"}),e("button",{type:"button",className:"gg-btn gg-btn-primary",onClick:()=>{u({kind:"delete-branch",branchName:o.branchName,force:d}),a()},children:"Delete Branch"})]})]}),o.kind==="merge-branch"&&t(z,{children:[t("div",{className:"gg-modal-header",children:[t("span",{children:["Merge ",o.branchName," into Current Branch"]}),e("button",{type:"button",className:"gg-btn gg-btn-icon",onClick:a,children:"\u2715"})]}),t("div",{className:"gg-modal-body",children:[t("label",{className:"gg-checkbox-row",children:[e("input",{type:"checkbox",checked:d,onChange:c=>T(c.target.checked)}),e("span",{children:"Create a new commit even if fast-forward is possible (--no-ff)"})]}),t("label",{className:"gg-checkbox-row",children:[e("input",{type:"checkbox",checked:b,onChange:c=>_(c.target.checked)}),e("span",{children:"Squash commits (--squash)"})]})]}),t("div",{className:"gg-modal-footer",children:[e("button",{type:"button",className:"gg-btn",onClick:a,children:"Cancel"}),e("button",{type:"button",className:"gg-btn gg-btn-primary",onClick:()=>{u({kind:"merge",target:o.branchName,noFastForward:d,squash:b,noCommit:!1}),a()},children:"Merge"})]})]}),o.kind==="rebase-branch"&&t(z,{children:[t("div",{className:"gg-modal-header",children:[t("span",{children:["Rebase Current Branch onto ",o.ontoBranch]}),e("button",{type:"button",className:"gg-btn gg-btn-icon",onClick:a,children:"\u2715"})]}),e("div",{className:"gg-modal-body",children:t("label",{className:"gg-checkbox-row",children:[e("input",{type:"checkbox",checked:f,onChange:c=>x(c.target.checked)}),e("span",{children:"Auto-stash uncommitted changes before rebase (--autostash)"})]})}),t("div",{className:"gg-modal-footer",children:[e("button",{type:"button",className:"gg-btn",onClick:a,children:"Cancel"}),e("button",{type:"button",className:"gg-btn gg-btn-primary",onClick:()=>{u({kind:"rebase",onto:o.ontoBranch,autostash:f}),a()},children:"Rebase"})]})]}),o.kind==="push-branch"&&t(z,{children:[t("div",{className:"gg-modal-header",children:[t("span",{children:["Push Branch ",o.branchName]}),e("button",{type:"button",className:"gg-btn gg-btn-icon",onClick:a,children:"\u2715"})]}),t("div",{className:"gg-modal-body",children:[t("div",{className:"gg-field",children:[e("label",{className:"gg-field-label",children:"Remote"}),e("input",{type:"text",className:"gg-input",value:g||h,onChange:c=>y(c.target.value)})]}),t("label",{className:"gg-checkbox-row",children:[e("input",{type:"checkbox",checked:f,onChange:c=>x(c.target.checked)}),e("span",{children:"Set upstream (-u)"})]}),t("label",{className:"gg-checkbox-row",children:[e("input",{type:"checkbox",checked:d,onChange:c=>T(c.target.checked)}),e("span",{children:"Force with lease (--force-with-lease)"})]})]}),t("div",{className:"gg-modal-footer",children:[e("button",{type:"button",className:"gg-btn",onClick:a,children:"Cancel"}),e("button",{type:"button",className:"gg-btn gg-btn-primary",onClick:()=>{u({kind:"push-branch",branchName:o.branchName,remote:(g||h).trim(),setUpstream:f,forceMode:d?"force-with-lease":"none"}),a()},children:"Push"})]})]}),o.kind==="pull-branch"&&t(z,{children:[t("div",{className:"gg-modal-header",children:[t("span",{children:["Pull Branch ",o.branchName]}),e("button",{type:"button",className:"gg-btn gg-btn-icon",onClick:a,children:"\u2715"})]}),t("div",{className:"gg-modal-body",children:[t("div",{className:"gg-field",children:[e("label",{className:"gg-field-label",children:"Remote"}),e("input",{type:"text",className:"gg-input",value:g||h,onChange:c=>y(c.target.value)})]}),o.branchName===r?t("label",{className:"gg-checkbox-row",children:[e("input",{type:"checkbox",checked:d,onChange:c=>T(c.target.checked)}),e("span",{children:"Rebase instead of merge (--rebase)"})]}):t("p",{className:"gg-margin-0 gg-font-12",children:[e("code",{children:o.branchName})," is not checked out, so it will only be fast-forwarded. Your current branch is not changed."]})]}),t("div",{className:"gg-modal-footer",children:[e("button",{type:"button",className:"gg-btn",onClick:a,children:"Cancel"}),e("button",{type:"button",className:"gg-btn gg-btn-primary",onClick:()=>{u({kind:"pull-branch",remote:(g||h).trim(),branchName:o.branchName,noFastForward:!1,squash:!1,rebase:d}),a()},children:"Pull"})]})]}),o.kind==="cherry-pick"&&t(z,{children:[t("div",{className:"gg-modal-header",children:[t("span",{children:["Cherry-Pick Commit ",o.commit.abbreviatedHash]}),e("button",{type:"button",className:"gg-btn gg-btn-icon",onClick:a,children:"\u2715"})]}),t("div",{className:"gg-modal-body",children:[t("label",{className:"gg-checkbox-row",children:[e("input",{type:"checkbox",checked:f,onChange:c=>x(c.target.checked)}),e("span",{children:"Record origin commit hash in message (-x)"})]}),t("label",{className:"gg-checkbox-row",children:[e("input",{type:"checkbox",checked:d,onChange:c=>T(c.target.checked)}),e("span",{children:"Stage changes without committing (--no-commit)"})]})]}),t("div",{className:"gg-modal-footer",children:[e("button",{type:"button",className:"gg-btn",onClick:a,children:"Cancel"}),e("button",{type:"button",className:"gg-btn gg-btn-primary",onClick:()=>{u({kind:"cherry-pick",commitHash:o.commit.hash,parentIndex:o.commit.parents.length>1?1:void 0,recordOrigin:f,noCommit:d}),a()},children:"Cherry-Pick"})]})]}),o.kind==="revert-commit"&&t(z,{children:[t("div",{className:"gg-modal-header",children:[t("span",{children:["Revert Commit ",o.commit.abbreviatedHash]}),e("button",{type:"button",className:"gg-btn gg-btn-icon",onClick:a,children:"\u2715"})]}),e("div",{className:"gg-modal-body",children:t("label",{className:"gg-checkbox-row",children:[e("input",{type:"checkbox",checked:d,onChange:c=>T(c.target.checked)}),e("span",{children:"Stage revert changes without committing (--no-commit)"})]})}),t("div",{className:"gg-modal-footer",children:[e("button",{type:"button",className:"gg-btn",onClick:a,children:"Cancel"}),e("button",{type:"button",className:"gg-btn gg-btn-primary",onClick:()=>{u({kind:"revert-commit",commitHash:o.commit.hash,parentIndex:o.commit.parents.length>1?1:void 0,noCommit:d}),a()},children:"Revert"})]})]}),o.kind==="reset-commit"&&t(z,{children:[t("div",{className:"gg-modal-header",children:[t("span",{children:["Reset Current Branch to ",o.commit.abbreviatedHash]}),e("button",{type:"button",className:"gg-btn gg-btn-icon",onClick:a,children:"\u2715"})]}),e("div",{className:"gg-modal-body",children:t("div",{className:"gg-field",children:[e("label",{className:"gg-field-label",children:"Reset Mode"}),t("select",{className:"gg-select",value:R,onChange:c=>O(c.target.value),children:[e("option",{value:"soft",children:"Soft \u2014 Keep all changes staged"}),e("option",{value:"mixed",children:"Mixed \u2014 Keep working tree, unstage index"}),e("option",{value:"hard",children:"Hard \u2014 Discard all uncommitted changes"})]})]})}),t("div",{className:"gg-modal-footer",children:[e("button",{type:"button",className:"gg-btn",onClick:a,children:"Cancel"}),t("button",{type:"button",className:"gg-btn gg-btn-primary",onClick:()=>{u({kind:"reset-to-commit",commitHash:o.commit.hash,mode:R}),a()},children:["Reset (",R,")"]})]})]}),o.kind==="drop-commit"&&t(z,{children:[t("div",{className:"gg-modal-header",children:[t("span",{children:["Drop Commit ",o.commit.abbreviatedHash,"?"]}),e("button",{type:"button",className:"gg-btn gg-btn-icon",onClick:a,children:"\u2715"})]}),e("div",{className:"gg-modal-body",children:t("p",{className:"gg-margin-0 gg-font-12",children:["This will rebase ",e("code",{children:"HEAD"})," onto the parent of"," ",e("code",{children:o.commit.abbreviatedHash}),", removing this commit from the current branch history."]})}),t("div",{className:"gg-modal-footer",children:[e("button",{type:"button",className:"gg-btn",onClick:a,children:"Cancel"}),e("button",{type:"button",className:"gg-btn gg-btn-primary",onClick:()=>{u({kind:"drop-commit",commitHash:o.commit.hash,branch:r??void 0}),a()},children:"Drop Commit"})]})]}),o.kind==="add-tag"&&t(z,{children:[t("div",{className:"gg-modal-header",children:[t("span",{children:["Add Tag at ",o.commit.abbreviatedHash]}),e("button",{type:"button",className:"gg-btn gg-btn-icon",onClick:a,children:"\u2715"})]}),t("div",{className:"gg-modal-body",children:[t("div",{className:"gg-field",children:[e("label",{className:"gg-field-label",children:"Tag Name"}),e("input",{type:"text",className:"gg-input",placeholder:"v1.0.0",value:g,onChange:c=>y(c.target.value),autoFocus:!0})]}),t("label",{className:"gg-checkbox-row",children:[e("input",{type:"checkbox",checked:f,onChange:c=>x(c.target.checked)}),e("span",{children:"Annotated Tag (-a)"})]}),f&&t("div",{className:"gg-field",children:[e("label",{className:"gg-field-label",children:"Tag Message"}),e("input",{type:"text",className:"gg-input",placeholder:"Release v1.0.0",value:l,onChange:c=>N(c.target.value)})]}),t("label",{className:"gg-checkbox-row",children:[e("input",{type:"checkbox",checked:d,onChange:c=>T(c.target.checked)}),t("span",{children:["Push tag to ",h," immediately"]})]})]}),t("div",{className:"gg-modal-footer",children:[e("button",{type:"button",className:"gg-btn",onClick:a,children:"Cancel"}),e("button",{type:"button",className:"gg-btn gg-btn-primary",disabled:!g.trim(),onClick:()=>{u({kind:"create-tag",tagName:g.trim(),commitHash:o.commit.hash,annotated:f,message:l.trim()||g.trim(),pushToRemote:d?h:null}),a()},children:"Create Tag"})]})]}),o.kind==="tag-details"&&t(z,{children:[t("div",{className:"gg-modal-header",children:[t("span",{children:["Tag Details: ",o.tagName]}),e("button",{type:"button",className:"gg-btn gg-btn-icon",onClick:a,children:"\u2715"})]}),e("div",{className:"gg-modal-body",children:o.details?t("div",{className:"gg-details-meta-grid",children:[e("span",{className:"gg-details-meta-label",children:"Name:"}),e("span",{children:o.details.name}),e("span",{className:"gg-details-meta-label",children:"Type:"}),e("span",{children:o.details.isAnnotated?"Annotated":"Lightweight"}),e("span",{className:"gg-details-meta-label",children:"Target:"}),e("code",{children:o.details.hash}),o.details.taggerName&&t(z,{children:[e("span",{className:"gg-details-meta-label",children:"Tagger:"}),t("span",{children:[o.details.taggerName," <",o.details.taggerEmail,">"]})]}),o.details.message&&t(z,{children:[e("span",{className:"gg-details-meta-label",children:"Message:"}),e("span",{children:o.details.message})]})]}):e("div",{children:"Loading tag details\u2026"})}),e("div",{className:"gg-modal-footer",children:e("button",{type:"button",className:"gg-btn",onClick:a,children:"Close"})})]}),o.kind==="commit-uncommitted"&&t(z,{children:[t("div",{className:"gg-modal-header",children:[e("span",{children:"Commit Uncommitted Changes"}),e("button",{type:"button",className:"gg-btn gg-btn-icon",onClick:a,children:"\u2715"})]}),e("div",{className:"gg-modal-body",children:t("div",{className:"gg-field",children:[e("label",{className:"gg-field-label",children:"Commit Message"}),e("input",{type:"text",className:"gg-input",placeholder:"Describe your changes",value:g,onChange:c=>y(c.target.value),autoFocus:!0})]})}),t("div",{className:"gg-modal-footer",children:[e("button",{type:"button",className:"gg-btn",onClick:a,children:"Cancel"}),e("button",{type:"button",className:"gg-btn gg-btn-primary",disabled:!g.trim(),onClick:()=>{u({kind:"commit-uncommitted",message:g.trim()}),a()},children:"Commit"})]})]}),o.kind==="stash-push"&&t(z,{children:[t("div",{className:"gg-modal-header",children:[e("span",{children:"Stash Uncommitted Changes"}),e("button",{type:"button",className:"gg-btn gg-btn-icon",onClick:a,children:"\u2715"})]}),t("div",{className:"gg-modal-body",children:[t("div",{className:"gg-field",children:[e("label",{className:"gg-field-label",children:"Stash Message (optional)"}),e("input",{type:"text",className:"gg-input",placeholder:"WIP: feature changes",value:g,onChange:c=>y(c.target.value),autoFocus:!0})]}),t("label",{className:"gg-checkbox-row",children:[e("input",{type:"checkbox",checked:f,onChange:c=>x(c.target.checked)}),e("span",{children:"Include untracked files (-u)"})]})]}),t("div",{className:"gg-modal-footer",children:[e("button",{type:"button",className:"gg-btn",onClick:a,children:"Cancel"}),e("button",{type:"button",className:"gg-btn gg-btn-primary",onClick:()=>{u({kind:"stash-push",message:g.trim()||void 0,includeUntracked:f}),a()},children:"Stash Changes"})]})]}),o.kind==="stash-branch"&&t(z,{children:[t("div",{className:"gg-modal-header",children:[t("span",{children:["Create Branch from ",o.selector]}),e("button",{type:"button",className:"gg-btn gg-btn-icon",onClick:a,children:"\u2715"})]}),e("div",{className:"gg-modal-body",children:t("div",{className:"gg-field",children:[e("label",{className:"gg-field-label",children:"Branch Name"}),e("input",{type:"text",className:"gg-input",placeholder:"stash-recovery",value:g,onChange:c=>y(c.target.value),autoFocus:!0})]})}),t("div",{className:"gg-modal-footer",children:[e("button",{type:"button",className:"gg-btn",onClick:a,children:"Cancel"}),e("button",{type:"button",className:"gg-btn gg-btn-primary",disabled:!g.trim(),onClick:()=>{u({kind:"stash-branch",selector:o.selector,branchName:g.trim()}),a()},children:"Create Branch"})]})]}),o.kind==="clean-untracked"&&t(z,{children:[t("div",{className:"gg-modal-header",children:[e("span",{children:"Clean Untracked Files"}),e("button",{type:"button",className:"gg-btn gg-btn-icon",onClick:a,children:"\u2715"})]}),e("div",{className:"gg-modal-body",children:t("label",{className:"gg-checkbox-row",children:[e("input",{type:"checkbox",checked:f,onChange:c=>x(c.target.checked)}),e("span",{children:"Include untracked directories (-d)"})]})}),t("div",{className:"gg-modal-footer",children:[e("button",{type:"button",className:"gg-btn",onClick:a,children:"Cancel"}),e("button",{type:"button",className:"gg-btn gg-btn-primary",onClick:()=>{u({kind:"clean-untracked",includeDirectories:f}),a()},children:"Clean Files"})]})]}),o.kind==="confirm-action"&&t(z,{children:[t("div",{className:"gg-modal-header",children:[e("span",{children:o.title}),e("button",{type:"button",className:"gg-btn gg-btn-icon",onClick:a,children:"\u2715"})]}),e("div",{className:"gg-modal-body",children:e("p",{children:o.message})}),t("div",{className:"gg-modal-footer",children:[e("button",{type:"button",className:"gg-btn",onClick:a,children:"Cancel"}),e("button",{type:"button",className:"gg-btn gg-btn-danger","data-testid":"gg-confirm-action",onClick:()=>{u(o.action),a()},children:o.confirmLabel})]})]}),o.kind==="discard-all"&&t(z,{children:[t("div",{className:"gg-modal-header",children:[e("span",{children:"Discard All Changes"}),e("button",{type:"button",className:"gg-btn gg-btn-icon",onClick:a,children:"\u2715"})]}),e("div",{className:"gg-modal-body",children:e("p",{children:"This resets all tracked files to HEAD and deletes all untracked files and directories. This cannot be undone."})}),t("div",{className:"gg-modal-footer",children:[e("button",{type:"button",className:"gg-btn",onClick:a,children:"Cancel"}),e("button",{type:"button",className:"gg-btn gg-btn-danger",onClick:()=>{u({kind:"discard-all"}),a()},children:"Discard All"})]})]})]})})}function ln({open:o,remotes:s,repoSettings:r,globalSettings:a,onClose:u,onRunGitAction:h,onOpenDialog:g,onUpdateRepoSettings:y,onUpdateGlobalSettings:l,onExportRepoConfig:N}){let[f,x]=w(""),[d,T]=w(""),[b,_]=w(""),[R,O]=w("");return o?e("div",{className:"gg-modal-backdrop",onClick:u,children:t("div",{className:"gg-modal gg-modal-width-settings",onClick:c=>c.stopPropagation(),"data-testid":"gg-repo-settings-modal",children:[t("div",{className:"gg-modal-header",children:[e("span",{children:"Repository & Graph Settings"}),e("button",{type:"button",className:"gg-btn gg-btn-icon",onClick:u,children:"\u2715"})]}),t("div",{className:"gg-modal-body gg-gap-16",children:[t("div",{className:"gg-field",children:[t("label",{className:"gg-field-label",children:["Git Remotes (",s.length,")"]}),t("div",{className:"gg-flex-col gg-gap-6",children:[s.map(c=>t("div",{className:"gg-remote-card",children:[t("div",{className:"gg-overflow-hidden",children:[e("strong",{children:c.name}),e("div",{className:"gg-font-11 gg-text-secondary gg-ellipsis",children:c.fetchUrl})]}),t("div",{className:"gg-flex-row gg-gap-4 gg-flex-shrink-0",children:[e("button",{type:"button",className:"gg-btn",onClick:()=>h({kind:"remote-prune",name:c.name}),title:"Prune stale remote-tracking branches",children:"Prune"}),e("button",{type:"button",className:"gg-btn",onClick:()=>g({kind:"confirm-action",title:`Remove Remote ${c.name}?`,message:`This removes ${c.name} and its remote-tracking branches from this repository. Nothing is deleted on the server.`,confirmLabel:"Remove Remote",action:{kind:"remote-delete",name:c.name}}),title:"Remove Remote",children:"Delete"})]})]},c.name)),t("div",{className:"gg-flex-row gg-gap-6",children:[e("input",{type:"text",className:"gg-input gg-remote-name-width",placeholder:"upstream",value:f,onChange:c=>x(c.target.value)}),e("input",{type:"text",className:"gg-input gg-flex-1",placeholder:"https://github.com/org/repo.git",value:d,onChange:c=>T(c.target.value)}),e("button",{type:"button",className:"gg-btn gg-btn-primary",disabled:!f.trim()||!d.trim(),onClick:()=>{h({kind:"remote-add",name:f.trim(),url:d.trim(),fetch:!0}),x(""),T("")},children:"Add Remote"})]})]})]}),t("div",{className:"gg-field",children:[e("label",{className:"gg-field-label",children:"Pull Request Creation"}),t("div",{style:{display:"flex",gap:"8px"},children:[t("select",{className:"gg-select",value:r.pullRequestConfig.provider,onChange:c=>y({pullRequestConfig:{...r.pullRequestConfig,provider:c.target.value}}),children:[e("option",{value:"github",children:"GitHub"}),e("option",{value:"gitlab",children:"GitLab"}),e("option",{value:"bitbucket",children:"Bitbucket"}),e("option",{value:"custom",children:"Custom URL Template"})]}),e("input",{type:"text",className:"gg-input",placeholder:"Remote (origin)",value:r.pullRequestConfig.remoteName,onChange:c=>y({pullRequestConfig:{...r.pullRequestConfig,remoteName:c.target.value}})}),e("input",{type:"text",className:"gg-input",placeholder:"Target branch (main)",value:r.pullRequestConfig.targetBranch,onChange:c=>y({pullRequestConfig:{...r.pullRequestConfig,targetBranch:c.target.value}})})]})]}),t("div",{className:"gg-field",children:[t("label",{className:"gg-field-label",children:["Issue Linking Rules (",r.issueLinkingRules.length,")"]}),t("div",{className:"gg-flex-col gg-gap-6",children:[r.issueLinkingRules.map(c=>t("div",{className:"gg-issue-rule-row",children:[t("code",{children:["/",c.pattern,"/ \u2192 ",c.urlTemplate]}),e("button",{type:"button",className:"gg-btn",onClick:()=>y({issueLinkingRules:r.issueLinkingRules.filter(q=>q.id!==c.id)}),children:"Remove"})]},c.id)),t("div",{className:"gg-flex-row gg-gap-6",children:[e("input",{type:"text",className:"gg-input gg-issue-prefix-width",placeholder:"#(\\d+)",value:b,onChange:c=>_(c.target.value)}),e("input",{type:"text",className:"gg-input gg-flex-1",placeholder:"https://github.com/org/repo/issues/$1",value:R,onChange:c=>O(c.target.value)}),e("button",{type:"button",className:"gg-btn",disabled:!b.trim()||!R.trim(),onClick:()=>{let c={id:`rule-${Date.now()}`,pattern:b.trim(),urlTemplate:R.trim()};y({issueLinkingRules:[...r.issueLinkingRules,c]}),_(""),O("")},children:"Add Rule"})]})]})]}),t("div",{className:"gg-field",children:[e("label",{className:"gg-field-label",children:"Graph Display & Muting"}),t("label",{className:"gg-checkbox-row",children:[e("input",{type:"checkbox",checked:a.muteNonAncestors,onChange:c=>l({muteNonAncestors:c.target.checked})}),e("span",{children:"Dim commits that are not ancestors of HEAD"})]}),t("label",{className:"gg-checkbox-row",children:[e("input",{type:"checkbox",checked:a.muteMergeCommits,onChange:c=>l({muteMergeCommits:c.target.checked})}),e("span",{children:"Dim merge commits (commits with >1 parent)"})]}),t("div",{className:"gg-flex-row gg-gap-8 gg-margin-top-6",children:[t("select",{className:"gg-select",value:a.dateFormat,onChange:c=>l({dateFormat:c.target.value}),children:[e("option",{value:"relative",children:"Date Format: Relative"}),e("option",{value:"iso",children:"Date Format: ISO"}),e("option",{value:"datetime",children:"Date Format: Local Date/Time"})]}),t("select",{className:"gg-select",value:a.dateType,onChange:c=>l({dateType:c.target.value}),children:[e("option",{value:"author",children:"Show Author Date"}),e("option",{value:"commit",children:"Show Commit Date"})]})]})]})]}),t("div",{className:"gg-modal-footer",children:[e("button",{type:"button",className:"gg-btn",onClick:N,title:"Write .git-tree.json into the repository root",children:"Export .git-tree.json"}),e("button",{type:"button",className:"gg-btn gg-btn-primary",onClick:u,children:"Done"})]})]})}):null}var Te={date:125,author:130,commit:74},Ie=28,Ct=14,Nt=14;function dn({focusWindow:o,bringBack:s}){return e("div",{className:"gg-root","data-testid":"gg-detached-placeholder",children:t("div",{className:"gg-empty",style:{gap:"12px"},children:[e("div",{style:{fontSize:"14px",fontWeight:600},children:"Git Tree is open in its own window"}),t("div",{style:{display:"flex",gap:"8px"},children:[e("button",{type:"button",className:"gg-btn gg-btn-primary",onClick:o,children:"Focus Window"}),e("button",{type:"button",className:"gg-btn",onClick:s,children:"Bring Back Here"})]})]})})}function gn({projectId:o,headerActions:s}){let r=It(),a={projectId:null};try{a=Bt()}catch{}let[u,h]=w([]),[g,y]=w(o||a.projectId||""),l=o||g||a.projectId||"",N=null;try{N=jt()}catch{N=null}le(()=>{!o&&!g&&r.call("listProjects").then(n=>{let i=Array.isArray(n)?n:[];h(i),i.length>0&&!g&&y(i[0].id)}).catch(()=>{})},[o,g,r]);let[f,x]=w([]),[d,T]=w(""),[b,_]=w(null),[R,O]=w(void 0),[c,q]=w(!0),[oe,he]=w(null),[ce,F]=w(null),[A,Z]=w(null),[$,K]=w(null),[be,Pe]=w(null),[ie,S]=w(null),[se,Ae]=w(!1),[we,fe]=w(null),[ee,ke]=w(null),[xe,Ee]=w(null),[Ce,He]=w(!1),[Ne,Be]=w(null),[Xe,De]=w(!1),[Re,$e]=w(!1),[Le,Ye]=w(""),[Me,je]=w(0),[We,ae]=w(null),[ze,re]=w(null),[Ke,ot]=w(!1),[Ue,it]=w(!1),at=Y(0),Ze=Y(0),Je=Y(0),Ge=Y(`tab-${Math.random().toString(36).slice(2)}`),Qe=Y(null),et=Y(null),J=X(async(n,i,p)=>{let C=p??l;if(!C){q(!1);return}let I=++at.current,U=()=>I!==at.current;q(!0),he(null);try{let B=await r.call("discoverRepos",{projectId:C}),D=Array.isArray(B)?B:B?.repos??[];if(U())return;if(x(D),D.length===0){_(null),q(!1);return}let ne=n!==void 0?n:D.some(ct=>ct.relPath===d)?d:D[0].relPath;ne!==d&&T(ne);let Fe=await r.call("loadGraph",{projectId:C,subRepoRelPath:ne,maxCommits:i??R});if(U())return;_(Fe)}catch(B){U()||he(B instanceof Error?B.message:String(B))}finally{U()||q(!1)}},[l,r,d,R]);le(()=>{J()},[l]),Ht("git-tree:changed",n=>{let i=n;i?.origin&&i.origin===Ge.current||(!i?.projectId||i.projectId===l)&&J(d,R)}),le(()=>{if(Ze.current+=1,Je.current+=1,He(!1),De(!1),!l||!A){Pe(null),S(null),fe(null),ke(null),Ee(null),Be(null);return}let n=!1;return Ae(!0),ke(null),Ee(null),Be(null),(async()=>{try{if($&&$!==A){let p=await r.call("compareCommits",{projectId:l,subRepoRelPath:d,fromHash:A,toHash:$});if(n)return;S(p.comparison),Pe(null),fe(p.codeReview),p.comparison.fileChanges.length>0&&Oe(p.comparison.fileChanges[0],$,A)}else{let p=await r.call("getCommitDetails",{projectId:l,subRepoRelPath:d,commitHash:A});if(n)return;Pe(p.details),S(null),fe(p.codeReview),p.details.fileChanges.length>0&&Oe(p.details.fileChanges[0],A,void 0)}}catch(p){n||F({kind:"error",text:p instanceof Error?p.message:String(p)})}finally{n||Ae(!1)}})(),()=>{n=!0}},[l,d,A,$]);let Se=X(async(n,i)=>{let p=i??$??A;if(!p)return;let C=++Je.current,I=()=>C!==Je.current;De(!0);try{let U=await r.call("getFileContent",{projectId:l,subRepoRelPath:d,commitHash:p,filePath:n});I()||Be(U)}catch(U){if(I())return;F({kind:"error",text:U instanceof Error?U.message:String(U)})}finally{I()||De(!1)}},[l,r,d,A,$]),Oe=X(async(n,i,p)=>{let C=i??$??A;if(!C)return;let I=p!==void 0?p:$?A??void 0:void 0;ke(n.newPath);let U=++Ze.current,B=()=>U!==Ze.current;He(!0),Be(null),Se(n.newPath,C);try{let D=await r.call("getFileDiff",{projectId:l,subRepoRelPath:d,commitHash:C,fromHash:I,filePath:n.newPath,oldPath:n.oldPath!==n.newPath?n.oldPath:void 0,staged:n.staged,untracked:n.untracked});B()||Ee(D)}catch(D){if(B())return;F({kind:"error",text:D instanceof Error?D.message:String(D)})}finally{B()||He(!1)}},[l,r,d,A,$,Se]),V=b?.commits??[],pe=b?.headHash??null,L=b?.globalSettings??{graphStyle:"rounded",initialLoadCommits:300,loadMoreCommits:100,muteNonAncestors:!1,muteMergeCommits:!1,commitDetailsLocation:"docked",fileViewType:"tree",compactFolders:!0,diffViewMode:"unified",maxDepthOfRepoSearch:2,dateType:"author",dateFormat:"relative",fetchAndPrune:!1,fetchAndPruneTags:!1,signCommits:!1,signTags:!1,useMailmap:!0,graphColors:[],columnWidths:Te},m=b?.repoSettings??{selectedBranches:[],showRemoteBranches:!0,showStashes:!0,showTags:!0,showUncommittedChanges:!0,showUntrackedFiles:!0,onlyFollowFirstParent:!1,commitOrdering:"date",issueLinkingRules:[],pullRequestConfig:{provider:"github",remoteName:"origin",targetBranch:"main"}},E=me(()=>qt(V,pe,L.graphColors),[V,pe,L.graphColors]),v=me(()=>Math.max(48,Nt*2+(E.maxLane+1)*Ct),[E.maxLane]),k=me(()=>{let n=Le.trim().toLowerCase();if(!n)return[];let i=[];return V.forEach((p,C)=>{[p.hash,p.abbreviatedHash,p.subject,p.authorName,p.authorEmail,...p.refs.map(U=>U.remote?`${U.remote}/${U.name}`:U.name)].join(" ").toLowerCase().includes(n)&&i.push(C)}),i},[V,Le]),M=X(n=>{let i=Qe.current;if(!i)return;let p=Math.max(0,n*Ie-i.clientHeight/3);i.scrollTo?.({top:p,behavior:"smooth"})},[]),W=X(()=>{if(!pe)return;let n=V.findIndex(i=>i.hash===pe);n>=0&&(Z(pe),K(null),M(n))},[V,pe,M]),j=X(async n=>{try{F(null);let i=await r.call("runGitAction",{projectId:l,subRepoRelPath:d,origin:Ge.current,action:n});await J(d,R),i?.notice&&F({kind:"info",text:i.notice})}catch(i){F({kind:"error",text:i instanceof Error?i.message:String(i)})}},[l,r,d,J,R]),te=X(async()=>{if(!(!l||Ue)){it(!0),F(null);try{await r.call("runGitAction",{projectId:l,subRepoRelPath:"",origin:Ge.current,action:"init"}),await J()}catch(n){F({kind:"error",text:n instanceof Error?n.message:String(n)})}finally{it(!1)}}},[l,Ue,r,J]),Q=X(async n=>{try{await r.call("updateRepoSettings",{projectId:l,subRepoRelPath:d,origin:Ge.current,patch:n}),await J(d,R)}catch(i){F({kind:"error",text:i instanceof Error?i.message:String(i)})}},[l,r,d,J,R]),G=X(async n=>{try{await r.call("updateGlobalSettings",{patch:n}),_(i=>i&&{...i,globalSettings:{...i.globalSettings,...n}})}catch(i){F({kind:"error",text:i instanceof Error?i.message:String(i)})}},[r]),[P,ue]=w(()=>({description:L.columnWidths?.description,date:L.columnWidths?.date??Te.date,author:L.columnWidths?.author??Te.author,commit:L.columnWidths?.commit??Te.commit})),[_e,St]=w(null),qe=Y(P);qe.current=P;let ut=Y(!1),Tt=Y(null);le(()=>{!ut.current&&L.columnWidths&&ue({description:L.columnWidths.description,date:L.columnWidths.date??Te.date,author:L.columnWidths.author??Te.author,commit:L.columnWidths.commit??Te.commit})},[L.columnWidths]);let rt=X((n,i)=>{n.preventDefault(),n.stopPropagation(),ut.current=!0,St(i);let p=n.clientX,C=i==="description"?qe.current.description??Tt.current?.getBoundingClientRect().width??260:qe.current[i],I=C,U=document.body.style.userSelect,B=document.body.style.cursor;document.body.style.userSelect="none",document.body.style.cursor="col-resize";let D=i==="commit"?50:i==="description"?150:60,ne=i==="description"?1200:500,Fe=xt=>{let Cn=xt.clientX-p,Gt=Math.max(D,Math.min(ne,Math.round(C+Cn)));I=Gt,ue(Nn=>({...Nn,[i]:Gt}))},ct=()=>{window.removeEventListener("mousemove",Fe),window.removeEventListener("mouseup",ct),document.body.style.userSelect=U,document.body.style.cursor=B,ut.current=!1,St(null);let xt={...qe.current,[i]:I};G({columnWidths:xt})};window.addEventListener("mousemove",Fe),window.addEventListener("mouseup",ct)},[G]),st=X(n=>{if(n==="description"){let C={...qe.current};delete C.description,ue(C),G({columnWidths:C});return}let i=Te[n],p={...qe.current,[n]:i};ue(p),G({columnWidths:p})},[G]),ht=X(async(n,i)=>{if(!n){F({kind:"info",text:`Nothing to copy: ${i} is empty.`});return}await an(n)?F({kind:"info",text:`${i} copied to clipboard.`}):F({kind:"error",text:`Could not copy ${i.toLowerCase()}.`})},[]),pn=X(async n=>{re({kind:"tag-details",tagName:n,details:null});try{let i=await r.call("getTagDetails",{projectId:l,subRepoRelPath:d,tagName:n});re(p=>p?.kind==="tag-details"&&p.tagName===n?{kind:"tag-details",tagName:n,details:i}:p)}catch(i){F({kind:"error",text:i instanceof Error?i.message:String(i)})}},[l,r,d]),un=X(async n=>{try{let i=await r.call("buildPullRequestUrl",{projectId:l,subRepoRelPath:d,sourceBranch:n});i.url?window.open(i.url,"_blank","noopener,noreferrer"):F({kind:"error",text:"Could not derive a Pull Request URL from the configured remote."})}catch(i){F({kind:"error",text:i instanceof Error?i.message:String(i)})}},[l,r,d]),bt=X(async n=>{let{commitHash:i,fromHash:p,filePath:C}=n;try{F({kind:"info",text:"Preparing agent draft\u2026"});let I=await r.call("draftAgentAboutCommit",{projectId:l,subRepoRelPath:d,commitHash:i,fromHash:p,filePath:C}),U=I.title,B=C?`${i}:${C}`:i;if(N?.openPanelAgent&&N.openPanelAgent({draft:{prompt:I.prompt,view:B,...l?{projectId:l}:{}},title:U})){F({kind:"info",text:`Draft opened in side panel: ${U}`});return}let D=await r.call("askAgentAboutCommit",{projectId:l,subRepoRelPath:d,commitHash:i,fromHash:p,filePath:C});F({kind:"info",text:`Spawned Agent thread: ${D.title}`}),N?.toThread?.(D.threadId)}catch(I){F({kind:"error",text:I instanceof Error?I.message:String(I)})}},[l,r,d,N]),Pt=X(async()=>{if(!A)return;let n=$?A:null,i=$??A;try{let p=await r.call("codeReviewStart",{projectId:l,subRepoRelPath:d,fromHash:n,toHash:i});fe(p)}catch(p){F({kind:"error",text:p instanceof Error?p.message:String(p)})}},[l,r,d,A,$]),At=X(async(n,i)=>{if(!A)return;let p=$?A:null,C=$??A;try{let I=await r.call("codeReviewToggleFile",{projectId:l,subRepoRelPath:d,fromHash:p,toHash:C,filePath:n,reviewed:i});fe(I)}catch(I){F({kind:"error",text:I instanceof Error?I.message:String(I)})}},[l,r,d,A,$]),Et=X(async()=>{if(!A)return;let n=$?A:null,i=$??A;try{await r.call("codeReviewEnd",{projectId:l,subRepoRelPath:d,fromHash:n,toHash:i}),fe(null)}catch(p){F({kind:"error",text:p instanceof Error?p.message:String(p)})}},[l,r,d,A,$]),hn=X(n=>{if((n.ctrlKey||n.metaKey)&&n.key.toLowerCase()==="f"){n.preventDefault(),$e(!0);return}if((n.ctrlKey||n.metaKey)&&n.key.toLowerCase()==="h"){n.preventDefault(),W();return}if((n.ctrlKey||n.metaKey)&&n.key.toLowerCase()==="r"){n.preventDefault(),J(d,R);return}if(n.key==="Escape"){We?ae(null):ze?re(null):Re?$e(!1):A&&(Z(null),K(null));return}if(n.key==="ArrowDown"||n.key==="ArrowUp"){if(V.length===0)return;let i=A?V.findIndex(I=>I.hash===A):-1,p=n.key==="ArrowDown"?Math.min(V.length-1,i+1):Math.max(0,i<=0?0:i-1),C=V[p];C&&(n.preventDefault(),Z(C.hash),K(null))}},[V,A,We,ze,Re,W,J,d,R]),bn=(n,i,p)=>{let C=i.type==="head"?`gg-ref-badge gg-ref-head ${i.isHead?"is-current":""}`:i.type==="remote"?"gg-ref-badge gg-ref-remote":i.type==="tag"?"gg-ref-badge gg-ref-tag":"gg-ref-badge gg-ref-stash",I=i.type==="remote"?"\u2601":i.type==="tag"?"\u{1F3F7}":i.type==="stash"?"\u{1F4E6}":i.isHead?"\u25CF":"\u2442",U=i.type==="remote"&&i.remote?`${i.remote}/${i.name}`:i.name;return t("span",{className:C,title:i.type==="head"?i.isHead?`Current branch: ${i.name}`:`Branch: ${i.name} (Double-click to checkout)`:i.type==="remote"?`Remote branch: ${U}`:i.type==="tag"?`Tag: ${i.name}`:`Stash: ${i.name}`,onContextMenu:B=>{B.preventDefault(),B.stopPropagation(),i.type==="head"?ae({kind:"branch",commit:n,ref:i,x:B.clientX,y:B.clientY}):i.type==="remote"?ae({kind:"remote-branch",commit:n,ref:i,x:B.clientX,y:B.clientY}):i.type==="tag"?ae({kind:"tag",commit:n,ref:i,x:B.clientX,y:B.clientY}):i.type==="stash"&&ae({kind:"stash",commit:n,selector:i.selector||i.name,x:B.clientX,y:B.clientY})},onDoubleClick:B=>{B.stopPropagation(),i.type==="head"&&!i.isHead&&j({kind:"checkout-branch",branchName:i.name})},children:[e("span",{className:"gg-ref-icon",children:I}),e("span",{className:"gg-ref-name",children:U})]},`${i.type}:${i.remote??""}:${i.name}:${p}`)},fn=n=>gt(n,m.issueLinkingRules).map((p,C)=>p.kind==="code"?e("code",{style:{background:"rgba(255,255,255,0.08)",padding:"0 4px",borderRadius:"3px",fontSize:"11px"},children:p.text},C):p.kind==="link"&&p.href?e("a",{href:p.href,target:"_blank",rel:"noreferrer",onClick:I=>I.stopPropagation(),style:{color:"var(--accent-color, #4da3ff)"},children:p.text},C):e(ve.Fragment,{children:p.text},C)),Dt=R??L.initialLoadCommits,xn=!!b?.hasMore&&Dt<2e3,de=!!A,ge=L.commitDetailsLocation==="inline",[tt,vn]=w(340),[$t,yn]=w(0),[ft,Lt]=w(0),Mt=Y(null);le(()=>{let n=Qe.current;if(!n)return;let i=()=>{n&&(yn(n.clientWidth),Lt(n.scrollLeft))};if(i(),typeof ResizeObserver<"u"){let p=new ResizeObserver(i);return p.observe(n),()=>p.disconnect()}},[b,c,V.length]);let zt=Math.max(v+8,ft+8),lt=$t>0?Math.max(280,ft+$t-zt-16):void 0,Ve=me(()=>{if(!de||!ge)return-1;let n=$??A;return n?V.findIndex(i=>i.hash===n):-1},[de,ge,$,A,V]);le(()=>{let n=Mt.current;if(!n)return;let i=()=>{if(n){let p=n.offsetHeight;p>0&&vn(p)}};if(i(),typeof ResizeObserver<"u"){let p=new ResizeObserver(i);return p.observe(n),()=>p.disconnect()}},[ge,de,A,$,be,ie,xe,se,Ce]);let wn=me(()=>{let n=V.length*Ie;return ge&&de&&Ve>=0?n+tt+12:n},[V.length,ge,de,Ve,tt]),kn=X(n=>ge&&de&&Ve>=0&&n>Ve?n*Ie+tt+12+Ie/2:n*Ie+Ie/2,[ge,de,Ve,tt]);return t("div",{className:"gg-root",tabIndex:0,onKeyDown:hn,"data-testid":"gg-project-tab",children:[e(Zt,{projects:u,selectedProjectId:l,onSelectProject:n=>{y(n),Z(null),K(null),J(void 0,void 0,n)},repos:f,selectedRepoRelPath:d,onSelectRepo:n=>{Z(null),K(null),T(n),J(n,R)},branches:b?.branches??[],remoteBranches:b?.remoteBranches??[],repoSettings:m,globalSettings:L,loading:c,findOpen:Re,headerActions:s,onUpdateRepoSettings:n=>{Q(n)},onUpdateGlobalSettings:n=>{G(n)},onFetch:()=>{j({kind:"fetch",all:!0,prune:L.fetchAndPrune,pruneTags:L.fetchAndPruneTags})},onPush:()=>{let n=b?.currentBranch;n&&re({kind:"push-branch",branchName:n})},canPush:!!b?.currentBranch,onScrollToHead:W,onToggleFind:()=>$e(n=>!n),onOpenRepoSettings:()=>ot(!0),onRefresh:()=>{J(d,R)}}),ce&&t("div",{className:`gg-banner ${ce.kind==="error"?"gg-banner-error":"gg-banner-info"}`,"data-testid":"gg-banner",children:[e("span",{children:ce.text}),e("button",{type:"button",className:"gg-btn gg-btn-icon",onClick:()=>F(null),children:"\u2715"})]}),t("div",{className:"gg-workspace",children:[Re&&e(Jt,{query:Le,matchCount:k.length,activeMatchIndex:Me,onChangeQuery:n=>{Ye(n),je(0)},onNext:()=>{if(k.length===0)return;let n=(Me+1)%k.length;je(n);let i=k[n];Z(V[i].hash),M(i)},onPrev:()=>{if(k.length===0)return;let n=(Me-1+k.length)%k.length;je(n);let i=k[n];Z(V[i].hash),M(i)},onClose:()=>$e(!1)}),t("div",{className:"gg-table-container",children:[e("div",{className:"gg-table-header-scroll",ref:et,children:t("div",{className:"gg-table-header",children:[e("div",{style:{width:`${v}px`,minWidth:`${v}px`,maxWidth:`${v}px`,flex:`0 0 ${v}px`,paddingLeft:"8px",boxSizing:"border-box"},children:"Graph"}),e("div",{ref:Tt,style:{...P.description!==void 0?{width:`${P.description}px`,minWidth:`${P.description}px`,maxWidth:`${P.description}px`,flex:`0 0 ${P.description}px`}:{flex:"1 1 0px",minWidth:"150px"},padding:"0 8px",boxSizing:"border-box"},children:"Description"}),e("div",{className:`gg-col-resizer ${_e==="description"?"active":""}`,title:"Resize Description \xB7 Double-click to auto-fit","data-testid":"gg-col-resizer-description",onMouseDown:n=>rt(n,"description"),onDoubleClick:()=>st("description")}),e("div",{style:{width:`${P.date}px`,minWidth:`${P.date}px`,maxWidth:`${P.date}px`,flex:`0 0 ${P.date}px`,padding:"0 6px",boxSizing:"border-box"},children:"Date"}),e("div",{className:`gg-col-resizer ${_e==="date"?"active":""}`,title:"Resize Date \xB7 Double-click to reset","data-testid":"gg-col-resizer-date",onMouseDown:n=>rt(n,"date"),onDoubleClick:()=>st("date")}),e("div",{style:{width:`${P.author}px`,minWidth:`${P.author}px`,maxWidth:`${P.author}px`,flex:`0 0 ${P.author}px`,padding:"0 6px",boxSizing:"border-box"},children:"Author"}),e("div",{className:`gg-col-resizer ${_e==="author"?"active":""}`,title:"Resize Author \xB7 Double-click to reset","data-testid":"gg-col-resizer-author",onMouseDown:n=>rt(n,"author"),onDoubleClick:()=>st("author")}),e("div",{style:{width:`${P.commit}px`,minWidth:`${P.commit}px`,maxWidth:`${P.commit}px`,flex:`0 0 ${P.commit}px`,textAlign:"right",padding:"0 6px",boxSizing:"border-box"},children:"Commit"}),e("div",{className:`gg-col-resizer ${_e==="commit"?"active":""}`,title:"Resize Commit \xB7 Double-click to reset","data-testid":"gg-col-resizer-commit",onMouseDown:n=>rt(n,"commit"),onDoubleClick:()=>st("commit")})]})}),c&&!b?e("div",{className:"gg-empty",children:"Loading Git Tree\u2026"}):oe?t("div",{className:"gg-empty",children:[t("div",{children:["Failed to load Git Tree: ",oe]}),e("button",{type:"button",className:"gg-btn",style:{marginTop:"8px"},onClick:()=>{J(d,R)},children:"Retry"})]}):f.length===0?t("div",{className:"gg-empty",style:{gap:"12px"},children:[e("div",{children:"No Git repositories found in this project."}),e("button",{type:"button",className:"gg-btn gg-btn-primary","data-testid":"gg-init-repo-btn",disabled:Ue,onClick:()=>{te()},children:Ue?"Initializing\u2026":"Initialize Git Repository"})]}):V.length===0?e("div",{className:"gg-empty",children:pe?"No commits match the current branch filters.":"Repository initialized with no commits or uncommitted changes yet."}):t("div",{className:"gg-table-scroll",ref:Qe,onScroll:n=>{let i=n.currentTarget.scrollLeft;i!==ft&&Lt(i),et.current&&(et.current.scrollLeft=i)},children:[t("div",{className:"gg-rows-wrapper",children:[t("svg",{className:"gg-svg-overlay",width:v,height:wn,"data-testid":"gg-svg-dag",children:[E.segments.map((n,i)=>e("path",{d:Vt({segment:n,rowHeight:Ie,laneWidth:Ct,padX:Nt,style:L.graphStyle,expandedRow:ge&&de?Ve:-1,detailsHeight:ge&&de?tt+12:0}),fill:"none",stroke:n.color,strokeWidth:2,strokeDasharray:n.isUncommitted?"3 3":void 0},i)),E.nodes.map(n=>{let i=Nt+n.lane*Ct,p=kn(n.row),C=A===n.commit.hash;return n.commit.isUncommitted?e("circle",{cx:i,cy:p,r:C?5.5:4.5,fill:"var(--bg-primary, #12151a)",stroke:n.color,strokeWidth:C?2.5:2,strokeDasharray:"2 2"},n.commit.hash):n.commit.isStash?e("rect",{x:i-(C?5:4),y:p-(C?5:4),width:C?10:8,height:C?10:8,rx:2,fill:"var(--bg-primary, #12151a)",stroke:n.color,strokeWidth:C?2.5:2},n.commit.hash):n.isMerge?t("g",{children:[e("circle",{cx:i,cy:p,r:C?5.5:4.5,fill:"var(--bg-primary, #12151a)",stroke:C?"#ffffff":n.color,strokeWidth:C?2.5:2}),e("circle",{cx:i,cy:p,r:2,fill:n.color})]},n.commit.hash):e("circle",{cx:i,cy:p,r:C?5.5:n.commit.isHead?5:4,fill:n.color,stroke:C||n.commit.isHead?"#ffffff":"var(--bg-primary, #12151a)",strokeWidth:C?2:n.commit.isHead?1.5:1},n.commit.hash)})]}),E.nodes.map(n=>{let{commit:i}=n,p=A===i.hash,C=$===i.hash,I=Le.trim().length>0&&k.includes(n.row),U=L.muteNonAncestors&&!n.isAncestorOfHead||L.muteMergeCommits&&n.isMerge,B=L.dateType==="commit"?i.commitDate:i.authorDate;return t(ve.Fragment,{children:[t("div",{className:["gg-commit-row",p?"selected":"",C?"compared":"",U?"muted":"",I?"search-match":"",i.isUncommitted?"uncommitted":""].filter(Boolean).join(" "),onClick:D=>{(D.ctrlKey||D.metaKey)&&A&&A!==i.hash?K(i.hash):(Z(ne=>ne===i.hash&&!$?null:i.hash),K(null))},onContextMenu:D=>{D.preventDefault(),i.isUncommitted?ae({kind:"uncommitted",commit:i,x:D.clientX,y:D.clientY}):i.isStash&&i.stashSelector?ae({kind:"stash",commit:i,selector:i.stashSelector,x:D.clientX,y:D.clientY}):ae({kind:"commit",commit:i,x:D.clientX,y:D.clientY})},"data-testid":`gg-commit-row-${i.abbreviatedHash}`,children:[e("div",{className:"gg-graph-spacer",style:{width:`${v}px`,minWidth:`${v}px`,maxWidth:`${v}px`,flex:`0 0 ${v}px`,boxSizing:"border-box"}}),t("div",{className:"gg-commit-desc",style:{...P.description!==void 0?{width:`${P.description}px`,minWidth:`${P.description}px`,maxWidth:`${P.description}px`,flex:`0 0 ${P.description}px`}:{flex:"1 1 0px",minWidth:"150px"},padding:"0 8px",boxSizing:"border-box"},children:[i.refs.map((D,ne)=>bn(i,D,ne)),e("span",{className:"gg-commit-subject",children:fn(i.subject)})]}),e("div",{className:"gg-commit-date",style:{width:`${P.date}px`,minWidth:`${P.date}px`,maxWidth:`${P.date}px`,flex:`0 0 ${P.date}px`,padding:"0 6px",boxSizing:"border-box"},children:i.isUncommitted?"Working Tree":nt(B,L.dateFormat)}),e("div",{className:"gg-commit-author",style:{width:`${P.author}px`,minWidth:`${P.author}px`,maxWidth:`${P.author}px`,flex:`0 0 ${P.author}px`,padding:"0 6px",boxSizing:"border-box"},title:i.authorEmail,children:i.authorName}),e("div",{className:"gg-commit-hash",style:{width:`${P.commit}px`,minWidth:`${P.commit}px`,maxWidth:`${P.commit}px`,flex:`0 0 ${P.commit}px`,textAlign:"right",padding:"0 6px",boxSizing:"border-box"},children:i.abbreviatedHash})]}),ge&&de&&(!$&&p||$&&C)&&e("div",{ref:Mt,className:"gg-inline-details-wrapper",style:{marginLeft:`${zt}px`,width:lt!==void 0?`${lt}px`:void 0,maxWidth:lt!==void 0?`${lt}px`:"100%",marginBottom:"8px",boxSizing:"border-box"},children:e(kt,{mode:$?"comparison":"single",details:be,comparison:ie,loading:se,inline:!0,fileViewType:L.fileViewType,compactFolders:L.compactFolders,diffViewMode:L.diffViewMode,dateFormat:L.dateFormat,issueRules:m.issueLinkingRules,codeReview:we,selectedFilePath:ee,fileDiff:xe,loadingDiff:Ce,fileContent:Ne,loadingContent:Xe,onSelectFile:D=>{Oe(D)},onLoadFileContent:D=>{Se(D)},onChangeFileViewType:D=>{G({fileViewType:D})},onToggleCompactFolders:()=>{G({compactFolders:!L.compactFolders})},onChangeDiffViewMode:D=>{G({diffViewMode:D})},onStartCodeReview:()=>{Pt()},onToggleReviewedFile:(D,ne)=>{At(D,ne)},onEndCodeReview:()=>{Et()},onSelectParentHash:D=>{Z(D),K(null);let ne=V.findIndex(Fe=>Fe.hash===D);ne>=0&&M(ne)},onAskAgent:D=>{bt({commitHash:$??A??"*",fromHash:($?A:null)??void 0,filePath:D})},onCopyText:ht,onClose:()=>{Z(null),K(null)}})})]},i.hash)})]}),xn&&e("div",{className:"gg-load-more-row",children:t("button",{type:"button",className:"gg-btn",onClick:()=>{let n=Math.min(2e3,Dt+(L.loadMoreCommits||100));O(n),J(d,n)},"data-testid":"gg-load-more-btn",children:["Load ",L.loadMoreCommits||100," More Commits"]})})]})]}),!ge&&de&&e(kt,{mode:$?"comparison":"single",details:be,comparison:ie,loading:se,inline:!1,fileViewType:L.fileViewType,compactFolders:L.compactFolders,diffViewMode:L.diffViewMode,dateFormat:L.dateFormat,issueRules:m.issueLinkingRules,codeReview:we,selectedFilePath:ee,fileDiff:xe,loadingDiff:Ce,fileContent:Ne,loadingContent:Xe,onSelectFile:n=>{Oe(n)},onLoadFileContent:n=>{Se(n)},onChangeFileViewType:n=>{G({fileViewType:n})},onToggleCompactFolders:()=>{G({compactFolders:!L.compactFolders})},onChangeDiffViewMode:n=>{G({diffViewMode:n})},onStartCodeReview:()=>{Pt()},onToggleReviewedFile:(n,i)=>{At(n,i)},onEndCodeReview:()=>{Et()},onSelectParentHash:n=>{Z(n),K(null);let i=V.findIndex(p=>p.hash===n);i>=0&&M(i)},onAskAgent:n=>{bt({commitHash:$??A??"*",fromHash:($?A:null)??void 0,filePath:n})},onCopyText:ht,onClose:()=>{Z(null),K(null)}})]}),e(rn,{target:We,currentBranch:b?.currentBranch??null,hasCommits:V.some(n=>!n.isUncommitted),onClose:()=>ae(null),onRunAction:n=>{j(n)},onOpenDialog:n=>re(n),onOpenPullRequest:n=>{un(n)},onViewTagDetails:n=>{pn(n)},onCopyText:ht,onAskAgent:(n,i)=>{bt({commitHash:n,filePath:i})}}),e(ln,{open:Ke,remotes:b?.remotes??[],repoSettings:m,globalSettings:L,onClose:()=>ot(!1),onRunGitAction:n=>{j(n)},onOpenDialog:n=>re(n),onUpdateRepoSettings:n=>{Q(n)},onUpdateGlobalSettings:n=>{G(n)},onExportRepoConfig:async()=>{try{let n=await r.call("exportRepoConfig",{projectId:l,subRepoRelPath:d});F({kind:"info",text:`Exported repository config to ${n.filePath}`})}catch(n){F({kind:"error",text:n instanceof Error?n.message:String(n)})}}}),e(sn,{dialog:ze,remotes:b?.remotes??[],currentBranch:b?.currentBranch??null,onClose:()=>re(null),onRunAction:n=>{j(n)}})]})}var mn="zcc-ext-git-tree-styles";function Ln(){if(typeof document>"u"||document.getElementById(mn))return;let o=document.createElement("style");o.id=mn,o.textContent=Wt,document.head.appendChild(o)}var Oo=Ft(o=>{Ln(),o.slots.projectTab({id:"git-tree",label:"Git Tree",icon:"GitBranch",order:40,global:!1,header:"custom",detachable:!0,component:gn,detachedPlaceholder:dn}),o.slots.commandPaletteAction({id:"open-git-tree",title:"Git Tree: View Git Tree",isAvailable:s=>!!s.projectId,run:s=>{s.projectId&&s.toProject(s.projectId,{tabId:"git-tree"})}})});export{Oo as default};
