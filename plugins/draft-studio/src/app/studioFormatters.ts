import { DEFAULT_TARGET_LANGUAGE, findTargetLanguage } from '../shared/languages.ts';
import type { ImproveToneId, PromptStyleId } from '../shared/protocol.ts';
import { IMPROVE_TONES, PRESET_IDS, PROMPT_STYLES, VALID_PRESET_IDS } from './studioConstants.ts';

export const MODEL_VALUE_SEPARATOR = '::';

export function encodeModelValue(providerId: string, modelIdOrKey: string): string {
  return `${providerId}${MODEL_VALUE_SEPARATOR}${modelIdOrKey}`;
}

export function formatWordCount(text: string): string {
  const trimmed = text.trim();
  const count = trimmed ? trimmed.split(/\s+/).length : 0;
  return `${count} ${count === 1 ? 'word' : 'words'}`;
}

export function formatRecordingDuration(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = Math.floor(totalSeconds % 60);
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export interface ParsedStudioDraft {
  inputText: string;
  outputText: string;
  historyEntryId: string | null;
  resultHistoryEntryId: string | null;
  selectedProviderId: string;
  selectedModelId: string;
  userManuallySelected: boolean;
  sttProvider: string;
  sttModel: string;
  selectedPresetId: string;
  selectedToneId: ImproveToneId;
  selectedPromptStyle: PromptStyleId;
  targetLanguage: string;
  customPrompt: string;
}

export const EMPTY_PARSED_DRAFT: ParsedStudioDraft = {
  inputText: '',
  outputText: '',
  historyEntryId: null,
  resultHistoryEntryId: null,
  selectedProviderId: 'assistant',
  selectedModelId: 'assistant',
  userManuallySelected: false,
  sttProvider: 'system',
  sttModel: '',
  selectedPresetId: PRESET_IDS.improve,
  selectedToneId: 'standard',
  selectedPromptStyle: 'general',
  targetLanguage: DEFAULT_TARGET_LANGUAGE,
  customPrompt: ''
};

function parseTrimmedId(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

function resolvePresetAndTone(parsed: Record<string, unknown>): {
  selectedPresetId: string;
  selectedToneId: ImproveToneId;
  selectedPromptStyle: PromptStyleId;
} {
  let selectedPresetId: string = PRESET_IDS.improve;
  let selectedToneId: ImproveToneId = 'standard';
  let selectedPromptStyle: PromptStyleId = 'general';
  if (parsed.selectedPresetId === 'polish') {
    selectedPresetId = PRESET_IDS.improve;
  } else if (parsed.selectedPresetId === 'chat') {
    selectedPresetId = PRESET_IDS.improve;
    selectedToneId = 'conversational';
  } else if (typeof parsed.selectedPresetId === 'string' && VALID_PRESET_IDS.has(parsed.selectedPresetId)) {
    selectedPresetId = parsed.selectedPresetId;
  }
  if (typeof parsed.selectedToneId === 'string' && IMPROVE_TONES.some((t) => t.id === parsed.selectedToneId)) {
    selectedToneId = parsed.selectedToneId as ImproveToneId;
  }
  if (typeof parsed.selectedPromptStyle === 'string' && PROMPT_STYLES.some((s) => s.id === parsed.selectedPromptStyle)) {
    selectedPromptStyle = parsed.selectedPromptStyle as PromptStyleId;
  }
  return { selectedPresetId, selectedToneId, selectedPromptStyle };
}

export function parseSavedDraft(raw: string | null): ParsedStudioDraft {
  if (!raw) return EMPTY_PARSED_DRAFT;
  const parsedValue: unknown = JSON.parse(raw);
  if (!parsedValue || typeof parsedValue !== 'object' || Array.isArray(parsedValue)) {
    return EMPTY_PARSED_DRAFT;
  }
  const parsed = parsedValue as Record<string, unknown>;
  const inputText = typeof parsed.inputText === 'string' ? parsed.inputText : '';
  const outputText = typeof parsed.outputText === 'string' ? parsed.outputText : '';
  const rawHistoryId = parseTrimmedId(parsed.historyEntryId);
  const historyEntryId = inputText.trim() ? rawHistoryId : null;
  const resultHistoryEntryId = !outputText.trim()
    ? null
    : parsed.resultHistoryEntryId !== undefined
      ? parseTrimmedId(parsed.resultHistoryEntryId)
      : rawHistoryId;
  const { selectedPresetId, selectedToneId, selectedPromptStyle } = resolvePresetAndTone(parsed);
  return {
    inputText,
    outputText,
    historyEntryId,
    resultHistoryEntryId,
    selectedProviderId: (typeof parsed.selectedProviderId === 'string' && parsed.selectedProviderId) || 'assistant',
    selectedModelId: (typeof parsed.selectedModelId === 'string' && parsed.selectedModelId) || 'assistant',
    userManuallySelected: parsed.userManuallySelected === true,
    sttProvider: (typeof parsed.sttProvider === 'string' && parsed.sttProvider) || 'system',
    sttModel: typeof parsed.sttModel === 'string' ? parsed.sttModel : '',
    selectedPresetId,
    selectedToneId,
    selectedPromptStyle,
    targetLanguage: findTargetLanguage(parsed.targetLanguage as string | undefined)?.code ?? DEFAULT_TARGET_LANGUAGE,
    customPrompt: typeof parsed.customPrompt === 'string' ? parsed.customPrompt : ''
  };
}
