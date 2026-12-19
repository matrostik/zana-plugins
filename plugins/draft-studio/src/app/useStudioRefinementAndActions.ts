import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DEFAULT_TARGET_LANGUAGE, findTargetLanguage } from '../shared/languages.ts';
import {
  DEFAULT_PROMPT_STYLE,
  REPHRASE_METHOD,
  type HistoryEntry,
  type ImproveToneId,
  type PromptStyleId,
  type RephraseResponse,
  type ToneId
} from '../shared/protocol.ts';
import { appendTranscript } from './appendText.ts';
import { copyToClipboard, getPasteShortcutLabel, readFromClipboard } from './clipboard.ts';
import type { StudioTabId } from './historyNavigation.ts';
import {
  IMPROVE_TONES,
  PRESET_IDS,
  PROMPT_STYLES,
  STUDIO_PRESETS,
  VALID_PRESET_IDS,
  type ProviderOption
} from './studioConstants.ts';
import { computeWordDiff, type DiffToken } from './textDiff.ts';

type RpcClient = { call<T = unknown>(method: string, input?: unknown): Promise<T> };
type ComposerApi = { updateText?: (updater: (draft: string) => string) => void; focus?: () => void } | null;
type NavigateApi = { toCompose?: (opts: { initialPrompt: string; focusPrompt: boolean }) => void } | null;

function resolveRefineTone(presetId: string, selectedToneId: ImproveToneId, presetTone?: ToneId): ToneId {
  if (presetId === PRESET_IDS.translate || presetId === PRESET_IDS.prompt) return 'standard';
  if (presetId === PRESET_IDS.custom) return 'custom';
  if (presetId === PRESET_IDS.improve) return selectedToneId;
  return presetTone || 'technical';
}

function resolveHistoryPresetId(entry: HistoryEntry): string {
  if (entry.presetId && VALID_PRESET_IDS.has(entry.presetId)) return entry.presetId;
  if (entry.targetLanguage) return PRESET_IDS.translate;
  if (entry.promptStyle) return PRESET_IDS.prompt;
  if (entry.tone === 'custom') return PRESET_IDS.custom;
  return PRESET_IDS.improve;
}

function useStudioClipboardActions({
  inputText,
  outputText,
  setInputText,
  flashStatusNotice,
  onPasteUnavailable
}: {
  inputText: string;
  outputText: string;
  setInputText: React.Dispatch<React.SetStateAction<string>>;
  flashStatusNotice: (msg: string, durationMs?: number) => void;
  onPasteUnavailable?: () => void;
}) {
  const [isCopiedOutput, setIsCopiedOutput] = useState(false);
  const [isCopiedInput, setIsCopiedInput] = useState(false);
  const inputTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const outputTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (inputTimerRef.current) clearTimeout(inputTimerRef.current);
    if (outputTimerRef.current) clearTimeout(outputTimerRef.current);
  }, []);

  const handlePasteInput = useCallback(async () => {
    const result = await readFromClipboard();
    if (result.status === 'ok') {
      setInputText((prev) => appendTranscript(prev, result.text));
      flashStatusNotice('Pasted from clipboard into input draft!');
      return;
    }
    if (result.status === 'empty') {
      flashStatusNotice('Clipboard is empty.');
      return;
    }
    onPasteUnavailable?.();
    flashStatusNotice(`Clipboard access blocked — press ${getPasteShortcutLabel()} to paste.`, 4000);
  }, [flashStatusNotice, onPasteUnavailable, setInputText]);

  const handleCopyInput = useCallback(async () => {
    if (!inputText) return;
    if (await copyToClipboard(inputText)) {
      setIsCopiedInput(true);
      if (inputTimerRef.current) clearTimeout(inputTimerRef.current);
      inputTimerRef.current = setTimeout(() => setIsCopiedInput(false), 2000);
      flashStatusNotice('Input draft copied to clipboard!');
    } else {
      flashStatusNotice('Failed to copy to clipboard.', 3000);
    }
  }, [flashStatusNotice, inputText]);

  const handleCopyOutput = useCallback(async () => {
    if (!outputText) return;
    if (await copyToClipboard(outputText)) {
      setIsCopiedOutput(true);
      if (outputTimerRef.current) clearTimeout(outputTimerRef.current);
      outputTimerRef.current = setTimeout(() => setIsCopiedOutput(false), 2000);
      flashStatusNotice('Refined output copied to clipboard!');
    } else {
      flashStatusNotice('Failed to copy to clipboard.', 3000);
    }
  }, [flashStatusNotice, outputText]);

  return { isCopiedInput, isCopiedOutput, handlePasteInput, handleCopyInput, handleCopyOutput };
}

