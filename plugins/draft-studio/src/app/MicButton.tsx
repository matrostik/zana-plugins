import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { formatShortModelLabel } from '../shared/cleanupPreferences.ts';
import { DRAFT_STUDIO_PANEL_PATH, TONE_IDS } from '../shared/protocol.ts';
import { isComposerMicVisible } from '../shared/visibility.ts';
import type { DictationPhase } from './dictationMachine.ts';
import { GroupedModelSelect } from './GroupedModelSelect.tsx';
import { requestPendingStudioSettings } from './historyNavigation.ts';
import { ensureStylesInjected } from './injectStyles.ts';
import { resolveSelectedModelOption, type ResolvedModelSelection } from './providerOptions.ts';
import { defaultStartSession, type RecordingSession, type StartRecordingOptions } from './recorder.ts';
import {
  useSafeComposerView,
  useSafeRpc,
  useSafeZccContext,
  useSafeZccNavigate,
  useVisibilitySettings
} from './safeSdk.ts';
import { CLEANUP_TONE_LABELS, type ProviderOption } from './studioConstants.ts';
import { resolveDictationScope, useDictation, type DictationPreferences } from './useDictation.ts';
import { useModelCatalog } from './useModelCatalog.ts';
import { resolveGroupedModelSelection } from './useStudioModels.ts';

export { ensureStylesInjected };

export interface MicButtonProps {
  /** Starts a recording. Defaults to the browser microphone; tests inject a fake. */
  startSession?: (options?: StartRecordingOptions) => Promise<RecordingSession>;
}

const BUTTON_LABEL = 'Dictation';

const PHASE_TITLES: Record<DictationPhase, string> = {
  idle: 'Start dictation',
  starting: 'Stop dictation',
  recording: 'Stop dictation',
  processing: 'Transcribing',
  error: 'Start dictation'
};

const STT_DISPLAY_LABELS: Readonly<Record<string, string>> = {
  system: 'Zana Voice',
  'local-whisper': 'Local Whisper',
  openai: 'OpenAI',
  'google-gemini': 'Google Gemini'
};

const SR_ONLY_STYLE: React.CSSProperties = {
  position: 'absolute',
  width: 1,
  height: 1,
  padding: 0,
  margin: -1,
  overflow: 'hidden',
  clip: 'rect(0, 0, 0, 0)',
  whiteSpace: 'nowrap',
  border: 0
};

