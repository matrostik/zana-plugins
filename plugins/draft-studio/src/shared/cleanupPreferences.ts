import type { LlmProviderId } from './protocol.ts';

export const DEFAULT_CLEANUP_ENABLED = true;

export interface CleanupPreferenceSource {
  cleanupEnabled?: unknown;
  llmProvider?: unknown;
}

/**
 * Resolves whether automatic AI text improvement is enabled for mic dictations.
 * Respects an explicit `cleanupEnabled` boolean/string first, falling back to the legacy
 * `llmProvider === 'none'` sentinel when `cleanupEnabled` is not set.
 */
export function parseCleanupEnabled(raw: CleanupPreferenceSource | null | undefined): boolean {
  if (!raw || typeof raw !== 'object') return DEFAULT_CLEANUP_ENABLED;
  const flag = raw.cleanupEnabled;
  if (flag === false) return false;
  if (flag === true) return true;
  if (typeof flag === 'string') {
    const normalized = flag.trim().toLowerCase();
    if (normalized === 'false') return false;
    if (normalized === 'true') return true;
  }
  if (typeof raw.llmProvider === 'string' && raw.llmProvider.trim() === 'none') {
    return false;
  }
  return DEFAULT_CLEANUP_ENABLED;
}

/**
 * Whether automatic cleanup will actually run for a dictation given normalized or raw settings.
 * Returns false if `cleanupEnabled` is false OR if `llmProvider` is explicitly `'none'`.
 */
export function isCleanupActive(raw: CleanupPreferenceSource | null | undefined): boolean {
  if (!parseCleanupEnabled(raw)) return false;
  if (raw && typeof raw.llmProvider === 'string' && raw.llmProvider.trim() === 'none') return false;
  return true;
}

/**
 * Picks a remembered non-'none' LLM provider so re-enabling cleanup restores a real engine.
 */
export function resolveRememberedLlmProvider(provider: unknown): Exclude<LlmProviderId, 'none'> {
  if (typeof provider === 'string') {
    const trimmed = provider.trim();
    if (trimmed && trimmed !== 'none') return trimmed;
  }
  return 'assistant';
}

const PROVIDER_SHORT_NAMES: Readonly<Record<string, string>> = {
  assistant: 'Assistant',
  openai: 'OpenAI',
  anthropic: 'Anthropic',
  google: 'Gemini'
};

/**
 * Formats a compact, readable label for the active cleanup model inside the Composer pill
 * and completion notices (e.g. "Assistant", "Gemini 2.5 Flash", "GPT-5.4 Nano").
 */
export function formatShortModelLabel(
  providerId: string | null | undefined,
  modelId: string | null | undefined,
  modelLabel?: string | null
): string {
  const cleanProvider = typeof providerId === 'string' ? providerId.trim() : '';
  const cleanModel = typeof modelId === 'string' ? modelId.trim() : '';
  const cleanLabel = typeof modelLabel === 'string' ? modelLabel.trim() : '';

  if ((!cleanProvider || cleanProvider === 'assistant') && (!cleanModel || cleanModel === 'assistant')) {
    return 'Assistant';
  }
  const candidate = cleanLabel || cleanModel || PROVIDER_SHORT_NAMES[cleanProvider] || cleanProvider || 'Assistant';
  if (/^default assistant\b/i.test(candidate)) return 'Assistant';
  // Drop verbose trailing parenthetical tags like "(Host Agent)" or "(Preview)" for tight pill width.
  const withoutParens = candidate.replace(/\s*\([^)]*\)\s*$/, '').trim();
  return withoutParens || candidate;
}
