import React from 'react';
import { TARGET_LANGUAGE_OPTIONS } from '../shared/languages.ts';
import type { ImproveToneId, PromptStyleId } from '../shared/protocol.ts';
import {
  IMPROVE_TONES,
  PRESET_IDS,
  PROMPT_STYLES,
  STT_SHORT_LABELS,
  STUDIO_TRANSFORM_CARDS,
  getActionButtonLabel,
  usesSttApiKey,
  type ProviderOption,
  type SttProviderOption
} from './studioConstants.ts';
import { encodeModelValue, formatRecordingDuration } from './studioFormatters.ts';
import { MicGlyph, StopGlyph } from './StudioHeader.tsx';

function getVoiceHint(sttProvider: string, sttKeyConfigured: boolean): string {
  if (sttProvider === 'system') return 'Uses host Zana voice transcription without an API key.';
  if (sttProvider === 'local-whisper') return 'Transcribes on this device. Manage runtime and models in Settings.';
  if (sttKeyConfigured) return `Using direct ${sttProvider === 'openai' ? 'OpenAI Whisper' : 'Google Gemini'}.`;
  return 'Requires an API key in Zana Settings.';
}

function handleRadioGroupKeyDown<T extends string>(
  e: React.KeyboardEvent<HTMLButtonElement>,
  options: readonly { id: T }[],
  index: number,
  onSelect: (id: T) => void
): void {
  if (e.currentTarget.disabled || options.length === 0) return;
  let nextIndex: number | null = null;
  if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
    nextIndex = (index + 1) % options.length;
  } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
    nextIndex = (index - 1 + options.length) % options.length;
  } else if (e.key === 'Home') {
    nextIndex = 0;
  } else if (e.key === 'End') {
    nextIndex = options.length - 1;
  }
  if (nextIndex === null) return;
  e.preventDefault();
  onSelect(options[nextIndex]!.id);
  const radios = e.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="radio"]');
  radios?.[nextIndex]?.focus();
}

