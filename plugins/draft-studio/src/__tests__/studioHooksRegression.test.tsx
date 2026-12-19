// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render, renderHook, screen, waitFor } from '@testing-library/react';
import { useRef, useState } from 'react';
import {
  AVAILABLE_MODELS_METHOD,
  MODELS_UPDATED_EVENT,
  REPHRASE_METHOD,
  SETTINGS_CHANGED_EVENT,
  SETTINGS_GET_METHOD,
  SETTINGS_UPDATE_METHOD,
  STATUS_METHOD,
  TRANSCRIBE_METHOD
} from '../shared/protocol.ts';
import type { RecordingSession } from '../app/recorder.ts';

const sdkState = vi.hoisted(() => ({
  handlers: new Map<string, (payload: unknown) => void>(),
  settingsValues: {} as Record<string, unknown>,
  composerView: null as { scope?: { kind?: string; projectId?: string | null; threadId?: string | null } } | null,
  zccContext: { projectId: null as string | null, threadId: null as string | null }
}));

vi.mock('@zana-ai/zcc-plugin-sdk/app', () => ({
  useRealtime: (channel: string, handler: (payload: unknown) => void) => {
    sdkState.handlers.set(channel, handler);
  },
  useSettings: () => ({ values: sdkState.settingsValues, loading: false }),
  useComposerView: () => sdkState.composerView,
  useZccContext: () => sdkState.zccContext,
  useComposer: () => null,
  useRpc: () => ({ call: vi.fn().mockResolvedValue({}) })
}));

import { MicButton } from '../app/MicButton.tsx';
import { useStudioDraftPersistence } from '../app/useStudioDraftPersistence.ts';
import { useStudioModels } from '../app/useStudioModels.ts';
import { useStudioRefinementAndActions } from '../app/useStudioRefinementAndActions.ts';
import { draftStorageKey } from '../app/studioConstants.ts';
import { EMPTY_PARSED_DRAFT, parseSavedDraft } from '../app/studioFormatters.ts';
import { useStudioServerSync } from '../app/useStudioServerSync.ts';
import { useStudioVoiceDictation } from '../app/useStudioVoiceDictation.ts';

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() { return store.size; },
    clear: () => store.clear(),
    getItem: (key: string) => store.get(key) ?? null,
    key: (index: number) => Array.from(store.keys())[index] ?? null,
    removeItem: (key: string) => { store.delete(key); },
    setItem: (key: string, value: string) => { store.set(key, String(value)); }
  };
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

