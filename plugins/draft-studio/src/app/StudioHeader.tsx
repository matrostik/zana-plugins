import React from 'react';
import type { StudioTabId } from './historyNavigation.ts';
import { DRAFT_STUDIO_STYLES } from './studioStyles.ts';

export function TitleMarkGlyph(): React.ReactElement {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 2l2.1 5.9L20 10l-5.9 2.1L12 18l-2.1-5.9L4 10l5.9-2.1L12 2Zm7 13 1.1 2.9L23 19l-2.9 1.1L19 23l-1.1-2.9L15 19l2.9-1.1L19 15Z" />
    </svg>
  );
}

export function MicGlyph(): React.ReactElement {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 14a3 3 0 0 0 3-3V5a3 3 0 1 0-6 0v6a3 3 0 0 0 3 3Zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V21h2v-3.08A7 7 0 0 0 19 11h-2Z" />
    </svg>
  );
}

export function StopGlyph(): React.ReactElement {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="6" y="6" width="12" height="12" rx="2" />
    </svg>
  );
}

export function MicOffGlyph(): React.ReactElement {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M19 11h-2a5 5 0 0 1-.82 2.75l1.46 1.46A6.96 6.96 0 0 0 19 11Zm-4 .17V5a3 3 0 0 0-5.88-.82L15 10.06v1.11ZM4.27 3 3 4.27l6 6V11a3 3 0 0 0 4.44 2.63l1.64 1.64A4.96 4.96 0 0 1 12 16a5 5 0 0 1-5-5H5a7 7 0 0 0 6 6.92V21h2v-3.08a6.9 6.9 0 0 0 3.44-1.3l3.29 3.29L21 18.64 4.27 3Z" />
    </svg>
  );
}

function StudioBrandTitle({ showProjectBadge }: { showProjectBadge: boolean }): React.ReactElement {
  return (
    <>
      <span className="ds-header-title">
        <span className="ds-header-title-mark" aria-hidden="true">
          <TitleMarkGlyph />
        </span>
        <span>Draft Studio</span>
      </span>
      {showProjectBadge ? <span className="ds-badge ds-badge-project">Project</span> : null}
    </>
  );
}

function StudioHeaderNav({
  settingsOpen,
  activeTab,
  onSelectTab
}: {
  settingsOpen: boolean;
  activeTab: StudioTabId;
  onSelectTab: (tab: StudioTabId) => void;
}): React.ReactElement {
  const isSelected = (tab: StudioTabId) => !settingsOpen && activeTab === tab;
  return (
    <nav className="ds-header-nav" role="tablist" aria-label="Draft Studio views">
      <button
        type="button"
        role="tab"
        aria-selected={isSelected('studio')}
        className={`ds-header-tab ${isSelected('studio') ? 'active' : ''}`}
        onClick={() => onSelectTab('studio')}
      >
        Studio
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={isSelected('history')}
        className={`ds-header-tab ${isSelected('history') ? 'active' : ''}`}
        onClick={() => onSelectTab('history')}
      >
        History
      </button>
    </nav>
  );
}

export function StudioHeader({
  projectId,
  settingsOpen,
  activeTab,
  headerActions,
  onSelectTab,
  onToggleSettings
}: {
  projectId?: string;
  settingsOpen: boolean;
  activeTab: StudioTabId;
  headerActions?: React.ReactNode;
  onSelectTab: (tab: StudioTabId) => void;
  onToggleSettings: () => void;
}): React.ReactElement {
  return (
    <header className="ds-header">
      <div className="ds-header-left">
        <StudioBrandTitle showProjectBadge={Boolean(projectId)} />
        <span className="ds-header-divider" aria-hidden="true" />
        <StudioHeaderNav settingsOpen={settingsOpen} activeTab={activeTab} onSelectTab={onSelectTab} />
      </div>
      <div className="ds-header-actions">
        <button type="button" className="ds-btn ds-btn-ghost" aria-pressed={settingsOpen} onClick={onToggleSettings}>
          Settings
        </button>
        {headerActions}
      </div>
    </header>
  );
}

export function StudioOverwriteBanner({
  onCancel,
  onConfirm
}: {
  onCancel: () => void;
  onConfirm: () => void;
}): React.ReactElement {
  return (
    <div className="ds-overwrite-banner" role="alertdialog" aria-label="Confirm overwrite studio draft">
      <span>Replace your current Studio draft with this history entry?</span>
      <div className="ds-overwrite-actions">
        <button type="button" className="ds-btn" onClick={onCancel}>
          Cancel
        </button>
        <button type="button" className="ds-btn ds-btn-primary" onClick={onConfirm}>
          Replace Draft
        </button>
      </div>
    </div>
  );
}

export function StudioHiddenNotice({
  pluginId,
  headerActions,
  reenablingProjectTab,
  reenableError,
  onReenable
}: {
  pluginId?: string;
  headerActions?: React.ReactNode;
  reenablingProjectTab: boolean;
  reenableError: string | null;
  onReenable: () => void;
}): React.ReactElement {
  return (
    <div className="ds-container">
      <style>{DRAFT_STUDIO_STYLES}</style>
      <header className="ds-header">
        <div className="ds-header-left">
          <StudioBrandTitle showProjectBadge />
        </div>
        {headerActions ? <div className="ds-header-actions">{headerActions}</div> : null}
      </header>
      <div className="ds-empty-state" data-testid="ds-project-hidden-notice">
        <div className="ds-empty-card">
          <div className="ds-empty-icon">
            <MicOffGlyph />
          </div>
          <div style={{ fontSize: 14, fontWeight: 600 }}>Draft Studio is hidden in projects</div>
          <div style={{ fontSize: 12, color: 'var(--ds-text-muted)', lineHeight: 1.45 }}>
            You disabled the project tab in Draft Studio plugin settings. Re-enable it anytime to use project-scoped drafts here.
          </div>
          {reenableError ? (
            <div role="alert" style={{ fontSize: 11, color: 'var(--ds-danger)' }}>
              {reenableError}
            </div>
          ) : null}
          {pluginId ? (
            <button type="button" className="ds-btn ds-btn-primary" disabled={reenablingProjectTab} onClick={onReenable}>
              {reenablingProjectTab ? 'Enabling…' : 'Enable Draft Studio in Projects'}
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
