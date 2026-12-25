import { useEffect, useRef } from 'react';
import { errorText } from './useNotifier.js';
import type { RepoGraph } from './useRepoGraph.js';

export const AUTO_REFRESH_INTERVAL_MS = 5_000;
/** Waits this many times longer than a check took, so a slow repository is not kept busy. */
const BACKOFF_FACTOR = 10;

/**
 * Reloads the graph when the repository was changed outside this tab, for example in a terminal.
 * Checks regularly while the window is visible, and at once when the user returns to it.
 */
export function useAutoRefresh(repoGraph: RepoGraph): void {
  const { callRepo, graph, loading, globalSettings } = repoGraph;
  const enabled = globalSettings.autoRefresh && !loading && Boolean(graph?.fingerprint);
  // Read when a check finishes, so a newer graph is not compared with an older answer.
  const latestRef = useRef(repoGraph);
  latestRef.current = repoGraph;

  useEffect(() => {
    if (!enabled) return;
    let stopped = false;
    let checking = false;
    let failed = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const check = async () => {
      // A hidden window is checked when it becomes visible again.
      if (stopped || checking || document.hidden) return;
      checking = true;
      clearTimeout(timer);
      const startedAt = Date.now();
      try {
        const { fingerprint } = await callRepo<{ fingerprint: string | null }>('getFingerprint');
        const shown = latestRef.current.graph?.fingerprint;
        if (!stopped && fingerprint && fingerprint !== shown) {
          await latestRef.current.reloadQuietly();
        }
        failed = false;
      } catch (err) {
        // Not worth a banner: the graph on screen is still valid. Log only the first of a series.
        if (!failed) console.warn(`Git Tree could not check for changes: ${errorText(err)}`);
        failed = true;
      }
      checking = false;
      if (stopped) return;
      const elapsed = Date.now() - startedAt;
      timer = setTimeout(check, Math.max(AUTO_REFRESH_INTERVAL_MS, elapsed * BACKOFF_FACTOR));
    };

    const checkNow = () => void check();
    timer = setTimeout(check, AUTO_REFRESH_INTERVAL_MS);
    window.addEventListener('focus', checkNow);
    document.addEventListener('visibilitychange', checkNow);
    return () => {
      stopped = true;
      clearTimeout(timer);
      window.removeEventListener('focus', checkNow);
      document.removeEventListener('visibilitychange', checkNow);
    };
  }, [enabled, callRepo]);
}
