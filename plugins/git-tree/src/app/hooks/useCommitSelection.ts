import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  CodeReviewRecord,
  FileBlame,
  GitCommitComparison,
  GitCommitDetails,
  GitFileChange,
  GitFileContent,
  GitFileDiff
} from '../../server/types.js';
import { UNCOMMITTED_COMMIT_HASH } from '../../server/types.js';
import type { Notifier } from './useNotifier.js';
import type { RepoCall } from './useRepoGraph.js';

export type CommitSelection = ReturnType<typeof useCommitSelection>;

/**
 * The selected commit, or the pair being compared, with its files, open diff, and code review.
 * Changing the selection loads the new commit and opens its first file. Uncommitted changes are also
 * refreshed whenever `graphVersion` changes identity, which happens each time the graph is loaded.
 */
export function useCommitSelection(
  callRepo: RepoCall,
  notifier: Notifier,
  graphVersion: unknown
) {
  const [selectedHash, setSelectedHash] = useState<string | null>(null);
  const [compareWithHash, setCompareWithHash] = useState<string | null>(null);
  const [details, setDetails] = useState<GitCommitDetails | null>(null);
  const [comparison, setComparison] = useState<GitCommitComparison | null>(null);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [codeReview, setCodeReview] = useState<CodeReviewRecord | null>(null);
  const [selectedFilePath, setSelectedFilePath] = useState<string | null>(null);
  // For uncommitted changes, which side of the file is open; it can have both.
  const [selectedFileStaged, setSelectedFileStaged] = useState<boolean | undefined>(undefined);
  const [fileDiff, setFileDiff] = useState<GitFileDiff | null>(null);
  const [loadingDiff, setLoadingDiff] = useState(false);
  const [fileContent, setFileContent] = useState<GitFileContent | null>(null);
  const [loadingContent, setLoadingContent] = useState(false);
  // Responses can arrive out of order; only the newest request of each kind may update state.
  const diffRequestRef = useRef(0);
  const contentRequestRef = useRef(0);
  /** The file to open once the selected commit has loaded, instead of its first one. */
  const preferredFileRef = useRef<string | null>(null);
  const shownRef = useRef<{ callRepo: RepoCall; selection: string } | null>(null);

  /** The commit whose files are shown, and what they are compared with (null: its parent). */
  const toHash = compareWithHash ?? selectedHash;
  const fromHash = compareWithHash ? selectedHash : null;

  const loadFileContent = async (
    filePath: string,
    staged = selectedFileStaged,
    { quiet = false } = {}
  ) => {
    if (!toHash) return;
    const requestId = ++contentRequestRef.current;
    const isStale = () => requestId !== contentRequestRef.current;
    if (!quiet) setLoadingContent(true);
    await notifier.attempt(async () => {
      const content = await callRepo<GitFileContent>('getFileContent', {
        commitHash: toHash,
        filePath,
        staged
      });
      if (!isStale()) setFileContent(content);
    }, isStale);
    if (!isStale()) setLoadingContent(false);
  };

  /** Opens a file. With `quiet`, what is on screen stays there until the new version arrives. */
  const selectFile = async (file: GitFileChange, { quiet = false } = {}) => {
    if (!toHash) return;
    const requestId = ++diffRequestRef.current;
    const isStale = () => requestId !== diffRequestRef.current;
    setSelectedFilePath(file.newPath);
    setSelectedFileStaged(file.staged);
    if (!quiet) {
      setLoadingDiff(true);
      setFileContent(null);
    }
    void loadFileContent(file.newPath, file.staged, { quiet });
    await notifier.attempt(async () => {
      const diff = await callRepo<GitFileDiff>('getFileDiff', {
        commitHash: toHash,
        fromHash: fromHash ?? undefined,
        filePath: file.newPath,
        oldPath: file.oldPath !== file.newPath ? file.oldPath : undefined,
        staged: file.staged
      });
      if (!isStale()) setFileDiff(diff);
    }, isStale);
    if (!isStale()) setLoadingDiff(false);
  };

  /** Loads the selection and returns its files. */
  const loadSelection = async (isCancelled: () => boolean): Promise<GitFileChange[]> => {
    if (fromHash && fromHash !== toHash) {
      const res = await callRepo<{
        comparison: GitCommitComparison;
        codeReview: CodeReviewRecord | null;
      }>('compareCommits', { fromHash, toHash });
      if (isCancelled()) return [];
      setComparison(res.comparison);
      setDetails(null);
      setCodeReview(res.codeReview);
      return res.comparison.fileChanges;
    }
    const res = await callRepo<{
      details: GitCommitDetails;
      codeReview: CodeReviewRecord | null;
    }>('getCommitDetails', { commitHash: selectedHash });
    if (isCancelled()) return [];
    setDetails(res.details);
    setComparison(null);
    setCodeReview(res.codeReview);
    return res.details.fileChanges;
  };

  const showsWorkingTree =
    selectedHash === UNCOMMITTED_COMMIT_HASH || compareWithHash === UNCOMMITTED_COMMIT_HASH;

  useEffect(() => {
    const target = { callRepo, selection: `${selectedHash}..${compareWithHash}` };
    const isRefresh =
      shownRef.current?.callRepo === callRepo && shownRef.current.selection === target.selection;
    shownRef.current = target;
    if (!isRefresh) {
      // Invalidate file requests that belong to the previous selection.
      diffRequestRef.current += 1;
      contentRequestRef.current += 1;
      setLoadingDiff(false);
      setLoadingContent(false);
      setSelectedFilePath(null);
      setSelectedFileStaged(undefined);
      setFileDiff(null);
      setFileContent(null);
    }
    if (!selectedHash) {
      setDetails(null);
      setComparison(null);
      setCodeReview(null);
      return;
    }

    let cancelled = false;
    const isCancelled = () => cancelled;
    // A refresh keeps the current files on screen until the new ones arrive.
    if (!isRefresh) setLoadingDetails(true);
    void notifier
      .attempt(async () => {
        const files = await loadSelection(isCancelled);
        if (cancelled) return;
        const preferred = files.find((f) => f.newPath === preferredFileRef.current);
        preferredFileRef.current = null;
        // Keep the open file, on its other side if it has just been staged or unstaged.
        const sameFile = files.filter((f) => isRefresh && f.newPath === selectedFilePath);
        const sameSide = sameFile.find((f) => f.staged === selectedFileStaged);
        const file = preferred ?? sameSide ?? sameFile[0] ?? files[0];
        if (file) void selectFile(file, { quiet: file === sameSide });
        // The changes that were shown have been committed or discarded.
        else if (isRefresh) select(null);
      }, isCancelled)
      .then(() => {
        if (!cancelled) setLoadingDetails(false);
      });
    return () => {
      cancelled = true;
    };
    // `callRepo` changes with the project and repository, which also makes the selection stale.
  }, [callRepo, selectedHash, compareWithHash, showsWorkingTree ? graphVersion : null]);

  const reviewCall = async (
    method: string,
    args: Record<string, unknown>,
    onDone: (review: CodeReviewRecord) => void
  ) => {
    if (!selectedHash) return;
    await notifier.attempt(async () =>
      onDone(await callRepo<CodeReviewRecord>(method, { fromHash, toHash, ...args }))
    );
  };

  /** Shows one commit; null closes the details. */
  const select = useCallback((hash: string | null) => {
    preferredFileRef.current = null;
    setSelectedHash(hash);
    setCompareWithHash(null);
  }, []);

  /** Shows one commit with the given file open. */
  const openFile = (hash: string, filePath: string) => {
    const isShown = hash === selectedHash && !compareWithHash && details?.hash === hash;
    const file = isShown ? details.fileChanges.find((f) => f.newPath === filePath) : undefined;
    if (file) {
      void selectFile(file);
      return;
    }
    select(hash);
    preferredFileRef.current = filePath;
  };

  /** Its identity changes with the commit, which tells the blame view to start over. */
  const loadBlame = useCallback(
    (filePath: string) => callRepo<FileBlame>('getBlame', { commitHash: toHash, filePath }),
    [callRepo, toHash]
  );

  return {
    selectedHash,
    compareWithHash,
    fromHash,
    toHash,
    details,
    comparison,
    loadingDetails,
    codeReview,
    selectedFilePath,
    selectedFileStaged,
    fileDiff,
    loadingDiff,
    fileContent,
    loadingContent,
    select,
    openFile,
    loadBlame,
    /** Moves the selection but keeps an active comparison. */
    moveTo: setSelectedHash,
    /** A plain click selects or deselects; a click with Ctrl/Cmd compares with the selection. */
    click: (hash: string, withModifier: boolean) => {
      if (withModifier && selectedHash && selectedHash !== hash) setCompareWithHash(hash);
      else select(selectedHash === hash && !compareWithHash ? null : hash);
    },
    selectFile,
    loadFileContent,
    startReview: () => reviewCall('codeReviewStart', {}, setCodeReview),
    toggleReviewedFile: (filePath: string, reviewed: boolean) =>
      reviewCall('codeReviewToggleFile', { filePath, reviewed }, setCodeReview),
    endReview: () => reviewCall('codeReviewEnd', {}, () => setCodeReview(null))
  };
}
