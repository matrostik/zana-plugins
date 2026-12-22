import type { AudioInput } from './audio.ts';
import { describeProviderError, describeUnexpectedFailure, DraftStudioError } from './errors.ts';
import { STUDIO_REPHRASE_TIMEOUT_MS, type FetchLike } from './http.ts';
import {
  createLlmProvider,
  resolveLlmModel,
  STRUCTURED_REFINE_MAX_OUTPUT_TOKENS,
  type AssistantApi,
  type LlmRefineOptions
} from './llm/providers.ts';
import type { ThreadLlmRunner } from './llm/threadProvider.ts';
import { buildSystemPrompt, buildUserMessage } from './llm/prompts.ts';
import { CUSTOM_PROMPT_MAX_CHARS, type DraftStudioSettings } from './settings.ts';
import { cleanTranscription, isMeaningfulSpeech } from './stt/clean.ts';
import { createSttProvider, type SttProvider, type SttTranscribeOptions } from './stt/providers.ts';
import type { LocalWhisperEndpoint } from './stt/localWhisper.ts';
import { findTargetLanguage } from '../shared/languages.ts';
import {
  DEFAULT_PROMPT_STYLE,
  PRESET_IDS,
  PROMPT_STYLE_IDS,
  STRUCTURED_PRESET_IDS,
  TONE_IDS,
  type LlmProviderId,
  type PromptStyleId,
  type RefineNotice,
  type RephraseRequest,
  type RephraseResponse,
  type ToneId,
  type TranscribeNoSpeech,
  type TranscribeSuccess
} from '../shared/protocol.ts';

export interface PipelineLogger {
  warn(message: string): void;
  error(message: string): void;
}

export interface PipelineDeps {
  fetch: FetchLike;
  log: PipelineLogger;
  serverUrl?: string;
  assistant?: AssistantApi;
  threadRunner?: ThreadLlmRunner;
  localWhisper?: LocalWhisperEndpoint;
}

export type PipelineOutcome = TranscribeSuccess | TranscribeNoSpeech;

export interface ResolvedRephraseTransform {
  effectiveProvider: LlmProviderId;
  effectiveSettings: DraftStudioSettings;
  presetId: string | null;
  tone: ToneId;
  targetLanguage: string | null;
  promptStyle: PromptStyleId | null;
  customPrompt: string | null;
  systemPrompt: string;
  refineOptions?: LlmRefineOptions;
}

export type RephraseTransformResolution =
  | { ok: true; value: ResolvedRephraseTransform }
  | { ok: false; code: 'INVALID_REQUEST'; message: string };

export interface RephraseExecutionResult {
  response: RephraseResponse;
  resolved?: ResolvedRephraseTransform;
}

const STT_LABELS: Record<string, string> = {
  system: 'Zana Voice',
  openai: 'OpenAI',
  'google-gemini': 'Google Gemini',
  'local-whisper': 'Local Whisper'
};

const LLM_LABELS: Record<string, string> = {
  none: '',
  assistant: 'Zana Assistant',
  openai: 'OpenAI',
  anthropic: 'Anthropic',
  google: 'Google Gemini'
};

interface RefineResult {
  text: string;
  model: string | null;
  notice?: RefineNotice;
}

function toDraftStudioError(
  err: unknown,
  code: 'STT_FAILED' | 'LLM_FAILED',
  label: string,
  model?: string
): DraftStudioError {
  if (err instanceof DraftStudioError) return err;
  // Never copy err.message into detail: it is logged and may quote provider response content.
  const detail = describeUnexpectedFailure(err, label, model);
  return new DraftStudioError(code, describeProviderError(err, label, model), { detail });
}

async function transcribeAudio(
  stt: SttProvider,
  audio: AudioInput,
  language: string,
  options?: SttTranscribeOptions
): Promise<string> {
  try {
    return await stt.transcribe(audio, language, options);
  } catch (err) {
    throw toDraftStudioError(err, 'STT_FAILED', STT_LABELS[stt.id] ?? stt.id, stt.model);
  }
}

/**
 * Cleanup failures never lose the dictation. The raw transcript is returned with a notice,
 * so the user sees what happened instead of a silent fallback.
 */
