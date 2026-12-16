import { useCallback, useEffect, useRef, useState } from 'react';
import { useRealtime } from '@zana-ai/zcc-plugin-sdk/app';
import type { ModelChoice } from '../server/types.ts';
import { errorText } from './format.ts';
import type { ConfigSnapshot, Rpc } from './types.ts';

type SaveVersion = { readonly current: number };

/**
 * Reads the saved review models through the quick `reviewModels` call, independently of the
 * GitHub-backed `config`, so the AI Model editor can open (and retry) while GitHub is slow or down.
 * `onLoaded` gets the list only if no save happened while the request was in flight.
 */
function useReviewModelsRead(rpc: Rpc, skip: boolean, saveVersion: SaveVersion, onLoaded: (models: ModelChoice[]) => void) {
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (skip) return;
    const startedAtVersion = saveVersion.current;
    let cancelled = false;
    setError(null);
    rpc
      .call('reviewModels')
      .then((value) => {
        if (cancelled || startedAtVersion !== saveVersion.current) return;
        if (!Array.isArray(value)) throw new Error('Saved models could not be read');
        onLoaded(value as ModelChoice[]);
      })
      .catch((cause) => {
        if (!cancelled) setError(errorText(cause));
      });
    return () => { cancelled = true; };
  }, [rpc, skip, saveVersion, onLoaded, attempt]);

  return { error: skip ? null : error, retry: () => setAttempt((value) => value + 1) };
}

/**
 * Loads the settings page data.
 *
 * `models` is the single authoritative list. A save updates it from the `setModels` response, and
 * a `config` or `reviewModels` response whose request started before that save cannot overwrite
 * it with the older list.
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

  const onModelsRead = useCallback((models: ModelChoice[]) => setFetchedModels((current) => current ?? models), []);
  const modelsRead = useReviewModelsRead(rpc, initialModels !== undefined || fetchedModels !== undefined, saveVersion, onModelsRead);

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
    modelsError: modelsRead.error,
    retryModels: modelsRead.retry,
    onModelsSaved
  };
}
