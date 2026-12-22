/**
 * Types shared by the plugin server and the composer UI. Keep this file free of
 * Node and browser imports so both bundles can use it.
 */

/** RPC method names. Shared so the composer and the server agree without importing each other. */
export const TRANSCRIBE_METHOD = 'draftStudio.transcribe';
export const STATUS_METHOD = 'draftStudio.status';
export const REPHRASE_METHOD = 'draftStudio.rephrase';
export const AVAILABLE_MODELS_METHOD = 'draftStudio.availableModels';
export const SETTINGS_GET_METHOD = 'draftStudio.settings.get';
export const SETTINGS_UPDATE_METHOD = 'draftStudio.settings.update';
export const HISTORY_LIST_METHOD = 'draftStudio.history.list';
export const HISTORY_STAR_METHOD = 'draftStudio.history.star';
export const HISTORY_DELETE_METHOD = 'draftStudio.history.delete';
export const HISTORY_CLEAR_METHOD = 'draftStudio.history.clear';
export const HISTORY_PROJECTS_METHOD = 'draftStudio.history.projects';

/** Realtime channel published when host-owned plugin settings change. */
export const SETTINGS_CHANGED_EVENT = 'draftStudio:settingsChanged';
/** Realtime channel published when Draft Studio preferences (cleanup, model, tone, STT, audio) change. */
export const PREFERENCES_CHANGED_EVENT = 'draftStudio:preferencesChanged';
/** Realtime channel published when background provider model discovery updates the catalog. */
export const MODELS_UPDATED_EVENT = 'draftStudio:modelsUpdated';
/** Realtime channel published when activity history or its recording settings change. */
export const HISTORY_CHANGED_EVENT = 'draftStudio:historyChanged';

/** Local Whisper management. Each returns a LocalWhisperResponse. */
export const LOCAL_WHISPER_METHODS = {
  state: 'draftStudio.localWhisper.state',
  installRuntime: 'draftStudio.localWhisper.installRuntime',
  cancelRuntimeInstall: 'draftStudio.localWhisper.cancelRuntimeInstall',
  setAccelerator: 'draftStudio.localWhisper.setAccelerator',
  downloadModel: 'draftStudio.localWhisper.downloadModel',
  cancelModelDownload: 'draftStudio.localWhisper.cancelModelDownload',
  removeModel: 'draftStudio.localWhisper.removeModel',
  selectModel: 'draftStudio.localWhisper.selectModel',
  start: 'draftStudio.localWhisper.start',
  stop: 'draftStudio.localWhisper.stop'
} as const;

export type LocalWhisperAccelerator = 'cpu' | 'metal' | 'vulkan';

export interface LocalWhisperModelView {
  id: string;
  label: string;
  sizeBytes: number;
  memoryEstimate?: string;
  recommended: boolean;
  status: 'available' | 'downloading' | 'installed';
  /** 0..1 while downloading. */
  progress?: number;
}

export interface LocalWhisperStateView {
  platform: { supported: true } | { supported: false; message: string };
  runtime: {
    status: 'not-installed' | 'installing' | 'installed';
    version: string;
    requirements: string[];
    progress?: number;
    accelerator?: LocalWhisperAccelerator;
    availableAccelerators?: LocalWhisperAccelerator[];
    /** True when a previously pinned legacy runtime is active and a newer pinned runtime is available. */
    updateAvailable?: boolean;
  };
  server: { state: 'stopped' | 'starting' | 'running' | 'crashed'; modelId?: string; exitCode?: number | null };
  activeModelId: string | null;
  models: LocalWhisperModelView[];
  lastError: { operation: string; code: string; message: string } | null;
}

/** `state` is null only when Local Whisper could not be initialized at all. */
export type LocalWhisperResponse =
  | { ok: true; state: LocalWhisperStateView }
  | { ok: false; code: string; message: string; state: LocalWhisperStateView | null };

export const STT_PROVIDER_IDS = ['system', 'google-gemini', 'openai', 'local-whisper'] as const;
export type SttProviderId = (typeof STT_PROVIDER_IDS)[number] | string;

/**
 * Built-in cleanup engines (`none` first, then direct API providers and Zana Assistant).
 * Host-discovered Composer providers (e.g. Antigravity, Codex, Claude Code) are also supported
 * via hidden threads locked to a restricted permission mode and isolated from user repos when
 * Zana's built-in Default Project (`quickAgent`) is available.
 */
export const LLM_PROVIDER_IDS = ['none', 'anthropic', 'google', 'openai', 'assistant'] as const;
export type LlmProviderId = (typeof LLM_PROVIDER_IDS)[number] | string;