async function refineText(
  rawText: string,
  settings: DraftStudioSettings,
  deps: PipelineDeps,
  projectId?: string
): Promise<RefineResult> {
  if (!settings.cleanupEnabled || settings.llmProvider === 'none') return { text: rawText, model: null };

  const model = resolveLlmModel(settings);
  try {
    const provider = createLlmProvider(settings, deps.fetch, model, {
      assistant: deps.assistant,
      threadRunner: deps.threadRunner
    });
    // Null only when cleanup is off; unavailable providers throw and produce a notice below.
    if (!provider) return { text: rawText, model: null };

    const systemPrompt = buildSystemPrompt({
      tone: settings.tone,
      customPrompt: settings.customPrompt,
      dictionary: settings.dictionary
    });
    const refineOptions: LlmRefineOptions | undefined = projectId ? { projectId } : undefined;
    const text = await provider.refine(systemPrompt, buildUserMessage(rawText), refineOptions);
    return { text, model: provider.model || null };
  } catch (err) {
    const error = toDraftStudioError(err, 'LLM_FAILED', LLM_LABELS[settings.llmProvider] ?? settings.llmProvider, model);
    deps.log.warn(`Cleanup skipped, inserting raw transcript: ${error.detail ?? error.message}`);
    return { text: rawText, model: model || null, notice: { code: error.code, message: error.userMessage } };
  }
}

/**
 * Transcribes recorded audio, then cleans and refines it when cleanup is enabled.
 * Uses Zana host voice transcription and existing AI models without needing API keys.
 */
export async function runDictation(
  audio: AudioInput,
  settings: DraftStudioSettings,
  deps: PipelineDeps,
  options: { projectId?: string } = {}
): Promise<PipelineOutcome> {
  const stt = createSttProvider(settings, deps.fetch, { serverUrl: deps.serverUrl, localWhisper: deps.localWhisper });
  const dictionaryPrompt = settings.dictionary.length > 0 ? settings.dictionary.join(', ') : undefined;
  const spoken = await transcribeAudio(stt, audio, settings.inputLanguage, dictionaryPrompt ? { prompt: dictionaryPrompt } : undefined);
  const rawText = cleanTranscription(spoken);
  if (!isMeaningfulSpeech(rawText)) {
    return { ok: true, status: 'no-speech' };
  }

  const cleanupActive = settings.cleanupEnabled && settings.llmProvider !== 'none';
  const refined = await refineText(rawText, settings, deps, options.projectId);
  return {
    ok: true,
    status: 'ok',
    rawText,
    text: refined.text,
    sttProvider: settings.sttProvider,
    llmProvider: cleanupActive ? settings.llmProvider : 'none',
    llmModel: cleanupActive ? refined.model : null,
    ...(refined.notice ? { refineNotice: refined.notice } : {})
  };
}

function resolveRequestedTone(requested: unknown, fallback: ToneId): ToneId {
  return typeof requested === 'string' && (TONE_IDS as readonly string[]).includes(requested)
    ? (requested as ToneId)
    : fallback;
}

function resolveRequestedPromptStyle(
  request: RephraseRequest,
  requestedPresetId: string | null
): { style?: PromptStyleId; invalid?: boolean } {
  const rawStyle = typeof request.promptStyle === 'string' ? request.promptStyle.trim() : '';
  if (rawStyle) {
    return (PROMPT_STYLE_IDS as readonly string[]).includes(rawStyle)
      ? { style: rawStyle as PromptStyleId }
      : { invalid: true };
  }
  if (requestedPresetId === PRESET_IDS.prompt) {
    return { style: DEFAULT_PROMPT_STYLE };
  }
  return {};
}

/**
 * Resolves the effective transform identity using the same precedence as `buildSystemPrompt`
 * (translation > prompt builder > custom prompt > preset/improve) so execution and history stay in sync.
 */
