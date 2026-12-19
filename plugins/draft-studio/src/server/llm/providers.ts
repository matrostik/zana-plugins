import { describeProviderError, describeUnexpectedFailure, missingKeyError, DraftStudioError } from '../errors.ts';
import { GEMINI_FINISH_OK, geminiGenerateContentUrl } from '../gemini.ts';
import { postJson, PROVIDER_TIMEOUT_MS, type FetchLike, type ProviderCall } from '../http.ts';
import { migrateModelName } from '../models.ts';
import { API_KEY_LABELS, LLM_PROVIDER_KEYS, type DraftStudioSettings } from '../settings.ts';
import type { LlmProviderId } from '../../shared/protocol.ts';
import { ThreadLlmProvider, type ThreadLlmRunner } from './threadProvider.ts';

export const OPENAI_CHAT_URL = 'https://api.openai.com/v1/chat/completions';
export const ANTHROPIC_MESSAGES_URL = 'https://api.anthropic.com/v1/messages';
const ANTHROPIC_API_VERSION = '2023-06-01';

/** Output cap for one refinement, applied to every provider. Dictation cleanup is short; this bounds cost on runaway output. */
export const REFINE_MAX_OUTPUT_TOKENS = 1024;
/** Higher visible-output cap for structured Studio transforms (AI prompt builder and technical specs). */
export const STRUCTURED_REFINE_MAX_OUTPUT_TOKENS = 2048;
/**
 * Reasoning models count hidden reasoning tokens against the output cap, so they get
 * extra headroom on top of the visible-output cap. Low reasoning effort keeps that spend small.
 */
export const REASONING_TOKEN_HEADROOM = 3072;
export const REFINE_REASONING_EFFORT = 'low';
const REFINE_TEMPERATURE = 0.3;

export interface LlmRefineOptions {
  maxOutputTokens?: number;
  timeoutMs?: number;
  projectId?: string;
}

export interface LlmProvider {
  readonly id: Exclude<LlmProviderId, 'none'>;
  readonly model: string;
  /** Returns refined text for the given system prompt and user message. */
  refine(systemPrompt: string, userMessage: string, options?: LlmRefineOptions): Promise<string>;
}

/** OpenAI o-series reasoning models: "o" followed by a digit (o1, o3-mini, o4-mini, ...). */
const O_SERIES_MODEL_PATTERN = /^o[0-9]/;

/**
 * Reasoning models reject a custom temperature.
 * Includes luna, OpenAI o-series reasoning families (o1, o3, o4, ...), and gpt-5 reasoning families
 * (e.g. gpt-5.4-nano), which reject custom temperatures and require fixed defaults.
 */
export function isFixedTemperatureModel(model: string): boolean {
  return model.includes('luna') || O_SERIES_MODEL_PATTERN.test(model) || model.includes('gpt-5');
}

/**
 * Temperature and token budget for an OpenAI cleanup request. Reasoning models get low
 * effort and extra headroom so hidden reasoning does not use up the visible-output budget.
 */
export function openAiSamplingParams(
  model: string,
  maxOutputTokens: number = REFINE_MAX_OUTPUT_TOKENS
): Record<string, string | number> {
  if (isFixedTemperatureModel(model)) {
    return {
      reasoning_effort: REFINE_REASONING_EFFORT,
      max_completion_tokens: maxOutputTokens + REASONING_TOKEN_HEADROOM
    };
  }
  return { temperature: REFINE_TEMPERATURE, max_completion_tokens: maxOutputTokens };
}

interface OpenAiChatResponse {
  choices?: Array<{
    finish_reason?: string | null;
    message?: { content?: string | null };
  }>;
}

/** Minimal view of `zcc.sdk.assistant`: bounded text-only inference with no agent tools or project access. */
export interface AssistantApi {
  complete(args: { instructions: string; prompt: string; signal?: AbortSignal }): Promise<{ text: string }>;
}

/**
 * The assistant API takes no model parameter, so the Cleanup model setting cannot apply to it.
 * The response reports this label instead of the unused setting.
 */
export const ASSISTANT_MODEL_LABEL = 'assistant';
const ASSISTANT_LABEL = 'Zana Assistant';

/**
 * Uses Zana's built-in assistant inference (`zcc.sdk.assistant.complete`).
 * Bounded text-only call using the host's existing login; requires no API key.
 */
export class AssistantLlmProvider implements LlmProvider {
  readonly id: Exclude<LlmProviderId, 'none'>;
  readonly model: string;

  constructor(
    private readonly assistant: AssistantApi,
    private readonly timeoutMs = PROVIDER_TIMEOUT_MS,
    model: string = ASSISTANT_MODEL_LABEL,
    id: Exclude<LlmProviderId, 'none'> = 'assistant'
  ) {
    this.model = model;
    this.id = id;
  }

