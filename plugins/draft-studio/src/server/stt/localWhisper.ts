import { DraftStudioError } from '../errors.ts';
import { parseJsonResponse, sendRequest, type FetchLike, type ProviderCall } from '../http.ts';
import type { AudioInput } from '../audio.ts';
import type { SttProvider, SttTranscribeOptions } from './providers.ts';

/**
 * Upper bound for one local transcription. A two-minute clip on a slow CPU with a large
 * model can take well over the 30-second cloud timeout. Tune after benchmarks.
 */
export const LOCAL_WHISPER_TIMEOUT_MS = 120_000;

/** Requests allowed in flight or waiting. The runtime transcribes one at a time. */
export const LOCAL_WHISPER_MAX_PENDING = 3;

/** Anti-hallucination thresholds tuned for short-to-medium dictation clips. */
const WHISPER_TEMPERATURE = '0.0';
const WHISPER_ENTROPY_THRESHOLD = '2.8';
const WHISPER_LOGPROB_THRESHOLD = '-1.25';
/** 60 seconds of 16 kHz mono 16-bit PCM WAV (~1.92 MB); bounds cross-window repetition loops. */
export const LONG_AUDIO_WAV_BYTES = 16_000 * 2 * 60;
/** Small bounded context for long recordings when a dictionary prompt is supplied so Whisper retains vocabulary hints. */
export const LONG_AUDIO_PROMPT_MAX_CONTEXT = 64;
/** Keep vocabulary prompt well within Whisper's 224-token prompt window. */
const MAX_PROMPT_CHARS = 800;

