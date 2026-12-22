import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AVAILABLE_MODELS_METHOD,
  MODELS_UPDATED_EVENT,
  type AvailableModelsResponse,
  type DiscoveredProvider
} from '../shared/protocol.ts';
import { buildProviderOptions } from './providerOptions.ts';
import { useSafeRealtime } from './safeSdk.ts';
import type { ProviderOption } from './studioConstants.ts';

type RpcClient = { call(method: string, input?: unknown): Promise<unknown> };

export interface UseModelCatalogOptions {
  rpc: RpcClient | null | undefined;
  composerProviderId?: string;
  composerFamilyId?: string;
  /** When true, skips the mount fetch; call `ensureLoaded()` when the picker opens. */
  lazy?: boolean;
  /** Optional callback invoked on every realtime `MODELS_UPDATED_EVENT`. */
  onRealtimeUpdate?: () => void;
}

export interface UseModelCatalogResult {
  providerOptions: ProviderOption[];
  isLoadingModels: boolean;
  modelsError: string | null;
  loadModels: (refresh?: boolean) => void;
  ensureLoaded: () => void;
}

const MODELS_LOAD_ERROR_MESSAGE = 'Could not load available models. Try refreshing.';

/**
 * Shared available-model discovery hook for the Composer popover (lazy) and
 * Draft Studio Settings (eager). Keeps realtime updates in sync, retries cleanly
 * after failed or invalid initial responses, and surfaces load errors.
 */
export function useModelCatalog({
  rpc,
  composerProviderId,
  composerFamilyId,
  lazy = false,
  onRealtimeUpdate
}: UseModelCatalogOptions): UseModelCatalogResult {
  const [discoveredProviders, setDiscoveredProviders] = useState<DiscoveredProvider[] | null>(null);
  const [isLoadingModels, setIsLoadingModels] = useState(false);
  const [modelsError, setModelsError] = useState<string | null>(null);

  const rpcRef = useRef(rpc);
  rpcRef.current = rpc;
  const onRealtimeUpdateRef = useRef(onRealtimeUpdate);
  onRealtimeUpdateRef.current = onRealtimeUpdate;
  const hasLoadedRef = useRef(false);
  const requestIdRef = useRef(0);
  const mountedRef = useRef(true);

  const loadModels = useCallback((refresh = false) => {
    if (!rpcRef.current) return;
    const requestId = ++requestIdRef.current;
    setIsLoadingModels(true);
    setModelsError(null);
    rpcRef.current
      .call(AVAILABLE_MODELS_METHOD, refresh ? { refresh: true } : undefined)
      .then((res) => {
        if (!mountedRef.current || requestIdRef.current !== requestId) return;
        if (Array.isArray(res)) {
          hasLoadedRef.current = true;
          setDiscoveredProviders(res as AvailableModelsResponse);
        }
        setIsLoadingModels(false);
      })
      .catch((err: unknown) => {
        if (!mountedRef.current || requestIdRef.current !== requestId) return;
        console.warn(`[DraftStudio] ${AVAILABLE_MODELS_METHOD} failed:`, err);
        setModelsError(MODELS_LOAD_ERROR_MESSAGE);
        setIsLoadingModels(false);
      });
  }, []);

  const ensureLoaded = useCallback(() => {
    if (!hasLoadedRef.current) loadModels(false);
  }, [loadModels]);

  useSafeRealtime(MODELS_UPDATED_EVENT, (payload) => {
    if (!mountedRef.current) return;
    if (Array.isArray(payload)) {
      requestIdRef.current++;
      hasLoadedRef.current = true;
      setDiscoveredProviders(payload as AvailableModelsResponse);
      setIsLoadingModels(false);
      setModelsError(null);
    }
    onRealtimeUpdateRef.current?.();
  });

  useEffect(() => {
    mountedRef.current = true;
    if (!lazy) loadModels(false);
    return () => {
      mountedRef.current = false;
      requestIdRef.current++;
    };
  }, [lazy, loadModels]);

  const providerOptions = useMemo(
    () => buildProviderOptions(discoveredProviders, { providerId: composerProviderId, familyId: composerFamilyId }),
    [composerFamilyId, composerProviderId, discoveredProviders]
  );

  return { providerOptions, isLoadingModels, modelsError, loadModels, ensureLoaded };
}