export const TONE_IDS = ['standard', 'grammar', 'casual', 'conversational', 'formal', 'technical', 'custom'] as const;
export type ToneId = (typeof TONE_IDS)[number];
export type ImproveToneId = Exclude<ToneId, 'custom'>;

export const PROMPT_STYLE_IDS = ['general', 'coding', 'structured', 'concise'] as const;
export type PromptStyleId = (typeof PROMPT_STYLE_IDS)[number];
export const DEFAULT_PROMPT_STYLE: PromptStyleId = 'general';

export const PROMPT_STYLE_LABELS: Readonly<Record<PromptStyleId, string>> = {
  general: 'General',
  coding: 'Coding / Agent',
  structured: 'Structured (XML)',
  concise: 'Concise'
};

export const PRESET_IDS = {
  improve: 'improve',
  executive: 'executive',
  spec: 'spec',
  prompt: 'prompt',
  custom: 'custom',
  translate: 'translate'
} as const;

export type StudioPresetId = (typeof PRESET_IDS)[keyof typeof PRESET_IDS];
export const VALID_PRESET_IDS: ReadonlySet<string> = new Set(Object.values(PRESET_IDS));
export const STRUCTURED_PRESET_IDS: ReadonlySet<string> = new Set([PRESET_IDS.spec, PRESET_IDS.prompt]);

export const ACTIVITY_KINDS = ['dictation', 'dictation_cleanup', 'refinement'] as const;
export type ActivityKind = (typeof ACTIVITY_KINDS)[number];

export const ACTIVITY_SOURCES = ['composer', 'home', 'studio'] as const;
export type ActivitySource = (typeof ACTIVITY_SOURCES)[number];

/** Stable error codes. The UI maps these to messages; `message` is already user-safe. */
export type DraftStudioErrorCode =
  | 'MISSING_KEY'
  | 'AUDIO_EMPTY'
  | 'AUDIO_TOO_LARGE'
  | 'AUDIO_TYPE_UNSUPPORTED'
  | 'INVALID_REQUEST'
  | 'STT_FAILED'
  | 'LLM_FAILED'
  | 'DOWNLOAD_FAILED'
  | 'DOWNLOAD_INTEGRITY'
  | 'DOWNLOAD_NO_SPACE'
  | 'DOWNLOAD_CANCELLED'
  | 'LOCAL_RUNTIME_FAILED'
  | 'INTERNAL';

export interface TranscribeRequest {
  /** Base64-encoded audio bytes from MediaRecorder. */
  audio: string;
  /** MIME type reported by MediaRecorder, for example `audio/webm;codecs=opus`. */
  mimeType: string;
  /** BCP-47 code or `auto`. Defaults to the plugin setting. */
  language?: string;
  /** Skip automatic cleanup for Studio's editable input draft. */
  transcriptionOnly?: boolean;
  /** Surface that initiated the dictation (for activity history). */
  source?: ActivitySource;
  /** Active Zana project id when available. */
  projectId?: string | null;
  /** Active Zana thread id when dictated in a thread composer. */
  threadId?: string | null;
  /** Recording duration in milliseconds when measured by the client. */
  audioDurationMs?: number;
  /** Existing history entry id to update when appending dictation to an active Studio draft. */
  historyEntryId?: string | null;
}

/** Set when transcription succeeded but LLM cleanup did not; the raw text is still returned. */
export interface RefineNotice {
  code: DraftStudioErrorCode;
  message: string;
}

export interface TranscribeSuccess {
  ok: true;
  status: 'ok';
  rawText: string;
  text: string;
  sttProvider: SttProviderId;
  llmProvider: LlmProviderId;
  llmModel: string | null;
  refineNotice?: RefineNotice;
  /** History entry id created or updated for this dictation, when history is enabled. */
  historyEntryId?: string | null;
}

export interface TranscribeNoSpeech {
  ok: true;
  status: 'no-speech';
}

export interface TranscribeFailure {
  ok: false;
  code: DraftStudioErrorCode;
  message: string;
}

export type TranscribeResponse = TranscribeSuccess | TranscribeNoSpeech | TranscribeFailure;

export interface StatusResponse {
  sttProvider: SttProviderId;
  sttKeyConfigured: boolean;
  /** Whether automatic AI text improvement is enabled for mic dictations. */
  cleanupEnabled?: boolean;
  llmProvider: LlmProviderId;
  llmKeyConfigured: boolean;
  /**
   * Upload format the active speech provider needs. `wav` means the app must convert the
   * recording to 16 kHz mono PCM before transcribing; `recorded` sends it as captured.
   */
  audioFormat: AudioUploadFormat;
  availableProviders?: string[];
  /**
   * Speech-to-text providers that are configured and ready to use
   * (always includes `system`, plus direct API providers with a configured key,
   * and `local-whisper` when its runtime is installed with an active model).
   */
  availableSttProviders?: SttProviderId[];
}

