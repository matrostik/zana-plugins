import type { ZccPluginApi } from '@zana-ai/zcc-plugin-sdk/server';
import type { GitAction } from '../shared/git-action.js';
import {
  buildPullRequestUrl,
  executeGitAction,
  getTagDetails,
  type GitActionOutcome
} from './git-actions.js';
import {
  compareCommits,
  loadCommitDetails,
  loadFileContent,
  loadFileDiff
} from './git-details-diff.js';
import { loadFileBlame, loadFileHistory, searchCommits } from './file-history.js';
import { loadFingerprint } from './fingerprint.js';
import type { GitRunner } from './git-exec.js';
import { loadRepositoryGraph, parseGitRemotesOutput } from './git-log-parser.js';
import { loadOperationState } from './operation-state.js';
import {
  discoverProjectRepos,
  resolveConfinedRepoPath,
  type ProjectFsDeps
} from './project-repos.js';
import type { GitGraphStorage } from './storage.js';
import type {
  CommitSearchField,
  CommitSearchResult,
  DiscoveredRepo,
  FileBlame,
  FileHistory,
  GitCommitComparison,
  GitCommitDetails,
  GitFileContent,
  GitFileDiff,
  GitGraphGlobalSettings,
  GitRemoteInfo,
  GitTagDetails,
  OperationState,
  RepoSettings
} from './types.js';

export interface RepoSessionDeps {
  listProjects: ZccPluginApi['sdk']['projects']['list'];
  git: GitRunner;
  fs: ProjectFsDeps;
  storage: Pick<GitGraphStorage, 'getRepoSettings'>;
  readGlobalSettings: () => Promise<GitGraphGlobalSettings>;
}

export type RepositoryGraph = Awaited<ReturnType<typeof loadRepositoryGraph>>;

/** Any option left out comes from the repository's saved settings. */
export type GraphOptions = Partial<
  Omit<Parameters<typeof loadRepositoryGraph>[0], 'cwd' | 'git' | 'useMailmap'>
>;

export interface FileDiffRequest {
  commitHash: string;
  /** Compare against this commit instead of the parent of `commitHash`. */
  fromHash?: string;
  filePath: string;
  oldPath?: string;
  /** For uncommitted changes: only the staged (true) or unstaged (false) part. */
  staged?: boolean;
}

/**
 * One repository inside a registered project. Holding a session means the path has been checked to
 * lie inside the project, and its settings are loaded as they were when it was opened.
 */
export interface RepoSession {
  /** Identifies the repository in storage and change events; the path is normalized. */
  readonly location: { projectId: string; subRepoRelPath: string };
  readonly projectName: string;
  readonly repoRoot: string;
  readonly repoSettings: RepoSettings;
  readonly globalSettings: GitGraphGlobalSettings;

  /** Every repository in the same project, including this one. */
  siblingRepos(): Promise<DiscoveredRepo[]>;
  graph(options?: GraphOptions): Promise<RepositoryGraph>;
  details(commitHash: string, options?: { showUntrackedFiles?: boolean }): Promise<GitCommitDetails>;
  compare(fromHash: string, toHash: string): Promise<GitCommitComparison>;
  diff(request: FileDiffRequest): Promise<GitFileDiff>;
  content(commitHash: string, filePath: string, staged?: boolean): Promise<GitFileContent>;
  /** Commits that changed a file, newest first, following renames. */
  fileHistory(request: { commitHash: string; filePath: string; maxCommits: number }): Promise<FileHistory>;
  /** Which commit last changed each line; `lines` limits it to a range such as `10,40`. */
  blame(request: { commitHash: string; filePath: string; lines?: string }): Promise<FileBlame>;
  /** Searches every branch, remote branch and tag, not only the commits in the graph. */
  search(request: { query: string; field: CommitSearchField; maxCommits: number }): Promise<CommitSearchResult>;
  tag(tagName: string): Promise<GitTagDetails>;
  remotes(): Promise<GitRemoteInfo[]>;
  pullRequestUrl(sourceBranch: string): Promise<string | null>;
  operationState(): Promise<OperationState | null>;
  /** Changes when anything the graph shows does; null when it cannot be read. */
  fingerprint(): Promise<string | null>;
  run(action: GitAction): Promise<GitActionOutcome>;
}

