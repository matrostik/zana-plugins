import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DEFAULT_MIC_DEVICE_ID, type AudioPreferences } from '../shared/audioPreferences.ts';
import {
  SETTINGS_UPDATE_METHOD,
  TRANSCRIBE_METHOD,
  type TranscribeResponse
} from '../shared/protocol.ts';
import { appendTranscript } from './appendText.ts';
import { readCachedAudioPreferences } from './audioPreferencesStorage.ts';
import { defaultStartSession, type RecordingSession, type StartRecordingOptions } from './recorder.ts';
import { playSoundCue } from './soundCues.ts';
import { STT_PROVIDER_OPTIONS, usesSttApiKey } from './studioConstants.ts';
import { prepareAudioForUpload } from './wav.ts';

type RpcClient = { call<T = unknown>(method: string, input?: unknown): Promise<T> };
type SoundCueOpts = { enabled: boolean; volume: number };

interface TranscribeHooks {
  rpcRef: React.RefObject<RpcClient>;
  isCurrentOp: () => boolean;
  projectId?: string;
  activeThreadId?: string;
  draftHistoryIdRef: React.RefObject<string | null>;
  updateDraftHistoryId: (id: string | null) => void;
  setInputText: React.Dispatch<React.SetStateAction<string>>;
  setDictationError: (msg: string | null) => void;
  setSttKeyConfigured: (v: boolean) => void;
  refreshStatus: () => void;
  flashStatusNotice: (msg: string, durationMs?: number) => void;
}

async function uploadAndTranscribeAudio(
  session: RecordingSession,
  audioDurationMs: number | undefined,
  cueOpts: SoundCueOpts,
  hooks: TranscribeHooks
): Promise<void> {
  const recorded = await session.stop();
  if (!hooks.isCurrentOp()) return;
  // Play stop chime only after capture stops so it never bleeds into the recording.
  playSoundCue('stop', cueOpts);
  const audio = await prepareAudioForUpload(hooks.rpcRef.current, recorded);
  if (!hooks.isCurrentOp()) return;
  const response = (await hooks.rpcRef.current.call(TRANSCRIBE_METHOD, {
    audio: audio.base64,
    mimeType: audio.mimeType,
    transcriptionOnly: true,
    source: 'studio',
    ...(hooks.projectId ? { projectId: hooks.projectId } : {}),
    ...(hooks.activeThreadId ? { threadId: hooks.activeThreadId } : {}),
    ...(typeof audioDurationMs === 'number' ? { audioDurationMs } : {}),
    ...(hooks.draftHistoryIdRef.current ? { historyEntryId: hooks.draftHistoryIdRef.current } : {})
  })) as TranscribeResponse;
  if (!hooks.isCurrentOp()) return;

  if (response.ok && response.status === 'ok') {
    playSoundCue('complete', cueOpts);
    if (response.historyEntryId) hooks.updateDraftHistoryId(response.historyEntryId);
    hooks.setInputText((prev) => appendTranscript(prev, response.text));
    hooks.setDictationError(null);
  } else if (response.ok && response.status === 'no-speech') {
    hooks.flashStatusNotice('No speech detected. Try speaking closer to the microphone.', 4000);
  } else if (!response.ok) {
    playSoundCue('error', cueOpts);
    hooks.flashStatusNotice(response.message, 4000);
    hooks.setDictationError(response.message);
    if (response.code === 'MISSING_KEY') {
      hooks.setSttKeyConfigured(false);
      hooks.refreshStatus();
    }
  }
}

function useDictationTimers(
  activeSessionRef: React.RefObject<RecordingSession | null>,
  setRecordingSeconds: React.Dispatch<React.SetStateAction<number>>,
  setAudioLevel: React.Dispatch<React.SetStateAction<number | null>>
) {
  const timerIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const meterIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const clearStudioTimers = useCallback(() => {
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
    if (meterIntervalRef.current) {
      clearInterval(meterIntervalRef.current);
      meterIntervalRef.current = null;
    }
  }, []);

  const startStudioTimers = useCallback(() => {
    clearStudioTimers();
    timerIntervalRef.current = setInterval(() => setRecordingSeconds((s) => s + 1), 1000);
    meterIntervalRef.current = setInterval(() => {
      if (activeSessionRef.current) setAudioLevel(activeSessionRef.current.getAudioLevel?.() ?? null);
    }, 100);
  }, [activeSessionRef, clearStudioTimers, setAudioLevel, setRecordingSeconds]);

  return { clearStudioTimers, startStudioTimers };
}

