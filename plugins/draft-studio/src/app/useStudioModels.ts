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

function resolveGroupedModelSelection(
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

function useModelDiscovery(
  rpcRef: React.RefObject<RpcClient>,
  mountedRef: React.RefObject<boolean>,
  onModelsRealtimeRefresh: () => void
) {
  const [discoveredProviders, setDiscoveredProviders] = useState<DiscoveredProvider[] | null>(null);
  const [isLoadingModels, setIsLoadingModels] = useState(true);
  const [modelsLoadError, setModelsLoadError] = useState<string | null>(null);
  const modelsRequestIdRef = useRef(0);
  const modelsRetryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearModelsRetryTimer = useCallback(() => {
    if (modelsRetryTimerRef.current) {
      clearTimeout(modelsRetryTimerRef.current);
      modelsRetryTimerRef.current = null;
    }
  }, []);

  const loadAvailableModels = useCallback((options: { refresh?: boolean; retryAttempt?: number } = {}) => {
    const refresh = options.refresh === true;
    const retryAttempt = options.retryAttempt ?? 0;
    clearModelsRetryTimer();
    const requestId = ++modelsRequestIdRef.current;
    setIsLoadingModels(true);
    if (refresh || retryAttempt === 0) setModelsLoadError(null);

    const scheduleRetry = () => {
      if (!mountedRef.current || retryAttempt >= MODEL_RETRY_DELAYS_MS.length) return;
      modelsRetryTimerRef.current = setTimeout(() => {
        if (mountedRef.current) loadAvailableModels({ retryAttempt: retryAttempt + 1 });
      }, MODEL_RETRY_DELAYS_MS[retryAttempt]);
    };

    rpcRef.current
      .call(AVAILABLE_MODELS_METHOD, refresh ? { refresh: true } : undefined)
      .then((res) => {
        if (!mountedRef.current || modelsRequestIdRef.current !== requestId) return;
        const providers = Array.isArray(res) ? (res as AvailableModelsResponse) : [];
        setDiscoveredProviders(providers);
        setIsLoadingModels(false);
        const foundHost = providers.some((p) => p.providerId !== 'assistant' && Array.isArray(p.models) && p.models.length > 0);
        if (!foundHost && !refresh) scheduleRetry();
      })
      .catch(() => {
        if (!mountedRef.current || modelsRequestIdRef.current !== requestId) return;
        setIsLoadingModels(false);
        setModelsLoadError('Could not load Composer models. Using Zana Assistant.');
        scheduleRetry();
      });
  }, [clearModelsRetryTimer, mountedRef, rpcRef]);

  useSafeRealtime(MODELS_UPDATED_EVENT, (payload) => {
    if (!mountedRef.current || !Array.isArray(payload)) return;
    // Supersede any older in-flight discovery request so it cannot overwrite realtime updates.
    modelsRequestIdRef.current++;
    setDiscoveredProviders(payload as AvailableModelsResponse);
    setIsLoadingModels(false);
    setModelsLoadError(null);
    clearModelsRetryTimer();
    onModelsRealtimeRefresh();
  });

  useEffect(() => () => {
    modelsRequestIdRef.current++;
    clearModelsRetryTimer();
  }, [clearModelsRetryTimer]);

  return { discoveredProviders, isLoadingModels, modelsLoadError, loadAvailableModels };
}

export function useStudioModels({
  rpc,
  mountedRef,
  composerProviderId,
  composerFamilyId,
  selectedProviderId,
  setSelectedProviderId,
  selectedModelId,
  setSelectedModelId,
  userManuallySelectedModel,
  savedLlmSettings,
  onModelsRealtimeRefresh,
  onErrorNotice
}: {
  rpc: RpcClient;
  mountedRef: React.RefObject<boolean>;
  composerProviderId?: string;
  composerFamilyId?: string;
  selectedProviderId: string;
  setSelectedProviderId: (id: string) => void;
  selectedModelId: string;
  setSelectedModelId: (id: string) => void;
  userManuallySelectedModel: React.RefObject<boolean>;
  savedLlmSettings: { providerId: string; modelId?: string } | null;
  onModelsRealtimeRefresh: () => void;
  onErrorNotice: (msg: string) => void;
}) {
  const [autoCleanupEnabled, setAutoCleanupEnabled] = useState(true);
  const rpcRef = useRef(rpc);
  rpcRef.current = rpc;

  const { discoveredProviders, isLoadingModels, modelsLoadError, loadAvailableModels } =
    useModelDiscovery(rpcRef, mountedRef, onModelsRealtimeRefresh);

  const providerOptions: ProviderOption[] = useMemo(
    () => buildProviderOptions(discoveredProviders, { providerId: composerProviderId, familyId: composerFamilyId }),
    [discoveredProviders, composerProviderId, composerFamilyId]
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
    if (discoveredProviders === null || userManuallySelectedModel.current || providerOptions.length === 0) return;
    const match = resolveAutoSyncSelection(providerOptions, savedLlmSettings);
    if (!match) return;
    setSelectedProviderId(match.providerId);
    if (match.modelId) setSelectedModelId(match.modelId);
  }, [discoveredProviders, providerOptions, savedLlmSettings, setSelectedModelId, setSelectedProviderId, userManuallySelectedModel]);

  const handleToggleAutoCleanup = useCallback((enabled: boolean) => {
    setAutoCleanupEnabled(enabled);
    const llmProvider = enabled ? (activeProvider?.id ?? 'assistant') : 'none';
    const llmModel = enabled ? (activeModel?.id ?? 'assistant') : '';
    rpcRef.current.call(SETTINGS_UPDATE_METHOD, { llmProvider, llmModel }).catch(() => {
      onErrorNotice('Could not update cleanup setting.');
    });
  }, [activeModel?.id, activeProvider?.id, onErrorNotice]);

  const handleGroupedModelChange = useCallback((rawValue: string) => {
    userManuallySelectedModel.current = true;
    const target = resolveGroupedModelSelection(rawValue, providerOptions, selectedProviderId);
    if (target.selectedModelKey) {
      setSelectedProviderId(target.providerId);
      setSelectedModelId(target.selectedModelKey);
    }
    if (autoCleanupEnabled) {
      rpcRef.current.call(SETTINGS_UPDATE_METHOD, {
        llmProvider: target.providerId,
        llmModel: target.actualModelId
      }).catch(() => {
        onErrorNotice('Could not update refinement model setting.');
      });
    }
  }, [autoCleanupEnabled, onErrorNotice, providerOptions, selectedProviderId, setSelectedModelId, setSelectedProviderId, userManuallySelectedModel]);

  return {
    isLoadingModels, modelsLoadError, autoCleanupEnabled, setAutoCleanupEnabled,
    providerOptions, activeProvider, activeModel, loadAvailableModels,
    handleToggleAutoCleanup, handleGroupedModelChange
  };
}
