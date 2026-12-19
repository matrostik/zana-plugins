import { useCallback, useEffect, useRef, useState } from 'react';
import { DEFAULT_TARGET_LANGUAGE } from '../shared/languages.ts';
import type { ImproveToneId, PromptStyleId } from '../shared/protocol.ts';
import { PRESET_IDS, draftStorageKey } from './studioConstants.ts';
import { EMPTY_PARSED_DRAFT, parseSavedDraft, type ParsedStudioDraft } from './studioFormatters.ts';

function readStoredDraft(storageKey: string): ParsedStudioDraft {
  try {
    return parseSavedDraft(localStorage.getItem(storageKey));
  } catch {
    return EMPTY_PARSED_DRAFT;
  }
}

function writeStoredDraft(storageKey: string, snapshot: ParsedStudioDraft): void {
  try {
    localStorage.setItem(storageKey, JSON.stringify(snapshot));
  } catch {
    // Ignore storage write errors
  }
}

function useHistoryIdPair() {
  const [draftHistoryId, setDraftHistoryId] = useState<string | null>(null);
  const draftHistoryIdRef = useRef<string | null>(null);
  const [resultHistoryId, setResultHistoryId] = useState<string | null>(null);
  const resultHistoryIdRef = useRef<string | null>(null);

  const updateDraftHistoryId = useCallback((nextId: string | null) => {
    draftHistoryIdRef.current = nextId;
    setDraftHistoryId(nextId);
  }, []);

  const updateResultHistoryId = useCallback((nextId: string | null) => {
    resultHistoryIdRef.current = nextId;
    setResultHistoryId(nextId);
  }, []);

  return {
    draftHistoryId,
    draftHistoryIdRef,
    updateDraftHistoryId,
    resultHistoryId,
    resultHistoryIdRef,
    updateResultHistoryId
  };
}

function useDraftStorageEffects({
  storageKey,
  activityBusy,
  snapshot,
  draftHistoryIdRef,
  resultHistoryIdRef,
  updateDraftHistoryId,
  updateResultHistoryId,
  applyParsedDraft
}: {
  storageKey: string;
  activityBusy: boolean;
  snapshot: ParsedStudioDraft;
  draftHistoryIdRef: React.RefObject<string | null>;
  resultHistoryIdRef: React.RefObject<string | null>;
  updateDraftHistoryId: (id: string | null) => void;
  updateResultHistoryId: (id: string | null) => void;
  applyParsedDraft: (next: ParsedStudioDraft) => void;
}) {
  const [loadedStorageKey, setLoadedStorageKey] = useState<string | null>(null);

  useEffect(() => {
    applyParsedDraft(readStoredDraft(storageKey));
    setLoadedStorageKey(storageKey);
  }, [storageKey, applyParsedDraft]);

  useEffect(() => {
    if (loadedStorageKey !== storageKey || activityBusy) return;
    if (!snapshot.inputText.trim() && draftHistoryIdRef.current !== null) updateDraftHistoryId(null);
    if (!snapshot.outputText.trim() && resultHistoryIdRef.current !== null) updateResultHistoryId(null);
  }, [
    loadedStorageKey, storageKey, snapshot.inputText, snapshot.outputText, activityBusy,
    draftHistoryIdRef, resultHistoryIdRef, updateDraftHistoryId, updateResultHistoryId
  ]);

  useEffect(() => {
    if (loadedStorageKey !== storageKey) return;
    writeStoredDraft(storageKey, snapshot);
  }, [loadedStorageKey, storageKey, snapshot]);
}

export function useStudioDraftPersistence(
  projectId: string | undefined,
  activityBusy: boolean
) {
  const storageKey = draftStorageKey(projectId);
  const userManuallySelectedModel = useRef(false);
  const [userManuallySelected, setUserManuallySelected] = useState(false);
  const [inputText, setInputText] = useState('');
  const [outputText, setOutputText] = useState('');
  const historyIds = useHistoryIdPair();
  const [selectedProviderId, setSelectedProviderId] = useState('assistant');
  const [selectedModelId, setSelectedModelId] = useState('assistant');
  const [sttProvider, setSttProvider] = useState('system');
  const [sttModel, setSttModel] = useState('');
  const [selectedPresetId, setSelectedPresetId] = useState<string>(PRESET_IDS.improve);
  const [selectedToneId, setSelectedToneId] = useState<ImproveToneId>('standard');
  const [selectedPromptStyle, setSelectedPromptStyle] = useState<PromptStyleId>('general');
  const [targetLanguage, setTargetLanguage] = useState<string>(DEFAULT_TARGET_LANGUAGE);
  const [customPrompt, setCustomPrompt] = useState('');

  const markUserManuallySelected = useCallback(() => {
    userManuallySelectedModel.current = true;
    setUserManuallySelected(true);
  }, []);

  const applyParsedDraft = useCallback((next: ParsedStudioDraft) => {
    setInputText(next.inputText);
    setOutputText(next.outputText);
    historyIds.updateDraftHistoryId(next.historyEntryId);
    historyIds.updateResultHistoryId(next.resultHistoryEntryId);
    setSelectedProviderId(next.selectedProviderId);
    setSelectedModelId(next.selectedModelId);
    userManuallySelectedModel.current = next.userManuallySelected;
    setUserManuallySelected(next.userManuallySelected);
    setSttProvider(next.sttProvider);
    setSttModel(next.sttModel);
    setSelectedPresetId(next.selectedPresetId);
    setSelectedToneId(next.selectedToneId);
    setSelectedPromptStyle(next.selectedPromptStyle);
    setTargetLanguage(next.targetLanguage);
    setCustomPrompt(next.customPrompt);
  }, [historyIds.updateDraftHistoryId, historyIds.updateResultHistoryId]);

  const snapshot: ParsedStudioDraft = {
    inputText, outputText,
    historyEntryId: historyIds.draftHistoryId,
    resultHistoryEntryId: historyIds.resultHistoryId,
    selectedProviderId, selectedModelId,
    userManuallySelected: userManuallySelected || userManuallySelectedModel.current,
    sttProvider, sttModel, selectedPresetId, selectedToneId, selectedPromptStyle, targetLanguage, customPrompt
  };

  useDraftStorageEffects({
    storageKey, activityBusy, snapshot,
    draftHistoryIdRef: historyIds.draftHistoryIdRef,
    resultHistoryIdRef: historyIds.resultHistoryIdRef,
    updateDraftHistoryId: historyIds.updateDraftHistoryId,
    updateResultHistoryId: historyIds.updateResultHistoryId,
    applyParsedDraft
  });

  return {
    inputText, setInputText, outputText, setOutputText,
    draftHistoryIdRef: historyIds.draftHistoryIdRef,
    updateDraftHistoryId: historyIds.updateDraftHistoryId,
    resultHistoryIdRef: historyIds.resultHistoryIdRef,
    updateResultHistoryId: historyIds.updateResultHistoryId,
    selectedProviderId, setSelectedProviderId,
    selectedModelId, setSelectedModelId,
    userManuallySelectedModel, markUserManuallySelected,
    sttProvider, setSttProvider, sttModel, setSttModel,
    selectedPresetId, setSelectedPresetId, selectedToneId, setSelectedToneId,
    selectedPromptStyle, setSelectedPromptStyle,
    targetLanguage, setTargetLanguage, customPrompt, setCustomPrompt
  };
}
