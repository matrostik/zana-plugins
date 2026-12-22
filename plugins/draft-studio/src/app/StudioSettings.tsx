import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { LocalWhisperSettings } from './LocalWhisperSettings.tsx';
import { VisibilitySettingsSection } from './VisibilitySettingsSection.tsx';
import {
  DEFAULT_MIC_DEVICE_ID,
  DEFAULT_SOUND_CUES_ENABLED,
  DEFAULT_SOUND_CUES_VOLUME,
  parseAudioPreferences,
  type AudioPreferences
} from '../shared/audioPreferences.ts';
import { DEFAULT_CLEANUP_ENABLED, isCleanupActive } from '../shared/cleanupPreferences.ts';
import {
  DICTIONARY_MAX_TERMS,
  addDictionaryTerms,
  formatDictionary,
  parseDictionary
} from '../shared/dictionary.ts';
import {
  DEFAULT_HISTORY_ENABLED,
  DEFAULT_HISTORY_MAX_DAYS,
  DEFAULT_HISTORY_MAX_ENTRIES,
  HISTORY_MAX_DAYS_OPTIONS,
  HISTORY_MAX_ENTRIES_OPTIONS,
  parseHistoryPreferences,
  type HistoryPreferences
} from '../shared/historyPreferences.ts';
import { INPUT_LANGUAGE_OPTIONS } from '../shared/languages.ts';
import {
  HISTORY_CLEAR_METHOD,
  PREFERENCES_CHANGED_EVENT,
  SETTINGS_CHANGED_EVENT,
  SETTINGS_GET_METHOD,
  SETTINGS_UPDATE_METHOD,
  STATUS_METHOD,
  TONE_IDS,
  resolveAvailableSttProviders,
  type HistoryClearResponse,
  type StatusResponse
} from '../shared/protocol.ts';
import type { AudioInputDevice } from './audioDevices.ts';
import { writeCachedAudioPreferences } from './audioPreferencesStorage.ts';
import { GroupedModelSelect } from './GroupedModelSelect.tsx';
import { ensureStylesInjected } from './injectStyles.ts';
import { resolveSelectedModelOption, type ResolvedModelSelection } from './providerOptions.ts';
import { useSafeComposerView, useSafeRealtime } from './safeSdk.ts';
import { playSoundCue } from './soundCues.ts';
import { CLEANUP_TONE_LABELS, type ProviderOption } from './studioConstants.ts';
import { useAudioDevices, type AudioDevicesState } from './useAudioDevices.ts';
import { useModelCatalog } from './useModelCatalog.ts';
import { resolveGroupedModelSelection } from './useStudioModels.ts';

type Settings = Record<string, string>;
type Rpc = { call(method: string, input?: unknown): Promise<unknown> };
type Field = { key: string; label: string; options?: string[]; multiline?: boolean; secret?: boolean; help?: string };

const sections: Record<string, Field[]> = {
  'Voice & transcription': [
    {
      key: 'sttProvider',
      label: 'Speech-to-text provider',
      options: ['system', 'google-gemini', 'openai', 'local-whisper'],
      help: 'Only configured speech providers are shown. Add API keys in Zana’s Draft Studio plugin settings or set up Local Whisper below.'
    },
    {
      key: 'inputLanguage',
      label: 'Input language',
      options: INPUT_LANGUAGE_OPTIONS.map((lang) => lang.code),
      help: 'Spoken language for transcription, or Detect automatically.'
    },
    {
      key: 'dictionary',
      label: 'Personal dictionary',
      help: 'Add specific names, acronyms, or technical terms to guarantee accurate spelling.'
    }
  ],
  'Draft Studio': [
    {
      key: 'tone',
      label: 'Cleanup tone',
      options: [...TONE_IDS],
      help: 'Fixes grammar and clarity in the original language without extending text length.'
    },
    { key: 'customPrompt', label: 'Custom cleanup instructions', multiline: true }
  ],
  'Connections': []
};

const defaults: Settings = {
  sttProvider: 'system',
  inputLanguage: 'auto',
  cleanupEnabled: String(DEFAULT_CLEANUP_ENABLED),
  llmProvider: 'assistant',
  llmModel: 'assistant',
  tone: 'standard'
};

const names: Record<string, string> = {
  ...Object.fromEntries(INPUT_LANGUAGE_OPTIONS.map((lang) => [lang.code, lang.label])),
  ...CLEANUP_TONE_LABELS,
  system: 'Zana voice',
  none: 'Off',
  assistant: 'Zana assistant',
  openai: 'OpenAI',
  anthropic: 'Anthropic',
  google: 'Google AI',
  'google-gemini': 'Google Gemini',
  'local-whisper': 'Local Whisper (on this device)'
};

function toSettingsRecord(raw: unknown): Settings {
  if (!raw || typeof raw !== 'object') return {};
  const result: Settings = {};
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof value === 'string') result[key] = value;
    else if (typeof value === 'boolean' || typeof value === 'number') result[key] = String(value);
  }
  return result;
}

