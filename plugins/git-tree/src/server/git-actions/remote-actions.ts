import { assertSafeGitToken, assertSafeRemoteUrl } from '../git-exec.js';
import {
  NETWORK_TIMEOUT_MS,
  flags,
  refuse,
  runGit,
  type GitActionContext,
  type GitActionHandlers
} from './run-git.js';

const DEFAULT_REMOTE = 'origin';
const LOCAL_LOOKUP_TIMEOUT_MS = 5_000;

async function isCheckedOut(ctx: GitActionContext, branch: string): Promise<boolean> {
  const head = await ctx.git({
    cwd: ctx.cwd,
    args: ['symbolic-ref', '--quiet', '--short', 'HEAD'],
    timeoutMs: LOCAL_LOOKUP_TIMEOUT_MS
  });
  return head.code === 0 && head.stdout.trim() === branch;
}

/** True only when the remote-tracking branch exists and already contains every local commit. */
async function hasNothingToPush(
  ctx: GitActionContext,
  remote: string,
  branch: string
): Promise<boolean> {
  const remoteRef = `refs/remotes/${remote}/${branch}`;
  const known = await ctx.git({
    cwd: ctx.cwd,
    args: ['rev-parse', '--verify', '--quiet', remoteRef]
  });
  if (known.code !== 0) return false;
  const ahead = await ctx.git({
    cwd: ctx.cwd,
    args: ['rev-list', '--count', `${remoteRef}..refs/heads/${branch}`]
  });
  return ahead.code === 0 && Number(ahead.stdout.trim()) === 0;
}

function fetchFlags(action: { prune?: boolean; pruneTags?: boolean; force?: boolean }): string[] {
  return flags(
    [action.prune, '--prune'],
    [action.pruneTags, '--prune-tags'],
    [action.force, '--force']
  );
}

export const remoteActions: GitActionHandlers<
  | 'fetch'
  | 'fetch-into-local-branch'
  | 'pull-branch'
  | 'push-branch'
  | 'remote-add'
  | 'remote-edit'
  | 'remote-delete'
  | 'remote-prune'
> = {
  async fetch(ctx, action) {
    const source = action.remote ? [assertSafeGitToken(action.remote, 'remote')] : ['--all'];
    if (action.remote && action.branch) source.push(assertSafeGitToken(action.branch, 'branch'));
    return runGit(ctx, ['fetch', ...source, ...fetchFlags(action)], NETWORK_TIMEOUT_MS);
  },

  async 'fetch-into-local-branch'(ctx, action) {
    const remote = assertSafeGitToken(action.remote, 'remote');
    const from = assertSafeGitToken(action.remoteBranch, 'branch');
    const into = assertSafeGitToken(action.localBranch, 'localBranch');
    const args = ['fetch', remote, `${from}:${into}`, ...fetchFlags(action)];
    return runGit(ctx, args, NETWORK_TIMEOUT_MS);
  },

  async 'pull-branch'(ctx, action) {
    const remote = assertSafeGitToken(action.remote ?? DEFAULT_REMOTE, 'remote');
    const branch = action.branchName ? assertSafeGitToken(action.branchName, 'branch') : undefined;
    if (branch && !(await isCheckedOut(ctx, branch))) {
      // `git pull` always integrates into HEAD, so a branch that is not checked out can only be
      // fast-forwarded with a refspec. Git rejects the update if the branches have diverged.
      if (action.rebase || action.noFastForward || action.squash) {
        return refuse(
          `${branch} is not checked out, so it can only be fast-forwarded. Check it out to merge or rebase.`
        );
      }
      return runGit(ctx, ['fetch', remote, `${branch}:${branch}`], NETWORK_TIMEOUT_MS);
    }
    const options = flags(
      [action.rebase, '--rebase'],
      [action.rebase === false, '--no-rebase'],
      [action.noFastForward, '--no-ff'],
      [action.squash, '--squash']
    );
    const args = ['pull', ...options, remote, ...(branch ? [branch] : [])];
    return runGit(ctx, args, NETWORK_TIMEOUT_MS);
  },

  async 'push-branch'(ctx, action) {
    const remote = assertSafeGitToken(action.remote ?? DEFAULT_REMOTE, 'remote');
    const branch = assertSafeGitToken(action.branchName, 'branch');
    const isForced = action.forceMode === 'force-with-lease' || action.forceMode === 'force';
    // A forced push is meaningful with no new commits: it can move the remote branch backwards.
    if (!action.setUpstream && !isForced && (await hasNothingToPush(ctx, remote, branch))) {
      return {
        ok: true,
        stdout: '',
        stderr: '',
        notice: `Nothing to push: ${branch} has no new commits compared with ${remote}/${branch}.`
      };
    }
    const options = flags(
      [action.setUpstream, '--set-upstream'],
      [action.forceMode === 'force-with-lease', '--force-with-lease'],
      [action.forceMode === 'force', '--force']
    );
    return runGit(ctx, ['push', ...options, remote, branch], NETWORK_TIMEOUT_MS);
  },

  async 'remote-add'(ctx, action) {
    const name = assertSafeGitToken(action.name, 'remote name');
    const url = assertSafeRemoteUrl(action.url);
    const args = ['remote', 'add', ...flags([action.fetch, '-f']), name, url];
    return runGit(ctx, args, NETWORK_TIMEOUT_MS);
  },

  async 'remote-edit'(ctx, action) {
    const oldName = assertSafeGitToken(action.oldName, 'remote name');
    const newName = assertSafeGitToken(action.newName ?? oldName, 'new remote name');
    const url = assertSafeRemoteUrl(action.url);
    if (oldName !== newName) {
      const renamed = await runGit(ctx, ['remote', 'rename', oldName, newName]);
      if (!renamed.ok) return renamed;
    }
    return runGit(ctx, ['remote', 'set-url', newName, url]);
  },

  async 'remote-delete'(ctx, action) {
    return runGit(ctx, ['remote', 'remove', assertSafeGitToken(action.name, 'remote name')]);
  },

  async 'remote-prune'(ctx, action) {
    const name = assertSafeGitToken(action.name, 'remote name');
    return runGit(ctx, ['remote', 'prune', name], NETWORK_TIMEOUT_MS);
  }
};
