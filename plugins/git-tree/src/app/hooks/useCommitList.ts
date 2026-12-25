import { useEffect, useRef, useState } from 'react';
import type {
  CommitSearchField,
  CommitSearchResult,
  FileHistory,
  GitCommitNode
} from '../../server/types.js';
import { SETTING_LIMITS } from '../../shared/settings.js';
import { errorText } from './useNotifier.js';
import type { RepoCall } from './useRepoGraph.js';

const PAGE_SIZE = 100;

/** What the list shows. A search with an empty query has not been run yet. */
export type CommitListRequest =
  | { kind: 'search'; query: string; field: CommitSearchField }
  | { kind: 'history'; filePath: string; commitHash: string };

export interface CommitListItem {
  commit: GitCommitNode;
  /** The file to open with the commit, under the name it had then. */
  filePath?: string;
  /** Set when the commit renamed the file. */
  renamedFrom?: string;
}

export type CommitList = ReturnType<typeof useCommitList>;

async function loadItems(
  callRepo: RepoCall,
  request: CommitListRequest,
  maxCommits: number
): Promise<{ items: CommitListItem[]; hasMore: boolean }> {
  if (request.kind === 'search') {
    const { query, field } = request;
    if (!query.trim()) return { items: [], hasMore: false };
    const res = await callRepo<CommitSearchResult>('searchCommits', { query, field, maxCommits });
    return { items: res.commits.map((commit) => ({ commit })), hasMore: res.hasMore };
  }
  const { filePath, commitHash } = request;
  const res = await callRepo<FileHistory>('getFileHistory', { filePath, commitHash, maxCommits });
  return {
    items: res.entries.map((entry) => ({
      commit: entry.commit,
      filePath: entry.filePath,
      renamedFrom: entry.oldPath !== entry.filePath ? entry.oldPath : undefined
    })),
    hasMore: res.hasMore
  };
}

/** Commits found by a search or in a file's history. Closes when the repository changes. */
export function useCommitList(callRepo: RepoCall) {
  const [request, setRequest] = useState<CommitListRequest | null>(null);
  const [items, setItems] = useState<CommitListItem[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requestIdRef = useRef(0);

  const load = async (next: CommitListRequest, maxCommits: number) => {
    const requestId = ++requestIdRef.current;
    const isStale = () => requestId !== requestIdRef.current;
    setLoading(true);
    setError(null);
    try {
      const result = await loadItems(callRepo, next, maxCommits);
      if (isStale()) return;
      setItems(result.items);
      setHasMore(result.hasMore && maxCommits < SETTING_LIMITS.listedCommits.max);
    } catch (err) {
      if (!isStale()) setError(errorText(err));
    } finally {
      if (!isStale()) setLoading(false);
    }
  };

  const close = () => {
    requestIdRef.current += 1;
    setRequest(null);
    setItems([]);
    setHasMore(false);
    setLoading(false);
    setError(null);
  };
  useEffect(close, [callRepo]);

  return {
    request,
    items,
    hasMore,
    loading,
    error,
    close,
    open: (next: CommitListRequest) => {
      setRequest(next);
      setItems([]);
      setHasMore(false);
      void load(next, PAGE_SIZE);
    },
    loadMore: () => {
      if (request) {
        void load(request, Math.min(SETTING_LIMITS.listedCommits.max, items.length + PAGE_SIZE));
      }
    }
  };
}