function describeMicrophoneStatus(
  audio: AudioDevicesState,
  prefs: AudioPreferences,
  matchedDevice: AudioInputDevice | undefined
): { warn: boolean; text: string } {
  if (audio.error) return { warn: true, text: audio.error };
  if (audio.permissionDenied) {
    return { warn: true, text: 'Microphone permission denied. Allow microphone access in system settings to see device names.' };
  }
  if (prefs.micDeviceId !== DEFAULT_MIC_DEVICE_ID && !matchedDevice) {
    return { warn: true, text: 'Selected microphone is currently disconnected. Recording will fall back to System default until reconnected.' };
  }
  if (!audio.labelsAvailable && audio.devices.length > 0) {
    return { warn: false, text: 'Device names are hidden until microphone access is granted. Click Refresh to detect names.' };
  }
  if (prefs.micDeviceId === DEFAULT_MIC_DEVICE_ID) {
    return { warn: false, text: 'Uses your OS default input device. Saved selection applies to Draft Studio and Composer dictation.' };
  }
  return { warn: false, text: `Using ${matchedDevice?.label ?? (prefs.micLabel || prefs.micDeviceId)}. Saved until you choose another mic.` };
}

function MicrophonePicker({
  prefs,
  audio,
  onSelect
}: {
  prefs: AudioPreferences;
  audio: AudioDevicesState;
  onSelect: (deviceId: string, label: string) => void;
}) {
  const matched = audio.devices.find((d) => d.deviceId === prefs.micDeviceId);
  const isDisconnected = prefs.micDeviceId !== DEFAULT_MIC_DEVICE_ID && !matched;
  const status = describeMicrophoneStatus(audio, prefs, matched);
  const systemDefaultText = audio.defaultDeviceLabel ? `System default (${audio.defaultDeviceLabel})` : 'System default';

  const handleChange = (nextId: string) => {
    if (nextId === DEFAULT_MIC_DEVICE_ID) {
      onSelect(DEFAULT_MIC_DEVICE_ID, '');
      return;
    }
    const found = audio.devices.find((d) => d.deviceId === nextId);
    onSelect(nextId, found?.label ?? prefs.micLabel);
  };

  return (
    <div className="ds-settings-row">
      <div className="ds-settings-row-info">
        <label htmlFor="ds-mic-select" className="ds-settings-row-label">Input microphone</label>
        <div className="ds-audio-status" role={audio.error ? 'alert' : undefined}>
          <span className={`ds-audio-dot ${status.warn ? 'warn' : ''}`} aria-hidden="true" />
          <span>{status.text}</span>
        </div>
      </div>
      <div className="ds-settings-row-control">
        <div className="ds-mic-row">
          <select id="ds-mic-select" aria-label="Input microphone" className="ds-select" value={prefs.micDeviceId} onChange={(e) => handleChange(e.target.value)}>
            <option value={DEFAULT_MIC_DEVICE_ID}>{systemDefaultText}</option>
            {audio.devices.map((device) => (
              <option key={device.deviceId} value={device.deviceId}>{device.label}</option>
            ))}
            {isDisconnected && (
              <option value={prefs.micDeviceId}>{`${prefs.micLabel || prefs.micDeviceId} (Disconnected)`}</option>
            )}
          </select>
          <button type="button" className="ds-btn" onClick={() => void audio.refresh(true)} disabled={audio.isRefreshing} aria-label="Refresh microphones" title="Refresh connected audio input devices">
            {audio.isRefreshing ? 'Refreshing…' : '↻ Refresh'}
          </button>
        </div>
      </div>
    </div>
  );
}

function SoundCuesControls({
  prefs,
  onToggle,
  onVolumeChange
}: {
  prefs: AudioPreferences;
  onToggle: () => void;
  onVolumeChange: (volume: number) => void;
}) {
  const previewChime = () => {
    if (prefs.soundCuesEnabled) void playSoundCue('start', { enabled: true, volume: prefs.soundCuesVolume });
  };
  return (
    <>
      <div className="ds-settings-row">
        <div className="ds-settings-row-info">
          <span id="ds-sound-cues-label" className="ds-settings-row-label">Sound cues &amp; chimes</span>
          <small className="ds-settings-row-help">Play a subtle chime when dictation starts, finishes, or encounters an error.</small>
        </div>
        <div className="ds-settings-row-control end">
          <button type="button" className="ds-switch" role="switch" aria-checked={prefs.soundCuesEnabled} aria-labelledby="ds-sound-cues-label" onClick={onToggle} />
        </div>
      </div>
      <div className="ds-settings-row">
        <div className="ds-settings-row-info">
          <label htmlFor="ds-chime-volume" className="ds-settings-row-label">Chime volume</label>
          <small className="ds-settings-row-help">Adjust playback volume for start, stop, and error cues.</small>
        </div>
        <div className={`ds-settings-row-control ${prefs.soundCuesEnabled ? '' : 'disabled'}`}>
          <div className="ds-volume-controls">
            <input id="ds-chime-volume" type="range" className="ds-volume-slider" aria-label="Chime volume" min={0} max={100} step={5} value={prefs.soundCuesVolume} disabled={!prefs.soundCuesEnabled} onChange={(e) => onVolumeChange(Number(e.target.value))} onPointerUp={previewChime} onKeyUp={(e) => { if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) previewChime(); }} />
            <span className="ds-volume-pct">{prefs.soundCuesVolume}%</span>
            <button type="button" className="ds-btn" disabled={!prefs.soundCuesEnabled} onClick={previewChime}>Test chime</button>
          </div>
        </div>
      </div>
    </>
  );
}