function usePopoverDismiss(
  popoverOpen: boolean,
  containerRef: React.RefObject<HTMLDivElement | null>,
  onClose: () => void
): void {
  useEffect(() => {
    if (!popoverOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    const handlePointerDown = (e: Event) => {
      const target = e.target as Node | null;
      if (containerRef.current && target && !containerRef.current.contains(target)) {
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('mousedown', handlePointerDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('mousedown', handlePointerDown);
    };
  }, [containerRef, onClose, popoverOpen]);
}

function MicPopover({
  preferences,
  providerOptions,
  selectedModel,
  isLoadingModels,
  popoverError,
  sttLabel,
  onToggleCleanup,
  onSelectModel,
  onRefreshModels,
  onSelectTone,
  onOpenSettings
}: {
  preferences: DictationPreferences;
  providerOptions: ProviderOption[];
  selectedModel: ResolvedModelSelection;
  isLoadingModels: boolean;
  popoverError: string | null;
  sttLabel: string;
  onToggleCleanup: () => void;
  onSelectModel: (rawValue: string) => void;
  onRefreshModels: () => void;
  onSelectTone: (tone: string) => void;
  onOpenSettings: () => void;
}): React.ReactElement {
  const enabled = preferences.cleanupEnabled;
  const customOption = selectedModel.isCustomOption
    ? { value: selectedModel.encodedValue, label: `${selectedModel.providerDisplayName} · ${selectedModel.modelLabel}` }
    : null;

  return (
    <div
      className="ds-mic-popover"
      role="dialog"
      aria-label="Dictation text improvement"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="ds-mic-popover-toggle-row">
        <span id="ds-mic-popover-improve-label" className="ds-mic-popover-toggle-label">
          Improve dictated text
        </span>
        <button
          type="button"
          className="ds-switch ds-mic-popover-switch"
          role="switch"
          aria-checked={enabled}
          aria-labelledby="ds-mic-popover-improve-label"
          onClick={onToggleCleanup}
        />
      </div>

      <div className={`ds-mic-popover-field ${enabled ? '' : 'disabled'}`}>
        <label htmlFor="ds-mic-popover-model" className="ds-mic-popover-label">Model</label>
        <GroupedModelSelect
          id="ds-mic-popover-model"
          ariaLabel="Cleanup model"
          value={selectedModel.encodedValue}
          providerOptions={providerOptions}
          customOption={customOption}
          disabled={!enabled}
          isLoading={isLoadingModels}
          refreshDisabled={!enabled || isLoadingModels}
          rowClassName="ds-mic-popover-model-row"
          selectClassName="ds-mic-popover-select"
          refreshClassName="ds-mic-popover-refresh"
          onChange={onSelectModel}
          onRefresh={onRefreshModels}
        />
      </div>

      <div className={`ds-mic-popover-field ${enabled ? '' : 'disabled'}`}>
        <label htmlFor="ds-mic-popover-tone" className="ds-mic-popover-label">Cleanup tone</label>
        <select
          id="ds-mic-popover-tone"
          className="ds-mic-popover-select"
          aria-label="Cleanup tone"
          value={preferences.tone}
          disabled={!enabled}
          onChange={(e) => onSelectTone(e.target.value)}
        >
          {TONE_IDS.map((toneId) => (
            <option key={toneId} value={toneId}>
              {CLEANUP_TONE_LABELS[toneId] ?? toneId}
            </option>
          ))}
        </select>
      </div>

      {popoverError ? (
        <div role="alert" className="ds-mic-popover-error">
          {popoverError}
        </div>
      ) : null}

      <div className="ds-mic-popover-footer">
        <span className="ds-mic-popover-speech" title={`Speech-to-text: ${sttLabel}`}>
          Speech: {sttLabel}
        </span>
        <button type="button" className="ds-mic-popover-settings-btn" onClick={onOpenSettings}>
          Open Settings
        </button>
      </div>
    </div>
  );
}

function MicPrimaryActionButton({
  phase,
  isActive,
  isNotice,
  onClick
}: {
  phase: DictationPhase;
  isActive: boolean;
  isNotice: boolean;
  onClick: () => void;
}): React.ReactElement {
  return (
    <button
      type="button"
      className={`ds-mic-button ds-mic-${phase} ${isActive ? 'ds-pill-btn-stop' : 'ds-idle-icon'}`}
      aria-label={BUTTON_LABEL}
      aria-pressed={phase === 'recording' || phase === 'starting'}
      title={PHASE_TITLES[phase]}
      disabled={phase === 'processing'}
      onClick={onClick}
      style={isNotice ? { display: 'none' } : undefined}
    >
      {phase === 'idle' || phase === 'error' ? (
        <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false">
          <path d="M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3Zm-7 9a7 7 0 0 0 14 0h-2a5 5 0 0 1-10 0H5Zm6 9h2v-3h-2v3Z" fill="currentColor" />
        </svg>
      ) : phase === 'processing' ? (
        <span className="ds-mic-spinner" aria-hidden="true" />
      ) : (
        <svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true" focusable="false">
          <rect x="6" y="6" width="12" height="12" rx="2.5" fill="currentColor" />
        </svg>
      )}
    </button>
  );
}

function MicSplitModeTrigger({
  cleanupEnabled,
  shortModelLabel,
  popoverOpen,
  tooltip,
  onToggle
}: {
  cleanupEnabled: boolean;
  shortModelLabel: string;
  popoverOpen: boolean;
  tooltip: string;
  onToggle: () => void;
}): React.ReactElement {
  return (
    <>
      <span className="ds-mic-split-divider" aria-hidden="true" />
      <button
        type="button"
        className={`ds-mic-mode-btn ${cleanupEnabled ? 'ds-mic-mode-on' : 'ds-mic-mode-raw'}`}
        aria-label="Text improvement settings"
        aria-expanded={popoverOpen}
        aria-haspopup="dialog"
        title={tooltip}
        onClick={onToggle}
      >
        {cleanupEnabled ? <span className="ds-mic-mode-sparkle" aria-hidden="true">✨</span> : null}
        <span className="ds-mic-mode-label">{cleanupEnabled ? shortModelLabel : 'Raw'}</span>
        <span className="ds-mic-mode-caret" aria-hidden="true">▾</span>
      </button>
    </>
  );
}

function MicActivePhaseDetails({
  phase,
  formattedTime,
  level,
  seconds,
  autoStopped,
  processingStatusText,
  onCancel
}: {
  phase: DictationPhase;
  formattedTime: string;
  level: number | null;
  seconds: number;
  autoStopped: boolean;
  processingStatusText: string;
  onCancel: () => void;
}): React.ReactElement | null {
  return (
    <>
      {phase === 'starting' ? (
        <>
          <div className="ds-pill-timer-badge">
            <div className="ds-pill-dot ds-pill-dot-starting" />
            <span className="ds-pill-timer-text">0:00</span>
          </div>
          <div className="ds-pill-center" role="status">
            <span className="ds-mic-spinner" aria-hidden="true" />
            <span className="ds-pill-status">Requesting microphone…</span>
          </div>
        </>
      ) : null}

      {phase === 'recording' ? (
        <>
          <div className="ds-pill-timer-badge">
            <div className="ds-pill-dot" />
            <span className="ds-pill-timer-text">
              <span className="ds-sr-only" style={SR_ONLY_STYLE}>Recording </span>
              {formattedTime}
            </span>
          </div>
          <div className="ds-pill-center" role="status">
            {level === null ? <span className="ds-sr-only" style={SR_ONLY_STYLE}>Audio meter unavailable</span> : null}
            <span
              className={`ds-pill-waveform ${level === null ? 'animated' : ''}`}
              aria-label="Microphone audio activity"
              role="meter"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round((level ?? 0.3) * 100)}
            >
              {[0.4, 0.7, 1, 0.7, 0.4].map((scale, index) => (
                <span
                  key={index}
                  className="ds-pill-waveform-bar"
                  style={level !== null ? { height: `${Math.max(3, level * scale * 20)}px` } : undefined}
                />
              ))}
            </span>
            <span className="ds-pill-status">Listening...</span>
            {level !== null && level < 0.015 && seconds >= 5 ? (
              <span className="ds-mic-quiet-warning">No audio detected — check your microphone.</span>
            ) : null}
          </div>
        </>
      ) : null}

      {phase === 'processing' ? (
        <>
          <div className="ds-pill-timer-badge">
            <span className="ds-pill-timer-text">{formattedTime}</span>
          </div>
          <div className="ds-pill-center" role="status">
            <span className="ds-pill-status">
              <span className="ds-mic-spinner" aria-hidden="true" /> {autoStopped ? 'Recording limit reached. ' : ''}{processingStatusText}
            </span>
          </div>
        </>
      ) : null}

      {phase === 'starting' || phase === 'recording' ? (
        <button
          type="button"
          className="ds-mic-cancel ds-pill-btn-cancel"
          onClick={onCancel}
          aria-label="Cancel recording"
          title="Cancel recording"
        >
          <svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true" focusable="false">
            <path d="M18 6L6 18M6 6l12 12" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
          </svg>
        </button>
      ) : null}
    </>
  );
}

/**
 * Composer action: split capsule pill with one-click mic dictation on the left and a compact
 * AI text-improvement indicator/picker on the right. Respects configured `composerMicEnabled`
 * plugin setting (and legacy `micVisibility` scope) before mounting dictation hooks.
 */
export function MicButton({ startSession = defaultStartSession }: MicButtonProps) {
  const visibility = useVisibilitySettings();
  const composerView = useSafeComposerView();
  const zccContext = useSafeZccContext();
  const isProjectScope = Boolean(resolveDictationScope(composerView?.scope, zccContext).projectId);

  if (!isComposerMicVisible(visibility, isProjectScope)) {
    return null;
  }

  return <MicButtonInner startSession={startSession} />;
}

function MicButtonInner({ startSession = defaultStartSession }: MicButtonProps) {
  ensureStylesInjected();
  const rpc = useSafeRpc();
  const composerView = useSafeComposerView();
  const navigate = useSafeZccNavigate();
  const containerRef = useRef<HTMLDivElement>(null);
  const [popoverOpen, setPopoverOpen] = useState(false);

  const { providerOptions, isLoadingModels, modelsError, loadModels, ensureLoaded } = useModelCatalog({
    rpc,
    composerProviderId: composerView?.providerId,
    composerFamilyId: composerView?.familyId,
    lazy: true
  });

  const resolveModelLabel = useCallback(
    (providerId: string | null | undefined, modelId: string | null | undefined): string | undefined => {
      if (!providerId || !modelId) return undefined;
      const prov = providerOptions.find((p) => p.id === providerId);
      return prov?.models.find((m) => m.id === modelId || m.key === modelId)?.label;
    },
    [providerOptions]
  );

  const dictation = useDictation({ startSession, resolveModelLabel });
  const { phase, error, notice, level, seconds, autoStopped, preferences, preferenceError } = dictation;

  const closePopover = useCallback(() => {
    setPopoverOpen(false);
    dictation.clearPreferenceError();
  }, [dictation.clearPreferenceError]);

  useEffect(() => {
    if (phase !== 'idle' || Boolean(notice)) closePopover();
  }, [closePopover, notice, phase]);

  usePopoverDismiss(popoverOpen, containerRef, closePopover);

  const selectedModel = useMemo(
    () => resolveSelectedModelOption(providerOptions, preferences.llmProvider, preferences.llmModel),
    [preferences.llmModel, preferences.llmProvider, providerOptions]
  );
  const shortModelLabel = formatShortModelLabel(
    selectedModel.providerId,
    selectedModel.modelId,
    selectedModel.isCustomOption ? undefined : selectedModel.modelLabel
  );
  const sttLabel = STT_DISPLAY_LABELS[preferences.sttProvider] ?? preferences.sttProvider;
  const isActive = phase === 'starting' || phase === 'recording' || phase === 'processing';
  const isNotice = phase === 'idle' && Boolean(notice);
  const showSplitModeTrigger = phase === 'idle' && !isNotice;
  const formattedTime = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
  const modeButtonTooltip = preferences.cleanupEnabled
    ? `Text improvement: ${selectedModel.providerDisplayName} · ${selectedModel.modelLabel}`
    : `Dictation only (no AI text improvement) · Speech: ${sttLabel}`;

  const handleTogglePopover = () => {
    if (popoverOpen) {
      closePopover();
      return;
    }
    setPopoverOpen(true);
    ensureLoaded();
  };

  const handleToggleCleanup = () => {
    const patch: Record<string, string> = preferences.cleanupEnabled
      ? { cleanupEnabled: 'false' }
      : { cleanupEnabled: 'true', llmProvider: selectedModel.providerId, llmModel: selectedModel.modelId };
    void dictation.updatePreferences(patch);
  };

  const handleSelectModel = (rawValue: string) => {
    const target = resolveGroupedModelSelection(rawValue, providerOptions, selectedModel.providerId);
    if (!target.selectedModelKey) return;
    void dictation.updatePreferences({ llmProvider: target.providerId, llmModel: target.actualModelId });
  };

  const handleOpenSettings = () => {
    closePopover();
    requestPendingStudioSettings();
    navigate?.toPluginPanel?.(DRAFT_STUDIO_PANEL_PATH);
  };

  return (
    <div
      ref={containerRef}
      className={`ds-mic ds-dictation-pill ds-phase-${phase} ${isNotice ? 'ds-has-notice' : ''} ${popoverOpen ? 'ds-popover-open' : ''}`}
      onClick={isNotice ? dictation.clearNotice : undefined}
      title={isNotice ? 'Click to dismiss' : undefined}
    >
      <MicPrimaryActionButton
        phase={phase}
        isActive={isActive}
        isNotice={isNotice}
        onClick={() => {
          if (popoverOpen) closePopover();
          dictation.onClick();
        }}
      />

      {showSplitModeTrigger ? (
        <MicSplitModeTrigger
          cleanupEnabled={preferences.cleanupEnabled}
          shortModelLabel={shortModelLabel}
          popoverOpen={popoverOpen}
          tooltip={modeButtonTooltip}
          onToggle={handleTogglePopover}
        />
      ) : null}

      {showSplitModeTrigger && popoverOpen ? (
        <MicPopover
          preferences={preferences}
          providerOptions={providerOptions}
          selectedModel={selectedModel}
          isLoadingModels={isLoadingModels}
          popoverError={preferenceError ?? modelsError}
          sttLabel={sttLabel}
          onToggleCleanup={handleToggleCleanup}
          onSelectModel={handleSelectModel}
          onRefreshModels={() => loadModels(true)}
          onSelectTone={(tone) => void dictation.updatePreferences({ tone })}
          onOpenSettings={handleOpenSettings}
        />
      ) : null}

      {isNotice ? (
        <span role="status" className="ds-notice-content">
          <span className="ds-notice-check">✓</span>
          <span className="ds-pill-status">{notice}</span>
        </span>
      ) : null}

      <MicActivePhaseDetails
        phase={phase}
        formattedTime={formattedTime}
        level={level}
        seconds={seconds}
        autoStopped={autoStopped}
        processingStatusText={preferences.cleanupEnabled ? 'Transcribing & improving…' : 'Transcribing…'}
        onCancel={dictation.cancel}
      />

      {phase === 'error' && error ? (
        <span role="alert" className="ds-pill-status ds-mic-error">
          {error}
        </span>
      ) : null}
    </div>
  );
}
