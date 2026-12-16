import { useCallback, useEffect, useRef, useState } from 'react';
import { useRealtime } from '@zana-ai/zcc-plugin-sdk/app';
import { errorText } from './format.ts';
import type { Rpc } from './types.ts';

export interface CachedRpcListOptions<T> {
  rpc: Rpc;
  method: string;
  /** Extra RPC arguments; `refresh: true` is added for forced refreshes. */
  args?: Record<string, unknown>;
  readCache: () => T[] | null;
  writeCache: (value: T[]) => void;
  /** Realtime event that triggers a background (non-forced) reload. */
  reloadEvent: string;
}

/**
 * Loads a list over RPC with an in-memory cache, forced refresh and realtime reloads.
 *
 * Invariant: a background reload never supersedes an in-flight forced refresh. The
 * refresh result is at least as fresh, and dropping it would leave the UI on a
 * stale-while-revalidate snapshot (the server does not broadcast foreground refreshes).
 */
export function useCachedRpcList<T>({ rpc, method, args, readCache, writeCache, reloadEvent }: CachedRpcListOptions<T>) {
  const [items, setItems] = useState<T[] | null>(readCache);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  // Pending from the first render when nothing is cached, so no 'not loaded' state flashes first.
  const [loading, setLoading] = useState(() => readCache() === null);
  const seqRef = useRef(0);
  const refreshInFlightRef = useRef(false);
  // Callbacks and args live in refs so unmemoized callers do not restart loading every render;
  // only rpc, method and the serialized args (the cache scope) re-trigger the initial load.
  const latest = useRef({ args, readCache, writeCache });
  latest.current = { args, readCache, writeCache };
  const argsKey = JSON.stringify(args ?? null);

  const load = useCallback((refresh = false) => {
    if (!refresh && refreshInFlightRef.current) return;
    const seq = ++seqRef.current;
    refreshInFlightRef.current = refresh;
    const { args: currentArgs, readCache: read, writeCache: write } = latest.current;
    if (!refresh) setItems(read());
    setRefreshing(refresh);
    setLoading(true);
    setError(null);
    const callArgs = refresh ? { ...currentArgs, refresh: true } : currentArgs;
    const call = callArgs && Object.keys(callArgs).length ? rpc.call(method, callArgs) : rpc.call(method);
    call
      .then((value) => {
        if (seqRef.current !== seq) return;
        const list = value as T[];
        write(list);
        setItems(list);
      })
      .catch((cause) => {
        if (seqRef.current !== seq) return;
        setError(errorText(cause));
      })
      .finally(() => {
        if (seqRef.current !== seq) return;
        refreshInFlightRef.current = false;
        setRefreshing(false);
        setLoading(false);
      });
    // argsKey stands in for args: a new scope must reload even when the object identity is reused.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rpc, method, argsKey]);

  useEffect(() => {
    load(false);
    return () => {
      seqRef.current++;
      refreshInFlightRef.current = false;
    };
  }, [load]);

  useRealtime(reloadEvent, () => load(false));

  const clearError = useCallback(() => setError(null), []);

  return { items, error, loading, refreshing, refresh: () => load(true), clearError };
}
