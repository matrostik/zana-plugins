import type { GitOperation } from '../shared/git-action.js';

export const UNCOMMITTED_COMMIT_HASH = '*';

/** Upper bound on commits loaded into one graph, whatever the caller asks for. */
export const MAX_GRAPH_COMMITS = 2000;

/** The remote branch that a local branch follows, compared as of the last fetch. */
export interface BranchUpstream {
  /** For example `origin/main`. */
  name: string;
  /** Commits that are only on the local branch. */
  ahead: number;
  /** Commits that are only on the upstream. */
  behind: number;
  /** The upstream was deleted, so there is nothing to compare with. */
  gone: boolean;
}

export type GitRefType = 'head' | 'remote' | 'tag' | 'stash';

export interface GitRefBadge {
  type: GitRefType;
  name: string;
  remote?: string;
  isHead?: boolean;
  /** For local branches that follow a remote branch. */
  upstream?: BranchUpstream;
  /** For stashes, e.g. stash@{0} */
  selector?: string;
}

export interface GitCommitNode {
  hash: string;
  abbreviatedHash: string;
  parents: string[];
  authorName: string;
  authorEmail: string;
  authorDate: number;
  committerName: string;
  committerEmail: string;
  commitDate: number;
  subject: string;
  refs: GitRefBadge[];
  isHead?: boolean;
  isStash?: boolean;
  isUncommitted?: boolean;
  stashSelector?: string;
}

export type FileChangeStatus = 'A' | 'M' | 'D' | 'R' | 'C' | 'U';

export interface GitFileChange {
  oldPath: string;
  newPath: string;
  status: FileChangeStatus;
  additions: number | null;
  deletions: number | null;
  staged?: boolean;
  untracked?: boolean;
  /** Has an unresolved merge conflict. */
  conflicted?: boolean;
}

export interface GitSignatureInfo {
  status: 'G' | 'B' | 'U' | 'X' | 'Y' | 'R' | 'E' | 'N';
  signer?: string;
  keyId?: string;
  label: string;
}

export interface GitCommitDetails {
  hash: string;
  abbreviatedHash: string;
  parents: string[];
  authorName: string;
  authorEmail: string;
  authorDate: number;
  committerName: string;
  committerEmail: string;
  commitDate: number;
  subject: string;
  body: string;
  signature?: GitSignatureInfo;
  fileChanges: GitFileChange[];
}

export interface GitCommitComparison {
  fromHash: string;
  toHash: string;
  fileChanges: GitFileChange[];
}

export interface DiffLine {
  type: 'context' | 'add' | 'del' | 'meta';
  oldLineNumber: number | null;
  newLineNumber: number | null;
  content: string;
}

export interface DiffHunk {
  header: string;
  oldStart: number;
  oldLines: number;
  newStart: number;
  newLines: number;
  lines: DiffLine[];
}

export interface GitFileDiff {
  filePath: string;
  oldPath?: string;
  commitHash: string;
  fromHash?: string;
  isBinary: boolean;
  rawDiff: string;
  hunks: DiffHunk[];
}

export interface GitFileContent {
  filePath: string;
  commitHash: string;
  content: string;
  isBinary: boolean;
}

/** A commit in a file's history, with the name the file had then. */
export interface FileHistoryEntry {
  commit: GitCommitNode;
  filePath: string;
  /** Differs from `filePath` when this commit renamed the file. */
  oldPath: string;
  status: FileChangeStatus;
}

export interface FileHistory {
  entries: FileHistoryEntry[];
  hasMore: boolean;
}

/** Neighbouring lines that were last changed by the same commit. */
export interface BlameRange {
  /** Null for lines that are not committed yet. */
  commit: {
    hash: string;
    abbreviatedHash: string;
    authorName: string;
    authorDate: number;
    subject: string;
  } | null;
  /** The name the file had in that commit. */
  filePath: string;
  startLine: number;
  lines: string[];
}

