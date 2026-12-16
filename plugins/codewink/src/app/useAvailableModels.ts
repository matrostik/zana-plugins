import { useCallback } from 'react';
import { getCachedAvailableModels, MODELS_CATALOG_EVENT, setCachedAvailableModels } from './model-cache.ts';
import type { AvailableProvider, Rpc } from './types.ts';
import { useCachedRpcList } from './useCachedRpcList.ts';

export function useAvailableModels(rpc: Rpc) {
  const readCache = useCallback(() => getCachedAvailableModels(rpc), [rpc]);
  const writeCache = useCallback((list: AvailableProvider[]) => setCachedAvailableModels(rpc, list), [rpc]);
  const { items, error, loading, refreshing, refresh, clearError } = useCachedRpcList<AvailableProvider>({
    rpc,
    method: 'availableModels',
    readCache,
    writeCache,
    reloadEvent: MODELS_CATALOG_EVENT
  });
  return { providers: items, error, loading, refreshing, refresh, clearError };
}