function AudioFeedbackSection({ values, onSave }: { values: Settings; onSave: (patch: Settings) => void }) {
  const prefs = useMemo(() => parseAudioPreferences(values), [values]);
  const audio = useAudioDevices();

  const handleToggle = () => {
    const nextEnabled = !prefs.soundCuesEnabled;
    onSave({ soundCuesEnabled: String(nextEnabled) });
    if (nextEnabled) void playSoundCue('start', { enabled: true, volume: prefs.soundCuesVolume });
  };

  const handleReset = () => onSave({
    micDeviceId: DEFAULT_MIC_DEVICE_ID,
    micLabel: '',
    soundCuesEnabled: String(DEFAULT_SOUND_CUES_ENABLED),
    soundCuesVolume: String(DEFAULT_SOUND_CUES_VOLUME)
  });

  return (
    <section id="ds-sec-audio" className="ds-settings-section" aria-labelledby="ds-audio-feedback-title">
      <div className="ds-settings-section-head">
        <h2 id="ds-audio-feedback-title" className="ds-settings-section-title">Audio &amp; Feedback</h2>
        <button type="button" className="ds-btn ds-btn-ghost" onClick={handleReset}>Reset</button>
      </div>
      <MicrophonePicker prefs={prefs} audio={audio} onSelect={(micDeviceId, micLabel) => onSave({ micDeviceId, micLabel })} />
      <SoundCuesControls prefs={prefs} onToggle={handleToggle} onVolumeChange={(v) => onSave({ soundCuesVolume: String(v) })} />
    </section>
  );
}

function formatMaxEntriesLabel(count: number): string {
  return count === 0 ? 'Unlimited' : `${count.toLocaleString()} entries`;
}

function formatMaxDaysLabel(days: number): string {
  if (days === 0) return 'Forever';
  if (days === 365) return '1 year';
  return `${days} days`;
}

function withCurrentOption(options: readonly number[], current: number): number[] {
  return options.includes(current) ? [...options] : [...options, current];
}

function HistoryRecordingToggle({ enabled, onToggle }: { enabled: boolean; onToggle: () => void }) {
  return (
    <div className="ds-settings-row">
      <div className="ds-settings-row-info">
        <span id="ds-history-enabled-label" className="ds-settings-row-label">Save activity history</span>
        <small className="ds-settings-row-help">
          Store text and metadata from dictations and Draft Studio refinements locally. Audio recordings are never saved.
        </small>
      </div>
      <div className="ds-settings-row-control end">
        <button
          type="button"
          className="ds-switch"
          role="switch"
          aria-checked={enabled}
          aria-labelledby="ds-history-enabled-label"
          onClick={onToggle}
        />
      </div>
    </div>
  );
}

