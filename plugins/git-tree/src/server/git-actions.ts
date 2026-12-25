import type { GitAction, GitActionKind } from '../shared/git-action.js';
import { branchActions } from './git-actions/branch-actions.js';
import { commitActions } from './git-actions/commit-actions.js';
import { operationActions } from './git-actions/operation-actions.js';
import { remoteActions } from './git-actions/remote-actions.js';
import type {
  GitActionContext,
  GitActionHandlers,
  GitActionOutcome,
  SigningSettings
} from './git-actions/run-git.js';
import { stagingActions } from './git-actions/staging-actions.js';
import { workingTreeActions } from './git-actions/working-tree-actions.js';
import { assertSafeGitToken, type GitRunner } from './git-exec.js';
import type { GitRemoteInfo, GitTagDetails, PullRequestConfig } from './types.js';

export type { GitActionOutcome } from './git-actions/run-git.js';

/** The annotation makes a kind without a handler a type error. */
const HANDLERS: GitActionHandlers<GitActionKind> = {
  ...branchActions,
  ...remoteActions,
  ...commitActions,
  ...workingTreeActions,
  ...stagingActions,
  ...operationActions
};

/**
 * Applies one action to the repository at `cwd`. A git failure is returned as `ok: false`;
 * a missing or unsafe name throws before git runs.
 */
export async function executeGitAction(args: {
  cwd: string;
  git: GitRunner;
  action: GitAction;
  signing?: SigningSettings;
}): Promise<GitActionOutcome> {
  const { cwd, git, action, signing = {} } = args;
  // TypeScript cannot relate the looked-up handler to this action's kind, but HANDLERS does.
  const handler = HANDLERS[action.kind] as (
    ctx: GitActionContext,
    action: GitAction
  ) => Promise<GitActionOutcome>;
  return handler({ cwd, git, signing }, action);
}

/**
 * Loads annotated or lightweight tag details (`git show-ref` + `git cat-file`).
 */
export async function getTagDetails(args: {
  cwd: string;
  git: GitRunner;
  tagName: string;
}): Promise<GitTagDetails> {
  const safeTag = assertSafeGitToken(args.tagName, 'tag name');
  const typeRes = await args.git({
    cwd: args.cwd,
    args: ['cat-file', '-t', `refs/tags/${safeTag}`],
    timeoutMs: 5_000
  });
  const isAnnotated = typeRes.code === 0 && typeRes.stdout.trim() === 'tag';

  if (!isAnnotated) {
    const revRes = await args.git({
      cwd: args.cwd,
      args: ['rev-parse', `refs/tags/${safeTag}`],
      timeoutMs: 5_000
    });
    return {
      name: safeTag,
      hash: revRes.stdout.trim(),
      isAnnotated: false
    };
  }

  const format = '%(*objectname)\x1f%(taggername)\x1f%(taggeremail)\x1f%(taggerdate:unix)\x1f%(contents)';
  const refRes = await args.git({
    cwd: args.cwd,
    args: ['for-each-ref', `--format=${format}`, `refs/tags/${safeTag}`],
    timeoutMs: 5_000
  });
  const [hash = '', taggerName = '', taggerEmail = '', dateStr = '0', ...msgParts] = refRes.stdout.split('\x1f');
  return {
    name: safeTag,
    hash: hash.trim(),
    isAnnotated: true,
    taggerName: taggerName.trim() || undefined,
    taggerEmail: taggerEmail.trim().replace(/^<|>$/g, '') || undefined,
    taggerDate: Number.parseInt(dateStr.trim(), 10) || undefined,
    message: msgParts.join('\x1f').trim() || undefined
  };
}

/**
 * Builds a Pull Request creation URL for GitHub, GitLab, Bitbucket, or custom provider template.
 */
export function buildPullRequestUrl(args: {
  sourceBranch: string;
  config: PullRequestConfig;
  remotes: GitRemoteInfo[];
}): string | null {
  const { sourceBranch, config, remotes } = args;
  const remote =
    remotes.find((r) => r.name === config.remoteName) ??
    remotes.find((r) => r.name === 'origin') ??
    remotes[0];
  if (!remote) return null;

  // Parse host and owner/repo from SSH or HTTPS remote URL
  const rawUrl = remote.pushUrl || remote.fetchUrl;
  let host = '';
  let owner = '';
  let repo = '';

  const sshMatch = /^git@([^:]+):([^/]+)\/(.+?)(?:\.git)?$/.exec(rawUrl);
  const httpsMatch = /^https?:\/\/([^/]+)\/([^/]+)\/(.+?)(?:\.git)?$/.exec(rawUrl);
  const sshUrlMatch = /^ssh:\/\/(?:[^@]+@)?([^/:]+)(?::\d+)?\/([^/]+)\/(.+?)(?:\.git)?$/.exec(rawUrl);

  const match = sshMatch ?? httpsMatch ?? sshUrlMatch;
  if (match) {
    host = match[1];
    owner = match[2];
    repo = match[3].replace(/\.git$/i, '');
  }

  const target = config.targetBranch || 'main';
  const encSource = encodeURIComponent(sourceBranch);
  const encTarget = encodeURIComponent(target);

  if (config.provider === 'custom' && config.customUrlTemplate) {
    return config.customUrlTemplate
      .replace(/\$1/g, host)
      .replace(/\$2/g, owner)
      .replace(/\$3/g, repo)
      .replace(/\$4/g, encSource)
      .replace(/\$5/g, encTarget);
  }

  if (!host || !owner || !repo) return null;
  const baseUrl = `https://${host}/${owner}/${repo}`;

  if (config.provider === 'gitlab' || host.includes('gitlab')) {
    return `${baseUrl}/-/merge_requests/new?merge_request[source_branch]=${encSource}&merge_request[target_branch]=${encTarget}`;
  }
  if (config.provider === 'bitbucket' || host.includes('bitbucket')) {
    return `${baseUrl}/pull-requests/new?source=${encSource}&dest=${encTarget}&t=1`;
  }
  return `${baseUrl}/compare/${encTarget}...${encSource}?expand=1`;
}