export type OpenRepoSession = (target: {
  projectId: string;
  subRepoRelPath?: string;
}) => Promise<RepoSession>;

/** Returns the function that the RPC methods, the CLI, and the agent tool use to reach a repository. */
export function createRepoSessionOpener(deps: RepoSessionDeps): OpenRepoSession {
  const { git, fs, storage } = deps;

  return async function openRepoSession({ projectId, subRepoRelPath }) {
    const confined = await resolveConfinedRepoPath({
      projectId,
      subRepoRelPath,
      listProjects: deps.listProjects,
      fs
    });
    const location = { projectId: confined.project.id, subRepoRelPath: confined.subRepoRelPath };
    const [repoSettings, globalSettings] = await Promise.all([
      storage.getRepoSettings(location.projectId, location.subRepoRelPath),
      deps.readGlobalSettings()
    ]);
    const repo = { cwd: confined.canonicalRepoRoot, git };

    async function remotes(): Promise<GitRemoteInfo[]> {
      const res = await git({ cwd: repo.cwd, args: ['remote', '-v'], timeoutMs: 8_000 });
      return parseGitRemotesOutput(res.stdout);
    }

    return {
      location,
      projectName: confined.project.name,
      repoRoot: confined.canonicalRepoRoot,
      repoSettings,
      globalSettings,

      siblingRepos: () =>
        discoverProjectRepos({
          canonicalProjectRoot: confined.canonicalProjectRoot,
          maxDepth: globalSettings.maxDepthOfRepoSearch,
          git,
          fs
        }),
      graph: (options = {}) =>
        loadRepositoryGraph({
          ...repo,
          maxCommits: options.maxCommits ?? globalSettings.initialLoadCommits,
          selectedBranches: options.selectedBranches ?? repoSettings.selectedBranches,
          showRemoteBranches: options.showRemoteBranches ?? repoSettings.showRemoteBranches,
          showTags: options.showTags ?? repoSettings.showTags,
          showStashes: options.showStashes ?? repoSettings.showStashes,
          showUncommittedChanges:
            options.showUncommittedChanges ?? repoSettings.showUncommittedChanges,
          showUntrackedFiles: options.showUntrackedFiles ?? repoSettings.showUntrackedFiles,
          onlyFollowFirstParent:
            options.onlyFollowFirstParent ?? repoSettings.onlyFollowFirstParent,
          commitOrdering: options.commitOrdering ?? repoSettings.commitOrdering,
          useMailmap: globalSettings.useMailmap
        }),
      details: (commitHash, options) => loadCommitDetails({ ...repo, commitHash, ...options }),
      compare: (fromHash, toHash) => compareCommits({ ...repo, fromHash, toHash }),
      diff: (request) => loadFileDiff({ ...repo, ...request }),
      content: (commitHash, filePath, staged) =>
        loadFileContent({ ...repo, commitHash, filePath, staged }),
      fileHistory: (request) => loadFileHistory({ ...repo, ...request }),
      blame: (request) => loadFileBlame({ ...repo, ...request }),
      search: (request) => searchCommits({ ...repo, ...request }),
      tag: (tagName) => getTagDetails({ ...repo, tagName }),
      remotes,
      pullRequestUrl: async (sourceBranch) =>
        buildPullRequestUrl({
          sourceBranch,
          config: repoSettings.pullRequestConfig,
          remotes: await remotes()
        }),
      operationState: () => loadOperationState({ ...repo, exists: (path) => fs.exists(path) }),
      fingerprint: () =>
        loadFingerprint({
          ...repo,
          exists: (path) => fs.exists(path),
          showUncommittedChanges: repoSettings.showUncommittedChanges,
          showUntrackedFiles: repoSettings.showUntrackedFiles
        }),
      run: (action) => executeGitAction({ ...repo, action, signing: globalSettings })
    };
  };
}