beforeEach(() => {
  const storage = createMemoryStorage();
  Object.defineProperty(window, 'localStorage', { value: storage, writable: true, configurable: true });
  Object.defineProperty(globalThis, 'localStorage', { value: storage, writable: true, configurable: true });
  sdkState.handlers.clear();
  sdkState.settingsValues = {};
  sdkState.composerView = null;
  sdkState.zccContext = { projectId: null, threadId: null };
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('studio hook regressions', () => {
  it('persists and isolates customPrompt across project switches', () => {
    const { result, rerender } = renderHook(
      ({ projectId }) => useStudioDraftPersistence(projectId, false),
      { initialProps: { projectId: 'proj-a' as string | undefined } }
    );

    act(() => result.current.setCustomPrompt('Rewrite for executives'));
    expect(result.current.customPrompt).toBe('Rewrite for executives');

    rerender({ projectId: 'proj-b' });
    expect(result.current.customPrompt).toBe('');

    act(() => result.current.setCustomPrompt('Keep it casual'));
    rerender({ projectId: 'proj-a' });
    expect(result.current.customPrompt).toBe('Rewrite for executives');
  });

  it('prevents stale AVAILABLE_MODELS_METHOD responses from overwriting realtime updates and surfaces model save errors', async () => {
    const stale = deferred<unknown>();
    const call = vi.fn((method: string) => {
      if (method === AVAILABLE_MODELS_METHOD) return stale.promise;
      if (method === SETTINGS_UPDATE_METHOD) return Promise.reject(new Error('save failed'));
      return Promise.resolve({});
    });
    const onErrorNotice = vi.fn();

    const { result } = renderHook(() => {
      const mountedRef = useRef(true);
      const userManuallySelectedModel = useRef(false);
      const [selectedProviderId, setSelectedProviderId] = useState('assistant');
      const [selectedModelId, setSelectedModelId] = useState('assistant');
      return useStudioModels({
        rpc: { call: call as never },
        mountedRef,
        selectedProviderId,
        setSelectedProviderId,
        selectedModelId,
        setSelectedModelId,
        userManuallySelectedModel,
        savedLlmSettings: null,
        onModelsRealtimeRefresh: vi.fn(),
        onErrorNotice
      });
    });

    act(() => result.current.loadAvailableModels());
    act(() => {
      sdkState.handlers.get(MODELS_UPDATED_EVENT)?.([
        { providerId: 'openai', displayName: 'OpenAI', models: [{ id: 'gpt-4o', label: 'GPT-4o' }] }
      ]);
    });
    expect(result.current.providerOptions.some((p) => p.id === 'openai')).toBe(true);

    // Late failure from the older request must not reinstate modelsLoadError
    await act(async () => {
      stale.reject(new Error('network timeout'));
      await Promise.resolve();
    });
    expect(result.current.modelsLoadError).toBeNull();

    // Failed model save must report an error notice
    await act(async () => {
      result.current.handleGroupedModelChange('openai::gpt-4o');
      await Promise.resolve();
    });
    await waitFor(() => expect(onErrorNotice).toHaveBeenCalledWith('Could not update refinement model setting.'));
  });

  it('ignores stale STATUS_METHOD responses and propagates empty-string sttModel resets', async () => {
    const firstStatus = deferred<unknown>();
    const secondStatus = deferred<unknown>();
    let statusCalls = 0;
    const call = vi.fn((method: string) => {
      if (method === STATUS_METHOD) return ++statusCalls === 1 ? firstStatus.promise : secondStatus.promise;
      if (method === SETTINGS_GET_METHOD) return Promise.resolve({ sttProvider: 'openai', sttModel: '' });
      return Promise.resolve({});
    });

    const setSttProvider = vi.fn();
    const setSttModel = vi.fn();
    const { result } = renderHook(() =>
      useStudioServerSync({
        rpc: { call: call as never },
        setAutoCleanupEnabled: vi.fn(),
        setSttProvider,
        setSttModel,
        setSttKeyConfigured: vi.fn(),
        setAvailableSttProviders: vi.fn(),
        updateAudioPrefsIfChanged: vi.fn()
      })
    );

    await waitFor(() => expect(setSttModel).toHaveBeenCalledWith(''));
    act(() => result.current.refreshStatus());

    await act(async () => {
      secondStatus.resolve({ sttProvider: 'openai', sttKeyConfigured: true });
      await Promise.resolve();
    });
    await act(async () => {
      firstStatus.resolve({ sttProvider: 'system', sttKeyConfigured: false });
      await Promise.resolve();
    });

    const lastProviderArg = setSttProvider.mock.calls.at(-1)?.[0];
    expect(lastProviderArg).toBe('openai');
  });

  it('detaches draft history ID on Clear Draft while preserving result ID for Use as draft, and ignores stale refinements', async () => {
    const pendingRefine = deferred<unknown>();
    const call = vi.fn((method: string) => {
      if (method === REPHRASE_METHOD) return pendingRefine.promise;
      return Promise.resolve({});
    });
    const flashStatusNotice = vi.fn();

    const { result } = renderHook(() => {
      const mountedRef = useRef(true);
      const [inputText, setInputText] = useState('draft text');
      const [outputText, setOutputText] = useState('result text');
      const draftHistoryIdRef = useRef<string | null>('h-draft');
      const resultHistoryIdRef = useRef<string | null>('h-result');
      const updateDraftHistoryId = (id: string | null) => { draftHistoryIdRef.current = id; };
      const updateResultHistoryId = (id: string | null) => { resultHistoryIdRef.current = id; };
      const actions = useStudioRefinementAndActions({
        rpc: { call: call as never },
        mountedRef,
        composer: null,
        navigate: null,
        inputText,
        setInputText,
        outputText,
        setOutputText,
        draftHistoryIdRef,
        updateDraftHistoryId,
        resultHistoryIdRef,
        updateResultHistoryId,
        selectedPresetId: 'improve',
        setSelectedPresetId: vi.fn(),
        selectedToneId: 'standard',
        setSelectedToneId: vi.fn(),
        selectedPromptStyle: 'general',
        setSelectedPromptStyle: vi.fn(),
        targetLanguage: 'es',
        setTargetLanguage: vi.fn(),
        customPrompt: '',
        setCustomPrompt: vi.fn(),
        activeProvider: { id: 'assistant', displayName: 'Assistant', models: [], isComposerMatch: false },
        activeModelId: 'assistant',
        setSettingsOpen: vi.fn(),
        setActiveTab: vi.fn(),
        setPendingLoadEntry: vi.fn(),
        flashStatusNotice,
        flashInsertNotice: vi.fn()
      });
      return { actions, inputText, outputText, draftHistoryIdRef, resultHistoryIdRef };
    });

    // Clear Draft detaches draftHistoryId while keeping resultHistoryId intact
    act(() => result.current.actions.handleClearDraft());
    expect(result.current.inputText).toBe('');
    expect(result.current.draftHistoryIdRef.current).toBeNull();
    expect(result.current.resultHistoryIdRef.current).toBe('h-result');

    // Use as draft carries resultHistoryId over to draftHistoryId
    act(() => result.current.actions.handleReplaceInput());
    expect(result.current.inputText).toBe('result text');
    expect(result.current.draftHistoryIdRef.current).toBe('h-result');
    expect(result.current.resultHistoryIdRef.current).toBeNull();

    // Start refinement, then clear draft before it resolves -> stale response is ignored
    act(() => { void result.current.actions.handleRefine(); });
    expect(result.current.actions.isRefining).toBe(true);
    act(() => result.current.actions.handleClearDraft());
    expect(result.current.actions.isRefining).toBe(false);

    await act(async () => {
      pendingRefine.resolve({ ok: true, text: 'stale output', historyEntryId: 'h-stale' });
      await Promise.resolve();
    });
    expect(result.current.outputText).toBe('');
    expect(result.current.resultHistoryIdRef.current).toBeNull();
  });

  it('prevents duplicate dictation starts and ignores stale transcription after project change', async () => {
    const startDeferred = deferred<RecordingSession>();
    const startSession = vi.fn(() => startDeferred.promise);
    const transcribeDeferred = deferred<unknown>();
    const call = vi.fn((method: string) => {
      if (method === TRANSCRIBE_METHOD) return transcribeDeferred.promise;
      if (method === SETTINGS_UPDATE_METHOD) return Promise.reject(new Error('nope'));
      return Promise.resolve({});
    });
    const setInputText = vi.fn();
    const flashStatusNotice = vi.fn();

    const { result, rerender } = renderHook(
      ({ projectId }) => {
        const mountedRef = useRef(true);
        const draftHistoryIdRef = useRef<string | null>(null);
        return useStudioVoiceDictation({
          rpc: { call: call as never },
          mountedRef,
          projectId,
          sttProvider: 'system',
          setSttProvider: vi.fn(),
          setSttModel: vi.fn(),
          draftHistoryIdRef,
          updateDraftHistoryId: vi.fn(),
          setInputText,
          refreshStatus: vi.fn(),
          flashStatusNotice,
          startSession
        });
      },
      { initialProps: { projectId: 'proj-1' } }
    );

    // Double-click while starting only calls startSession once
    act(() => {
      void result.current.handleToggleDictation();
      void result.current.handleToggleDictation();
    });
    expect(result.current.isStarting).toBe(true);
    expect(startSession).toHaveBeenCalledTimes(1);

    const fakeSess: RecordingSession = {
      stop: vi.fn(async () => ({ base64: 'YWJj', mimeType: 'audio/webm' })),
      cancel: vi.fn()
    };
    await act(async () => {
      startDeferred.resolve(fakeSess);
      await Promise.resolve();
    });
    expect(result.current.isRecording).toBe(true);
    expect(result.current.isStarting).toBe(false);

    // Switch project while transcribing -> stale completion is ignored
    act(() => { void result.current.handleToggleDictation(); });
    rerender({ projectId: 'proj-2' });
    await act(async () => {
      transcribeDeferred.resolve({ ok: true, status: 'ok', text: 'wrong project text', historyEntryId: 'h-wrong' });
      await Promise.resolve();
    });
    expect(setInputText).not.toHaveBeenCalled();

    // Failed sttModel update surfaces a notice
    await act(async () => {
      result.current.handleSttModelChange('whisper-1');
      await Promise.resolve();
    });
    await waitFor(() => expect(flashStatusNotice).toHaveBeenCalledWith('Could not update speech model setting.'));
  });

  it('preserves legacy micVisibility main/projects scope inside MicButton until composerMicEnabled is explicitly saved', () => {
    sdkState.settingsValues = { micVisibility: 'main' };
    sdkState.composerView = { scope: { kind: 'global', projectId: null } };
    const view = render(<MicButton />);
    expect(screen.getByRole('button', { name: 'Dictation' })).toBeTruthy();

    sdkState.composerView = { scope: { kind: 'project', projectId: 'proj-1' } };
    view.rerender(<MicButton />);
    expect(screen.queryByRole('button', { name: 'Dictation' })).toBeNull();

    sdkState.settingsValues = { micVisibility: 'projects' };
    view.rerender(<MicButton />);
    expect(screen.getByRole('button', { name: 'Dictation' })).toBeTruthy();

    sdkState.composerView = { scope: { kind: 'global', projectId: null } };
    view.rerender(<MicButton />);
    expect(screen.queryByRole('button', { name: 'Dictation' })).toBeNull();
  });

  it('preserves legacyMicScope on realtime SETTINGS_CHANGED_EVENT updates', () => {
    sdkState.settingsValues = { micVisibility: 'main' };
    sdkState.composerView = { scope: { kind: 'project', projectId: 'p1' } };
    render(<MicButton />);
    expect(screen.queryByRole('button', { name: 'Dictation' })).toBeNull();

    // Server publishes already-normalized visibility payload when an unrelated setting changes
    act(() => {
      sdkState.handlers.get(SETTINGS_CHANGED_EVENT)?.({
        showInProjects: true,
        composerMicEnabled: true,
        legacyMicScope: 'main'
      });
    });
    expect(screen.queryByRole('button', { name: 'Dictation' })).toBeNull();
  });

  it('reverts autoCleanupEnabled on save failure and ignores unknown model selections', async () => {
    const call = vi.fn((method: string) => {
      if (method === SETTINGS_UPDATE_METHOD) return Promise.reject(new Error('save failed'));
      return Promise.resolve([]);
    });
    const onErrorNotice = vi.fn();

    const { result } = renderHook(() => {
      const mountedRef = useRef(true);
      const userManuallySelectedModel = useRef(false);
      const [selectedProviderId, setSelectedProviderId] = useState('assistant');
      const [selectedModelId, setSelectedModelId] = useState('assistant');
      const models = useStudioModels({
        rpc: { call: call as never },
        mountedRef,
        selectedProviderId,
        setSelectedProviderId,
        selectedModelId,
        setSelectedModelId,
        userManuallySelectedModel,
        savedLlmSettings: null,
        onModelsRealtimeRefresh: vi.fn(),
        onErrorNotice
      });
      return { models, userManuallySelectedModel };
    });

    expect(result.current.models.autoCleanupEnabled).toBe(true);
    await act(async () => {
      result.current.models.handleToggleAutoCleanup(false);
      await Promise.resolve();
    });
    await waitFor(() => expect(result.current.models.autoCleanupEnabled).toBe(true));
    expect(onErrorNotice).toHaveBeenCalledWith('Could not update cleanup setting.');

    call.mockClear();
    act(() => result.current.models.handleGroupedModelChange('unknown::missing-model'));
    expect(result.current.userManuallySelectedModel.current).toBe(false);
    expect(call).not.toHaveBeenCalled();
  });

  it('persists manual model selection flag even when provider/model state does not change', () => {
    const { result } = renderHook(() => useStudioDraftPersistence('proj-manual', false));
    act(() => result.current.markUserManuallySelected());

    const stored = JSON.parse(localStorage.getItem(draftStorageKey('proj-manual')) ?? '{}');
    expect(stored.userManuallySelected).toBe(true);
  });

  it('returns EMPTY_PARSED_DRAFT for null or non-object JSON in parseSavedDraft', () => {
    expect(parseSavedDraft('null')).toEqual(EMPTY_PARSED_DRAFT);
    expect(parseSavedDraft('42')).toEqual(EMPTY_PARSED_DRAFT);
    expect(parseSavedDraft('[]')).toEqual(EMPTY_PARSED_DRAFT);
  });

  it('surfaces error notices when STATUS_METHOD or SETTINGS_GET_METHOD fails', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const onErrorNotice = vi.fn();
    const call = vi.fn((method: string) => {
      if (method === STATUS_METHOD) return Promise.reject(new Error('status down'));
      if (method === SETTINGS_GET_METHOD) return Promise.reject(new Error('settings down'));
      return Promise.resolve({});
    });

    renderHook(() =>
      useStudioServerSync({
        rpc: { call: call as never },
        setAutoCleanupEnabled: vi.fn(),
        setSttProvider: vi.fn(),
        setSttModel: vi.fn(),
        setSttKeyConfigured: vi.fn(),
        setAvailableSttProviders: vi.fn(),
        updateAudioPrefsIfChanged: vi.fn(),
        onErrorNotice
      })
    );

    await waitFor(() => {
      expect(onErrorNotice).toHaveBeenCalledWith('Could not refresh Draft Studio status.');
      expect(onErrorNotice).toHaveBeenCalledWith('Could not load Draft Studio settings.');
    });
    expect(warnSpy).toHaveBeenCalledTimes(2);
    warnSpy.mockRestore();
  });
});
