import {
  LLM_PROVIDER_IDS,
  STT_PROVIDER_IDS,
  TONE_IDS,
  type LlmProviderId,
  type SttProviderId,
  type ToneId
} from '../shared/protocol.ts';
import {
  DICTIONARY_MAX_TERM_LENGTH,
  DICTIONARY_MAX_TERMS,
  parseDictionary
} from '../shared/dictionary.ts';
import { parseAudioPreferences } from '../shared/audioPreferences.ts';
import { parseCleanupEnabled } from '../shared/cleanupPreferences.ts';
import { parseHistoryPreferences } from '../shared/historyPreferences.ts';
import {
  DEFAULT_COMPOSER_MIC_ENABLED,
  DEFAULT_SHOW_IN_PROJECTS,
  normalizeVisibilitySettings,
  type LegacyMicVisibilityScope
} from '../shared/visibility.ts';

export { DICTIONARY_MAX_TERM_LENGTH, DICTIONARY_MAX_TERMS, parseDictionary };
export const CUSTOM_PROMPT_MAX_CHARS = 2000;
export const DEFAULT_INPUT_LANGUAGE = 'auto';

/** Settings as the rest of the server consumes them. Keys are kept out of logs and out of the UI. */
export interface DraftStudioSettings {
  sttProvider: SttProviderId;
  /** Empty string means "use the provider default". */
  sttModel: string;
  /** Whether automatic AI text improvement runs on mic dictations. */
  cleanupEnabled: boolean;
  llmProvider: LlmProviderId;
  /** Empty string means "use the provider default". */
  llmModel: string;
  tone: ToneId;
  customPrompt: string;
  dictionary: string[];
  inputLanguage: string;
  micDeviceId: string;
  micLabel: string;
  soundCuesEnabled: boolean;
  soundCuesVolume: number;
  historyEnabled: boolean;
  historyMaxEntries: number;
  historyMaxDays: number;
  showInProjects: boolean;
  composerMicEnabled: boolean;
  /** Preserved for legacy `micVisibility: 'main' | 'projects'` until `composerMicEnabled` is saved. */
  legacyMicScope?: LegacyMicVisibilityScope;
  keys: {
    openai: string;
    google: string;
    anthropic: string;
  };
}

export type ApiKeyName = keyof DraftStudioSettings['keys'];

/**
 * API key each key-based provider needs. This is the single source for the provider factories and
 * the status RPC. Providers not listed (system, assistant, none) need no key.
 */
export const STT_PROVIDER_KEYS: Readonly<Record<string, ApiKeyName>> = {
  openai: 'openai',
  'google-gemini': 'google'
};
export const LLM_PROVIDER_KEYS: Readonly<Record<string, ApiKeyName>> = {
  openai: 'openai',
  anthropic: 'anthropic',
  google: 'google'
};

/** Provider name shown in "add your API key" messages. */
export const API_KEY_LABELS: Readonly<Record<ApiKeyName, string>> = {
  openai: 'OpenAI',
  anthropic: 'Anthropic',
  google: 'Google AI'
};

/**
 * Settings are declared here so Zana renders the settings UI.
 * The defaults use Zana host voice transcription and the Zana assistant, so no API key is needed;
 * keys are only required for the optional direct-API providers.
 */
export const SETTING_DESCRIPTORS = {
  showInProjects: {
    type: 'boolean' as const,
    label: 'Show Draft Studio tab in projects',
    description: 'Display a Draft Studio tab inside each project.',
    default: DEFAULT_SHOW_IN_PROJECTS
  },
  composerMicEnabled: {
    type: 'boolean' as const,
    label: 'Composer mic button',
    description: 'Show the voice dictation mic button inside chat composers.',
    default: DEFAULT_COMPOSER_MIC_ENABLED
  },
  tone: {
    type: 'select' as const,
    label: 'Tone',
    options: [...TONE_IDS],
    default: 'standard'
  },
  customPrompt: {
    type: 'string' as const,
    label: 'Custom instructions',
    description: 'Used when Tone is Custom prompt.',
    multiline: true as const
  },
  dictionary: {
    type: 'string' as const,
    label: 'Personal dictionary',
    description: 'Names, acronyms, and jargon to spell correctly. One per line or comma-separated.',
    multiline: true as const
  },
  inputLanguage: {
    type: 'string' as const,
    label: 'Input language',
    description: 'BCP-47 code such as en or de-DE, or auto.',
    default: DEFAULT_INPUT_LANGUAGE
  },
  // Optional keys, needed only by the direct-API providers. The defaults (system, assistant) need none.
  openaiApiKey: {
    type: 'string' as const,
    label: 'OpenAI API key',
    description: 'Only needed for OpenAI speech-to-text or OpenAI cleanup.',
    secret: true as const
  },
  googleApiKey: {
    type: 'string' as const,
    label: 'Google AI API key',
    description: 'Only needed for Google Gemini speech-to-text or Google cleanup.',
    secret: true as const
  },
  anthropicApiKey: {
    type: 'string' as const,
    label: 'Anthropic API key',
    description: 'Only needed for Anthropic cleanup.',
    secret: true as const
  }
};

