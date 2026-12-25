import { useCallback, useEffect, useRef, useState } from 'react';
import { useRealtime, useRpc } from '@zana-ai/zcc-plugin-sdk/app';
import type {
  DiscoveredRepo,
  GitCommitNode,
  GitGraphGlobalSettings,
  LoadGraphDataResult
} from '../../server/types.js';
import { MAX_GRAPH_COMMITS } from '../../server/types.js';
import { DEFAULT_GLOBAL_SETTINGS, DEFAULT_REPO_SETTINGS } from '../../shared/settings.js';
import { errorText } from './useNotifier.js';

/** Calls an RPC method for the selected repository. */
export type RepoCall = <T>(method: string, args?: Record<string, unknown>) => Promise<T>;

/** A shared value, so an empty graph does not look like a change on every render. */
const NO_COMMITS: GitCommitNode[] = [];

interface LoadTarget {
  projectId?: string;
  relPath?: string;
  maxCommits?: number;
  /** Keeps the current graph, without a loading state or an error, until the new one arrives. */
  quiet?: boolean;
}

export type RepoGraph = ReturnType<typeof useRepoGraph>;

/**
 * Loads the project's repositories and the selected one's graph, and keeps it current when the
 * repository changes. Responses can arrive out of order; only the newest request takes effect.
 */
export function useRepoGraph(projectId: string) {
  const rpc = useRpc();
  const [repos, setRepos] = useState<DiscoveredRepo[]>([]);
  const [relPath, setRelPath] = useState('');
  const [graph, setGraph] = useState<LoadGraphDataResult | null>(null);
  // Undefined until "Load more" is used, so the server applies the user's initial-commits setting.
  const [maxCommits, setMaxCommits] = useState<number | undefined>(undefined);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const requestRef = useRef(0);
  // Sent with mutations and echoed in change events, so this tab can skip events it caused itself.
  const originRef = useRef(`tab-${Math.random().toString(36).slice(2)}`);

  const load = useCallback(
    async (target: LoadTarget = {}) => {
      const activeProjectId = target.projectId ?? projectId;
      if (!activeProjectId) {
        setLoading(false);
        return;
      }
      const requestId = ++requestRef.current;
      const isStale = () => requestId !== requestRef.current;
      if (!target.quiet) {
        setLoading(true);
        setLoadError(null);
      }
      try {
        const found = (await rpc.call('discoverRepos', { projectId: activeProjectId })) as
          | DiscoveredRepo[]
          | { repos?: DiscoveredRepo[] };
        if (isStale()) return;
        const discovered = Array.isArray(found) ? found : (found?.repos ?? []);
        setRepos(discovered);
        if (discovered.length === 0) {
          setGraph(null);
          return;
        }
        const isStillThere = discovered.some((repo) => repo.relPath === relPath);
        const nextRelPath = target.relPath ?? (isStillThere ? relPath : discovered[0].relPath);
        setRelPath(nextRelPath);
        const data = (await rpc.call('loadGraph', {
          projectId: activeProjectId,
          subRepoRelPath: nextRelPath,
          maxCommits: target.maxCommits ?? maxCommits
        })) as LoadGraphDataResult;
        if (isStale()) return;
        setGraph(data);
        setLoadError(null);
      } catch (err) {
        if (target.quiet) throw err;
        if (!isStale()) setLoadError(errorText(err));
      } finally {
        if (!isStale()) setLoading(false);
      }
    },
    [projectId, rpc, relPath, maxCommits]
  );

  const reload = useCallback(() => load({ relPath }), [load, relPath]);

  useEffect(() => {
    void load();
    // Only a project change starts over; other changes load through the functions returned below.
  }, [projectId]);

  useRealtime('git-tree:changed', (payload: unknown) => {
    const event = payload as { projectId?: string; origin?: string } | null;
    // This tab already reloads after its own mutations.
    if (event?.origin && event.origin === originRef.current) return;
    if (!event?.projectId || event.projectId === projectId) void reload();
  });

  // Its identity changes only with the repository, so effects can depend on it to reload.
  const rpcRef = useRef(rpc);
  rpcRef.current = rpc;
  const callRepo = useCallback<RepoCall>(
    async <T>(method: string, args: Record<string, unknown> = {}) =>
      (await rpcRef.current.call(method, { projectId, subRepoRelPath: relPath, ...args })) as T,
    [projectId, relPath]
  );

  const globalSettings = graph?.globalSettings ?? DEFAULT_GLOBAL_SETTINGS;
  const loadedLimit = maxCommits ?? globalSettings.initialLoadCommits;
  const pageSize = globalSettings.loadMoreCommits || DEFAULT_GLOBAL_SETTINGS.loadMoreCommits;

  return {
    projectId,
    repos,
    relPath,
    graph,
    commits: graph?.commits ?? NO_COMMITS,
    globalSettings,
    repoSettings: graph?.repoSettings ?? DEFAULT_REPO_SETTINGS,
    loading,
    loadError,
    origin: originRef.current,
    callRepo,
    reload,
    /** Reloads in the background. Unlike the other functions, it throws when loading fails. */
    reloadQuietly: () => load({ relPath, quiet: true }),
    /** Loads another project, choosing its first repository. */
    loadProject: (nextProjectId: string) => load({ projectId: nextProjectId }),
    selectRepo: (nextRelPath: string) => {
      setRelPath(nextRelPath);
      return load({ relPath: nextRelPath });
    },
    /** Looks for repositories again, for example after creating one. */
    rediscover: () => load(),
    canLoadMore: Boolean(graph?.hasMore) && loadedLimit < MAX_GRAPH_COMMITS,
    pageSize,
    loadMore: () => {
      const next = Math.min(MAX_GRAPH_COMMITS, loadedLimit + pageSize);
      setMaxCommits(next);
      return load({ relPath, maxCommits: next });
    },
    /** Shows changed settings at once, without reloading the graph. */
    applyGlobalSettings: useCallback((patch: Partial<GitGraphGlobalSettings>) => {
      setGraph(
        (prev) => prev && { ...prev, globalSettings: { ...prev.globalSettings, ...patch } }
      );
    }, [])
  };
}