function HistoryRetentionControls({ prefs, onSave }: { prefs: HistoryPreferences; onSave: (patch: Settings) => void }) {
  const entryOptions = useMemo(() => withCurrentOption(HISTORY_MAX_ENTRIES_OPTIONS, prefs.historyMaxEntries), [prefs.historyMaxEntries]);
  const dayOptions = useMemo(() => withCurrentOption(HISTORY_MAX_DAYS_OPTIONS, prefs.historyMaxDays), [prefs.historyMaxDays]);

  return (
    <>
      <div className="ds-settings-row">
        <div className="ds-settings-row-info">
          <label htmlFor="ds-history-max-entries" className="ds-settings-row-label">Maximum entries</label>
          <small className="ds-settings-row-help">Starred entries are exempt from automatic pruning.</small>
        </div>
        <div className="ds-settings-row-control">
          <select
            id="ds-history-max-entries"
            className="ds-select"
            aria-label="Maximum history entries"
            value={String(prefs.historyMaxEntries)}
            onChange={(e) => onSave({ historyMaxEntries: e.target.value })}
          >
            {entryOptions.map((opt) => (
              <option key={opt} value={String(opt)}>{formatMaxEntriesLabel(opt)}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="ds-settings-row">
        <div className="ds-settings-row-info">
          <label htmlFor="ds-history-max-days" className="ds-settings-row-label">Retention period</label>
          <small className="ds-settings-row-help">Older non-starred entries are pruned automatically.</small>
        </div>
        <div className="ds-settings-row-control">
          <select
            id="ds-history-max-days"
            className="ds-select"
            aria-label="History retention period"
            value={String(prefs.historyMaxDays)}
            onChange={(e) => onSave({ historyMaxDays: e.target.value })}
          >
            {dayOptions.map((opt) => (
              <option key={opt} value={String(opt)}>{formatMaxDaysLabel(opt)}</option>
            ))}
          </select>
        </div>
      </div>
    </>
  );
}

function ClearHistoryConfirmDialog({
  includeStarred,
  clearing,
  onIncludeStarredChange,
  onCancel,
  onConfirm
}: {
  includeStarred: boolean;
  clearing: boolean;
  onIncludeStarredChange: (checked: boolean) => void;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <div
      role="alertdialog"
      aria-label="Confirm clear activity history"
      className="ds-settings-confirm"
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        <strong style={{ fontSize: 12 }}>Clear all activity history?</strong>
        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 11.5, cursor: 'pointer' }}>
          <input type="checkbox" checked={includeStarred} onChange={(e) => onIncludeStarredChange(e.target.checked)} />
          <span>Also delete starred entries</span>
        </label>
      </div>
      <div style={{ display: 'flex', gap: 6 }}>
        <button type="button" className="ds-btn" disabled={clearing} onClick={onCancel}>Cancel</button>
        <button type="button" className="ds-btn ds-btn-danger" disabled={clearing} onClick={onConfirm}>
          {clearing ? 'Clearing…' : 'Confirm clear'}
        </button>
      </div>
    </div>
  );
}

function HistoryClearControl({ rpc }: { rpc: Rpc }) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [includeStarred, setIncludeStarred] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [clearNotice, setClearNotice] = useState<string | null>(null);

  const handleClearHistory = async () => {
    setClearing(true);
    setClearNotice(null);
    try {
      const res = (await rpc.call(HISTORY_CLEAR_METHOD, { includeStarred })) as HistoryClearResponse | undefined;
      setConfirmOpen(false);
      setIncludeStarred(false);
      if (!res?.ok) {
        setClearNotice('History storage is unavailable.');
      } else {
        setClearNotice(
          res.deletedCount === 0
            ? 'No matching history entries to clear.'
            : `Cleared ${res.deletedCount} history ${res.deletedCount === 1 ? 'entry' : 'entries'}.`
        );
      }
    } catch {
      setClearNotice('Could not clear history.');
    } finally {
      setClearing(false);
    }
  };

  return (
    <div className={`ds-settings-row ${confirmOpen ? 'stacked' : ''}`}>
      {!confirmOpen ? (
        <>
          <div className="ds-settings-row-info">
            <span className="ds-settings-row-label">Clear history</span>
            <small className="ds-settings-row-help">
              Remove stored dictation and refinement history from this machine.
            </small>
            {clearNotice ? (
              <div role="status" style={{ fontSize: 11.5, color: 'var(--ds-text-muted)', marginTop: 4 }}>{clearNotice}</div>
            ) : null}
          </div>
          <div className="ds-settings-row-control end">
            <button
              type="button"
              className="ds-btn ds-btn-danger"
              onClick={() => {
                setIncludeStarred(false);
                setConfirmOpen(true);
              }}
            >
              Clear history
            </button>
          </div>
        </>
      ) : (
        <ClearHistoryConfirmDialog
          includeStarred={includeStarred}
          clearing={clearing}
          onIncludeStarredChange={setIncludeStarred}
          onCancel={() => setConfirmOpen(false)}
          onConfirm={() => void handleClearHistory()}
        />
      )}
    </div>
  );
}

function HistoryPrivacySection({
  rpc,
  values,
  onSave
}: {
  rpc: Rpc;
  values: Settings;
  onSave: (patch: Settings) => void;
}) {
  const prefs = useMemo(() => parseHistoryPreferences(values), [values]);
  const handleReset = () =>
    onSave({
      historyEnabled: String(DEFAULT_HISTORY_ENABLED),
      historyMaxEntries: String(DEFAULT_HISTORY_MAX_ENTRIES),
      historyMaxDays: String(DEFAULT_HISTORY_MAX_DAYS)
    });

  return (
    <section id="ds-sec-history" className="ds-settings-section" aria-labelledby="ds-history-privacy-title">
      <div className="ds-settings-section-head">
        <h2 id="ds-history-privacy-title" className="ds-settings-section-title">History &amp; Privacy</h2>
        <button type="button" className="ds-btn ds-btn-ghost" onClick={handleReset}>Reset</button>
      </div>
      <HistoryRecordingToggle
        enabled={prefs.historyEnabled}
        onToggle={() => onSave({ historyEnabled: String(!prefs.historyEnabled) })}
      />
      <HistoryRetentionControls prefs={prefs} onSave={onSave} />
      <HistoryClearControl rpc={rpc} />
    </section>
  );
}

function DictionaryTermList({
  terms,
  atLimit,
  onRemove,
  onClearAll
}: {
  terms: string[];
  atLimit: boolean;
  onRemove: (term: string) => void;
  onClearAll: () => void;
}) {
  return (
    <>
      <div className="ds-dict-well">
        {terms.length > 0 ? (
          <ul className="ds-dict-pills" aria-label="Dictionary terms">
            {terms.map((term) => (
              <li key={term} className="ds-dict-pill">
                <span className="ds-dict-pill-text">{term}</span>
                <button type="button" className="ds-dict-pill-remove" onClick={() => onRemove(term)} aria-label={`Remove ${term}`} title={`Remove ${term}`}>×</button>
              </li>
            ))}
          </ul>
        ) : (
          <span className="ds-dict-empty">No terms added yet. Type a term above or paste a comma-separated list.</span>
        )}
      </div>
      <div className="ds-dict-footer">
        <span className="ds-dict-count">
          {terms.length === 1 ? '1 term active' : `${terms.length} terms active`}{atLimit ? ` (max ${DICTIONARY_MAX_TERMS})` : ''}
        </span>
        <button type="button" className="ds-btn ds-dict-clear-btn" onClick={onClearAll} disabled={terms.length === 0}>Clear all</button>
      </div>
    </>
  );
}