function useSttSettingsActions({
  rpcRef,
  setSttProvider,
  setSttModel,
  setDictationError,
  refreshStatus,
  flashStatusNotice
}: {
  rpcRef: React.RefObject<RpcClient>;
  setSttProvider: (v: string) => void;
  setSttModel: (v: string) => void;
  setDictationError: (msg: string | null) => void;
  refreshStatus: () => void;
  flashStatusNotice: (msg: string, durationMs?: number) => void;
}) {
  const handleSttProviderChange = useCallback((newProvider: string) => {
    setSttProvider(newProvider);
    setDictationError(null);
    rpcRef.current.call(SETTINGS_UPDATE_METHOD, { sttProvider: newProvider })
      .then(() => refreshStatus())
      .catch(() => flashStatusNotice('Could not update speech provider setting.'));
  }, [flashStatusNotice, refreshStatus, rpcRef, setDictationError, setSttProvider]);

  const handleSttModelChange = useCallback((newModel: string) => {
    setSttModel(newModel);
    rpcRef.current.call(SETTINGS_UPDATE_METHOD, { sttModel: newModel })
      .catch(() => flashStatusNotice('Could not update speech model setting.'));
  }, [flashStatusNotice, rpcRef, setSttModel]);

  return { handleSttProviderChange, handleSttModelChange };
}

