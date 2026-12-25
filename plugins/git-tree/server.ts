import { existsSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { ZccPluginApi } from '@zana-ai/zcc-plugin-sdk/server';
import { registerGitTreeCliAndTools } from './src/server/cli-and-tools.js';
import { buildPullRequestUrl, executeGitAction, getTagDetails } from './src/server/git-actions.js';
import { compareCommits, loadCommitDetails, loadFileContent, loadFileDiff } from './src/server/git-details-diff.js';
import { createTempFileGitRunner, type GitRunner } from './src/server/git-exec.js';
import { loadRepositoryGraph, parseGitRemotesOutput } from './src/server/git-log-parser.js';
import {
  createNodeFsDeps,
  discoverProjectRepos,
  resolveConfinedRepoPath,
  type ProjectFsDeps
} from './src/server/project-repos.js';
import { createGlobalSettingsStore } from './src/server/global-settings.js';
import { GitGraphStorage } from './src/server/storage.js';
import { MAX_GRAPH_COMMITS } from './src/server/types.js';
import type {
  GitGraphGlobalSettings,
  LoadGraphDataResult,
  RepoSettings
} from './src/server/types.js';

export interface GitTreePluginDeps {
  git?: GitRunner;
  fs?: ProjectFsDeps;
  now?: () => number;
}

export const GIT_TREE_CHANGED_CHANNEL = 'git-tree:changed';
export const GIT_GRAPH_CHANGED_CHANNEL = 'git-graph:changed';

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function asString(record: Record<string, unknown>, key: string): string {
  const val = record[key];
  return typeof val === 'string' ? val.trim() : '';
}

export default async function createGitTreePlugin(
  zcc: ZccPluginApi,
  deps: GitTreePluginDeps = {}
): Promise<void> {
  const git = deps.git ?? createTempFileGitRunner();
  const fs = deps.fs ?? createNodeFsDeps();
  const storage = new GitGraphStorage(zcc.storage.kv, deps.now);

  const globalSettings = createGlobalSettingsStore(zcc);
  const readGlobalSettings = globalSettings.read;

  // Register Project Tab availability check
  zcc.ui.registerProjectTabAvailability({
    tabId: 'git-tree',
    async evaluate({ projectId }) {
      try {
        await resolveConfinedRepoPath({
          projectId,
          listProjects: () => zcc.sdk.projects.list(),
          fs
        });
        return { available: true };
      } catch (err) {
        return {
          available: false,
          reason: err instanceof Error ? err.message : 'Project folder is unavailable'
        };
      }
    }
  });

  async function resolveRepoContext(rec: Record<string, unknown>) {
    const projectId = asString(rec, 'projectId');
    const subRepoRelPath = asString(rec, 'subRepoRelPath');
    const confined = await resolveConfinedRepoPath({
      projectId,
      subRepoRelPath,
      listProjects: () => zcc.sdk.projects.list(),
      fs
    });
    return { projectId, subRepoRelPath, confined };
  }

  // --- RPC Methods ---
  zcc.rpc.method('listProjects', async () => {
    const list = await zcc.sdk.projects.list();
    return list.map((p) => ({
      id: p.id,
      name: p.name,
      path: p.path
    }));
  });

  zcc.rpc.method('discoverRepos', async (rawArgs) => {
    const rec = asRecord(rawArgs);
    const globalSettings = await readGlobalSettings();
    const { confined } = await resolveRepoContext(rec);
    const repos = await discoverProjectRepos({
      canonicalProjectRoot: confined.canonicalProjectRoot,
      maxDepth: globalSettings.maxDepthOfRepoSearch,
      git,
      fs
    });
    return { repos, globalSettings };
  });

  zcc.rpc.method('loadGraph', async (rawArgs): Promise<LoadGraphDataResult> => {
    const rec = asRecord(rawArgs);
    const globalSettings = await readGlobalSettings();
    const { projectId, confined } = await resolveRepoContext(rec);

    const repoSettings = await storage.getRepoSettings(projectId, confined.subRepoRelPath);
    const maxCommits =
      typeof rec.maxCommits === 'number' && Number.isFinite(rec.maxCommits)
        ? Math.max(25, Math.min(MAX_GRAPH_COMMITS, Math.floor(rec.maxCommits)))
        : globalSettings.initialLoadCommits;

    const { missingBranches, ...graph } = await loadRepositoryGraph({
      cwd: confined.canonicalRepoRoot,
      git,
      maxCommits,
      selectedBranches: Array.isArray(rec.selectedBranches)
        ? (rec.selectedBranches as string[])
        : repoSettings.selectedBranches,
      showRemoteBranches:
        typeof rec.showRemoteBranches === 'boolean'
          ? rec.showRemoteBranches
          : repoSettings.showRemoteBranches,
      showTags: typeof rec.showTags === 'boolean' ? rec.showTags : repoSettings.showTags,
      showStashes:
        typeof rec.showStashes === 'boolean' ? rec.showStashes : repoSettings.showStashes,
      showUncommittedChanges:
        typeof rec.showUncommittedChanges === 'boolean'
          ? rec.showUncommittedChanges
          : repoSettings.showUncommittedChanges,
      showUntrackedFiles:
        typeof rec.showUntrackedFiles === 'boolean'
          ? rec.showUntrackedFiles
          : repoSettings.showUntrackedFiles,
      onlyFollowFirstParent:
        typeof rec.onlyFollowFirstParent === 'boolean'
          ? rec.onlyFollowFirstParent
          : repoSettings.onlyFollowFirstParent,
      commitOrdering:
        rec.commitOrdering === 'topo' || rec.commitOrdering === 'author-date' || rec.commitOrdering === 'date'
          ? rec.commitOrdering
          : repoSettings.commitOrdering,
      useMailmap: globalSettings.useMailmap
    });

    return {
      repo: {
        relPath: confined.subRepoRelPath,
        label: confined.subRepoRelPath
          ? `${confined.project.name} / ${confined.subRepoRelPath}`
          : confined.project.name,
        currentBranch: graph.currentBranch,
        headHash: graph.headHash,
        isWorktree: false
      },
      ...graph,
      // Drop filters for deleted branches so the UI does not show a selection that has no effect.
      repoSettings: {
        ...repoSettings,
        selectedBranches: repoSettings.selectedBranches.filter((b) => !missingBranches.includes(b))
      },
      globalSettings
    };
  });

  zcc.rpc.method('getCommitDetails', async (rawArgs) => {
    const rec = asRecord(rawArgs);
    const commitHash = asString(rec, 'commitHash');
    const { projectId, confined } = await resolveRepoContext(rec);
    const repoSettings = await storage.getRepoSettings(projectId, confined.subRepoRelPath);
    const details = await loadCommitDetails({
      cwd: confined.canonicalRepoRoot,
      git,
      commitHash,
      showUntrackedFiles: repoSettings.showUntrackedFiles
    });
    const codeReview = await storage.getCodeReview({
      projectId,
      subRepoRelPath: confined.subRepoRelPath,
      fromHash: null,
      toHash: commitHash
    });
    return { details, codeReview };
  });

  zcc.rpc.method('compareCommits', async (rawArgs) => {
    const rec = asRecord(rawArgs);
    const fromHash = asString(rec, 'fromHash');
    const toHash = asString(rec, 'toHash');
    const { projectId, confined } = await resolveRepoContext(rec);
    const comparison = await compareCommits({
      cwd: confined.canonicalRepoRoot,
      git,
      fromHash,
      toHash
    });
    const codeReview = await storage.getCodeReview({
      projectId,
      subRepoRelPath: confined.subRepoRelPath,
      fromHash,
      toHash
    });
    return { comparison, codeReview };
  });

  zcc.rpc.method('getFileDiff', async (rawArgs) => {
    const rec = asRecord(rawArgs);
    const commitHash = asString(rec, 'commitHash');
    const fromHash = asString(rec, 'fromHash') || undefined;
    const filePath = asString(rec, 'filePath');
    const oldPath = asString(rec, 'oldPath') || undefined;
    const { confined } = await resolveRepoContext(rec);
    return loadFileDiff({
      cwd: confined.canonicalRepoRoot,
      git,
      commitHash,
      fromHash,
      filePath,
      oldPath
    });
  });

  zcc.rpc.method('getFileContent', async (rawArgs) => {
    const rec = asRecord(rawArgs);
    const commitHash = asString(rec, 'commitHash');
    const filePath = asString(rec, 'filePath');
    const { confined } = await resolveRepoContext(rec);
    return loadFileContent({
      cwd: confined.canonicalRepoRoot,
      git,
      commitHash,
      filePath
    });
  });

  zcc.rpc.method('runGitAction', async (rawArgs) => {
    const rec = asRecord(rawArgs);

    let action = '';
    let params: Record<string, unknown> = {};
    if (typeof rec.action === 'string') {
      action = rec.action.trim();
      params = asRecord(rec.params);
    } else if (rec.action && typeof rec.action === 'object') {
      const actionObj = asRecord(rec.action);
      const rawKind = asString(actionObj, 'kind');
      const kindMap: Record<string, string> = {
        init: 'init',
        'init-repo': 'init',
        'checkout-branch': 'checkoutBranch',
        'create-branch': 'createBranch',
        'rename-branch': 'renameBranch',
        'delete-branch': 'deleteBranch',
        'delete-remote-branch': 'deleteRemoteBranch',
        'push-branch': 'push',
        'pull-branch': 'pull',
        'fetch-into-local-branch': 'fetch',
        'checkout-commit': 'checkoutCommit',
        'cherry-pick': 'cherryPick',
        'revert-commit': 'revertCommit',
        'reset-to-commit': 'resetToCommit',
        'drop-commit': 'dropCommit',
        'create-tag': 'addTag',
        'delete-tag': 'deleteTag',
        'push-tag': 'pushTag',
        'commit-uncommitted': 'commitUncommitted',
        'stash-push': 'stashPush',
        'stash-pop': 'stashPop',
        'stash-apply': 'stashApply',
        'stash-drop': 'stashDrop',
        'stash-branch': 'stashBranch',
        'reset-uncommitted': 'resetUncommitted',
        'clean-untracked': 'cleanUntracked',
        'discard-all': 'discardAll',
        'remote-add': 'addRemote',
        'remote-edit': 'editRemote',
        'remote-delete': 'deleteRemote',
        'remote-prune': 'pruneRemote'
      };
      action = kindMap[rawKind] ?? rawKind;
      params = {
        ...actionObj,
        branch:
          actionObj.branch ??
          actionObj.branchName ??
          (rawKind === 'fetch-into-local-branch' ? actionObj.remoteBranch : undefined),
        remoteBranch: actionObj.remoteBranch ?? actionObj.createAndTrackFrom,
        target: actionObj.target ?? actionObj.startPoint,
        commit: actionObj.commit ?? actionObj.commitHash,
        tag: actionObj.tag ?? actionObj.tagName
      };
    }

    const { projectId, confined } = await resolveRepoContext(rec);
    const globalSettings = await readGlobalSettings();
    const outcome = await executeGitAction({
      cwd: confined.canonicalRepoRoot,
      git,
      action,
      params,
      signCommits: globalSettings.signCommits,
      signTags: globalSettings.signTags
    });
    if (outcome.ok) {
      const payload = {
        projectId,
        subRepoRelPath: confined.subRepoRelPath,
        action,
        origin: asString(rec, 'origin') || undefined
      };
      zcc.realtime.publish(GIT_TREE_CHANGED_CHANNEL, payload);
      zcc.realtime.publish(GIT_GRAPH_CHANGED_CHANNEL, payload);
    } else if (outcome.error) {
      throw new Error(outcome.error);
    }
    return outcome;
  });

  zcc.rpc.method('getTagDetails', async (rawArgs) => {
    const rec = asRecord(rawArgs);
    const tagName = asString(rec, 'tagName');
    const { confined } = await resolveRepoContext(rec);
    return getTagDetails({
      cwd: confined.canonicalRepoRoot,
      git,
      tagName
    });
  });

  zcc.rpc.method('buildPullRequestUrl', async (rawArgs) => {
    const rec = asRecord(rawArgs);
    const sourceBranch = asString(rec, 'sourceBranch');
    const { projectId, confined } = await resolveRepoContext(rec);
    const repoSettings = await storage.getRepoSettings(projectId, confined.subRepoRelPath);
    const remotesRes = await git({
      cwd: confined.canonicalRepoRoot,
      args: ['remote', '-v'],
      timeoutMs: 8_000
    });
    const remotes = parseGitRemotesOutput(remotesRes.stdout);
    const url = buildPullRequestUrl({
      sourceBranch,
      config: repoSettings.pullRequestConfig,
      remotes
    });
    return { url };
  });

  // --- Code Review RPCs ---
  zcc.rpc.method('codeReviewStart', async (rawArgs) => {
    const rec = asRecord(rawArgs);
    const projectId = asString(rec, 'projectId');
    const subRepoRelPath = asString(rec, 'subRepoRelPath');
    const fromHash = asString(rec, 'fromHash') || null;
    const toHash = asString(rec, 'toHash');
    return storage.startCodeReview({ projectId, subRepoRelPath, fromHash, toHash });
  });

  zcc.rpc.method('codeReviewToggleFile', async (rawArgs) => {
    const rec = asRecord(rawArgs);
    const projectId = asString(rec, 'projectId');
    const subRepoRelPath = asString(rec, 'subRepoRelPath');
    const fromHash = asString(rec, 'fromHash') || null;
    const toHash = asString(rec, 'toHash');
    const filePath = asString(rec, 'filePath');
    const reviewed = Boolean(rec.reviewed);
    return storage.setCodeReviewFileReviewed({
      projectId,
      subRepoRelPath,
      fromHash,
      toHash,
      filePath,
      reviewed
    });
  });

  zcc.rpc.method('codeReviewEnd', async (rawArgs) => {
    const rec = asRecord(rawArgs);
    const projectId = asString(rec, 'projectId');
    const subRepoRelPath = asString(rec, 'subRepoRelPath');
    const fromHash = asString(rec, 'fromHash') || null;
    const toHash = asString(rec, 'toHash');
    await storage.endCodeReview({ projectId, subRepoRelPath, fromHash, toHash });
    return { ok: true };
  });

  zcc.rpc.method('listCodeReviews', async (rawArgs) => {
    const rec = asRecord(rawArgs);
    const projectId = asString(rec, 'projectId');
    return storage.listProjectCodeReviews(projectId);
  });

  // --- Settings & Export RPCs ---
  zcc.rpc.method('updateRepoSettings', async (rawArgs) => {
    const rec = asRecord(rawArgs);
    const patch = asRecord(rec.settings ?? rec.patch) as Partial<RepoSettings>;
    const { projectId, confined } = await resolveRepoContext(rec);
    const updated = await storage.saveRepoSettings(projectId, confined.subRepoRelPath, patch);
    const repoPayload = {
      projectId,
      subRepoRelPath: confined.subRepoRelPath,
      action: 'updateRepoSettings',
      origin: asString(rec, 'origin') || undefined
    };
    zcc.realtime.publish(GIT_TREE_CHANGED_CHANNEL, repoPayload);
    zcc.realtime.publish(GIT_GRAPH_CHANGED_CHANNEL, repoPayload);
    return updated;
  });

  zcc.rpc.method('updateGlobalSettings', async (rawArgs) => {
    const rec = asRecord(rawArgs);
    const patch = asRecord(rec.settings ?? rec.patch) as Partial<GitGraphGlobalSettings>;
    const next = await globalSettings.update(patch);
    zcc.realtime.publish(GIT_TREE_CHANGED_CHANNEL, { action: 'updateGlobalSettings' });
    zcc.realtime.publish(GIT_GRAPH_CHANGED_CHANNEL, { action: 'updateGlobalSettings' });
    return next;
  });

  zcc.rpc.method('exportRepoConfig', async (rawArgs) => {
    const rec = asRecord(rawArgs);
    const { projectId, confined } = await resolveRepoContext(rec);
    const repoSettings = await storage.getRepoSettings(projectId, confined.subRepoRelPath);
    const targetFile = join(confined.canonicalRepoRoot, '.git-tree.json');
    const tmp = `${targetFile}.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2)}.tmp`;
    try {
      writeFileSync(tmp, `${JSON.stringify(repoSettings, null, 2)}\n`, 'utf8');
      renameSync(tmp, targetFile);
    } catch (err) {
      try {
        if (existsSync(tmp)) unlinkSync(tmp);
      } catch {}
      throw err;
    }
    return { ok: true, path: '.git-tree.json', filePath: targetFile };
  });

  // --- Ask Agent Bridge ---
  async function buildCommitAgentPromptContext(rawArgs: unknown) {
    const rec = asRecord(rawArgs);
    const commitHash = asString(rec, 'commitHash') || 'HEAD';
    const fromHash = asString(rec, 'fromHash');
    const filePath = asString(rec, 'filePath');
    const userPrompt =
      asString(rec, 'prompt') ||
      asString(rec, 'userPrompt') ||
      (commitHash === '*'
        ? 'Review the working tree changes and highlight any potential regressions or issues.'
        : fromHash
          ? `Compare the changes between ${fromHash.slice(0, 8)} and ${commitHash.slice(0, 8)} and highlight any potential regressions or issues.`
          : filePath
            ? `Review the changes in ${filePath} and explain potential regressions or issues.`
            : `Explain commit ${commitHash.slice(0, 8)} and highlight any potential issues.`);

    const { projectId, confined } = await resolveRepoContext(rec);

    let contextSummary = '';
    if (filePath) {
      const diff = await loadFileDiff({
        cwd: confined.canonicalRepoRoot,
        git,
        commitHash,
        fromHash: fromHash || undefined,
        filePath
      });
      contextSummary = [
        `Repository: ${confined.subRepoRelPath || '.'}`,
        fromHash ? `Comparison: ${fromHash} .. ${commitHash}` : `Commit: ${commitHash}`,
        `File: ${filePath}`,
        '```diff',
        diff.rawDiff.slice(0, 12_000),
        '```'
      ].join('\n');
    } else if (fromHash) {
      const comp = await compareCommits({
        cwd: confined.canonicalRepoRoot,
        git,
        fromHash,
        toHash: commitHash
      });
      contextSummary = [
        `Repository: ${confined.subRepoRelPath || '.'}`,
        `Comparison: ${fromHash} .. ${commitHash}`,
        `Changed files (${comp.fileChanges.length}):`,
        ...comp.fileChanges.slice(0, 60).map((f) => `- [${f.status}] ${f.newPath} (+${f.additions ?? 0}/-${f.deletions ?? 0})`)
      ].join('\n');
    } else {
      const details = await loadCommitDetails({
        cwd: confined.canonicalRepoRoot,
        git,
        commitHash
      });
      contextSummary = [
        `Repository: ${confined.subRepoRelPath || '.'}`,
        `Commit: ${details.hash} (${details.subject})`,
        `Author: ${details.authorName} <${details.authorEmail}>`,
        details.body ? `\n${details.body}\n` : '',
        `Changed files (${details.fileChanges.length}):`,
        ...details.fileChanges.slice(0, 60).map((f) => `- [${f.status}] ${f.newPath} (+${f.additions ?? 0}/-${f.deletions ?? 0})`)
      ].join('\n');
    }

    const fullPrompt = `${userPrompt}\n\n---\n${contextSummary}`;
    const title = `Git Tree: ${filePath ? filePath : commitHash === '*' ? 'Working Tree' : commitHash.slice(0, 8)}`;

    return { projectId, prompt: fullPrompt, title };
  }

  zcc.rpc.method('draftAgentAboutCommit', async (rawArgs) => {
    const { projectId, prompt, title } = await buildCommitAgentPromptContext(rawArgs);
    return { ok: true, prompt, title, projectId };
  });

  zcc.rpc.method('askAgentAboutCommit', async (rawArgs) => {
    const { projectId, prompt, title } = await buildCommitAgentPromptContext(rawArgs);

    const spawned = await zcc.sdk.threads.spawn({
      projectId,
      title,
      prompt
    });

    return { ok: true, threadId: spawned.id, title };
  });

  registerGitTreeCliAndTools({
    zcc,
    git,
    fs,
    storage,
    readGlobalSettings
  });

  zcc.log.info('git-tree plugin initialized');
}