/**
 * Resolves the configured speech-to-text providers from a `StatusResponse`.
 * Always includes `system`; omits unconfigured providers that cannot run.
 */
export function resolveAvailableSttProviders(status: StatusResponse | null | undefined): SttProviderId[] {
  if (Array.isArray(status?.availableSttProviders)) {
    const allowed = new Set<string>(status.availableSttProviders.filter((id): id is string => typeof id === 'string' && id.length > 0));
    allowed.add('system');
    return Array.from(allowed);
  }
  const fallback: SttProviderId[] = ['system'];
  if (
    typeof status?.sttProvider === 'string' &&
    status.sttProvider.length > 0 &&
    status.sttProvider !== 'system' &&
    status.sttKeyConfigured === true
  ) {
    fallback.push(status.sttProvider);
  }
  return fallback;
}

export type AudioUploadFormat = 'wav' | 'recorded';

export interface DiscoveredModel {
  id: string;
  label: string;
}

export interface DiscoveredProvider {
  providerId: string;
  displayName: string;
  models: DiscoveredModel[];
  error?: string | null;
}

export interface AvailableModelsRequest {
  refresh?: boolean;
}

export type AvailableModelsResponse = DiscoveredProvider[];

export interface RephraseRequest {
  text: string;
  tone?: ToneId | string;
  /** Preset transformation instruction (e.g. Summarize or Technical Spec), separate from customPrompt. */
  instruction?: string;
  /** Target language code or name when translating text in Draft Studio. */
  targetLanguage?: string;
  /** Prompt-builder style when crafting an AI prompt in Draft Studio. */
  promptStyle?: PromptStyleId | string;
  customPrompt?: string;
  llmProvider?: LlmProviderId;
  llmModel?: string;
  /** Surface that initiated the refinement (defaults to `studio`). */
  source?: ActivitySource;
  /** Active Zana project id when available. */
  projectId?: string | null;
  /** Active Zana thread id when available. */
  threadId?: string | null;
  /** Studio preset identifier (improve, executive, spec, prompt, custom, translate). */
  presetId?: string;
  /** Existing history entry id to coalesce into when refining an active Studio draft. */
  historyEntryId?: string | null;
}

export interface RephraseSuccess {
  ok: true;
  rawText: string;
  text: string;
  llmProvider: LlmProviderId;
  llmModel: string | null;
  durationMs: number;
  /** History entry id created or updated for this refinement, when history is enabled. */
  historyEntryId?: string | null;
}

export interface RephraseFailure {
  ok: false;
  code: DraftStudioErrorCode;
  message: string;
}

export type RephraseResponse = RephraseSuccess | RephraseFailure;

export interface HistoryEntry {
  id: string;
  kind: ActivityKind;
  source: ActivitySource;
  createdAt: number;
  projectId: string | null;
  threadId: string | null;
  rawText: string;
  outputText: string;
  sttProvider: string | null;
  sttModel: string | null;
  llmProvider: string | null;
  llmModel: string | null;
  presetId: string | null;
  tone: string | null;
  targetLanguage: string | null;
  promptStyle?: string | null;
  customPrompt: string | null;
  audioDurationMs: number | null;
  processingDurationMs: number | null;
  refineNotice: RefineNotice | null;
  starred: boolean;
}

export type HistoryTypeFilter = 'all' | 'dictation' | 'refinement';

export interface HistoryListRequest {
  query?: string;
  type?: HistoryTypeFilter;
  source?: ActivitySource | 'all';
  projectId?: string | null;
  starredOnly?: boolean;
  limit?: number;
  offset?: number;
}

export interface HistoryListResponse {
  entries: HistoryEntry[];
  total: number;
  hasMore: boolean;
  historyEnabled: boolean;
  storageAvailable: boolean;
}

export interface HistoryStarRequest {
  id: string;
  starred: boolean;
}

export interface HistoryStarResponse {
  ok: boolean;
  entry?: HistoryEntry;
}

export interface HistoryDeleteRequest {
  id: string;
}

export interface HistoryDeleteResponse {
  ok: boolean;
  deleted: boolean;
}

export interface HistoryClearRequest {
  projectId?: string | null;
  includeStarred?: boolean;
}

export interface HistoryClearResponse {
  ok: boolean;
  deletedCount: number;
}

export interface HistoryProjectOption {
  id: string;
  name: string;
}

export interface HistoryProjectsResponse {
  projects: HistoryProjectOption[];
}

export const DRAFT_STUDIO_PANEL_PATH = 'draft-studio';
export const DRAFT_STUDIO_PROJECT_TAB_ID = 'draft-studio';
export const DRAFT_STUDIO_HISTORY_SUBPATH = 'history';
