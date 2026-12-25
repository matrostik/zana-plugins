function Ne(){return globalThis.__ZCC_PLUGIN_RUNTIME__??{}}function it(e){throw new Error(`${e} is not available until the host plugin runtime is installed`)}function at(e){return{__zccPluginApp:!0,setup:e}}function fe(){return Ne().useRpc?.()??it("useRpc")}function rt(e,t){Ne().useRealtime?.(e,t)}function st(){return Ne().useZccContext?.()??{projectId:null,threadId:null}}function lt(){return Ne().useZccNavigate?.()??it("useZccNavigate")}var ct=`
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
`;var G=globalThis.__ZCC_HOST_REACT__,ne=G,Ln=G.Children,En=G.Component,Fn=G.Fragment,$n=G.StrictMode,_n=G.Suspense,In=G.cloneElement,Hn=G.createContext,zn=G.createElement,Bn=G.createRef,On=G.forwardRef,jn=G.isValidElement,Un=G.lazy,Wn=G.memo,qn=G.startTransition,J=G.useCallback,Vn=G.useContext,Kn=G.useDebugValue,Xn=G.useDeferredValue,W=G.useEffect,Yn=G.useId,Zn=G.useImperativeHandle,Jn=G.useInsertionEffect,dt=G.useLayoutEffect,ee=G.useMemo,Qn=G.useReducer,A=G.useRef,u=G.useState,ei=G.useSyncExternalStore,ti=G.useTransition,oi=G.version;var gt=["#0085d9","#d9008f","#00d90a","#d98500","#a300d9","#ff0000","#00d9cc","#e138e8","#85d900","#dc5b23","#6f24d6","#ffcc00"];function mt(e,t,n=gt){let i=n.length>0?n:gt,a=new Map;e.forEach((h,b)=>a.set(h.hash,b));let l=new Set;if(t&&a.has(t)){let h=[t],b=0;for(l.add(t);b<h.length;){let v=h[b++],w=a.get(v);if(w!==void 0)for(let R of e[w].parents)l.has(R)||(l.add(R),a.has(R)&&h.push(R))}}let r=[],c=[],d=[],g=0,m=0,p=()=>{let h=i[g%i.length];return g+=1,h},x=h=>{let b=r.findIndex(w=>w===null);if(b>=0)return r[b]=h,b>m&&(m=b),b;let v=r.length;return r.push(h),v>m&&(m=v),v};for(let h=0;h<e.length;h++){let b=e[h],v=[];for(let D=0;D<r.length;D++)r[D]?.targetHash===b.hash&&v.push(D);let w,R;if(v.length>0){w=v[0],R=b.isUncommitted?"#8a94a6":r[w].color;for(let D of v){let H=r[D];d.push({fromRow:H.fromRow,fromLane:H.fromLane,toRow:h,toLane:w,color:H.color,isUncommitted:H.isUncommitted}),r[D]=null}}else R=b.isUncommitted?"#8a94a6":p(),w=x({targetHash:b.hash,color:R,fromRow:h,fromLane:0,isUncommitted:b.isUncommitted}),r[w]=null;c.push({commit:b,row:h,lane:w,color:R,isAncestorOfHead:b.isUncommitted||(t?l.has(b.hash):!0),isMerge:b.parents.length>1}),b.parents.filter(D=>a.has(D)).forEach((D,H)=>{if(H===0)r[w]={targetHash:D,color:b.isUncommitted?p():R,fromRow:h,fromLane:w,isUncommitted:b.isUncommitted};else{let te=r.findIndex(M=>M?.targetHash===D),z=te>=0?r[te].color:p();x({targetHash:D,color:z,fromRow:h,fromLane:w})}})}return{nodes:c,segments:d,maxLane:m}}function pt(e){let{segment:t,rowHeight:n,laneWidth:i,padX:a,style:l,expandedRow:r=-1,detailsHeight:c=0}=e,d=b=>r>=0&&c>0&&b>r?b*n+c+n/2:b*n+n/2,g=a+t.fromLane*i,m=d(t.fromRow),p=a+t.toLane*i,x=d(t.toRow);if(g===p)return`M ${g} ${m} L ${p} ${x}`;if(l==="angular"){let b=m+n*.5;return b>=x?`M ${g} ${m} L ${p} ${x}`:`M ${g} ${m} L ${g} ${b} L ${p} ${x}`}if(t.toRow-t.fromRow<=1){if(r>=0&&c>0&&t.fromRow<=r&&t.toRow>r){let w=m+n,R=m+n*.45,y=w-n*.45;return`M ${g} ${m} C ${g} ${R}, ${p} ${y}, ${p} ${w} L ${p} ${x}`}let b=m+n*.5,v=x-n*.5;return`M ${g} ${m} C ${g} ${b}, ${p} ${v}, ${p} ${x}`}if(t.toLane>t.fromLane){let b=m+n,v=m+n*.45,w=b-n*.45;return`M ${g} ${m} C ${g} ${v}, ${p} ${w}, ${p} ${b} L ${p} ${x}`}else{let b=x-n,v=b+n*.45,w=x-n*.45;return`M ${g} ${m} L ${g} ${b} C ${g} ${v}, ${p} ${w}, ${p} ${x}`}}var _o={":art:":"\u{1F3A8}",":zap:":"\u26A1",":fire:":"\u{1F525}",":bug:":"\u{1F41B}",":ambulance:":"\u{1F691}\uFE0F",":sparkles:":"\u2728",":memo:":"\u{1F4DD}",":rocket:":"\u{1F680}",":lipstick:":"\u{1F484}",":tada:":"\u{1F389}",":white_check_mark:":"\u2705",":lock:":"\u{1F512}\uFE0F",":bookmark:":"\u{1F516}",":rotating_light:":"\u{1F6A8}",":construction:":"\u{1F6A7}",":green_heart:":"\u{1F49A}",":arrow_down:":"\u2B07\uFE0F",":arrow_up:":"\u2B06\uFE0F",":pushpin:":"\u{1F4CC}",":construction_worker:":"\u{1F477}",":chart_with_upwards_trend:":"\u{1F4C8}",":recycle:":"\u267B\uFE0F",":heavy_plus_sign:":"\u2795",":heavy_minus_sign:":"\u2796",":wrench:":"\u{1F527}",":hammer:":"\u{1F528}",":globe_with_meridians:":"\u{1F310}",":pencil2:":"\u270F\uFE0F",":rewind:":"\u23EA\uFE0F",":twisted_rightwards_arrows:":"\u{1F500}",":package:":"\u{1F4E6}\uFE0F",":alien:":"\u{1F47D}\uFE0F",":truck:":"\u{1F69A}",":page_facing_up:":"\u{1F4C4}",":boom:":"\u{1F4A5}",":bento:":"\u{1F371}",":wheelchair:":"\u267F\uFE0F",":bulb:":"\u{1F4A1}",":speech_balloon:":"\u{1F4AC}",":card_file_box:":"\u{1F5C3}\uFE0F",":loud_sound:":"\u{1F50A}",":mute:":"\u{1F507}",":Coffin:":"\u26B0\uFE0F",":test_tube:":"\u{1F9EA}",":necktie:":"\u{1F454}",":stethoscope:":"\u{1FA7A}",":bricks:":"\u{1F9F1}"};function Io(e){return e.replace(/:[a-z0-9_+-]+:/gi,t=>{let n=t.toLowerCase();return _o[n]??t})}function Ho(e){return/^https?:\/\//i.test(e.trim())}var zo=4096,ze=new Map;function Bo(e){if(ze.has(e))return ze.get(e)??null;let t;try{t=new RegExp(e,"g")}catch{t=null}return ze.set(e,t),t}function De(e,t=[]){let n=Io(e),i=[],a=/(`[^`]+`|https?:\/\/[^\s)]+)/g,l=0,r,c=d=>{if(d){if(t.length===0){i.push({kind:"text",text:d});return}if(d.length>zo){i.push({kind:"text",text:d});return}for(let g of t){let m=Bo(g.pattern);if(!m)continue;m.lastIndex=0;let p=0,x,h=[];for(;(x=m.exec(d))!==null;){x.index>p&&h.push({kind:"text",text:d.slice(p,x.index)});let b=g.urlTemplate;if(x.forEach((v,w)=>{v!==void 0&&(b=b.replace(new RegExp(`\\$${w}`,"g"),v))}),Ho(b)?h.push({kind:"link",text:x[0],href:b}):h.push({kind:"text",text:x[0]}),p=x.index+x[0].length,x[0].length===0)break}if(h.length>0){p<d.length&&h.push({kind:"text",text:d.slice(p)}),i.push(...h);return}}i.push({kind:"text",text:d})}};for(;(r=a.exec(n))!==null;){r.index>l&&c(n.slice(l,r.index));let d=r[0];d.startsWith("`")&&d.endsWith("`")?i.push({kind:"code",text:d.slice(1,-1)}):i.push({kind:"link",text:d,href:d}),l=r.index+d.length}return l<n.length&&c(n.slice(l)),i.length>0?i:[{kind:"text",text:n}]}function ut(e,t){if(!e||e.gone||!t)return null;let n=`/${t}`,i=e.name.slice(0,-n.length);return i&&e.name.endsWith(n)?i:null}function ht(e,t){let n={name:"",path:"",kind:"folder",children:[]};for(let a of e){let l=a.newPath.split("/").filter(Boolean),r=n,c="";for(let d=0;d<l.length;d++){let g=l[d];if(c=c?`${c}/${g}`:g,d===l.length-1)r.children.push({name:g,path:a.newPath,kind:"file",children:[],fileChange:a});else{let p=r.children.find(x=>x.kind==="folder"&&x.name===g);p||(p={name:g,path:c,kind:"folder",children:[]},r.children.push(p)),r=p}}}function i(a){return a.map(r=>{if(r.kind==="file")return r;let c={...r,children:i(r.children)};for(;t&&c.children.length===1&&c.children[0].kind==="folder";){let d=c.children[0];c={name:`${c.name}/${d.name}`,path:d.path,kind:"folder",children:d.children}}return c}).sort((r,c)=>r.kind!==c.kind?r.kind==="folder"?-1:1:r.name.localeCompare(c.name))}return i(n.children)}function ft(e){let t=[],n=0,i=e.lines;for(;n<i.length;){let a=i[n];if(a.type==="context"){t.push({leftLineNumber:a.oldLineNumber,leftContent:a.content,leftType:"context",rightLineNumber:a.newLineNumber,rightContent:a.content,rightType:"context"}),n+=1;continue}if(a.type==="meta"){t.push({leftLineNumber:null,leftContent:a.content,leftType:"meta",rightLineNumber:null,rightContent:a.content,rightType:"meta"}),n+=1;continue}let l=[],r=[];for(;n<i.length&&i[n].type==="del";)l.push(i[n]),n+=1;for(;n<i.length&&i[n].type==="add";)r.push(i[n]),n+=1;let c=Math.max(l.length,r.length);for(let d=0;d<c;d++){let g=l[d],m=r[d];t.push({leftLineNumber:g?g.oldLineNumber:null,leftContent:g?g.content:"",leftType:g?"del":"empty",rightLineNumber:m?m.newLineNumber:null,rightContent:m?m.content:"",rightType:m?"add":"empty"})}}return t}function ve(e,t,n=Date.now()){if(!e)return"";let i=new Date(e*1e3);if(t==="iso")return i.toISOString().slice(0,16).replace("T"," ");if(t==="datetime")return i.toLocaleString();let a=Math.max(0,Math.floor((n-e*1e3)/1e3));if(a<60)return"just now";let l=Math.floor(a/60);if(l<60)return`${l}m ago`;let r=Math.floor(l/60);if(r<24)return`${r}h ago`;let c=Math.floor(r/24);if(c<30)return`${c}d ago`;let d=Math.floor(c/30);return d<12?`${d}mo ago`:`${Math.floor(c/365)}y ago`}function Oo(e){if(typeof document>"u")return!1;let t=document.createElement("textarea");t.value=e,t.style.position="fixed",t.style.top="-9999px",t.setAttribute("readonly",""),document.body.appendChild(t);try{return t.select(),document.execCommand("copy")}catch{return!1}finally{document.body.removeChild(t)}}async function bt(e){try{if(navigator.clipboard?.writeText)return await navigator.clipboard.writeText(e),!0}catch{}return Oo(e)}var xt=globalThis.__ZCC_HOST_REACT__,Q=xt.Fragment;function o(e,t,n){return xt.createElement(e,n===void 0?t:{...t,key:n})}var s=o;function jo(e){return!e||e.gone?"Replaces the last commit. Avoid this if you have already pushed it.":e.ahead>0?`Replaces the last commit, which is not in ${e.name} yet.`:`The last commit is already in ${e.name}. After amending it you will have to force-push.`}function vt({files:e,operation:t,canAmend:n,upstream:i,draft:a}){if(t)return o("div",{className:"gg-commit-box","data-testid":"gg-commit-box",children:o("span",{className:"gg-commit-hint",children:t.kind?`A ${t.kind} is in progress. Use Continue above to finish it.`:"Resolve the conflicted files before committing."})});let l=e.filter(x=>x.staged).length,r=l===0&&!a.amend,c=!!a.message.trim()&&!a.committing,d=()=>{c&&a.submit(r)},g=x=>{x.stopPropagation(),x.key==="Enter"&&(x.ctrlKey||x.metaKey)&&(x.preventDefault(),d())},m=new Set(e.map(x=>x.newPath)).size,p=a.amend?"Amend commit":r?`Commit all (${m})`:`Commit ${l} staged`;return s("div",{className:"gg-commit-box","data-testid":"gg-commit-box",children:[o("textarea",{className:"gg-commit-message","aria-label":"Commit message",placeholder:"Commit message (Ctrl+Enter to commit)",rows:3,value:a.message,disabled:a.committing,onChange:x=>a.setMessage(x.target.value),onKeyDown:g}),s("div",{className:"gg-commit-actions",children:[n&&s("label",{children:[o("input",{type:"checkbox",checked:a.amend,disabled:a.committing,onChange:x=>{a.changeAmend(x.target.checked)}})," ","Amend last commit"]}),o("span",{className:"gg-banner-spacer"}),o("button",{type:"button",className:"gg-btn gg-btn-primary",disabled:!c,title:r?"Stages every change, including untracked files, and commits it":void 0,onClick:d,"data-testid":"gg-commit-btn",children:a.committing?"Committing\u2026":p})]}),a.amend&&o("span",{className:"gg-commit-hint",children:jo(i)})]})}var ye={date:125,author:130,commit:74},yt={description:{min:150,max:1200},date:{min:60,max:500},author:{min:60,max:500},commit:{min:50,max:500}};var Uo=["#0085d9","#d9008f","#00d90a","#d98500","#a300d9","#ff0000","#00d9cc","#e138e8","#85d900","#dc5b23","#6f24d6","#ffcc00"],Oe={graphStyle:"rounded",initialLoadCommits:300,loadMoreCommits:100,muteNonAncestors:!1,muteMergeCommits:!0,commitDetailsLocation:"docked",fileViewType:"tree",compactFolders:!0,diffViewMode:"unified",maxDepthOfRepoSearch:2,dateType:"author",dateFormat:"relative",fetchAndPrune:!1,fetchAndPruneTags:!1,signCommits:!1,signTags:!1,useMailmap:!0,autoRefresh:!0,graphColors:Uo,columnWidths:ye},wt={selectedBranches:[],showRemoteBranches:!0,showStashes:!0,showTags:!0,showUncommittedChanges:!0,showUntrackedFiles:!0,onlyFollowFirstParent:!1,commitOrdering:"date",issueLinkingRules:[],pullRequestConfig:{provider:"github",remoteName:"origin",targetBranch:"main"}};function Ct(e,t){return Math.max(t.min,Math.min(t.max,e))}function Te(){let e=A(null);return W(()=>()=>e.current?.(),[]),J((t,n)=>{let{axis:i,startSize:a,edge:l,limits:r,onResize:c,onEnd:d}=n;t.preventDefault(),e.current?.();let g=y=>i==="x"?y.clientX:y.clientY,m=g(t),p=l==="end"?1:-1,x=a,{cursor:h,userSelect:b}=document.body.style;document.body.style.cursor=i==="x"?"col-resize":"row-resize",document.body.style.userSelect="none";let v=y=>{x=Ct(Math.round(a+p*(g(y)-m)),r()),c(x)},w=()=>{window.removeEventListener("mousemove",v),window.removeEventListener("mouseup",R),document.body.style.cursor=h,document.body.style.userSelect=b,e.current=null},R=()=>{w(),d(x)};e.current=w,window.addEventListener("mousemove",v),window.addEventListener("mouseup",R)},[])}var Wo=12,qo=14,kt=e=>({paddingLeft:`${Wo+e*qo}px`});function Rt(e){let{files:t,staging:n}=e;return o("div",{ref:e.listRef,className:"gg-file-list","data-testid":"gg-file-list",children:t.length===0?o("div",{className:"gg-empty gg-pad-12",children:"No file changes in this commit."}):n?o(Vo,{...e,staging:n}):o(St,{...e})})}function Vo({staging:e,...t}){let{conflicted:n,staged:i,unstaged:a}=ee(()=>({conflicted:t.files.filter(c=>c.conflicted),staged:t.files.filter(c=>c.staged),unstaged:t.files.filter(c=>!c.staged&&!c.conflicted)}),[t.files]),l=c=>c.map(d=>d.newPath),r={...t,staging:e};return s(Q,{children:[n.length>0&&o(je,{...r,id:"conflicts",title:"Conflicts",files:n}),o(je,{...r,id:"staged",title:"Staged",files:i,bulkAction:{label:"Unstage all",run:()=>e.onUnstage(l(i))}}),o(je,{...r,id:"unstaged",title:"Changes",files:a,bulkAction:{label:"Stage all",run:()=>e.onStage(l(a))}})]})}function je({id:e,title:t,bulkAction:n,...i}){let{files:a}=i;return s("section",{"data-testid":`gg-files-${e}`,children:[s("div",{className:"gg-file-section-header",children:[s("span",{children:[t," (",a.length,")"]}),n&&a.length>0&&o("button",{type:"button",className:"gg-btn gg-btn-compact-10",onClick:n.run,children:n.label})]}),o(St,{...i})]})}function St(e){return e.fileViewType==="tree"?o(Ko,{...e}):o(Q,{children:e.files.map(t=>o(Tt,{...e,change:t,label:Dt(t),depth:0},Nt(t)))})}var Nt=e=>`${e.newPath}:${e.staged?"staged":"work"}`,Dt=({oldPath:e,newPath:t})=>e!==t?`${e} \u2192 ${t}`:t;function Ko(e){let{files:t,compactFolders:n}=e,[i,a]=u({}),l=ee(()=>ht(t,n),[t,n]),r=(c,d)=>c.map(g=>{if(g.kind==="file"&&g.fileChange){let p=g.fileChange;return o(Tt,{...e,change:p,label:g.name,depth:d},Nt(p))}let m=!!i[g.path];return s(ne.Fragment,{children:[s("div",{className:"gg-folder-row",style:kt(d),onClick:()=>a(p=>({...p,[g.path]:!p[g.path]})),children:[o("span",{children:m?"\u25B8":"\u25BE"}),s("span",{children:["\u{1F4C1} ",g.name]})]}),!m&&r(g.children,d+1)]},`folder:${g.path}`)});return o(Q,{children:r(l,0)})}function Tt({change:e,label:t,depth:n,...i}){let{reviewedFiles:a,onMarkResolved:l,staging:r}=i,c=i.selectedFilePath===e.newPath&&i.selectedFileStaged===e.staged,d=!!a?.has(e.newPath);return s("div",{className:`gg-file-row ${c?"selected":""}`,style:kt(n),onClick:()=>i.onSelectFile(e),"data-testid":`gg-file-row-${e.newPath}`,children:[a&&o("input",{type:"checkbox",checked:d,onClick:g=>g.stopPropagation(),onChange:g=>i.onToggleReviewedFile(e.newPath,g.target.checked),title:"Mark file as reviewed"}),o("span",{className:`gg-file-status gg-file-status-${e.status}`,children:e.conflicted?"!":e.status}),s("span",{className:"gg-file-path",style:{textDecoration:d?"line-through":void 0,opacity:d?.65:1},title:Dt(e),children:[t,e.conflicted&&o("span",{className:"gg-file-conflict",children:"(conflict)"}),!r&&e.staged!==void 0&&s("span",{className:"gg-file-badge",children:["(",e.staged?"staged":"unstaged",")"]})]}),o(Yo,{change:e}),e.conflicted&&l&&o(we,{title:"Stage this file as resolved",onClick:()=>l(e.newPath),children:"Mark resolved"}),r&&!e.conflicted&&o(Xo,{change:e,staging:r}),o(we,{className:"gg-btn-icon",title:"Copy File Path",onClick:()=>i.onCopyText(e.newPath,"File path"),children:"\u{1F4CB}"})]})}function Xo({change:e,staging:t}){return e.staged?o(we,{title:"Leave out of the next commit",onClick:()=>t.onUnstage([e.newPath]),children:"Unstage"}):s(Q,{children:[o(we,{className:"gg-btn-danger",title:e.untracked?"Delete this file":"Undo the unstaged changes",onClick:()=>t.onDiscard(e),children:"Discard\u2026"}),o(we,{title:"Include in the next commit",onClick:()=>t.onStage([e.newPath]),children:"Stage"})]})}function Yo({change:{additions:e,deletions:t}}){return s("span",{className:"gg-file-stat",children:[e!==null&&e>0&&s("span",{className:"gg-stat-add",children:["+",e]}),t!==null&&t>0&&s("span",{className:"gg-stat-del",children:["-",t]})]})}function we({className:e="",title:t,onClick:n,children:i}){return o("button",{type:"button",className:`gg-btn ${e} gg-btn-compact-10`,title:t,onClick:a=>{a.stopPropagation(),n()},children:i})}var Pt="zcc.gitTree.commitDetailsFilesWidth",Gt="zcc.gitTree.commitDetailsFilesHeight",Ue="zcc.gitTree.commitDetailsHeight",We="zcc.gitTree.commitDetailsWidth",qe=200,Pe=100,Zo=260,Jo=320;function At(e){try{if(typeof localStorage>"u")return null;let t=Number(localStorage.getItem(e));return Number.isFinite(t)&&t>0?t:null}catch{return null}}function me(e,t){try{if(typeof localStorage>"u")return;t===null?localStorage.removeItem(e):localStorage.setItem(e,String(t))}catch{}}function Mt(e,t){if(!e.length)return 290;let n=0;for(let i of e){let a=t==="list"?i.oldPath!==i.newPath?`${i.oldPath} \u2192 ${i.newPath}`:i.newPath:i.newPath.split("/").pop()||i.newPath;a.length>n&&(n=a.length)}return Math.max(260,Math.min(650,Math.round(n*7.8+120)))}function Lt({mode:e,details:t,comparison:n,loading:i,inline:a,fileViewType:l,compactFolders:r,diffViewMode:c,dateFormat:d,issueRules:g,codeReview:m,selectedFilePath:p,selectedFileStaged:x,fileDiff:h,loadingDiff:b,fileContent:v,loadingContent:w,onSelectFile:R,onLoadFileContent:y,onMarkResolved:D,staging:H,commitBox:te,onChangeFileViewType:z,onToggleCompactFolders:M,onChangeDiffViewMode:$,onStartCodeReview:oe,onToggleReviewedFile:Y,onEndCodeReview:L,onSelectParentHash:O,onAskAgent:V,onCopyText:F,onClose:K}){let[q,se]=u("diff"),C=A(null),ie=A(null),ae=A(null),de=A(null),S=ee(()=>e==="comparison"?n?.fileChanges??[]:t?.fileChanges??[],[e,t,n]),_=e==="single"&&t?.hash==="*",B=ee(()=>new Set(S.map(k=>k.newPath)).size,[S]),Z=e==="comparison"?`${n?.fromHash??""}..${n?.toHash??""}`:t?.hash??"",[f,T]=u(()=>At(Ue)),[j,ue]=u(()=>At(We)),[ce,To]=u(!1),[Ze,Me]=u(!1),[Le,Je]=u(()=>Mt(S,l)),[Qe,Ee]=u(!1),[Fe,et]=u(()=>{let k=S.length*28+48;return Math.min(260,Math.max(Pe,k))}),tt=A(Z);W(()=>{tt.current!==Z&&(tt.current=Z,Me(!1),Ee(!1))},[Z]);let ke=Te();W(()=>{let k=ae.current;if(!k)return;let P=()=>{k&&k.clientWidth>0&&To(k.clientWidth<=640)};if(P(),window.addEventListener("resize",P),typeof ResizeObserver<"u"){let E=new ResizeObserver(P);return E.observe(k),()=>{window.removeEventListener("resize",P),E.disconnect()}}return()=>window.removeEventListener("resize",P)},[]),dt(()=>{if(S.length===0)return;let k=()=>{let E=de.current,U=ae.current;if(!(!E||!U))if(ce){if(Qe)return;let re=U.clientHeight>0?U.clientHeight:500,_e=Math.floor(re*.5),ge=0,Re=E.querySelectorAll(".gg-file-row, .gg-folder-row");Re.length>0?(Re.forEach(Se=>{ge+=(Se.offsetHeight||26)+2}),ge+=8):ge=S.length*26+8;let Ie=U.querySelector(".gg-commit-box")?.offsetHeight??0,he=Math.max(E.scrollHeight,ge)+48+Ie,xe=he>_e?_e:Math.max(Pe,he),He=Math.max(Pe,Math.min(Math.floor(re*.8),xe));et(He)}else{if(Ze)return;let re=0;E.querySelectorAll(".gg-file-row, .gg-folder-row").forEach(he=>{let xe=he.querySelector(".gg-file-path");if(xe){let He=Math.max(0,xe.scrollWidth-xe.clientWidth),Se=he.offsetWidth+He;Se>re&&(re=Se)}else he.scrollWidth>re&&(re=he.scrollWidth)});let ge=re>0?re+24:0;ge<=0&&(ge=Mt(S,l));let Re=U.clientWidth>0?Math.floor(U.clientWidth*.6):650,Ie=Math.max(qe,Math.min(Math.max(qe,Re),ge));Je(Ie)}};k();let P=requestAnimationFrame(k);return()=>cancelAnimationFrame(P)},[S,l,r,Ze,Qe,ce]);let Po=k=>ke(k,{axis:"y",edge:"end",startSize:Fe,limits:()=>({min:Pe,max:Math.floor((ae.current?.clientHeight||600)*.8)}),onResize:P=>{et(P),Ee(!0)},onEnd:P=>me(Gt,P)}),Go=()=>{Ee(!1),me(Gt,null)},Ao=k=>ke(k,{axis:"x",edge:"end",startSize:Le,limits:()=>{let P=ae.current?.clientWidth;return{min:qe,max:P?Math.floor(P*.75):800}},onResize:P=>{Je(P),Me(!0)},onEnd:P=>me(Pt,P)}),Mo=()=>{Me(!1),me(Pt,null)},ot=(k,P)=>ke(k,{axis:"y",edge:P,startSize:ie.current?.offsetHeight??(f||480),limits:()=>({min:Zo,max:Math.round(window.innerHeight*.88)}),onResize:T,onEnd:E=>me(Ue,E)}),nt=()=>{T(null),me(Ue,null)},Lo=k=>ke(k,{axis:"x",edge:"start",startSize:ie.current?.offsetWidth??(j||500),limits:()=>({min:Jo,max:Math.round(window.innerWidth*.8)}),onResize:ue,onEnd:P=>me(We,P)}),Eo=()=>{ue(null),me(We,null)},Fo=ee(()=>{let k={};return f&&(k.height=`${f}px`,k.maxHeight="88vh"),!a&&j&&(k.width=`${j}px`,k.maxWidth="80%"),Object.keys(k).length>0?k:void 0},[a,f,j]);W(()=>{p&&C.current&&C.current?.scrollIntoView?.({behavior:"smooth",block:"nearest"})},[p]);let $e=ee(()=>new Set(m?.reviewedFiles??[]),[m]),$o=k=>De(k,g).map((E,U)=>E.kind==="code"?o("code",{children:E.text},U):E.kind==="link"&&E.href?o("a",{href:E.href,target:"_blank",rel:"noreferrer",children:E.text},U):o(ne.Fragment,{children:E.text},U));return s("div",{ref:ie,className:`gg-details-pane ${a?"gg-details-inline inline":""}`,style:Fo,"data-testid":"gg-details-pane",children:[o("div",{className:"gg-details-top-resizer",onMouseDown:k=>ot(k,"start"),onDoubleClick:nt,title:"Drag to resize height \xB7 Double-click to reset","data-testid":"gg-details-top-resizer"}),a&&o("div",{className:"gg-details-bottom-resizer",onMouseDown:k=>ot(k,"end"),onDoubleClick:nt,title:"Drag to resize height \xB7 Double-click to reset","data-testid":"gg-details-bottom-resizer"}),!a&&o("div",{className:"gg-details-left-resizer",onMouseDown:Lo,onDoubleClick:Eo,title:"Drag to resize pane width \xB7 Double-click to reset","data-testid":"gg-details-left-resizer"}),s("div",{className:"gg-details-header",children:[o("div",{className:"gg-details-header-title",children:e==="comparison"&&n?s(Q,{children:[o("span",{children:"Comparing"}),o("span",{className:"gg-commit-hash gg-commit-hash-auto",children:n.fromHash.slice(0,7)}),o("span",{children:"\u2194"}),o("span",{className:"gg-commit-hash gg-commit-hash-auto",children:n.toHash.slice(0,7)})]}):t?s(Q,{children:[o("span",{children:_?"Uncommitted Changes":`Commit ${t.abbreviatedHash}`}),t.signature&&s("span",{className:"gg-ref-badge gg-ref-tag",title:t.signature.signer||t.signature.label,children:["\u{1F512} ",t.signature.label]})]}):o("span",{children:"Commit Details"})}),s("div",{className:"gg-flex-row gg-gap-4 gg-flex-shrink-0",children:[o("button",{type:"button",className:"gg-btn gg-btn-primary",onClick:()=>V(p??void 0),title:"Spawn a Zana Agent thread with this commit and diff context","data-testid":"gg-ask-agent-btn",children:"\u2728 Ask Agent"}),m?s("button",{type:"button",className:"gg-btn",onClick:L,title:"End Code Review","data-testid":"gg-end-review-btn",children:["\u2713 End Review (",$e.size,"/",B,")"]}):o("button",{type:"button",className:"gg-btn",onClick:oe,title:"Start Persistent Code Review","data-testid":"gg-start-review-btn",children:"\u{1F441} Code Review"}),o("button",{type:"button",className:"gg-btn gg-btn-icon",onClick:K,title:"Close Details (Esc)","data-testid":"gg-close-details-btn",children:"\u2715"})]})]}),i?o("div",{className:"gg-empty",children:"Loading commit details\u2026"}):s("div",{className:"gg-details-body",children:[e==="single"&&t&&!_&&s("div",{className:"gg-details-meta",children:[s("div",{className:"gg-details-meta-grid",children:[o("span",{className:"gg-details-meta-label",children:"Commit:"}),s("span",{children:[o("code",{children:t.hash})," ",o("button",{type:"button",className:"gg-btn gg-btn-icon gg-btn-compact-10",onClick:()=>F(t.hash,"Commit hash"),children:"Copy"})]}),o("span",{className:"gg-details-meta-label",children:"Parents:"}),o("span",{children:t.parents.length===0?"None (root commit)":t.parents.map((k,P)=>s(ne.Fragment,{children:[P>0&&", ",o("span",{className:"gg-parent-link",onClick:()=>O(k),children:k.slice(0,8)})]},k))}),o("span",{className:"gg-details-meta-label",children:"Author:"}),s("span",{children:[t.authorName," <",t.authorEmail,"> (",ve(t.authorDate,d),")"]}),o("span",{className:"gg-details-meta-label",children:"Committer:"}),s("span",{children:[t.committerName," <",t.committerEmail,"> (",ve(t.commitDate,d),")"]})]}),s("div",{className:"gg-details-message",children:[o("strong",{children:$o(t.subject)}),t.body?`

${t.body}`:""]})]}),s("div",{ref:ae,className:`gg-details-columns ${ce?"stacked":"side-by-side"}`,"data-testid":"gg-details-columns",children:[s("div",{className:"gg-details-col-files",style:ce?{height:`${Fe}px`,flexBasis:`${Fe}px`,width:"100%"}:{width:`${Le}px`,flexBasis:`${Le}px`},children:[s("div",{className:"gg-files-toolbar",children:[s("span",{children:["Changed Files (",B,")",m?` \u2022 Reviewed ${$e.size}/${B}`:""]}),s("div",{className:"gg-flex-row gg-gap-4",children:[o("button",{type:"button",className:`gg-btn gg-btn-compact-11 ${l==="tree"?"gg-btn-active":""}`,onClick:()=>z("tree"),"data-testid":"gg-view-tree-btn",children:"Tree"}),o("button",{type:"button",className:`gg-btn gg-btn-compact-11 ${l==="list"?"gg-btn-active":""}`,onClick:()=>z("list"),"data-testid":"gg-view-list-btn",children:"List"}),l==="tree"&&o("button",{type:"button",className:`gg-btn gg-btn-compact-11 ${r?"gg-btn-active":""}`,onClick:M,title:"Compact single-child folders",children:"Compact"})]})]}),o(Rt,{files:S,fileViewType:l,compactFolders:r,selectedFilePath:p,selectedFileStaged:x,reviewedFiles:m?$e:null,listRef:de,onSelectFile:R,onToggleReviewedFile:Y,onMarkResolved:D,staging:_?H:void 0,onCopyText:F}),_&&te]}),ce?o("div",{className:"gg-details-row-resizer",onMouseDown:Po,onDoubleClick:Go,title:"Drag to resize \xB7 Double-click to auto-split","data-testid":"gg-details-row-resizer"}):o("div",{className:"gg-details-col-resizer",onMouseDown:Ao,onDoubleClick:Mo,title:"Drag to resize column \xB7 Double-click to auto-fit","data-testid":"gg-details-col-resizer"}),o("div",{className:"gg-details-col-diff",children:p?s("div",{className:"gg-diff-viewer","data-testid":"gg-diff-viewer",ref:C,children:[s("div",{className:"gg-diff-toolbar",children:[o("span",{style:{fontFamily:"var(--font-mono, monospace)",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",fontWeight:600},title:p,children:p}),x!==void 0&&o("span",{className:"gg-file-badge","data-testid":"gg-diff-side",children:x?"staged":"unstaged"}),s("div",{className:"gg-flex-row gg-gap-4",children:[o("button",{type:"button",className:`gg-btn gg-btn-pad-8 ${q==="diff"?"gg-btn-active":""}`,onClick:()=>se("diff"),"data-testid":"gg-view-diff-btn",title:"View diff changes",children:"Diff"}),o("button",{type:"button",className:`gg-btn gg-btn-pad-8 ${q==="source"?"gg-btn-active":""}`,onClick:()=>{se("source"),p&&!v&&y?.(p)},"data-testid":"gg-view-source-btn",title:"View full source code",children:"Source Code"}),q==="diff"&&s(Q,{children:[o("button",{type:"button",className:`gg-btn gg-btn-compact-11 ${c==="unified"?"gg-btn-active":""}`,onClick:()=>$("unified"),"data-testid":"gg-diff-unified-btn",children:"Unified"}),o("button",{type:"button",className:`gg-btn gg-btn-compact-11 ${c==="split"?"gg-btn-active":""}`,onClick:()=>$("split"),"data-testid":"gg-diff-split-btn",children:"Split"})]}),o("button",{type:"button",className:"gg-btn gg-btn-icon gg-btn-compact-11",title:q==="source"?"Copy file content":"Copy diff",onClick:()=>F(q==="source"?v?.content??"":h?.rawDiff??"",q==="source"?"Source code":"Diff"),children:"\u{1F4CB}"})]})]}),o("div",{className:"gg-diff-content-scroll",children:q==="source"?w?o("div",{className:"gg-empty gg-pad-16",children:"Loading source code\u2026"}):v?v.isBinary?o("div",{className:"gg-empty gg-pad-16",children:"Binary file \u2014 cannot display text content."}):o("table",{className:"gg-source-table","data-testid":"gg-source-code-table",children:o("tbody",{children:v.content.split(/\r?\n/).map((k,P)=>s("tr",{className:"gg-source-line",children:[o("td",{className:"gg-diff-gutter",children:P+1}),o("td",{className:"gg-diff-code",children:k||" "})]},P))})}):o("div",{className:"gg-empty gg-pad-16",children:"No source code available for this file."}):b?o("div",{className:"gg-empty gg-pad-16",children:"Loading diff\u2026"}):h?h.isBinary?o("div",{className:"gg-empty gg-pad-16",children:"Binary file changed \u2014 inline text diff not available."}):h.hunks.length===0?o("div",{className:"gg-empty gg-pad-16",children:"No textual diff hunks (empty file or mode-only change)."}):c==="unified"?o("table",{className:"gg-diff-table","data-testid":"gg-diff-unified-table",children:o("tbody",{children:h.hunks.map((k,P)=>s(ne.Fragment,{children:[o("tr",{className:"gg-diff-hunk-header",children:o("td",{colSpan:3,className:"gg-diff-code",children:k.header})}),k.lines.map((E,U)=>s("tr",{className:E.type==="add"?"gg-diff-line-add":E.type==="del"?"gg-diff-line-del":"",children:[o("td",{className:"gg-diff-gutter",children:E.oldLineNumber??""}),o("td",{className:"gg-diff-gutter",children:E.newLineNumber??""}),o("td",{className:"gg-diff-code",children:E.type==="add"?`+${E.content}`:E.type==="del"?`-${E.content}`:` ${E.content}`})]},`${P}-${U}`))]},P))})}):o("table",{className:"gg-diff-table","data-testid":"gg-diff-split-table",children:o("tbody",{children:h.hunks.map((k,P)=>{let E=ft(k);return s(ne.Fragment,{children:[o("tr",{className:"gg-diff-hunk-header",children:o("td",{colSpan:4,className:"gg-diff-code",children:k.header})}),E.map((U,re)=>s("tr",{children:[o("td",{className:`gg-diff-gutter ${U.leftType==="del"?"gg-diff-line-del":""}`,children:U.leftLineNumber??""}),o("td",{className:`gg-diff-code gg-diff-half-width ${U.leftType==="del"?"gg-diff-line-del":""}`,children:U.leftContent}),o("td",{className:`gg-diff-gutter ${U.rightType==="add"?"gg-diff-line-add":""}`,children:U.rightLineNumber??""}),o("td",{className:`gg-diff-code gg-diff-half-width ${U.rightType==="add"?"gg-diff-line-add":""}`,children:U.rightContent})]},`${P}-${re}`))]},P)})})}):o("div",{className:"gg-empty gg-pad-16",children:"Select a file to inspect its diff."})})]}):o("div",{className:"gg-empty",style:{height:"100%",display:"flex",alignItems:"center",justifyContent:"center",padding:"24px"},children:"Select a file from the list to inspect changes."})})]})]})]})}var Et=e=>`${e} ${e===1?"commit":"commits"}`;function Ge({name:e,ahead:t,behind:n,gone:i}){return i?`Its upstream ${e} no longer exists`:!t&&!n?`Up to date with ${e}`:`${[t&&`${Et(t)} ahead of`,n&&`${Et(n)} behind`].filter(Boolean).join(" and ")} ${e}`}function Qo({upstream:e}){let{ahead:t,behind:n,gone:i}=e;return!i&&!t&&!n?null:s("span",{className:"gg-ref-upstream","data-testid":"gg-ref-upstream",children:[i&&"upstream gone",!i&&t>0&&s("span",{children:["\u2191",t]}),!i&&n>0&&s("span",{children:["\u2193",n]})]})}function en(e){switch(e.type){case"head":return{className:`gg-ref-head ${e.isHead?"is-current":""}`,icon:e.isHead?"\u25CF":"\u2442",name:e.name,title:e.isHead?`Current branch: ${e.name}`:`Branch: ${e.name} (Double-click to checkout)`};case"remote":{let t=e.remote?`${e.remote}/${e.name}`:e.name;return{className:"gg-ref-remote",icon:"\u2601",name:t,title:`Remote branch: ${t}`}}case"tag":return{className:"gg-ref-tag",icon:"\u{1F3F7}",name:e.name,title:`Tag: ${e.name}`};case"stash":return{className:"gg-ref-stash",icon:"\u{1F4E6}",name:e.name,title:`Stash: ${e.name}`}}}function tn(e,t,n){switch(t.type){case"head":return{kind:"branch",commit:e,ref:t,...n};case"remote":return{kind:"remote-branch",commit:e,ref:t,...n};case"tag":return{kind:"tag",commit:e,ref:t,...n};case"stash":return{kind:"stash",commit:e,selector:t.selector||t.name,...n}}}function Ft({commit:e,gitRef:t,onOpenMenu:n,onCheckoutBranch:i}){let{className:a,icon:l,name:r,title:c}=en(t),{upstream:d}=t;return s("span",{className:`gg-ref-badge ${a}`,title:d?`${c}
${Ge(d)}`:c,onContextMenu:g=>{g.preventDefault(),g.stopPropagation(),n(tn(e,t,{x:g.clientX,y:g.clientY}))},onDoubleClick:g=>{g.stopPropagation(),t.type==="head"&&!t.isHead&&i(t.name)},children:[o("span",{className:"gg-ref-icon",children:l}),o("span",{className:"gg-ref-name",children:r}),d&&o(Qo,{upstream:d})]})}function pe(e,t){return{...e===void 0?{flex:"1 1 0px",minWidth:"150px"}:{width:`${e}px`,minWidth:`${e}px`,maxWidth:`${e}px`,flex:`0 0 ${e}px`},padding:t,boxSizing:"border-box"}}function on({text:e,rules:t}){return De(e,t).map((n,i)=>n.kind==="code"?o("code",{style:{background:"rgba(255,255,255,0.08)",padding:"0 4px",borderRadius:"3px",fontSize:"11px"},children:n.text},i):n.kind==="link"&&n.href?o("a",{href:n.href,target:"_blank",rel:"noreferrer",onClick:a=>a.stopPropagation(),style:{color:"var(--accent-color, #4da3ff)"},children:n.text},i):o(ne.Fragment,{children:n.text},i))}function nn(e,t,n){let{commit:i}=e;return i.isUncommitted?{kind:"uncommitted",commit:i,x:t,y:n}:i.isStash&&i.stashSelector?{kind:"stash",commit:i,selector:i.stashSelector,x:t,y:n}:{kind:"commit",commit:i,x:t,y:n}}function $t({node:e,graphWidth:t,widths:n,settings:i,issueRules:a,isSelected:l,isCompared:r,isMatch:c,onClick:d,onOpenMenu:g,onCheckoutBranch:m}){let{commit:p}=e,x=i.muteNonAncestors&&!e.isAncestorOfHead||i.muteMergeCommits&&e.isMerge,h=i.dateType==="commit"?p.commitDate:p.authorDate,b=["gg-commit-row",l&&"selected",r&&"compared",x&&"muted",c&&"search-match",p.isUncommitted&&"uncommitted"].filter(Boolean).join(" ");return s("div",{className:b,onClick:v=>d(p.hash,v.ctrlKey||v.metaKey),onContextMenu:v=>{v.preventDefault(),g(nn(e,v.clientX,v.clientY))},"data-testid":`gg-commit-row-${p.abbreviatedHash}`,children:[o("div",{className:"gg-graph-spacer",style:pe(t,"0")}),s("div",{className:"gg-commit-desc",style:pe(n.description,"0 8px"),children:[p.refs.map((v,w)=>o(Ft,{commit:p,gitRef:v,onOpenMenu:g,onCheckoutBranch:m},`${v.type}:${v.remote??""}:${v.name}:${w}`)),o("span",{className:"gg-commit-subject",children:o(on,{text:p.subject,rules:a})})]}),o("div",{className:"gg-commit-date",style:pe(n.date,"0 6px"),children:p.isUncommitted?"Working Tree":ve(h,i.dateFormat)}),o("div",{className:"gg-commit-author",style:pe(n.author,"0 6px"),title:p.authorEmail,children:p.authorName}),o("div",{className:"gg-commit-hash",style:{...pe(n.commit,"0 6px"),textAlign:"right"},children:p.abbreviatedHash})]})}var be=28,Ve=14,Ke=14,an=48,_t="var(--bg-primary, #12151a)",It="#ffffff";function Xe(e){return Math.max(an,Ke*2+(e.maxLane+1)*Ve)}function Ht({layout:e,style:t,selectedHash:n,gap:i}){return s("svg",{className:"gg-svg-overlay",width:Xe(e),height:e.nodes.length*be+(i?.height??0),"data-testid":"gg-svg-dag",children:[e.segments.map((a,l)=>o("path",{d:pt({segment:a,rowHeight:be,laneWidth:Ve,padX:Ke,style:t,expandedRow:i?.row,detailsHeight:i?.height}),fill:"none",stroke:a.color,strokeWidth:2,strokeDasharray:a.isUncommitted?"3 3":void 0},l)),e.nodes.map(a=>o(rn,{node:a,isSelected:n===a.commit.hash,offsetY:i&&a.row>i.row?i.height:0},a.commit.hash))]})}function rn(e){let{node:t,isSelected:n,offsetY:i}=e,{commit:a,color:l}=t,r=Ke+t.lane*Ve,c=t.row*be+i+be/2,d={fill:_t,strokeWidth:n?2.5:2},g=n?5.5:4.5;if(a.isUncommitted)return o("circle",{cx:r,cy:c,r:g,stroke:l,strokeDasharray:"2 2",...d});if(a.isStash){let m=n?5:4;return o("rect",{x:r-m,y:c-m,width:m*2,height:m*2,rx:2,stroke:l,...d})}return t.isMerge?s("g",{children:[o("circle",{cx:r,cy:c,r:g,stroke:n?It:l,...d}),o("circle",{cx:r,cy:c,r:2,fill:l})]}):o("circle",{cx:r,cy:c,r:n?5.5:a.isHead?5:4,fill:l,stroke:n||a.isHead?It:_t,strokeWidth:n?2:a.isHead?1.5:1})}var sn=340,ln=12,cn=280;function zt(e){let{commits:t,settings:n,columns:i,selectedHash:a,compareWithHash:l,inlineDetails:r}=e,{scrollRef:c,placeholder:d,loadMore:g}=e,m=A(null),[p,x]=u(sn),h=mn(c,[t,!!d]),b=ee(()=>mt(t,e.headHash,n.graphColors),[t,e.headHash,n.graphColors]),v=Xe(b),w=r?l??a:null,R=w?t.findIndex(D=>D.hash===w):-1,y=R>=0?{row:R,height:p+ln}:null;return s("div",{className:"gg-table-container",children:[o("div",{className:"gg-table-header-scroll",ref:m,children:o(gn,{graphColumnWidth:v,columns:i})}),d||s("div",{className:"gg-table-scroll",ref:c,onScroll:D=>{let{scrollLeft:H}=D.currentTarget;h.setScrollLeft(H),m.current&&(m.current.scrollLeft=H)},children:[s("div",{className:"gg-rows-wrapper",children:[o(Ht,{layout:b,style:n.graphStyle,selectedHash:a,gap:y}),b.nodes.map(D=>s(ne.Fragment,{children:[o($t,{node:D,graphWidth:v,widths:i.widths,settings:n,issueRules:e.issueRules,isSelected:a===D.commit.hash,isCompared:l===D.commit.hash,isMatch:e.matchingRows.has(D.row),onClick:e.onClick,onOpenMenu:e.onOpenMenu,onCheckoutBranch:e.onCheckoutBranch}),w===D.commit.hash&&o(pn,{graphColumnWidth:v,viewport:h,onHeight:x,children:r})]},D.commit.hash))]}),g&&o("div",{className:"gg-load-more-row",children:o("button",{type:"button",className:"gg-btn",onClick:g.onClick,"data-testid":"gg-load-more-btn",children:g.label})})]})]})}var dn=[{name:"description",label:"Description",resetHint:"auto-fit"},{name:"date",label:"Date",resetHint:"reset"},{name:"author",label:"Author",resetHint:"reset"},{name:"commit",label:"Commit",resetHint:"reset"}];function gn(e){let{widths:t,activeColumn:n,descriptionRef:i,startResize:a,resetColumn:l}=e.columns;return s("div",{className:"gg-table-header",children:[o("div",{style:pe(e.graphColumnWidth,"0 0 0 8px"),children:"Graph"}),dn.map(({name:r,label:c,resetHint:d})=>s(ne.Fragment,{children:[o("div",{ref:r==="description"?i:void 0,style:{...pe(t[r],r==="description"?"0 8px":"0 6px"),textAlign:r==="commit"?"right":void 0},children:c}),o("div",{className:`gg-col-resizer ${n===r?"active":""}`,title:`Resize ${c} \xB7 Double-click to ${d}`,"data-testid":`gg-col-resizer-${r}`,onMouseDown:g=>a(g,r),onDoubleClick:()=>l(r)})]},r))]})}function mn(e,t){let[n,i]=u(0),[a,l]=u(0);return W(()=>{let r=e.current;if(r)return Bt(r,()=>{i(r.clientWidth),l(r.scrollLeft)})},t),{width:n,scrollLeft:a,setScrollLeft:l}}function Bt(e,t){if(t(),typeof ResizeObserver>"u")return;let n=new ResizeObserver(t);return n.observe(e),()=>n.disconnect()}function pn(e){let{graphColumnWidth:t,viewport:n,onHeight:i}=e,a=A(null);W(()=>{let c=a.current;if(c)return Bt(c,()=>{c.offsetHeight>0&&i(c.offsetHeight)})},[e.children,i]);let l=Math.max(t,n.scrollLeft)+8,r=n.width>0?Math.max(cn,n.scrollLeft+n.width-l-16):void 0;return o("div",{ref:a,className:"gg-inline-details-wrapper",style:{marginLeft:`${l}px`,width:r!==void 0?`${r}px`:void 0,maxWidth:r!==void 0?`${r}px`:"100%",marginBottom:"8px",boxSizing:"border-box"},children:e.children})}function un({ref:e},t){let n=e.name,i=n!==t.currentBranch;return{header:`Branch: ${n}`,entries:[i&&{label:"Checkout Branch",onSelect:()=>t.onRunAction({kind:"checkout-branch",branchName:n})},{label:"Rename Branch\u2026",onSelect:()=>t.onOpenDialog({kind:"rename-branch",branchName:n})},i&&{label:"Merge into Current Branch\u2026",onSelect:()=>t.onOpenDialog({kind:"merge-branch",branchName:n})},i&&{label:`Rebase Current Branch onto ${n}\u2026`,onSelect:()=>t.onOpenDialog({kind:"rebase-branch",ontoBranch:n})},{label:"Push Branch\u2026",onSelect:()=>t.onOpenDialog({kind:"push-branch",branchName:n})},{label:"Pull into Branch\u2026",onSelect:()=>t.onOpenDialog({kind:"pull-branch",branchName:n})},{label:"Create Pull Request\u2026",onSelect:()=>t.onOpenPullRequest(n)},"separator",{label:"Copy Branch Name",onSelect:()=>t.onCopyText(n,"Branch name")},i&&{label:"Delete Branch\u2026",danger:!0,onSelect:()=>t.onOpenDialog({kind:"delete-branch",branchName:n})}]}}function hn({ref:e},t){let n=e.remote||"origin",i=e.name,a=`${e.remote}/${i}`;return{header:`Remote Branch: ${a}`,entries:[{label:`Checkout Branch (Track ${a})`,onSelect:()=>t.onRunAction({kind:"checkout-branch",branchName:i,createAndTrackFrom:a})},{label:`Fetch into Local Branch (${i})`,onSelect:()=>t.onRunAction({kind:"fetch-into-local-branch",remote:n,remoteBranch:i,localBranch:i,force:!1})},{label:"Merge into Current Branch\u2026",onSelect:()=>t.onOpenDialog({kind:"merge-branch",branchName:a})},"separator",{label:"Copy Remote Branch Name",onSelect:()=>t.onCopyText(a,"Remote branch name")},{label:"Delete Remote Branch\u2026",danger:!0,onSelect:()=>t.onOpenDialog({kind:"confirm-action",title:`Delete Remote Branch ${n}/${i}?`,message:`This deletes the branch on ${n} for everyone who uses that remote.`,confirmLabel:"Delete Remote Branch",action:{kind:"delete-remote-branch",remote:n,branchName:i}})}]}}function fn({ref:e},t){let n=e.name;return{header:`Tag: ${n}`,entries:[{label:"View Tag Details",onSelect:()=>t.onViewTagDetails(n)},{label:"Push Tag to origin",onSelect:()=>t.onRunAction({kind:"push-tag",tagName:n,remote:"origin"})},{label:"Copy Tag Name",onSelect:()=>t.onCopyText(n,"Tag name")},"separator",{label:"Delete Tag\u2026",danger:!0,onSelect:()=>t.onOpenDialog({kind:"confirm-action",title:`Delete Tag ${n}?`,message:"This deletes the local tag. Copies on remotes are kept.",confirmLabel:"Delete Tag",action:{kind:"delete-tag",tagName:n,deleteFromRemote:null}})}]}}function bn({selector:e,commit:t},n){return{header:`Stash: ${e}`,entries:[{label:"Apply Stash",onSelect:()=>n.onRunAction({kind:"stash-apply",selector:e,reinstateIndex:!1})},{label:"Pop Stash",onSelect:()=>n.onRunAction({kind:"stash-pop",selector:e,reinstateIndex:!1})},{label:"Create Branch from Stash\u2026",onSelect:()=>n.onOpenDialog({kind:"stash-branch",selector:e})},"separator",{label:"Drop Stash\u2026",danger:!0,onSelect:()=>n.onOpenDialog({kind:"confirm-action",title:`Drop ${e}?`,message:`This permanently deletes the stashed changes: ${t.subject}`,confirmLabel:"Drop Stash",action:{kind:"stash-drop",selector:e}})}]}}function xn(e){return{header:"Uncommitted Changes",entries:[{label:"Commit All\u2026",onSelect:()=>e.onOpenDialog({kind:"commit-uncommitted"})},{label:"Stash Uncommitted Changes\u2026",disabledReason:e.hasCommits===!1?"Cannot stash: Git requires an initial commit before stashing":void 0,onSelect:()=>e.onOpenDialog({kind:"stash-push"})},{label:"Discard All Changes\u2026",danger:!0,onSelect:()=>e.onOpenDialog({kind:"discard-all"})},{label:"\u2728 Ask Agent to Review Working Tree\u2026",onSelect:()=>e.onAskAgent?.("*")},"separator",{label:"Reset Working Tree (Hard)\u2026",danger:!0,onSelect:()=>e.onOpenDialog({kind:"confirm-action",title:"Reset Working Tree?",message:"This discards every staged and unstaged change to tracked files. Untracked files are kept. This cannot be undone.",confirmLabel:"Reset (Hard)",action:{kind:"reset-uncommitted",mode:"hard"}})},{label:"Clean Untracked Files\u2026",danger:!0,onSelect:()=>e.onOpenDialog({kind:"clean-untracked"})}]}}function vn({commit:e},t){return{header:`Commit: ${e.abbreviatedHash}`,entries:[{label:"Create Branch\u2026",onSelect:()=>t.onOpenDialog({kind:"create-branch",commit:e})},{label:"Add Tag\u2026",onSelect:()=>t.onOpenDialog({kind:"add-tag",commit:e})},{label:"Checkout Commit (Detached HEAD)",onSelect:()=>t.onRunAction({kind:"checkout-commit",commitHash:e.hash})},"separator",{label:"Cherry-Pick Commit\u2026",onSelect:()=>t.onOpenDialog({kind:"cherry-pick",commit:e})},{label:"Revert Commit\u2026",onSelect:()=>t.onOpenDialog({kind:"revert-commit",commit:e})},{label:"Reset Current Branch to Here\u2026",onSelect:()=>t.onOpenDialog({kind:"reset-commit",commit:e,defaultMode:"mixed"})},{label:"Drop Commit\u2026",danger:!0,disabledReason:e.parents.length===0?"Cannot drop the initial (root) commit":void 0,onSelect:()=>t.onOpenDialog({kind:"drop-commit",commit:e})},"separator",{label:"\u2728 Ask Agent about Commit\u2026",onSelect:()=>t.onAskAgent?.(e.hash)},{label:"Copy Commit Hash",onSelect:()=>t.onCopyText(e.hash,"Commit hash")},{label:"Copy Commit Subject",onSelect:()=>t.onCopyText(e.subject,"Commit subject")}]}}function yn(e,t){switch(e.kind){case"branch":return un(e,t);case"remote-branch":return hn(e,t);case"tag":return fn(e,t);case"stash":return bn(e,t);case"uncommitted":return xn(t);case"commit":return vn(e,t)}}function Ot({target:e,onClose:t,...n}){if(!e)return null;let{header:i,entries:a}=yn(e,n),l={left:`${Math.min(e.x,window.innerWidth-220)}px`,top:`${Math.min(e.y,window.innerHeight-320)}px`};return o("div",{className:"gg-context-overlay-fixed",onClick:t,onContextMenu:r=>{r.preventDefault(),t()},children:s("div",{className:"gg-context-menu",style:l,onClick:r=>r.stopPropagation(),"data-testid":"gg-context-menu",children:[o("div",{className:"gg-context-menu-header",children:i}),a.map((r,c)=>r?r==="separator"?o("div",{className:"gg-context-menu-sep"},c):o("button",{type:"button",className:`gg-context-menu-item${r.danger?" danger":""}`,disabled:!!r.disabledReason,title:r.disabledReason,onClick:()=>{t(),r.onSelect()},children:r.label},r.label):null)]})})}function jt(e){let[t,n]=u(!1),[i,a]=u(""),{repos:l,selectedRepoRelPath:r,onSelectRepo:c,branches:d,remoteBranches:g,repoSettings:m,globalSettings:p,onUpdateRepoSettings:x,onUpdateGlobalSettings:h,onFetch:b,onPush:v,onPull:w,pushCount:R,upstream:y,canPush:D,onScrollToHead:H,onToggleFind:te,findOpen:z,onOpenRepoSettings:M,onRefresh:$,projects:oe,selectedProjectId:Y,onSelectProject:L,loading:O,headerActions:V}=e,F=m.selectedBranches,K=F.length===0,q=[...d,...m.showRemoteBranches?g.map(C=>`remotes/${C}`):[]].filter(C=>!i.trim()||C.toLowerCase().includes(i.trim().toLowerCase())),se=C=>{let ie=new Set(F);ie.has(C)?ie.delete(C):ie.add(C),x({selectedBranches:[...ie]})};return s("header",{className:"gg-control-bar git-graph-toolbar",role:"toolbar","aria-label":"Git Tree controls",children:[s("div",{className:"git-graph-toolbar-left",children:[o("span",{className:"git-graph-title",children:"\u2442 Git Tree"}),oe&&oe.length>1&&s("label",{className:"gg-control-project-label",children:[o("span",{className:"gg-control-muted-label",children:"Project:"}),o("select",{"aria-label":"Select project",className:"gg-select git-graph-select",value:Y,onChange:C=>L?.(C.target.value),children:oe.map(C=>o("option",{value:C.id,children:C.name},C.id))})]}),l.length>1&&s("label",{className:"gg-control-project-label",children:[o("span",{className:"gg-control-muted-label",children:"Repo:"}),o("select",{"aria-label":"Select repository",className:"gg-select git-graph-select",value:r,onChange:C=>c(C.target.value),children:l.map(C=>s("option",{value:C.relPath,children:[C.label," ",C.currentBranch?`(${C.currentBranch})`:""]},C.relPath||"root"))})]}),s("div",{style:{position:"relative",zIndex:t?100:1},children:[o("button",{type:"button",className:`gg-btn git-graph-btn ${K?"":"git-graph-btn--active"}`,"aria-label":"Filter branches","aria-expanded":t,onClick:()=>n(C=>!C),"data-testid":"gg-branches-filter-btn",children:s("span",{children:["\u2442 Branches:"," ",K?"Show All":F.length===1?F[0]:`${F.length} selected`," \u25BE"]})}),t&&s(Q,{children:[o("div",{className:"gg-context-overlay-fixed",onClick:()=>n(!1)}),s("div",{className:"gg-popover git-graph-popover",role:"dialog","aria-label":"Branch filter","data-testid":"gg-branches-popover",children:[s("div",{className:"gg-branch-filter-header",children:[o("strong",{className:"gg-font-12",children:"Filter Branches"}),o("button",{type:"button",className:"gg-btn git-graph-btn",onClick:()=>n(!1),children:"Close"})]}),o("input",{type:"search",className:"git-graph-input",placeholder:"Filter branch list...",value:i,onChange:C=>a(C.target.value)}),s("label",{className:"git-graph-checkbox-row",children:[o("input",{type:"checkbox",checked:K,onChange:()=>x({selectedBranches:[]})}),o("span",{children:"Show All Branches"})]}),s("label",{className:"git-graph-checkbox-row",children:[o("input",{type:"checkbox",checked:m.showRemoteBranches,onChange:C=>x({showRemoteBranches:C.target.checked})}),o("span",{children:"Show Remote Branches"})]}),s("label",{className:"git-graph-checkbox-row",children:[o("input",{type:"checkbox",checked:m.showTags,onChange:C=>x({showTags:C.target.checked})}),o("span",{children:"Show Tags"})]}),s("label",{className:"git-graph-checkbox-row",children:[o("input",{type:"checkbox",checked:m.showStashes,onChange:C=>x({showStashes:C.target.checked})}),o("span",{children:"Show Stashes"})]}),s("label",{className:"git-graph-checkbox-row",children:[o("input",{type:"checkbox",checked:m.onlyFollowFirstParent,onChange:C=>x({onlyFollowFirstParent:C.target.checked})}),o("span",{children:"Only Follow First Parent"})]}),o("div",{className:"git-graph-context-sep"}),o("div",{className:"gg-branch-scroll-list",children:q.map(C=>s("label",{className:"git-graph-checkbox-row",children:[o("input",{type:"checkbox",checked:F.includes(C),onChange:()=>se(C)}),o("span",{className:"gg-ellipsis",children:C})]},C))})]})]})]}),s("select",{"aria-label":"Commit ordering",className:"gg-select git-graph-select",value:m.commitOrdering,onChange:C=>x({commitOrdering:C.target.value}),title:"Commit order",children:[o("option",{value:"date",children:"Order: Commit Date"}),o("option",{value:"author-date",children:"Order: Author Date"}),o("option",{value:"topo",children:"Order: Topological"})]}),s("button",{type:"button",className:"gg-btn git-graph-btn",title:"Toggle rounded or angular graph lines",onClick:()=>h({graphStyle:p.graphStyle==="rounded"?"angular":"rounded"}),children:["Style: ",p.graphStyle==="rounded"?"Rounded":"Angular"]}),s("button",{type:"button",className:"gg-btn git-graph-btn",title:"Toggle Commit Details location (Docked split vs Inline row)",onClick:()=>h({commitDetailsLocation:p.commitDetailsLocation==="docked"?"inline":"docked"}),children:["Details: ",p.commitDetailsLocation==="docked"?"Docked":"Inline"]})]}),s("div",{className:"git-graph-toolbar-right",children:[o("button",{type:"button",className:"gg-btn git-graph-btn",onClick:b,disabled:O,title:"Fetch from Remote(s)",children:"\u2B07 Fetch"}),y&&w&&s("button",{type:"button",className:"gg-btn git-graph-btn",onClick:w,disabled:O,title:Ge(y),"data-testid":"gg-pull-btn",children:["\u21E3 Pull ",y.behind]}),s("button",{type:"button",className:"gg-btn git-graph-btn",onClick:v,disabled:O||!D,title:y?Ge(y):"Push current branch to remote",children:["\u2B06 Push",R>0?` ${R}`:""]}),o("button",{type:"button",className:"gg-btn git-graph-btn",onClick:H,title:"Scroll to HEAD (Ctrl/Cmd+H)",children:"\u2316 HEAD"}),o("button",{type:"button",className:`gg-btn git-graph-btn ${z?"git-graph-btn--active active":""}`,onClick:te,title:"Find commits, branches, or tags (Ctrl/Cmd+F)","data-testid":"gg-find-btn",children:"\u{1F50D} Find"}),o("button",{type:"button",className:"gg-btn git-graph-btn",onClick:M,title:"Repository Settings (Remotes, Issue Linking, Pull Requests)","data-testid":"gg-repo-settings-btn",children:"\u2699 Settings"}),s("button",{type:"button",className:"gg-btn git-graph-btn",onClick:$,disabled:O,title:"Refresh Git Tree (Ctrl/Cmd+R)",children:["\u21BB ",O?"Loading\u2026":"Refresh"]}),V]})]})}function Ye({focusWindow:e,bringBack:t}){return o("div",{className:"gg-root","data-testid":"gg-detached-placeholder",children:s("div",{className:"gg-empty",style:{gap:"12px"},children:[o("div",{style:{fontSize:"14px",fontWeight:600},children:"Git Tree is open in its own window"}),s("div",{style:{display:"flex",gap:"8px"},children:[o("button",{type:"button",className:"gg-btn gg-btn-primary",onClick:e,children:"Focus Window"}),o("button",{type:"button",className:"gg-btn",onClick:t,children:"Bring Back Here"})]})]})})}function N({kind:e,host:t,title:n,children:i,submit:a}){let{onClose:l,onRunAction:r}=t;return o("div",{className:"gg-modal-backdrop",onClick:l,children:s("div",{className:"gg-modal",onClick:c=>c.stopPropagation(),"data-testid":`gg-dialog-${e}`,children:[s("div",{className:"gg-modal-header",children:[o("span",{children:n}),o("button",{type:"button",className:"gg-btn gg-btn-icon",onClick:l,children:"\u2715"})]}),o("div",{className:"gg-modal-body",children:i}),s("div",{className:"gg-modal-footer",children:[o("button",{type:"button",className:"gg-btn",onClick:l,children:a?"Cancel":"Close"}),a&&o("button",{type:"button",className:`gg-btn ${a.danger?"gg-btn-danger":"gg-btn-primary"}`,"data-testid":a.testId,disabled:a.disabled,onClick:()=>{r(a.action),l()},children:a.label})]})]})})}function X(e){return s("div",{className:"gg-field",children:[o("label",{className:"gg-field-label",children:e.label}),o("input",{type:"text",className:"gg-input",placeholder:e.placeholder,value:e.value,onChange:t=>e.onChange(t.target.value),autoFocus:e.autoFocus})]})}function I(e){return s("label",{className:"gg-checkbox-row",children:[o("input",{type:"checkbox",checked:e.checked,onChange:t=>e.onChange(t.target.checked)}),o("span",{children:e.label})]})}function Ut({dialog:e,host:t,defaultRemote:n}){let[i,a]=u(""),[l,r]=u(""),[c,d]=u(!0),[g,m]=u(!1);return s(N,{kind:"add-tag",host:t,title:`Add Tag at ${e.commit.abbreviatedHash}`,submit:{label:"Create Tag",disabled:!i.trim(),action:{kind:"create-tag",tagName:i.trim(),commitHash:e.commit.hash,annotated:c,message:l.trim()||i.trim(),pushToRemote:g?n:null}},children:[o(X,{label:"Tag Name",placeholder:"v1.0.0",value:i,onChange:a,autoFocus:!0}),o(I,{label:"Annotated Tag (-a)",checked:c,onChange:d}),c&&o(X,{label:"Tag Message",placeholder:"Release v1.0.0",value:l,onChange:r}),o(I,{label:`Push tag to ${n} immediately`,checked:g,onChange:m})]})}function Ae(e){return e.parents.length>1?1:void 0}function Wt({dialog:e,host:t}){let[n,i]=u(!0),[a,l]=u(!1);return s(N,{kind:"cherry-pick",host:t,title:`Cherry-Pick Commit ${e.commit.abbreviatedHash}`,submit:{label:"Cherry-Pick",action:{kind:"cherry-pick",commitHash:e.commit.hash,parentIndex:Ae(e.commit),recordOrigin:n,noCommit:a}},children:[o(I,{label:"Record origin commit hash in message (-x)",checked:n,onChange:i}),o(I,{label:"Stage changes without committing (--no-commit)",checked:a,onChange:l})]})}function qt({host:e}){let[t,n]=u(!0);return o(N,{kind:"clean-untracked",host:e,title:"Clean Untracked Files",submit:{label:"Clean Files",action:{kind:"clean-untracked",includeDirectories:t}},children:o(I,{label:"Include untracked directories (-d)",checked:t,onChange:n})})}function Vt({host:e}){let[t,n]=u("");return o(N,{kind:"commit-uncommitted",host:e,title:"Commit Uncommitted Changes",submit:{label:"Commit",disabled:!t.trim(),action:{kind:"commit-uncommitted",message:t.trim()}},children:o(X,{label:"Commit Message",placeholder:"Describe your changes",value:t,onChange:n,autoFocus:!0})})}function Kt({dialog:e,host:t}){return o(N,{kind:"confirm-action",host:t,title:e.title,submit:{label:e.confirmLabel,action:e.action,danger:!0,testId:"gg-confirm-action"},children:o("p",{children:e.message})})}function Xt({dialog:e,host:t}){let[n,i]=u(""),[a,l]=u(!0);return s(N,{kind:"create-branch",host:t,title:`Create Branch at ${e.commit.abbreviatedHash}`,submit:{label:"Create Branch",disabled:!n.trim(),action:{kind:"create-branch",branchName:n.trim(),startPoint:e.commit.hash,checkout:a}},children:[o(X,{label:"Branch Name",placeholder:"feature/my-branch",value:n,onChange:i,autoFocus:!0}),o(I,{label:"Check out branch after creation",checked:a,onChange:l})]})}function Yt({dialog:e,host:t}){let[n,i]=u(!1);return o(N,{kind:"delete-branch",host:t,title:`Delete Branch ${e.branchName}`,submit:{label:"Delete Branch",action:{kind:"delete-branch",branchName:e.branchName,force:n}},children:o(I,{label:"Force delete (-D) even if unmerged",checked:n,onChange:i})})}function Zt({host:e}){return o(N,{kind:"discard-all",host:e,title:"Discard All Changes",submit:{label:"Discard All",action:{kind:"discard-all"},danger:!0},children:o("p",{children:"This resets all tracked files to HEAD and deletes all untracked files and directories. This cannot be undone."})})}function Jt({dialog:e,host:t,currentBranch:n}){return o(N,{kind:"drop-commit",host:t,title:`Drop Commit ${e.commit.abbreviatedHash}?`,submit:{label:"Drop Commit",action:{kind:"drop-commit",commitHash:e.commit.hash,branch:n??void 0}},children:s("p",{className:"gg-margin-0 gg-font-12",children:["This will rebase ",o("code",{children:"HEAD"})," onto the parent of"," ",o("code",{children:e.commit.abbreviatedHash}),", removing this commit from the current branch history."]})})}function Qt({dialog:e,host:t}){let[n,i]=u(!1),[a,l]=u(!1);return s(N,{kind:"merge-branch",host:t,title:`Merge ${e.branchName} into Current Branch`,submit:{label:"Merge",action:{kind:"merge",target:e.branchName,noFastForward:n,squash:a,noCommit:!1}},children:[o(I,{label:"Create a new commit even if fast-forward is possible (--no-ff)",checked:n,onChange:i}),o(I,{label:"Squash commits (--squash)",checked:a,onChange:l})]})}function eo({dialog:e,host:t,defaultRemote:n,currentBranch:i}){let[a,l]=u(""),r=a||e.remote||n,[c,d]=u(!1);return s(N,{kind:"pull-branch",host:t,title:`Pull Branch ${e.branchName}`,submit:{label:"Pull",action:{kind:"pull-branch",remote:r.trim(),branchName:e.branchName,noFastForward:!1,squash:!1,rebase:c}},children:[o(X,{label:"Remote",value:r,onChange:l}),e.branchName===i?o(I,{label:"Rebase instead of merge (--rebase)",checked:c,onChange:d}):s("p",{className:"gg-margin-0 gg-font-12",children:[o("code",{children:e.branchName})," is not checked out, so it will only be fast-forwarded. Your current branch is not changed."]})]})}function to({dialog:e,host:t,defaultRemote:n}){let[i,a]=u(""),l=i||n,[r,c]=u(!0),[d,g]=u(!1);return s(N,{kind:"push-branch",host:t,title:`Push Branch ${e.branchName}`,submit:{label:"Push",action:{kind:"push-branch",branchName:e.branchName,remote:l.trim(),setUpstream:r,forceMode:d?"force-with-lease":"none"}},children:[o(X,{label:"Remote",value:l,onChange:a}),o(I,{label:"Set upstream (-u)",checked:r,onChange:c}),o(I,{label:"Force with lease (--force-with-lease)",checked:d,onChange:g})]})}function oo({dialog:e,host:t}){let[n,i]=u(!0);return o(N,{kind:"rebase-branch",host:t,title:`Rebase Current Branch onto ${e.ontoBranch}`,submit:{label:"Rebase",action:{kind:"rebase",onto:e.ontoBranch,autostash:n}},children:o(I,{label:"Auto-stash uncommitted changes before rebase (--autostash)",checked:n,onChange:i})})}function no({dialog:e,host:t}){let[n,i]=u("");return o(N,{kind:"rename-branch",host:t,title:`Rename Branch ${e.branchName}`,submit:{label:"Rename",disabled:!n.trim(),action:{kind:"rename-branch",oldName:e.branchName,newName:n.trim()}},children:o(X,{label:"New Branch Name",placeholder:e.branchName,value:n,onChange:i,autoFocus:!0})})}function io({dialog:e,host:t}){let[n,i]=u(e.defaultMode);return o(N,{kind:"reset-commit",host:t,title:`Reset Current Branch to ${e.commit.abbreviatedHash}`,submit:{label:`Reset (${n})`,action:{kind:"reset-to-commit",commitHash:e.commit.hash,mode:n}},children:s("div",{className:"gg-field",children:[o("label",{className:"gg-field-label",children:"Reset Mode"}),s("select",{className:"gg-select",value:n,onChange:a=>i(a.target.value),children:[o("option",{value:"soft",children:"Soft \u2014 Keep all changes staged"}),o("option",{value:"mixed",children:"Mixed \u2014 Keep working tree, unstage index"}),o("option",{value:"hard",children:"Hard \u2014 Discard all uncommitted changes"})]})]})})}function ao({dialog:e,host:t}){let[n,i]=u(!1);return o(N,{kind:"revert-commit",host:t,title:`Revert Commit ${e.commit.abbreviatedHash}`,submit:{label:"Revert",action:{kind:"revert-commit",commitHash:e.commit.hash,parentIndex:Ae(e.commit),noCommit:n}},children:o(I,{label:"Stage revert changes without committing (--no-commit)",checked:n,onChange:i})})}function ro({dialog:e,host:t}){let[n,i]=u("");return o(N,{kind:"stash-branch",host:t,title:`Create Branch from ${e.selector}`,submit:{label:"Create Branch",disabled:!n.trim(),action:{kind:"stash-branch",selector:e.selector,branchName:n.trim()}},children:o(X,{label:"Branch Name",placeholder:"stash-recovery",value:n,onChange:i,autoFocus:!0})})}function so({host:e}){let[t,n]=u(""),[i,a]=u(!0);return s(N,{kind:"stash-push",host:e,title:"Stash Uncommitted Changes",submit:{label:"Stash Changes",action:{kind:"stash-push",message:t.trim()||void 0,includeUntracked:i}},children:[o(X,{label:"Stash Message (optional)",placeholder:"WIP: feature changes",value:t,onChange:n,autoFocus:!0}),o(I,{label:"Include untracked files (-u)",checked:i,onChange:a})]})}function lo({dialog:e,host:t}){let{details:n}=e;return o(N,{kind:"tag-details",host:t,title:`Tag Details: ${e.tagName}`,children:n?s("div",{className:"gg-details-meta-grid",children:[o("span",{className:"gg-details-meta-label",children:"Name:"}),o("span",{children:n.name}),o("span",{className:"gg-details-meta-label",children:"Type:"}),o("span",{children:n.isAnnotated?"Annotated":"Lightweight"}),o("span",{className:"gg-details-meta-label",children:"Target:"}),o("code",{children:n.hash}),n.taggerName&&s(Q,{children:[o("span",{className:"gg-details-meta-label",children:"Tagger:"}),s("span",{children:[n.taggerName," <",n.taggerEmail,">"]})]}),n.message&&s(Q,{children:[o("span",{className:"gg-details-meta-label",children:"Message:"}),o("span",{children:n.message})]})]}):o("div",{children:"Loading tag details\u2026"})})}var wn={"create-branch":Xt,"rename-branch":no,"delete-branch":Yt,"merge-branch":Qt,"rebase-branch":oo,"push-branch":to,"pull-branch":eo,"cherry-pick":Wt,"revert-commit":ao,"reset-commit":io,"drop-commit":Jt,"add-tag":Ut,"tag-details":lo,"stash-push":so,"commit-uncommitted":Vt,"stash-branch":ro,"clean-untracked":qt,"discard-all":Zt,"confirm-action":Kt};function co({dialog:e,remotes:t,currentBranch:n=null,onClose:i,onRunAction:a}){if(!e)return null;let l=wn[e.kind];return o(l,{dialog:e,host:{onClose:i,onRunAction:a},defaultRemote:t[0]?.name??"origin",currentBranch:n})}function go(e){let{query:t,onChangeQuery:n,matchCount:i,activeMatchIndex:a,onPrev:l,onNext:r,onClose:c}=e;return s("div",{className:"git-graph-find-bar",role:"search","aria-label":"Find in Git Tree","data-testid":"gg-find-widget",children:[o("input",{type:"search",className:"git-graph-input gg-find-input-width","aria-label":"Find commits",placeholder:"Find commit, hash, author, branch, tag...",value:t,autoFocus:!0,onChange:d=>n(d.target.value),onKeyDown:d=>{d.key==="Enter"?(d.preventDefault(),d.shiftKey?l():r()):d.key==="Escape"&&(d.preventDefault(),c())},"data-testid":"gg-find-input"}),o("span",{className:"gg-find-count-badge",children:t.trim()?i>0?`${a+1} / ${i}`:"0 / 0":""}),o("button",{type:"button",className:"git-graph-btn",disabled:i===0,onClick:l,title:"Previous match (Shift+Enter)","data-testid":"gg-find-prev",children:"\u2191"}),o("button",{type:"button",className:"git-graph-btn",disabled:i===0,onClick:r,title:"Next match (Enter)","data-testid":"gg-find-next",children:"\u2193"}),o("button",{type:"button",className:"git-graph-btn",onClick:c,"aria-label":"Close find widget",children:"\u2715"})]})}var mo={merge:"Merge",rebase:"Rebase","cherry-pick":"Cherry-pick",revert:"Revert"};function po(e){let{state:t,onShowFiles:n,onAskAgent:i}=e;if(!t)return null;let{kind:a,conflictedFiles:l}=t,r=l.length;return s("div",{className:"gg-banner gg-banner-operation",role:"status","data-testid":"gg-operation-banner",children:[o("strong",{children:a?`${mo[a]} in progress`:"Unresolved conflicts"}),r>0?s("button",{type:"button",className:"gg-banner-link",title:"Show the uncommitted changes",onClick:n,children:[r," conflicted ",r===1?"file":"files"]}):o("span",{children:"No unresolved conflicts"}),o("span",{className:"gg-banner-spacer"}),r>0&&o("button",{type:"button",className:"gg-btn",onClick:i,children:"\u2728 Ask agent to resolve"}),a&&o(Cn,{...e,operation:a,hasConflicts:r>0})]})}function Cn({operation:e,hasConflicts:t,onRunAction:n,onOpenDialog:i}){let a=mo[e];return s(Q,{children:[o("button",{type:"button",className:"gg-btn gg-btn-primary",disabled:t,title:t?"Mark every conflicted file as resolved first":void 0,onClick:()=>n({kind:"operation-continue",operation:e}),children:"Continue"}),e!=="merge"&&o("button",{type:"button",className:"gg-btn",title:"Leave out the commit that stopped",onClick:()=>i({kind:"confirm-action",title:"Skip This Commit?",message:`The ${e} leaves out the commit it stopped on and discards the changes made while resolving it.`,confirmLabel:"Skip Commit",action:{kind:"operation-skip",operation:e}}),children:"Skip Commit\u2026"}),o("button",{type:"button",className:"gg-btn gg-btn-danger",onClick:()=>i({kind:"confirm-action",title:`Abort ${a}?`,message:`This returns the branch to its state before the ${e} and discards the conflict resolutions made so far.`,confirmLabel:`Abort ${a}`,action:{kind:"operation-abort",operation:e}}),children:"Abort\u2026"})]})}function uo({open:e,remotes:t,repoSettings:n,globalSettings:i,onClose:a,onRunGitAction:l,onOpenDialog:r,onUpdateRepoSettings:c,onUpdateGlobalSettings:d,onExportRepoConfig:g}){let[m,p]=u(""),[x,h]=u(""),[b,v]=u(""),[w,R]=u("");return e?o("div",{className:"gg-modal-backdrop",onClick:a,children:s("div",{className:"gg-modal gg-modal-width-settings",onClick:y=>y.stopPropagation(),"data-testid":"gg-repo-settings-modal",children:[s("div",{className:"gg-modal-header",children:[o("span",{children:"Repository & Graph Settings"}),o("button",{type:"button",className:"gg-btn gg-btn-icon",onClick:a,children:"\u2715"})]}),s("div",{className:"gg-modal-body gg-gap-16",children:[s("div",{className:"gg-field",children:[s("label",{className:"gg-field-label",children:["Git Remotes (",t.length,")"]}),s("div",{className:"gg-flex-col gg-gap-6",children:[t.map(y=>s("div",{className:"gg-remote-card",children:[s("div",{className:"gg-overflow-hidden",children:[o("strong",{children:y.name}),o("div",{className:"gg-font-11 gg-text-secondary gg-ellipsis",children:y.fetchUrl})]}),s("div",{className:"gg-flex-row gg-gap-4 gg-flex-shrink-0",children:[o("button",{type:"button",className:"gg-btn",onClick:()=>l({kind:"remote-prune",name:y.name}),title:"Prune stale remote-tracking branches",children:"Prune"}),o("button",{type:"button",className:"gg-btn",onClick:()=>r({kind:"confirm-action",title:`Remove Remote ${y.name}?`,message:`This removes ${y.name} and its remote-tracking branches from this repository. Nothing is deleted on the server.`,confirmLabel:"Remove Remote",action:{kind:"remote-delete",name:y.name}}),title:"Remove Remote",children:"Delete"})]})]},y.name)),s("div",{className:"gg-flex-row gg-gap-6",children:[o("input",{type:"text",className:"gg-input gg-remote-name-width",placeholder:"upstream",value:m,onChange:y=>p(y.target.value)}),o("input",{type:"text",className:"gg-input gg-flex-1",placeholder:"https://github.com/org/repo.git",value:x,onChange:y=>h(y.target.value)}),o("button",{type:"button",className:"gg-btn gg-btn-primary",disabled:!m.trim()||!x.trim(),onClick:()=>{l({kind:"remote-add",name:m.trim(),url:x.trim(),fetch:!0}),p(""),h("")},children:"Add Remote"})]})]})]}),s("div",{className:"gg-field",children:[o("label",{className:"gg-field-label",children:"Pull Request Creation"}),s("div",{style:{display:"flex",gap:"8px"},children:[s("select",{className:"gg-select",value:n.pullRequestConfig.provider,onChange:y=>c({pullRequestConfig:{...n.pullRequestConfig,provider:y.target.value}}),children:[o("option",{value:"github",children:"GitHub"}),o("option",{value:"gitlab",children:"GitLab"}),o("option",{value:"bitbucket",children:"Bitbucket"}),o("option",{value:"custom",children:"Custom URL Template"})]}),o("input",{type:"text",className:"gg-input",placeholder:"Remote (origin)",value:n.pullRequestConfig.remoteName,onChange:y=>c({pullRequestConfig:{...n.pullRequestConfig,remoteName:y.target.value}})}),o("input",{type:"text",className:"gg-input",placeholder:"Target branch (main)",value:n.pullRequestConfig.targetBranch,onChange:y=>c({pullRequestConfig:{...n.pullRequestConfig,targetBranch:y.target.value}})})]})]}),s("div",{className:"gg-field",children:[s("label",{className:"gg-field-label",children:["Issue Linking Rules (",n.issueLinkingRules.length,")"]}),s("div",{className:"gg-flex-col gg-gap-6",children:[n.issueLinkingRules.map(y=>s("div",{className:"gg-issue-rule-row",children:[s("code",{children:["/",y.pattern,"/ \u2192 ",y.urlTemplate]}),o("button",{type:"button",className:"gg-btn",onClick:()=>c({issueLinkingRules:n.issueLinkingRules.filter(D=>D.id!==y.id)}),children:"Remove"})]},y.id)),s("div",{className:"gg-flex-row gg-gap-6",children:[o("input",{type:"text",className:"gg-input gg-issue-prefix-width",placeholder:"#(\\d+)",value:b,onChange:y=>v(y.target.value)}),o("input",{type:"text",className:"gg-input gg-flex-1",placeholder:"https://github.com/org/repo/issues/$1",value:w,onChange:y=>R(y.target.value)}),o("button",{type:"button",className:"gg-btn",disabled:!b.trim()||!w.trim(),onClick:()=>{let y={id:`rule-${Date.now()}`,pattern:b.trim(),urlTemplate:w.trim()};c({issueLinkingRules:[...n.issueLinkingRules,y]}),v(""),R("")},children:"Add Rule"})]})]})]}),s("div",{className:"gg-field",children:[o("label",{className:"gg-field-label",children:"Graph Display & Muting"}),s("label",{className:"gg-checkbox-row",children:[o("input",{type:"checkbox",checked:i.muteNonAncestors,onChange:y=>d({muteNonAncestors:y.target.checked})}),o("span",{children:"Dim commits that are not ancestors of HEAD"})]}),s("label",{className:"gg-checkbox-row",children:[o("input",{type:"checkbox",checked:i.muteMergeCommits,onChange:y=>d({muteMergeCommits:y.target.checked})}),o("span",{children:"Dim merge commits (commits with >1 parent)"})]}),s("div",{className:"gg-flex-row gg-gap-8 gg-margin-top-6",children:[s("select",{className:"gg-select",value:i.dateFormat,onChange:y=>d({dateFormat:y.target.value}),children:[o("option",{value:"relative",children:"Date Format: Relative"}),o("option",{value:"iso",children:"Date Format: ISO"}),o("option",{value:"datetime",children:"Date Format: Local Date/Time"})]}),s("select",{className:"gg-select",value:i.dateType,onChange:y=>d({dateType:y.target.value}),children:[o("option",{value:"author",children:"Show Author Date"}),o("option",{value:"commit",children:"Show Commit Date"})]})]})]})]}),s("div",{className:"gg-modal-footer",children:[o("button",{type:"button",className:"gg-btn",onClick:g,title:"Write .git-tree.json into the repository root",children:"Export .git-tree.json"}),o("button",{type:"button",className:"gg-btn gg-btn-primary",onClick:a,children:"Done"})]})]})}):null}function kn(){try{return lt()}catch{return null}}function ho(e,t,n){let i=kn();return async a=>{await n.attempt(async()=>{n.info("Preparing agent draft\u2026");let l={...a},{prompt:r,title:c}=await t("draftAgentAboutCommit",l),{commitHash:d,filePath:g}=a;if(i?.openPanelAgent?.({draft:{prompt:r,view:g?`${d}:${g}`:d,...e?{projectId:e}:{}},title:c})){n.info(`Draft opened in side panel: ${c}`);return}let p=await t("askAgentAboutCommit",l);n.info(`Spawned Agent thread: ${p.title}`),i?.toThread?.(p.threadId)})}}function Ce(e){return e instanceof Error?e.message:String(e)}function fo(){let[e,t]=u(null),n=ee(()=>({info:i=>t({kind:"info",text:i}),error:i=>t({kind:"error",text:i}),clear:()=>t(null),async attempt(i,a){try{await i()}catch(l){a?.()||t({kind:"error",text:Ce(l)})}}}),[]);return{banner:e,notifier:n}}var bo=5e3,Rn=10;function xo(e){let{callRepo:t,graph:n,loading:i,globalSettings:a}=e,l=a.autoRefresh&&!i&&!!n?.fingerprint,r=A(e);r.current=e,W(()=>{if(!l)return;let c=!1,d=!1,g=!1,m,p=async()=>{if(c||d||document.hidden)return;d=!0,clearTimeout(m);let h=Date.now();try{let{fingerprint:v}=await t("getFingerprint"),w=r.current.graph?.fingerprint;!c&&v&&v!==w&&await r.current.reloadQuietly(),g=!1}catch(v){g||console.warn(`Git Tree could not check for changes: ${Ce(v)}`),g=!0}if(d=!1,c)return;let b=Date.now()-h;m=setTimeout(p,Math.max(bo,b*Rn))},x=()=>{p()};return m=setTimeout(p,bo),window.addEventListener("focus",x),document.addEventListener("visibilitychange",x),()=>{c=!0,clearTimeout(m),window.removeEventListener("focus",x),document.removeEventListener("visibilitychange",x)}},[l,t])}var Sn=260;function vo(e,t){let[n,i]=u({...ye,...e}),[a,l]=u(null),r=A(n);r.current=n;let c=Te(),d=A(!1),g=A(null);W(()=>{d.current||i({...ye,...e})},[e]);let m=J((x,h)=>{x.stopPropagation(),d.current=!0,l(h),c(x,{axis:"x",edge:"end",startSize:r.current[h]??g.current?.getBoundingClientRect().width??Sn,limits:()=>yt[h],onResize:b=>i(v=>({...v,[h]:b})),onEnd:b=>{d.current=!1,l(null),t({...r.current,[h]:b})}})},[c,t]),p=J(x=>{let{description:h,...b}=r.current,v=x==="description"?b:{...r.current,[x]:ye[x]};i(v),t(v)},[t]);return{widths:n,activeColumn:a,descriptionRef:g,startResize:m,resetColumn:p}}function yo(e,t,n){let[i,a]=u(""),[l,r]=u(!1),[c,d]=u(!1),g=A(""),m=A(e);m.current=e;let p=()=>m.current!==e,x=()=>{a(""),r(!1),g.current=""};return W(x,[e]),{message:i,setMessage:a,amend:l,committing:c,changeAmend:async h=>{if(r(h),!h){i===g.current&&a("");return}i.trim()||await n.attempt(async()=>{let{details:b}=await e("getCommitDetails",{commitHash:"HEAD"});if(p())return;let v=[b.subject,b.body].filter(Boolean).join(`

`);g.current=v,a(w=>w.trim()?w:v)},p)},submit:async h=>{d(!0);let b=await t(h?{kind:"commit-uncommitted",message:i}:{kind:"commit-staged",message:i,amend:l});d(!1),b&&!p()&&x()}}}function Nn(e,t){let n=t.trim().toLowerCase();return n?e.flatMap((i,a)=>[i.hash,i.abbreviatedHash,i.subject,i.authorName,i.authorEmail,...i.refs.map(r=>r.remote?`${r.remote}/${r.name}`:r.name)].join(" ").toLowerCase().includes(n)?[a]:[]):[]}function wo(e,t){let[n,i]=u(!1),[a,l]=u(""),[r,c]=u(0),d=ee(()=>Nn(e,a),[e,a]),g=ee(()=>new Set(d),[d]),m=p=>{if(d.length===0)return;let x=(r+p+d.length)%d.length;c(x),t(d[x])};return{open:n,setOpen:i,query:a,matchCount:d.length,activeIndex:r,matchingRows:g,changeQuery:p=>{l(p),c(0)},next:()=>m(1),previous:()=>m(-1)}}function Co(e,t,n){let[i,a]=u(null),[l,r]=u(null),[c,d]=u(null),[g,m]=u(null),[p,x]=u(!1),[h,b]=u(null),[v,w]=u(null),[R,y]=u(void 0),[D,H]=u(null),[te,z]=u(!1),[M,$]=u(null),[oe,Y]=u(!1),L=A(0),O=A(0),V=A(null),F=l??i,K=l?i:null,q=async(S,_=R,{quiet:B=!1}={})=>{if(!F)return;let Z=++O.current,f=()=>Z!==O.current;B||Y(!0),await t.attempt(async()=>{let T=await e("getFileContent",{commitHash:F,filePath:S,staged:_});f()||$(T)},f),f()||Y(!1)},se=async(S,{quiet:_=!1}={})=>{if(!F)return;let B=++L.current,Z=()=>B!==L.current;w(S.newPath),y(S.staged),_||(z(!0),$(null)),q(S.newPath,S.staged,{quiet:_}),await t.attempt(async()=>{let f=await e("getFileDiff",{commitHash:F,fromHash:K??void 0,filePath:S.newPath,oldPath:S.oldPath!==S.newPath?S.oldPath:void 0,staged:S.staged});Z()||H(f)},Z),Z()||z(!1)},C=async S=>{if(K&&K!==F){let B=await e("compareCommits",{fromHash:K,toHash:F});return S()?[]:(m(B.comparison),d(null),b(B.codeReview),B.comparison.fileChanges)}let _=await e("getCommitDetails",{commitHash:i});return S()?[]:(d(_.details),m(null),b(_.codeReview),_.details.fileChanges)};W(()=>{let S={callRepo:e,selection:`${i}..${l}`},_=V.current?.callRepo===e&&V.current.selection===S.selection;if(V.current=S,_||(L.current+=1,O.current+=1,z(!1),Y(!1),w(null),y(void 0),H(null),$(null)),!i){d(null),m(null),b(null);return}let B=!1,Z=()=>B;return _||x(!0),t.attempt(async()=>{let f=await C(Z);if(B)return;let T=f.filter(ce=>_&&ce.newPath===v),j=T.find(ce=>ce.staged===R),ue=j??T[0]??f[0];ue?se(ue,{quiet:!!j}):_&&de(null)},Z).then(()=>{B||x(!1)}),()=>{B=!0}},[e,i,l,i==="*"||l==="*"?n:null]);let ae=async(S,_,B)=>{i&&await t.attempt(async()=>B(await e(S,{fromHash:K,toHash:F,..._})))},de=J(S=>{a(S),r(null)},[]);return{selectedHash:i,compareWithHash:l,fromHash:K,toHash:F,details:c,comparison:g,loadingDetails:p,codeReview:h,selectedFilePath:v,selectedFileStaged:R,fileDiff:D,loadingDiff:te,fileContent:M,loadingContent:oe,select:de,moveTo:a,click:(S,_)=>{_&&i&&i!==S?r(S):de(i===S&&!l?null:S)},selectFile:se,loadFileContent:q,startReview:()=>ae("codeReviewStart",{},b),toggleReviewedFile:(S,_)=>ae("codeReviewToggleFile",{filePath:S,reviewed:_},b),endReview:()=>ae("codeReviewEnd",{},()=>b(null))}}function ko(e,t){let n=fe(),{callRepo:i,origin:a,reload:l,applyGlobalSettings:r}=e,[c,d]=u(!1),g=J(async m=>{await t.attempt(async()=>{await n.call("updateGlobalSettings",{patch:m}),r(m)})},[n,t,r]);return{initializing:c,updateGlobalSettings:g,run:async m=>{let p=!1;return t.clear(),await t.attempt(async()=>{try{let x=await i("runGitAction",{origin:a,action:m});p=!0,x?.notice&&t.info(x.notice)}finally{await l()}}),p},initRepo:async()=>{!e.projectId||c||(d(!0),t.clear(),await t.attempt(async()=>{await i("runGitAction",{subRepoRelPath:"",origin:a,action:"init"}),await e.rediscover()}),d(!1))},updateRepoSettings:async m=>{await t.attempt(async()=>{await i("updateRepoSettings",{origin:a,patch:m}),await l()})},exportRepoConfig:async()=>{await t.attempt(async()=>{let m=await i("exportRepoConfig");t.info(`Exported repository config to ${m.filePath}`)})},openPullRequest:async m=>{await t.attempt(async()=>{let p=await i("buildPullRequestUrl",{sourceBranch:m});p.url?window.open(p.url,"_blank","noopener,noreferrer"):t.error("Could not derive a Pull Request URL from the configured remote.")})}}}function Dn(){try{return st().projectId}catch{return null}}function Ro(e){let t=fe(),n=Dn(),[i,a]=u([]),[l,r]=u(e||n||"");return W(()=>{e||l||t.call("listProjects").then(c=>{let d=Array.isArray(c)?c:[];a(d),d.length>0&&r(d[0].id)}).catch(()=>{})},[e,l,t]),{projects:i,projectId:e||l||n||"",selectProject:r}}var Tn=[];function So(e){let t=fe(),[n,i]=u([]),[a,l]=u(""),[r,c]=u(null),[d,g]=u(void 0),[m,p]=u(!0),[x,h]=u(null),b=A(0),v=A(`tab-${Math.random().toString(36).slice(2)}`),w=J(async(M={})=>{let $=M.projectId??e;if(!$){p(!1);return}let oe=++b.current,Y=()=>oe!==b.current;M.quiet||(p(!0),h(null));try{let L=await t.call("discoverRepos",{projectId:$});if(Y())return;let O=Array.isArray(L)?L:L?.repos??[];if(i(O),O.length===0){c(null);return}let V=O.some(q=>q.relPath===a),F=M.relPath??(V?a:O[0].relPath);l(F);let K=await t.call("loadGraph",{projectId:$,subRepoRelPath:F,maxCommits:M.maxCommits??d});if(Y())return;c(K),h(null)}catch(L){if(M.quiet)throw L;Y()||h(Ce(L))}finally{Y()||p(!1)}},[e,t,a,d]),R=J(()=>w({relPath:a}),[w,a]);W(()=>{w()},[e]),rt("git-tree:changed",M=>{let $=M;$?.origin&&$.origin===v.current||(!$?.projectId||$.projectId===e)&&R()});let y=A(t);y.current=t;let D=J(async(M,$={})=>await y.current.call(M,{projectId:e,subRepoRelPath:a,...$}),[e,a]),H=r?.globalSettings??Oe,te=d??H.initialLoadCommits,z=H.loadMoreCommits||Oe.loadMoreCommits;return{projectId:e,repos:n,relPath:a,graph:r,commits:r?.commits??Tn,globalSettings:H,repoSettings:r?.repoSettings??wt,loading:m,loadError:x,origin:v.current,callRepo:D,reload:R,reloadQuietly:()=>w({relPath:a,quiet:!0}),loadProject:M=>w({projectId:M}),selectRepo:M=>(l(M),w({relPath:M})),rediscover:()=>w(),canLoadMore:!!r?.hasMore&&te<2e3,pageSize:z,loadMore:()=>{let M=Math.min(2e3,te+z);return g(M),w({relPath:a,maxCommits:M})},applyGlobalSettings:J(M=>{c($=>$&&{...$,globalSettings:{...$.globalSettings,...M}})},[])}}function Pn(e,t){return e.loading&&!e.graph?o("div",{className:"gg-empty",children:"Loading Git Tree\u2026"}):e.loadError?s("div",{className:"gg-empty",children:[s("div",{children:["Failed to load Git Tree: ",e.loadError]}),o("button",{type:"button",className:"gg-btn",style:{marginTop:"8px"},onClick:()=>{e.reload()},children:"Retry"})]}):e.repos.length===0?s("div",{className:"gg-empty",style:{gap:"12px"},children:[o("div",{children:"No Git repositories found in this project."}),o("button",{type:"button",className:"gg-btn gg-btn-primary","data-testid":"gg-init-repo-btn",disabled:t.initializing,onClick:()=>{t.initRepo()},children:t.initializing?"Initializing\u2026":"Initialize Git Repository"})]}):e.commits.length===0?o("div",{className:"gg-empty",children:e.graph?.headHash?"No commits match the current branch filters.":"Repository initialized with no commits or uncommitted changes yet."}):null}function No({projectId:e,headerActions:t}){let{projects:n,projectId:i,selectProject:a}=Ro(e),{banner:l,notifier:r}=fo(),c=So(i);xo(c);let{graph:d,commits:g,globalSettings:m,repoSettings:p,callRepo:x}=c,h=Co(x,r,g),b=ko(c,r),v=yo(x,b.run,r),w=ho(i,x,r),{updateGlobalSettings:R}=b,y=vo(m.columnWidths,J(f=>{R({columnWidths:f})},[R])),[D,H]=u(null),[te,z]=u(null),[M,$]=u(!1),oe=A(null),Y=f=>{let T=oe.current;if(!T)return;let j=Math.max(0,f*be-T.clientHeight/3);T.scrollTo?.({top:j,behavior:"smooth"})},L=wo(g,f=>{h.moveTo(g[f].hash),Y(f)}),O=d?.headHash??null,V=d?.currentBranch??null,F=d?.currentUpstream??null,K=d?.remotes??[],q=ut(F,V),se=()=>{let f=g.findIndex(T=>T.hash===O);f<0||(h.select(O),Y(f))},C=async(f,T)=>{f?await bt(f)?r.info(`${T} copied to clipboard.`):r.error(`Could not copy ${T.toLowerCase()}.`):r.info(`Nothing to copy: ${T} is empty.`)},ie=async f=>{z({kind:"tag-details",tagName:f,details:null}),await r.attempt(async()=>{let T=await x("getTagDetails",{tagName:f});z(j=>j?.kind==="tag-details"&&j.tagName===f?{...j,details:T}:j)})},ae=()=>{D?H(null):te?z(null):L.open?L.setOpen(!1):h.selectedHash&&h.select(null)},de=f=>{let T=g.findIndex(ue=>ue.hash===h.selectedHash),j=Math.max(0,Math.min(g.length-1,T+f));h.select(g[j].hash)},S=f=>{let T={f:()=>L.setOpen(!0),h:se,r:()=>{c.reload()}},j=f.ctrlKey||f.metaKey?T[f.key.toLowerCase()]:void 0;j?(f.preventDefault(),j()):f.key==="Escape"?ae():(f.key==="ArrowDown"||f.key==="ArrowUp")&&g.length>0&&(f.preventDefault(),de(f.key==="ArrowDown"?1:-1))},_=({newPath:f,untracked:T})=>z({kind:"confirm-action",title:T?"Delete Untracked File?":"Discard Changes?",message:T?`This deletes ${f}. It was never committed, so this cannot be undone.`:`This discards the unstaged changes in ${f}. Staged changes are kept. This cannot be undone.`,confirmLabel:T?"Delete File":"Discard Changes",action:{kind:"discard-files",filePaths:[f]}}),B=m.commitDetailsLocation==="inline",Z=h.selectedHash?o(Lt,{mode:h.compareWithHash?"comparison":"single",details:h.details,comparison:h.comparison,loading:h.loadingDetails,inline:B,fileViewType:m.fileViewType,compactFolders:m.compactFolders,diffViewMode:m.diffViewMode,dateFormat:m.dateFormat,issueRules:p.issueLinkingRules,codeReview:h.codeReview,selectedFilePath:h.selectedFilePath,selectedFileStaged:h.selectedFileStaged,fileDiff:h.fileDiff,loadingDiff:h.loadingDiff,fileContent:h.fileContent,loadingContent:h.loadingContent,onSelectFile:f=>{h.selectFile(f)},onLoadFileContent:f=>{h.loadFileContent(f)},onMarkResolved:f=>{b.run({kind:"mark-resolved",filePath:f})},staging:{onStage:f=>{b.run({kind:"stage-files",filePaths:f})},onUnstage:f=>{b.run({kind:"unstage-files",filePaths:f})},onDiscard:_},commitBox:o(vt,{files:h.details?.fileChanges??[],operation:d?.operation??null,canAmend:!!O,upstream:F,draft:v}),onChangeFileViewType:f=>{R({fileViewType:f})},onToggleCompactFolders:()=>{R({compactFolders:!m.compactFolders})},onChangeDiffViewMode:f=>{R({diffViewMode:f})},onStartCodeReview:()=>{h.startReview()},onToggleReviewedFile:(f,T)=>{h.toggleReviewedFile(f,T)},onEndCodeReview:()=>{h.endReview()},onSelectParentHash:f=>{h.select(f);let T=g.findIndex(j=>j.hash===f);T>=0&&Y(T)},onAskAgent:f=>{w({commitHash:h.toHash??"*",fromHash:h.fromHash??void 0,filePath:f})},onCopyText:C,onClose:()=>h.select(null)}):null;return s("div",{className:"gg-root",tabIndex:0,onKeyDown:S,"data-testid":"gg-project-tab",children:[o(jt,{projects:n,selectedProjectId:i,onSelectProject:f=>{a(f),h.select(null),c.loadProject(f)},repos:c.repos,selectedRepoRelPath:c.relPath,onSelectRepo:f=>{h.select(null),c.selectRepo(f)},branches:d?.branches??[],remoteBranches:d?.remoteBranches??[],repoSettings:p,globalSettings:m,loading:c.loading,findOpen:L.open,headerActions:t,onUpdateRepoSettings:f=>{b.updateRepoSettings(f)},onUpdateGlobalSettings:f=>{R(f)},onFetch:()=>{b.run({kind:"fetch",prune:m.fetchAndPrune,pruneTags:m.fetchAndPruneTags})},onPush:()=>{V&&z({kind:"push-branch",branchName:V})},onPull:V&&q&&F?.behind?()=>z({kind:"pull-branch",branchName:V,remote:q}):void 0,pushCount:q&&q===K[0]?.name?F?.ahead??0:0,upstream:F,canPush:!!V,onScrollToHead:se,onToggleFind:()=>L.setOpen(f=>!f),onOpenRepoSettings:()=>$(!0),onRefresh:()=>{c.reload()}}),l&&s("div",{className:`gg-banner ${l.kind==="error"?"gg-banner-error":"gg-banner-info"}`,"data-testid":"gg-banner",children:[o("span",{children:l.text}),o("button",{type:"button",className:"gg-btn gg-btn-icon",onClick:r.clear,children:"\u2715"})]}),o(po,{state:d?.operation??null,onRunAction:f=>{b.run(f)},onOpenDialog:z,onShowFiles:()=>h.select("*"),onAskAgent:()=>{w({commitHash:"*",topic:"conflicts"})}}),s("div",{className:"gg-workspace",children:[L.open&&o(go,{query:L.query,matchCount:L.matchCount,activeMatchIndex:L.activeIndex,onChangeQuery:L.changeQuery,onNext:L.next,onPrev:L.previous,onClose:()=>L.setOpen(!1)}),o(zt,{commits:g,headHash:O,settings:m,issueRules:p.issueLinkingRules,columns:y,selectedHash:h.selectedHash,compareWithHash:h.compareWithHash,matchingRows:L.matchingRows,inlineDetails:B?Z:null,placeholder:Pn(c,b),loadMore:c.canLoadMore?{label:`Load ${c.pageSize} More Commits`,onClick:()=>{c.loadMore()}}:null,scrollRef:oe,onClick:h.click,onOpenMenu:H,onCheckoutBranch:f=>{b.run({kind:"checkout-branch",branchName:f})}}),!B&&Z]}),o(Ot,{target:D,currentBranch:V,hasCommits:g.some(f=>!f.isUncommitted),onClose:()=>H(null),onRunAction:f=>{b.run(f)},onOpenDialog:z,onOpenPullRequest:f=>{b.openPullRequest(f)},onViewTagDetails:f=>{ie(f)},onCopyText:C,onAskAgent:(f,T)=>{w({commitHash:f,filePath:T})}}),o(uo,{open:M,remotes:K,repoSettings:p,globalSettings:m,onClose:()=>$(!1),onRunGitAction:f=>{b.run(f)},onOpenDialog:z,onUpdateRepoSettings:f=>{b.updateRepoSettings(f)},onUpdateGlobalSettings:f=>{R(f)},onExportRepoConfig:()=>{b.exportRepoConfig()}}),o(co,{dialog:te,remotes:K,currentBranch:V,onClose:()=>z(null),onRunAction:f=>{b.run(f)}})]})}var Do="zcc-ext-git-tree-styles";function Gn(){if(typeof document>"u"||document.getElementById(Do))return;let e=document.createElement("style");e.id=Do,e.textContent=ct,document.head.appendChild(e)}var nl=at(e=>{Gn(),e.slots.projectTab({id:"git-tree",label:"Git Tree",icon:"GitBranch",order:40,global:!1,header:"custom",detachable:!0,component:No,detachedPlaceholder:Ye}),e.slots.commandPaletteAction({id:"open-git-tree",title:"Git Tree: View Git Tree",isAvailable:t=>!!t.projectId,run:t=>{t.projectId&&t.toProject(t.projectId,{tabId:"git-tree"})}})});export{nl as default};