  async refine(systemPrompt: string, userMessage: string, options?: LlmRefineOptions): Promise<string> {
    let response: { text: string };
    const label = this.id === 'assistant' ? ASSISTANT_LABEL : String(this.id);
    const timeoutMs = options?.timeoutMs ?? this.timeoutMs;
    try {
      response = await withDeadline(
        (signal) => this.assistant.complete({ instructions: systemPrompt, prompt: userMessage, signal }),
        timeoutMs
      );
    } catch (err) {
      // Never surface err.message: it may quote credentials, transcript text, or host internals.
      throw new DraftStudioError('LLM_FAILED', describeProviderError(err, label, this.model), {
        detail: describeUnexpectedFailure(err, label)
      });
    }
    return requireText(response?.text, label);
  }
}

/**
 * Runs `task` with an abort signal and rejects with a TimeoutError after `timeoutMs`, even if the
 * task ignores the signal. A stuck call still reaches the pipeline's raw-transcript fallback.
 */
async function withDeadline<T>(task: (signal: AbortSignal) => Promise<T>, timeoutMs: number): Promise<T> {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const deadline = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      const timeout = new Error(`Timed out after ${timeoutMs} ms`);
      timeout.name = 'TimeoutError';
      controller.abort(timeout);
      reject(timeout);
    }, timeoutMs);
  });
  try {
    return await Promise.race([task(controller.signal), deadline]);
  } finally {
    clearTimeout(timer);
  }
}

export class OpenAiLlmProvider implements LlmProvider {
  readonly id = 'openai' as const;

  constructor(
    private readonly apiKey: string,
    readonly model: string,
    private readonly fetchImpl: FetchLike
  ) {}

  async refine(systemPrompt: string, userMessage: string, options?: LlmRefineOptions): Promise<string> {
    const maxOutputTokens = options?.maxOutputTokens ?? REFINE_MAX_OUTPUT_TOKENS;
    const requestOptions = options?.timeoutMs !== undefined ? { timeoutMs: options.timeoutMs } : undefined;
    const data = await postJson<OpenAiChatResponse>(
      this.fetchImpl,
      OPENAI_CHAT_URL,
      { Authorization: `Bearer ${this.apiKey}` },
      {
        model: this.model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userMessage }
        ],
        ...openAiSamplingParams(this.model, maxOutputTokens)
      },
      this.callInfo(),
      requestOptions
    );
    const choice = data.choices?.[0];
    if (choice?.finish_reason === 'length') {
      throw new DraftStudioError('LLM_FAILED', 'OpenAI response reached the token limit. Raw transcript inserted.', {
        detail: 'OpenAI output cut off: finish_reason is length'
      });
    }
    return requireText(choice?.message?.content, 'OpenAI');
  }

  private callInfo(): ProviderCall {
    return { label: 'OpenAI', code: 'LLM_FAILED', model: this.model };
  }
}

interface AnthropicMessageResponse {
  stop_reason?: string | null;
  content?: Array<{ type?: string; text?: string }>;
}

export class AnthropicLlmProvider implements LlmProvider {
  readonly id = 'anthropic' as const;

  constructor(
    private readonly apiKey: string,
    readonly model: string,
    private readonly fetchImpl: FetchLike
  ) {}

  async refine(systemPrompt: string, userMessage: string, options?: LlmRefineOptions): Promise<string> {
    const maxOutputTokens = options?.maxOutputTokens ?? REFINE_MAX_OUTPUT_TOKENS;
    const requestOptions = options?.timeoutMs !== undefined ? { timeoutMs: options.timeoutMs } : undefined;
    const data = await postJson<AnthropicMessageResponse>(
      this.fetchImpl,
      ANTHROPIC_MESSAGES_URL,
      { 'x-api-key': this.apiKey, 'anthropic-version': ANTHROPIC_API_VERSION },
      {
        model: this.model,
        system: systemPrompt,
        messages: [{ role: 'user', content: userMessage }],
        max_tokens: maxOutputTokens
      },
      { label: 'Anthropic', code: 'LLM_FAILED', model: this.model },
      requestOptions
    );
    if (data.stop_reason === 'max_tokens') {
      throw new DraftStudioError('LLM_FAILED', 'Anthropic response reached the token limit. Raw transcript inserted.', {
        detail: 'Anthropic output cut off: stop_reason is max_tokens'
      });
    }
    const block = data.content?.[0];
    return requireText(block?.type === 'text' ? block.text : undefined, 'Anthropic');
  }
}

interface GeminiGenerateResponse {
  candidates?: Array<{
    finishReason?: string | null;
    content?: { parts?: Array<{ text?: string }> };
  }>;
}

export class GoogleLlmProvider implements LlmProvider {
  readonly id = 'google' as const;

  constructor(
    private readonly apiKey: string,
    readonly model: string,
    private readonly fetchImpl: FetchLike
  ) {}