function useStudioRefinement({
  rpc,
  mountedRef,
  projectId,
  activeThreadId,
  inputText,
  setOutputText,
  draftHistoryIdRef,
  updateDraftHistoryId,
  updateResultHistoryId,
  selectedPresetId,
  selectedToneId,
  selectedPromptStyle,
  targetLanguage,
  customPrompt,
  activeProvider,
  activeModelId,
  flashStatusNotice
}: {
  rpc: RpcClient;
  mountedRef: React.RefObject<boolean>;
  projectId?: string;
  activeThreadId?: string;
  inputText: string;
  setOutputText: React.Dispatch<React.SetStateAction<string>>;
  draftHistoryIdRef: React.RefObject<string | null>;
  updateDraftHistoryId: (id: string | null) => void;
  updateResultHistoryId: (id: string | null) => void;
  selectedPresetId: string;
  selectedToneId: ImproveToneId;
  selectedPromptStyle: PromptStyleId;
  targetLanguage: string;
  customPrompt: string;
  activeProvider?: ProviderOption;
  activeModelId?: string;
  flashStatusNotice: (msg: string, durationMs?: number) => void;
}) {
  const [isRefining, setIsRefining] = useState(false);
  const [lastUsedModel, setLastUsedModel] = useState<string | null>(null);
  const refineRequestIdRef = useRef(0);

  const invalidateRefinement = useCallback(() => {
    refineRequestIdRef.current++;
    if (mountedRef.current) setIsRefining(false);
  }, [mountedRef]);

  useEffect(() => () => {
    refineRequestIdRef.current++;
    if (mountedRef.current) setIsRefining(false);
  }, [mountedRef, projectId]);

  const handleRefine = useCallback(async () => {
    const raw = inputText.trim();
    if (!raw || isRefining || !activeModelId || (selectedPresetId === PRESET_IDS.custom && !customPrompt.trim())) return;

    const activePreset = STUDIO_PRESETS.find((p) => p.id === selectedPresetId);
    const isCustom = selectedPresetId === PRESET_IDS.custom;
    const isTranslate = selectedPresetId === PRESET_IDS.translate;
    const isPrompt = selectedPresetId === PRESET_IDS.prompt;
    const tone = resolveRefineTone(selectedPresetId, selectedToneId, activePreset?.tone);
    const providerToUse = activeProvider?.id ?? 'assistant';
    const requestId = ++refineRequestIdRef.current;

    setIsRefining(true);
    try {
      const response = (await rpc.call(REPHRASE_METHOD, {
        text: raw,
        tone,
        ...(isTranslate ? { targetLanguage } : {}),
        ...(isPrompt ? { promptStyle: selectedPromptStyle } : {}),
        ...(isCustom ? { customPrompt: customPrompt.trim() } : {}),
        ...(!isCustom && !isTranslate && !isPrompt && activePreset?.instruction ? { instruction: activePreset.instruction } : {}),
        llmProvider: providerToUse,
        llmModel: activeModelId,
        source: 'studio',
        presetId: selectedPresetId,
        ...(projectId ? { projectId } : {}),
        ...(activeThreadId ? { threadId: activeThreadId } : {}),
        ...(draftHistoryIdRef.current ? { historyEntryId: draftHistoryIdRef.current } : {})
      })) as RephraseResponse;

      if (!mountedRef.current || refineRequestIdRef.current !== requestId) return;
      if (response.ok) {
        if (response.historyEntryId) {
          updateDraftHistoryId(response.historyEntryId);
          updateResultHistoryId(response.historyEntryId);
        }
        setOutputText(response.text);
        setLastUsedModel(`${activeProvider?.displayName || providerToUse}: ${response.llmModel || activeModelId}`);
      } else {
        flashStatusNotice(response.message, 4000);
      }
    } catch (err) {
      if (!mountedRef.current || refineRequestIdRef.current !== requestId) return;
      flashStatusNotice(err instanceof Error ? err.message : 'Refinement request failed.', 4000);
    } finally {
      if (mountedRef.current && refineRequestIdRef.current === requestId) {
        setIsRefining(false);
      }
    }
  }, [
    activeModelId, activeProvider, activeThreadId, customPrompt, draftHistoryIdRef,
    flashStatusNotice, inputText, isRefining, mountedRef, projectId, rpc,
    selectedPresetId, selectedPromptStyle, selectedToneId, setOutputText, targetLanguage,
    updateDraftHistoryId, updateResultHistoryId
  ]);

  const handleRefineRef = useRef(handleRefine);
  handleRefineRef.current = handleRefine;

  return { isRefining, lastUsedModel, handleRefine, handleRefineRef, invalidateRefinement };
}

