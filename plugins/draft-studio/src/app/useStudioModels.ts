import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AVAILABLE_MODELS_METHOD,
  MODELS_UPDATED_EVENT,
  SETTINGS_UPDATE_METHOD,
  type AvailableModelsResponse,
  type DiscoveredProvider
} from '../shared/protocol.ts';
import { buildProviderOptions } from './providerOptions.ts';
import { useSafeRealtime } from './safeSdk.ts';
import { MODEL_RETRY_DELAYS_MS, type ProviderOption } from './studioConstants.ts';
import { MODEL_VALUE_SEPARATOR } from './studioFormatters.ts';

type RpcClient = { call<T = unknown>(method: string, input?: unknown): Promise<T> };

function resolveAutoSyncSelection(
  providerOptions: ProviderOption[],
  savedLlmSettings: { providerId: string; modelId?: string } | null
): { providerId: string; modelId?: string } | null {
  const composerMatch =
    providerOptions.find((p) => p.isComposerMatch && p.models.length > 0) ??
    providerOptions.find((p) => p.isComposerMatch);
  if (composerMatch) {
    const first = composerMatch.models[0];
    return { providerId: composerMatch.id, modelId: first ? first.key || first.id : undefined };
  }
  if (savedLlmSettings && savedLlmSettings.providerId !== 'assistant') {
    const saved = providerOptions.find((p) => p.id === savedLlmSettings.providerId && p.models.length > 0);
    if (saved) {
      const matched = savedLlmSettings.modelId
        ? saved.models.find((m) => m.id === savedLlmSettings.modelId || m.key === savedLlmSettings.modelId)
        : undefined;
      const target = matched ?? saved.models[0];
      return { providerId: saved.id, modelId: target ? target.key || target.id : undefined };
    }
  }
  return null;
}

export function resolveGroupedModelSelection(
  rawValue: string,
  providerOptions: ProviderOption[],
  fallbackProviderId: string
): { providerId: string; selectedModelKey: string; actualModelId: string } {
  const sepIdx = rawValue.indexOf(MODEL_VALUE_SEPARATOR);
  const reqProv = sepIdx >= 0 ? rawValue.slice(0, sepIdx) : null;
  const reqModel = sepIdx >= 0 ? rawValue.slice(sepIdx + MODEL_VALUE_SEPARATOR.length) : rawValue;
  const candidates = reqProv ? providerOptions.filter((p) => p.id === reqProv) : providerOptions;
  for (const prov of candidates) {
    const found = prov.models.find((m) => m.key === reqModel || m.id === reqModel);
    if (found) {
      return { providerId: prov.id, selectedModelKey: found.key || found.id, actualModelId: found.id };
    }
  }
  return { providerId: fallbackProviderId, selectedModelKey: '', actualModelId: reqModel };
}

function hasHostModels(providers: AvailableModelsResponse): boolean {
  return providers.some((p) => p.providerId !== 'assistant' && Array.isArray(p.models) && p.models.length > 0);
}

function scheduleModelRetry(
  timerRef: React.RefObject<ReturnType<typeof setTimeout> | null>,
  mountedRef: React.RefObject<boolean>,
  retryAttempt: number,
  retry: () => void
): void {
  if (!mountedRef.current || retryAttempt >= MODEL_RETRY_DELAYS_MS.length) return;
  timerRef.current = setTimeout(() => {
    if (mountedRef.current) retry();
  }, MODEL_RETRY_DELAYS_MS[retryAttempt]);
}

