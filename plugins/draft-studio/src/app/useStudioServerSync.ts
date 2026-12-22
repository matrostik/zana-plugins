import { useCallback, useEffect, useRef, useState } from 'react';
import type { AudioPreferences } from '../shared/audioPreferences.ts';
import { isCleanupActive, resolveRememberedLlmProvider } from '../shared/cleanupPreferences.ts';
import {
  PREFERENCES_CHANGED_EVENT,
  SETTINGS_GET_METHOD,
  STATUS_METHOD,
  resolveAvailableSttProviders,
  type StatusResponse
} from '../shared/protocol.ts';
import { writeCachedAudioPreferences } from './audioPreferencesStorage.ts';
import { useSafeRealtime } from './safeSdk.ts';

type RpcClient = { call<T = unknown>(method: string, input?: unknown): Promise<T> };

interface ServerSyncCallbacks {
  setAutoCleanupEnabled: (v: boolean) => void;
  setSttProvider: (v: string) => void;
  setSttModel: (v: string) => void;
  setSttKeyConfigured: (v: boolean) => void;
  setAvailableSttProviders: (v: string[]) => void;
  updateAudioPrefsIfChanged: (prefs: AudioPreferences) => void;
  pendingPreferenceSavesRef?: React.RefObject<number>;
  onErrorNotice?: (message: string) => void;
}

type SavedLlmSettings = { providerId: string; modelId?: string } | null;

function applySettingsPayload(
  res: unknown,
  callbacks: ServerSyncCallbacks,
  setSavedLlmSettings: (value: SavedLlmSettings) => void
): void {
  const s = (res || {}) as Record<string, unknown>;
  if (typeof s.sttProvider === 'string' && s.sttProvider) callbacks.setSttProvider(s.sttProvider);
  if (typeof s.sttModel === 'string') callbacks.setSttModel(s.sttModel);
  if ('cleanupEnabled' in s || 'llmProvider' in s) {
    callbacks.setAutoCleanupEnabled(isCleanupActive(s));
  }
  if (typeof s.llmProvider === 'string' && s.llmProvider && s.llmProvider !== 'none') {
    setSavedLlmSettings({
      providerId: resolveRememberedLlmProvider(s.llmProvider),
      modelId: typeof s.llmModel === 'string' && s.llmModel ? s.llmModel : undefined
    });
  } else if (s.llmProvider === 'none') {
    setSavedLlmSettings(null);
  }
  if (res && typeof res === 'object') {
    callbacks.updateAudioPrefsIfChanged(writeCachedAudioPreferences(s));
  }
}

export function useStudioServerSync(callbacks: { rpc: RpcClient } & ServerSyncCallbacks) {
  const [savedLlmSettings, setSavedLlmSettings] = useState<SavedLlmSettings>(null);
  const mountedRef = useRef(true);
  const statusRequestIdRef = useRef(0);
  const settingsRequestIdRef = useRef(0);
  const rpcRef = useRef(callbacks.rpc);
  rpcRef.current = callbacks.rpc;
  const cbRef = useRef<ServerSyncCallbacks>(callbacks);
  cbRef.current = callbacks;

  const applyStatus = useCallback((status: StatusResponse | null | undefined) => {
    if (!status) return;
    if (typeof status.cleanupEnabled === 'boolean' || status.llmProvider) {
      cbRef.current.setAutoCleanupEnabled(isCleanupActive(status));
    }
    if (status.sttProvider) cbRef.current.setSttProvider(status.sttProvider);
    if (typeof status.sttKeyConfigured === 'boolean') cbRef.current.setSttKeyConfigured(status.sttKeyConfigured);
    cbRef.current.setAvailableSttProviders(resolveAvailableSttProviders(status));
  }, []);

  const refreshStatus = useCallback(() => {
    const requestId = ++statusRequestIdRef.current;
    rpcRef.current.call(STATUS_METHOD).then((res) => {
      if (mountedRef.current && statusRequestIdRef.current === requestId) {
        applyStatus(res as StatusResponse);
      }
    }).catch((err: unknown) => {
      if (!mountedRef.current || statusRequestIdRef.current !== requestId) return;
      console.warn(`[DraftStudio] ${STATUS_METHOD} failed:`, err);
      cbRef.current.onErrorNotice?.('Could not refresh Draft Studio status.');
    });
  }, [applyStatus]);

  const loadStudioSettings = useCallback(() => {
    const requestId = ++settingsRequestIdRef.current;
    rpcRef.current.call(SETTINGS_GET_METHOD).then((res) => {
      if (!mountedRef.current || settingsRequestIdRef.current !== requestId) return;
      applySettingsPayload(res, cbRef.current, setSavedLlmSettings);
    }).catch((err: unknown) => {
      if (!mountedRef.current || settingsRequestIdRef.current !== requestId) return;
      console.warn(`[DraftStudio] ${SETTINGS_GET_METHOD} failed:`, err);
      cbRef.current.onErrorNotice?.('Could not load Draft Studio settings.');
    });
  }, []);

  useSafeRealtime(PREFERENCES_CHANGED_EVENT, (payload) => {
    if (!mountedRef.current || !payload || typeof payload !== 'object') return;
    if ((cbRef.current.pendingPreferenceSavesRef?.current ?? 0) > 0) return;
    applySettingsPayload(payload, cbRef.current, setSavedLlmSettings);
  });

  useEffect(() => {
    mountedRef.current = true;
    refreshStatus();
    loadStudioSettings();
    return () => {
      mountedRef.current = false;
      statusRequestIdRef.current++;
      settingsRequestIdRef.current++;
    };
  }, [loadStudioSettings, refreshStatus]);

  return { mountedRef, savedLlmSettings, refreshStatus, loadStudioSettings };
}