function DictionaryField({
  label,
  help,
  value,
  resetSignal,
  onChange
}: {
  label: string;
  help?: string;
  value: string;
  resetSignal: number;
  onChange: (nextValue: string) => void;
}) {
  const [draft, setDraft] = useState('');
  const terms = useMemo(() => parseDictionary(value), [value]);
  const atLimit = terms.length >= DICTIONARY_MAX_TERMS;

  useEffect(() => { if (resetSignal > 0) setDraft(''); }, [resetSignal]);

  const commitDraft = () => {
    const trimmed = draft.trim();
    if (!trimmed || atLimit) return;
    const next = addDictionaryTerms(terms, trimmed);
    setDraft('');
    if (next.length !== terms.length) onChange(formatDictionary(next));
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData?.getData('text');
    if (!pasted || !/[\r\n]/.test(pasted)) return;
    e.preventDefault();
    const start = e.currentTarget.selectionStart ?? draft.length;
    const end = e.currentTarget.selectionEnd ?? draft.length;
    setDraft(draft.slice(0, start) + pasted.replace(/[\r\n]+/g, ', ') + draft.slice(end));
  };

  return (
    <div className="ds-settings-row stacked">
      <div className="ds-settings-row-info">
        <label htmlFor="ds-dictionary-input" className="ds-settings-row-label">{label}</label>
        {help && <small className="ds-settings-row-help">{help}</small>}
      </div>
      <div className="ds-dict-container">
        <div className="ds-dict-input-row">
          <input id="ds-dictionary-input" type="text" className="ds-dict-input" value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); commitDraft(); } }} onPaste={handlePaste} placeholder="Type a term and press Enter (or paste comma-separated)..." disabled={atLimit} />
          <button type="button" className="ds-btn ds-btn-primary ds-dict-add-btn" onClick={commitDraft} disabled={!draft.trim() || atLimit}>+ Add</button>
        </div>
        <DictionaryTermList terms={terms} atLimit={atLimit} onRemove={(t) => onChange(formatDictionary(terms.filter((x) => x !== t)))} onClearAll={() => { setDraft(''); onChange(''); }} />
      </div>
    </div>
  );
}

function resolveSettingOptions(
  field: Field,
  currentValue: string,
  availableSttProviders: readonly string[]
): { optionValues?: string[]; isUnconfiguredSelection: boolean } {
  let optionValues = field.options;
  if (optionValues && field.key === 'inputLanguage' && currentValue && !optionValues.includes(currentValue)) {
    optionValues = [...optionValues, currentValue];
  } else if (optionValues && field.key === 'sttProvider') {
    const allowed = new Set(availableSttProviders);
    allowed.add('system');
    optionValues = optionValues.filter((opt) => allowed.has(opt));
  }
  const isUnconfiguredSelection = Boolean(
    field.key === 'sttProvider' && currentValue && optionValues && !optionValues.includes(currentValue)
  );
  return { optionValues, isUnconfiguredSelection };
}

function SettingField({
  field,
  values,
  availableSttProviders,
  resetSignal,
  disabled = false,
  onSave
}: {
  field: Field;
  values: Settings;
  availableSttProviders: readonly string[];
  resetSignal: number;
  disabled?: boolean;
  onSave: (patch: Settings) => void;
}) {
  if (field.key === 'dictionary') {
    return <DictionaryField label={field.label} help={field.help} value={values.dictionary ?? ''} resetSignal={resetSignal} onChange={(dictionary) => onSave({ dictionary })} />;
  }
  const currentValue = values[field.key] ?? defaults[field.key] ?? '';
  const { optionValues, isUnconfiguredSelection } = resolveSettingOptions(field, currentValue, availableSttProviders);
  const inputId = `ds-setting-${field.key}`;
  return (
    <div className={`ds-settings-row ${field.multiline ? 'stacked' : ''}`}>
      <div className="ds-settings-row-info">
        <label htmlFor={inputId} className="ds-settings-row-label">{field.label}</label>
        {field.help && <small className="ds-settings-row-help">{field.help}</small>}
      </div>
      <div className={`ds-settings-row-control ${disabled ? 'disabled' : ''}`}>
        {optionValues ? (
          <select id={inputId} className="ds-select" value={isUnconfiguredSelection ? '' : currentValue} disabled={disabled} onChange={(e) => onSave({ [field.key]: e.target.value })}>
            {isUnconfiguredSelection && <option value="" disabled hidden>{`${names[currentValue] ?? currentValue} (Not configured)`}</option>}
            {optionValues.map((opt) => <option key={opt} value={opt}>{names[opt] ?? opt}</option>)}
          </select>
        ) : field.multiline ? (
          <textarea id={inputId} className="ds-custom-prompt-input" value={values[field.key] ?? ''} disabled={disabled} onChange={(e) => onSave({ [field.key]: e.target.value })} />
        ) : (
          <input id={inputId} type={field.secret ? 'password' : 'text'} className="ds-select" value={values[field.key] ?? ''} disabled={disabled} onChange={(e) => onSave({ [field.key]: e.target.value })} placeholder={field.secret ? 'Enter API key…' : undefined} />
        )}
      </div>
    </div>
  );
}