const LABEL = 'Local Whisper';
const NETWORK_ERROR_PATTERN = /econnrefused|econnreset|fetch failed/i;
const EDGE_PUNCTUATION_PATTERN = /^[\s.,!?;:\-–—"'()[\]]+|[\s.,!?;:\-–—"'()[\]]+$/g;

/** Where transcriptions are sent. Implemented by the runtime manager or an external server setting. */
export interface LocalWhisperEndpoint {
  /** Base URL of a ready server. May start the managed runtime. Throws DraftStudioError when unavailable. */
  resolveBaseUrl(): Promise<string>;
  /** Model name for logs, for example `base`, or `external` for a user-run server. */
  modelLabel(): string;
  /** Optional hook to reset the manager's idle unload timer after transcription activity. */
  touchActivity?(): void;
  /** Shared across requests; the pipeline builds a new provider for each one. */
  queue: TranscriptionQueue;
}

/**
 * Runs transcriptions one at a time and rejects new work once `maxPending` requests are
 * in flight or waiting, so a burst of dictations can't pile up behind a slow model.
 */
export class TranscriptionQueue {
  private pending = 0;
  private tail: Promise<unknown> = Promise.resolve();

  constructor(private readonly maxPending: number = LOCAL_WHISPER_MAX_PENDING) {}

  get size(): number {
    return this.pending;
  }

  run<T>(task: () => Promise<T>): Promise<T> {
    if (this.pending >= this.maxPending) {
      return Promise.reject(
        new DraftStudioError('STT_FAILED', 'Local Whisper is still working on earlier recordings. Try again in a moment.', {
          detail: `Local Whisper queue full (${this.pending} pending)`
        })
      );
    }
    this.pending += 1;
    // Decrement inside the promise the caller awaits, so the slot is free by the time they see the result.
    const result = this.tail.then(task).finally(() => {
      this.pending -= 1;
    });
    // The chain continues whether or not this task fails.
    this.tail = result.catch(() => undefined);
    return result;
  }

  /**
   * Serializes a runtime maintenance step (such as committing an upgrade or backend switch)
   * behind active transcriptions without being rejected by `maxPending`.
   */
  runMaintenance<T>(task: () => Promise<T>): Promise<T> {
    const result = this.tail.then(task);
    this.tail = result.catch(() => undefined);
    return result;
  }
}

function normalizeEchoComparison(value: string): string {
  return value.trim().toLowerCase().replace(EDGE_PUNCTUATION_PATTERN, '').replace(/\s+/g, ' ');
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Strips dictionary prompt text when whisper.cpp echoes it verbatim on silence/noise
 * or prepends the full multi-term prompt before genuine speech. Preserves genuine speech
 * that merely begins with an individual dictionary term.
 */
export function stripPromptEcho(text: string, prompt: string | undefined): string {
  const trimmedText = text.trim();
  const trimmedPrompt = prompt?.trim() ?? '';
  if (!trimmedText || !trimmedPrompt) return trimmedText;

  const normalizedPrompt = normalizeEchoComparison(trimmedPrompt);
  if (normalizedPrompt && normalizeEchoComparison(trimmedText) === normalizedPrompt) {
    return '';
  }

  const terms = trimmedPrompt
    .split(/[,\n;]+/)
    .map((term) => term.trim())
    .filter(Boolean);
  if (terms.length >= 2) {
    const prefixPattern = new RegExp(`^${terms.map(escapeRegExp).join('[\\s,;.]+')}(?:[\\s.,!?;:\\-–—]+|$)`, 'i');
    if (prefixPattern.test(trimmedText)) {
      return trimmedText.replace(prefixPattern, '').trim();
    }
  }

  return trimmedText;
}

/**
 * Transcribes with a whisper.cpp server on this machine. Expects 16 kHz WAV, which the app
 * produces, so the managed runtime never needs FFmpeg. Never falls back to a cloud provider.
 */
export class LocalWhisperSttProvider implements SttProvider {
  readonly id = 'local-whisper' as const;
  readonly model: string;

  constructor(
    private readonly endpoint: LocalWhisperEndpoint,
    private readonly fetchImpl: FetchLike
  ) {
    this.model = endpoint.modelLabel();
  }

  async transcribe(audio: AudioInput, language: string, options?: SttTranscribeOptions): Promise<string> {
    if (audio.mimeType !== 'audio/wav') {
      throw new DraftStudioError('AUDIO_TYPE_UNSUPPORTED', 'Local Whisper needs a WAV recording. Reload Draft Studio and try again.', {
        detail: `Local Whisper received ${audio.mimeType}`
      });
    }
    return this.endpoint.queue.run(() => this.send(audio, language, options));
  }

  private async send(audio: AudioInput, language: string, options?: SttTranscribeOptions): Promise<string> {
    const baseUrl = await this.endpoint.resolveBaseUrl();
    const prompt = options?.prompt?.trim().slice(0, MAX_PROMPT_CHARS);
    const form = new FormData();
    form.append('file', new Blob([new Uint8Array(audio.buffer)], { type: audio.mimeType }), audio.fileName);
    form.append('response_format', 'json');
    form.append('translate', 'false');
    form.append('temperature', WHISPER_TEMPERATURE);
    form.append('entropy_thold', WHISPER_ENTROPY_THRESHOLD);
    form.append('logprob_thold', WHISPER_LOGPROB_THRESHOLD);
    if (audio.buffer.byteLength > LONG_AUDIO_WAV_BYTES) {
      form.append('max_context', prompt ? String(LONG_AUDIO_PROMPT_MAX_CONTEXT) : '0');
    }
    // whisper.cpp takes ISO-639-1 codes or `auto`.
    form.append('language', language && language !== 'auto' ? language.split('-')[0] : 'auto');
    if (prompt) {
      form.append('prompt', prompt);
    }

    const call: ProviderCall = { label: LABEL, code: 'STT_FAILED', model: this.model };
    let response: Response;
    try {
      response = await sendRequest(
        this.fetchImpl,
        `${baseUrl}/inference`,
        { method: 'POST', body: form, redirect: 'error' },
        call,
        { timeoutMs: LOCAL_WHISPER_TIMEOUT_MS }
      );
    } catch (error) {
      throw describeLocalFailure(error, this.model);
    } finally {
      this.endpoint.touchActivity?.();
    }
    const body = await parseJsonResponse<{ text?: unknown } | null>(response, call);
    if (typeof body?.text !== 'string') {
      throw new DraftStudioError('STT_FAILED', 'Local Whisper returned an unreadable response. Try again.', {
        detail: `Local Whisper response had no text field for model ${this.model}`
      });
    }
    return stripPromptEcho(body.text, prompt);
  }
}

/** Replaces cloud-oriented messages (API keys, internet) with ones that fit a local runtime. */
function describeLocalFailure(error: unknown, model: string): unknown {
  if (error instanceof DraftStudioError) {
    if (error.status === 400) return withMessage(error, "Local Whisper couldn't read this recording. Try again.");
    if (error.status !== undefined) return withMessage(error, 'Local Whisper failed to transcribe this recording. Try again.');
    return error;
  }
  const name = error instanceof Error ? error.name : '';
  if (name === 'TimeoutError' || name === 'AbortError') {
    // The request is abandoned here, but the runtime may still finish the work; the queue absorbs that.
    return new DraftStudioError('STT_FAILED', 'Local Whisper took too long. Try a shorter recording or a smaller model.', {
      detail: `Local Whisper request timed out after ${LOCAL_WHISPER_TIMEOUT_MS} ms for model ${model}`
    });
  }
  const code = (error as { cause?: { code?: unknown } } | null)?.cause?.code;
  const message = error instanceof Error ? error.message : '';
  if (code === 'ECONNREFUSED' || code === 'ECONNRESET' || NETWORK_ERROR_PATTERN.test(message)) {
    return new DraftStudioError('STT_FAILED', "Local Whisper isn't running. Start it in Draft Studio settings.", {
      detail: `Local Whisper connection failed for model ${model} (code=${typeof code === 'string' ? code : 'unknown'})`
    });
  }
  return error;
}

function withMessage(error: DraftStudioError, userMessage: string): DraftStudioError {
  return new DraftStudioError(error.code, userMessage, { status: error.status, detail: error.detail });
}
