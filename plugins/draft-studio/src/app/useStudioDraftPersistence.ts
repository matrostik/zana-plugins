import { useCallback, useEffect, useRef, useState } from 'react';
import { DEFAULT_TARGET_LANGUAGE } from '../shared/languages.ts';
import type { ImproveToneId } from '../shared/protocol.ts';
import { PRESET_IDS, draftStorageKey } from './studioConstants.ts';
import { EMPTY_PARSED_DRAFT, parseSavedDraft, type ParsedStudioDraft } from './studioFormatters.ts';

function readStoredDraft(storageKey: string): ParsedStudioDraft {
  try {
    return parseSavedDraft(localStorage.getItem(storageKey));
  } catch {
    return EMPTY_PARSED_DRAFT;
  }
}

export function useStudioDraftPersistence(
  projectId: string | undefined,
  activityBusy: boolean
) {
  const storageKey = draftStorageKey(projectId);
  const userManuallySelectedModel = useRef(false);
  const [loadedStorageKey, setLoadedStorageKey] = useState<string | null>(null);
  const [inputText, setInputText] = useState('');
  const [outputText, setOutputText] = useState('');
  const [draftHistoryId, setDraftHistoryId] = useState<string | null>(null);
  const draftHistoryIdRef = useRef<string | null>(null);
  const [resultHistoryId, setResultHistoryId] = useState<string | null>(null);
  const resultHistoryIdRef = useRef<string | null>(null);
  const [selectedProviderId, setSelectedProviderId] = useState('assistant');
  const [selectedModelId, setSelectedModelId] = useState('assistant');
  const [sttProvider, setSttProvider] = useState('system');
  const [sttModel, setSttModel] = useState('');
  const [selectedPresetId, setSelectedPresetId] = useState<string>(PRESET_IDS.improve);
  const [selectedToneId, setSelectedToneId] = useState<ImproveToneId>('standard');
  const [targetLanguage, setTargetLanguage] = useState<string>(DEFAULT_TARGET_LANGUAGE);
  const [customPrompt, setCustomPrompt] = useState('');

  const updateDraftHistoryId = useCallback((nextId: string | null) => {
    draftHistoryIdRef.current = nextId;
    setDraftHistoryId(nextId);
  }, []);

  const updateResultHistoryId = useCallback((nextId: string | null) => {
    resultHistoryIdRef.current = nextId;
    setResultHistoryId(nextId);
  }, []);

  const applyParsedDraft = useCallback((next: ParsedStudioDraft) => {
    setInputText(next.inputText);
    setOutputText(next.outputText);
    updateDraftHistoryId(next.historyEntryId);
    updateResultHistoryId(next.resultHistoryEntryId);
    setSelectedProviderId(next.selectedProviderId);
    setSelectedModelId(next.selectedModelId);
    userManuallySelectedModel.current = next.userManuallySelected;
    setSttProvider(next.sttProvider);
    setSttModel(next.sttModel);
    setSelectedPresetId(next.selectedPresetId);
    setSelectedToneId(next.selectedToneId);
    setTargetLanguage(next.targetLanguage);
    setCustomPrompt(next.customPrompt);
  }, [updateDraftHistoryId, updateResultHistoryId]);

  useEffect(() => {
    applyParsedDraft(readStoredDraft(storageKey));
    setLoadedStorageKey(storageKey);
  }, [storageKey, applyParsedDraft]);

  useEffect(() => {
    if (loadedStorageKey !== storageKey || activityBusy) return;
    if (!inputText.trim() && draftHistoryIdRef.current !== null) updateDraftHistoryId(null);
    if (!outputText.trim() && resultHistoryIdRef.current !== null) updateResultHistoryId(null);
  }, [loadedStorageKey, storageKey, inputText, outputText, activityBusy, updateDraftHistoryId, updateResultHistoryId]);

  useEffect(() => {
    if (loadedStorageKey !== storageKey) return;
    try {
      localStorage.setItem(
        storageKey,
        JSON.stringify({
          inputText, outputText, historyEntryId: draftHistoryId, resultHistoryEntryId: resultHistoryId,
          selectedProviderId, selectedModelId, userManuallySelected: userManuallySelectedModel.current,
          sttProvider, sttModel, selectedPresetId, selectedToneId, targetLanguage, customPrompt
        })
      );
    } catch {
      // Ignore storage write errors
    }
  }, [
    loadedStorageKey, storageKey, inputText, outputText, draftHistoryId, resultHistoryId,
    selectedProviderId, selectedModelId, sttProvider, sttModel,
    selectedPresetId, selectedToneId, targetLanguage, customPrompt
  ]);

  return {
    inputText, setInputText, outputText, setOutputText,
    draftHistoryIdRef, updateDraftHistoryId,
    resultHistoryIdRef, updateResultHistoryId,
    selectedProviderId, setSelectedProviderId,
    selectedModelId, setSelectedModelId,
    userManuallySelectedModel,
    sttProvider, setSttProvider,
    sttModel, setSttModel,
    selectedPresetId, setSelectedPresetId,
    selectedToneId, setSelectedToneId,
    targetLanguage, setTargetLanguage,
    customPrompt, setCustomPrompt
  };
}