export function useStudioVoiceDictation({
  rpc,
  mountedRef,
  projectId,
  activeThreadId,
  sttProvider,
  setSttProvider,
  setSttModel,
  draftHistoryIdRef,
  updateDraftHistoryId,
  setInputText,
  refreshStatus,
  flashStatusNotice,
  startSession = defaultStartSession
}: {
  rpc: RpcClient;
  mountedRef: React.RefObject<boolean>;
  projectId?: string;
  activeThreadId?: string;
  sttProvider: string;
  setSttProvider: (v: string) => void;
  setSttModel: (v: string) => void;
  draftHistoryIdRef: React.RefObject<string | null>;
  updateDraftHistoryId: (id: string | null) => void;
  setInputText: React.Dispatch<React.SetStateAction<string>>;
  refreshStatus: () => void;
  flashStatusNotice: (msg: string, durationMs?: number) => void;
  startSession?: (options?: StartRecordingOptions) => Promise<RecordingSession>;
}) {
  const [sttKeyConfigured, setSttKeyConfigured] = useState(true);
  const [availableSttProviders, setAvailableSttProviders] = useState<string[]>(['system']);
  const [dictationError, setDictationError] = useState<string | null>(null);
  const [isStarting, setIsStarting] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [audioLevel, setAudioLevel] = useState<number | null>(null);
  const [audioPrefs, setAudioPrefs] = useState<AudioPreferences>(() => readCachedAudioPreferences());

  const audioPrefsRef = useRef(audioPrefs);
  audioPrefsRef.current = audioPrefs;
  const activeSessionRef = useRef<RecordingSession | null>(null);
  const recordingStartedAtRef = useRef<number | null>(null);
  const isStartingRef = useRef(false);
  const dictationRequestIdRef = useRef(0);
  const projectIdRef = useRef(projectId);
  projectIdRef.current = projectId;
  const rpcRef = useRef(rpc);
  rpcRef.current = rpc;

  const { clearStudioTimers, startStudioTimers } = useDictationTimers(activeSessionRef, setRecordingSeconds, setAudioLevel);
  const sttActions = useSttSettingsActions({ rpcRef, setSttProvider, setSttModel, setDictationError, refreshStatus, flashStatusNotice });

  const updateAudioPrefsIfChanged = useCallback((next: AudioPreferences) => {
    setAudioPrefs((prev) =>
      prev.micDeviceId === next.micDeviceId &&
      prev.micLabel === next.micLabel &&
      prev.soundCuesEnabled === next.soundCuesEnabled &&
      prev.soundCuesVolume === next.soundCuesVolume
        ? prev
        : next
    );
  }, []);

  useEffect(() => () => {
    dictationRequestIdRef.current++;
    isStartingRef.current = false;
    recordingStartedAtRef.current = null;
    clearStudioTimers();
    if (activeSessionRef.current) {
      activeSessionRef.current.cancel();
      activeSessionRef.current = null;
    }
    if (mountedRef.current) {
      setIsStarting(false);
      setIsRecording(false);
      setIsTranscribing(false);
      setAudioLevel(null);
    }
  }, [clearStudioTimers, mountedRef, projectId]);

  const makeOpGuard = useCallback((opId: number, opProjectId: string | undefined) => {
    return () =>
      mountedRef.current &&
      dictationRequestIdRef.current === opId &&
      projectIdRef.current === opProjectId;
  }, [mountedRef]);

  const stopAndTranscribeStudio = useCallback(async (cueOpts: SoundCueOpts) => {
    const opProjectId = projectIdRef.current;
    const opId = ++dictationRequestIdRef.current;
    const isCurrentOp = makeOpGuard(opId, opProjectId);
    setIsRecording(false);
    setAudioLevel(null);
    clearStudioTimers();
    const session = activeSessionRef.current;
    activeSessionRef.current = null;
    const startedAt = recordingStartedAtRef.current;
    recordingStartedAtRef.current = null;
    const audioDurationMs = startedAt !== null ? Math.max(0, Date.now() - startedAt) : undefined;
    if (!session) return;

    setIsTranscribing(true);
    try {
      await uploadAndTranscribeAudio(session, audioDurationMs, cueOpts, {
        rpcRef, isCurrentOp, projectId: opProjectId, activeThreadId, draftHistoryIdRef,
        updateDraftHistoryId, setInputText, setDictationError, setSttKeyConfigured,
        refreshStatus, flashStatusNotice
      });
    } catch (err) {
      if (!isCurrentOp()) return;
      playSoundCue('error', cueOpts);
      flashStatusNotice(err instanceof Error ? err.message : 'Transcription failed.');
    } finally {
      if (isCurrentOp()) setIsTranscribing(false);
    }
  }, [
    activeThreadId, clearStudioTimers, draftHistoryIdRef, flashStatusNotice,
    makeOpGuard, refreshStatus, setInputText, updateDraftHistoryId
  ]);

  const startStudioRecording = useCallback(async (prefs: AudioPreferences, cueOpts: SoundCueOpts) => {
    setDictationError(null);
    if (usesSttApiKey(sttProvider) && !sttKeyConfigured) {
      playSoundCue('error', cueOpts);
      const provName = sttProvider === 'openai' ? 'OpenAI' : 'Google Gemini';
      setDictationError(`API key required for direct ${provName} speech-to-text. Switch to System (Zana Voice) below to dictate using host voice.`);
      flashStatusNotice(`API key required for ${provName}. Switch to System (Zana Voice) to dictate thoughts.`);
      return;
    }

    const opProjectId = projectIdRef.current;
    const opId = ++dictationRequestIdRef.current;
    const isCurrentOp = makeOpGuard(opId, opProjectId);
    isStartingRef.current = true;
    setIsStarting(true);
    try {
      const cuePromise = playSoundCue('start', cueOpts);
      if (cuePromise) {
        await cuePromise;
        if (!isCurrentOp()) return;
      }
      const session = await (prefs.micDeviceId !== DEFAULT_MIC_DEVICE_ID
        ? startSession({ deviceId: prefs.micDeviceId })
        : startSession());
      if (!isCurrentOp()) {
        session.cancel();
        return;
      }
      session.onError = (err) => {
        if (!isCurrentOp()) return;
        activeSessionRef.current = null;
        recordingStartedAtRef.current = null;
        setIsRecording(false);
        setAudioLevel(null);
        clearStudioTimers();
        playSoundCue('error', cueOpts);
        setDictationError(err.message);
        flashStatusNotice(err.message);
      };
      session.onAutoStop = () => {
        if (!isCurrentOp()) return;
        flashStatusNotice('Recording limit reached. Transcribing captured audio.');
        void stopAndTranscribeStudio(cueOpts);
      };
      activeSessionRef.current = session;
      recordingStartedAtRef.current = Date.now();
      setIsRecording(true);
      setRecordingSeconds(0);
      startStudioTimers();
    } catch (err) {
      if (!isCurrentOp()) return;
      playSoundCue('error', cueOpts);
      flashStatusNotice(err instanceof Error ? err.message : 'Microphone access denied.');
    } finally {
      if (isCurrentOp()) {
        isStartingRef.current = false;
        setIsStarting(false);
      }
    }
  }, [
    clearStudioTimers, flashStatusNotice, makeOpGuard, startSession,
    startStudioTimers, stopAndTranscribeStudio, sttKeyConfigured, sttProvider
  ]);

  const handleToggleDictation = useCallback(async () => {
    if (isStartingRef.current || isTranscribing) return;
    const prefs = audioPrefsRef.current;
    const cueOpts = { enabled: prefs.soundCuesEnabled, volume: prefs.soundCuesVolume };
    if (isRecording) await stopAndTranscribeStudio(cueOpts);
    else await startStudioRecording(prefs, cueOpts);
  }, [isRecording, isTranscribing, startStudioRecording, stopAndTranscribeStudio]);

  const visibleSttOptions = useMemo(() => {
    const allowed = new Set(availableSttProviders);
    allowed.add('system');
    return STT_PROVIDER_OPTIONS.filter((opt) => allowed.has(opt.id));
  }, [availableSttProviders]);

  return {
    sttKeyConfigured, setSttKeyConfigured,
    availableSttProviders, setAvailableSttProviders,
    visibleSttOptions, isCurrentSttAvailable: visibleSttOptions.some((opt) => opt.id === sttProvider),
    dictationError, setDictationError,
    isStarting, isRecording, isTranscribing, recordingSeconds, audioLevel,
    updateAudioPrefsIfChanged,
    handleToggleDictation,
    handleSttProviderChange: sttActions.handleSttProviderChange,
    handleSttModelChange: sttActions.handleSttModelChange
  };
}