export interface FileBlame {
  isBinary: boolean;
  ranges: BlameRange[];
}

export type CommitSearchField = 'message' | 'code';

export interface CommitSearchResult {
  commits: GitCommitNode[];
  hasMore: boolean;
}

export interface DiscoveredRepo {
  /** Relative path from project root ('' for project root itself) */
  relPath: string;
  label: string;
  currentBranch: string | null;
  headHash: string | null;
  isWorktree: boolean;
}

export interface GitRemoteInfo {
  name: string;
  fetchUrl: string;
  pushUrl: string;
}

export interface GitTagDetails {
  name: string;
  hash: string;
  isAnnotated: boolean;
  taggerName?: string;
  taggerEmail?: string;
  taggerDate?: number;
  message?: string;
}

export type CommitOrder = 'date' | 'author-date' | 'topo';
export type GraphStyle = 'rounded' | 'angular';
export type CommitDetailsLocation = 'docked' | 'inline';
export type FileViewType = 'tree' | 'list';
export type DiffViewMode = 'unified' | 'split';

export interface IssueLinkingRule {
  id: string;
  pattern: string;
  urlTemplate: string;
}

export type PullRequestProviderKind = 'github' | 'gitlab' | 'bitbucket' | 'custom';

export interface PullRequestConfig {
  provider: PullRequestProviderKind;
  remoteName: string;
  targetBranch: string;
  customUrlTemplate?: string;
}

export interface RepoSettings {
  selectedBranches: string[];
  showRemoteBranches: boolean;
  showStashes: boolean;
  showTags: boolean;
  showUncommittedChanges: boolean;
  showUntrackedFiles: boolean;
  onlyFollowFirstParent: boolean;
  commitOrdering: CommitOrder;
  issueLinkingRules: IssueLinkingRule[];
  pullRequestConfig: PullRequestConfig;
}

export interface GitGraphGlobalSettings {
  graphStyle: GraphStyle;
  initialLoadCommits: number;
  loadMoreCommits: number;
  muteNonAncestors: boolean;
  muteMergeCommits: boolean;
  commitDetailsLocation: CommitDetailsLocation;
  fileViewType: FileViewType;
  compactFolders: boolean;
  diffViewMode: DiffViewMode;
  maxDepthOfRepoSearch: number;
  dateType: 'author' | 'commit';
  dateFormat: 'relative' | 'iso' | 'datetime';
  fetchAndPrune: boolean;
  fetchAndPruneTags: boolean;
  signCommits: boolean;
  signTags: boolean;
  useMailmap: boolean;
  autoRefresh: boolean;
  graphColors: string[];
  columnWidths?: GitGraphColumnWidths;
}

export interface GitGraphColumnWidths {
  description?: number;
  date: number;
  author: number;
  commit: number;
}

export interface CodeReviewRecord {
  key: string;
  projectId: string;
  subRepoRelPath: string;
  fromHash: string | null;
  toHash: string;
  reviewedFiles: string[];
  startedAt: number;
  lastActiveAt: number;
}

/** A stopped operation, or conflicts left by a command that has nothing to continue (kind null). */
export interface OperationState {
  kind: GitOperation | null;
  conflictedFiles: string[];
}

export interface LoadGraphDataResult {
  repo: DiscoveredRepo;
  commits: GitCommitNode[];
  hasMore: boolean;
  branches: string[];
  remoteBranches: string[];
  tags: string[];
  stashes: Array<{ selector: string; hash: string; subject: string; baseHash: string }>;
  headHash: string | null;
  currentBranch: string | null;
  currentUpstream: BranchUpstream | null;
  uncommittedCount: number;
  operation: OperationState | null;
  /** Compare with `getFingerprint` to see whether this is out of date. Null when unavailable. */
  fingerprint: string | null;
  remotes: GitRemoteInfo[];
  repoSettings: RepoSettings;
  globalSettings: GitGraphGlobalSettings;
}
