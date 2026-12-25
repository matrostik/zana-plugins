function Ae(){return globalThis.__ZCC_PLUGIN_RUNTIME__??{}}function st(e){throw new Error(`${e} is not available until the host plugin runtime is installed`)}function lt(e){return{__zccPluginApp:!0,setup:e}}function ke(){return Ae().useRpc?.()??st("useRpc")}function ct(e,t){Ae().useRealtime?.(e,t)}function dt(){return Ae().useZccContext?.()??{projectId:null,threadId:null}}function gt(){return Ae().useZccNavigate?.()??st("useZccNavigate")}var mt=`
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

.gg-ref-badge .gg-ref-upstream {
  display: inline-flex;
  gap: 4px;
  font-size: 10.5px;
  opacity: 0.9;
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

.gg-commit-list {
  flex: 0 0 280px;
  max-width: 40%;
  min-height: 0;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  border-right: 1px solid var(--gg-border-subtle);
  font-size: 12px;
}

.gg-commit-list-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 6px 10px;
}

.gg-commit-list-search {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 0 10px 8px;
}

.gg-commit-list-items {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
}

.gg-commit-list-items > .gg-btn {
  align-self: center;
  margin: 8px;
}

.gg-commit-list-row {
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
  width: 100%;
  padding: 6px 10px;
  border: 0;
  border-bottom: 1px solid var(--gg-border-subtle);
  background: none;
  color: var(--gg-text-normal);
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.gg-commit-list-row > span {
  max-width: 100%;
}

.gg-commit-list-row:hover,
.gg-commit-list-row:focus-visible {
  background: var(--gg-bg-hover);
}

.gg-commit-list-row.selected {
  background: rgba(0, 122, 204, 0.25);
}

.gg-commit-list-meta,
.gg-commit-list-note {
  font-size: 11px;
  color: var(--gg-text-muted);
}

.gg-commit-list-note {
  flex-shrink: 0;
  padding: 6px 10px;
}

.gg-commit-list-error {
  color: #fca5a5;
}

.gg-blame-commit {
  width: 220px;
  max-width: 220px;
  padding: 1px 8px;
  vertical-align: top;
  font-size: 11px;
  color: var(--gg-text-muted);
  border-right: 1px solid rgba(255, 255, 255, 0.06);
}

.gg-blame-start > td {
  border-top: 1px solid rgba(255, 255, 255, 0.08);
}

.gg-blame-link {
  display: block;
  max-width: 100%;
  padding: 0;
  border: 0;
  background: none;
  color: var(--gg-accent);
  font: inherit;
  cursor: pointer;
}

.gg-blame-link:hover {
  text-decoration: underline;
}

.gg-file-section-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-height: 24px;
  padding: 3px 6px;
  font-size: 11.5px;
  font-weight: 600;
  color: var(--gg-text-muted);
}

.gg-commit-box {
  flex: 0 0 auto;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.gg-commit-message {
  width: 100%;
  min-height: 48px;
  max-height: 200px;
  resize: vertical;
  box-sizing: border-box;
  padding: 5px 8px;
  border-radius: 4px;
  border: 1px solid var(--gg-border-subtle);
  background: var(--gg-bg-base);
  color: var(--gg-text-normal);
  font-family: var(--gg-font-sans);
  font-size: 12px;
}

.gg-commit-message:focus {
  outline: none;
  border-color: var(--gg-accent);
}

.gg-commit-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  font-size: 12px;
}

.gg-commit-hint {
  font-size: 11px;
  color: var(--gg-text-muted);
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
`;var F=globalThis.__ZCC_HOST_REACT__,ie=F,Zn=F.Children,Jn=F.Component,Qn=F.Fragment,ei=F.StrictMode,ti=F.Suspense,oi=F.cloneElement,ni=F.createContext,ii=F.createElement,ai=F.createRef,ri=F.forwardRef,si=F.isValidElement,li=F.lazy,ci=F.memo,di=F.startTransition,K=F.useCallback,gi=F.useContext,mi=F.useDebugValue,pi=F.useDeferredValue,L=F.useEffect,ui=F.useId,fi=F.useImperativeHandle,hi=F.useInsertionEffect,pt=F.useLayoutEffect,te=F.useMemo,bi=F.useReducer,G=F.useRef,p=F.useState,xi=F.useSyncExternalStore,vi=F.useTransition,yi=F.version;var ut=["#0085d9","#d9008f","#00d90a","#d98500","#a300d9","#ff0000","#00d9cc","#e138e8","#85d900","#dc5b23","#6f24d6","#ffcc00"];function ft(e,t,n=ut){let i=n.length>0?n:ut,a=new Map;e.forEach((h,x)=>a.set(h.hash,x));let l=new Set;if(t&&a.has(t)){let h=[t],x=0;for(l.add(t);x<h.length;){let v=h[x++],w=a.get(v);if(w!==void 0)for(let k of e[w].parents)l.has(k)||(l.add(k),a.has(k)&&h.push(k))}}let r=[],c=[],d=[],g=0,m=0,f=()=>{let h=i[g%i.length];return g+=1,h},b=h=>{let x=r.findIndex(w=>w===null);if(x>=0)return r[x]=h,x>m&&(m=x),x;let v=r.length;return r.push(h),v>m&&(m=v),v};for(let h=0;h<e.length;h++){let x=e[h],v=[];for(let P=0;P<r.length;P++)r[P]?.targetHash===x.hash&&v.push(P);let w,k;if(v.length>0){w=v[0],k=x.isUncommitted?"#8a94a6":r[w].color;for(let P of v){let B=r[P];d.push({fromRow:B.fromRow,fromLane:B.fromLane,toRow:h,toLane:w,color:B.color,isUncommitted:B.isUncommitted}),r[P]=null}}else k=x.isUncommitted?"#8a94a6":f(),w=b({targetHash:x.hash,color:k,fromRow:h,fromLane:0,isUncommitted:x.isUncommitted}),r[w]=null;c.push({commit:x,row:h,lane:w,color:k,isAncestorOfHead:x.isUncommitted||(t?l.has(x.hash):!0),isMerge:x.parents.length>1}),x.parents.filter(P=>a.has(P)).forEach((P,B)=>{if(B===0)r[w]={targetHash:P,color:x.isUncommitted?f():k,fromRow:h,fromLane:w,isUncommitted:x.isUncommitted};else{let Z=r.findIndex(S=>S?.targetHash===P),J=Z>=0?r[Z].color:f();b({targetHash:P,color:J,fromRow:h,fromLane:w})}})}return{nodes:c,segments:d,maxLane:m}}function ht(e){let{segment:t,rowHeight:n,laneWidth:i,padX:a,style:l,expandedRow:r=-1,detailsHeight:c=0}=e,d=x=>r>=0&&c>0&&x>r?x*n+c+n/2:x*n+n/2,g=a+t.fromLane*i,m=d(t.fromRow),f=a+t.toLane*i,b=d(t.toRow);if(g===f)return`M ${g} ${m} L ${f} ${b}`;if(l==="angular"){let x=m+n*.5;return x>=b?`M ${g} ${m} L ${f} ${b}`:`M ${g} ${m} L ${g} ${x} L ${f} ${b}`}if(t.toRow-t.fromRow<=1){if(r>=0&&c>0&&t.fromRow<=r&&t.toRow>r){let w=m+n,k=m+n*.45,y=w-n*.45;return`M ${g} ${m} C ${g} ${k}, ${f} ${y}, ${f} ${w} L ${f} ${b}`}let x=m+n*.5,v=b-n*.5;return`M ${g} ${m} C ${g} ${x}, ${f} ${v}, ${f} ${b}`}if(t.toLane>t.fromLane){let x=m+n,v=m+n*.45,w=x-n*.45;return`M ${g} ${m} C ${g} ${v}, ${f} ${w}, ${f} ${x} L ${f} ${b}`}else{let x=b-n,v=x+n*.45,w=b-n*.45;return`M ${g} ${m} L ${g} ${x} C ${g} ${v}, ${f} ${w}, ${f} ${b}`}}var Uo={":art:":"\u{1F3A8}",":zap:":"\u26A1",":fire:":"\u{1F525}",":bug:":"\u{1F41B}",":ambulance:":"\u{1F691}\uFE0F",":sparkles:":"\u2728",":memo:":"\u{1F4DD}",":rocket:":"\u{1F680}",":lipstick:":"\u{1F484}",":tada:":"\u{1F389}",":white_check_mark:":"\u2705",":lock:":"\u{1F512}\uFE0F",":bookmark:":"\u{1F516}",":rotating_light:":"\u{1F6A8}",":construction:":"\u{1F6A7}",":green_heart:":"\u{1F49A}",":arrow_down:":"\u2B07\uFE0F",":arrow_up:":"\u2B06\uFE0F",":pushpin:":"\u{1F4CC}",":construction_worker:":"\u{1F477}",":chart_with_upwards_trend:":"\u{1F4C8}",":recycle:":"\u267B\uFE0F",":heavy_plus_sign:":"\u2795",":heavy_minus_sign:":"\u2796",":wrench:":"\u{1F527}",":hammer:":"\u{1F528}",":globe_with_meridians:":"\u{1F310}",":pencil2:":"\u270F\uFE0F",":rewind:":"\u23EA\uFE0F",":twisted_rightwards_arrows:":"\u{1F500}",":package:":"\u{1F4E6}\uFE0F",":alien:":"\u{1F47D}\uFE0F",":truck:":"\u{1F69A}",":page_facing_up:":"\u{1F4C4}",":boom:":"\u{1F4A5}",":bento:":"\u{1F371}",":wheelchair:":"\u267F\uFE0F",":bulb:":"\u{1F4A1}",":speech_balloon:":"\u{1F4AC}",":card_file_box:":"\u{1F5C3}\uFE0F",":loud_sound:":"\u{1F50A}",":mute:":"\u{1F507}",":Coffin:":"\u26B0\uFE0F",":test_tube:":"\u{1F9EA}",":necktie:":"\u{1F454}",":stethoscope:":"\u{1FA7A}",":bricks:":"\u{1F9F1}"};function Wo(e){return e.replace(/:[a-z0-9_+-]+:/gi,t=>{let n=t.toLowerCase();return Uo[n]??t})}function qo(e){return/^https?:\/\//i.test(e.trim())}var Vo=4096,Ue=new Map;function Ko(e){if(Ue.has(e))return Ue.get(e)??null;let t;try{t=new RegExp(e,"g")}catch{t=null}return Ue.set(e,t),t}function Fe(e,t=[]){let n=Wo(e),i=[],a=/(`[^`]+`|https?:\/\/[^\s)]+)/g,l=0,r,c=d=>{if(d){if(t.length===0){i.push({kind:"text",text:d});return}if(d.length>Vo){i.push({kind:"text",text:d});return}for(let g of t){let m=Ko(g.pattern);if(!m)continue;m.lastIndex=0;let f=0,b,h=[];for(;(b=m.exec(d))!==null;){b.index>f&&h.push({kind:"text",text:d.slice(f,b.index)});let x=g.urlTemplate;if(b.forEach((v,w)=>{v!==void 0&&(x=x.replace(new RegExp(`\\$${w}`,"g"),v))}),qo(x)?h.push({kind:"link",text:b[0],href:x}):h.push({kind:"text",text:b[0]}),f=b.index+b[0].length,b[0].length===0)break}if(h.length>0){f<d.length&&h.push({kind:"text",text:d.slice(f)}),i.push(...h);return}}i.push({kind:"text",text:d})}};for(;(r=a.exec(n))!==null;){r.index>l&&c(n.slice(l,r.index));let d=r[0];d.startsWith("`")&&d.endsWith("`")?i.push({kind:"code",text:d.slice(1,-1)}):i.push({kind:"link",text:d,href:d}),l=r.index+d.length}return l<n.length&&c(n.slice(l)),i.length>0?i:[{kind:"text",text:n}]}function bt(e,t){if(!e||e.gone||!t)return null;let n=`/${t}`,i=e.name.slice(0,-n.length);return i&&e.name.endsWith(n)?i:null}function xt(e,t){let n={name:"",path:"",kind:"folder",children:[]};for(let a of e){let l=a.newPath.split("/").filter(Boolean),r=n,c="";for(let d=0;d<l.length;d++){let g=l[d];if(c=c?`${c}/${g}`:g,d===l.length-1)r.children.push({name:g,path:a.newPath,kind:"file",children:[],fileChange:a});else{let f=r.children.find(b=>b.kind==="folder"&&b.name===g);f||(f={name:g,path:c,kind:"folder",children:[]},r.children.push(f)),r=f}}}function i(a){return a.map(r=>{if(r.kind==="file")return r;let c={...r,children:i(r.children)};for(;t&&c.children.length===1&&c.children[0].kind==="folder";){let d=c.children[0];c={name:`${c.name}/${d.name}`,path:d.path,kind:"folder",children:d.children}}return c}).sort((r,c)=>r.kind!==c.kind?r.kind==="folder"?-1:1:r.name.localeCompare(c.name))}return i(n.children)}function vt(e){let t=[],n=0,i=e.lines;for(;n<i.length;){let a=i[n];if(a.type==="context"){t.push({leftLineNumber:a.oldLineNumber,leftContent:a.content,leftType:"context",rightLineNumber:a.newLineNumber,rightContent:a.content,rightType:"context"}),n+=1;continue}if(a.type==="meta"){t.push({leftLineNumber:null,leftContent:a.content,leftType:"meta",rightLineNumber:null,rightContent:a.content,rightType:"meta"}),n+=1;continue}let l=[],r=[];for(;n<i.length&&i[n].type==="del";)l.push(i[n]),n+=1;for(;n<i.length&&i[n].type==="add";)r.push(i[n]),n+=1;let c=Math.max(l.length,r.length);for(let d=0;d<c;d++){let g=l[d],m=r[d];t.push({leftLineNumber:g?g.oldLineNumber:null,leftContent:g?g.content:"",leftType:g?"del":"empty",rightLineNumber:m?m.newLineNumber:null,rightContent:m?m.content:"",rightType:m?"add":"empty"})}}return t}function de(e,t,n=Date.now()){if(!e)return"";let i=new Date(e*1e3);if(t==="iso")return i.toISOString().slice(0,16).replace("T"," ");if(t==="datetime")return i.toLocaleString();let a=Math.max(0,Math.floor((n-e*1e3)/1e3));if(a<60)return"just now";let l=Math.floor(a/60);if(l<60)return`${l}m ago`;let r=Math.floor(l/60);if(r<24)return`${r}h ago`;let c=Math.floor(r/24);if(c<30)return`${c}d ago`;let d=Math.floor(c/30);return d<12?`${d}mo ago`:`${Math.floor(c/365)}y ago`}function Xo(e){if(typeof document>"u")return!1;let t=document.createElement("textarea");t.value=e,t.style.position="fixed",t.style.top="-9999px",t.setAttribute("readonly",""),document.body.appendChild(t);try{return t.select(),document.execCommand("copy")}catch{return!1}finally{document.body.removeChild(t)}}async function yt(e){try{if(navigator.clipboard?.writeText)return await navigator.clipboard.writeText(e),!0}catch{}return Xo(e)}var wt=globalThis.__ZCC_HOST_REACT__,W=wt.Fragment;function o(e,t,n){return wt.createElement(e,n===void 0?t:{...t,key:n})}var s=o;function Yo(e){return!e||e.gone?"Replaces the last commit. Avoid this if you have already pushed it.":e.ahead>0?`Replaces the last commit, which is not in ${e.name} yet.`:`The last commit is already in ${e.name}. After amending it you will have to force-push.`}function Ct({files:e,operation:t,canAmend:n,upstream:i,draft:a}){if(t)return o("div",{className:"gg-commit-box","data-testid":"gg-commit-box",children:o("span",{className:"gg-commit-hint",children:t.kind?`A ${t.kind} is in progress. Use Continue above to finish it.`:"Resolve the conflicted files before committing."})});let l=e.filter(b=>b.staged).length,r=l===0&&!a.amend,c=!!a.message.trim()&&!a.committing,d=()=>{c&&a.submit(r)},g=b=>{b.stopPropagation(),b.key==="Enter"&&(b.ctrlKey||b.metaKey)&&(b.preventDefault(),d())},m=new Set(e.map(b=>b.newPath)).size,f=a.amend?"Amend commit":r?`Commit all (${m})`:`Commit ${l} staged`;return s("div",{className:"gg-commit-box","data-testid":"gg-commit-box",children:[o("textarea",{className:"gg-commit-message","aria-label":"Commit message",placeholder:"Commit message (Ctrl+Enter to commit)",rows:3,value:a.message,disabled:a.committing,onChange:b=>a.setMessage(b.target.value),onKeyDown:g}),s("div",{className:"gg-commit-actions",children:[n&&s("label",{children:[o("input",{type:"checkbox",checked:a.amend,disabled:a.committing,onChange:b=>{a.changeAmend(b.target.checked)}})," ","Amend last commit"]}),o("span",{className:"gg-banner-spacer"}),o("button",{type:"button",className:"gg-btn gg-btn-primary",disabled:!c,title:r?"Stages every change, including untracked files, and commits it":void 0,onClick:d,"data-testid":"gg-commit-btn",children:a.committing?"Committing\u2026":f})]}),a.amend&&o("span",{className:"gg-commit-hint",children:Yo(i)})]})}var Ne={date:125,author:130,commit:74},kt={description:{min:150,max:1200},date:{min:60,max:500},author:{min:60,max:500},commit:{min:50,max:500}},We={initialLoadCommits:{min:25,max:2e3},loadMoreCommits:{min:25,max:1e3},listedCommits:{min:1,max:1e3},maxDepthOfRepoSearch:{min:0,max:5}},Zo=["#0085d9","#d9008f","#00d90a","#d98500","#a300d9","#ff0000","#00d9cc","#e138e8","#85d900","#dc5b23","#6f24d6","#ffcc00"],qe={graphStyle:"rounded",initialLoadCommits:300,loadMoreCommits:100,muteNonAncestors:!1,muteMergeCommits:!0,commitDetailsLocation:"docked",fileViewType:"tree",compactFolders:!0,diffViewMode:"unified",maxDepthOfRepoSearch:2,dateType:"author",dateFormat:"relative",fetchAndPrune:!1,fetchAndPruneTags:!1,signCommits:!1,signTags:!1,useMailmap:!0,autoRefresh:!0,graphColors:Zo,columnWidths:Ne},Rt={selectedBranches:[],showRemoteBranches:!0,showStashes:!0,showTags:!0,showUncommittedChanges:!0,showUntrackedFiles:!0,onlyFollowFirstParent:!1,commitOrdering:"date",issueLinkingRules:[],pullRequestConfig:{provider:"github",remoteName:"origin",targetBranch:"main"}};function St(e,t){return Math.max(t.min,Math.min(t.max,e))}function Le(){let e=G(null);return L(()=>()=>e.current?.(),[]),K((t,n)=>{let{axis:i,startSize:a,edge:l,limits:r,onResize:c,onEnd:d}=n;t.preventDefault(),e.current?.();let g=y=>i==="x"?y.clientX:y.clientY,m=g(t),f=l==="end"?1:-1,b=a,{cursor:h,userSelect:x}=document.body.style;document.body.style.cursor=i==="x"?"col-resize":"row-resize",document.body.style.userSelect="none";let v=y=>{b=St(Math.round(a+f*(g(y)-m)),r()),c(b)},w=()=>{window.removeEventListener("mousemove",v),window.removeEventListener("mouseup",k),document.body.style.cursor=h,document.body.style.userSelect=x,e.current=null},k=()=>{w(),d(b)};e.current=w,window.addEventListener("mousemove",v),window.addEventListener("mouseup",k)},[])}var Jo=12,Qo=14,Nt=e=>({paddingLeft:`${Jo+e*Qo}px`});function Dt(e){let{files:t,staging:n}=e;return o("div",{ref:e.listRef,className:"gg-file-list","data-testid":"gg-file-list",children:t.length===0?o("div",{className:"gg-empty gg-pad-12",children:"No file changes in this commit."}):n?o(en,{...e,staging:n}):o(Tt,{...e})})}function en({staging:e,...t}){let{conflicted:n,staged:i,unstaged:a}=te(()=>({conflicted:t.files.filter(c=>c.conflicted),staged:t.files.filter(c=>c.staged),unstaged:t.files.filter(c=>!c.staged&&!c.conflicted)}),[t.files]),l=c=>c.map(d=>d.newPath),r={...t,staging:e};return s(W,{children:[n.length>0&&o(Ve,{...r,id:"conflicts",title:"Conflicts",files:n}),o(Ve,{...r,id:"staged",title:"Staged",files:i,bulkAction:{label:"Unstage all",run:()=>e.onUnstage(l(i))}}),o(Ve,{...r,id:"unstaged",title:"Changes",files:a,bulkAction:{label:"Stage all",run:()=>e.onStage(l(a))}})]})}function Ve({id:e,title:t,bulkAction:n,...i}){let{files:a}=i;return s("section",{"data-testid":`gg-files-${e}`,children:[s("div",{className:"gg-file-section-header",children:[s("span",{children:[t," (",a.length,")"]}),n&&a.length>0&&o("button",{type:"button",className:"gg-btn gg-btn-compact-10",onClick:n.run,children:n.label})]}),o(Tt,{...i})]})}function Tt(e){return e.fileViewType==="tree"?o(tn,{...e}):o(W,{children:e.files.map(t=>o(At,{...e,change:t,label:Gt(t),depth:0},Pt(t)))})}var Pt=e=>`${e.newPath}:${e.staged?"staged":"work"}`,Gt=({oldPath:e,newPath:t})=>e!==t?`${e} \u2192 ${t}`:t;function tn(e){let{files:t,compactFolders:n}=e,[i,a]=p({}),l=te(()=>xt(t,n),[t,n]),r=(c,d)=>c.map(g=>{if(g.kind==="file"&&g.fileChange){let f=g.fileChange;return o(At,{...e,change:f,label:g.name,depth:d},Pt(f))}let m=!!i[g.path];return s(ie.Fragment,{children:[s("div",{className:"gg-folder-row",style:Nt(d),onClick:()=>a(f=>({...f,[g.path]:!f[g.path]})),children:[o("span",{children:m?"\u25B8":"\u25BE"}),s("span",{children:["\u{1F4C1} ",g.name]})]}),!m&&r(g.children,d+1)]},`folder:${g.path}`)});return o(W,{children:r(l,0)})}function At({change:e,label:t,depth:n,...i}){let{reviewedFiles:a,onMarkResolved:l,staging:r}=i,c=i.selectedFilePath===e.newPath&&i.selectedFileStaged===e.staged,d=!!a?.has(e.newPath);return s("div",{className:`gg-file-row ${c?"selected":""}`,style:Nt(n),onClick:()=>i.onSelectFile(e),"data-testid":`gg-file-row-${e.newPath}`,children:[a&&o("input",{type:"checkbox",checked:d,onClick:g=>g.stopPropagation(),onChange:g=>i.onToggleReviewedFile(e.newPath,g.target.checked),title:"Mark file as reviewed"}),o("span",{className:`gg-file-status gg-file-status-${e.status}`,children:e.conflicted?"!":e.status}),s("span",{className:"gg-file-path",style:{textDecoration:d?"line-through":void 0,opacity:d?.65:1},title:Gt(e),children:[t,e.conflicted&&o("span",{className:"gg-file-conflict",children:"(conflict)"}),!r&&e.staged!==void 0&&s("span",{className:"gg-file-badge",children:["(",e.staged?"staged":"unstaged",")"]})]}),o(nn,{change:e}),e.conflicted&&l&&o(De,{title:"Stage this file as resolved",onClick:()=>l(e.newPath),children:"Mark resolved"}),r&&!e.conflicted&&o(on,{change:e,staging:r}),o(De,{className:"gg-btn-icon",title:"Copy File Path",onClick:()=>i.onCopyText(e.newPath,"File path"),children:"\u{1F4CB}"})]})}function on({change:e,staging:t}){return e.staged?o(De,{title:"Leave out of the next commit",onClick:()=>t.onUnstage([e.newPath]),children:"Unstage"}):s(W,{children:[o(De,{className:"gg-btn-danger",title:e.untracked?"Delete this file":"Undo the unstaged changes",onClick:()=>t.onDiscard(e),children:"Discard\u2026"}),o(De,{title:"Include in the next commit",onClick:()=>t.onStage([e.newPath]),children:"Stage"})]})}function nn({change:{additions:e,deletions:t}}){return s("span",{className:"gg-file-stat",children:[e!==null&&e>0&&s("span",{className:"gg-stat-add",children:["+",e]}),t!==null&&t>0&&s("span",{className:"gg-stat-del",children:["-",t]})]})}function De({className:e="",title:t,onClick:n,children:i}){return o("button",{type:"button",className:`gg-btn ${e} gg-btn-compact-10`,title:t,onClick:a=>{a.stopPropagation(),n()},children:i})}function ue(e){return e instanceof Error?e.message:String(e)}function Ft(){let[e,t]=p(null),n=te(()=>({info:i=>t({kind:"info",text:i}),error:i=>t({kind:"error",text:i}),clear:()=>t(null),async attempt(i,a){try{await i()}catch(l){a?.()||t({kind:"error",text:ue(l)})}}}),[]);return{banner:e,notifier:n}}function Mt({filePath:e,loadBlame:t,version:n,dateFormat:i,onOpenCommit:a}){let[l,r]=p(null),[c,d]=p(null),g=G(null);L(()=>{let f=!1,b=g.current?.filePath===e&&g.current.loadBlame===t;return g.current={filePath:e,loadBlame:t},b||r(null),d(null),t(e).then(h=>{f||r(h)},h=>{f||d(ue(h))}),()=>{f=!0}},[e,t,n]);let m=c?`Blame is not available: ${c}`:l?l.isBinary?"Binary file \u2014 blame is not available.":l.ranges.length===0?"This file is empty.":null:"Loading blame\u2026";return m||!l?o("div",{className:"gg-empty gg-pad-16",children:m}):o("table",{className:"gg-source-table","data-testid":"gg-blame-table",children:o("tbody",{children:l.ranges.map(f=>o(an,{range:f,dateFormat:i,onOpenCommit:a},f.startLine))})})}function an({range:e,dateFormat:t,onOpenCommit:n}){let{commit:i,filePath:a,startLine:l,lines:r}=e;return r.map((c,d)=>s("tr",{className:`gg-source-line ${d===0?"gg-blame-start":""}`,children:[d===0&&o("td",{className:"gg-blame-commit",rowSpan:r.length,children:i?s("button",{type:"button",className:"gg-blame-link gg-ellipsis",title:`${i.subject}
${i.authorName}, ${de(i.authorDate,"datetime")}`,onClick:()=>n(i.hash,a),children:[i.abbreviatedHash," ",i.authorName,","," ",de(i.authorDate,t)]}):"Not committed yet"}),o("td",{className:"gg-diff-gutter",children:l+d}),o("td",{className:"gg-diff-code",children:c||" "})]},l+d))}function Lt(e){let{selectedFilePath:t,viewMode:n,history:i,fileContent:a,fileDiff:l}=e,r=G(null);return L(()=>{t&&r.current?.scrollIntoView?.({behavior:"smooth",block:"nearest"})},[t]),t?s("div",{className:"gg-diff-viewer","data-testid":"gg-diff-viewer",ref:r,children:[o(rn,{...e,selectedFilePath:t}),o("div",{className:"gg-diff-content-scroll",children:n==="blame"&&i?o(Mt,{filePath:t,loadBlame:i.loadBlame,version:e.version,dateFormat:e.dateFormat,onOpenCommit:(c,d)=>{e.onChangeViewMode("diff"),i.onOpenCommit(c,d)}}):n==="source"?o(sn,{content:a,loading:e.loadingContent}):o(ln,{diff:l,loading:e.loadingDiff,mode:e.diffViewMode})})]}):o("div",{className:"gg-empty",style:{height:"100%",display:"flex",alignItems:"center",justifyContent:"center",padding:"24px"},children:"Select a file from the list to inspect changes."})}function rn({selectedFilePath:e,selectedFileStaged:t,fileDiff:n,fileContent:i,viewMode:a,history:l,diffViewMode:r,onChangeViewMode:c,onLoadFileContent:d,onChangeDiffViewMode:g,onCopyText:m}){return s("div",{className:"gg-diff-toolbar",children:[o("span",{style:{fontFamily:"var(--font-mono, monospace)",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",fontWeight:600},title:e,children:e}),t!==void 0&&o("span",{className:"gg-file-badge","data-testid":"gg-diff-side",children:t?"staged":"unstaged"}),s("div",{className:"gg-flex-row gg-gap-4",children:[o("button",{type:"button",className:`gg-btn gg-btn-pad-8 ${a==="diff"?"gg-btn-active":""}`,onClick:()=>c("diff"),"data-testid":"gg-view-diff-btn",title:"View diff changes",children:"Diff"}),o("button",{type:"button",className:`gg-btn gg-btn-pad-8 ${a==="source"?"gg-btn-active":""}`,onClick:()=>{c("source"),e&&!i&&d?.(e)},"data-testid":"gg-view-source-btn",title:"View full source code",children:"Source Code"}),l&&s(W,{children:[o("button",{type:"button",className:`gg-btn gg-btn-pad-8 ${a==="blame"?"gg-btn-active":""}`,onClick:()=>c("blame"),"data-testid":"gg-view-blame-btn",title:"Show which commit last changed each line",children:"Blame"}),o("button",{type:"button",className:"gg-btn gg-btn-pad-8",onClick:()=>l.onShowHistory(e),"data-testid":"gg-file-history-btn",title:"List the commits that changed this file",children:"History"})]}),a==="diff"&&s(W,{children:[o("button",{type:"button",className:`gg-btn gg-btn-compact-11 ${r==="unified"?"gg-btn-active":""}`,onClick:()=>g("unified"),"data-testid":"gg-diff-unified-btn",children:"Unified"}),o("button",{type:"button",className:`gg-btn gg-btn-compact-11 ${r==="split"?"gg-btn-active":""}`,onClick:()=>g("split"),"data-testid":"gg-diff-split-btn",children:"Split"})]}),a!=="blame"&&o("button",{type:"button",className:"gg-btn gg-btn-icon gg-btn-compact-11",title:a==="source"?"Copy file content":"Copy diff",onClick:()=>m(a==="source"?i?.content??"":n?.rawDiff??"",a==="source"?"Source code":"Diff"),children:"\u{1F4CB}"})]})]})}function Ce({children:e}){return o("div",{className:"gg-empty gg-pad-16",children:e})}function sn({content:e,loading:t}){return t?o(Ce,{children:"Loading source code\u2026"}):e?e.isBinary?o(Ce,{children:"Binary file \u2014 cannot display text content."}):o("table",{className:"gg-source-table","data-testid":"gg-source-code-table",children:o("tbody",{children:e.content.split(/\r?\n/).map((n,i)=>s("tr",{className:"gg-source-line",children:[o("td",{className:"gg-diff-gutter",children:i+1}),o("td",{className:"gg-diff-code",children:n||" "})]},i))})}):o(Ce,{children:"No source code available for this file."})}function ln({diff:e,loading:t,mode:n}){return t?o(Ce,{children:"Loading diff\u2026"}):e?e.isBinary?o(Ce,{children:"Binary file changed \u2014 inline text diff not available."}):e.hunks.length===0?o(Ce,{children:"No textual diff hunks (empty file or mode-only change)."}):n==="unified"?o(cn,{diff:e}):o(dn,{diff:e}):o(Ce,{children:"Select a file to inspect its diff."})}function cn({diff:e}){return o("table",{className:"gg-diff-table","data-testid":"gg-diff-unified-table",children:o("tbody",{children:e.hunks.map((t,n)=>s(ie.Fragment,{children:[o("tr",{className:"gg-diff-hunk-header",children:o("td",{colSpan:3,className:"gg-diff-code",children:t.header})}),t.lines.map((i,a)=>s("tr",{className:i.type==="add"?"gg-diff-line-add":i.type==="del"?"gg-diff-line-del":"",children:[o("td",{className:"gg-diff-gutter",children:i.oldLineNumber??""}),o("td",{className:"gg-diff-gutter",children:i.newLineNumber??""}),o("td",{className:"gg-diff-code",children:i.type==="add"?`+${i.content}`:i.type==="del"?`-${i.content}`:` ${i.content}`})]},`${n}-${a}`))]},n))})})}function dn({diff:e}){return o("table",{className:"gg-diff-table","data-testid":"gg-diff-split-table",children:o("tbody",{children:e.hunks.map((t,n)=>{let i=vt(t);return s(ie.Fragment,{children:[o("tr",{className:"gg-diff-hunk-header",children:o("td",{colSpan:4,className:"gg-diff-code",children:t.header})}),i.map((a,l)=>s("tr",{children:[o("td",{className:`gg-diff-gutter ${a.leftType==="del"?"gg-diff-line-del":""}`,children:a.leftLineNumber??""}),o("td",{className:`gg-diff-code gg-diff-half-width ${a.leftType==="del"?"gg-diff-line-del":""}`,children:a.leftContent}),o("td",{className:`gg-diff-gutter ${a.rightType==="add"?"gg-diff-line-add":""}`,children:a.rightLineNumber??""}),o("td",{className:`gg-diff-code gg-diff-half-width ${a.rightType==="add"?"gg-diff-line-add":""}`,children:a.rightContent})]},`${n}-${l}`))]},n)})})})}var Et="zcc.gitTree.commitDetailsFilesWidth",$t="zcc.gitTree.commitDetailsFilesHeight",Ke="zcc.gitTree.commitDetailsHeight",Xe="zcc.gitTree.commitDetailsWidth",Ye=200,Ee=100,gn=260,mn=320;function Ht(e){try{if(typeof localStorage>"u")return null;let t=Number(localStorage.getItem(e));return Number.isFinite(t)&&t>0?t:null}catch{return null}}function xe(e,t){try{if(typeof localStorage>"u")return;t===null?localStorage.removeItem(e):localStorage.setItem(e,String(t))}catch{}}function It(e,t){if(!e.length)return 290;let n=0;for(let i of e){let a=t==="list"?i.oldPath!==i.newPath?`${i.oldPath} \u2192 ${i.newPath}`:i.newPath:i.newPath.split("/").pop()||i.newPath;a.length>n&&(n=a.length)}return Math.max(260,Math.min(650,Math.round(n*7.8+120)))}function _t({mode:e,details:t,comparison:n,loading:i,inline:a,fileViewType:l,compactFolders:r,diffViewMode:c,dateFormat:d,issueRules:g,codeReview:m,selectedFilePath:f,selectedFileStaged:b,fileDiff:h,loadingDiff:x,fileContent:v,loadingContent:w,onSelectFile:k,onLoadFileContent:y,history:P,onMarkResolved:B,staging:Z,commitBox:J,onChangeFileViewType:S,onToggleCompactFolders:I,onChangeDiffViewMode:ae,onStartCodeReview:Q,onToggleReviewedFile:U,onEndCodeReview:A,onSelectParentHash:ee,onAskAgent:_,onCopyText:E,onClose:Y}){let[se,C]=p("diff"),oe=G(null),fe=G(null),ge=G(null),q=te(()=>e==="comparison"?n?.fileChanges??[]:t?.fileChanges??[],[e,t,n]),he=e==="single"&&t?.hash==="*",ye=te(()=>new Set(q.map(T=>T.newPath)).size,[q]),R=e==="comparison"?`${n?.fromHash??""}..${n?.toHash??""}`:t?.hash??"",[M,z]=p(()=>Ht(Ke)),[j,u]=p(()=>Ht(Xe)),[N,O]=p(!1),[re,le]=p(!1),[me,tt]=p(()=>It(q,l)),[ot,Ie]=p(!1),[_e,nt]=p(()=>{let T=q.length*28+48;return Math.min(260,Math.max(Ee,T))}),it=G(R);L(()=>{it.current!==R&&(it.current=R,le(!1),Ie(!1))},[R]);let Te=Le();L(()=>{let T=fe.current;if(!T)return;let H=()=>{T&&T.clientWidth>0&&O(T.clientWidth<=640)};if(H(),window.addEventListener("resize",H),typeof ResizeObserver<"u"){let V=new ResizeObserver(H);return V.observe(T),()=>{window.removeEventListener("resize",H),V.disconnect()}}return()=>window.removeEventListener("resize",H)},[]),pt(()=>{if(q.length===0)return;let T=()=>{let V=ge.current,ce=fe.current;if(!(!V||!ce))if(N){if(ot)return;let pe=ce.clientHeight>0?ce.clientHeight:500,ze=Math.floor(pe*.5),be=0,Pe=V.querySelectorAll(".gg-file-row, .gg-folder-row");Pe.length>0?(Pe.forEach(Ge=>{be+=(Ge.offsetHeight||26)+2}),be+=8):be=q.length*26+8;let Oe=ce.querySelector(".gg-commit-box")?.offsetHeight??0,we=Math.max(V.scrollHeight,be)+48+Oe,Se=we>ze?ze:Math.max(Ee,we),je=Math.max(Ee,Math.min(Math.floor(pe*.8),Se));nt(je)}else{if(re)return;let pe=0;V.querySelectorAll(".gg-file-row, .gg-folder-row").forEach(we=>{let Se=we.querySelector(".gg-file-path");if(Se){let je=Math.max(0,Se.scrollWidth-Se.clientWidth),Ge=we.offsetWidth+je;Ge>pe&&(pe=Ge)}else we.scrollWidth>pe&&(pe=we.scrollWidth)});let be=pe>0?pe+24:0;be<=0&&(be=It(q,l));let Pe=ce.clientWidth>0?Math.floor(ce.clientWidth*.6):650,Oe=Math.max(Ye,Math.min(Math.max(Ye,Pe),be));tt(Oe)}};T();let H=requestAnimationFrame(T);return()=>cancelAnimationFrame(H)},[q,l,r,re,ot,N]);let $o=T=>Te(T,{axis:"y",edge:"end",startSize:_e,limits:()=>({min:Ee,max:Math.floor((fe.current?.clientHeight||600)*.8)}),onResize:H=>{nt(H),Ie(!0)},onEnd:H=>xe($t,H)}),Ho=()=>{Ie(!1),xe($t,null)},Io=T=>Te(T,{axis:"x",edge:"end",startSize:me,limits:()=>{let H=fe.current?.clientWidth;return{min:Ye,max:H?Math.floor(H*.75):800}},onResize:H=>{tt(H),le(!0)},onEnd:H=>xe(Et,H)}),_o=()=>{le(!1),xe(Et,null)},at=(T,H)=>Te(T,{axis:"y",edge:H,startSize:oe.current?.offsetHeight??(M||480),limits:()=>({min:gn,max:Math.round(window.innerHeight*.88)}),onResize:z,onEnd:V=>xe(Ke,V)}),rt=()=>{z(null),xe(Ke,null)},Bo=T=>Te(T,{axis:"x",edge:"start",startSize:oe.current?.offsetWidth??(j||500),limits:()=>({min:mn,max:Math.round(window.innerWidth*.8)}),onResize:u,onEnd:H=>xe(Xe,H)}),zo=()=>{u(null),xe(Xe,null)},Oo=te(()=>{let T={};return M&&(T.height=`${M}px`,T.maxHeight="88vh"),!a&&j&&(T.width=`${j}px`,T.maxWidth="80%"),Object.keys(T).length>0?T:void 0},[a,M,j]),Be=te(()=>new Set(m?.reviewedFiles??[]),[m]),jo=T=>Fe(T,g).map((V,ce)=>V.kind==="code"?o("code",{children:V.text},ce):V.kind==="link"&&V.href?o("a",{href:V.href,target:"_blank",rel:"noreferrer",children:V.text},ce):o(ie.Fragment,{children:V.text},ce));return s("div",{ref:oe,className:`gg-details-pane ${a?"gg-details-inline inline":""}`,style:Oo,"data-testid":"gg-details-pane",children:[o("div",{className:"gg-details-top-resizer",onMouseDown:T=>at(T,"start"),onDoubleClick:rt,title:"Drag to resize height \xB7 Double-click to reset","data-testid":"gg-details-top-resizer"}),a&&o("div",{className:"gg-details-bottom-resizer",onMouseDown:T=>at(T,"end"),onDoubleClick:rt,title:"Drag to resize height \xB7 Double-click to reset","data-testid":"gg-details-bottom-resizer"}),!a&&o("div",{className:"gg-details-left-resizer",onMouseDown:Bo,onDoubleClick:zo,title:"Drag to resize pane width \xB7 Double-click to reset","data-testid":"gg-details-left-resizer"}),s("div",{className:"gg-details-header",children:[o("div",{className:"gg-details-header-title",children:e==="comparison"&&n?s(W,{children:[o("span",{children:"Comparing"}),o("span",{className:"gg-commit-hash gg-commit-hash-auto",children:n.fromHash.slice(0,7)}),o("span",{children:"\u2194"}),o("span",{className:"gg-commit-hash gg-commit-hash-auto",children:n.toHash.slice(0,7)})]}):t?s(W,{children:[o("span",{children:he?"Uncommitted Changes":`Commit ${t.abbreviatedHash}`}),t.signature&&s("span",{className:"gg-ref-badge gg-ref-tag",title:t.signature.signer||t.signature.label,children:["\u{1F512} ",t.signature.label]})]}):o("span",{children:"Commit Details"})}),s("div",{className:"gg-flex-row gg-gap-4 gg-flex-shrink-0",children:[o("button",{type:"button",className:"gg-btn gg-btn-primary",onClick:()=>_(f??void 0),title:"Spawn a Zana Agent thread with this commit and diff context","data-testid":"gg-ask-agent-btn",children:"\u2728 Ask Agent"}),m?s("button",{type:"button",className:"gg-btn",onClick:A,title:"End Code Review","data-testid":"gg-end-review-btn",children:["\u2713 End Review (",Be.size,"/",ye,")"]}):o("button",{type:"button",className:"gg-btn",onClick:Q,title:"Start Persistent Code Review","data-testid":"gg-start-review-btn",children:"\u{1F441} Code Review"}),o("button",{type:"button",className:"gg-btn gg-btn-icon",onClick:Y,title:"Close Details (Esc)","data-testid":"gg-close-details-btn",children:"\u2715"})]})]}),i?o("div",{className:"gg-empty",children:"Loading commit details\u2026"}):s("div",{className:"gg-details-body",children:[e==="single"&&t&&!he&&s("div",{className:"gg-details-meta",children:[s("div",{className:"gg-details-meta-grid",children:[o("span",{className:"gg-details-meta-label",children:"Commit:"}),s("span",{children:[o("code",{children:t.hash})," ",o("button",{type:"button",className:"gg-btn gg-btn-icon gg-btn-compact-10",onClick:()=>E(t.hash,"Commit hash"),children:"Copy"})]}),o("span",{className:"gg-details-meta-label",children:"Parents:"}),o("span",{children:t.parents.length===0?"None (root commit)":t.parents.map((T,H)=>s(ie.Fragment,{children:[H>0&&", ",o("span",{className:"gg-parent-link",onClick:()=>ee(T),children:T.slice(0,8)})]},T))}),o("span",{className:"gg-details-meta-label",children:"Author:"}),s("span",{children:[t.authorName," <",t.authorEmail,"> (",de(t.authorDate,d),")"]}),o("span",{className:"gg-details-meta-label",children:"Committer:"}),s("span",{children:[t.committerName," <",t.committerEmail,"> (",de(t.commitDate,d),")"]})]}),s("div",{className:"gg-details-message",children:[o("strong",{children:jo(t.subject)}),t.body?`

${t.body}`:""]})]}),s("div",{ref:fe,className:`gg-details-columns ${N?"stacked":"side-by-side"}`,"data-testid":"gg-details-columns",children:[s("div",{className:"gg-details-col-files",style:N?{height:`${_e}px`,flexBasis:`${_e}px`,width:"100%"}:{width:`${me}px`,flexBasis:`${me}px`},children:[s("div",{className:"gg-files-toolbar",children:[s("span",{children:["Changed Files (",ye,")",m?` \u2022 Reviewed ${Be.size}/${ye}`:""]}),s("div",{className:"gg-flex-row gg-gap-4",children:[o("button",{type:"button",className:`gg-btn gg-btn-compact-11 ${l==="tree"?"gg-btn-active":""}`,onClick:()=>S("tree"),"data-testid":"gg-view-tree-btn",children:"Tree"}),o("button",{type:"button",className:`gg-btn gg-btn-compact-11 ${l==="list"?"gg-btn-active":""}`,onClick:()=>S("list"),"data-testid":"gg-view-list-btn",children:"List"}),l==="tree"&&o("button",{type:"button",className:`gg-btn gg-btn-compact-11 ${r?"gg-btn-active":""}`,onClick:I,title:"Compact single-child folders",children:"Compact"})]})]}),o(Dt,{files:q,fileViewType:l,compactFolders:r,selectedFilePath:f,selectedFileStaged:b,reviewedFiles:m?Be:null,listRef:ge,onSelectFile:k,onToggleReviewedFile:U,onMarkResolved:B,staging:he?Z:void 0,onCopyText:E}),he&&J]}),N?o("div",{className:"gg-details-row-resizer",onMouseDown:$o,onDoubleClick:Ho,title:"Drag to resize \xB7 Double-click to auto-split","data-testid":"gg-details-row-resizer"}):o("div",{className:"gg-details-col-resizer",onMouseDown:Io,onDoubleClick:_o,title:"Drag to resize column \xB7 Double-click to auto-fit","data-testid":"gg-details-col-resizer"}),o("div",{className:"gg-details-col-diff",children:o(Lt,{viewMode:se,onChangeViewMode:C,history:P,version:q,dateFormat:d,selectedFilePath:f,selectedFileStaged:b,fileDiff:h,loadingDiff:x,fileContent:v,loadingContent:w,diffViewMode:c,onLoadFileContent:y,onChangeDiffViewMode:ae,onCopyText:E})})]})]})]})}function Bt({list:e,selectedHash:t,dateFormat:n,onOpen:i}){let{request:a,items:l,loading:r,error:c}=e;if(!a)return null;let d=a.kind==="search"?"Search All Commits":"File History";return s("aside",{className:"gg-commit-list","aria-label":d,"data-testid":"gg-commit-list",children:[s("div",{className:"gg-commit-list-header",children:[o("strong",{children:d}),o("button",{type:"button",className:"gg-btn gg-btn-icon","aria-label":`Close ${d}`,onClick:e.close,children:"\u2715"})]}),a.kind==="search"?o(fn,{request:a,onSearch:e.open,onClose:e.close}):o(un,{filePath:a.filePath,commitHash:a.commitHash}),s("div",{className:"gg-commit-list-items",children:[l.map(g=>o(hn,{item:g,isSelected:g.commit.hash===t,dateFormat:n,onOpen:i},g.commit.hash)),c&&o("div",{className:"gg-commit-list-note gg-commit-list-error",role:"alert",children:c}),!c&&(r||l.length===0)&&o("div",{className:"gg-commit-list-note",children:pn(a,r)}),e.hasMore&&!r&&o("button",{type:"button",className:"gg-btn",onClick:e.loadMore,children:"Show more"})]})]})}function pn(e,t){return t?"Loading\u2026":e.kind==="history"?"No commits have changed this file yet.":e.query.trim()?"No commits found.":"Searches every branch and tag, including commits the graph has not loaded."}function un({filePath:e,commitHash:t}){return s("div",{className:"gg-commit-list-note gg-ellipsis",title:e,children:[e,t!=="*"&&` up to ${t.slice(0,7)}`]})}function fn({request:e,onSearch:t,onClose:n}){let[i,a]=p(e.query);L(()=>a(e.query),[e]);let l=r=>t({kind:"search",query:i,field:r});return s("form",{className:"gg-commit-list-search",onSubmit:r=>{r.preventDefault(),l(e.field)},onKeyDown:r=>{r.stopPropagation(),r.key==="Escape"&&n()},children:[o("input",{type:"search",className:"gg-input","aria-label":"Search all commits",placeholder:"Type and press Enter",value:i,autoFocus:!0,onChange:r=>a(r.target.value)}),s("select",{className:"gg-select","aria-label":"Search in",value:e.field,onChange:r=>l(r.target.value),children:[o("option",{value:"message",children:"Message, author, hash"}),o("option",{value:"code",children:"Code added or removed (exact)"})]})]})}function hn({item:e,isSelected:t,dateFormat:n,onOpen:i}){let{commit:a,filePath:l,renamedFrom:r}=e;return s("button",{type:"button",className:`gg-commit-list-row ${t?"selected":""}`,"aria-current":t,title:a.subject,onClick:()=>i(e),children:[o("span",{className:"gg-ellipsis",children:a.subject}),s("span",{className:"gg-commit-list-meta gg-ellipsis",children:[a.abbreviatedHash," \xB7 ",a.authorName," \xB7"," ",de(a.authorDate,n)]}),r&&s("span",{className:"gg-commit-list-meta gg-ellipsis",children:[r," \u2192 ",l]})]})}var zt=e=>`${e} ${e===1?"commit":"commits"}`;function $e({name:e,ahead:t,behind:n,gone:i}){return i?`Its upstream ${e} no longer exists`:!t&&!n?`Up to date with ${e}`:`${[t&&`${zt(t)} ahead of`,n&&`${zt(n)} behind`].filter(Boolean).join(" and ")} ${e}`}function bn({upstream:e}){let{ahead:t,behind:n,gone:i}=e;return!i&&!t&&!n?null:s("span",{className:"gg-ref-upstream","data-testid":"gg-ref-upstream",children:[i&&"upstream gone",!i&&t>0&&s("span",{children:["\u2191",t]}),!i&&n>0&&s("span",{children:["\u2193",n]})]})}function xn(e){switch(e.type){case"head":return{className:`gg-ref-head ${e.isHead?"is-current":""}`,icon:e.isHead?"\u25CF":"\u2442",name:e.name,title:e.isHead?`Current branch: ${e.name}`:`Branch: ${e.name} (Double-click to checkout)`};case"remote":{let t=e.remote?`${e.remote}/${e.name}`:e.name;return{className:"gg-ref-remote",icon:"\u2601",name:t,title:`Remote branch: ${t}`}}case"tag":return{className:"gg-ref-tag",icon:"\u{1F3F7}",name:e.name,title:`Tag: ${e.name}`};case"stash":return{className:"gg-ref-stash",icon:"\u{1F4E6}",name:e.name,title:`Stash: ${e.name}`}}}function vn(e,t,n){switch(t.type){case"head":return{kind:"branch",commit:e,ref:t,...n};case"remote":return{kind:"remote-branch",commit:e,ref:t,...n};case"tag":return{kind:"tag",commit:e,ref:t,...n};case"stash":return{kind:"stash",commit:e,selector:t.selector||t.name,...n}}}function Ot({commit:e,gitRef:t,onOpenMenu:n,onCheckoutBranch:i}){let{className:a,icon:l,name:r,title:c}=xn(t),{upstream:d}=t;return s("span",{className:`gg-ref-badge ${a}`,title:d?`${c}
${$e(d)}`:c,onContextMenu:g=>{g.preventDefault(),g.stopPropagation(),n(vn(e,t,{x:g.clientX,y:g.clientY}))},onDoubleClick:g=>{g.stopPropagation(),t.type==="head"&&!t.isHead&&i(t.name)},children:[o("span",{className:"gg-ref-icon",children:l}),o("span",{className:"gg-ref-name",children:r}),d&&o(bn,{upstream:d})]})}function ve(e,t){return{...e===void 0?{flex:"1 1 0px",minWidth:"150px"}:{width:`${e}px`,minWidth:`${e}px`,maxWidth:`${e}px`,flex:`0 0 ${e}px`},padding:t,boxSizing:"border-box"}}function yn({text:e,rules:t}){return Fe(e,t).map((n,i)=>n.kind==="code"?o("code",{style:{background:"rgba(255,255,255,0.08)",padding:"0 4px",borderRadius:"3px",fontSize:"11px"},children:n.text},i):n.kind==="link"&&n.href?o("a",{href:n.href,target:"_blank",rel:"noreferrer",onClick:a=>a.stopPropagation(),style:{color:"var(--accent-color, #4da3ff)"},children:n.text},i):o(ie.Fragment,{children:n.text},i))}function wn(e,t,n){let{commit:i}=e;return i.isUncommitted?{kind:"uncommitted",commit:i,x:t,y:n}:i.isStash&&i.stashSelector?{kind:"stash",commit:i,selector:i.stashSelector,x:t,y:n}:{kind:"commit",commit:i,x:t,y:n}}function jt({node:e,graphWidth:t,widths:n,settings:i,issueRules:a,isSelected:l,isCompared:r,isMatch:c,onClick:d,onOpenMenu:g,onCheckoutBranch:m}){let{commit:f}=e,b=i.muteNonAncestors&&!e.isAncestorOfHead||i.muteMergeCommits&&e.isMerge,h=i.dateType==="commit"?f.commitDate:f.authorDate,x=["gg-commit-row",l&&"selected",r&&"compared",b&&"muted",c&&"search-match",f.isUncommitted&&"uncommitted"].filter(Boolean).join(" ");return s("div",{className:x,onClick:v=>d(f.hash,v.ctrlKey||v.metaKey),onContextMenu:v=>{v.preventDefault(),g(wn(e,v.clientX,v.clientY))},"data-testid":`gg-commit-row-${f.abbreviatedHash}`,children:[o("div",{className:"gg-graph-spacer",style:ve(t,"0")}),s("div",{className:"gg-commit-desc",style:ve(n.description,"0 8px"),children:[f.refs.map((v,w)=>o(Ot,{commit:f,gitRef:v,onOpenMenu:g,onCheckoutBranch:m},`${v.type}:${v.remote??""}:${v.name}:${w}`)),o("span",{className:"gg-commit-subject",children:o(yn,{text:f.subject,rules:a})})]}),o("div",{className:"gg-commit-date",style:ve(n.date,"0 6px"),children:f.isUncommitted?"Working Tree":de(h,i.dateFormat)}),o("div",{className:"gg-commit-author",style:ve(n.author,"0 6px"),title:f.authorEmail,children:f.authorName}),o("div",{className:"gg-commit-hash",style:{...ve(n.commit,"0 6px"),textAlign:"right"},children:f.abbreviatedHash})]})}var Re=28,Ze=14,Je=14,Cn=48,Ut="var(--bg-primary, #12151a)",Wt="#ffffff";function Qe(e){return Math.max(Cn,Je*2+(e.maxLane+1)*Ze)}function qt({layout:e,style:t,selectedHash:n,gap:i}){return s("svg",{className:"gg-svg-overlay",width:Qe(e),height:e.nodes.length*Re+(i?.height??0),"data-testid":"gg-svg-dag",children:[e.segments.map((a,l)=>o("path",{d:ht({segment:a,rowHeight:Re,laneWidth:Ze,padX:Je,style:t,expandedRow:i?.row,detailsHeight:i?.height}),fill:"none",stroke:a.color,strokeWidth:2,strokeDasharray:a.isUncommitted?"3 3":void 0},l)),e.nodes.map(a=>o(kn,{node:a,isSelected:n===a.commit.hash,offsetY:i&&a.row>i.row?i.height:0},a.commit.hash))]})}function kn(e){let{node:t,isSelected:n,offsetY:i}=e,{commit:a,color:l}=t,r=Je+t.lane*Ze,c=t.row*Re+i+Re/2,d={fill:Ut,strokeWidth:n?2.5:2},g=n?5.5:4.5;if(a.isUncommitted)return o("circle",{cx:r,cy:c,r:g,stroke:l,strokeDasharray:"2 2",...d});if(a.isStash){let m=n?5:4;return o("rect",{x:r-m,y:c-m,width:m*2,height:m*2,rx:2,stroke:l,...d})}return t.isMerge?s("g",{children:[o("circle",{cx:r,cy:c,r:g,stroke:n?Wt:l,...d}),o("circle",{cx:r,cy:c,r:2,fill:l})]}):o("circle",{cx:r,cy:c,r:n?5.5:a.isHead?5:4,fill:l,stroke:n||a.isHead?Wt:Ut,strokeWidth:n?2:a.isHead?1.5:1})}var Rn=340,Sn=12,Nn=280;function Vt(e){let{commits:t,settings:n,columns:i,selectedHash:a,compareWithHash:l,inlineDetails:r}=e,{scrollRef:c,placeholder:d,loadMore:g}=e,m=G(null),[f,b]=p(Rn),h=Pn(c,[t,!!d]),x=te(()=>ft(t,e.headHash,n.graphColors),[t,e.headHash,n.graphColors]),v=Qe(x),w=r?l??a:null,k=w?t.findIndex(P=>P.hash===w):-1,y=k>=0?{row:k,height:f+Sn}:null;return s("div",{className:"gg-table-container",children:[o("div",{className:"gg-table-header-scroll",ref:m,children:o(Tn,{graphColumnWidth:v,columns:i})}),d||s("div",{className:"gg-table-scroll",ref:c,onScroll:P=>{let{scrollLeft:B}=P.currentTarget;h.setScrollLeft(B),m.current&&(m.current.scrollLeft=B)},children:[s("div",{className:"gg-rows-wrapper",children:[o(qt,{layout:x,style:n.graphStyle,selectedHash:a,gap:y}),x.nodes.map(P=>s(ie.Fragment,{children:[o(jt,{node:P,graphWidth:v,widths:i.widths,settings:n,issueRules:e.issueRules,isSelected:a===P.commit.hash,isCompared:l===P.commit.hash,isMatch:e.matchingRows.has(P.row),onClick:e.onClick,onOpenMenu:e.onOpenMenu,onCheckoutBranch:e.onCheckoutBranch}),w===P.commit.hash&&o(Gn,{graphColumnWidth:v,viewport:h,onHeight:b,children:r})]},P.commit.hash))]}),g&&o("div",{className:"gg-load-more-row",children:o("button",{type:"button",className:"gg-btn",onClick:g.onClick,"data-testid":"gg-load-more-btn",children:g.label})})]})]})}var Dn=[{name:"description",label:"Description",resetHint:"auto-fit"},{name:"date",label:"Date",resetHint:"reset"},{name:"author",label:"Author",resetHint:"reset"},{name:"commit",label:"Commit",resetHint:"reset"}];function Tn(e){let{widths:t,activeColumn:n,descriptionRef:i,startResize:a,resetColumn:l}=e.columns;return s("div",{className:"gg-table-header",children:[o("div",{style:ve(e.graphColumnWidth,"0 0 0 8px"),children:"Graph"}),Dn.map(({name:r,label:c,resetHint:d})=>s(ie.Fragment,{children:[o("div",{ref:r==="description"?i:void 0,style:{...ve(t[r],r==="description"?"0 8px":"0 6px"),textAlign:r==="commit"?"right":void 0},children:c}),o("div",{className:`gg-col-resizer ${n===r?"active":""}`,title:`Resize ${c} \xB7 Double-click to ${d}`,"data-testid":`gg-col-resizer-${r}`,onMouseDown:g=>a(g,r),onDoubleClick:()=>l(r)})]},r))]})}function Pn(e,t){let[n,i]=p(0),[a,l]=p(0);return L(()=>{let r=e.current;if(r)return Kt(r,()=>{i(r.clientWidth),l(r.scrollLeft)})},t),{width:n,scrollLeft:a,setScrollLeft:l}}function Kt(e,t){if(t(),typeof ResizeObserver>"u")return;let n=new ResizeObserver(t);return n.observe(e),()=>n.disconnect()}function Gn(e){let{graphColumnWidth:t,viewport:n,onHeight:i}=e,a=G(null);L(()=>{let c=a.current;if(c)return Kt(c,()=>{c.offsetHeight>0&&i(c.offsetHeight)})},[e.children,i]);let l=Math.max(t,n.scrollLeft)+8,r=n.width>0?Math.max(Nn,n.scrollLeft+n.width-l-16):void 0;return o("div",{ref:a,className:"gg-inline-details-wrapper",style:{marginLeft:`${l}px`,width:r!==void 0?`${r}px`:void 0,maxWidth:r!==void 0?`${r}px`:"100%",marginBottom:"8px",boxSizing:"border-box"},children:e.children})}function An({ref:e},t){let n=e.name,i=n!==t.currentBranch;return{header:`Branch: ${n}`,entries:[i&&{label:"Checkout Branch",onSelect:()=>t.onRunAction({kind:"checkout-branch",branchName:n})},{label:"Rename Branch\u2026",onSelect:()=>t.onOpenDialog({kind:"rename-branch",branchName:n})},i&&{label:"Merge into Current Branch\u2026",onSelect:()=>t.onOpenDialog({kind:"merge-branch",branchName:n})},i&&{label:`Rebase Current Branch onto ${n}\u2026`,onSelect:()=>t.onOpenDialog({kind:"rebase-branch",ontoBranch:n})},{label:"Push Branch\u2026",onSelect:()=>t.onOpenDialog({kind:"push-branch",branchName:n})},{label:"Pull into Branch\u2026",onSelect:()=>t.onOpenDialog({kind:"pull-branch",branchName:n})},{label:"Create Pull Request\u2026",onSelect:()=>t.onOpenPullRequest(n)},"separator",{label:"Copy Branch Name",onSelect:()=>t.onCopyText(n,"Branch name")},i&&{label:"Delete Branch\u2026",danger:!0,onSelect:()=>t.onOpenDialog({kind:"delete-branch",branchName:n})}]}}function Fn({ref:e},t){let n=e.remote||"origin",i=e.name,a=`${e.remote}/${i}`;return{header:`Remote Branch: ${a}`,entries:[{label:`Checkout Branch (Track ${a})`,onSelect:()=>t.onRunAction({kind:"checkout-branch",branchName:i,createAndTrackFrom:a})},{label:`Fetch into Local Branch (${i})`,onSelect:()=>t.onRunAction({kind:"fetch-into-local-branch",remote:n,remoteBranch:i,localBranch:i,force:!1})},{label:"Merge into Current Branch\u2026",onSelect:()=>t.onOpenDialog({kind:"merge-branch",branchName:a})},"separator",{label:"Copy Remote Branch Name",onSelect:()=>t.onCopyText(a,"Remote branch name")},{label:"Delete Remote Branch\u2026",danger:!0,onSelect:()=>t.onOpenDialog({kind:"confirm-action",title:`Delete Remote Branch ${n}/${i}?`,message:`This deletes the branch on ${n} for everyone who uses that remote.`,confirmLabel:"Delete Remote Branch",action:{kind:"delete-remote-branch",remote:n,branchName:i}})}]}}function Mn({ref:e},t){let n=e.name;return{header:`Tag: ${n}`,entries:[{label:"View Tag Details",onSelect:()=>t.onViewTagDetails(n)},{label:"Push Tag to origin",onSelect:()=>t.onRunAction({kind:"push-tag",tagName:n,remote:"origin"})},{label:"Copy Tag Name",onSelect:()=>t.onCopyText(n,"Tag name")},"separator",{label:"Delete Tag\u2026",danger:!0,onSelect:()=>t.onOpenDialog({kind:"confirm-action",title:`Delete Tag ${n}?`,message:"This deletes the local tag. Copies on remotes are kept.",confirmLabel:"Delete Tag",action:{kind:"delete-tag",tagName:n,deleteFromRemote:null}})}]}}function Ln({selector:e,commit:t},n){return{header:`Stash: ${e}`,entries:[{label:"Apply Stash",onSelect:()=>n.onRunAction({kind:"stash-apply",selector:e,reinstateIndex:!1})},{label:"Pop Stash",onSelect:()=>n.onRunAction({kind:"stash-pop",selector:e,reinstateIndex:!1})},{label:"Create Branch from Stash\u2026",onSelect:()=>n.onOpenDialog({kind:"stash-branch",selector:e})},"separator",{label:"Drop Stash\u2026",danger:!0,onSelect:()=>n.onOpenDialog({kind:"confirm-action",title:`Drop ${e}?`,message:`This permanently deletes the stashed changes: ${t.subject}`,confirmLabel:"Drop Stash",action:{kind:"stash-drop",selector:e}})}]}}function En(e){return{header:"Uncommitted Changes",entries:[{label:"Commit All\u2026",onSelect:()=>e.onOpenDialog({kind:"commit-uncommitted"})},{label:"Stash Uncommitted Changes\u2026",disabledReason:e.hasCommits===!1?"Cannot stash: Git requires an initial commit before stashing":void 0,onSelect:()=>e.onOpenDialog({kind:"stash-push"})},{label:"Discard All Changes\u2026",danger:!0,onSelect:()=>e.onOpenDialog({kind:"discard-all"})},{label:"\u2728 Ask Agent to Review Working Tree\u2026",onSelect:()=>e.onAskAgent?.("*")},"separator",{label:"Reset Working Tree (Hard)\u2026",danger:!0,onSelect:()=>e.onOpenDialog({kind:"confirm-action",title:"Reset Working Tree?",message:"This discards every staged and unstaged change to tracked files. Untracked files are kept. This cannot be undone.",confirmLabel:"Reset (Hard)",action:{kind:"reset-uncommitted",mode:"hard"}})},{label:"Clean Untracked Files\u2026",danger:!0,onSelect:()=>e.onOpenDialog({kind:"clean-untracked"})}]}}function $n({commit:e},t){return{header:`Commit: ${e.abbreviatedHash}`,entries:[{label:"Create Branch\u2026",onSelect:()=>t.onOpenDialog({kind:"create-branch",commit:e})},{label:"Add Tag\u2026",onSelect:()=>t.onOpenDialog({kind:"add-tag",commit:e})},{label:"Checkout Commit (Detached HEAD)",onSelect:()=>t.onRunAction({kind:"checkout-commit",commitHash:e.hash})},"separator",{label:"Cherry-Pick Commit\u2026",onSelect:()=>t.onOpenDialog({kind:"cherry-pick",commit:e})},{label:"Revert Commit\u2026",onSelect:()=>t.onOpenDialog({kind:"revert-commit",commit:e})},{label:"Reset Current Branch to Here\u2026",onSelect:()=>t.onOpenDialog({kind:"reset-commit",commit:e,defaultMode:"mixed"})},{label:"Drop Commit\u2026",danger:!0,disabledReason:e.parents.length===0?"Cannot drop the initial (root) commit":void 0,onSelect:()=>t.onOpenDialog({kind:"drop-commit",commit:e})},"separator",{label:"\u2728 Ask Agent about Commit\u2026",onSelect:()=>t.onAskAgent?.(e.hash)},{label:"Copy Commit Hash",onSelect:()=>t.onCopyText(e.hash,"Commit hash")},{label:"Copy Commit Subject",onSelect:()=>t.onCopyText(e.subject,"Commit subject")}]}}function Hn(e,t){switch(e.kind){case"branch":return An(e,t);case"remote-branch":return Fn(e,t);case"tag":return Mn(e,t);case"stash":return Ln(e,t);case"uncommitted":return En(t);case"commit":return $n(e,t)}}function Xt({target:e,onClose:t,...n}){if(!e)return null;let{header:i,entries:a}=Hn(e,n),l={left:`${Math.min(e.x,window.innerWidth-220)}px`,top:`${Math.min(e.y,window.innerHeight-320)}px`};return o("div",{className:"gg-context-overlay-fixed",onClick:t,onContextMenu:r=>{r.preventDefault(),t()},children:s("div",{className:"gg-context-menu",style:l,onClick:r=>r.stopPropagation(),"data-testid":"gg-context-menu",children:[o("div",{className:"gg-context-menu-header",children:i}),a.map((r,c)=>r?r==="separator"?o("div",{className:"gg-context-menu-sep"},c):o("button",{type:"button",className:`gg-context-menu-item${r.danger?" danger":""}`,disabled:!!r.disabledReason,title:r.disabledReason,onClick:()=>{t(),r.onSelect()},children:r.label},r.label):null)]})})}function Yt(e){let[t,n]=p(!1),[i,a]=p(""),{repos:l,selectedRepoRelPath:r,onSelectRepo:c,branches:d,remoteBranches:g,repoSettings:m,globalSettings:f,onUpdateRepoSettings:b,onUpdateGlobalSettings:h,onFetch:x,onPush:v,onPull:w,pushCount:k,upstream:y,canPush:P,onScrollToHead:B,onToggleFind:Z,findOpen:J,onOpenRepoSettings:S,onRefresh:I,projects:ae,selectedProjectId:Q,onSelectProject:U,loading:A,headerActions:ee}=e,_=m.selectedBranches,E=_.length===0,Y=[...d,...m.showRemoteBranches?g.map(C=>`remotes/${C}`):[]].filter(C=>!i.trim()||C.toLowerCase().includes(i.trim().toLowerCase())),se=C=>{let oe=new Set(_);oe.has(C)?oe.delete(C):oe.add(C),b({selectedBranches:[...oe]})};return s("header",{className:"gg-control-bar git-graph-toolbar",role:"toolbar","aria-label":"Git Tree controls",children:[s("div",{className:"git-graph-toolbar-left",children:[o("span",{className:"git-graph-title",children:"\u2442 Git Tree"}),ae&&ae.length>1&&s("label",{className:"gg-control-project-label",children:[o("span",{className:"gg-control-muted-label",children:"Project:"}),o("select",{"aria-label":"Select project",className:"gg-select git-graph-select",value:Q,onChange:C=>U?.(C.target.value),children:ae.map(C=>o("option",{value:C.id,children:C.name},C.id))})]}),l.length>1&&s("label",{className:"gg-control-project-label",children:[o("span",{className:"gg-control-muted-label",children:"Repo:"}),o("select",{"aria-label":"Select repository",className:"gg-select git-graph-select",value:r,onChange:C=>c(C.target.value),children:l.map(C=>s("option",{value:C.relPath,children:[C.label," ",C.currentBranch?`(${C.currentBranch})`:""]},C.relPath||"root"))})]}),s("div",{style:{position:"relative",zIndex:t?100:1},children:[o("button",{type:"button",className:`gg-btn git-graph-btn ${E?"":"git-graph-btn--active"}`,"aria-label":"Filter branches","aria-expanded":t,onClick:()=>n(C=>!C),"data-testid":"gg-branches-filter-btn",children:s("span",{children:["\u2442 Branches:"," ",E?"Show All":_.length===1?_[0]:`${_.length} selected`," \u25BE"]})}),t&&s(W,{children:[o("div",{className:"gg-context-overlay-fixed",onClick:()=>n(!1)}),s("div",{className:"gg-popover git-graph-popover",role:"dialog","aria-label":"Branch filter","data-testid":"gg-branches-popover",children:[s("div",{className:"gg-branch-filter-header",children:[o("strong",{className:"gg-font-12",children:"Filter Branches"}),o("button",{type:"button",className:"gg-btn git-graph-btn",onClick:()=>n(!1),children:"Close"})]}),o("input",{type:"search",className:"git-graph-input",placeholder:"Filter branch list...",value:i,onChange:C=>a(C.target.value)}),s("label",{className:"git-graph-checkbox-row",children:[o("input",{type:"checkbox",checked:E,onChange:()=>b({selectedBranches:[]})}),o("span",{children:"Show All Branches"})]}),s("label",{className:"git-graph-checkbox-row",children:[o("input",{type:"checkbox",checked:m.showRemoteBranches,onChange:C=>b({showRemoteBranches:C.target.checked})}),o("span",{children:"Show Remote Branches"})]}),s("label",{className:"git-graph-checkbox-row",children:[o("input",{type:"checkbox",checked:m.showTags,onChange:C=>b({showTags:C.target.checked})}),o("span",{children:"Show Tags"})]}),s("label",{className:"git-graph-checkbox-row",children:[o("input",{type:"checkbox",checked:m.showStashes,onChange:C=>b({showStashes:C.target.checked})}),o("span",{children:"Show Stashes"})]}),s("label",{className:"git-graph-checkbox-row",children:[o("input",{type:"checkbox",checked:m.onlyFollowFirstParent,onChange:C=>b({onlyFollowFirstParent:C.target.checked})}),o("span",{children:"Only Follow First Parent"})]}),o("div",{className:"git-graph-context-sep"}),o("div",{className:"gg-branch-scroll-list",children:Y.map(C=>s("label",{className:"git-graph-checkbox-row",children:[o("input",{type:"checkbox",checked:_.includes(C),onChange:()=>se(C)}),o("span",{className:"gg-ellipsis",children:C})]},C))})]})]})]}),s("select",{"aria-label":"Commit ordering",className:"gg-select git-graph-select",value:m.commitOrdering,onChange:C=>b({commitOrdering:C.target.value}),title:"Commit order",children:[o("option",{value:"date",children:"Order: Commit Date"}),o("option",{value:"author-date",children:"Order: Author Date"}),o("option",{value:"topo",children:"Order: Topological"})]}),s("button",{type:"button",className:"gg-btn git-graph-btn",title:"Toggle rounded or angular graph lines",onClick:()=>h({graphStyle:f.graphStyle==="rounded"?"angular":"rounded"}),children:["Style: ",f.graphStyle==="rounded"?"Rounded":"Angular"]}),s("button",{type:"button",className:"gg-btn git-graph-btn",title:"Toggle Commit Details location (Docked split vs Inline row)",onClick:()=>h({commitDetailsLocation:f.commitDetailsLocation==="docked"?"inline":"docked"}),children:["Details: ",f.commitDetailsLocation==="docked"?"Docked":"Inline"]})]}),s("div",{className:"git-graph-toolbar-right",children:[o("button",{type:"button",className:"gg-btn git-graph-btn",onClick:x,disabled:A,title:"Fetch from Remote(s)",children:"\u2B07 Fetch"}),y&&w&&s("button",{type:"button",className:"gg-btn git-graph-btn",onClick:w,disabled:A,title:$e(y),"data-testid":"gg-pull-btn",children:["\u21E3 Pull ",y.behind]}),s("button",{type:"button",className:"gg-btn git-graph-btn",onClick:v,disabled:A||!P,title:y?$e(y):"Push current branch to remote",children:["\u2B06 Push",k>0?` ${k}`:""]}),o("button",{type:"button",className:"gg-btn git-graph-btn",onClick:B,title:"Scroll to HEAD (Ctrl/Cmd+H)",children:"\u2316 HEAD"}),o("button",{type:"button",className:`gg-btn git-graph-btn ${J?"git-graph-btn--active active":""}`,onClick:Z,title:"Find commits, branches, or tags (Ctrl/Cmd+F)","data-testid":"gg-find-btn",children:"\u{1F50D} Find"}),o("button",{type:"button",className:"gg-btn git-graph-btn",onClick:S,title:"Repository Settings (Remotes, Issue Linking, Pull Requests)","data-testid":"gg-repo-settings-btn",children:"\u2699 Settings"}),s("button",{type:"button",className:"gg-btn git-graph-btn",onClick:I,disabled:A,title:"Refresh Git Tree (Ctrl/Cmd+R)",children:["\u21BB ",A?"Loading\u2026":"Refresh"]}),ee]})]})}function et({focusWindow:e,bringBack:t}){return o("div",{className:"gg-root","data-testid":"gg-detached-placeholder",children:s("div",{className:"gg-empty",style:{gap:"12px"},children:[o("div",{style:{fontSize:"14px",fontWeight:600},children:"Git Tree is open in its own window"}),s("div",{style:{display:"flex",gap:"8px"},children:[o("button",{type:"button",className:"gg-btn gg-btn-primary",onClick:e,children:"Focus Window"}),o("button",{type:"button",className:"gg-btn",onClick:t,children:"Bring Back Here"})]})]})})}function D({kind:e,host:t,title:n,children:i,submit:a}){let{onClose:l,onRunAction:r}=t;return o("div",{className:"gg-modal-backdrop",onClick:l,children:s("div",{className:"gg-modal",onClick:c=>c.stopPropagation(),"data-testid":`gg-dialog-${e}`,children:[s("div",{className:"gg-modal-header",children:[o("span",{children:n}),o("button",{type:"button",className:"gg-btn gg-btn-icon",onClick:l,children:"\u2715"})]}),o("div",{className:"gg-modal-body",children:i}),s("div",{className:"gg-modal-footer",children:[o("button",{type:"button",className:"gg-btn",onClick:l,children:a?"Cancel":"Close"}),a&&o("button",{type:"button",className:`gg-btn ${a.danger?"gg-btn-danger":"gg-btn-primary"}`,"data-testid":a.testId,disabled:a.disabled,onClick:()=>{r(a.action),l()},children:a.label})]})]})})}function X(e){return s("div",{className:"gg-field",children:[o("label",{className:"gg-field-label",children:e.label}),o("input",{type:"text",className:"gg-input",placeholder:e.placeholder,value:e.value,onChange:t=>e.onChange(t.target.value),autoFocus:e.autoFocus})]})}function $(e){return s("label",{className:"gg-checkbox-row",children:[o("input",{type:"checkbox",checked:e.checked,onChange:t=>e.onChange(t.target.checked)}),o("span",{children:e.label})]})}function Zt({dialog:e,host:t,defaultRemote:n}){let[i,a]=p(""),[l,r]=p(""),[c,d]=p(!0),[g,m]=p(!1);return s(D,{kind:"add-tag",host:t,title:`Add Tag at ${e.commit.abbreviatedHash}`,submit:{label:"Create Tag",disabled:!i.trim(),action:{kind:"create-tag",tagName:i.trim(),commitHash:e.commit.hash,annotated:c,message:l.trim()||i.trim(),pushToRemote:g?n:null}},children:[o(X,{label:"Tag Name",placeholder:"v1.0.0",value:i,onChange:a,autoFocus:!0}),o($,{label:"Annotated Tag (-a)",checked:c,onChange:d}),c&&o(X,{label:"Tag Message",placeholder:"Release v1.0.0",value:l,onChange:r}),o($,{label:`Push tag to ${n} immediately`,checked:g,onChange:m})]})}function He(e){return e.parents.length>1?1:void 0}function Jt({dialog:e,host:t}){let[n,i]=p(!0),[a,l]=p(!1);return s(D,{kind:"cherry-pick",host:t,title:`Cherry-Pick Commit ${e.commit.abbreviatedHash}`,submit:{label:"Cherry-Pick",action:{kind:"cherry-pick",commitHash:e.commit.hash,parentIndex:He(e.commit),recordOrigin:n,noCommit:a}},children:[o($,{label:"Record origin commit hash in message (-x)",checked:n,onChange:i}),o($,{label:"Stage changes without committing (--no-commit)",checked:a,onChange:l})]})}function Qt({host:e}){let[t,n]=p(!0);return o(D,{kind:"clean-untracked",host:e,title:"Clean Untracked Files",submit:{label:"Clean Files",action:{kind:"clean-untracked",includeDirectories:t}},children:o($,{label:"Include untracked directories (-d)",checked:t,onChange:n})})}function eo({host:e}){let[t,n]=p("");return o(D,{kind:"commit-uncommitted",host:e,title:"Commit Uncommitted Changes",submit:{label:"Commit",disabled:!t.trim(),action:{kind:"commit-uncommitted",message:t.trim()}},children:o(X,{label:"Commit Message",placeholder:"Describe your changes",value:t,onChange:n,autoFocus:!0})})}function to({dialog:e,host:t}){return o(D,{kind:"confirm-action",host:t,title:e.title,submit:{label:e.confirmLabel,action:e.action,danger:!0,testId:"gg-confirm-action"},children:o("p",{children:e.message})})}function oo({dialog:e,host:t}){let[n,i]=p(""),[a,l]=p(!0);return s(D,{kind:"create-branch",host:t,title:`Create Branch at ${e.commit.abbreviatedHash}`,submit:{label:"Create Branch",disabled:!n.trim(),action:{kind:"create-branch",branchName:n.trim(),startPoint:e.commit.hash,checkout:a}},children:[o(X,{label:"Branch Name",placeholder:"feature/my-branch",value:n,onChange:i,autoFocus:!0}),o($,{label:"Check out branch after creation",checked:a,onChange:l})]})}function no({dialog:e,host:t}){let[n,i]=p(!1);return o(D,{kind:"delete-branch",host:t,title:`Delete Branch ${e.branchName}`,submit:{label:"Delete Branch",action:{kind:"delete-branch",branchName:e.branchName,force:n}},children:o($,{label:"Force delete (-D) even if unmerged",checked:n,onChange:i})})}function io({host:e}){return o(D,{kind:"discard-all",host:e,title:"Discard All Changes",submit:{label:"Discard All",action:{kind:"discard-all"},danger:!0},children:o("p",{children:"This resets all tracked files to HEAD and deletes all untracked files and directories. This cannot be undone."})})}function ao({dialog:e,host:t,currentBranch:n}){return o(D,{kind:"drop-commit",host:t,title:`Drop Commit ${e.commit.abbreviatedHash}?`,submit:{label:"Drop Commit",action:{kind:"drop-commit",commitHash:e.commit.hash,branch:n??void 0}},children:s("p",{className:"gg-margin-0 gg-font-12",children:["This will rebase ",o("code",{children:"HEAD"})," onto the parent of"," ",o("code",{children:e.commit.abbreviatedHash}),", removing this commit from the current branch history."]})})}function ro({dialog:e,host:t}){let[n,i]=p(!1),[a,l]=p(!1);return s(D,{kind:"merge-branch",host:t,title:`Merge ${e.branchName} into Current Branch`,submit:{label:"Merge",action:{kind:"merge",target:e.branchName,noFastForward:n,squash:a,noCommit:!1}},children:[o($,{label:"Create a new commit even if fast-forward is possible (--no-ff)",checked:n,onChange:i}),o($,{label:"Squash commits (--squash)",checked:a,onChange:l})]})}function so({dialog:e,host:t,defaultRemote:n,currentBranch:i}){let[a,l]=p(""),r=a||e.remote||n,[c,d]=p(!1);return s(D,{kind:"pull-branch",host:t,title:`Pull Branch ${e.branchName}`,submit:{label:"Pull",action:{kind:"pull-branch",remote:r.trim(),branchName:e.branchName,noFastForward:!1,squash:!1,rebase:c}},children:[o(X,{label:"Remote",value:r,onChange:l}),e.branchName===i?o($,{label:"Rebase instead of merge (--rebase)",checked:c,onChange:d}):s("p",{className:"gg-margin-0 gg-font-12",children:[o("code",{children:e.branchName})," is not checked out, so it will only be fast-forwarded. Your current branch is not changed."]})]})}function lo({dialog:e,host:t,defaultRemote:n}){let[i,a]=p(""),l=i||n,[r,c]=p(!0),[d,g]=p(!1);return s(D,{kind:"push-branch",host:t,title:`Push Branch ${e.branchName}`,submit:{label:"Push",action:{kind:"push-branch",branchName:e.branchName,remote:l.trim(),setUpstream:r,forceMode:d?"force-with-lease":"none"}},children:[o(X,{label:"Remote",value:l,onChange:a}),o($,{label:"Set upstream (-u)",checked:r,onChange:c}),o($,{label:"Force with lease (--force-with-lease)",checked:d,onChange:g})]})}function co({dialog:e,host:t}){let[n,i]=p(!0);return o(D,{kind:"rebase-branch",host:t,title:`Rebase Current Branch onto ${e.ontoBranch}`,submit:{label:"Rebase",action:{kind:"rebase",onto:e.ontoBranch,autostash:n}},children:o($,{label:"Auto-stash uncommitted changes before rebase (--autostash)",checked:n,onChange:i})})}function go({dialog:e,host:t}){let[n,i]=p("");return o(D,{kind:"rename-branch",host:t,title:`Rename Branch ${e.branchName}`,submit:{label:"Rename",disabled:!n.trim(),action:{kind:"rename-branch",oldName:e.branchName,newName:n.trim()}},children:o(X,{label:"New Branch Name",placeholder:e.branchName,value:n,onChange:i,autoFocus:!0})})}function mo({dialog:e,host:t}){let[n,i]=p(e.defaultMode);return o(D,{kind:"reset-commit",host:t,title:`Reset Current Branch to ${e.commit.abbreviatedHash}`,submit:{label:`Reset (${n})`,action:{kind:"reset-to-commit",commitHash:e.commit.hash,mode:n}},children:s("div",{className:"gg-field",children:[o("label",{className:"gg-field-label",children:"Reset Mode"}),s("select",{className:"gg-select",value:n,onChange:a=>i(a.target.value),children:[o("option",{value:"soft",children:"Soft \u2014 Keep all changes staged"}),o("option",{value:"mixed",children:"Mixed \u2014 Keep working tree, unstage index"}),o("option",{value:"hard",children:"Hard \u2014 Discard all uncommitted changes"})]})]})})}function po({dialog:e,host:t}){let[n,i]=p(!1);return o(D,{kind:"revert-commit",host:t,title:`Revert Commit ${e.commit.abbreviatedHash}`,submit:{label:"Revert",action:{kind:"revert-commit",commitHash:e.commit.hash,parentIndex:He(e.commit),noCommit:n}},children:o($,{label:"Stage revert changes without committing (--no-commit)",checked:n,onChange:i})})}function uo({dialog:e,host:t}){let[n,i]=p("");return o(D,{kind:"stash-branch",host:t,title:`Create Branch from ${e.selector}`,submit:{label:"Create Branch",disabled:!n.trim(),action:{kind:"stash-branch",selector:e.selector,branchName:n.trim()}},children:o(X,{label:"Branch Name",placeholder:"stash-recovery",value:n,onChange:i,autoFocus:!0})})}function fo({host:e}){let[t,n]=p(""),[i,a]=p(!0);return s(D,{kind:"stash-push",host:e,title:"Stash Uncommitted Changes",submit:{label:"Stash Changes",action:{kind:"stash-push",message:t.trim()||void 0,includeUntracked:i}},children:[o(X,{label:"Stash Message (optional)",placeholder:"WIP: feature changes",value:t,onChange:n,autoFocus:!0}),o($,{label:"Include untracked files (-u)",checked:i,onChange:a})]})}function ho({dialog:e,host:t}){let{details:n}=e;return o(D,{kind:"tag-details",host:t,title:`Tag Details: ${e.tagName}`,children:n?s("div",{className:"gg-details-meta-grid",children:[o("span",{className:"gg-details-meta-label",children:"Name:"}),o("span",{children:n.name}),o("span",{className:"gg-details-meta-label",children:"Type:"}),o("span",{children:n.isAnnotated?"Annotated":"Lightweight"}),o("span",{className:"gg-details-meta-label",children:"Target:"}),o("code",{children:n.hash}),n.taggerName&&s(W,{children:[o("span",{className:"gg-details-meta-label",children:"Tagger:"}),s("span",{children:[n.taggerName," <",n.taggerEmail,">"]})]}),n.message&&s(W,{children:[o("span",{className:"gg-details-meta-label",children:"Message:"}),o("span",{children:n.message})]})]}):o("div",{children:"Loading tag details\u2026"})})}var In={"create-branch":oo,"rename-branch":go,"delete-branch":no,"merge-branch":ro,"rebase-branch":co,"push-branch":lo,"pull-branch":so,"cherry-pick":Jt,"revert-commit":po,"reset-commit":mo,"drop-commit":ao,"add-tag":Zt,"tag-details":ho,"stash-push":fo,"commit-uncommitted":eo,"stash-branch":uo,"clean-untracked":Qt,"discard-all":io,"confirm-action":to};function bo({dialog:e,remotes:t,currentBranch:n=null,onClose:i,onRunAction:a}){if(!e)return null;let l=In[e.kind];return o(l,{dialog:e,host:{onClose:i,onRunAction:a},defaultRemote:t[0]?.name??"origin",currentBranch:n})}function xo(e){let{query:t,onChangeQuery:n,matchCount:i,activeMatchIndex:a,onPrev:l,onNext:r,onSearchAll:c,onClose:d}=e;return s("div",{className:"git-graph-find-bar",role:"search","aria-label":"Find in Git Tree","data-testid":"gg-find-widget",children:[o("input",{type:"search",className:"git-graph-input gg-find-input-width","aria-label":"Find commits",placeholder:"Find commit, hash, author, branch, tag...",value:t,autoFocus:!0,onChange:g=>n(g.target.value),onKeyDown:g=>{g.key==="Enter"?(g.preventDefault(),g.shiftKey?l():r()):g.key==="Escape"&&(g.preventDefault(),d())},"data-testid":"gg-find-input"}),o("span",{className:"gg-find-count-badge",children:t.trim()?i>0?`${a+1} / ${i}`:"0 / 0":""}),o("button",{type:"button",className:"git-graph-btn",disabled:i===0,onClick:l,title:"Previous match (Shift+Enter)","data-testid":"gg-find-prev",children:"\u2191"}),o("button",{type:"button",className:"git-graph-btn",disabled:i===0,onClick:r,title:"Next match (Enter)","data-testid":"gg-find-next",children:"\u2193"}),c&&o("button",{type:"button",className:"git-graph-btn",onClick:()=>c(t),title:"Search every branch and tag, including commits the graph has not loaded","data-testid":"gg-search-all-btn",children:"All commits\u2026"}),o("button",{type:"button",className:"git-graph-btn",onClick:d,"aria-label":"Close find widget",children:"\u2715"})]})}var vo={merge:"Merge",rebase:"Rebase","cherry-pick":"Cherry-pick",revert:"Revert"};function yo(e){let{state:t,onShowFiles:n,onAskAgent:i}=e;if(!t)return null;let{kind:a,conflictedFiles:l}=t,r=l.length;return s("div",{className:"gg-banner gg-banner-operation",role:"status","data-testid":"gg-operation-banner",children:[o("strong",{children:a?`${vo[a]} in progress`:"Unresolved conflicts"}),r>0?s("button",{type:"button",className:"gg-banner-link",title:"Show the uncommitted changes",onClick:n,children:[r," conflicted ",r===1?"file":"files"]}):o("span",{children:"No unresolved conflicts"}),o("span",{className:"gg-banner-spacer"}),r>0&&o("button",{type:"button",className:"gg-btn",onClick:i,children:"\u2728 Ask agent to resolve"}),a&&o(_n,{...e,operation:a,hasConflicts:r>0})]})}function _n({operation:e,hasConflicts:t,onRunAction:n,onOpenDialog:i}){let a=vo[e];return s(W,{children:[o("button",{type:"button",className:"gg-btn gg-btn-primary",disabled:t,title:t?"Mark every conflicted file as resolved first":void 0,onClick:()=>n({kind:"operation-continue",operation:e}),children:"Continue"}),e!=="merge"&&o("button",{type:"button",className:"gg-btn",title:"Leave out the commit that stopped",onClick:()=>i({kind:"confirm-action",title:"Skip This Commit?",message:`The ${e} leaves out the commit it stopped on and discards the changes made while resolving it.`,confirmLabel:"Skip Commit",action:{kind:"operation-skip",operation:e}}),children:"Skip Commit\u2026"}),o("button",{type:"button",className:"gg-btn gg-btn-danger",onClick:()=>i({kind:"confirm-action",title:`Abort ${a}?`,message:`This returns the branch to its state before the ${e} and discards the conflict resolutions made so far.`,confirmLabel:`Abort ${a}`,action:{kind:"operation-abort",operation:e}}),children:"Abort\u2026"})]})}function wo({open:e,remotes:t,repoSettings:n,globalSettings:i,onClose:a,onRunGitAction:l,onOpenDialog:r,onUpdateRepoSettings:c,onUpdateGlobalSettings:d,onExportRepoConfig:g}){let[m,f]=p(""),[b,h]=p(""),[x,v]=p(""),[w,k]=p("");return e?o("div",{className:"gg-modal-backdrop",onClick:a,children:s("div",{className:"gg-modal gg-modal-width-settings",onClick:y=>y.stopPropagation(),"data-testid":"gg-repo-settings-modal",children:[s("div",{className:"gg-modal-header",children:[o("span",{children:"Repository & Graph Settings"}),o("button",{type:"button",className:"gg-btn gg-btn-icon",onClick:a,children:"\u2715"})]}),s("div",{className:"gg-modal-body gg-gap-16",children:[s("div",{className:"gg-field",children:[s("label",{className:"gg-field-label",children:["Git Remotes (",t.length,")"]}),s("div",{className:"gg-flex-col gg-gap-6",children:[t.map(y=>s("div",{className:"gg-remote-card",children:[s("div",{className:"gg-overflow-hidden",children:[o("strong",{children:y.name}),o("div",{className:"gg-font-11 gg-text-secondary gg-ellipsis",children:y.fetchUrl})]}),s("div",{className:"gg-flex-row gg-gap-4 gg-flex-shrink-0",children:[o("button",{type:"button",className:"gg-btn",onClick:()=>l({kind:"remote-prune",name:y.name}),title:"Prune stale remote-tracking branches",children:"Prune"}),o("button",{type:"button",className:"gg-btn",onClick:()=>r({kind:"confirm-action",title:`Remove Remote ${y.name}?`,message:`This removes ${y.name} and its remote-tracking branches from this repository. Nothing is deleted on the server.`,confirmLabel:"Remove Remote",action:{kind:"remote-delete",name:y.name}}),title:"Remove Remote",children:"Delete"})]})]},y.name)),s("div",{className:"gg-flex-row gg-gap-6",children:[o("input",{type:"text",className:"gg-input gg-remote-name-width",placeholder:"upstream",value:m,onChange:y=>f(y.target.value)}),o("input",{type:"text",className:"gg-input gg-flex-1",placeholder:"https://github.com/org/repo.git",value:b,onChange:y=>h(y.target.value)}),o("button",{type:"button",className:"gg-btn gg-btn-primary",disabled:!m.trim()||!b.trim(),onClick:()=>{l({kind:"remote-add",name:m.trim(),url:b.trim(),fetch:!0}),f(""),h("")},children:"Add Remote"})]})]})]}),s("div",{className:"gg-field",children:[o("label",{className:"gg-field-label",children:"Pull Request Creation"}),s("div",{style:{display:"flex",gap:"8px"},children:[s("select",{className:"gg-select",value:n.pullRequestConfig.provider,onChange:y=>c({pullRequestConfig:{...n.pullRequestConfig,provider:y.target.value}}),children:[o("option",{value:"github",children:"GitHub"}),o("option",{value:"gitlab",children:"GitLab"}),o("option",{value:"bitbucket",children:"Bitbucket"}),o("option",{value:"custom",children:"Custom URL Template"})]}),o("input",{type:"text",className:"gg-input",placeholder:"Remote (origin)",value:n.pullRequestConfig.remoteName,onChange:y=>c({pullRequestConfig:{...n.pullRequestConfig,remoteName:y.target.value}})}),o("input",{type:"text",className:"gg-input",placeholder:"Target branch (main)",value:n.pullRequestConfig.targetBranch,onChange:y=>c({pullRequestConfig:{...n.pullRequestConfig,targetBranch:y.target.value}})})]})]}),s("div",{className:"gg-field",children:[s("label",{className:"gg-field-label",children:["Issue Linking Rules (",n.issueLinkingRules.length,")"]}),s("div",{className:"gg-flex-col gg-gap-6",children:[n.issueLinkingRules.map(y=>s("div",{className:"gg-issue-rule-row",children:[s("code",{children:["/",y.pattern,"/ \u2192 ",y.urlTemplate]}),o("button",{type:"button",className:"gg-btn",onClick:()=>c({issueLinkingRules:n.issueLinkingRules.filter(P=>P.id!==y.id)}),children:"Remove"})]},y.id)),s("div",{className:"gg-flex-row gg-gap-6",children:[o("input",{type:"text",className:"gg-input gg-issue-prefix-width",placeholder:"#(\\d+)",value:x,onChange:y=>v(y.target.value)}),o("input",{type:"text",className:"gg-input gg-flex-1",placeholder:"https://github.com/org/repo/issues/$1",value:w,onChange:y=>k(y.target.value)}),o("button",{type:"button",className:"gg-btn",disabled:!x.trim()||!w.trim(),onClick:()=>{let y={id:`rule-${Date.now()}`,pattern:x.trim(),urlTemplate:w.trim()};c({issueLinkingRules:[...n.issueLinkingRules,y]}),v(""),k("")},children:"Add Rule"})]})]})]}),s("div",{className:"gg-field",children:[o("label",{className:"gg-field-label",children:"Graph Display & Muting"}),s("label",{className:"gg-checkbox-row",children:[o("input",{type:"checkbox",checked:i.muteNonAncestors,onChange:y=>d({muteNonAncestors:y.target.checked})}),o("span",{children:"Dim commits that are not ancestors of HEAD"})]}),s("label",{className:"gg-checkbox-row",children:[o("input",{type:"checkbox",checked:i.muteMergeCommits,onChange:y=>d({muteMergeCommits:y.target.checked})}),o("span",{children:"Dim merge commits (commits with >1 parent)"})]}),s("div",{className:"gg-flex-row gg-gap-8 gg-margin-top-6",children:[s("select",{className:"gg-select",value:i.dateFormat,onChange:y=>d({dateFormat:y.target.value}),children:[o("option",{value:"relative",children:"Date Format: Relative"}),o("option",{value:"iso",children:"Date Format: ISO"}),o("option",{value:"datetime",children:"Date Format: Local Date/Time"})]}),s("select",{className:"gg-select",value:i.dateType,onChange:y=>d({dateType:y.target.value}),children:[o("option",{value:"author",children:"Show Author Date"}),o("option",{value:"commit",children:"Show Commit Date"})]})]})]})]}),s("div",{className:"gg-modal-footer",children:[o("button",{type:"button",className:"gg-btn",onClick:g,title:"Write .git-tree.json into the repository root",children:"Export .git-tree.json"}),o("button",{type:"button",className:"gg-btn gg-btn-primary",onClick:a,children:"Done"})]})]})}):null}function Bn(){try{return gt()}catch{return null}}function Co(e,t,n){let i=Bn();return async a=>{await n.attempt(async()=>{n.info("Preparing agent draft\u2026");let l={...a},{prompt:r,title:c}=await t("draftAgentAboutCommit",l),{commitHash:d,filePath:g}=a;if(i?.openPanelAgent?.({draft:{prompt:r,view:g?`${d}:${g}`:d,...e?{projectId:e}:{}},title:c})){n.info(`Draft opened in side panel: ${c}`);return}let f=await t("askAgentAboutCommit",l);n.info(`Spawned Agent thread: ${f.title}`),i?.toThread?.(f.threadId)})}}var ko=5e3,zn=10;function Ro(e){let{callRepo:t,graph:n,loading:i,globalSettings:a}=e,l=a.autoRefresh&&!i&&!!n?.fingerprint,r=G(e);r.current=e,L(()=>{if(!l)return;let c=!1,d=!1,g=!1,m,f=async()=>{if(c||d||document.hidden)return;d=!0,clearTimeout(m);let h=Date.now();try{let{fingerprint:v}=await t("getFingerprint"),w=r.current.graph?.fingerprint;!c&&v&&v!==w&&await r.current.reloadQuietly(),g=!1}catch(v){g||console.warn(`Git Tree could not check for changes: ${ue(v)}`),g=!0}if(d=!1,c)return;let x=Date.now()-h;m=setTimeout(f,Math.max(ko,x*zn))},b=()=>{f()};return m=setTimeout(f,ko),window.addEventListener("focus",b),document.addEventListener("visibilitychange",b),()=>{c=!0,clearTimeout(m),window.removeEventListener("focus",b),document.removeEventListener("visibilitychange",b)}},[l,t])}var On=260;function So(e,t){let[n,i]=p({...Ne,...e}),[a,l]=p(null),r=G(n);r.current=n;let c=Le(),d=G(!1),g=G(null);L(()=>{d.current||i({...Ne,...e})},[e]);let m=K((b,h)=>{b.stopPropagation(),d.current=!0,l(h),c(b,{axis:"x",edge:"end",startSize:r.current[h]??g.current?.getBoundingClientRect().width??On,limits:()=>kt[h],onResize:x=>i(v=>({...v,[h]:x})),onEnd:x=>{d.current=!1,l(null),t({...r.current,[h]:x})}})},[c,t]),f=K(b=>{let{description:h,...x}=r.current,v=b==="description"?x:{...r.current,[b]:Ne[b]};i(v),t(v)},[t]);return{widths:n,activeColumn:a,descriptionRef:g,startResize:m,resetColumn:f}}function No(e,t,n){let[i,a]=p(""),[l,r]=p(!1),[c,d]=p(!1),g=G(""),m=G(e);m.current=e;let f=()=>m.current!==e,b=()=>{a(""),r(!1),g.current=""};return L(b,[e]),{message:i,setMessage:a,amend:l,committing:c,changeAmend:async h=>{if(r(h),!h){i===g.current&&a("");return}i.trim()||await n.attempt(async()=>{let{details:x}=await e("getCommitDetails",{commitHash:"HEAD"});if(f())return;let v=[x.subject,x.body].filter(Boolean).join(`

`);g.current=v,a(w=>w.trim()?w:v)},f)},submit:async h=>{d(!0);let x=await t(h?{kind:"commit-uncommitted",message:i}:{kind:"commit-staged",message:i,amend:l});d(!1),x&&!f()&&b()}}}function jn(e,t){let n=t.trim().toLowerCase();return n?e.flatMap((i,a)=>[i.hash,i.abbreviatedHash,i.subject,i.authorName,i.authorEmail,...i.refs.map(r=>r.remote?`${r.remote}/${r.name}`:r.name)].join(" ").toLowerCase().includes(n)?[a]:[]):[]}function Do(e,t){let[n,i]=p(!1),[a,l]=p(""),[r,c]=p(0),d=te(()=>jn(e,a),[e,a]),g=te(()=>new Set(d),[d]),m=f=>{if(d.length===0)return;let b=(r+f+d.length)%d.length;c(b),t(d[b])};return{open:n,setOpen:i,query:a,matchCount:d.length,activeIndex:r,matchingRows:g,changeQuery:f=>{l(f),c(0)},next:()=>m(1),previous:()=>m(-1)}}var To=100;async function Un(e,t,n){if(t.kind==="search"){let{query:r,field:c}=t;if(!r.trim())return{items:[],hasMore:!1};let d=await e("searchCommits",{query:r,field:c,maxCommits:n});return{items:d.commits.map(g=>({commit:g})),hasMore:d.hasMore}}let{filePath:i,commitHash:a}=t,l=await e("getFileHistory",{filePath:i,commitHash:a,maxCommits:n});return{items:l.entries.map(r=>({commit:r.commit,filePath:r.filePath,renamedFrom:r.oldPath!==r.filePath?r.oldPath:void 0})),hasMore:l.hasMore}}function Po(e){let[t,n]=p(null),[i,a]=p([]),[l,r]=p(!1),[c,d]=p(!1),[g,m]=p(null),f=G(0),b=async(x,v)=>{let w=++f.current,k=()=>w!==f.current;d(!0),m(null);try{let y=await Un(e,x,v);if(k())return;a(y.items),r(y.hasMore&&v<We.listedCommits.max)}catch(y){k()||m(ue(y))}finally{k()||d(!1)}},h=()=>{f.current+=1,n(null),a([]),r(!1),d(!1),m(null)};return L(h,[e]),{request:t,items:i,hasMore:l,loading:c,error:g,close:h,open:x=>{n(x),a([]),r(!1),b(x,To)},loadMore:()=>{t&&b(t,Math.min(We.listedCommits.max,i.length+To))}}}function Go(e,t,n){let[i,a]=p(null),[l,r]=p(null),[c,d]=p(null),[g,m]=p(null),[f,b]=p(!1),[h,x]=p(null),[v,w]=p(null),[k,y]=p(void 0),[P,B]=p(null),[Z,J]=p(!1),[S,I]=p(null),[ae,Q]=p(!1),U=G(0),A=G(0),ee=G(null),_=G(null),E=l??i,Y=l?i:null,se=async(R,M=k,{quiet:z=!1}={})=>{if(!E)return;let j=++A.current,u=()=>j!==A.current;z||Q(!0),await t.attempt(async()=>{let N=await e("getFileContent",{commitHash:E,filePath:R,staged:M});u()||I(N)},u),u()||Q(!1)},C=async(R,{quiet:M=!1}={})=>{if(!E)return;let z=++U.current,j=()=>z!==U.current;w(R.newPath),y(R.staged),M||(J(!0),I(null)),se(R.newPath,R.staged,{quiet:M}),await t.attempt(async()=>{let u=await e("getFileDiff",{commitHash:E,fromHash:Y??void 0,filePath:R.newPath,oldPath:R.oldPath!==R.newPath?R.oldPath:void 0,staged:R.staged});j()||B(u)},j),j()||J(!1)},oe=async R=>{if(Y&&Y!==E){let z=await e("compareCommits",{fromHash:Y,toHash:E});return R()?[]:(m(z.comparison),d(null),x(z.codeReview),z.comparison.fileChanges)}let M=await e("getCommitDetails",{commitHash:i});return R()?[]:(d(M.details),m(null),x(M.codeReview),M.details.fileChanges)};L(()=>{let R={callRepo:e,selection:`${i}..${l}`},M=_.current?.callRepo===e&&_.current.selection===R.selection;if(_.current=R,M||(U.current+=1,A.current+=1,J(!1),Q(!1),w(null),y(void 0),B(null),I(null)),!i){d(null),m(null),x(null);return}let z=!1,j=()=>z;return M||b(!0),t.attempt(async()=>{let u=await oe(j);if(z)return;let N=u.find(me=>me.newPath===ee.current);ee.current=null;let O=u.filter(me=>M&&me.newPath===v),re=O.find(me=>me.staged===k),le=N??re??O[0]??u[0];le?C(le,{quiet:le===re}):M&&q(null)},j).then(()=>{z||b(!1)}),()=>{z=!0}},[e,i,l,i==="*"||l==="*"?n:null]);let ge=async(R,M,z)=>{i&&await t.attempt(async()=>z(await e(R,{fromHash:Y,toHash:E,...M})))},q=K(R=>{ee.current=null,a(R),r(null)},[]),he=(R,M)=>{let j=R===i&&!l&&c?.hash===R?c.fileChanges.find(u=>u.newPath===M):void 0;if(j){C(j);return}q(R),ee.current=M},ye=K(R=>e("getBlame",{commitHash:E,filePath:R}),[e,E]);return{selectedHash:i,compareWithHash:l,fromHash:Y,toHash:E,details:c,comparison:g,loadingDetails:f,codeReview:h,selectedFilePath:v,selectedFileStaged:k,fileDiff:P,loadingDiff:Z,fileContent:S,loadingContent:ae,select:q,openFile:he,loadBlame:ye,moveTo:a,click:(R,M)=>{M&&i&&i!==R?r(R):q(i===R&&!l?null:R)},selectFile:C,loadFileContent:se,startReview:()=>ge("codeReviewStart",{},x),toggleReviewedFile:(R,M)=>ge("codeReviewToggleFile",{filePath:R,reviewed:M},x),endReview:()=>ge("codeReviewEnd",{},()=>x(null))}}function Ao(e,t){let n=ke(),{callRepo:i,origin:a,reload:l,applyGlobalSettings:r}=e,[c,d]=p(!1),g=K(async m=>{await t.attempt(async()=>{await n.call("updateGlobalSettings",{patch:m}),r(m)})},[n,t,r]);return{initializing:c,updateGlobalSettings:g,run:async m=>{let f=!1;return t.clear(),await t.attempt(async()=>{try{let b=await i("runGitAction",{origin:a,action:m});f=!0,b?.notice&&t.info(b.notice)}finally{await l()}}),f},initRepo:async()=>{!e.projectId||c||(d(!0),t.clear(),await t.attempt(async()=>{await i("runGitAction",{subRepoRelPath:"",origin:a,action:"init"}),await e.rediscover()}),d(!1))},updateRepoSettings:async m=>{await t.attempt(async()=>{await i("updateRepoSettings",{origin:a,patch:m}),await l()})},exportRepoConfig:async()=>{await t.attempt(async()=>{let m=await i("exportRepoConfig");t.info(`Exported repository config to ${m.filePath}`)})},openPullRequest:async m=>{await t.attempt(async()=>{let f=await i("buildPullRequestUrl",{sourceBranch:m});f.url?window.open(f.url,"_blank","noopener,noreferrer"):t.error("Could not derive a Pull Request URL from the configured remote.")})}}}function Wn(){try{return dt().projectId}catch{return null}}function Fo(e){let t=ke(),n=Wn(),[i,a]=p([]),[l,r]=p(e||n||"");return L(()=>{e||l||t.call("listProjects").then(c=>{let d=Array.isArray(c)?c:[];a(d),d.length>0&&r(d[0].id)}).catch(()=>{})},[e,l,t]),{projects:i,projectId:e||l||n||"",selectProject:r}}var qn=[];function Mo(e){let t=ke(),[n,i]=p([]),[a,l]=p(""),[r,c]=p(null),[d,g]=p(void 0),[m,f]=p(!0),[b,h]=p(null),x=G(0),v=G(`tab-${Math.random().toString(36).slice(2)}`),w=K(async(S={})=>{let I=S.projectId??e;if(!I){f(!1);return}let ae=++x.current,Q=()=>ae!==x.current;S.quiet||(f(!0),h(null));try{let U=await t.call("discoverRepos",{projectId:I});if(Q())return;let A=Array.isArray(U)?U:U?.repos??[];if(i(A),A.length===0){c(null);return}let ee=A.some(Y=>Y.relPath===a),_=S.relPath??(ee?a:A[0].relPath);l(_);let E=await t.call("loadGraph",{projectId:I,subRepoRelPath:_,maxCommits:S.maxCommits??d});if(Q())return;c(E),h(null)}catch(U){if(S.quiet)throw U;Q()||h(ue(U))}finally{Q()||f(!1)}},[e,t,a,d]),k=K(()=>w({relPath:a}),[w,a]);L(()=>{w()},[e]),ct("git-tree:changed",S=>{let I=S;I?.origin&&I.origin===v.current||(!I?.projectId||I.projectId===e)&&k()});let y=G(t);y.current=t;let P=K(async(S,I={})=>await y.current.call(S,{projectId:e,subRepoRelPath:a,...I}),[e,a]),B=r?.globalSettings??qe,Z=d??B.initialLoadCommits,J=B.loadMoreCommits||qe.loadMoreCommits;return{projectId:e,repos:n,relPath:a,graph:r,commits:r?.commits??qn,globalSettings:B,repoSettings:r?.repoSettings??Rt,loading:m,loadError:b,origin:v.current,callRepo:P,reload:k,reloadQuietly:()=>w({relPath:a,quiet:!0}),loadProject:S=>w({projectId:S}),selectRepo:S=>(l(S),w({relPath:S})),rediscover:()=>w(),canLoadMore:!!r?.hasMore&&Z<2e3,pageSize:J,loadMore:()=>{let S=Math.min(2e3,Z+J);return g(S),w({relPath:a,maxCommits:S})},applyGlobalSettings:K(S=>{c(I=>I&&{...I,globalSettings:{...I.globalSettings,...S}})},[])}}function Vn(e,t){return e.loading&&!e.graph?o("div",{className:"gg-empty",children:"Loading Git Tree\u2026"}):e.loadError?s("div",{className:"gg-empty",children:[s("div",{children:["Failed to load Git Tree: ",e.loadError]}),o("button",{type:"button",className:"gg-btn",style:{marginTop:"8px"},onClick:()=>{e.reload()},children:"Retry"})]}):e.repos.length===0?s("div",{className:"gg-empty",style:{gap:"12px"},children:[o("div",{children:"No Git repositories found in this project."}),o("button",{type:"button",className:"gg-btn gg-btn-primary","data-testid":"gg-init-repo-btn",disabled:t.initializing,onClick:()=>{t.initRepo()},children:t.initializing?"Initializing\u2026":"Initialize Git Repository"})]}):e.commits.length===0?o("div",{className:"gg-empty",children:e.graph?.headHash?"No commits match the current branch filters.":"Repository initialized with no commits or uncommitted changes yet."}):null}function Lo({projectId:e,headerActions:t}){let{projects:n,projectId:i,selectProject:a}=Fo(e),{banner:l,notifier:r}=Ft(),c=Mo(i);Ro(c);let{graph:d,commits:g,globalSettings:m,repoSettings:f,callRepo:b}=c,h=Go(b,r,g),x=Po(b),v=Ao(c,r),w=No(b,v.run,r),k=Co(i,b,r),{updateGlobalSettings:y}=v,P=So(m.columnWidths,K(u=>{y({columnWidths:u})},[y])),[B,Z]=p(null),[J,S]=p(null),[I,ae]=p(!1),Q=G(null),U=u=>{let N=Q.current;if(!N)return;let O=Math.max(0,u*Re-N.clientHeight/3);N.scrollTo?.({top:O,behavior:"smooth"})},A=Do(g,u=>{h.moveTo(g[u].hash),U(u)}),ee=d?.headHash??null,_=d?.currentBranch??null,E=d?.currentUpstream??null,Y=d?.remotes??[],se=bt(E,_),C=()=>{let u=g.findIndex(N=>N.hash===ee);u<0||(h.select(ee),U(u))},oe=(u,N)=>{N?h.openFile(u,N):h.select(u);let O=g.findIndex(re=>re.hash===u);O>=0&&U(O)},fe=u=>{let N=h.toHash??"*",O=(h.comparison??h.details)?.fileChanges??[],re=N==="*"&&O.find(le=>le.newPath===u&&le.oldPath!==u);x.open({kind:"history",commitHash:N,filePath:re?re.oldPath:u})},ge=async(u,N)=>{u?await yt(u)?r.info(`${N} copied to clipboard.`):r.error(`Could not copy ${N.toLowerCase()}.`):r.info(`Nothing to copy: ${N} is empty.`)},q=async u=>{S({kind:"tag-details",tagName:u,details:null}),await r.attempt(async()=>{let N=await b("getTagDetails",{tagName:u});S(O=>O?.kind==="tag-details"&&O.tagName===u?{...O,details:N}:O)})},he=()=>{B?Z(null):J?S(null):A.open?A.setOpen(!1):h.selectedHash?h.select(null):x.request&&x.close()},ye=u=>{let N=g.findIndex(re=>re.hash===h.selectedHash),O=Math.max(0,Math.min(g.length-1,N+u));h.select(g[O].hash)},R=u=>{let N={f:()=>A.setOpen(!0),h:C,r:()=>{c.reload()}},O=u.ctrlKey||u.metaKey?N[u.key.toLowerCase()]:void 0;O?(u.preventDefault(),O()):u.key==="Escape"?he():(u.key==="ArrowDown"||u.key==="ArrowUp")&&g.length>0&&(u.preventDefault(),ye(u.key==="ArrowDown"?1:-1))},M=({newPath:u,untracked:N})=>S({kind:"confirm-action",title:N?"Delete Untracked File?":"Discard Changes?",message:N?`This deletes ${u}. It was never committed, so this cannot be undone.`:`This discards the unstaged changes in ${u}. Staged changes are kept. This cannot be undone.`,confirmLabel:N?"Delete File":"Discard Changes",action:{kind:"discard-files",filePaths:[u]}}),z=m.commitDetailsLocation==="inline"&&(g.length===0||g.some(u=>u.hash===h.toHash)),j=h.selectedHash?o(_t,{mode:h.compareWithHash?"comparison":"single",details:h.details,comparison:h.comparison,loading:h.loadingDetails,inline:z,fileViewType:m.fileViewType,compactFolders:m.compactFolders,diffViewMode:m.diffViewMode,dateFormat:m.dateFormat,issueRules:f.issueLinkingRules,codeReview:h.codeReview,selectedFilePath:h.selectedFilePath,selectedFileStaged:h.selectedFileStaged,fileDiff:h.fileDiff,loadingDiff:h.loadingDiff,fileContent:h.fileContent,loadingContent:h.loadingContent,onSelectFile:u=>{h.selectFile(u)},onLoadFileContent:u=>{h.loadFileContent(u)},onMarkResolved:u=>{v.run({kind:"mark-resolved",filePath:u})},staging:{onStage:u=>{v.run({kind:"stage-files",filePaths:u})},onUnstage:u=>{v.run({kind:"unstage-files",filePaths:u})},onDiscard:M},commitBox:o(Ct,{files:h.details?.fileChanges??[],operation:d?.operation??null,canAmend:!!ee,upstream:E,draft:w}),onChangeFileViewType:u=>{y({fileViewType:u})},onToggleCompactFolders:()=>{y({compactFolders:!m.compactFolders})},onChangeDiffViewMode:u=>{y({diffViewMode:u})},onStartCodeReview:()=>{h.startReview()},onToggleReviewedFile:(u,N)=>{h.toggleReviewedFile(u,N)},onEndCodeReview:()=>{h.endReview()},history:{loadBlame:h.loadBlame,onOpenCommit:oe,onShowHistory:fe},onSelectParentHash:u=>oe(u),onAskAgent:u=>{k({commitHash:h.toHash??"*",fromHash:h.fromHash??void 0,filePath:u})},onCopyText:ge,onClose:()=>h.select(null)}):null;return s("div",{className:"gg-root",tabIndex:0,onKeyDown:R,"data-testid":"gg-project-tab",children:[o(Yt,{projects:n,selectedProjectId:i,onSelectProject:u=>{a(u),h.select(null),c.loadProject(u)},repos:c.repos,selectedRepoRelPath:c.relPath,onSelectRepo:u=>{h.select(null),c.selectRepo(u)},branches:d?.branches??[],remoteBranches:d?.remoteBranches??[],repoSettings:f,globalSettings:m,loading:c.loading,findOpen:A.open,headerActions:t,onUpdateRepoSettings:u=>{v.updateRepoSettings(u)},onUpdateGlobalSettings:u=>{y(u)},onFetch:()=>{v.run({kind:"fetch",prune:m.fetchAndPrune,pruneTags:m.fetchAndPruneTags})},onPush:()=>{_&&S({kind:"push-branch",branchName:_})},onPull:_&&se&&E?.behind?()=>S({kind:"pull-branch",branchName:_,remote:se}):void 0,pushCount:se&&se===Y[0]?.name?E?.ahead??0:0,upstream:E,canPush:!!_,onScrollToHead:C,onToggleFind:()=>A.setOpen(u=>!u),onOpenRepoSettings:()=>ae(!0),onRefresh:()=>{c.reload()}}),l&&s("div",{className:`gg-banner ${l.kind==="error"?"gg-banner-error":"gg-banner-info"}`,"data-testid":"gg-banner",children:[o("span",{children:l.text}),o("button",{type:"button",className:"gg-btn gg-btn-icon",onClick:r.clear,children:"\u2715"})]}),o(yo,{state:d?.operation??null,onRunAction:u=>{v.run(u)},onOpenDialog:S,onShowFiles:()=>h.select("*"),onAskAgent:()=>{k({commitHash:"*",topic:"conflicts"})}}),s("div",{className:"gg-workspace",children:[A.open&&o(xo,{query:A.query,matchCount:A.matchCount,activeMatchIndex:A.activeIndex,onChangeQuery:A.changeQuery,onNext:A.next,onPrev:A.previous,onSearchAll:u=>{A.setOpen(!1),x.open({kind:"search",query:u,field:"message"})},onClose:()=>A.setOpen(!1)}),o(Bt,{list:x,selectedHash:h.selectedHash,dateFormat:m.dateFormat,onOpen:u=>oe(u.commit.hash,u.filePath)}),o(Vt,{commits:g,headHash:ee,settings:m,issueRules:f.issueLinkingRules,columns:P,selectedHash:h.selectedHash,compareWithHash:h.compareWithHash,matchingRows:A.matchingRows,inlineDetails:z?j:null,placeholder:Vn(c,v),loadMore:c.canLoadMore?{label:`Load ${c.pageSize} More Commits`,onClick:()=>{c.loadMore()}}:null,scrollRef:Q,onClick:h.click,onOpenMenu:Z,onCheckoutBranch:u=>{v.run({kind:"checkout-branch",branchName:u})}}),!z&&j]}),o(Xt,{target:B,currentBranch:_,hasCommits:g.some(u=>!u.isUncommitted),onClose:()=>Z(null),onRunAction:u=>{v.run(u)},onOpenDialog:S,onOpenPullRequest:u=>{v.openPullRequest(u)},onViewTagDetails:u=>{q(u)},onCopyText:ge,onAskAgent:(u,N)=>{k({commitHash:u,filePath:N})}}),o(wo,{open:I,remotes:Y,repoSettings:f,globalSettings:m,onClose:()=>ae(!1),onRunGitAction:u=>{v.run(u)},onOpenDialog:S,onUpdateRepoSettings:u=>{v.updateRepoSettings(u)},onUpdateGlobalSettings:u=>{y(u)},onExportRepoConfig:()=>{v.exportRepoConfig()}}),o(bo,{dialog:J,remotes:Y,currentBranch:_,onClose:()=>S(null),onRunAction:u=>{v.run(u)}})]})}var Eo="zcc-ext-git-tree-styles";function Kn(){if(typeof document>"u"||document.getElementById(Eo))return;let e=document.createElement("style");e.id=Eo,e.textContent=mt,document.head.appendChild(e)}var jl=lt(e=>{Kn(),e.slots.projectTab({id:"git-tree",label:"Git Tree",icon:"GitBranch",order:40,global:!1,header:"custom",detachable:!0,component:Lo,detachedPlaceholder:et}),e.slots.commandPaletteAction({id:"open-git-tree",title:"Git Tree: View Git Tree",isAvailable:t=>!!t.projectId,run:t=>{t.projectId&&t.toProject(t.projectId,{tabId:"git-tree"})}})});export{jl as default};