function resolveEffectiveTransform(params: {
  requestedPresetId: string | null;
  targetLanguageCode: string | null;
  promptStyle: PromptStyleId | null;
  tone: ToneId;
  effectiveCustomPrompt: string;
  requestedCustomPrompt: string | undefined;
}): {
  presetId: string | null;
  targetLanguage: string | null;
  promptStyle: PromptStyleId | null;
  customPrompt: string | null;
} {
  let presetId: string | null;
  let targetLanguage: string | null = null;
  let promptStyle: PromptStyleId | null = null;

  if (params.targetLanguageCode) {
    presetId = PRESET_IDS.translate;
    targetLanguage = params.targetLanguageCode;
  } else if (params.promptStyle) {
    presetId = PRESET_IDS.prompt;
    promptStyle = params.promptStyle;
  } else if (params.tone === 'custom' && params.effectiveCustomPrompt) {
    presetId = PRESET_IDS.custom;
  } else {
    presetId = params.requestedPresetId ?? (params.tone === 'custom' ? PRESET_IDS.custom : null);
  }

  const customPrompt = params.requestedCustomPrompt !== undefined
    ? (params.requestedCustomPrompt || null)
    : presetId === PRESET_IDS.custom
      ? (params.effectiveCustomPrompt || null)
      : null;

  return { presetId, targetLanguage, promptStyle, customPrompt };
}

function buildEffectiveRephraseSettings(
  request: RephraseRequest,
  settings: DraftStudioSettings
): {
  effectiveProvider: LlmProviderId;
  effectiveSettings: DraftStudioSettings;
  requestedCustomPrompt: string | undefined;
} {
  const requestedProvider = typeof request.llmProvider === 'string' && request.llmProvider.trim()
    ? request.llmProvider.trim()
    : undefined;
  const effectiveProvider = (requestedProvider ?? settings.llmProvider) as LlmProviderId;
  const requestedModel = typeof request.llmModel === 'string' ? request.llmModel.trim() : '';
  // Reuse the saved model only when the effective provider matches the saved provider.
  const effectiveModel = requestedModel
    ? requestedModel
    : effectiveProvider === settings.llmProvider
      ? settings.llmModel
      : '';
  const tone = resolveRequestedTone(request.tone, settings.tone);
  const requestedCustomPrompt = typeof request.customPrompt === 'string'
    ? request.customPrompt.trim().slice(0, CUSTOM_PROMPT_MAX_CHARS)
    : undefined;
  const effectiveSettings: DraftStudioSettings = {
    ...settings,
    llmProvider: effectiveProvider,
    llmModel: effectiveModel,
    tone,
    ...(requestedCustomPrompt !== undefined ? { customPrompt: requestedCustomPrompt } : {})
  };
  return { effectiveProvider, effectiveSettings, requestedCustomPrompt };
}

function validateRephraseOptions(
  request: RephraseRequest,
  requestedPresetId: string | null
):
  | { ok: true; targetLanguage?: ReturnType<typeof findTargetLanguage>; promptStyle?: PromptStyleId }
  | { ok: false; code: 'INVALID_REQUEST'; message: string } {
  const rawTargetLanguage = typeof request.targetLanguage === 'string' ? request.targetLanguage.trim() : '';
  const targetLanguage = rawTargetLanguage ? findTargetLanguage(rawTargetLanguage) : undefined;
  if (rawTargetLanguage && !targetLanguage) {
    return { ok: false, code: 'INVALID_REQUEST', message: 'Unsupported target language.' };
  }
  const promptStyle = resolveRequestedPromptStyle(request, requestedPresetId);
  if (promptStyle.invalid) {
    return { ok: false, code: 'INVALID_REQUEST', message: 'Unsupported prompt style.' };
  }
  return { ok: true, targetLanguage, promptStyle: promptStyle.style };
}

function buildRephraseRefineOptions(request: RephraseRequest, presetId: string | null): LlmRefineOptions {
  const projectId = typeof request.projectId === 'string' && request.projectId.trim()
    ? request.projectId.trim()
    : undefined;
  return {
    timeoutMs: STUDIO_REPHRASE_TIMEOUT_MS,
    ...(projectId ? { projectId } : {}),
    ...(presetId !== null && STRUCTURED_PRESET_IDS.has(presetId)
      ? { maxOutputTokens: STRUCTURED_REFINE_MAX_OUTPUT_TOKENS }
      : {})
  };
}

/**
 * Validates rephrase request options once and builds the effective transform metadata,
 * system prompt, and token budget shared by execution and activity history.
 */