function useModelDiscovery(
  rpcRef: React.RefObject<RpcClient>,
  mountedRef: React.RefObject<boolean>,
  onModelsRealtimeRefresh: () => void
) {
  const [discoveredProviders, setDiscoveredProviders] = useState<DiscoveredProvider[] | null>(null);
  const [isLoadingModels, setIsLoadingModels] = useState(true);
  const [modelsLoadError, setModelsLoadError] = useState<string | null>(null);
  const requestIdRef = useRef(0);
  const retryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearRetryTimer = useCallback(() => {
    if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
    retryTimerRef.current = null;
  }, []);

  const loadAvailableModels = useCallback((options: { refresh?: boolean; retryAttempt?: number } = {}) => {
    const refresh = options.refresh === true;
    const retryAttempt = options.retryAttempt ?? 0;
    clearRetryTimer();
    const requestId = ++requestIdRef.current;
    setIsLoadingModels(true);
    if (refresh || retryAttempt === 0) setModelsLoadError(null);
    const retry = () => loadAvailableModels({ retryAttempt: retryAttempt + 1 });

    rpcRef.current
      .call(AVAILABLE_MODELS_METHOD, refresh ? { refresh: true } : undefined)
      .then((res) => {
        if (!mountedRef.current || requestIdRef.current !== requestId) return;
        const providers = Array.isArray(res) ? (res as AvailableModelsResponse) : [];
        setDiscoveredProviders(providers);
        setIsLoadingModels(false);
        if (!hasHostModels(providers) && !refresh) scheduleModelRetry(retryTimerRef, mountedRef, retryAttempt, retry);
      })
      .catch(() => {
        if (!mountedRef.current || requestIdRef.current !== requestId) return;
        setIsLoadingModels(false);
        setModelsLoadError('Could not load Composer models. Using Zana Assistant.');
        scheduleModelRetry(retryTimerRef, mountedRef, retryAttempt, retry);
      });
  }, [clearRetryTimer, mountedRef, rpcRef]);

  useSafeRealtime(MODELS_UPDATED_EVENT, (payload) => {
    if (!mountedRef.current || !Array.isArray(payload)) return;
    // Supersede any older in-flight discovery request so it cannot overwrite realtime updates.
    requestIdRef.current++;
    setDiscoveredProviders(payload as AvailableModelsResponse);
    setIsLoadingModels(false);
    setModelsLoadError(null);
    clearRetryTimer();
    onModelsRealtimeRefresh();
  });

  useEffect(() => () => {
    requestIdRef.current++;
    clearRetryTimer();
  }, [clearRetryTimer]);

  return { discoveredProviders, isLoadingModels, modelsLoadError, loadAvailableModels };
}

function useAutoCleanupAndSelectionHandlers({
  rpcRef,
  providerOptions,
  activeProvider,
  activeModel,
  selectedProviderId,
  setSelectedProviderId,
  setSelectedModelId,
  userManuallySelectedModel,
  onManualModelSelect,
  pendingPreferenceSavesRef,
  onErrorNotice
}: {
  rpcRef: React.RefObject<RpcClient>;
  providerOptions: ProviderOption[];
  activeProvider: ProviderOption | undefined;
  activeModel: ProviderOption['models'][number] | undefined;
  selectedProviderId: string;
  setSelectedProviderId: (id: string) => void;
  setSelectedModelId: (id: string) => void;
  userManuallySelectedModel: React.RefObject<boolean>;
  onManualModelSelect?: () => void;
  pendingPreferenceSavesRef?: React.MutableRefObject<number>;
  onErrorNotice: (msg: string) => void;
}) {
  const [autoCleanupEnabled, setAutoCleanupEnabledState] = useState(true);
  const autoCleanupEnabledRef = useRef(true);
  const cleanupRequestIdRef = useRef(0);

  const setAutoCleanupEnabled = useCallback((enabled: boolean) => {
    autoCleanupEnabledRef.current = enabled;
    setAutoCleanupEnabledState(enabled);
  }, []);

  const handleToggleAutoCleanup = useCallback((enabled: boolean) => {
    const requestId = ++cleanupRequestIdRef.current;
    const previous = autoCleanupEnabledRef.current;
    setAutoCleanupEnabled(enabled);
    const patch = enabled
      ? {
          cleanupEnabled: 'true',
          llmProvider: activeProvider?.id ?? 'assistant',
          llmModel: activeModel?.id ?? 'assistant'
        }
      : { cleanupEnabled: 'false' };
    if (pendingPreferenceSavesRef) pendingPreferenceSavesRef.current++;
    rpcRef.current
      .call(SETTINGS_UPDATE_METHOD, patch)
      .catch(() => {
        if (cleanupRequestIdRef.current === requestId) setAutoCleanupEnabled(previous);
        onErrorNotice('Could not update cleanup setting.');
      })
      .finally(() => {
        if (pendingPreferenceSavesRef) {
          pendingPreferenceSavesRef.current = Math.max(0, pendingPreferenceSavesRef.current - 1);
        }
      });
  }, [activeModel?.id, activeProvider?.id, onErrorNotice, pendingPreferenceSavesRef, rpcRef, setAutoCleanupEnabled]);

  const handleGroupedModelChange = useCallback((rawValue: string) => {
    const target = resolveGroupedModelSelection(rawValue, providerOptions, selectedProviderId);
    if (!target.selectedModelKey) return;
    userManuallySelectedModel.current = true;
    onManualModelSelect?.();
    setSelectedProviderId(target.providerId);
    setSelectedModelId(target.selectedModelKey);
    if (pendingPreferenceSavesRef) pendingPreferenceSavesRef.current++;
    rpcRef.current
      .call(SETTINGS_UPDATE_METHOD, {
        cleanupEnabled: String(autoCleanupEnabledRef.current),
        llmProvider: target.providerId,
        llmModel: target.actualModelId
      })
      .catch(() => {
        onErrorNotice('Could not update refinement model setting.');
      })
      .finally(() => {
        if (pendingPreferenceSavesRef) {
          pendingPreferenceSavesRef.current = Math.max(0, pendingPreferenceSavesRef.current - 1);
        }
      });
  }, [
    onErrorNotice,
    onManualModelSelect,
    pendingPreferenceSavesRef,
    providerOptions,
    rpcRef,
    selectedProviderId,
    setSelectedModelId,
    setSelectedProviderId,
    userManuallySelectedModel
  ]);

  return { autoCleanupEnabled, setAutoCleanupEnabled, handleToggleAutoCleanup, handleGroupedModelChange };
}

