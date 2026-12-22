import { describe, expect, it } from 'vitest';
import {
  DEFAULT_CLEANUP_ENABLED,
  formatShortModelLabel,
  isCleanupActive,
  parseCleanupEnabled,
  resolveRememberedLlmProvider
} from '../shared/cleanupPreferences.ts';
import { buildProviderOptions, resolveSelectedModelOption } from '../app/providerOptions.ts';
import { DEFAULT_DICTATION_PREFERENCES, parseDictationPreferences } from '../app/useDictation.ts';

describe('cleanupPreferences', () => {
  it('defaults cleanupEnabled to true when unset', () => {
    expect(DEFAULT_CLEANUP_ENABLED).toBe(true);
    expect(parseCleanupEnabled(undefined)).toBe(true);
    expect(parseCleanupEnabled({})).toBe(true);
    expect(isCleanupActive({})).toBe(true);
  });

  it('honors explicit boolean and string cleanupEnabled flags', () => {
    expect(parseCleanupEnabled({ cleanupEnabled: false })).toBe(false);
    expect(parseCleanupEnabled({ cleanupEnabled: true })).toBe(true);
    expect(parseCleanupEnabled({ cleanupEnabled: 'false' })).toBe(false);
    expect(parseCleanupEnabled({ cleanupEnabled: 'FALSE' })).toBe(false);
    expect(parseCleanupEnabled({ cleanupEnabled: 'true' })).toBe(true);
    expect(isCleanupActive({ cleanupEnabled: 'false', llmProvider: 'openai' })).toBe(false);
    expect(isCleanupActive({ cleanupEnabled: 'true', llmProvider: 'openai' })).toBe(true);
  });

  it('treats legacy llmProvider="none" as disabled', () => {
    expect(parseCleanupEnabled({ llmProvider: 'none' })).toBe(false);
    expect(isCleanupActive({ llmProvider: 'none' })).toBe(false);
    expect(isCleanupActive({ cleanupEnabled: 'true', llmProvider: 'none' })).toBe(false);
  });

  it('resolves remembered non-none providers with assistant fallback', () => {
    expect(resolveRememberedLlmProvider('none')).toBe('assistant');
    expect(resolveRememberedLlmProvider('')).toBe('assistant');
    expect(resolveRememberedLlmProvider(undefined)).toBe('assistant');
    expect(resolveRememberedLlmProvider('antigravity')).toBe('antigravity');
  });

  it('formats compact short model labels for the composer pill and notices', () => {
    expect(formatShortModelLabel('assistant', 'assistant')).toBe('Assistant');
    expect(formatShortModelLabel('assistant', '', 'Default Assistant (Host Agent)')).toBe('Assistant');
    expect(formatShortModelLabel('antigravity', 'gemini-2.5-flash', 'Gemini 2.5 Flash (Preview)')).toBe('Gemini 2.5 Flash');
    expect(formatShortModelLabel('openai', 'gpt-5-nano')).toBe('gpt-5-nano');
    expect(formatShortModelLabel('google', '')).toBe('Gemini');
  });
});

describe('parseDictationPreferences', () => {
  it('preserves prev.cleanupEnabled on partial llmProvider patches when cleanupEnabled is omitted', () => {
    const prev = {
      ...DEFAULT_DICTATION_PREFERENCES,
      cleanupEnabled: false,
      llmProvider: 'assistant',
      llmModel: 'assistant'
    };
    expect(
      parseDictationPreferences({ llmProvider: 'openai', llmModel: 'gpt-5-nano' }, prev)
    ).toMatchObject({
      cleanupEnabled: false,
      llmProvider: 'openai',
      llmModel: 'gpt-5-nano'
    });
  });

  it('disables cleanup on legacy llmProvider="none" without overwriting remembered provider', () => {
    const prev = {
      ...DEFAULT_DICTATION_PREFERENCES,
      cleanupEnabled: true,
      llmProvider: 'antigravity',
      llmModel: 'gemini-2.5-flash'
    };
    expect(parseDictationPreferences({ llmProvider: 'none' }, prev)).toMatchObject({
      cleanupEnabled: false,
      llmProvider: 'antigravity',
      llmModel: 'gemini-2.5-flash'
    });
  });
});

describe('resolveSelectedModelOption', () => {
  const options = buildProviderOptions(
    [
      {
        providerId: 'assistant',
        displayName: 'Zana Assistant',
        models: [{ id: 'assistant', label: 'Default Assistant' }]
      },
      {
        providerId: 'antigravity',
        displayName: 'Antigravity',
        models: [
          { id: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash' },
          { id: 'gemini-2.5-pro', label: 'Gemini 2.5 Pro' }
        ]
      }
    ],
    {}
  );

  it('matches a discovered provider and model cleanly', () => {
    expect(resolveSelectedModelOption(options, 'antigravity', 'gemini-2.5-flash')).toEqual({
      providerId: 'antigravity',
      providerDisplayName: 'Antigravity',
      modelId: 'gemini-2.5-flash',
      modelLabel: 'Gemini 2.5 Flash',
      encodedValue: 'antigravity::gemini-2.5-flash',
      isCustomOption: false
    });
  });

  it('preserves a saved model as a custom option before discovery finishes', () => {
    const fallbackOnly = buildProviderOptions(null, {});
    expect(resolveSelectedModelOption(fallbackOnly, 'antigravity', 'gemini-2.5-flash')).toEqual({
      providerId: 'antigravity',
      providerDisplayName: 'antigravity',
      modelId: 'gemini-2.5-flash',
      modelLabel: 'gemini-2.5-flash',
      encodedValue: 'antigravity::gemini-2.5-flash',
      isCustomOption: true
    });
  });

  it('falls back to assistant when legacy provider is none', () => {
    expect(resolveSelectedModelOption(options, 'none', '')).toMatchObject({
      providerId: 'assistant',
      modelId: 'assistant',
      isCustomOption: false
    });
  });
});
