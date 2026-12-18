import React, { useState } from 'react';
import type { DraftStudioVisibilitySettings } from '../shared/visibility.ts';
import { ensureStylesInjected } from './injectStyles.ts';
import { DRAFT_STUDIO_PLUGIN_ID, updatePluginSettings, useVisibilitySettings } from './safeSdk.ts';

export interface VisibilitySettingsSectionProps {
  pluginId?: string;
}

function VisibilityHeader({ statusMessage }: { statusMessage: string | null }): React.ReactElement {
  return (
    <div className="ds-vis-header">
      <div>
        <h3 id="ds-visibility-heading" className="ds-vis-title">
          Where Draft Studio Appears
        </h3>
        <p className="ds-vis-subtitle">
          Control whether Draft Studio appears inside Projects and in chat composers.
        </p>
      </div>
      <div className="ds-vis-status-slot">
        {statusMessage ? (
          <span role="status" className="ds-vis-status">
            {statusMessage}
          </span>
        ) : null}
      </div>
    </div>
  );
}

function VisibilitySwitchRow({
  labelId,
  title,
  helpText,
  checked,
  disabled,
  onToggle
}: {
  labelId: string;
  title: string;
  helpText: string;
  checked: boolean;
  disabled: boolean;
  onToggle: () => void;
}): React.ReactElement {
  return (
    <div className="ds-toggle-card">
      <div className="ds-toggle-copy">
        <span id={labelId} className="ds-toggle-title">
          {title}
        </span>
        <small className="ds-vis-help">{helpText}</small>
      </div>
      <button
        type="button"
        className="ds-switch"
        role="switch"
        aria-checked={checked}
        aria-labelledby={labelId}
        disabled={disabled}
        onClick={onToggle}
      />
    </div>
  );
}

/**
 * Renders Draft Studio surface & placement controls inside Zana's Plugin Settings
 * (and inside Draft Studio Settings when hosted with a pluginId).
 */
export function VisibilitySettingsSection(_props: VisibilitySettingsSectionProps): React.ReactElement {
  ensureStylesInjected();
  const visibility = useVisibilitySettings();
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const applyPatch = async (patch: Partial<DraftStudioVisibilitySettings>) => {
    setSaving(true);
    setErrorMessage(null);
    setStatusMessage('Saving…');
    try {
      await updatePluginSettings(DRAFT_STUDIO_PLUGIN_ID, patch);
      setStatusMessage('Saved');
    } catch (err) {
      setStatusMessage(null);
      setErrorMessage(err instanceof Error ? err.message : 'Could not update visibility settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="ds-vis-section" aria-labelledby="ds-visibility-heading">
      <VisibilityHeader statusMessage={statusMessage} />
      {errorMessage ? <div role="alert" className="ds-vis-error">{errorMessage}</div> : null}
      <div className="ds-vis-controls">
        <VisibilitySwitchRow
          labelId="ds-vis-projects-label"
          title="Draft Studio tab in projects"
          helpText="Display a dedicated Draft Studio tab inside each project with project-scoped drafts."
          checked={visibility.showInProjects}
          disabled={saving}
          onToggle={() => void applyPatch({ showInProjects: !visibility.showInProjects })}
        />
        <VisibilitySwitchRow
          labelId="ds-vis-mic-label"
          title="Composer mic button"
          helpText="Show the voice dictation mic button inside chat composers."
          checked={visibility.composerMicEnabled}
          disabled={saving}
          onToggle={() => void applyPatch({ composerMicEnabled: !visibility.composerMicEnabled })}
        />
      </div>
      <p className="ds-vis-note">
        Tip: You can hide or reorder the global <strong>Draft Studio</strong> item in Zana’s left sidebar using Zana’s sidebar customize menu.
      </p>
    </section>
  );
}