function useComposerInsertion(
  composer: ComposerApi,
  navigate: NavigateApi,
  flashInsertNotice: (msg: string, durationMs?: number) => void,
  flashStatusNotice: (msg: string, durationMs?: number) => void
) {
  return useCallback((textToInsert: string) => {
    if (!textToInsert) return;
    if (composer && typeof composer.updateText === 'function') {
      try {
        composer.updateText((draft) => appendTranscript(draft, textToInsert));
        composer.focus?.();
        flashInsertNotice('Inserted into Composer!');
        flashStatusNotice('Inserted into Composer!');
        return;
      } catch {
        // Fall through when no active thread composer is focused.
      }
    }
    if (navigate && typeof navigate.toCompose === 'function') {
      navigate.toCompose({ initialPrompt: textToInsert, focusPrompt: true });
      flashInsertNotice('Opened in New Thread Composer!');
      flashStatusNotice('Opened in New Thread Composer!');
      return;
    }
    void copyToClipboard(textToInsert).then((copied) => {
      flashStatusNotice(copied ? 'No active composer — copied prompt to clipboard.' : 'Composer focus unavailable.', 3000);
    });
  }, [composer, flashInsertNotice, flashStatusNotice, navigate]);
}

export interface UseStudioRefinementAndActionsParams {
  rpc: RpcClient;
  mountedRef: React.RefObject<boolean>;
  composer: ComposerApi;
  navigate: NavigateApi;
  projectId?: string;
  activeThreadId?: string;
  inputText: string;
  setInputText: React.Dispatch<React.SetStateAction<string>>;
  outputText: string;
  setOutputText: React.Dispatch<React.SetStateAction<string>>;
  draftHistoryIdRef: React.RefObject<string | null>;
  updateDraftHistoryId: (id: string | null) => void;
  resultHistoryIdRef: React.RefObject<string | null>;
  updateResultHistoryId: (id: string | null) => void;
  selectedPresetId: string;
  setSelectedPresetId: (id: string) => void;
  selectedToneId: ImproveToneId;
  setSelectedToneId: (id: ImproveToneId) => void;
  selectedPromptStyle: PromptStyleId;
  setSelectedPromptStyle: (id: PromptStyleId) => void;
  targetLanguage: string;
  setTargetLanguage: (code: string) => void;
  customPrompt: string;
  setCustomPrompt: (val: string) => void;
  activeProvider?: ProviderOption;
  activeModelId?: string;
  setSettingsOpen: (v: boolean) => void;
  setActiveTab: (tab: StudioTabId) => void;
  setPendingLoadEntry: (entry: HistoryEntry | null) => void;
  flashStatusNotice: (msg: string, durationMs?: number) => void;
  flashInsertNotice: (msg: string, durationMs?: number) => void;
  onPasteUnavailable?: () => void;
}