function VoiceDictationCard({
  sttProvider,
  sttModel,
  sttKeyConfigured,
  visibleSttOptions,
  isCurrentSttAvailable,
  isStarting,
  isRecording,
  isTranscribing,
  recordingSeconds,
  audioLevel,
  onToggleDictation,
  onSttProviderChange,
  onSttModelChange
}: {
  sttProvider: string;
  sttModel: string;
  sttKeyConfigured: boolean;
  visibleSttOptions: readonly SttProviderOption[];
  isCurrentSttAvailable: boolean;
  isStarting: boolean;
  isRecording: boolean;
  isTranscribing: boolean;
  recordingSeconds: number;
  audioLevel: number | null;
  onToggleDictation: () => void;
  onSttProviderChange: (provider: string) => void;
  onSttModelChange: (model: string) => void;
}): React.ReactElement {
  const sttDisplayName = STT_SHORT_LABELS[sttProvider] ?? sttProvider;
  const substatus = isTranscribing
    ? 'Transcribing…'
    : isStarting
      ? 'Starting…'
      : isRecording
        ? formatRecordingDuration(recordingSeconds)
        : sttDisplayName;
  const buttonLabel = isTranscribing ? 'Transcribing audio' : isStarting ? 'Starting dictation' : isRecording ? 'Stop dictation' : 'Start dictation';

  return (
    <div className="ds-ins-section">
      <div className="ds-ins-label-row">
        <span className="ds-ins-label">Voice dictation</span>
        <span className="ds-ins-substatus">{substatus}</span>
      </div>
      <div className="ds-voice-card">
        <button
          type="button"
          className={`ds-mic-trigger ${isRecording ? 'live' : ''}`}
          onClick={onToggleDictation}
          disabled={isTranscribing || isStarting}
          aria-label={buttonLabel}
          title={isTranscribing ? 'Transcribing...' : isStarting ? 'Starting...' : isRecording ? 'Stop dictation' : `Dictate (${sttDisplayName})`}
        >
          {isTranscribing || isStarting ? <span className="ds-spin" aria-hidden="true">◌</span> : isRecording ? <StopGlyph /> : <MicGlyph />}
          <span>{isTranscribing ? 'Transcribing…' : isStarting ? 'Starting…' : isRecording ? 'Stop dictation' : 'Start dictation'}</span>
        </button>

        {isRecording ? (
          <div className="ds-recline" aria-live="polite">
            <span>{formatRecordingDuration(recordingSeconds)}</span>
            <div className="ds-meter-bar">
              <div className="ds-meter-fill" style={{ width: `${Math.min(100, (audioLevel ?? 0.1) * 100)}%` }} />
            </div>
            <span>Listening — {sttDisplayName}</span>
          </div>
        ) : isTranscribing ? (
          <div className="ds-transcribing-line" aria-live="polite">
            <span>Transcribing audio with {sttDisplayName}...</span>
          </div>
        ) : null}

        <div className="ds-field-group">
          <label htmlFor="ds-stt-provider-select" className="ds-field-label">Speech Provider</label>
          <select
            id="ds-stt-provider-select"
            className="ds-select"
            aria-label="Speech-to-text provider"
            value={isCurrentSttAvailable ? sttProvider : ''}
            onChange={(e) => onSttProviderChange(e.target.value)}
            disabled={isStarting || isRecording || isTranscribing}
          >
            {!isCurrentSttAvailable ? <option value="" disabled hidden>{`${sttDisplayName} (Not configured)`}</option> : null}
            {visibleSttOptions.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
          </select>
        </div>

        {usesSttApiKey(sttProvider) && isCurrentSttAvailable ? (
          <div className="ds-field-group">
            <label htmlFor="ds-stt-model-input" className="ds-field-label">Speech Model (Optional)</label>
            <input
              id="ds-stt-model-input"
              className="ds-select"
              aria-label="Speech-to-text model"
              placeholder="Provider default"
              value={sttModel}
              onChange={(e) => onSttModelChange(e.target.value)}
              disabled={isStarting || isRecording || isTranscribing}
            />
          </div>
        ) : null}

        <div className="ds-popover-hint">{getVoiceHint(sttProvider, sttKeyConfigured)}</div>
      </div>
    </div>
  );
}

function TransformPresetList({
  selectedPresetId,
  isRefining,
  onSelectPreset
}: {
  selectedPresetId: string;
  isRefining: boolean;
  onSelectPreset: (id: string) => void;
}): React.ReactElement {
  const hasMatch = STUDIO_TRANSFORM_CARDS.some((card) => card.id === selectedPresetId);
  return (
    <div className="ds-ins-section">
      <span className="ds-ins-label" id="ds-transform-label">Transform</span>
      <div className="ds-preset-list" role="radiogroup" aria-labelledby="ds-transform-label">
        {STUDIO_TRANSFORM_CARDS.map((card, index) => {
          const isSelected = selectedPresetId === card.id;
          return (
            <button
              key={card.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              tabIndex={isSelected || (!hasMatch && index === 0) ? 0 : -1}
              className={`ds-preset-card${isSelected ? ' active' : ''}`}
              onClick={() => onSelectPreset(card.id)}
              onKeyDown={(e) => handleRadioGroupKeyDown(e, STUDIO_TRANSFORM_CARDS, index, onSelectPreset)}
              disabled={isRefining}
            >
              <span className="ds-preset-icon" aria-hidden="true">{card.icon}</span>
              <span>
                <div className="ds-preset-title">{card.title}</div>
                <div className="ds-preset-desc">{card.desc}</div>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function ChipRadioGroup<T extends string>({
  labelId,
  label,
  options,
  selectedId,
  disabled,
  onSelect
}: {
  labelId: string;
  label: string;
  options: readonly { id: T; label: string; desc: string }[];
  selectedId: T;
  disabled: boolean;
  onSelect: (id: T) => void;
}): React.ReactElement {
  const hasMatch = options.some((opt) => opt.id === selectedId);
  return (
    <div className="ds-ins-section">
      <span className="ds-ins-label" id={labelId}>{label}</span>
      <div className="ds-tone-grid" role="radiogroup" aria-labelledby={labelId}>
        {options.map((opt, index) => {
          const isSelected = selectedId === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              tabIndex={isSelected || (!hasMatch && index === 0) ? 0 : -1}
              className={`ds-tone-chip${isSelected ? ' active' : ''}`}
              onClick={() => onSelect(opt.id)}
              onKeyDown={(e) => handleRadioGroupKeyDown(e, options, index, onSelect)}
              disabled={disabled}
              title={opt.desc}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function PromptStylePicker({
  selectedPromptStyle,
  isRefining,
  onSelectPromptStyle
}: {
  selectedPromptStyle: PromptStyleId;
  isRefining: boolean;
  onSelectPromptStyle: (id: PromptStyleId) => void;
}): React.ReactElement {
  return (
    <ChipRadioGroup
      labelId="ds-prompt-style-label"
      label="Prompt style"
      options={PROMPT_STYLES}
      selectedId={selectedPromptStyle}
      disabled={isRefining}
      onSelect={onSelectPromptStyle}
    />
  );
}

function TransformDetailControls({
  selectedPresetId,
  selectedToneId,
  selectedPromptStyle,
  targetLanguage,
  customPrompt,
  customPromptInputRef,
  isRefining,
  onSelectTone,
  onSelectPromptStyle,
  onTargetLanguageChange,
  onCustomPromptChange
}: {
  selectedPresetId: string;
  selectedToneId: ImproveToneId;
  selectedPromptStyle: PromptStyleId;
  targetLanguage: string;
  customPrompt: string;
  customPromptInputRef: React.RefObject<HTMLTextAreaElement | null>;
  isRefining: boolean;
  onSelectTone: (id: ImproveToneId) => void;
  onSelectPromptStyle: (id: PromptStyleId) => void;
  onTargetLanguageChange: (code: string) => void;
  onCustomPromptChange: (val: string) => void;
}): React.ReactElement | null {
  if (selectedPresetId === PRESET_IDS.improve) {
    return (
      <ChipRadioGroup
        labelId="ds-tone-label"
        label="Tone"
        options={IMPROVE_TONES}
        selectedId={selectedToneId}
        disabled={isRefining}
        onSelect={onSelectTone}
      />
    );
  }
  if (selectedPresetId === PRESET_IDS.prompt) {
    return (
      <PromptStylePicker
        selectedPromptStyle={selectedPromptStyle}
        isRefining={isRefining}
        onSelectPromptStyle={onSelectPromptStyle}
      />
    );
  }
  if (selectedPresetId === PRESET_IDS.translate) {
    return (
      <div className="ds-ins-section">
        <label htmlFor="ds-translate-lang-select" className="ds-ins-label">Target language</label>
        <select
          id="ds-translate-lang-select"
          className="ds-select"
          aria-label="Target language"
          value={targetLanguage}
          onChange={(e) => onTargetLanguageChange(e.target.value)}
          disabled={isRefining}
        >
          {TARGET_LANGUAGE_OPTIONS.map((lang) => <option key={lang.code} value={lang.code}>{lang.label}</option>)}
        </select>
      </div>
    );
  }
  if (selectedPresetId === PRESET_IDS.custom) {
    return (
      <div className="ds-ins-section">
        <label htmlFor="ds-custom-prompt-input" className="ds-ins-label">Instructions</label>
        <textarea
          id="ds-custom-prompt-input"
          ref={customPromptInputRef}
          rows={3}
          className="ds-custom-prompt-input"
          aria-label="Custom instructions"
          placeholder="Describe how to transform this draft..."
          value={customPrompt}
          onChange={(e) => onCustomPromptChange(e.target.value)}
          disabled={isRefining}
        />
      </div>
    );
  }
  return null;
}

function ModelSelectorSection({
  providerOptions,
  selectedGroupedModelValue,
  hasAnyModels,
  isRefining,
  isLoadingModels,
  lastUsedModel,
  autoCleanupEnabled,
  activeModelSummary,
  onModelChange,
  onRefreshModels,
  onToggleAutoCleanup
}: {
  providerOptions: ProviderOption[];
  selectedGroupedModelValue: string;
  hasAnyModels: boolean;
  isRefining: boolean;
  isLoadingModels: boolean;
  lastUsedModel: string | null;
  autoCleanupEnabled: boolean;
  activeModelSummary: string;
  onModelChange: (val: string) => void;
  onRefreshModels: () => void;
  onToggleAutoCleanup: (enabled: boolean) => void;
}): React.ReactElement {
  return (
    <div className="ds-ins-section">
      <label htmlFor="ds-model-select" className="ds-ins-label">Model</label>
      <div className="ds-model-row" title={lastUsedModel ? `Last refined: ${lastUsedModel}` : undefined}>
        <select
          id="ds-model-select"
          className="ds-select"
          aria-label="Refinement model"
          value={selectedGroupedModelValue}
          onChange={(e) => onModelChange(e.target.value)}
          disabled={isRefining || !hasAnyModels}
        >
          {!hasAnyModels ? (
            <option value="">No models available</option>
          ) : (
            providerOptions
              .filter((p) => p.models.length > 0)
              .map((prov) => (
                <optgroup key={prov.id} label={`${prov.displayName}${prov.isComposerMatch ? ' ★' : ''}`}>
                  {prov.models.map((m) => (
                    <option key={encodeModelValue(prov.id, m.key || m.id)} value={encodeModelValue(prov.id, m.key || m.id)}>
                      {m.label}{m.isComposerMatch ? ' ★' : ''}
                    </option>
                  ))}
                </optgroup>
              ))
          )}
        </select>
        <button
          type="button"
          className="ds-refresh-btn"
          onClick={onRefreshModels}
          disabled={isLoadingModels || isRefining}
          aria-label="Refresh models"
          title={isLoadingModels ? 'Refreshing models...' : 'Refresh models'}
        >
          {isLoadingModels ? '…' : '↻'}
        </button>
      </div>
      <label className="ds-autoclean-toggle">
        <input
          type="checkbox"
          aria-label="Auto-cleanup mic dictations"
          checked={autoCleanupEnabled}
          onChange={(e) => onToggleAutoCleanup(e.target.checked)}
        />
        <span>
          {autoCleanupEnabled && activeModelSummary
            ? `Auto-cleanup mic dictations (${activeModelSummary})`
            : 'Auto-cleanup mic dictations'}
        </span>
      </label>
    </div>
  );
}

export interface StudioInspectorProps {
  sttProvider: string;
  sttModel: string;
  sttKeyConfigured: boolean;
  visibleSttOptions: readonly SttProviderOption[];
  isCurrentSttAvailable: boolean;
  isStarting: boolean;
  isRecording: boolean;
  isTranscribing: boolean;
  recordingSeconds: number;
  audioLevel: number | null;
  onToggleDictation: () => void;
  onSttProviderChange: (provider: string) => void;
  onSttModelChange: (model: string) => void;
  selectedPresetId: string;
  selectedToneId: ImproveToneId;
  selectedPromptStyle: PromptStyleId;
  targetLanguage: string;
  customPrompt: string;
  customPromptInputRef: React.RefObject<HTMLTextAreaElement | null>;
  isRefining: boolean;
  canRefine: boolean;
  onSelectPreset: (id: string) => void;
  onSelectTone: (id: ImproveToneId) => void;
  onSelectPromptStyle: (id: PromptStyleId) => void;
  onTargetLanguageChange: (code: string) => void;
  onCustomPromptChange: (val: string) => void;
  providerOptions: ProviderOption[];
  selectedGroupedModelValue: string;
  hasAnyModels: boolean;
  isLoadingModels: boolean;
  lastUsedModel: string | null;
  autoCleanupEnabled: boolean;
  activeModelSummary: string;
  onModelChange: (val: string) => void;
  onRefreshModels: () => void;
  onToggleAutoCleanup: (enabled: boolean) => void;
  onRefine: () => void;
  onInsertIntoComposer: () => void;
  hasInputOrOutput: boolean;
  hasOutput: boolean;
}

export function StudioInspector(props: StudioInspectorProps): React.ReactElement {
  const runButtonTitle = props.selectedPresetId === PRESET_IDS.translate
    ? 'Translate draft into the selected language'
    : props.selectedPresetId === PRESET_IDS.prompt
      ? 'Turn draft into a ready-to-use AI prompt (Ctrl+Enter)'
      : 'Transform draft (Ctrl+Enter)';

  return (
    <aside className="ds-inspector" aria-label="Studio Controls">
      <div className="ds-inspector-scroll">
        <VoiceDictationCard
          sttProvider={props.sttProvider}
          sttModel={props.sttModel}
          sttKeyConfigured={props.sttKeyConfigured}
          visibleSttOptions={props.visibleSttOptions}
          isCurrentSttAvailable={props.isCurrentSttAvailable}
          isStarting={props.isStarting}
          isRecording={props.isRecording}
          isTranscribing={props.isTranscribing}
          recordingSeconds={props.recordingSeconds}
          audioLevel={props.audioLevel}
          onToggleDictation={props.onToggleDictation}
          onSttProviderChange={props.onSttProviderChange}
          onSttModelChange={props.onSttModelChange}
        />
        <TransformPresetList
          selectedPresetId={props.selectedPresetId}
          isRefining={props.isRefining}
          onSelectPreset={props.onSelectPreset}
        />
        <TransformDetailControls
          selectedPresetId={props.selectedPresetId}
          selectedToneId={props.selectedToneId}
          selectedPromptStyle={props.selectedPromptStyle}
          targetLanguage={props.targetLanguage}
          customPrompt={props.customPrompt}
          customPromptInputRef={props.customPromptInputRef}
          isRefining={props.isRefining}
          onSelectTone={props.onSelectTone}
          onSelectPromptStyle={props.onSelectPromptStyle}
          onTargetLanguageChange={props.onTargetLanguageChange}
          onCustomPromptChange={props.onCustomPromptChange}
        />
        <ModelSelectorSection
          providerOptions={props.providerOptions}
          selectedGroupedModelValue={props.selectedGroupedModelValue}
          hasAnyModels={props.hasAnyModels}
          isRefining={props.isRefining}
          isLoadingModels={props.isLoadingModels}
          lastUsedModel={props.lastUsedModel}
          autoCleanupEnabled={props.autoCleanupEnabled}
          activeModelSummary={props.activeModelSummary}
          onModelChange={props.onModelChange}
          onRefreshModels={props.onRefreshModels}
          onToggleAutoCleanup={props.onToggleAutoCleanup}
        />
      </div>

      <div className="ds-inspector-foot">
        <button
          type="button"
          className={`ds-btn ds-btn-primary ds-run-btn${props.isRefining ? ' is-loading' : ''}`}
          onClick={props.onRefine}
          disabled={!props.canRefine}
          aria-busy={props.isRefining || undefined}
          title={runButtonTitle}
        >
          {props.isRefining ? <span className="ds-run-spinner" aria-hidden="true" /> : null}
          <span>{getActionButtonLabel(props.selectedPresetId, props.isRefining)}</span>
          {!props.isRefining ? <kbd className="ds-kbd">Ctrl ↵</kbd> : null}
        </button>
        <button
          type="button"
          className="ds-btn ds-btn-insert"
          onClick={props.onInsertIntoComposer}
          disabled={!props.hasInputOrOutput}
          title="Append current text directly into Zana Composer"
        >
          {props.hasOutput ? 'Insert result into composer' : 'Insert draft into composer'}
        </button>
      </div>
    </aside>
  );
}