function CleanupToggleRow({
  cleanupEnabled,
  onToggle
}: {
  cleanupEnabled: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="ds-settings-row">
      <div className="ds-settings-row-info">
        <span id="ds-cleanup-enabled-label" className="ds-settings-row-label">Improve dictated text</span>
        <small className="ds-settings-row-help">
          Automatically clean up grammar and clarity after voice dictation. Turn off to insert raw transcripts directly.
        </small>
      </div>
      <div className="ds-settings-row-control end">
        <button
          type="button"
          className="ds-switch"
          role="switch"
          aria-checked={cleanupEnabled}
          aria-labelledby="ds-cleanup-enabled-label"
          onClick={onToggle}
        />
      </div>
    </div>
  );
}

function CleanupModelSettingRow({
  cleanupEnabled,
  providerOptions,
  selectedModel,
  isLoadingModels,
  modelsError,
  onSelectModel,
  onRefreshModels
}: {
  cleanupEnabled: boolean;
  providerOptions: ProviderOption[];
  selectedModel: ResolvedModelSelection;
  isLoadingModels: boolean;
  modelsError: string | null;
  onSelectModel: (rawValue: string) => void;
  onRefreshModels: () => void;
}) {
  const customOption = selectedModel.isCustomOption
    ? { value: selectedModel.encodedValue, label: `${selectedModel.providerDisplayName} · ${selectedModel.modelLabel}` }
    : null;

  return (
    <div className="ds-settings-row">
      <div className="ds-settings-row-info">
        <label htmlFor="ds-setting-llmModel" className="ds-settings-row-label">Cleanup model</label>
        <small className="ds-settings-row-help">
          Model used to polish Composer dictations. Your choice is remembered even when improvement is turned off.
        </small>
        {modelsError ? (
          <small role="alert" className="ds-settings-inline-error">{modelsError}</small>
        ) : null}
      </div>
      <div className={`ds-settings-row-control ${cleanupEnabled ? '' : 'disabled'}`}>
        <GroupedModelSelect
          id="ds-setting-llmModel"
          ariaLabel="Cleanup model"
          value={selectedModel.encodedValue}
          providerOptions={providerOptions}
          customOption={customOption}
          disabled={!cleanupEnabled}
          isLoading={isLoadingModels}
          refreshDisabled={!cleanupEnabled || isLoadingModels}
          refreshAriaLabel="Refresh cleanup models"
          onChange={onSelectModel}
          onRefresh={onRefreshModels}
        />
      </div>
    </div>
  );
}

function DraftStudioCleanupSection({
  values,
  providerOptions,
  isLoadingModels,
  modelsError,
  availableSttProviders,
  resetSignal,
  onRefreshModels,
  onSave
}: {
  values: Settings;
  providerOptions: ProviderOption[];
  isLoadingModels: boolean;
  modelsError: string | null;
  availableSttProviders: readonly string[];
  resetSignal: number;
  onRefreshModels: () => void;
  onSave: (patch: Settings) => void;
}) {
  const cleanupEnabled = isCleanupActive(values);
  const selectedModel = useMemo(
    () => resolveSelectedModelOption(providerOptions, values.llmProvider, values.llmModel),
    [providerOptions, values.llmModel, values.llmProvider]
  );
  const fields = sections['Draft Studio'] ?? [];

  const handleToggleCleanup = () => {
    const patch: Settings = cleanupEnabled
      ? { cleanupEnabled: 'false' }
      : { cleanupEnabled: 'true', llmProvider: selectedModel.providerId, llmModel: selectedModel.modelId };
    onSave(patch);
  };

  const handleModelChange = (rawValue: string) => {
    const target = resolveGroupedModelSelection(rawValue, providerOptions, selectedModel.providerId);
    if (!target.selectedModelKey) return;
    onSave({ llmProvider: target.providerId, llmModel: target.actualModelId });
  };

  const handleReset = () => {
    onSave({
      cleanupEnabled: String(DEFAULT_CLEANUP_ENABLED),
      llmProvider: defaults.llmProvider!,
      llmModel: defaults.llmModel!,
      tone: defaults.tone!,
      customPrompt: ''
    });
  };

  return (
    <section id="ds-sec-studio" className="ds-settings-section" aria-labelledby="ds-studio-title">
      <div className="ds-settings-section-head">
        <h2 id="ds-studio-title" className="ds-settings-section-title">Draft Studio</h2>
        <button type="button" className="ds-btn ds-btn-ghost" onClick={handleReset}>Reset</button>
      </div>
      <CleanupToggleRow cleanupEnabled={cleanupEnabled} onToggle={handleToggleCleanup} />
      <CleanupModelSettingRow
        cleanupEnabled={cleanupEnabled}
        providerOptions={providerOptions}
        selectedModel={selectedModel}
        isLoadingModels={isLoadingModels}
        modelsError={modelsError}
        onSelectModel={handleModelChange}
        onRefreshModels={onRefreshModels}
      />
      {fields
        .filter((f) => !(f.key === 'customPrompt' && values.tone !== 'custom'))
        .map((field) => (
          <SettingField
            key={field.key}
            field={field}
            values={values}
            availableSttProviders={availableSttProviders}
            resetSignal={resetSignal}
            disabled={!cleanupEnabled}
            onSave={onSave}
          />
        ))}
    </section>
  );
}