export function useStudioRefinementAndActions(p: UseStudioRefinementAndActionsParams) {
  const [showDiff, setShowDiff] = useState(false);
  const diffTokens: DiffToken[] = useMemo(
    () => (p.outputText && showDiff ? computeWordDiff(p.inputText, p.outputText) : []),
    [p.inputText, p.outputText, showDiff]
  );

  const refine = useStudioRefinement(p);
  const clipboard = useStudioClipboardActions(p);
  const insertTextIntoComposer = useComposerInsertion(p.composer, p.navigate, p.flashInsertNotice, p.flashStatusNotice);

  const handleClearDraft = useCallback(() => {
    if (!p.inputText) return;
    refine.invalidateRefinement();
    p.setInputText('');
    p.updateDraftHistoryId(null);
    p.flashStatusNotice('Draft cleared.');
  }, [p.flashStatusNotice, p.inputText, p.setInputText, p.updateDraftHistoryId, refine.invalidateRefinement]);

  const handleClearResult = useCallback(() => {
    if (!p.outputText) return;
    refine.invalidateRefinement();
    p.setOutputText('');
    setShowDiff(false);
    p.updateResultHistoryId(null);
    p.flashStatusNotice('Result cleared.');
  }, [p.flashStatusNotice, p.outputText, p.setOutputText, p.updateResultHistoryId, refine.invalidateRefinement]);

  const handleReplaceInput = useCallback(() => {
    if (!p.outputText) return;
    refine.invalidateRefinement();
    p.setInputText(p.outputText);
    p.updateDraftHistoryId(p.resultHistoryIdRef.current);
    p.setOutputText('');
    p.updateResultHistoryId(null);
    setShowDiff(false);
    p.flashStatusNotice('Refined output moved to input draft.');
  }, [
    p.flashStatusNotice, p.outputText, p.resultHistoryIdRef, p.setInputText,
    p.setOutputText, p.updateDraftHistoryId, p.updateResultHistoryId, refine.invalidateRefinement
  ]);

  const applyHistoryEntryToStudio = useCallback((entry: HistoryEntry) => {
    refine.invalidateRefinement();
    p.updateDraftHistoryId(null);
    p.updateResultHistoryId(null);
    p.setInputText(entry.rawText);
    p.setOutputText(entry.kind === 'refinement' || entry.outputText !== entry.rawText ? entry.outputText : '');
    if (entry.kind === 'refinement' || entry.presetId || entry.targetLanguage || entry.promptStyle || entry.customPrompt) {
      const resolvedPreset = resolveHistoryPresetId(entry);
      p.setSelectedPresetId(resolvedPreset);
      if (entry.tone && IMPROVE_TONES.some((t) => t.id === entry.tone)) {
        p.setSelectedToneId(entry.tone as ImproveToneId);
      }
      if (entry.targetLanguage) {
        p.setTargetLanguage(findTargetLanguage(entry.targetLanguage)?.code ?? DEFAULT_TARGET_LANGUAGE);
      }
      if (entry.promptStyle && PROMPT_STYLES.some((s) => s.id === entry.promptStyle)) {
        p.setSelectedPromptStyle(entry.promptStyle as PromptStyleId);
      } else if (resolvedPreset === PRESET_IDS.prompt) {
        p.setSelectedPromptStyle(DEFAULT_PROMPT_STYLE);
      }
      p.setCustomPrompt(entry.customPrompt ?? '');
    }
    setShowDiff(false);
    p.setPendingLoadEntry(null);
    p.setSettingsOpen(false);
    p.setActiveTab('studio');
    p.flashStatusNotice('Loaded entry into Studio.');
  }, [
    p.flashStatusNotice, p.setActiveTab, p.setCustomPrompt, p.setInputText, p.setOutputText,
    p.setPendingLoadEntry, p.setSelectedPresetId, p.setSelectedPromptStyle, p.setSelectedToneId, p.setSettingsOpen,
    p.setTargetLanguage, p.updateDraftHistoryId, p.updateResultHistoryId, refine.invalidateRefinement
  ]);

  return {
    isRefining: refine.isRefining,
    lastUsedModel: refine.lastUsedModel,
    showDiff,
    setShowDiff,
    isCopiedInput: clipboard.isCopiedInput,
    isCopiedOutput: clipboard.isCopiedOutput,
    diffTokens,
    handleRefine: refine.handleRefine,
    handleRefineRef: refine.handleRefineRef,
    handlePasteInput: clipboard.handlePasteInput,
    handleCopyInput: clipboard.handleCopyInput,
    handleCopyOutput: clipboard.handleCopyOutput,
    handleClearDraft,
    handleClearResult,
    handleReplaceInput,
    insertTextIntoComposer,
    applyHistoryEntryToStudio
  };
}
