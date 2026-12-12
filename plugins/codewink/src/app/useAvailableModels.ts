import { useCallback, useEffect, useRef, useState } from 'react';
import { useRealtime } from '@zana-ai/zcc-plugin-sdk/app';
import { errorText } from './format.ts';
import { getCachedAvailableModels, MODELS_CATALOG_EVENT, setCachedAvailableModels } from './model-cache.ts';
import type { AvailableProvider, Rpc } from './types.ts';

export function useAvailableModels(rpc: Rpc) {
  const [providers, setProviders] = useState<AvailableProvider[] | null>(() => getCachedAvailableModels(rpc));
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const seqRef = useRef(0);

  const load = useCallback((refresh = false) => {
    const seq = ++seqRef.current;
    setRefreshing(refresh);
    setError(null);
    (refresh ? rpc.call('availableModels', { refresh: true }) : rpc.call('availableModels'))
      .then((value) => {
        if (seqRef.current !== seq) return;
        const list = value as AvailableProvider[];
        setCachedAvailableModels(rpc, list);
        setProviders(list);
        setError(null);
      })
      .catch((cause) => {
        if (seqRef.current !== seq) return;
        setError(errorText(cause));
      })
      .finally(() => {
        if (seqRef.current === seq) setRefreshing(false);
      });
  }, [rpc]);

  useEffect(() => {
    load(false);
    return () => {
      seqRef.current++;
    };
  }, [load]);

  useRealtime(MODELS_CATALOG_EVENT, () => load(false));

  return { providers, error, refreshing, refresh: () => load(true) };
}
