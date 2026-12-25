import { existsSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { ZccPluginApi } from '@zana-ai/zcc-plugin-sdk/server';
import { parseGitAction } from '../shared/git-action.js';
import { clamp, SETTING_LIMITS } from '../shared/settings.js';
import { buildCommitPrompt, buildConflictPrompt } from './commit-prompt.js';
import type { GlobalSettingsStore } from './global-settings.js';
import type { GraphOptions, OpenRepoSession, RepoSession } from './repo-session.js';
import { asBoolean, asRecord, asString, readPageSize } from './rpc-args.js';
import type { GitGraphStorage } from './storage.js';
import type {
  CommitOrder,
  GitGraphGlobalSettings,
  LoadGraphDataResult,
  RepoSettings
} from './types.js';

export const GIT_TREE_CHANGED_CHANNEL = 'git-tree:changed';
/** Channel name from before the plugin was renamed; kept for existing listeners. */
export const GIT_GRAPH_CHANGED_CHANNEL = 'git-graph:changed';

const COMMIT_ORDERS: readonly CommitOrder[] = ['date', 'topo', 'author-date'];
const REPO_CONFIG_FILE = '.git-tree.json';

interface RpcDeps {
  zcc: ZccPluginApi;
  openRepoSession: OpenRepoSession;
  storage: GitGraphStorage;
  globalSettings: GlobalSettingsStore;
}

type RpcArgs = Record<string, unknown>;

/** Connects the UI's RPC calls to a `RepoSession`. */
export function registerRpcMethods(deps: RpcDeps): void {
  const { zcc, openRepoSession } = deps;

  const method = (name: string, run: (args: RpcArgs) => Promise<unknown>) =>
    zcc.rpc.method(name, (rawArgs) => run(asRecord(rawArgs)));

  /** Registers a method that works on the repository named in its arguments. */
  const repoMethod = (
    name: string,
    run: (session: RepoSession, args: RpcArgs) => Promise<unknown>
  ) =>
    method(name, async (args) => {
      const session = await openRepoSession({
        projectId: asString(args, 'projectId'),
        subRepoRelPath: asString(args, 'subRepoRelPath')
      });
      return run(session, args);
    });

  const publishChange = (payload: Record<string, unknown>) => {
    zcc.realtime.publish(GIT_TREE_CHANGED_CHANNEL, payload);
    zcc.realtime.publish(GIT_GRAPH_CHANGED_CHANNEL, payload);
  };
  /** `origin` lets the tab that made the change ignore its own event. */
  const publishRepoChange = (session: RepoSession, args: RpcArgs, action: string) =>
    publishChange({ ...session.location, action, origin: asString(args, 'origin') || undefined });

  const registry = { ...deps, method, repoMethod, publishChange, publishRepoChange };
  registerReadMethods(registry);
  registerActionMethods(registry);
  registerReviewMethods(registry);
  registerSettingsMethods(registry);
  registerAgentMethods(registry);
}

interface RpcRegistry extends RpcDeps {
  method(name: string, run: (args: RpcArgs) => Promise<unknown>): void;
  repoMethod(
    name: string,
    run: (session: RepoSession, args: RpcArgs) => Promise<unknown>
  ): void;
  publishChange(payload: Record<string, unknown>): void;
  publishRepoChange(session: RepoSession, args: RpcArgs, action: string): void;
}

function readGraphOptions(args: RpcArgs): GraphOptions {
  const { maxCommits, selectedBranches, commitOrdering } = args;
  return {
    maxCommits:
      typeof maxCommits === 'number' && Number.isFinite(maxCommits)
        ? clamp(Math.floor(maxCommits), SETTING_LIMITS.initialLoadCommits)
        : undefined,
    selectedBranches: Array.isArray(selectedBranches) ? (selectedBranches as string[]) : undefined,
    showRemoteBranches: asBoolean(args, 'showRemoteBranches'),
    showTags: asBoolean(args, 'showTags'),
    showStashes: asBoolean(args, 'showStashes'),
    showUncommittedChanges: asBoolean(args, 'showUncommittedChanges'),
    showUntrackedFiles: asBoolean(args, 'showUntrackedFiles'),
    onlyFollowFirstParent: asBoolean(args, 'onlyFollowFirstParent'),
    commitOrdering: COMMIT_ORDERS.find((order) => order === commitOrdering)
  };
}

async function loadGraphData(session: RepoSession, args: RpcArgs): Promise<LoadGraphDataResult> {
  const { repoSettings, globalSettings, projectName } = session;
  const { subRepoRelPath } = session.location;
  // Read first: a change made while the graph loads must still be noticed afterwards.
  const fingerprint = globalSettings.autoRefresh ? await session.fingerprint() : null;
  const [{ missingBranches, ...graph }, operation] = await Promise.all([
    session.graph(readGraphOptions(args)),
    session.operationState()
  ]);
  return {
    repo: {
      relPath: subRepoRelPath,
      label: subRepoRelPath ? `${projectName} / ${subRepoRelPath}` : projectName,
      currentBranch: graph.currentBranch,
      headHash: graph.headHash,
      isWorktree: false
    },
    ...graph,
    operation,
    fingerprint,
    // Drop filters for deleted branches so the UI does not show a selection that has no effect.
    repoSettings: {
      ...repoSettings,
      selectedBranches: repoSettings.selectedBranches.filter((b) => !missingBranches.includes(b))
    },
    globalSettings
  };
}

function registerReadMethods({ zcc, storage, method, repoMethod }: RpcRegistry): void {
  method('listProjects', async () => {
    const list = await zcc.sdk.projects.list();
    return list.map((p) => ({ id: p.id, name: p.name, path: p.path }));
  });

  repoMethod('discoverRepos', async (session) => ({
    repos: await session.siblingRepos(),
    globalSettings: session.globalSettings
  }));

  repoMethod('loadGraph', loadGraphData);

  repoMethod('getFingerprint', async (session) => ({ fingerprint: await session.fingerprint() }));

  repoMethod('getCommitDetails', async (session, args) => {
    const commitHash = asString(args, 'commitHash');
    const details = await session.details(commitHash, {
      showUntrackedFiles: session.repoSettings.showUntrackedFiles
    });
    const codeReview = await storage.getCodeReview({
      ...session.location,
      fromHash: null,
      toHash: commitHash
    });
    return { details, codeReview };
  });

  repoMethod('compareCommits', async (session, args) => {
    const fromHash = asString(args, 'fromHash');
    const toHash = asString(args, 'toHash');
    const comparison = await session.compare(fromHash, toHash);
    const codeReview = await storage.getCodeReview({ ...session.location, fromHash, toHash });
    return { comparison, codeReview };
  });

  repoMethod('getFileDiff', (session, args) =>
    session.diff({
      commitHash: asString(args, 'commitHash'),
      fromHash: asString(args, 'fromHash') || undefined,
      filePath: asString(args, 'filePath'),
      oldPath: asString(args, 'oldPath') || undefined,
      staged: asBoolean(args, 'staged')
    })
  );

  repoMethod('getFileContent', (session, args) =>
    session.content(
      asString(args, 'commitHash'),
      asString(args, 'filePath'),
      asBoolean(args, 'staged')
    )
  );

  repoMethod('getFileHistory', (session, args) =>
    session.fileHistory({
      commitHash: asString(args, 'commitHash'),
      filePath: asString(args, 'filePath'),
      maxCommits: readPageSize(args.maxCommits)
    })
  );

  repoMethod('getBlame', (session, args) =>
    session.blame({
      commitHash: asString(args, 'commitHash'),
      filePath: asString(args, 'filePath')
    })
  );

  repoMethod('searchCommits', (session, args) =>
    session.search({
      query: asString(args, 'query'),
      field: args.field === 'code' ? 'code' : 'message',
      maxCommits: readPageSize(args.maxCommits)
    })
  );

  repoMethod('getTagDetails', (session, args) => session.tag(asString(args, 'tagName')));

  repoMethod('buildPullRequestUrl', async (session, args) => ({
    url: await session.pullRequestUrl(asString(args, 'sourceBranch'))
  }));
}

function registerActionMethods({ repoMethod, publishRepoChange }: RpcRegistry): void {
  repoMethod('runGitAction', async (session, args) => {
    const action = parseGitAction(args.action);
    const outcome = await session.run(action);
    // A failed action can still change the repository, for example by stopping on a conflict.
    publishRepoChange(session, args, action.kind);
    if (!outcome.ok) throw new Error(outcome.error ?? `Git action failed: ${action.kind}`);
    return outcome;
  });
}

function registerReviewMethods({ storage, method, repoMethod }: RpcRegistry): void {
  const reviewKey = (session: RepoSession, args: RpcArgs) => ({
    ...session.location,
    fromHash: asString(args, 'fromHash') || null,
    toHash: asString(args, 'toHash')
  });

  repoMethod('codeReviewStart', (session, args) =>
    storage.startCodeReview(reviewKey(session, args))
  );

  repoMethod('codeReviewToggleFile', (session, args) =>
    storage.setCodeReviewFileReviewed({
      ...reviewKey(session, args),
      filePath: asString(args, 'filePath'),
      reviewed: Boolean(args.reviewed)
    })
  );

  repoMethod('codeReviewEnd', async (session, args) => {
    await storage.endCodeReview(reviewKey(session, args));
    return { ok: true };
  });

  method('listCodeReviews', (args) => storage.listProjectCodeReviews(asString(args, 'projectId')));
}

function writeFileAtomically(targetFile: string, content: string): void {
  const tmp = `${targetFile}.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2)}.tmp`;
  try {
    writeFileSync(tmp, content, 'utf8');
    renameSync(tmp, targetFile);
  } catch (err) {
    try {
      if (existsSync(tmp)) unlinkSync(tmp);
    } catch {
      // The write error below is the one worth reporting.
    }
    throw err;
  }
}

function registerSettingsMethods(registry: RpcRegistry): void {
  const { storage, globalSettings, method, repoMethod } = registry;
  const readPatch = (args: RpcArgs) => asRecord(args.settings ?? args.patch);

  repoMethod('updateRepoSettings', async (session, args) => {
    const { projectId, subRepoRelPath } = session.location;
    const patch = readPatch(args) as Partial<RepoSettings>;
    const updated = await storage.saveRepoSettings(projectId, subRepoRelPath, patch);
    registry.publishRepoChange(session, args, 'updateRepoSettings');
    return updated;
  });

  method('updateGlobalSettings', async (args) => {
    const next = await globalSettings.update(readPatch(args) as Partial<GitGraphGlobalSettings>);
    registry.publishChange({ action: 'updateGlobalSettings' });
    return next;
  });

  repoMethod('exportRepoConfig', async (session) => {
    const filePath = join(session.repoRoot, REPO_CONFIG_FILE);
    writeFileAtomically(filePath, `${JSON.stringify(session.repoSettings, null, 2)}\n`);
    return { ok: true, path: REPO_CONFIG_FILE, filePath };
  });
}

function registerAgentMethods({ zcc, repoMethod }: RpcRegistry): void {
  const buildPrompt = async (session: RepoSession, args: RpcArgs) => {
    if (asString(args, 'topic') === 'conflicts') {
      return buildConflictPrompt(session.location, await session.operationState());
    }
    return buildCommitPrompt(session, {
      commitHash: asString(args, 'commitHash') || 'HEAD',
      fromHash: asString(args, 'fromHash') || undefined,
      filePath: asString(args, 'filePath') || undefined,
      question: asString(args, 'prompt') || asString(args, 'userPrompt')
    });
  };

  repoMethod('draftAgentAboutCommit', async (session, args) => ({
    ok: true,
    ...(await buildPrompt(session, args)),
    projectId: session.location.projectId
  }));

  repoMethod('askAgentAboutCommit', async (session, args) => {
    const { prompt, title } = await buildPrompt(session, args);
    const { projectId } = session.location;
    const spawned = await zcc.sdk.threads.spawn({ projectId, title, prompt });
    return { ok: true, threadId: spawned.id, title };
  });
}