export function resolveRephraseTransform(
  request: RephraseRequest,
  settings: DraftStudioSettings
): RephraseTransformResolution {
  const { effectiveProvider, effectiveSettings, requestedCustomPrompt } = buildEffectiveRephraseSettings(request, settings);
  const requestedPresetId = typeof request.presetId === 'string' && request.presetId.trim()
    ? request.presetId.trim()
    : null;
  const validated = validateRephraseOptions(request, requestedPresetId);
  if (!validated.ok) return validated;

  const effective = resolveEffectiveTransform({
    requestedPresetId,
    targetLanguageCode: validated.targetLanguage?.code ?? null,
    promptStyle: validated.promptStyle ?? null,
    tone: effectiveSettings.tone,
    effectiveCustomPrompt: effectiveSettings.customPrompt,
    requestedCustomPrompt
  });
  const instruction = typeof request.instruction === 'string'
    ? request.instruction.trim().slice(0, CUSTOM_PROMPT_MAX_CHARS) || undefined
    : undefined;
  const systemPrompt = buildSystemPrompt({
    tone: effectiveSettings.tone,
    customPrompt: effectiveSettings.customPrompt,
    ...(effective.targetLanguage && validated.targetLanguage ? { targetLanguage: validated.targetLanguage.label } : {}),
    ...(effective.promptStyle ? { promptStyle: effective.promptStyle } : {}),
    ...(instruction ? { instruction } : {}),
    dictionary: effectiveSettings.dictionary
  });

  return {
    ok: true,
    value: {
      effectiveProvider,
      effectiveSettings,
      presetId: effective.presetId,
      tone: effectiveSettings.tone,
      targetLanguage: effective.targetLanguage,
      promptStyle: effective.promptStyle,
      customPrompt: effective.customPrompt,
      systemPrompt,
      refineOptions: buildRephraseRefineOptions(request, effective.presetId)
    }
  };
}

/**
 * Executes a rephrase request and returns both the RPC response and the resolved transform metadata
 * so callers (such as history recording) record the exact transform that ran.
 */
export async function executeRephrase(
  request: RephraseRequest,
  settings: DraftStudioSettings,
  deps: PipelineDeps
): Promise<RephraseExecutionResult> {
  const start = Date.now();
  const rawText = (request.text ?? '').trim();
  if (!rawText) {
    return { response: { ok: false, code: 'AUDIO_EMPTY', message: 'No text provided to refine.' } };
  }

  // Cleanup-disabled pass-through runs before validating transform options.
  const { effectiveProvider: requestedEffectiveProvider } = buildEffectiveRephraseSettings(request, settings);
  if (requestedEffectiveProvider === 'none') {
    return {
      response: { ok: true, rawText, text: rawText, llmProvider: 'none', llmModel: null, durationMs: Date.now() - start }
    };
  }

  const resolution = resolveRephraseTransform(request, settings);
  if (!resolution.ok) {
    return { response: resolution };
  }
  const resolved = resolution.value;
  const { effectiveProvider, effectiveSettings } = resolved;

  const model = resolveLlmModel(effectiveSettings);
  try {
    const provider = createLlmProvider(effectiveSettings, deps.fetch, model, {
      assistant: deps.assistant,
      threadRunner: deps.threadRunner
    });
    if (!provider) {
      return {
        resolved,
        response: { ok: true, rawText, text: rawText, llmProvider: effectiveProvider, llmModel: null, durationMs: Date.now() - start }
      };
    }

    const text = await provider.refine(resolved.systemPrompt, buildUserMessage(rawText), resolved.refineOptions);
    return {
      resolved,
      response: { ok: true, rawText, text, llmProvider: effectiveProvider, llmModel: provider.model || null, durationMs: Date.now() - start }
    };
  } catch (err) {
    const error = toDraftStudioError(err, 'LLM_FAILED', LLM_LABELS[effectiveProvider] ?? effectiveProvider, model);
    deps.log.warn(`Rephrase failed: ${error.detail ?? error.message}`);
    return { response: { ok: false, code: error.code, message: error.userMessage } };
  }
}

/**
 * Rephrases or refines existing text directly using LLM providers.
 */
export async function runRephrase(
  request: RephraseRequest,
  settings: DraftStudioSettings,
  deps: PipelineDeps
): Promise<RephraseResponse> {
  return (await executeRephrase(request, settings, deps)).response;
}