const HOST_PROVIDER_ID_PATTERN = /^[a-z0-9][a-z0-9._-]{0,63}$/i;

function asTrimmedString(value: unknown, maxChars: number): string {
  return typeof value === 'string' ? value.trim().slice(0, maxChars) : '';
}

function pickOption<T extends string>(value: unknown, options: readonly T[], fallback: T): T {
  return typeof value === 'string' && (options as readonly string[]).includes(value) ? (value as T) : fallback;
}

/**
 * Accepts built-in cleanup provider IDs as well as host-discovered Composer provider IDs
 * (e.g. `antigravity`, `codex`, `claude-code`). Malformed or missing values fall back to `assistant`.
 */
function normalizeLlmProvider(value: unknown): LlmProviderId {
  if (typeof value !== 'string') return 'assistant';
  const trimmed = value.trim();
  if ((LLM_PROVIDER_IDS as readonly string[]).includes(trimmed)) return trimmed as LlmProviderId;
  return HOST_PROVIDER_ID_PATTERN.test(trimmed) ? trimmed : 'assistant';
}

function normalizeLanguage(value: unknown): string {
  const trimmed = typeof value === 'string' ? value.trim() : '';
  // Providers compare against the exact `auto` sentinel, so `AUTO`/`Auto` must map to it.
  if (!trimmed || trimmed.toLowerCase() === DEFAULT_INPUT_LANGUAGE) return DEFAULT_INPUT_LANGUAGE;
  try {
    // Validate the entire tag, including script, region, variant, and extension subtags.
    // Keep the configured spelling rather than applying locale canonicalization.
    Intl.getCanonicalLocales(trimmed);
    return trimmed;
  } catch {
    // Invalid settings fall back to automatic language detection.
    return DEFAULT_INPUT_LANGUAGE;
  }
}

/** Normalizes raw plugin settings once so the rest of the server never handles raw values. */
export function normalizeSettings(raw: Record<string, unknown>): DraftStudioSettings {
  const audio = parseAudioPreferences(raw);
  const history = parseHistoryPreferences(raw);
  const visibility = normalizeVisibilitySettings(raw);
  const llmProvider = normalizeLlmProvider(raw.llmProvider);
  const cleanupEnabled = parseCleanupEnabled({
    cleanupEnabled: raw.cleanupEnabled,
    llmProvider
  });
  return {
    sttProvider: pickOption(raw.sttProvider, STT_PROVIDER_IDS, 'system'),
    sttModel: asTrimmedString(raw.sttModel, 120),
    cleanupEnabled,
    llmProvider,
    llmModel: asTrimmedString(raw.llmModel, 120),
    tone: pickOption(raw.tone, TONE_IDS, 'standard'),
    customPrompt: asTrimmedString(raw.customPrompt, CUSTOM_PROMPT_MAX_CHARS),
    dictionary: parseDictionary(raw.dictionary),
    inputLanguage: normalizeLanguage(raw.inputLanguage),
    micDeviceId: audio.micDeviceId,
    micLabel: audio.micLabel,
    soundCuesEnabled: audio.soundCuesEnabled,
    soundCuesVolume: audio.soundCuesVolume,
    historyEnabled: history.historyEnabled,
    historyMaxEntries: history.historyMaxEntries,
    historyMaxDays: history.historyMaxDays,
    showInProjects: visibility.showInProjects,
    composerMicEnabled: visibility.composerMicEnabled,
    ...(visibility.legacyMicScope ? { legacyMicScope: visibility.legacyMicScope } : {}),
    keys: {
      openai: asTrimmedString(raw.openaiApiKey, 300),
      google: asTrimmedString(raw.googleApiKey, 300),
      anthropic: asTrimmedString(raw.anthropicApiKey, 300)
    }
  };
}