export interface UseStudioModelsOptions {
  rpc: RpcClient;
  mountedRef: React.RefObject<boolean>;
  composerProviderId?: string;
  composerFamilyId?: string;
  selectedProviderId: string;
  setSelectedProviderId: (id: string) => void;
  selectedModelId: string;
  setSelectedModelId: (id: string) => void;
  userManuallySelectedModel: React.RefObject<boolean>;
  onManualModelSelect?: () => void;
  savedLlmSettings: { providerId: string; modelId?: string } | null;
  pendingPreferenceSavesRef?: React.MutableRefObject<number>;
  onModelsRealtimeRefresh: () => void;
  onErrorNotice: (msg: string) => void;
}

export function useStudioModels(options: UseStudioModelsOptions) {
  const {
    rpc, mountedRef, composerProviderId, composerFamilyId,
    selectedProviderId, setSelectedProviderId, selectedModelId, setSelectedModelId,
    userManuallySelectedModel, onManualModelSelect, savedLlmSettings,
    pendingPreferenceSavesRef, onModelsRealtimeRefresh, onErrorNotice
  } = options;
  const rpcRef = useRef(rpc);
  rpcRef.current = rpc;

  const discovery = useModelDiscovery(rpcRef, mountedRef, onModelsRealtimeRefresh);
  const providerOptions: ProviderOption[] = useMemo(
    () => buildProviderOptions(discovery.discoveredProviders, { providerId: composerProviderId, familyId: composerFamilyId }),
    [discovery.discoveredProviders, composerProviderId, composerFamilyId]
  );
  const activeProvider = useMemo(
    () => providerOptions.find((p) => p.id === selectedProviderId) ?? providerOptions[0],
    [providerOptions, selectedProviderId]
  );
  const availableModelsForProvider = activeProvider?.models ?? [];
  const activeModel = useMemo(
    () => availableModelsForProvider.find((m) => m.id === selectedModelId || m.key === selectedModelId) ?? availableModelsForProvider[0],
    [availableModelsForProvider, selectedModelId]
  );

  useEffect(() => {
    if (discovery.discoveredProviders === null || userManuallySelectedModel.current || providerOptions.length === 0) return;
    const match = resolveAutoSyncSelection(providerOptions, savedLlmSettings);
    if (!match) return;
    setSelectedProviderId(match.providerId);
    if (match.modelId) setSelectedModelId(match.modelId);
  }, [discovery.discoveredProviders, providerOptions, savedLlmSettings, setSelectedModelId, setSelectedProviderId, userManuallySelectedModel]);

  const handlers = useAutoCleanupAndSelectionHandlers({
    rpcRef, providerOptions, activeProvider, activeModel,
    selectedProviderId, setSelectedProviderId, setSelectedModelId,
    userManuallySelectedModel, onManualModelSelect, pendingPreferenceSavesRef, onErrorNotice
  });

  return {
    isLoadingModels: discovery.isLoadingModels,
    modelsLoadError: discovery.modelsLoadError,
    loadAvailableModels: discovery.loadAvailableModels,
    providerOptions, activeProvider, activeModel,
    ...handlers
  };
}
