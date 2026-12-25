import { assertSafeGitToken } from '../git-exec.js';
import { NETWORK_TIMEOUT_MS, flags, runGit, type GitActionHandlers } from './run-git.js';

export const branchActions: GitActionHandlers<
  | 'checkout-branch'
  | 'create-branch'
  | 'rename-branch'
  | 'delete-branch'
  | 'delete-remote-branch'
  | 'merge'
  | 'rebase'
> = {
  async 'checkout-branch'(ctx, action) {
    const branch = assertSafeGitToken(action.branchName, 'branch');
    if (!action.createAndTrackFrom) return runGit(ctx, ['checkout', branch]);
    const upstream = assertSafeGitToken(action.createAndTrackFrom, 'remoteBranch');
    return runGit(ctx, ['checkout', '-b', branch, '--track', upstream]);
  },

  async 'create-branch'(ctx, action) {
    const branch = assertSafeGitToken(action.branchName, 'branch');
    const startPoint = assertSafeGitToken(action.startPoint ?? 'HEAD', 'target commit');
    return action.checkout
      ? runGit(ctx, ['checkout', '-b', branch, startPoint])
      : runGit(ctx, ['branch', branch, startPoint]);
  },

  async 'rename-branch'(ctx, action) {
    const oldName = assertSafeGitToken(action.oldName, 'old branch name');
    const newName = assertSafeGitToken(action.newName, 'new branch name');
    return runGit(ctx, ['branch', '-m', oldName, newName]);
  },

  async 'delete-branch'(ctx, action) {
    const branch = assertSafeGitToken(action.branchName, 'branch');
    const remote = assertSafeGitToken(action.remote ?? 'origin', 'remote');
    const local = await runGit(ctx, ['branch', action.force ? '-D' : '-d', branch]);
    if (!local.ok || !action.deleteRemote) return local;
    return runGit(ctx, ['push', remote, '--delete', branch], NETWORK_TIMEOUT_MS);
  },

  async 'delete-remote-branch'(ctx, action) {
    const remote = assertSafeGitToken(action.remote, 'remote');
    const branch = assertSafeGitToken(action.branchName, 'branch');
    return runGit(ctx, ['push', remote, '--delete', branch], NETWORK_TIMEOUT_MS);
  },

  async merge(ctx, action) {
    const target = assertSafeGitToken(action.target, 'merge target');
    const options = flags(
      [ctx.signing.signCommits, '-S'],
      [action.noFastForward, '--no-ff'],
      [action.noCommit, '--no-commit'],
      [action.squash, '--squash']
    );
    return runGit(ctx, ['merge', ...options, target]);
  },

  async rebase(ctx, action) {
    const onto = assertSafeGitToken(action.onto, 'rebase target');
    const options = flags([action.autostash, '--autostash'], [ctx.signing.signCommits, '-S']);
    return runGit(ctx, ['rebase', ...options, onto]);
  }
};
