function Se(){return globalThis.__ZCC_PLUGIN_RUNTIME__??{}}function nt(e){throw new Error(`${e} is not available until the host plugin runtime is installed`)}function it(e){return{__zccPluginApp:!0,setup:e}}function he(){return Se().useRpc?.()??nt("useRpc")}function at(e,t){Se().useRealtime?.(e,t)}function rt(){return Se().useZccContext?.()??{projectId:null,threadId:null}}function st(){return Se().useZccNavigate?.()??nt("useZccNavigate")}var lt=`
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
`;var A=globalThis.__ZCC_HOST_REACT__,ee=A,Sn=A.Children,Nn=A.Component,Dn=A.Fragment,Tn=A.StrictMode,Pn=A.Suspense,Gn=A.cloneElement,An=A.createContext,Mn=A.createElement,Ln=A.createRef,En=A.forwardRef,Fn=A.isValidElement,$n=A.lazy,In=A.memo,_n=A.startTransition,K=A.useCallback,Hn=A.useContext,zn=A.useDebugValue,Bn=A.useDeferredValue,U=A.useEffect,On=A.useId,jn=A.useImperativeHandle,Wn=A.useInsertionEffect,ct=A.useLayoutEffect,Z=A.useMemo,Un=A.useReducer,L=A.useRef,h=A.useState,qn=A.useSyncExternalStore,Vn=A.useTransition,Kn=A.version;function Mo(e){if(typeof document>"u")return!1;let t=document.createElement("textarea");t.value=e,t.style.position="fixed",t.style.top="-9999px",t.setAttribute("readonly",""),document.body.appendChild(t);try{return t.select(),document.execCommand("copy")}catch{return!1}finally{document.body.removeChild(t)}}async function dt(e){try{if(navigator.clipboard?.writeText)return await navigator.clipboard.writeText(e),!0}catch{}return Mo(e)}var gt=globalThis.__ZCC_HOST_REACT__,X=gt.Fragment;function o(e,t,n){return gt.createElement(e,n===void 0?t:{...t,key:n})}var s=o;function mt({files:e,operation:t,canAmend:n,draft:i}){if(t)return o("div",{className:"gg-commit-box","data-testid":"gg-commit-box",children:o("span",{className:"gg-commit-hint",children:t.kind?`A ${t.kind} is in progress. Use Continue above to finish it.`:"Resolve the conflicted files before committing."})});let a=e.filter(g=>g.staged).length,l=a===0&&!i.amend,r=!!i.message.trim()&&!i.committing,d=()=>{r&&i.submit(l)},c=g=>{g.stopPropagation(),g.key==="Enter"&&(g.ctrlKey||g.metaKey)&&(g.preventDefault(),d())},u=new Set(e.map(g=>g.newPath)).size,m=i.amend?"Amend commit":l?`Commit all (${u})`:`Commit ${a} staged`;return s("div",{className:"gg-commit-box","data-testid":"gg-commit-box",children:[o("textarea",{className:"gg-commit-message","aria-label":"Commit message",placeholder:"Commit message (Ctrl+Enter to commit)",rows:3,value:i.message,disabled:i.committing,onChange:g=>i.setMessage(g.target.value),onKeyDown:c}),s("div",{className:"gg-commit-actions",children:[n&&s("label",{children:[o("input",{type:"checkbox",checked:i.amend,disabled:i.committing,onChange:g=>{i.changeAmend(g.target.checked)}})," ","Amend last commit"]}),o("span",{className:"gg-banner-spacer"}),o("button",{type:"button",className:"gg-btn gg-btn-primary",disabled:!r,title:l?"Stages every change, including untracked files, and commits it":void 0,onClick:d,"data-testid":"gg-commit-btn",children:i.committing?"Committing\u2026":m})]}),i.amend&&o("span",{className:"gg-commit-hint",children:"Replaces the last commit. Avoid this if you have already pushed it."})]})}var pt=["#0085d9","#d9008f","#00d90a","#d98500","#a300d9","#ff0000","#00d9cc","#e138e8","#85d900","#dc5b23","#6f24d6","#ffcc00"];function ut(e,t,n=pt){let i=n.length>0?n:pt,a=new Map;e.forEach((f,b)=>a.set(f.hash,b));let l=new Set;if(t&&a.has(t)){let f=[t],b=0;for(l.add(t);b<f.length;){let v=f[b++],w=a.get(v);if(w!==void 0)for(let S of e[w].parents)l.has(S)||(l.add(S),a.has(S)&&f.push(S))}}let r=[],d=[],c=[],u=0,m=0,g=()=>{let f=i[u%i.length];return u+=1,f},x=f=>{let b=r.findIndex(w=>w===null);if(b>=0)return r[b]=f,b>m&&(m=b),b;let v=r.length;return r.push(f),v>m&&(m=v),v};for(let f=0;f<e.length;f++){let b=e[f],v=[];for(let T=0;T<r.length;T++)r[T]?.targetHash===b.hash&&v.push(T);let w,S;if(v.length>0){w=v[0],S=b.isUncommitted?"#8a94a6":r[w].color;for(let T of v){let H=r[T];c.push({fromRow:H.fromRow,fromLane:H.fromLane,toRow:f,toLane:w,color:H.color,isUncommitted:H.isUncommitted}),r[T]=null}}else S=b.isUncommitted?"#8a94a6":g(),w=x({targetHash:b.hash,color:S,fromRow:f,fromLane:0,isUncommitted:b.isUncommitted}),r[w]=null;d.push({commit:b,row:f,lane:w,color:S,isAncestorOfHead:b.isUncommitted||(t?l.has(b.hash):!0),isMerge:b.parents.length>1}),b.parents.filter(T=>a.has(T)).forEach((T,H)=>{if(H===0)r[w]={targetHash:T,color:b.isUncommitted?g():S,fromRow:f,fromLane:w,isUncommitted:b.isUncommitted};else{let J=r.findIndex(E=>E?.targetHash===T),_=J>=0?r[J].color:g();x({targetHash:T,color:_,fromRow:f,fromLane:w})}})}return{nodes:d,segments:c,maxLane:m}}function ht(e){let{segment:t,rowHeight:n,laneWidth:i,padX:a,style:l,expandedRow:r=-1,detailsHeight:d=0}=e,c=b=>r>=0&&d>0&&b>r?b*n+d+n/2:b*n+n/2,u=a+t.fromLane*i,m=c(t.fromRow),g=a+t.toLane*i,x=c(t.toRow);if(u===g)return`M ${u} ${m} L ${g} ${x}`;if(l==="angular"){let b=m+n*.5;return b>=x?`M ${u} ${m} L ${g} ${x}`:`M ${u} ${m} L ${u} ${b} L ${g} ${x}`}if(t.toRow-t.fromRow<=1){if(r>=0&&d>0&&t.fromRow<=r&&t.toRow>r){let w=m+n,S=m+n*.45,y=w-n*.45;return`M ${u} ${m} C ${u} ${S}, ${g} ${y}, ${g} ${w} L ${g} ${x}`}let b=m+n*.5,v=x-n*.5;return`M ${u} ${m} C ${u} ${b}, ${g} ${v}, ${g} ${x}`}if(t.toLane>t.fromLane){let b=m+n,v=m+n*.45,w=b-n*.45;return`M ${u} ${m} C ${u} ${v}, ${g} ${w}, ${g} ${b} L ${g} ${x}`}else{let b=x-n,v=b+n*.45,w=x-n*.45;return`M ${u} ${m} L ${u} ${b} C ${u} ${v}, ${g} ${w}, ${g} ${x}`}}var Lo={":art:":"\u{1F3A8}",":zap:":"\u26A1",":fire:":"\u{1F525}",":bug:":"\u{1F41B}",":ambulance:":"\u{1F691}\uFE0F",":sparkles:":"\u2728",":memo:":"\u{1F4DD}",":rocket:":"\u{1F680}",":lipstick:":"\u{1F484}",":tada:":"\u{1F389}",":white_check_mark:":"\u2705",":lock:":"\u{1F512}\uFE0F",":bookmark:":"\u{1F516}",":rotating_light:":"\u{1F6A8}",":construction:":"\u{1F6A7}",":green_heart:":"\u{1F49A}",":arrow_down:":"\u2B07\uFE0F",":arrow_up:":"\u2B06\uFE0F",":pushpin:":"\u{1F4CC}",":construction_worker:":"\u{1F477}",":chart_with_upwards_trend:":"\u{1F4C8}",":recycle:":"\u267B\uFE0F",":heavy_plus_sign:":"\u2795",":heavy_minus_sign:":"\u2796",":wrench:":"\u{1F527}",":hammer:":"\u{1F528}",":globe_with_meridians:":"\u{1F310}",":pencil2:":"\u270F\uFE0F",":rewind:":"\u23EA\uFE0F",":twisted_rightwards_arrows:":"\u{1F500}",":package:":"\u{1F4E6}\uFE0F",":alien:":"\u{1F47D}\uFE0F",":truck:":"\u{1F69A}",":page_facing_up:":"\u{1F4C4}",":boom:":"\u{1F4A5}",":bento:":"\u{1F371}",":wheelchair:":"\u267F\uFE0F",":bulb:":"\u{1F4A1}",":speech_balloon:":"\u{1F4AC}",":card_file_box:":"\u{1F5C3}\uFE0F",":loud_sound:":"\u{1F50A}",":mute:":"\u{1F507}",":Coffin:":"\u26B0\uFE0F",":test_tube:":"\u{1F9EA}",":necktie:":"\u{1F454}",":stethoscope:":"\u{1FA7A}",":bricks:":"\u{1F9F1}"};function Eo(e){return e.replace(/:[a-z0-9_+-]+:/gi,t=>{let n=t.toLowerCase();return Lo[n]??t})}function Fo(e){return/^https?:\/\//i.test(e.trim())}var $o=4096,_e=new Map;function Io(e){if(_e.has(e))return _e.get(e)??null;let t;try{t=new RegExp(e,"g")}catch{t=null}return _e.set(e,t),t}function Ne(e,t=[]){let n=Eo(e),i=[],a=/(`[^`]+`|https?:\/\/[^\s)]+)/g,l=0,r,d=c=>{if(c){if(t.length===0){i.push({kind:"text",text:c});return}if(c.length>$o){i.push({kind:"text",text:c});return}for(let u of t){let m=Io(u.pattern);if(!m)continue;m.lastIndex=0;let g=0,x,f=[];for(;(x=m.exec(c))!==null;){x.index>g&&f.push({kind:"text",text:c.slice(g,x.index)});let b=u.urlTemplate;if(x.forEach((v,w)=>{v!==void 0&&(b=b.replace(new RegExp(`\\$${w}`,"g"),v))}),Fo(b)?f.push({kind:"link",text:x[0],href:b}):f.push({kind:"text",text:x[0]}),g=x.index+x[0].length,x[0].length===0)break}if(f.length>0){g<c.length&&f.push({kind:"text",text:c.slice(g)}),i.push(...f);return}}i.push({kind:"text",text:c})}};for(;(r=a.exec(n))!==null;){r.index>l&&d(n.slice(l,r.index));let c=r[0];c.startsWith("`")&&c.endsWith("`")?i.push({kind:"code",text:c.slice(1,-1)}):i.push({kind:"link",text:c,href:c}),l=r.index+c.length}return l<n.length&&d(n.slice(l)),i.length>0?i:[{kind:"text",text:n}]}function ft(e,t){let n={name:"",path:"",kind:"folder",children:[]};for(let a of e){let l=a.newPath.split("/").filter(Boolean),r=n,d="";for(let c=0;c<l.length;c++){let u=l[c];if(d=d?`${d}/${u}`:u,c===l.length-1)r.children.push({name:u,path:a.newPath,kind:"file",children:[],fileChange:a});else{let g=r.children.find(x=>x.kind==="folder"&&x.name===u);g||(g={name:u,path:d,kind:"folder",children:[]},r.children.push(g)),r=g}}}function i(a){return a.map(r=>{if(r.kind==="file")return r;let d={...r,children:i(r.children)};for(;t&&d.children.length===1&&d.children[0].kind==="folder";){let c=d.children[0];d={name:`${d.name}/${c.name}`,path:c.path,kind:"folder",children:c.children}}return d}).sort((r,d)=>r.kind!==d.kind?r.kind==="folder"?-1:1:r.name.localeCompare(d.name))}return i(n.children)}function bt(e){let t=[],n=0,i=e.lines;for(;n<i.length;){let a=i[n];if(a.type==="context"){t.push({leftLineNumber:a.oldLineNumber,leftContent:a.content,leftType:"context",rightLineNumber:a.newLineNumber,rightContent:a.content,rightType:"context"}),n+=1;continue}if(a.type==="meta"){t.push({leftLineNumber:null,leftContent:a.content,leftType:"meta",rightLineNumber:null,rightContent:a.content,rightType:"meta"}),n+=1;continue}let l=[],r=[];for(;n<i.length&&i[n].type==="del";)l.push(i[n]),n+=1;for(;n<i.length&&i[n].type==="add";)r.push(i[n]),n+=1;let d=Math.max(l.length,r.length);for(let c=0;c<d;c++){let u=l[c],m=r[c];t.push({leftLineNumber:u?u.oldLineNumber:null,leftContent:u?u.content:"",leftType:u?"del":"empty",rightLineNumber:m?m.newLineNumber:null,rightContent:m?m.content:"",rightType:m?"add":"empty"})}}return t}function ve(e,t,n=Date.now()){if(!e)return"";let i=new Date(e*1e3);if(t==="iso")return i.toISOString().slice(0,16).replace("T"," ");if(t==="datetime")return i.toLocaleString();let a=Math.max(0,Math.floor((n-e*1e3)/1e3));if(a<60)return"just now";let l=Math.floor(a/60);if(l<60)return`${l}m ago`;let r=Math.floor(l/60);if(r<24)return`${r}h ago`;let d=Math.floor(r/24);if(d<30)return`${d}d ago`;let c=Math.floor(d/30);return c<12?`${c}mo ago`:`${Math.floor(d/365)}y ago`}var ye={date:125,author:130,commit:74},xt={description:{min:150,max:1200},date:{min:60,max:500},author:{min:60,max:500},commit:{min:50,max:500}};var _o=["#0085d9","#d9008f","#00d90a","#d98500","#a300d9","#ff0000","#00d9cc","#e138e8","#85d900","#dc5b23","#6f24d6","#ffcc00"],ze={graphStyle:"rounded",initialLoadCommits:300,loadMoreCommits:100,muteNonAncestors:!1,muteMergeCommits:!0,commitDetailsLocation:"docked",fileViewType:"tree",compactFolders:!0,diffViewMode:"unified",maxDepthOfRepoSearch:2,dateType:"author",dateFormat:"relative",fetchAndPrune:!1,fetchAndPruneTags:!1,signCommits:!1,signTags:!1,useMailmap:!0,graphColors:_o,columnWidths:ye},vt={selectedBranches:[],showRemoteBranches:!0,showStashes:!0,showTags:!0,showUncommittedChanges:!0,showUntrackedFiles:!0,onlyFollowFirstParent:!1,commitOrdering:"date",issueLinkingRules:[],pullRequestConfig:{provider:"github",remoteName:"origin",targetBranch:"main"}};function yt(e,t){return Math.max(t.min,Math.min(t.max,e))}function De(){let e=L(null);return U(()=>()=>e.current?.(),[]),K((t,n)=>{let{axis:i,startSize:a,edge:l,limits:r,onResize:d,onEnd:c}=n;t.preventDefault(),e.current?.();let u=y=>i==="x"?y.clientX:y.clientY,m=u(t),g=l==="end"?1:-1,x=a,{cursor:f,userSelect:b}=document.body.style;document.body.style.cursor=i==="x"?"col-resize":"row-resize",document.body.style.userSelect="none";let v=y=>{x=yt(Math.round(a+g*(u(y)-m)),r()),d(x)},w=()=>{window.removeEventListener("mousemove",v),window.removeEventListener("mouseup",S),document.body.style.cursor=f,document.body.style.userSelect=b,e.current=null},S=()=>{w(),c(x)};e.current=w,window.addEventListener("mousemove",v),window.addEventListener("mouseup",S)},[])}var Ho=12,zo=14,wt=e=>({paddingLeft:`${Ho+e*zo}px`});function Ct(e){let{files:t,staging:n}=e;return o("div",{ref:e.listRef,className:"gg-file-list","data-testid":"gg-file-list",children:t.length===0?o("div",{className:"gg-empty gg-pad-12",children:"No file changes in this commit."}):n?o(Bo,{...e,staging:n}):o(kt,{...e})})}function Bo({staging:e,...t}){let{conflicted:n,staged:i,unstaged:a}=Z(()=>({conflicted:t.files.filter(d=>d.conflicted),staged:t.files.filter(d=>d.staged),unstaged:t.files.filter(d=>!d.staged&&!d.conflicted)}),[t.files]),l=d=>d.map(c=>c.newPath),r={...t,staging:e};return s(X,{children:[n.length>0&&o(Be,{...r,id:"conflicts",title:"Conflicts",files:n}),o(Be,{...r,id:"staged",title:"Staged",files:i,bulkAction:{label:"Unstage all",run:()=>e.onUnstage(l(i))}}),o(Be,{...r,id:"unstaged",title:"Changes",files:a,bulkAction:{label:"Stage all",run:()=>e.onStage(l(a))}})]})}function Be({id:e,title:t,bulkAction:n,...i}){let{files:a}=i;return s("section",{"data-testid":`gg-files-${e}`,children:[s("div",{className:"gg-file-section-header",children:[s("span",{children:[t," (",a.length,")"]}),n&&a.length>0&&o("button",{type:"button",className:"gg-btn gg-btn-compact-10",onClick:n.run,children:n.label})]}),o(kt,{...i})]})}function kt(e){return e.fileViewType==="tree"?o(Oo,{...e}):o(X,{children:e.files.map(t=>o(Nt,{...e,change:t,label:St(t),depth:0},Rt(t)))})}var Rt=e=>`${e.newPath}:${e.staged?"staged":"work"}`,St=({oldPath:e,newPath:t})=>e!==t?`${e} \u2192 ${t}`:t;function Oo(e){let{files:t,compactFolders:n}=e,[i,a]=h({}),l=Z(()=>ft(t,n),[t,n]),r=(d,c)=>d.map(u=>{if(u.kind==="file"&&u.fileChange){let g=u.fileChange;return o(Nt,{...e,change:g,label:u.name,depth:c},Rt(g))}let m=!!i[u.path];return s(ee.Fragment,{children:[s("div",{className:"gg-folder-row",style:wt(c),onClick:()=>a(g=>({...g,[u.path]:!g[u.path]})),children:[o("span",{children:m?"\u25B8":"\u25BE"}),s("span",{children:["\u{1F4C1} ",u.name]})]}),!m&&r(u.children,c+1)]},`folder:${u.path}`)});return o(X,{children:r(l,0)})}function Nt({change:e,label:t,depth:n,...i}){let{reviewedFiles:a,onMarkResolved:l,staging:r}=i,d=i.selectedFilePath===e.newPath&&i.selectedFileStaged===e.staged,c=!!a?.has(e.newPath);return s("div",{className:`gg-file-row ${d?"selected":""}`,style:wt(n),onClick:()=>i.onSelectFile(e),"data-testid":`gg-file-row-${e.newPath}`,children:[a&&o("input",{type:"checkbox",checked:c,onClick:u=>u.stopPropagation(),onChange:u=>i.onToggleReviewedFile(e.newPath,u.target.checked),title:"Mark file as reviewed"}),o("span",{className:`gg-file-status gg-file-status-${e.status}`,children:e.conflicted?"!":e.status}),s("span",{className:"gg-file-path",style:{textDecoration:c?"line-through":void 0,opacity:c?.65:1},title:St(e),children:[t,e.conflicted&&o("span",{className:"gg-file-conflict",children:"(conflict)"}),!r&&e.staged!==void 0&&s("span",{className:"gg-file-badge",children:["(",e.staged?"staged":"unstaged",")"]})]}),o(Wo,{change:e}),e.conflicted&&l&&o(we,{title:"Stage this file as resolved",onClick:()=>l(e.newPath),children:"Mark resolved"}),r&&!e.conflicted&&o(jo,{change:e,staging:r}),o(we,{className:"gg-btn-icon",title:"Copy File Path",onClick:()=>i.onCopyText(e.newPath,"File path"),children:"\u{1F4CB}"})]})}function jo({change:e,staging:t}){return e.staged?o(we,{title:"Leave out of the next commit",onClick:()=>t.onUnstage([e.newPath]),children:"Unstage"}):s(X,{children:[o(we,{className:"gg-btn-danger",title:e.untracked?"Delete this file":"Undo the unstaged changes",onClick:()=>t.onDiscard(e),children:"Discard\u2026"}),o(we,{title:"Include in the next commit",onClick:()=>t.onStage([e.newPath]),children:"Stage"})]})}function Wo({change:{additions:e,deletions:t}}){return s("span",{className:"gg-file-stat",children:[e!==null&&e>0&&s("span",{className:"gg-stat-add",children:["+",e]}),t!==null&&t>0&&s("span",{className:"gg-stat-del",children:["-",t]})]})}function we({className:e="",title:t,onClick:n,children:i}){return o("button",{type:"button",className:`gg-btn ${e} gg-btn-compact-10`,title:t,onClick:a=>{a.stopPropagation(),n()},children:i})}var Dt="zcc.gitTree.commitDetailsFilesWidth",Tt="zcc.gitTree.commitDetailsFilesHeight",Oe="zcc.gitTree.commitDetailsHeight",je="zcc.gitTree.commitDetailsWidth",We=200,Te=100,Uo=260,qo=320;function Pt(e){try{if(typeof localStorage>"u")return null;let t=Number(localStorage.getItem(e));return Number.isFinite(t)&&t>0?t:null}catch{return null}}function re(e,t){try{if(typeof localStorage>"u")return;t===null?localStorage.removeItem(e):localStorage.setItem(e,String(t))}catch{}}function Gt(e,t){if(!e.length)return 290;let n=0;for(let i of e){let a=t==="list"?i.oldPath!==i.newPath?`${i.oldPath} \u2192 ${i.newPath}`:i.newPath:i.newPath.split("/").pop()||i.newPath;a.length>n&&(n=a.length)}return Math.max(260,Math.min(650,Math.round(n*7.8+120)))}function At({mode:e,details:t,comparison:n,loading:i,inline:a,fileViewType:l,compactFolders:r,diffViewMode:d,dateFormat:c,issueRules:u,codeReview:m,selectedFilePath:g,selectedFileStaged:x,fileDiff:f,loadingDiff:b,fileContent:v,loadingContent:w,onSelectFile:S,onLoadFileContent:y,onMarkResolved:T,staging:H,commitBox:J,onChangeFileViewType:_,onToggleCompactFolders:E,onChangeDiffViewMode:F,onStartCodeReview:Q,onToggleReviewedFile:V,onEndCodeReview:G,onSelectParentHash:W,onAskAgent:Y,onCopyText:O,onClose:C}){let[j,le]=h("diff"),ce=L(null),pe=L(null),te=L(null),ie=L(null),R=Z(()=>e==="comparison"?n?.fileChanges??[]:t?.fileChanges??[],[e,t,n]),$=e==="single"&&t?.hash==="*",p=Z(()=>new Set(R.map(k=>k.newPath)).size,[R]),N=e==="comparison"?`${n?.fromHash??""}..${n?.toHash??""}`:t?.hash??"",[z,de]=h(()=>Pt(Oe)),[ge,ue]=h(()=>Pt(je)),[be,ko]=h(!1),[Ye,Ge]=h(!1),[Ae,Ze]=h(()=>Gt(R,l)),[Je,Me]=h(!1),[Le,Qe]=h(()=>{let k=R.length*28+48;return Math.min(260,Math.max(Te,k))}),et=L(N);U(()=>{et.current!==N&&(et.current=N,Ge(!1),Me(!1))},[N]);let Ce=De();U(()=>{let k=te.current;if(!k)return;let P=()=>{k&&k.clientWidth>0&&ko(k.clientWidth<=640)};if(P(),window.addEventListener("resize",P),typeof ResizeObserver<"u"){let M=new ResizeObserver(P);return M.observe(k),()=>{window.removeEventListener("resize",P),M.disconnect()}}return()=>window.removeEventListener("resize",P)},[]),ct(()=>{if(R.length===0)return;let k=()=>{let M=ie.current,B=te.current;if(!(!M||!B))if(be){if(Je)return;let oe=B.clientHeight>0?B.clientHeight:500,Fe=Math.floor(oe*.5),ae=0,ke=M.querySelectorAll(".gg-file-row, .gg-folder-row");ke.length>0?(ke.forEach(Re=>{ae+=(Re.offsetHeight||26)+2}),ae+=8):ae=R.length*26+8;let $e=B.querySelector(".gg-commit-box")?.offsetHeight??0,me=Math.max(M.scrollHeight,ae)+48+$e,xe=me>Fe?Fe:Math.max(Te,me),Ie=Math.max(Te,Math.min(Math.floor(oe*.8),xe));Qe(Ie)}else{if(Ye)return;let oe=0;M.querySelectorAll(".gg-file-row, .gg-folder-row").forEach(me=>{let xe=me.querySelector(".gg-file-path");if(xe){let Ie=Math.max(0,xe.scrollWidth-xe.clientWidth),Re=me.offsetWidth+Ie;Re>oe&&(oe=Re)}else me.scrollWidth>oe&&(oe=me.scrollWidth)});let ae=oe>0?oe+24:0;ae<=0&&(ae=Gt(R,l));let ke=B.clientWidth>0?Math.floor(B.clientWidth*.6):650,$e=Math.max(We,Math.min(Math.max(We,ke),ae));Ze($e)}};k();let P=requestAnimationFrame(k);return()=>cancelAnimationFrame(P)},[R,l,r,Ye,Je,be]);let Ro=k=>Ce(k,{axis:"y",edge:"end",startSize:Le,limits:()=>({min:Te,max:Math.floor((te.current?.clientHeight||600)*.8)}),onResize:P=>{Qe(P),Me(!0)},onEnd:P=>re(Tt,P)}),So=()=>{Me(!1),re(Tt,null)},No=k=>Ce(k,{axis:"x",edge:"end",startSize:Ae,limits:()=>{let P=te.current?.clientWidth;return{min:We,max:P?Math.floor(P*.75):800}},onResize:P=>{Ze(P),Ge(!0)},onEnd:P=>re(Dt,P)}),Do=()=>{Ge(!1),re(Dt,null)},tt=(k,P)=>Ce(k,{axis:"y",edge:P,startSize:pe.current?.offsetHeight??(z||480),limits:()=>({min:Uo,max:Math.round(window.innerHeight*.88)}),onResize:de,onEnd:M=>re(Oe,M)}),ot=()=>{de(null),re(Oe,null)},To=k=>Ce(k,{axis:"x",edge:"start",startSize:pe.current?.offsetWidth??(ge||500),limits:()=>({min:qo,max:Math.round(window.innerWidth*.8)}),onResize:ue,onEnd:P=>re(je,P)}),Po=()=>{ue(null),re(je,null)},Go=Z(()=>{let k={};return z&&(k.height=`${z}px`,k.maxHeight="88vh"),!a&&ge&&(k.width=`${ge}px`,k.maxWidth="80%"),Object.keys(k).length>0?k:void 0},[a,z,ge]);U(()=>{g&&ce.current&&ce.current?.scrollIntoView?.({behavior:"smooth",block:"nearest"})},[g]);let Ee=Z(()=>new Set(m?.reviewedFiles??[]),[m]),Ao=k=>Ne(k,u).map((M,B)=>M.kind==="code"?o("code",{children:M.text},B):M.kind==="link"&&M.href?o("a",{href:M.href,target:"_blank",rel:"noreferrer",children:M.text},B):o(ee.Fragment,{children:M.text},B));return s("div",{ref:pe,className:`gg-details-pane ${a?"gg-details-inline inline":""}`,style:Go,"data-testid":"gg-details-pane",children:[o("div",{className:"gg-details-top-resizer",onMouseDown:k=>tt(k,"start"),onDoubleClick:ot,title:"Drag to resize height \xB7 Double-click to reset","data-testid":"gg-details-top-resizer"}),a&&o("div",{className:"gg-details-bottom-resizer",onMouseDown:k=>tt(k,"end"),onDoubleClick:ot,title:"Drag to resize height \xB7 Double-click to reset","data-testid":"gg-details-bottom-resizer"}),!a&&o("div",{className:"gg-details-left-resizer",onMouseDown:To,onDoubleClick:Po,title:"Drag to resize pane width \xB7 Double-click to reset","data-testid":"gg-details-left-resizer"}),s("div",{className:"gg-details-header",children:[o("div",{className:"gg-details-header-title",children:e==="comparison"&&n?s(X,{children:[o("span",{children:"Comparing"}),o("span",{className:"gg-commit-hash gg-commit-hash-auto",children:n.fromHash.slice(0,7)}),o("span",{children:"\u2194"}),o("span",{className:"gg-commit-hash gg-commit-hash-auto",children:n.toHash.slice(0,7)})]}):t?s(X,{children:[o("span",{children:$?"Uncommitted Changes":`Commit ${t.abbreviatedHash}`}),t.signature&&s("span",{className:"gg-ref-badge gg-ref-tag",title:t.signature.signer||t.signature.label,children:["\u{1F512} ",t.signature.label]})]}):o("span",{children:"Commit Details"})}),s("div",{className:"gg-flex-row gg-gap-4 gg-flex-shrink-0",children:[o("button",{type:"button",className:"gg-btn gg-btn-primary",onClick:()=>Y(g??void 0),title:"Spawn a Zana Agent thread with this commit and diff context","data-testid":"gg-ask-agent-btn",children:"\u2728 Ask Agent"}),m?s("button",{type:"button",className:"gg-btn",onClick:G,title:"End Code Review","data-testid":"gg-end-review-btn",children:["\u2713 End Review (",Ee.size,"/",p,")"]}):o("button",{type:"button",className:"gg-btn",onClick:Q,title:"Start Persistent Code Review","data-testid":"gg-start-review-btn",children:"\u{1F441} Code Review"}),o("button",{type:"button",className:"gg-btn gg-btn-icon",onClick:C,title:"Close Details (Esc)","data-testid":"gg-close-details-btn",children:"\u2715"})]})]}),i?o("div",{className:"gg-empty",children:"Loading commit details\u2026"}):s("div",{className:"gg-details-body",children:[e==="single"&&t&&!$&&s("div",{className:"gg-details-meta",children:[s("div",{className:"gg-details-meta-grid",children:[o("span",{className:"gg-details-meta-label",children:"Commit:"}),s("span",{children:[o("code",{children:t.hash})," ",o("button",{type:"button",className:"gg-btn gg-btn-icon gg-btn-compact-10",onClick:()=>O(t.hash,"Commit hash"),children:"Copy"})]}),o("span",{className:"gg-details-meta-label",children:"Parents:"}),o("span",{children:t.parents.length===0?"None (root commit)":t.parents.map((k,P)=>s(ee.Fragment,{children:[P>0&&", ",o("span",{className:"gg-parent-link",onClick:()=>W(k),children:k.slice(0,8)})]},k))}),o("span",{className:"gg-details-meta-label",children:"Author:"}),s("span",{children:[t.authorName," <",t.authorEmail,"> (",ve(t.authorDate,c),")"]}),o("span",{className:"gg-details-meta-label",children:"Committer:"}),s("span",{children:[t.committerName," <",t.committerEmail,"> (",ve(t.commitDate,c),")"]})]}),s("div",{className:"gg-details-message",children:[o("strong",{children:Ao(t.subject)}),t.body?`

${t.body}`:""]})]}),s("div",{ref:te,className:`gg-details-columns ${be?"stacked":"side-by-side"}`,"data-testid":"gg-details-columns",children:[s("div",{className:"gg-details-col-files",style:be?{height:`${Le}px`,flexBasis:`${Le}px`,width:"100%"}:{width:`${Ae}px`,flexBasis:`${Ae}px`},children:[s("div",{className:"gg-files-toolbar",children:[s("span",{children:["Changed Files (",p,")",m?` \u2022 Reviewed ${Ee.size}/${p}`:""]}),s("div",{className:"gg-flex-row gg-gap-4",children:[o("button",{type:"button",className:`gg-btn gg-btn-compact-11 ${l==="tree"?"gg-btn-active":""}`,onClick:()=>_("tree"),"data-testid":"gg-view-tree-btn",children:"Tree"}),o("button",{type:"button",className:`gg-btn gg-btn-compact-11 ${l==="list"?"gg-btn-active":""}`,onClick:()=>_("list"),"data-testid":"gg-view-list-btn",children:"List"}),l==="tree"&&o("button",{type:"button",className:`gg-btn gg-btn-compact-11 ${r?"gg-btn-active":""}`,onClick:E,title:"Compact single-child folders",children:"Compact"})]})]}),o(Ct,{files:R,fileViewType:l,compactFolders:r,selectedFilePath:g,selectedFileStaged:x,reviewedFiles:m?Ee:null,listRef:ie,onSelectFile:S,onToggleReviewedFile:V,onMarkResolved:T,staging:$?H:void 0,onCopyText:O}),$&&J]}),be?o("div",{className:"gg-details-row-resizer",onMouseDown:Ro,onDoubleClick:So,title:"Drag to resize \xB7 Double-click to auto-split","data-testid":"gg-details-row-resizer"}):o("div",{className:"gg-details-col-resizer",onMouseDown:No,onDoubleClick:Do,title:"Drag to resize column \xB7 Double-click to auto-fit","data-testid":"gg-details-col-resizer"}),o("div",{className:"gg-details-col-diff",children:g?s("div",{className:"gg-diff-viewer","data-testid":"gg-diff-viewer",ref:ce,children:[s("div",{className:"gg-diff-toolbar",children:[o("span",{style:{fontFamily:"var(--font-mono, monospace)",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",fontWeight:600},title:g,children:g}),x!==void 0&&o("span",{className:"gg-file-badge","data-testid":"gg-diff-side",children:x?"staged":"unstaged"}),s("div",{className:"gg-flex-row gg-gap-4",children:[o("button",{type:"button",className:`gg-btn gg-btn-pad-8 ${j==="diff"?"gg-btn-active":""}`,onClick:()=>le("diff"),"data-testid":"gg-view-diff-btn",title:"View diff changes",children:"Diff"}),o("button",{type:"button",className:`gg-btn gg-btn-pad-8 ${j==="source"?"gg-btn-active":""}`,onClick:()=>{le("source"),g&&!v&&y?.(g)},"data-testid":"gg-view-source-btn",title:"View full source code",children:"Source Code"}),j==="diff"&&s(X,{children:[o("button",{type:"button",className:`gg-btn gg-btn-compact-11 ${d==="unified"?"gg-btn-active":""}`,onClick:()=>F("unified"),"data-testid":"gg-diff-unified-btn",children:"Unified"}),o("button",{type:"button",className:`gg-btn gg-btn-compact-11 ${d==="split"?"gg-btn-active":""}`,onClick:()=>F("split"),"data-testid":"gg-diff-split-btn",children:"Split"})]}),o("button",{type:"button",className:"gg-btn gg-btn-icon gg-btn-compact-11",title:j==="source"?"Copy file content":"Copy diff",onClick:()=>O(j==="source"?v?.content??"":f?.rawDiff??"",j==="source"?"Source code":"Diff"),children:"\u{1F4CB}"})]})]}),o("div",{className:"gg-diff-content-scroll",children:j==="source"?w?o("div",{className:"gg-empty gg-pad-16",children:"Loading source code\u2026"}):v?v.isBinary?o("div",{className:"gg-empty gg-pad-16",children:"Binary file \u2014 cannot display text content."}):o("table",{className:"gg-source-table","data-testid":"gg-source-code-table",children:o("tbody",{children:v.content.split(/\r?\n/).map((k,P)=>s("tr",{className:"gg-source-line",children:[o("td",{className:"gg-diff-gutter",children:P+1}),o("td",{className:"gg-diff-code",children:k||" "})]},P))})}):o("div",{className:"gg-empty gg-pad-16",children:"No source code available for this file."}):b?o("div",{className:"gg-empty gg-pad-16",children:"Loading diff\u2026"}):f?f.isBinary?o("div",{className:"gg-empty gg-pad-16",children:"Binary file changed \u2014 inline text diff not available."}):f.hunks.length===0?o("div",{className:"gg-empty gg-pad-16",children:"No textual diff hunks (empty file or mode-only change)."}):d==="unified"?o("table",{className:"gg-diff-table","data-testid":"gg-diff-unified-table",children:o("tbody",{children:f.hunks.map((k,P)=>s(ee.Fragment,{children:[o("tr",{className:"gg-diff-hunk-header",children:o("td",{colSpan:3,className:"gg-diff-code",children:k.header})}),k.lines.map((M,B)=>s("tr",{className:M.type==="add"?"gg-diff-line-add":M.type==="del"?"gg-diff-line-del":"",children:[o("td",{className:"gg-diff-gutter",children:M.oldLineNumber??""}),o("td",{className:"gg-diff-gutter",children:M.newLineNumber??""}),o("td",{className:"gg-diff-code",children:M.type==="add"?`+${M.content}`:M.type==="del"?`-${M.content}`:` ${M.content}`})]},`${P}-${B}`))]},P))})}):o("table",{className:"gg-diff-table","data-testid":"gg-diff-split-table",children:o("tbody",{children:f.hunks.map((k,P)=>{let M=bt(k);return s(ee.Fragment,{children:[o("tr",{className:"gg-diff-hunk-header",children:o("td",{colSpan:4,className:"gg-diff-code",children:k.header})}),M.map((B,oe)=>s("tr",{children:[o("td",{className:`gg-diff-gutter ${B.leftType==="del"?"gg-diff-line-del":""}`,children:B.leftLineNumber??""}),o("td",{className:`gg-diff-code gg-diff-half-width ${B.leftType==="del"?"gg-diff-line-del":""}`,children:B.leftContent}),o("td",{className:`gg-diff-gutter ${B.rightType==="add"?"gg-diff-line-add":""}`,children:B.rightLineNumber??""}),o("td",{className:`gg-diff-code gg-diff-half-width ${B.rightType==="add"?"gg-diff-line-add":""}`,children:B.rightContent})]},`${P}-${oe}`))]},P)})})}):o("div",{className:"gg-empty gg-pad-16",children:"Select a file to inspect its diff."})})]}):o("div",{className:"gg-empty",style:{height:"100%",display:"flex",alignItems:"center",justifyContent:"center",padding:"24px"},children:"Select a file from the list to inspect changes."})})]})]})]})}function Vo(e){switch(e.type){case"head":return{className:`gg-ref-head ${e.isHead?"is-current":""}`,icon:e.isHead?"\u25CF":"\u2442",name:e.name,title:e.isHead?`Current branch: ${e.name}`:`Branch: ${e.name} (Double-click to checkout)`};case"remote":{let t=e.remote?`${e.remote}/${e.name}`:e.name;return{className:"gg-ref-remote",icon:"\u2601",name:t,title:`Remote branch: ${t}`}}case"tag":return{className:"gg-ref-tag",icon:"\u{1F3F7}",name:e.name,title:`Tag: ${e.name}`};case"stash":return{className:"gg-ref-stash",icon:"\u{1F4E6}",name:e.name,title:`Stash: ${e.name}`}}}function Ko(e,t,n){switch(t.type){case"head":return{kind:"branch",commit:e,ref:t,...n};case"remote":return{kind:"remote-branch",commit:e,ref:t,...n};case"tag":return{kind:"tag",commit:e,ref:t,...n};case"stash":return{kind:"stash",commit:e,selector:t.selector||t.name,...n}}}function Mt({commit:e,gitRef:t,onOpenMenu:n,onCheckoutBranch:i}){let{className:a,icon:l,name:r,title:d}=Vo(t);return s("span",{className:`gg-ref-badge ${a}`,title:d,onContextMenu:c=>{c.preventDefault(),c.stopPropagation(),n(Ko(e,t,{x:c.clientX,y:c.clientY}))},onDoubleClick:c=>{c.stopPropagation(),t.type==="head"&&!t.isHead&&i(t.name)},children:[o("span",{className:"gg-ref-icon",children:l}),o("span",{className:"gg-ref-name",children:r})]})}function se(e,t){return{...e===void 0?{flex:"1 1 0px",minWidth:"150px"}:{width:`${e}px`,minWidth:`${e}px`,maxWidth:`${e}px`,flex:`0 0 ${e}px`},padding:t,boxSizing:"border-box"}}function Xo({text:e,rules:t}){return Ne(e,t).map((n,i)=>n.kind==="code"?o("code",{style:{background:"rgba(255,255,255,0.08)",padding:"0 4px",borderRadius:"3px",fontSize:"11px"},children:n.text},i):n.kind==="link"&&n.href?o("a",{href:n.href,target:"_blank",rel:"noreferrer",onClick:a=>a.stopPropagation(),style:{color:"var(--accent-color, #4da3ff)"},children:n.text},i):o(ee.Fragment,{children:n.text},i))}function Yo(e,t,n){let{commit:i}=e;return i.isUncommitted?{kind:"uncommitted",commit:i,x:t,y:n}:i.isStash&&i.stashSelector?{kind:"stash",commit:i,selector:i.stashSelector,x:t,y:n}:{kind:"commit",commit:i,x:t,y:n}}function Lt({node:e,graphWidth:t,widths:n,settings:i,issueRules:a,isSelected:l,isCompared:r,isMatch:d,onClick:c,onOpenMenu:u,onCheckoutBranch:m}){let{commit:g}=e,x=i.muteNonAncestors&&!e.isAncestorOfHead||i.muteMergeCommits&&e.isMerge,f=i.dateType==="commit"?g.commitDate:g.authorDate,b=["gg-commit-row",l&&"selected",r&&"compared",x&&"muted",d&&"search-match",g.isUncommitted&&"uncommitted"].filter(Boolean).join(" ");return s("div",{className:b,onClick:v=>c(g.hash,v.ctrlKey||v.metaKey),onContextMenu:v=>{v.preventDefault(),u(Yo(e,v.clientX,v.clientY))},"data-testid":`gg-commit-row-${g.abbreviatedHash}`,children:[o("div",{className:"gg-graph-spacer",style:se(t,"0")}),s("div",{className:"gg-commit-desc",style:se(n.description,"0 8px"),children:[g.refs.map((v,w)=>o(Mt,{commit:g,gitRef:v,onOpenMenu:u,onCheckoutBranch:m},`${v.type}:${v.remote??""}:${v.name}:${w}`)),o("span",{className:"gg-commit-subject",children:o(Xo,{text:g.subject,rules:a})})]}),o("div",{className:"gg-commit-date",style:se(n.date,"0 6px"),children:g.isUncommitted?"Working Tree":ve(f,i.dateFormat)}),o("div",{className:"gg-commit-author",style:se(n.author,"0 6px"),title:g.authorEmail,children:g.authorName}),o("div",{className:"gg-commit-hash",style:{...se(n.commit,"0 6px"),textAlign:"right"},children:g.abbreviatedHash})]})}var fe=28,Ue=14,qe=14,Zo=48,Et="var(--bg-primary, #12151a)",Ft="#ffffff";function Ve(e){return Math.max(Zo,qe*2+(e.maxLane+1)*Ue)}function $t({layout:e,style:t,selectedHash:n,gap:i}){return s("svg",{className:"gg-svg-overlay",width:Ve(e),height:e.nodes.length*fe+(i?.height??0),"data-testid":"gg-svg-dag",children:[e.segments.map((a,l)=>o("path",{d:ht({segment:a,rowHeight:fe,laneWidth:Ue,padX:qe,style:t,expandedRow:i?.row,detailsHeight:i?.height}),fill:"none",stroke:a.color,strokeWidth:2,strokeDasharray:a.isUncommitted?"3 3":void 0},l)),e.nodes.map(a=>o(Jo,{node:a,isSelected:n===a.commit.hash,offsetY:i&&a.row>i.row?i.height:0},a.commit.hash))]})}function Jo(e){let{node:t,isSelected:n,offsetY:i}=e,{commit:a,color:l}=t,r=qe+t.lane*Ue,d=t.row*fe+i+fe/2,c={fill:Et,strokeWidth:n?2.5:2},u=n?5.5:4.5;if(a.isUncommitted)return o("circle",{cx:r,cy:d,r:u,stroke:l,strokeDasharray:"2 2",...c});if(a.isStash){let m=n?5:4;return o("rect",{x:r-m,y:d-m,width:m*2,height:m*2,rx:2,stroke:l,...c})}return t.isMerge?s("g",{children:[o("circle",{cx:r,cy:d,r:u,stroke:n?Ft:l,...c}),o("circle",{cx:r,cy:d,r:2,fill:l})]}):o("circle",{cx:r,cy:d,r:n?5.5:a.isHead?5:4,fill:l,stroke:n||a.isHead?Ft:Et,strokeWidth:n?2:a.isHead?1.5:1})}var Qo=340,en=12,tn=280;function It(e){let{commits:t,settings:n,columns:i,selectedHash:a,compareWithHash:l,inlineDetails:r}=e,{scrollRef:d,placeholder:c,loadMore:u}=e,m=L(null),[g,x]=h(Qo),f=an(d,[t,!!c]),b=Z(()=>ut(t,e.headHash,n.graphColors),[t,e.headHash,n.graphColors]),v=Ve(b),w=r?l??a:null,S=w?t.findIndex(T=>T.hash===w):-1,y=S>=0?{row:S,height:g+en}:null;return s("div",{className:"gg-table-container",children:[o("div",{className:"gg-table-header-scroll",ref:m,children:o(nn,{graphColumnWidth:v,columns:i})}),c||s("div",{className:"gg-table-scroll",ref:d,onScroll:T=>{let{scrollLeft:H}=T.currentTarget;f.setScrollLeft(H),m.current&&(m.current.scrollLeft=H)},children:[s("div",{className:"gg-rows-wrapper",children:[o($t,{layout:b,style:n.graphStyle,selectedHash:a,gap:y}),b.nodes.map(T=>s(ee.Fragment,{children:[o(Lt,{node:T,graphWidth:v,widths:i.widths,settings:n,issueRules:e.issueRules,isSelected:a===T.commit.hash,isCompared:l===T.commit.hash,isMatch:e.matchingRows.has(T.row),onClick:e.onClick,onOpenMenu:e.onOpenMenu,onCheckoutBranch:e.onCheckoutBranch}),w===T.commit.hash&&o(rn,{graphColumnWidth:v,viewport:f,onHeight:x,children:r})]},T.commit.hash))]}),u&&o("div",{className:"gg-load-more-row",children:o("button",{type:"button",className:"gg-btn",onClick:u.onClick,"data-testid":"gg-load-more-btn",children:u.label})})]})]})}var on=[{name:"description",label:"Description",resetHint:"auto-fit"},{name:"date",label:"Date",resetHint:"reset"},{name:"author",label:"Author",resetHint:"reset"},{name:"commit",label:"Commit",resetHint:"reset"}];function nn(e){let{widths:t,activeColumn:n,descriptionRef:i,startResize:a,resetColumn:l}=e.columns;return s("div",{className:"gg-table-header",children:[o("div",{style:se(e.graphColumnWidth,"0 0 0 8px"),children:"Graph"}),on.map(({name:r,label:d,resetHint:c})=>s(ee.Fragment,{children:[o("div",{ref:r==="description"?i:void 0,style:{...se(t[r],r==="description"?"0 8px":"0 6px"),textAlign:r==="commit"?"right":void 0},children:d}),o("div",{className:`gg-col-resizer ${n===r?"active":""}`,title:`Resize ${d} \xB7 Double-click to ${c}`,"data-testid":`gg-col-resizer-${r}`,onMouseDown:u=>a(u,r),onDoubleClick:()=>l(r)})]},r))]})}function an(e,t){let[n,i]=h(0),[a,l]=h(0);return U(()=>{let r=e.current;if(r)return _t(r,()=>{i(r.clientWidth),l(r.scrollLeft)})},t),{width:n,scrollLeft:a,setScrollLeft:l}}function _t(e,t){if(t(),typeof ResizeObserver>"u")return;let n=new ResizeObserver(t);return n.observe(e),()=>n.disconnect()}function rn(e){let{graphColumnWidth:t,viewport:n,onHeight:i}=e,a=L(null);U(()=>{let d=a.current;if(d)return _t(d,()=>{d.offsetHeight>0&&i(d.offsetHeight)})},[e.children,i]);let l=Math.max(t,n.scrollLeft)+8,r=n.width>0?Math.max(tn,n.scrollLeft+n.width-l-16):void 0;return o("div",{ref:a,className:"gg-inline-details-wrapper",style:{marginLeft:`${l}px`,width:r!==void 0?`${r}px`:void 0,maxWidth:r!==void 0?`${r}px`:"100%",marginBottom:"8px",boxSizing:"border-box"},children:e.children})}function sn({ref:e},t){let n=e.name,i=n!==t.currentBranch;return{header:`Branch: ${n}`,entries:[i&&{label:"Checkout Branch",onSelect:()=>t.onRunAction({kind:"checkout-branch",branchName:n})},{label:"Rename Branch\u2026",onSelect:()=>t.onOpenDialog({kind:"rename-branch",branchName:n})},i&&{label:"Merge into Current Branch\u2026",onSelect:()=>t.onOpenDialog({kind:"merge-branch",branchName:n})},i&&{label:`Rebase Current Branch onto ${n}\u2026`,onSelect:()=>t.onOpenDialog({kind:"rebase-branch",ontoBranch:n})},{label:"Push Branch\u2026",onSelect:()=>t.onOpenDialog({kind:"push-branch",branchName:n})},{label:"Pull into Branch\u2026",onSelect:()=>t.onOpenDialog({kind:"pull-branch",branchName:n})},{label:"Create Pull Request\u2026",onSelect:()=>t.onOpenPullRequest(n)},"separator",{label:"Copy Branch Name",onSelect:()=>t.onCopyText(n,"Branch name")},i&&{label:"Delete Branch\u2026",danger:!0,onSelect:()=>t.onOpenDialog({kind:"delete-branch",branchName:n})}]}}function ln({ref:e},t){let n=e.remote||"origin",i=e.name,a=`${e.remote}/${i}`;return{header:`Remote Branch: ${a}`,entries:[{label:`Checkout Branch (Track ${a})`,onSelect:()=>t.onRunAction({kind:"checkout-branch",branchName:i,createAndTrackFrom:a})},{label:`Fetch into Local Branch (${i})`,onSelect:()=>t.onRunAction({kind:"fetch-into-local-branch",remote:n,remoteBranch:i,localBranch:i,force:!1})},{label:"Merge into Current Branch\u2026",onSelect:()=>t.onOpenDialog({kind:"merge-branch",branchName:a})},"separator",{label:"Copy Remote Branch Name",onSelect:()=>t.onCopyText(a,"Remote branch name")},{label:"Delete Remote Branch\u2026",danger:!0,onSelect:()=>t.onOpenDialog({kind:"confirm-action",title:`Delete Remote Branch ${n}/${i}?`,message:`This deletes the branch on ${n} for everyone who uses that remote.`,confirmLabel:"Delete Remote Branch",action:{kind:"delete-remote-branch",remote:n,branchName:i}})}]}}function cn({ref:e},t){let n=e.name;return{header:`Tag: ${n}`,entries:[{label:"View Tag Details",onSelect:()=>t.onViewTagDetails(n)},{label:"Push Tag to origin",onSelect:()=>t.onRunAction({kind:"push-tag",tagName:n,remote:"origin"})},{label:"Copy Tag Name",onSelect:()=>t.onCopyText(n,"Tag name")},"separator",{label:"Delete Tag\u2026",danger:!0,onSelect:()=>t.onOpenDialog({kind:"confirm-action",title:`Delete Tag ${n}?`,message:"This deletes the local tag. Copies on remotes are kept.",confirmLabel:"Delete Tag",action:{kind:"delete-tag",tagName:n,deleteFromRemote:null}})}]}}function dn({selector:e,commit:t},n){return{header:`Stash: ${e}`,entries:[{label:"Apply Stash",onSelect:()=>n.onRunAction({kind:"stash-apply",selector:e,reinstateIndex:!1})},{label:"Pop Stash",onSelect:()=>n.onRunAction({kind:"stash-pop",selector:e,reinstateIndex:!1})},{label:"Create Branch from Stash\u2026",onSelect:()=>n.onOpenDialog({kind:"stash-branch",selector:e})},"separator",{label:"Drop Stash\u2026",danger:!0,onSelect:()=>n.onOpenDialog({kind:"confirm-action",title:`Drop ${e}?`,message:`This permanently deletes the stashed changes: ${t.subject}`,confirmLabel:"Drop Stash",action:{kind:"stash-drop",selector:e}})}]}}function gn(e){return{header:"Uncommitted Changes",entries:[{label:"Commit All\u2026",onSelect:()=>e.onOpenDialog({kind:"commit-uncommitted"})},{label:"Stash Uncommitted Changes\u2026",disabledReason:e.hasCommits===!1?"Cannot stash: Git requires an initial commit before stashing":void 0,onSelect:()=>e.onOpenDialog({kind:"stash-push"})},{label:"Discard All Changes\u2026",danger:!0,onSelect:()=>e.onOpenDialog({kind:"discard-all"})},{label:"\u2728 Ask Agent to Review Working Tree\u2026",onSelect:()=>e.onAskAgent?.("*")},"separator",{label:"Reset Working Tree (Hard)\u2026",danger:!0,onSelect:()=>e.onOpenDialog({kind:"confirm-action",title:"Reset Working Tree?",message:"This discards every staged and unstaged change to tracked files. Untracked files are kept. This cannot be undone.",confirmLabel:"Reset (Hard)",action:{kind:"reset-uncommitted",mode:"hard"}})},{label:"Clean Untracked Files\u2026",danger:!0,onSelect:()=>e.onOpenDialog({kind:"clean-untracked"})}]}}function mn({commit:e},t){return{header:`Commit: ${e.abbreviatedHash}`,entries:[{label:"Create Branch\u2026",onSelect:()=>t.onOpenDialog({kind:"create-branch",commit:e})},{label:"Add Tag\u2026",onSelect:()=>t.onOpenDialog({kind:"add-tag",commit:e})},{label:"Checkout Commit (Detached HEAD)",onSelect:()=>t.onRunAction({kind:"checkout-commit",commitHash:e.hash})},"separator",{label:"Cherry-Pick Commit\u2026",onSelect:()=>t.onOpenDialog({kind:"cherry-pick",commit:e})},{label:"Revert Commit\u2026",onSelect:()=>t.onOpenDialog({kind:"revert-commit",commit:e})},{label:"Reset Current Branch to Here\u2026",onSelect:()=>t.onOpenDialog({kind:"reset-commit",commit:e,defaultMode:"mixed"})},{label:"Drop Commit\u2026",danger:!0,disabledReason:e.parents.length===0?"Cannot drop the initial (root) commit":void 0,onSelect:()=>t.onOpenDialog({kind:"drop-commit",commit:e})},"separator",{label:"\u2728 Ask Agent about Commit\u2026",onSelect:()=>t.onAskAgent?.(e.hash)},{label:"Copy Commit Hash",onSelect:()=>t.onCopyText(e.hash,"Commit hash")},{label:"Copy Commit Subject",onSelect:()=>t.onCopyText(e.subject,"Commit subject")}]}}function pn(e,t){switch(e.kind){case"branch":return sn(e,t);case"remote-branch":return ln(e,t);case"tag":return cn(e,t);case"stash":return dn(e,t);case"uncommitted":return gn(t);case"commit":return mn(e,t)}}function Ht({target:e,onClose:t,...n}){if(!e)return null;let{header:i,entries:a}=pn(e,n),l={left:`${Math.min(e.x,window.innerWidth-220)}px`,top:`${Math.min(e.y,window.innerHeight-320)}px`};return o("div",{className:"gg-context-overlay-fixed",onClick:t,onContextMenu:r=>{r.preventDefault(),t()},children:s("div",{className:"gg-context-menu",style:l,onClick:r=>r.stopPropagation(),"data-testid":"gg-context-menu",children:[o("div",{className:"gg-context-menu-header",children:i}),a.map((r,d)=>r?r==="separator"?o("div",{className:"gg-context-menu-sep"},d):o("button",{type:"button",className:`gg-context-menu-item${r.danger?" danger":""}`,disabled:!!r.disabledReason,title:r.disabledReason,onClick:()=>{t(),r.onSelect()},children:r.label},r.label):null)]})})}function zt(e){let[t,n]=h(!1),[i,a]=h(""),{repos:l,selectedRepoRelPath:r,onSelectRepo:d,branches:c,remoteBranches:u,repoSettings:m,globalSettings:g,onUpdateRepoSettings:x,onUpdateGlobalSettings:f,onFetch:b,onPush:v,canPush:w,onScrollToHead:S,onToggleFind:y,findOpen:T,onOpenRepoSettings:H,onRefresh:J,projects:_,selectedProjectId:E,onSelectProject:F,loading:Q,headerActions:V}=e,G=m.selectedBranches,W=G.length===0,Y=[...c,...m.showRemoteBranches?u.map(C=>`remotes/${C}`):[]].filter(C=>!i.trim()||C.toLowerCase().includes(i.trim().toLowerCase())),O=C=>{let j=new Set(G);j.has(C)?j.delete(C):j.add(C),x({selectedBranches:[...j]})};return s("header",{className:"gg-control-bar git-graph-toolbar",role:"toolbar","aria-label":"Git Tree controls",children:[s("div",{className:"git-graph-toolbar-left",children:[o("span",{className:"git-graph-title",children:"\u2442 Git Tree"}),_&&_.length>1&&s("label",{className:"gg-control-project-label",children:[o("span",{className:"gg-control-muted-label",children:"Project:"}),o("select",{"aria-label":"Select project",className:"gg-select git-graph-select",value:E,onChange:C=>F?.(C.target.value),children:_.map(C=>o("option",{value:C.id,children:C.name},C.id))})]}),l.length>1&&s("label",{className:"gg-control-project-label",children:[o("span",{className:"gg-control-muted-label",children:"Repo:"}),o("select",{"aria-label":"Select repository",className:"gg-select git-graph-select",value:r,onChange:C=>d(C.target.value),children:l.map(C=>s("option",{value:C.relPath,children:[C.label," ",C.currentBranch?`(${C.currentBranch})`:""]},C.relPath||"root"))})]}),s("div",{style:{position:"relative",zIndex:t?100:1},children:[o("button",{type:"button",className:`gg-btn git-graph-btn ${W?"":"git-graph-btn--active"}`,"aria-label":"Filter branches","aria-expanded":t,onClick:()=>n(C=>!C),"data-testid":"gg-branches-filter-btn",children:s("span",{children:["\u2442 Branches:"," ",W?"Show All":G.length===1?G[0]:`${G.length} selected`," \u25BE"]})}),t&&s(X,{children:[o("div",{className:"gg-context-overlay-fixed",onClick:()=>n(!1)}),s("div",{className:"gg-popover git-graph-popover",role:"dialog","aria-label":"Branch filter","data-testid":"gg-branches-popover",children:[s("div",{className:"gg-branch-filter-header",children:[o("strong",{className:"gg-font-12",children:"Filter Branches"}),o("button",{type:"button",className:"gg-btn git-graph-btn",onClick:()=>n(!1),children:"Close"})]}),o("input",{type:"search",className:"git-graph-input",placeholder:"Filter branch list...",value:i,onChange:C=>a(C.target.value)}),s("label",{className:"git-graph-checkbox-row",children:[o("input",{type:"checkbox",checked:W,onChange:()=>x({selectedBranches:[]})}),o("span",{children:"Show All Branches"})]}),s("label",{className:"git-graph-checkbox-row",children:[o("input",{type:"checkbox",checked:m.showRemoteBranches,onChange:C=>x({showRemoteBranches:C.target.checked})}),o("span",{children:"Show Remote Branches"})]}),s("label",{className:"git-graph-checkbox-row",children:[o("input",{type:"checkbox",checked:m.showTags,onChange:C=>x({showTags:C.target.checked})}),o("span",{children:"Show Tags"})]}),s("label",{className:"git-graph-checkbox-row",children:[o("input",{type:"checkbox",checked:m.showStashes,onChange:C=>x({showStashes:C.target.checked})}),o("span",{children:"Show Stashes"})]}),s("label",{className:"git-graph-checkbox-row",children:[o("input",{type:"checkbox",checked:m.onlyFollowFirstParent,onChange:C=>x({onlyFollowFirstParent:C.target.checked})}),o("span",{children:"Only Follow First Parent"})]}),o("div",{className:"git-graph-context-sep"}),o("div",{className:"gg-branch-scroll-list",children:Y.map(C=>s("label",{className:"git-graph-checkbox-row",children:[o("input",{type:"checkbox",checked:G.includes(C),onChange:()=>O(C)}),o("span",{className:"gg-ellipsis",children:C})]},C))})]})]})]}),s("select",{"aria-label":"Commit ordering",className:"gg-select git-graph-select",value:m.commitOrdering,onChange:C=>x({commitOrdering:C.target.value}),title:"Commit order",children:[o("option",{value:"date",children:"Order: Commit Date"}),o("option",{value:"author-date",children:"Order: Author Date"}),o("option",{value:"topo",children:"Order: Topological"})]}),s("button",{type:"button",className:"gg-btn git-graph-btn",title:"Toggle rounded or angular graph lines",onClick:()=>f({graphStyle:g.graphStyle==="rounded"?"angular":"rounded"}),children:["Style: ",g.graphStyle==="rounded"?"Rounded":"Angular"]}),s("button",{type:"button",className:"gg-btn git-graph-btn",title:"Toggle Commit Details location (Docked split vs Inline row)",onClick:()=>f({commitDetailsLocation:g.commitDetailsLocation==="docked"?"inline":"docked"}),children:["Details: ",g.commitDetailsLocation==="docked"?"Docked":"Inline"]})]}),s("div",{className:"git-graph-toolbar-right",children:[o("button",{type:"button",className:"gg-btn git-graph-btn",onClick:b,disabled:Q,title:"Fetch from Remote(s)",children:"\u2B07 Fetch"}),o("button",{type:"button",className:"gg-btn git-graph-btn",onClick:v,disabled:Q||!w,title:"Push current branch to remote",children:"\u2B06 Push"}),o("button",{type:"button",className:"gg-btn git-graph-btn",onClick:S,title:"Scroll to HEAD (Ctrl/Cmd+H)",children:"\u2316 HEAD"}),o("button",{type:"button",className:`gg-btn git-graph-btn ${T?"git-graph-btn--active active":""}`,onClick:y,title:"Find commits, branches, or tags (Ctrl/Cmd+F)","data-testid":"gg-find-btn",children:"\u{1F50D} Find"}),o("button",{type:"button",className:"gg-btn git-graph-btn",onClick:H,title:"Repository Settings (Remotes, Issue Linking, Pull Requests)","data-testid":"gg-repo-settings-btn",children:"\u2699 Settings"}),s("button",{type:"button",className:"gg-btn git-graph-btn",onClick:J,disabled:Q,title:"Refresh Git Tree (Ctrl/Cmd+R)",children:["\u21BB ",Q?"Loading\u2026":"Refresh"]}),V]})]})}function Ke({focusWindow:e,bringBack:t}){return o("div",{className:"gg-root","data-testid":"gg-detached-placeholder",children:s("div",{className:"gg-empty",style:{gap:"12px"},children:[o("div",{style:{fontSize:"14px",fontWeight:600},children:"Git Tree is open in its own window"}),s("div",{style:{display:"flex",gap:"8px"},children:[o("button",{type:"button",className:"gg-btn gg-btn-primary",onClick:e,children:"Focus Window"}),o("button",{type:"button",className:"gg-btn",onClick:t,children:"Bring Back Here"})]})]})})}function D({kind:e,host:t,title:n,children:i,submit:a}){let{onClose:l,onRunAction:r}=t;return o("div",{className:"gg-modal-backdrop",onClick:l,children:s("div",{className:"gg-modal",onClick:d=>d.stopPropagation(),"data-testid":`gg-dialog-${e}`,children:[s("div",{className:"gg-modal-header",children:[o("span",{children:n}),o("button",{type:"button",className:"gg-btn gg-btn-icon",onClick:l,children:"\u2715"})]}),o("div",{className:"gg-modal-body",children:i}),s("div",{className:"gg-modal-footer",children:[o("button",{type:"button",className:"gg-btn",onClick:l,children:a?"Cancel":"Close"}),a&&o("button",{type:"button",className:`gg-btn ${a.danger?"gg-btn-danger":"gg-btn-primary"}`,"data-testid":a.testId,disabled:a.disabled,onClick:()=>{r(a.action),l()},children:a.label})]})]})})}function q(e){return s("div",{className:"gg-field",children:[o("label",{className:"gg-field-label",children:e.label}),o("input",{type:"text",className:"gg-input",placeholder:e.placeholder,value:e.value,onChange:t=>e.onChange(t.target.value),autoFocus:e.autoFocus})]})}function I(e){return s("label",{className:"gg-checkbox-row",children:[o("input",{type:"checkbox",checked:e.checked,onChange:t=>e.onChange(t.target.checked)}),o("span",{children:e.label})]})}function Bt({dialog:e,host:t,defaultRemote:n}){let[i,a]=h(""),[l,r]=h(""),[d,c]=h(!0),[u,m]=h(!1);return s(D,{kind:"add-tag",host:t,title:`Add Tag at ${e.commit.abbreviatedHash}`,submit:{label:"Create Tag",disabled:!i.trim(),action:{kind:"create-tag",tagName:i.trim(),commitHash:e.commit.hash,annotated:d,message:l.trim()||i.trim(),pushToRemote:u?n:null}},children:[o(q,{label:"Tag Name",placeholder:"v1.0.0",value:i,onChange:a,autoFocus:!0}),o(I,{label:"Annotated Tag (-a)",checked:d,onChange:c}),d&&o(q,{label:"Tag Message",placeholder:"Release v1.0.0",value:l,onChange:r}),o(I,{label:`Push tag to ${n} immediately`,checked:u,onChange:m})]})}function Pe(e){return e.parents.length>1?1:void 0}function Ot({dialog:e,host:t}){let[n,i]=h(!0),[a,l]=h(!1);return s(D,{kind:"cherry-pick",host:t,title:`Cherry-Pick Commit ${e.commit.abbreviatedHash}`,submit:{label:"Cherry-Pick",action:{kind:"cherry-pick",commitHash:e.commit.hash,parentIndex:Pe(e.commit),recordOrigin:n,noCommit:a}},children:[o(I,{label:"Record origin commit hash in message (-x)",checked:n,onChange:i}),o(I,{label:"Stage changes without committing (--no-commit)",checked:a,onChange:l})]})}function jt({host:e}){let[t,n]=h(!0);return o(D,{kind:"clean-untracked",host:e,title:"Clean Untracked Files",submit:{label:"Clean Files",action:{kind:"clean-untracked",includeDirectories:t}},children:o(I,{label:"Include untracked directories (-d)",checked:t,onChange:n})})}function Wt({host:e}){let[t,n]=h("");return o(D,{kind:"commit-uncommitted",host:e,title:"Commit Uncommitted Changes",submit:{label:"Commit",disabled:!t.trim(),action:{kind:"commit-uncommitted",message:t.trim()}},children:o(q,{label:"Commit Message",placeholder:"Describe your changes",value:t,onChange:n,autoFocus:!0})})}function Ut({dialog:e,host:t}){return o(D,{kind:"confirm-action",host:t,title:e.title,submit:{label:e.confirmLabel,action:e.action,danger:!0,testId:"gg-confirm-action"},children:o("p",{children:e.message})})}function qt({dialog:e,host:t}){let[n,i]=h(""),[a,l]=h(!0);return s(D,{kind:"create-branch",host:t,title:`Create Branch at ${e.commit.abbreviatedHash}`,submit:{label:"Create Branch",disabled:!n.trim(),action:{kind:"create-branch",branchName:n.trim(),startPoint:e.commit.hash,checkout:a}},children:[o(q,{label:"Branch Name",placeholder:"feature/my-branch",value:n,onChange:i,autoFocus:!0}),o(I,{label:"Check out branch after creation",checked:a,onChange:l})]})}function Vt({dialog:e,host:t}){let[n,i]=h(!1);return o(D,{kind:"delete-branch",host:t,title:`Delete Branch ${e.branchName}`,submit:{label:"Delete Branch",action:{kind:"delete-branch",branchName:e.branchName,force:n}},children:o(I,{label:"Force delete (-D) even if unmerged",checked:n,onChange:i})})}function Kt({host:e}){return o(D,{kind:"discard-all",host:e,title:"Discard All Changes",submit:{label:"Discard All",action:{kind:"discard-all"},danger:!0},children:o("p",{children:"This resets all tracked files to HEAD and deletes all untracked files and directories. This cannot be undone."})})}function Xt({dialog:e,host:t,currentBranch:n}){return o(D,{kind:"drop-commit",host:t,title:`Drop Commit ${e.commit.abbreviatedHash}?`,submit:{label:"Drop Commit",action:{kind:"drop-commit",commitHash:e.commit.hash,branch:n??void 0}},children:s("p",{className:"gg-margin-0 gg-font-12",children:["This will rebase ",o("code",{children:"HEAD"})," onto the parent of"," ",o("code",{children:e.commit.abbreviatedHash}),", removing this commit from the current branch history."]})})}function Yt({dialog:e,host:t}){let[n,i]=h(!1),[a,l]=h(!1);return s(D,{kind:"merge-branch",host:t,title:`Merge ${e.branchName} into Current Branch`,submit:{label:"Merge",action:{kind:"merge",target:e.branchName,noFastForward:n,squash:a,noCommit:!1}},children:[o(I,{label:"Create a new commit even if fast-forward is possible (--no-ff)",checked:n,onChange:i}),o(I,{label:"Squash commits (--squash)",checked:a,onChange:l})]})}function Zt({dialog:e,host:t,defaultRemote:n,currentBranch:i}){let[a,l]=h(""),r=a||n,[d,c]=h(!1);return s(D,{kind:"pull-branch",host:t,title:`Pull Branch ${e.branchName}`,submit:{label:"Pull",action:{kind:"pull-branch",remote:r.trim(),branchName:e.branchName,noFastForward:!1,squash:!1,rebase:d}},children:[o(q,{label:"Remote",value:r,onChange:l}),e.branchName===i?o(I,{label:"Rebase instead of merge (--rebase)",checked:d,onChange:c}):s("p",{className:"gg-margin-0 gg-font-12",children:[o("code",{children:e.branchName})," is not checked out, so it will only be fast-forwarded. Your current branch is not changed."]})]})}function Jt({dialog:e,host:t,defaultRemote:n}){let[i,a]=h(""),l=i||n,[r,d]=h(!0),[c,u]=h(!1);return s(D,{kind:"push-branch",host:t,title:`Push Branch ${e.branchName}`,submit:{label:"Push",action:{kind:"push-branch",branchName:e.branchName,remote:l.trim(),setUpstream:r,forceMode:c?"force-with-lease":"none"}},children:[o(q,{label:"Remote",value:l,onChange:a}),o(I,{label:"Set upstream (-u)",checked:r,onChange:d}),o(I,{label:"Force with lease (--force-with-lease)",checked:c,onChange:u})]})}function Qt({dialog:e,host:t}){let[n,i]=h(!0);return o(D,{kind:"rebase-branch",host:t,title:`Rebase Current Branch onto ${e.ontoBranch}`,submit:{label:"Rebase",action:{kind:"rebase",onto:e.ontoBranch,autostash:n}},children:o(I,{label:"Auto-stash uncommitted changes before rebase (--autostash)",checked:n,onChange:i})})}function eo({dialog:e,host:t}){let[n,i]=h("");return o(D,{kind:"rename-branch",host:t,title:`Rename Branch ${e.branchName}`,submit:{label:"Rename",disabled:!n.trim(),action:{kind:"rename-branch",oldName:e.branchName,newName:n.trim()}},children:o(q,{label:"New Branch Name",placeholder:e.branchName,value:n,onChange:i,autoFocus:!0})})}function to({dialog:e,host:t}){let[n,i]=h(e.defaultMode);return o(D,{kind:"reset-commit",host:t,title:`Reset Current Branch to ${e.commit.abbreviatedHash}`,submit:{label:`Reset (${n})`,action:{kind:"reset-to-commit",commitHash:e.commit.hash,mode:n}},children:s("div",{className:"gg-field",children:[o("label",{className:"gg-field-label",children:"Reset Mode"}),s("select",{className:"gg-select",value:n,onChange:a=>i(a.target.value),children:[o("option",{value:"soft",children:"Soft \u2014 Keep all changes staged"}),o("option",{value:"mixed",children:"Mixed \u2014 Keep working tree, unstage index"}),o("option",{value:"hard",children:"Hard \u2014 Discard all uncommitted changes"})]})]})})}function oo({dialog:e,host:t}){let[n,i]=h(!1);return o(D,{kind:"revert-commit",host:t,title:`Revert Commit ${e.commit.abbreviatedHash}`,submit:{label:"Revert",action:{kind:"revert-commit",commitHash:e.commit.hash,parentIndex:Pe(e.commit),noCommit:n}},children:o(I,{label:"Stage revert changes without committing (--no-commit)",checked:n,onChange:i})})}function no({dialog:e,host:t}){let[n,i]=h("");return o(D,{kind:"stash-branch",host:t,title:`Create Branch from ${e.selector}`,submit:{label:"Create Branch",disabled:!n.trim(),action:{kind:"stash-branch",selector:e.selector,branchName:n.trim()}},children:o(q,{label:"Branch Name",placeholder:"stash-recovery",value:n,onChange:i,autoFocus:!0})})}function io({host:e}){let[t,n]=h(""),[i,a]=h(!0);return s(D,{kind:"stash-push",host:e,title:"Stash Uncommitted Changes",submit:{label:"Stash Changes",action:{kind:"stash-push",message:t.trim()||void 0,includeUntracked:i}},children:[o(q,{label:"Stash Message (optional)",placeholder:"WIP: feature changes",value:t,onChange:n,autoFocus:!0}),o(I,{label:"Include untracked files (-u)",checked:i,onChange:a})]})}function ao({dialog:e,host:t}){let{details:n}=e;return o(D,{kind:"tag-details",host:t,title:`Tag Details: ${e.tagName}`,children:n?s("div",{className:"gg-details-meta-grid",children:[o("span",{className:"gg-details-meta-label",children:"Name:"}),o("span",{children:n.name}),o("span",{className:"gg-details-meta-label",children:"Type:"}),o("span",{children:n.isAnnotated?"Annotated":"Lightweight"}),o("span",{className:"gg-details-meta-label",children:"Target:"}),o("code",{children:n.hash}),n.taggerName&&s(X,{children:[o("span",{className:"gg-details-meta-label",children:"Tagger:"}),s("span",{children:[n.taggerName," <",n.taggerEmail,">"]})]}),n.message&&s(X,{children:[o("span",{className:"gg-details-meta-label",children:"Message:"}),o("span",{children:n.message})]})]}):o("div",{children:"Loading tag details\u2026"})})}var un={"create-branch":qt,"rename-branch":eo,"delete-branch":Vt,"merge-branch":Yt,"rebase-branch":Qt,"push-branch":Jt,"pull-branch":Zt,"cherry-pick":Ot,"revert-commit":oo,"reset-commit":to,"drop-commit":Xt,"add-tag":Bt,"tag-details":ao,"stash-push":io,"commit-uncommitted":Wt,"stash-branch":no,"clean-untracked":jt,"discard-all":Kt,"confirm-action":Ut};function ro({dialog:e,remotes:t,currentBranch:n=null,onClose:i,onRunAction:a}){if(!e)return null;let l=un[e.kind];return o(l,{dialog:e,host:{onClose:i,onRunAction:a},defaultRemote:t[0]?.name??"origin",currentBranch:n})}function so(e){let{query:t,onChangeQuery:n,matchCount:i,activeMatchIndex:a,onPrev:l,onNext:r,onClose:d}=e;return s("div",{className:"git-graph-find-bar",role:"search","aria-label":"Find in Git Tree","data-testid":"gg-find-widget",children:[o("input",{type:"search",className:"git-graph-input gg-find-input-width","aria-label":"Find commits",placeholder:"Find commit, hash, author, branch, tag...",value:t,autoFocus:!0,onChange:c=>n(c.target.value),onKeyDown:c=>{c.key==="Enter"?(c.preventDefault(),c.shiftKey?l():r()):c.key==="Escape"&&(c.preventDefault(),d())},"data-testid":"gg-find-input"}),o("span",{className:"gg-find-count-badge",children:t.trim()?i>0?`${a+1} / ${i}`:"0 / 0":""}),o("button",{type:"button",className:"git-graph-btn",disabled:i===0,onClick:l,title:"Previous match (Shift+Enter)","data-testid":"gg-find-prev",children:"\u2191"}),o("button",{type:"button",className:"git-graph-btn",disabled:i===0,onClick:r,title:"Next match (Enter)","data-testid":"gg-find-next",children:"\u2193"}),o("button",{type:"button",className:"git-graph-btn",onClick:d,"aria-label":"Close find widget",children:"\u2715"})]})}var lo={merge:"Merge",rebase:"Rebase","cherry-pick":"Cherry-pick",revert:"Revert"};function co(e){let{state:t,onShowFiles:n,onAskAgent:i}=e;if(!t)return null;let{kind:a,conflictedFiles:l}=t,r=l.length;return s("div",{className:"gg-banner gg-banner-operation",role:"status","data-testid":"gg-operation-banner",children:[o("strong",{children:a?`${lo[a]} in progress`:"Unresolved conflicts"}),r>0?s("button",{type:"button",className:"gg-banner-link",title:"Show the uncommitted changes",onClick:n,children:[r," conflicted ",r===1?"file":"files"]}):o("span",{children:"No unresolved conflicts"}),o("span",{className:"gg-banner-spacer"}),r>0&&o("button",{type:"button",className:"gg-btn",onClick:i,children:"\u2728 Ask agent to resolve"}),a&&o(hn,{...e,operation:a,hasConflicts:r>0})]})}function hn({operation:e,hasConflicts:t,onRunAction:n,onOpenDialog:i}){let a=lo[e];return s(X,{children:[o("button",{type:"button",className:"gg-btn gg-btn-primary",disabled:t,title:t?"Mark every conflicted file as resolved first":void 0,onClick:()=>n({kind:"operation-continue",operation:e}),children:"Continue"}),e!=="merge"&&o("button",{type:"button",className:"gg-btn",title:"Leave out the commit that stopped",onClick:()=>i({kind:"confirm-action",title:"Skip This Commit?",message:`The ${e} leaves out the commit it stopped on and discards the changes made while resolving it.`,confirmLabel:"Skip Commit",action:{kind:"operation-skip",operation:e}}),children:"Skip Commit\u2026"}),o("button",{type:"button",className:"gg-btn gg-btn-danger",onClick:()=>i({kind:"confirm-action",title:`Abort ${a}?`,message:`This returns the branch to its state before the ${e} and discards the conflict resolutions made so far.`,confirmLabel:`Abort ${a}`,action:{kind:"operation-abort",operation:e}}),children:"Abort\u2026"})]})}function go({open:e,remotes:t,repoSettings:n,globalSettings:i,onClose:a,onRunGitAction:l,onOpenDialog:r,onUpdateRepoSettings:d,onUpdateGlobalSettings:c,onExportRepoConfig:u}){let[m,g]=h(""),[x,f]=h(""),[b,v]=h(""),[w,S]=h("");return e?o("div",{className:"gg-modal-backdrop",onClick:a,children:s("div",{className:"gg-modal gg-modal-width-settings",onClick:y=>y.stopPropagation(),"data-testid":"gg-repo-settings-modal",children:[s("div",{className:"gg-modal-header",children:[o("span",{children:"Repository & Graph Settings"}),o("button",{type:"button",className:"gg-btn gg-btn-icon",onClick:a,children:"\u2715"})]}),s("div",{className:"gg-modal-body gg-gap-16",children:[s("div",{className:"gg-field",children:[s("label",{className:"gg-field-label",children:["Git Remotes (",t.length,")"]}),s("div",{className:"gg-flex-col gg-gap-6",children:[t.map(y=>s("div",{className:"gg-remote-card",children:[s("div",{className:"gg-overflow-hidden",children:[o("strong",{children:y.name}),o("div",{className:"gg-font-11 gg-text-secondary gg-ellipsis",children:y.fetchUrl})]}),s("div",{className:"gg-flex-row gg-gap-4 gg-flex-shrink-0",children:[o("button",{type:"button",className:"gg-btn",onClick:()=>l({kind:"remote-prune",name:y.name}),title:"Prune stale remote-tracking branches",children:"Prune"}),o("button",{type:"button",className:"gg-btn",onClick:()=>r({kind:"confirm-action",title:`Remove Remote ${y.name}?`,message:`This removes ${y.name} and its remote-tracking branches from this repository. Nothing is deleted on the server.`,confirmLabel:"Remove Remote",action:{kind:"remote-delete",name:y.name}}),title:"Remove Remote",children:"Delete"})]})]},y.name)),s("div",{className:"gg-flex-row gg-gap-6",children:[o("input",{type:"text",className:"gg-input gg-remote-name-width",placeholder:"upstream",value:m,onChange:y=>g(y.target.value)}),o("input",{type:"text",className:"gg-input gg-flex-1",placeholder:"https://github.com/org/repo.git",value:x,onChange:y=>f(y.target.value)}),o("button",{type:"button",className:"gg-btn gg-btn-primary",disabled:!m.trim()||!x.trim(),onClick:()=>{l({kind:"remote-add",name:m.trim(),url:x.trim(),fetch:!0}),g(""),f("")},children:"Add Remote"})]})]})]}),s("div",{className:"gg-field",children:[o("label",{className:"gg-field-label",children:"Pull Request Creation"}),s("div",{style:{display:"flex",gap:"8px"},children:[s("select",{className:"gg-select",value:n.pullRequestConfig.provider,onChange:y=>d({pullRequestConfig:{...n.pullRequestConfig,provider:y.target.value}}),children:[o("option",{value:"github",children:"GitHub"}),o("option",{value:"gitlab",children:"GitLab"}),o("option",{value:"bitbucket",children:"Bitbucket"}),o("option",{value:"custom",children:"Custom URL Template"})]}),o("input",{type:"text",className:"gg-input",placeholder:"Remote (origin)",value:n.pullRequestConfig.remoteName,onChange:y=>d({pullRequestConfig:{...n.pullRequestConfig,remoteName:y.target.value}})}),o("input",{type:"text",className:"gg-input",placeholder:"Target branch (main)",value:n.pullRequestConfig.targetBranch,onChange:y=>d({pullRequestConfig:{...n.pullRequestConfig,targetBranch:y.target.value}})})]})]}),s("div",{className:"gg-field",children:[s("label",{className:"gg-field-label",children:["Issue Linking Rules (",n.issueLinkingRules.length,")"]}),s("div",{className:"gg-flex-col gg-gap-6",children:[n.issueLinkingRules.map(y=>s("div",{className:"gg-issue-rule-row",children:[s("code",{children:["/",y.pattern,"/ \u2192 ",y.urlTemplate]}),o("button",{type:"button",className:"gg-btn",onClick:()=>d({issueLinkingRules:n.issueLinkingRules.filter(T=>T.id!==y.id)}),children:"Remove"})]},y.id)),s("div",{className:"gg-flex-row gg-gap-6",children:[o("input",{type:"text",className:"gg-input gg-issue-prefix-width",placeholder:"#(\\d+)",value:b,onChange:y=>v(y.target.value)}),o("input",{type:"text",className:"gg-input gg-flex-1",placeholder:"https://github.com/org/repo/issues/$1",value:w,onChange:y=>S(y.target.value)}),o("button",{type:"button",className:"gg-btn",disabled:!b.trim()||!w.trim(),onClick:()=>{let y={id:`rule-${Date.now()}`,pattern:b.trim(),urlTemplate:w.trim()};d({issueLinkingRules:[...n.issueLinkingRules,y]}),v(""),S("")},children:"Add Rule"})]})]})]}),s("div",{className:"gg-field",children:[o("label",{className:"gg-field-label",children:"Graph Display & Muting"}),s("label",{className:"gg-checkbox-row",children:[o("input",{type:"checkbox",checked:i.muteNonAncestors,onChange:y=>c({muteNonAncestors:y.target.checked})}),o("span",{children:"Dim commits that are not ancestors of HEAD"})]}),s("label",{className:"gg-checkbox-row",children:[o("input",{type:"checkbox",checked:i.muteMergeCommits,onChange:y=>c({muteMergeCommits:y.target.checked})}),o("span",{children:"Dim merge commits (commits with >1 parent)"})]}),s("div",{className:"gg-flex-row gg-gap-8 gg-margin-top-6",children:[s("select",{className:"gg-select",value:i.dateFormat,onChange:y=>c({dateFormat:y.target.value}),children:[o("option",{value:"relative",children:"Date Format: Relative"}),o("option",{value:"iso",children:"Date Format: ISO"}),o("option",{value:"datetime",children:"Date Format: Local Date/Time"})]}),s("select",{className:"gg-select",value:i.dateType,onChange:y=>c({dateType:y.target.value}),children:[o("option",{value:"author",children:"Show Author Date"}),o("option",{value:"commit",children:"Show Commit Date"})]})]})]})]}),s("div",{className:"gg-modal-footer",children:[o("button",{type:"button",className:"gg-btn",onClick:u,title:"Write .git-tree.json into the repository root",children:"Export .git-tree.json"}),o("button",{type:"button",className:"gg-btn gg-btn-primary",onClick:a,children:"Done"})]})]})}):null}function fn(){try{return st()}catch{return null}}function mo(e,t,n){let i=fn();return async a=>{await n.attempt(async()=>{n.info("Preparing agent draft\u2026");let l={...a},{prompt:r,title:d}=await t("draftAgentAboutCommit",l),{commitHash:c,filePath:u}=a;if(i?.openPanelAgent?.({draft:{prompt:r,view:u?`${c}:${u}`:c,...e?{projectId:e}:{}},title:d})){n.info(`Draft opened in side panel: ${d}`);return}let g=await t("askAgentAboutCommit",l);n.info(`Spawned Agent thread: ${g.title}`),i?.toThread?.(g.threadId)})}}var bn=260;function po(e,t){let[n,i]=h({...ye,...e}),[a,l]=h(null),r=L(n);r.current=n;let d=De(),c=L(!1),u=L(null);U(()=>{c.current||i({...ye,...e})},[e]);let m=K((x,f)=>{x.stopPropagation(),c.current=!0,l(f),d(x,{axis:"x",edge:"end",startSize:r.current[f]??u.current?.getBoundingClientRect().width??bn,limits:()=>xt[f],onResize:b=>i(v=>({...v,[f]:b})),onEnd:b=>{c.current=!1,l(null),t({...r.current,[f]:b})}})},[d,t]),g=K(x=>{let{description:f,...b}=r.current,v=x==="description"?b:{...r.current,[x]:ye[x]};i(v),t(v)},[t]);return{widths:n,activeColumn:a,descriptionRef:u,startResize:m,resetColumn:g}}function uo(e,t,n){let[i,a]=h(""),[l,r]=h(!1),[d,c]=h(!1),u=L(""),m=L(e);m.current=e;let g=()=>m.current!==e,x=()=>{a(""),r(!1),u.current=""};return U(x,[e]),{message:i,setMessage:a,amend:l,committing:d,changeAmend:async f=>{if(r(f),!f){i===u.current&&a("");return}i.trim()||await n.attempt(async()=>{let{details:b}=await e("getCommitDetails",{commitHash:"HEAD"});if(g())return;let v=[b.subject,b.body].filter(Boolean).join(`

`);u.current=v,a(w=>w.trim()?w:v)},g)},submit:async f=>{c(!0);let b=await t(f?{kind:"commit-uncommitted",message:i}:{kind:"commit-staged",message:i,amend:l});c(!1),b&&!g()&&x()}}}function xn(e,t){let n=t.trim().toLowerCase();return n?e.flatMap((i,a)=>[i.hash,i.abbreviatedHash,i.subject,i.authorName,i.authorEmail,...i.refs.map(r=>r.remote?`${r.remote}/${r.name}`:r.name)].join(" ").toLowerCase().includes(n)?[a]:[]):[]}function ho(e,t){let[n,i]=h(!1),[a,l]=h(""),[r,d]=h(0),c=Z(()=>xn(e,a),[e,a]),u=Z(()=>new Set(c),[c]),m=g=>{if(c.length===0)return;let x=(r+g+c.length)%c.length;d(x),t(c[x])};return{open:n,setOpen:i,query:a,matchCount:c.length,activeIndex:r,matchingRows:u,changeQuery:g=>{l(g),d(0)},next:()=>m(1),previous:()=>m(-1)}}function fo(e,t,n){let[i,a]=h(null),[l,r]=h(null),[d,c]=h(null),[u,m]=h(null),[g,x]=h(!1),[f,b]=h(null),[v,w]=h(null),[S,y]=h(void 0),[T,H]=h(null),[J,_]=h(!1),[E,F]=h(null),[Q,V]=h(!1),G=L(0),W=L(0),Y=L(null),O=l??i,C=l?i:null,j=async(R,$=S)=>{if(!O)return;let p=++W.current,N=()=>p!==W.current;V(!0),await t.attempt(async()=>{let z=await e("getFileContent",{commitHash:O,filePath:R,staged:$});N()||F(z)},N),N()||V(!1)},le=async R=>{if(!O)return;let $=++G.current,p=()=>$!==G.current;w(R.newPath),y(R.staged),_(!0),F(null),j(R.newPath,R.staged),await t.attempt(async()=>{let N=await e("getFileDiff",{commitHash:O,fromHash:C??void 0,filePath:R.newPath,oldPath:R.oldPath!==R.newPath?R.oldPath:void 0,staged:R.staged});p()||H(N)},p),p()||_(!1)},ce=async R=>{if(C&&C!==O){let p=await e("compareCommits",{fromHash:C,toHash:O});return R()?[]:(m(p.comparison),c(null),b(p.codeReview),p.comparison.fileChanges)}let $=await e("getCommitDetails",{commitHash:i});return R()?[]:(c($.details),m(null),b($.codeReview),$.details.fileChanges)};U(()=>{let R={callRepo:e,selection:`${i}..${l}`},$=Y.current?.callRepo===e&&Y.current.selection===R.selection;if(Y.current=R,$||(G.current+=1,W.current+=1,_(!1),V(!1),w(null),y(void 0),H(null),F(null)),!i){c(null),m(null),b(null);return}let p=!1,N=()=>p;return $||x(!0),t.attempt(async()=>{let z=await ce(N);if(p)return;let de=z.filter(ue=>$&&ue.newPath===v),ge=de.find(ue=>ue.staged===S)??de[0]??z[0];ge?le(ge):$&&ie(null)},N).then(()=>{p||x(!1)}),()=>{p=!0}},[e,i,l,i==="*"||l==="*"?n:null]);let te=async(R,$,p)=>{i&&await t.attempt(async()=>p(await e(R,{fromHash:C,toHash:O,...$})))},ie=K(R=>{a(R),r(null)},[]);return{selectedHash:i,compareWithHash:l,fromHash:C,toHash:O,details:d,comparison:u,loadingDetails:g,codeReview:f,selectedFilePath:v,selectedFileStaged:S,fileDiff:T,loadingDiff:J,fileContent:E,loadingContent:Q,select:ie,moveTo:a,click:(R,$)=>{$&&i&&i!==R?r(R):ie(i===R&&!l?null:R)},selectFile:le,loadFileContent:j,startReview:()=>te("codeReviewStart",{},b),toggleReviewedFile:(R,$)=>te("codeReviewToggleFile",{filePath:R,reviewed:$},b),endReview:()=>te("codeReviewEnd",{},()=>b(null))}}function bo(e,t){let n=he(),{callRepo:i,origin:a,reload:l,applyGlobalSettings:r}=e,[d,c]=h(!1),u=K(async m=>{await t.attempt(async()=>{await n.call("updateGlobalSettings",{patch:m}),r(m)})},[n,t,r]);return{initializing:d,updateGlobalSettings:u,run:async m=>{let g=!1;return t.clear(),await t.attempt(async()=>{try{let x=await i("runGitAction",{origin:a,action:m});g=!0,x?.notice&&t.info(x.notice)}finally{await l()}}),g},initRepo:async()=>{!e.projectId||d||(c(!0),t.clear(),await t.attempt(async()=>{await i("runGitAction",{subRepoRelPath:"",origin:a,action:"init"}),await e.rediscover()}),c(!1))},updateRepoSettings:async m=>{await t.attempt(async()=>{await i("updateRepoSettings",{origin:a,patch:m}),await l()})},exportRepoConfig:async()=>{await t.attempt(async()=>{let m=await i("exportRepoConfig");t.info(`Exported repository config to ${m.filePath}`)})},openPullRequest:async m=>{await t.attempt(async()=>{let g=await i("buildPullRequestUrl",{sourceBranch:m});g.url?window.open(g.url,"_blank","noopener,noreferrer"):t.error("Could not derive a Pull Request URL from the configured remote.")})}}}function Xe(e){return e instanceof Error?e.message:String(e)}function xo(){let[e,t]=h(null),n=Z(()=>({info:i=>t({kind:"info",text:i}),error:i=>t({kind:"error",text:i}),clear:()=>t(null),async attempt(i,a){try{await i()}catch(l){a?.()||t({kind:"error",text:Xe(l)})}}}),[]);return{banner:e,notifier:n}}function vn(){try{return rt().projectId}catch{return null}}function vo(e){let t=he(),n=vn(),[i,a]=h([]),[l,r]=h(e||n||"");return U(()=>{e||l||t.call("listProjects").then(d=>{let c=Array.isArray(d)?d:[];a(c),c.length>0&&r(c[0].id)}).catch(()=>{})},[e,l,t]),{projects:i,projectId:e||l||n||"",selectProject:r}}var yn=[];function yo(e){let t=he(),[n,i]=h([]),[a,l]=h(""),[r,d]=h(null),[c,u]=h(void 0),[m,g]=h(!0),[x,f]=h(null),b=L(0),v=L(`tab-${Math.random().toString(36).slice(2)}`),w=K(async(E={})=>{let F=E.projectId??e;if(!F){g(!1);return}let Q=++b.current,V=()=>Q!==b.current;g(!0),f(null);try{let G=await t.call("discoverRepos",{projectId:F});if(V())return;let W=Array.isArray(G)?G:G?.repos??[];if(i(W),W.length===0){d(null);return}let Y=W.some(j=>j.relPath===a),O=E.relPath??(Y?a:W[0].relPath);l(O);let C=await t.call("loadGraph",{projectId:F,subRepoRelPath:O,maxCommits:E.maxCommits??c});V()||d(C)}catch(G){V()||f(Xe(G))}finally{V()||g(!1)}},[e,t,a,c]),S=K(()=>w({relPath:a}),[w,a]);U(()=>{w()},[e]),at("git-tree:changed",E=>{let F=E;F?.origin&&F.origin===v.current||(!F?.projectId||F.projectId===e)&&S()});let y=L(t);y.current=t;let T=K(async(E,F={})=>await y.current.call(E,{projectId:e,subRepoRelPath:a,...F}),[e,a]),H=r?.globalSettings??ze,J=c??H.initialLoadCommits,_=H.loadMoreCommits||ze.loadMoreCommits;return{projectId:e,repos:n,relPath:a,graph:r,commits:r?.commits??yn,globalSettings:H,repoSettings:r?.repoSettings??vt,loading:m,loadError:x,origin:v.current,callRepo:T,reload:S,loadProject:E=>w({projectId:E}),selectRepo:E=>(l(E),w({relPath:E})),rediscover:()=>w(),canLoadMore:!!r?.hasMore&&J<2e3,pageSize:_,loadMore:()=>{let E=Math.min(2e3,J+_);return u(E),w({relPath:a,maxCommits:E})},applyGlobalSettings:K(E=>{d(F=>F&&{...F,globalSettings:{...F.globalSettings,...E}})},[])}}function wn(e,t){return e.loading&&!e.graph?o("div",{className:"gg-empty",children:"Loading Git Tree\u2026"}):e.loadError?s("div",{className:"gg-empty",children:[s("div",{children:["Failed to load Git Tree: ",e.loadError]}),o("button",{type:"button",className:"gg-btn",style:{marginTop:"8px"},onClick:()=>{e.reload()},children:"Retry"})]}):e.repos.length===0?s("div",{className:"gg-empty",style:{gap:"12px"},children:[o("div",{children:"No Git repositories found in this project."}),o("button",{type:"button",className:"gg-btn gg-btn-primary","data-testid":"gg-init-repo-btn",disabled:t.initializing,onClick:()=>{t.initRepo()},children:t.initializing?"Initializing\u2026":"Initialize Git Repository"})]}):e.commits.length===0?o("div",{className:"gg-empty",children:e.graph?.headHash?"No commits match the current branch filters.":"Repository initialized with no commits or uncommitted changes yet."}):null}function wo({projectId:e,headerActions:t}){let{projects:n,projectId:i,selectProject:a}=vo(e),{banner:l,notifier:r}=xo(),d=yo(i),{graph:c,commits:u,globalSettings:m,repoSettings:g,callRepo:x}=d,f=fo(x,r,u),b=bo(d,r),v=uo(x,b.run,r),w=mo(i,x,r),{updateGlobalSettings:S}=b,y=po(m.columnWidths,K(p=>{S({columnWidths:p})},[S])),[T,H]=h(null),[J,_]=h(null),[E,F]=h(!1),Q=L(null),V=p=>{let N=Q.current;if(!N)return;let z=Math.max(0,p*fe-N.clientHeight/3);N.scrollTo?.({top:z,behavior:"smooth"})},G=ho(u,p=>{f.moveTo(u[p].hash),V(p)}),W=c?.headHash??null,Y=c?.currentBranch??null,O=c?.remotes??[],C=()=>{let p=u.findIndex(N=>N.hash===W);p<0||(f.select(W),V(p))},j=async(p,N)=>{p?await dt(p)?r.info(`${N} copied to clipboard.`):r.error(`Could not copy ${N.toLowerCase()}.`):r.info(`Nothing to copy: ${N} is empty.`)},le=async p=>{_({kind:"tag-details",tagName:p,details:null}),await r.attempt(async()=>{let N=await x("getTagDetails",{tagName:p});_(z=>z?.kind==="tag-details"&&z.tagName===p?{...z,details:N}:z)})},ce=()=>{T?H(null):J?_(null):G.open?G.setOpen(!1):f.selectedHash&&f.select(null)},pe=p=>{let N=u.findIndex(de=>de.hash===f.selectedHash),z=Math.max(0,Math.min(u.length-1,N+p));f.select(u[z].hash)},te=p=>{let N={f:()=>G.setOpen(!0),h:C,r:()=>{d.reload()}},z=p.ctrlKey||p.metaKey?N[p.key.toLowerCase()]:void 0;z?(p.preventDefault(),z()):p.key==="Escape"?ce():(p.key==="ArrowDown"||p.key==="ArrowUp")&&u.length>0&&(p.preventDefault(),pe(p.key==="ArrowDown"?1:-1))},ie=({newPath:p,untracked:N})=>_({kind:"confirm-action",title:N?"Delete Untracked File?":"Discard Changes?",message:N?`This deletes ${p}. It was never committed, so this cannot be undone.`:`This discards the unstaged changes in ${p}. Staged changes are kept. This cannot be undone.`,confirmLabel:N?"Delete File":"Discard Changes",action:{kind:"discard-files",filePaths:[p]}}),R=m.commitDetailsLocation==="inline",$=f.selectedHash?o(At,{mode:f.compareWithHash?"comparison":"single",details:f.details,comparison:f.comparison,loading:f.loadingDetails,inline:R,fileViewType:m.fileViewType,compactFolders:m.compactFolders,diffViewMode:m.diffViewMode,dateFormat:m.dateFormat,issueRules:g.issueLinkingRules,codeReview:f.codeReview,selectedFilePath:f.selectedFilePath,selectedFileStaged:f.selectedFileStaged,fileDiff:f.fileDiff,loadingDiff:f.loadingDiff,fileContent:f.fileContent,loadingContent:f.loadingContent,onSelectFile:p=>{f.selectFile(p)},onLoadFileContent:p=>{f.loadFileContent(p)},onMarkResolved:p=>{b.run({kind:"mark-resolved",filePath:p})},staging:{onStage:p=>{b.run({kind:"stage-files",filePaths:p})},onUnstage:p=>{b.run({kind:"unstage-files",filePaths:p})},onDiscard:ie},commitBox:o(mt,{files:f.details?.fileChanges??[],operation:c?.operation??null,canAmend:!!W,draft:v}),onChangeFileViewType:p=>{S({fileViewType:p})},onToggleCompactFolders:()=>{S({compactFolders:!m.compactFolders})},onChangeDiffViewMode:p=>{S({diffViewMode:p})},onStartCodeReview:()=>{f.startReview()},onToggleReviewedFile:(p,N)=>{f.toggleReviewedFile(p,N)},onEndCodeReview:()=>{f.endReview()},onSelectParentHash:p=>{f.select(p);let N=u.findIndex(z=>z.hash===p);N>=0&&V(N)},onAskAgent:p=>{w({commitHash:f.toHash??"*",fromHash:f.fromHash??void 0,filePath:p})},onCopyText:j,onClose:()=>f.select(null)}):null;return s("div",{className:"gg-root",tabIndex:0,onKeyDown:te,"data-testid":"gg-project-tab",children:[o(zt,{projects:n,selectedProjectId:i,onSelectProject:p=>{a(p),f.select(null),d.loadProject(p)},repos:d.repos,selectedRepoRelPath:d.relPath,onSelectRepo:p=>{f.select(null),d.selectRepo(p)},branches:c?.branches??[],remoteBranches:c?.remoteBranches??[],repoSettings:g,globalSettings:m,loading:d.loading,findOpen:G.open,headerActions:t,onUpdateRepoSettings:p=>{b.updateRepoSettings(p)},onUpdateGlobalSettings:p=>{S(p)},onFetch:()=>{b.run({kind:"fetch",prune:m.fetchAndPrune,pruneTags:m.fetchAndPruneTags})},onPush:()=>{Y&&_({kind:"push-branch",branchName:Y})},canPush:!!Y,onScrollToHead:C,onToggleFind:()=>G.setOpen(p=>!p),onOpenRepoSettings:()=>F(!0),onRefresh:()=>{d.reload()}}),l&&s("div",{className:`gg-banner ${l.kind==="error"?"gg-banner-error":"gg-banner-info"}`,"data-testid":"gg-banner",children:[o("span",{children:l.text}),o("button",{type:"button",className:"gg-btn gg-btn-icon",onClick:r.clear,children:"\u2715"})]}),o(co,{state:c?.operation??null,onRunAction:p=>{b.run(p)},onOpenDialog:_,onShowFiles:()=>f.select("*"),onAskAgent:()=>{w({commitHash:"*",topic:"conflicts"})}}),s("div",{className:"gg-workspace",children:[G.open&&o(so,{query:G.query,matchCount:G.matchCount,activeMatchIndex:G.activeIndex,onChangeQuery:G.changeQuery,onNext:G.next,onPrev:G.previous,onClose:()=>G.setOpen(!1)}),o(It,{commits:u,headHash:W,settings:m,issueRules:g.issueLinkingRules,columns:y,selectedHash:f.selectedHash,compareWithHash:f.compareWithHash,matchingRows:G.matchingRows,inlineDetails:R?$:null,placeholder:wn(d,b),loadMore:d.canLoadMore?{label:`Load ${d.pageSize} More Commits`,onClick:()=>{d.loadMore()}}:null,scrollRef:Q,onClick:f.click,onOpenMenu:H,onCheckoutBranch:p=>{b.run({kind:"checkout-branch",branchName:p})}}),!R&&$]}),o(Ht,{target:T,currentBranch:Y,hasCommits:u.some(p=>!p.isUncommitted),onClose:()=>H(null),onRunAction:p=>{b.run(p)},onOpenDialog:_,onOpenPullRequest:p=>{b.openPullRequest(p)},onViewTagDetails:p=>{le(p)},onCopyText:j,onAskAgent:(p,N)=>{w({commitHash:p,filePath:N})}}),o(go,{open:E,remotes:O,repoSettings:g,globalSettings:m,onClose:()=>F(!1),onRunGitAction:p=>{b.run(p)},onOpenDialog:_,onUpdateRepoSettings:p=>{b.updateRepoSettings(p)},onUpdateGlobalSettings:p=>{S(p)},onExportRepoConfig:()=>{b.exportRepoConfig()}}),o(ro,{dialog:J,remotes:O,currentBranch:Y,onClose:()=>_(null),onRunAction:p=>{b.run(p)}})]})}var Co="zcc-ext-git-tree-styles";function Cn(){if(typeof document>"u"||document.getElementById(Co))return;let e=document.createElement("style");e.id=Co,e.textContent=lt,document.head.appendChild(e)}var js=it(e=>{Cn(),e.slots.projectTab({id:"git-tree",label:"Git Tree",icon:"GitBranch",order:40,global:!1,header:"custom",detachable:!0,component:wo,detachedPlaceholder:Ke}),e.slots.commandPaletteAction({id:"open-git-tree",title:"Git Tree: View Git Tree",isAvailable:t=>!!t.projectId,run:t=>{t.projectId&&t.toProject(t.projectId,{tabId:"git-tree"})}})});export{js as default};