  async refine(systemPrompt: string, userMessage: string, options?: LlmRefineOptions): Promise<string> {
    const maxOutputTokens = options?.maxOutputTokens ?? REFINE_MAX_OUTPUT_TOKENS;
    const requestOptions = options?.timeoutMs !== undefined ? { timeoutMs: options.timeoutMs } : undefined;
    const data = await postJson<GeminiGenerateResponse>(
      this.fetchImpl,
      geminiGenerateContentUrl(this.model),
      { 'x-goog-api-key': this.apiKey },
      {
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: 'user', parts: [{ text: userMessage }] }],
        // Gemini thinking models count thoughts against maxOutputTokens, so reuse the reasoning headroom.
        generationConfig: { maxOutputTokens: maxOutputTokens + REASONING_TOKEN_HEADROOM }
      },
      { label: 'Google Gemini', code: 'LLM_FAILED', model: this.model },
      requestOptions
    );
    const candidate = data.candidates?.[0];
    const finishReason = candidate?.finishReason;
    if (finishReason === 'MAX_TOKENS') {
      throw new DraftStudioError('LLM_FAILED', 'Google Gemini response reached the token limit. Raw transcript inserted.', {
        detail: 'Google Gemini output cut off: finishReason is MAX_TOKENS'
      });
    }
    // SAFETY, RECITATION and similar stops can carry partial text; never insert it as a finished refinement.
    if (finishReason && finishReason !== GEMINI_FINISH_OK) {
      throw new DraftStudioError('LLM_FAILED', 'Google Gemini could not clean up this transcript. Raw transcript inserted.', {
        detail: `Google Gemini cleanup stopped: finishReason is ${finishReason}`
      });
    }
    const text = (candidate?.content?.parts ?? []).map((part) => part.text ?? '').join('');
    return requireText(text, 'Google Gemini');
  }
}

function requireText(text: string | null | undefined, label: string): string {
  const trimmed = text?.trim();
  if (!trimmed) {
    throw new DraftStudioError('LLM_FAILED', `${label} returned an empty response. Try again.`, {
      detail: `${label} returned no text content`
    });
  }
  return trimmed;
}

/**
 * Resolves the effective LLM model name from settings, migrating retired aliases.
 * The assistant always reports its fixed label because it does not accept a model.
 */
export function resolveLlmModel(settings: Pick<DraftStudioSettings, 'llmModel' | 'llmProvider'>): string {
  if (settings.llmProvider === 'assistant') return ASSISTANT_MODEL_LABEL;
  return migrateModelName(settings.llmModel || undefined, settings.llmProvider);
}

export interface LlmFactoryDeps {
  assistant?: AssistantApi;
  threadRunner?: ThreadLlmRunner;
}

/**
 * Builds the cleanup provider for the configured engine. Returns null only when cleanup is off.
 * Direct API providers use their configured API key; Zana Assistant uses `sdk.assistant`;
 * host-discovered Composer providers (e.g. Antigravity, Codex, Claude Code) run via hidden
 * provider threads (`sdk.threads`) when available, falling back to `sdk.assistant` otherwise.
 */
export function createLlmProvider(
  settings: DraftStudioSettings,
  fetchImpl: FetchLike,
  resolvedModel?: string,
  deps: LlmFactoryDeps = {}
): LlmProvider | null {
  if (settings.llmProvider === 'none') return null;
  if (settings.llmProvider === 'assistant') return createAssistantProvider(deps.assistant);
  const effectiveModel = resolvedModel ?? resolveLlmModel(settings);
  const direct = createDirectProvider(settings, effectiveModel, fetchImpl);
  if (direct) return direct;
  if (deps.threadRunner) {
    return new ThreadLlmProvider(
      deps.threadRunner,
      settings.llmProvider as Exclude<LlmProviderId, 'none'>,
      effectiveModel || settings.llmModel || ''
    );
  }
  if (deps.assistant) {
    return new AssistantLlmProvider(
      deps.assistant,
      PROVIDER_TIMEOUT_MS,
      effectiveModel || settings.llmModel || ASSISTANT_MODEL_LABEL,
      settings.llmProvider as Exclude<LlmProviderId, 'none'>
    );
  }
  throw new DraftStudioError(
    'LLM_FAILED',
    `Cleanup provider "${settings.llmProvider}" is not supported. Choose another in Draft Studio settings.`
  );
}

function createAssistantProvider(assistant: AssistantApi | undefined): LlmProvider {
  if (!assistant) throw new DraftStudioError('LLM_FAILED', 'Zana assistant inference is not available.');
  return new AssistantLlmProvider(assistant);
}

/**
 * Direct API providers. Each one needs its own key and throws MISSING_KEY without it, like the
 * STT factory. Returns null for a provider id that is not a direct API provider.
 */
function createDirectProvider(settings: DraftStudioSettings, model: string, fetchImpl: FetchLike): LlmProvider | null {
  const keyName = LLM_PROVIDER_KEYS[settings.llmProvider];
  if (!keyName) return null;
  const apiKey = settings.keys[keyName];
  if (!apiKey) throw missingKeyError(API_KEY_LABELS[keyName]);
  switch (settings.llmProvider) {
    case 'openai':
      return new OpenAiLlmProvider(apiKey, model, fetchImpl);
    case 'anthropic':
      return new AnthropicLlmProvider(apiKey, model, fetchImpl);
    case 'google':
      return new GoogleLlmProvider(apiKey, model, fetchImpl);
    default:
      return null;
  }
}
