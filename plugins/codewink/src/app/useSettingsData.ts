import { useCallback, useEffect, useRef, useState } from 'react';
import { useRealtime } from '@zana-ai/zcc-plugin-sdk/app';
import type { ModelChoice } from '../server/types.ts';
import { errorText } from './format.ts';
import type { ConfigSnapshot, Rpc } from './types.ts';

/**
 * Loads the settings page data.
 *
 * The full `config` waits on GitHub lookups, so the saved review models are also read on their
 * own through the quick `reviewModels` call. `models` is the single authoritative list: a save
 * updates it from the `setModels` response, and a `config` response whose request started before
 * that save is not allowed to overwrite it with the older list.
 */
export function useSettingsData(rpc: Rpc, initialModels?: ModelChoice[]) {
  const [config, setConfig] = useState<ConfigSnapshot | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fetchedModels, setFetchedModels] = useState<ModelChoice[] | undefined>(undefined);
  const saveVersion = useRef(0);

  const loadConfig = useCallback(() => {
    const startedAtVersion = saveVersion.current;
    rpc
      .call('config')
      .then((value) => {
        const next = value as ConfigSnapshot;
        setConfig(next);
        setError(null);
        if (startedAtVersion === saveVersion.current) setFetchedModels(next.models);
      })
      .catch((cause) => setError(errorText(cause)));
  }, [rpc]);

  useEffect(loadConfig, [loadConfig]);
  useRealtime('codewink:changed', loadConfig);

  useEffect(() => {
    if (initialModels !== undefined) return;
    const startedAtVersion = saveVersion.current;
    let cancelled = false;
    rpc
      .call('reviewModels')
      .then((value) => {
        if (cancelled || !Array.isArray(value) || startedAtVersion !== saveVersion.current) return;
        setFetchedModels((current) => current ?? (value as ModelChoice[]));
      })
      .catch(() => { /* The config load reports errors; the models then come from it. */ });
    return () => { cancelled = true; };
  }, [rpc, initialModels]);

  const onModelsSaved = useCallback((saved: ModelChoice[]) => {
    saveVersion.current++;
    setFetchedModels(saved);
  }, []);

  const retry = useCallback(() => {
    setError(null);
    loadConfig();
  }, [loadConfig]);

  return {
    config,
    error,
    clearError: () => setError(null),
    retry,
    loadConfig,
    // Saved or freshly loaded models win; initialModels only covers the time before the first load.
    models: fetchedModels ?? initialModels,
    onModelsSaved
  };
}