export function useActiveSection(navItems: ReadonlyArray<{ id: string }>) {
  const [activeSectionId, setActiveSectionId] = useState(navItems[0]?.id ?? 'ds-sec-voice');
  const scrollRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const scroller = scrollRef.current;
    if (!scroller) return;
    const handleScroll = () => {
      const top = scroller.scrollTop + 40;
      let current = navItems[0]?.id ?? 'ds-sec-voice';
      for (const item of navItems) {
        const el = document.getElementById(item.id);
        if (el && el.offsetTop - scroller.offsetTop <= top) current = item.id;
      }
      setActiveSectionId(current);
    };
    scroller.addEventListener('scroll', handleScroll, { passive: true });
    return () => scroller.removeEventListener('scroll', handleScroll);
  }, [navItems]);

  const jumpToSection = useCallback((id: string) => {
    setActiveSectionId(id);
    const target = document.getElementById(id);
    if (target && typeof target.scrollIntoView === 'function') {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  return { activeSectionId, scrollRef, jumpToSection };
}

export function SettingsCategorySection({
  category,
  id,
  titleId,
  values,
  availableSttProviders,
  resetSignal,
  onSave,
  onResetVoice
}: {
  category: string;
  id: string;
  titleId: string;
  values: Settings;
  availableSttProviders: readonly string[];
  resetSignal: number;
  onSave: (patch: Settings) => void;
  onResetVoice: () => void;
}) {
  const fields = sections[category] ?? [];
  return (
    <section id={id} className="ds-settings-section" aria-labelledby={titleId}>
      <div className="ds-settings-section-head">
        <h2 id={titleId} className="ds-settings-section-title">{category}</h2>
        {category !== 'Connections' ? (
          <button
            type="button"
            className="ds-btn ds-btn-ghost"
            onClick={() => {
              if (category === 'Voice & transcription') onResetVoice();
              onSave(Object.fromEntries(fields.map((f) => [f.key, defaults[f.key] ?? ''])));
            }}
          >
            Reset
          </button>
        ) : null}
      </div>
      {category === 'Connections' ? (
        <p className="ds-settings-note">Manage API keys in Zana’s Draft Studio plugin settings.</p>
      ) : null}
      {fields
        .filter((f) => !(f.key === 'customPrompt' && values.tone !== 'custom'))
        .map((field) => (
          <SettingField key={field.key} field={field} values={values} availableSttProviders={availableSttProviders} resetSignal={resetSignal} onSave={onSave} />
        ))}
    </section>
  );
}

function useStudioSettingsState(rpc: Rpc) {
  const composerView = useSafeComposerView();
  const [values, setValues] = useState<Settings>({});
  const [availableSttProviders, setAvailableSttProviders] = useState<string[]>(['system']);
  const [status, setStatus] = useState('Loading…');
  const [failedPatch, setFailedPatch] = useState<Settings | null>(null);
  const [resetSignal, setResetSignal] = useState(0);
  const saveVersion = useRef(0);
  const inFlightSaves = useRef(0);
  const latestValues = useRef<Settings>({});
  const mountedRef = useRef(true);
  const rpcRef = useRef(rpc);
  rpcRef.current = rpc;

  const refreshStatus = useCallback(() => {
    rpcRef.current.call(STATUS_METHOD).then((res) => {
      if (mountedRef.current) setAvailableSttProviders(resolveAvailableSttProviders(res as StatusResponse | null | undefined));
    }).catch(() => undefined);
  }, []);

  const catalog = useModelCatalog({
    rpc,
    composerProviderId: composerView?.providerId,
    composerFamilyId: composerView?.familyId,
    lazy: false,
    onRealtimeUpdate: refreshStatus
  });

  useSafeRealtime(SETTINGS_CHANGED_EVENT, refreshStatus);
  useSafeRealtime(PREFERENCES_CHANGED_EVENT, (payload) => {
    if (!mountedRef.current || inFlightSaves.current > 0 || !payload || typeof payload !== 'object') return;
    const synced = toSettingsRecord(payload);
    latestValues.current = { ...latestValues.current, ...synced };
    setValues(latestValues.current);
    writeCachedAudioPreferences(latestValues.current);
  });

  useEffect(() => {
    mountedRef.current = true;
    let active = true;
    rpcRef.current.call(SETTINGS_GET_METHOD).then((v) => {
      if (!active) return;
      const loaded = toSettingsRecord(v);
      latestValues.current = loaded;
      setValues(loaded);
      writeCachedAudioPreferences(loaded);
      setStatus('Saved');
    }).catch(() => { if (active) setStatus('Could not load settings'); });
    refreshStatus();
    return () => { active = false; mountedRef.current = false; };
  }, [refreshStatus]);

  const save = useCallback((patch: Settings) => {
    const version = ++saveVersion.current;
    inFlightSaves.current++;
    const pending = (latestValues.current = { ...latestValues.current, ...patch });
    setValues(pending);
    writeCachedAudioPreferences(pending);
    setStatus('Saving…');
    rpcRef.current.call(SETTINGS_UPDATE_METHOD, pending).then(() => {
      if (version === saveVersion.current) { setFailedPatch(null); setStatus('Saved'); }
    }).catch(() => {
      if (version === saveVersion.current) { setFailedPatch(pending); setStatus('Could not save settings.'); }
    }).finally(() => {
      inFlightSaves.current = Math.max(0, inFlightSaves.current - 1);
    });
  }, []);

  const triggerVoiceReset = useCallback(() => setResetSignal((n) => n + 1), []);
  return {
    values,
    availableSttProviders,
    providerOptions: catalog.providerOptions,
    isLoadingModels: catalog.isLoadingModels,
    modelsError: catalog.modelsError,
    status,
    failedPatch,
    resetSignal,
    refreshStatus,
    refreshModels: () => catalog.loadModels(true),
    save,
    triggerVoiceReset
  };
}

export function StudioSettings({ rpc, onBack, pluginId }: { rpc: Rpc; onBack: () => void; pluginId?: string }) {
  ensureStylesInjected();
  const state = useStudioSettingsState(rpc);
  const navItems = useMemo(
    () => [
      { id: 'ds-sec-voice', label: 'Voice & transcription' },
      { id: 'ds-sec-whisper', label: 'Local Whisper' },
      { id: 'ds-sec-audio', label: 'Audio & Feedback' },
      { id: 'ds-sec-studio', label: 'Draft Studio' },
      { id: 'ds-sec-history', label: 'History & Privacy' },
      { id: 'ds-sec-connections', label: 'Connections' },
      ...(pluginId ? [{ id: 'ds-sec-visibility', label: 'Visibility' }] : [])
    ],
    [pluginId]
  );
  const { activeSectionId, scrollRef, jumpToSection } = useActiveSection(navItems);

  return (
    <div className="ds-settings-shell">
      <div className="ds-settings-topbar">
        <div className="ds-settings-heading-group">
          <h1 className="ds-settings-title">Settings</h1>
          <span className="ds-settings-subtitle">Configure voice and cleanup defaults</span>
        </div>
        <div className="ds-settings-topbar-right">
          <div className="ds-settings-status">
            <span role="status">{state.status}</span>
            {state.failedPatch ? <button type="button" className="ds-btn" onClick={() => state.save(state.failedPatch!)}>Retry</button> : null}
          </div>
          <button type="button" className="ds-btn" onClick={onBack}>Back to Studio</button>
        </div>
      </div>

      <div className="ds-settings-body">
        <nav className="ds-settings-nav" aria-label="Settings sections">
          {navItems.map((item) => (
            <button key={item.id} type="button" className="ds-settings-nav-item" aria-current={activeSectionId === item.id ? 'true' : undefined} onClick={() => jumpToSection(item.id)}>
              {item.label}
            </button>
          ))}
        </nav>

        <main className="ds-settings-scroll" ref={scrollRef}>
          <div className="ds-settings-content">
            <SettingsCategorySection category="Voice & transcription" id="ds-sec-voice" titleId="ds-voice-title" values={state.values} availableSttProviders={state.availableSttProviders} resetSignal={state.resetSignal} onSave={state.save} onResetVoice={state.triggerVoiceReset} />
            <div id="ds-sec-whisper" className="ds-settings-section">
              <LocalWhisperSettings rpc={rpc} sttProvider={state.values.sttProvider ?? defaults.sttProvider} llmProvider={state.values.llmProvider} cleanupEnabled={state.values.cleanupEnabled} onApplyPreset={state.save} onReadyChange={state.refreshStatus} />
            </div>
            <AudioFeedbackSection values={state.values} onSave={state.save} />
            <DraftStudioCleanupSection
              values={state.values}
              providerOptions={state.providerOptions}
              isLoadingModels={state.isLoadingModels}
              modelsError={state.modelsError}
              availableSttProviders={state.availableSttProviders}
              resetSignal={state.resetSignal}
              onRefreshModels={state.refreshModels}
              onSave={state.save}
            />
            <HistoryPrivacySection rpc={rpc} values={state.values} onSave={state.save} />
            <SettingsCategorySection category="Connections" id="ds-sec-connections" titleId="ds-connections-title" values={state.values} availableSttProviders={state.availableSttProviders} resetSignal={state.resetSignal} onSave={state.save} onResetVoice={state.triggerVoiceReset} />
            {pluginId ? (
              <div id="ds-sec-visibility" className="ds-settings-section">
                <VisibilitySettingsSection pluginId={pluginId} />
              </div>
            ) : null}
          </div>
        </main>
      </div>
    </div>
  );
}
