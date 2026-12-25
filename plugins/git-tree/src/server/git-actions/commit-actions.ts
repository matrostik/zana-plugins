import { assertSafeGitToken } from '../git-exec.js';
import {
  NETWORK_TIMEOUT_MS,
  flags,
  refuse,
  runGit,
  type GitActionHandlers
} from './run-git.js';

/** Selects which parent of a merge commit to follow; git counts parents from 1. */
function mainlineFlags(parentIndex: number | undefined): string[] {
  return parentIndex === undefined ? [] : ['-m', String(Math.max(1, Math.floor(parentIndex)))];
}

/** Handlers for actions on a single commit, including the tags that point at it. */
export const commitActions: GitActionHandlers<
  | 'checkout-commit'
  | 'cherry-pick'
  | 'revert-commit'
  | 'reset-to-commit'
  | 'drop-commit'
  | 'create-tag'
  | 'delete-tag'
  | 'push-tag'
> = {
  async 'checkout-commit'(ctx, action) {
    return runGit(ctx, ['checkout', assertSafeGitToken(action.commitHash, 'commit')]);
  },

  async 'cherry-pick'(ctx, action) {
    const commit = assertSafeGitToken(action.commitHash, 'commit');
    const options = flags(
      [ctx.signing.signCommits, '-S'],
      [action.noCommit, '--no-commit'],
      [action.recordOrigin, '-x']
    );
    return runGit(ctx, ['cherry-pick', ...options, ...mainlineFlags(action.parentIndex), commit]);
  },

  async 'revert-commit'(ctx, action) {
    const commit = assertSafeGitToken(action.commitHash, 'commit');
    const options = flags(
      [ctx.signing.signCommits, '-S'],
      [action.noCommit, '--no-commit'],
      [!action.noCommit, '--no-edit']
    );
    return runGit(ctx, ['revert', ...options, ...mainlineFlags(action.parentIndex), commit]);
  },

  async 'reset-to-commit'(ctx, action) {
    const commit = assertSafeGitToken(action.commitHash, 'commit');
    return runGit(ctx, ['reset', `--${action.mode ?? 'mixed'}`, commit]);
  },

  async 'drop-commit'(ctx, action) {
    const commit = assertSafeGitToken(action.commitHash, 'commit');
    const branch = action.branch ? [assertSafeGitToken(action.branch, 'branch')] : [];
    // A root commit has no parent, so `rebase --onto <parent>` cannot remove it.
    const parent = await ctx.git({
      cwd: ctx.cwd,
      args: ['rev-parse', '--verify', '-q', `${commit}^`],
      timeoutMs: 5_000
    });
    if (parent.code !== 0) {
      return refuse(
        `Cannot drop commit ${commit.slice(0, 7)}: root commits have no parent to rebase onto.`,
        parent.stderr
      );
    }
    return runGit(ctx, ['rebase', '--onto', `${commit}^`, commit, ...branch]);
  },

  async 'create-tag'(ctx, action) {
    const tag = assertSafeGitToken(action.tagName, 'tag name');
    const commit = assertSafeGitToken(action.commitHash ?? 'HEAD', 'commit');
    const { signTags } = ctx.signing;
    const annotation =
      action.annotated || signTags
        ? [signTags ? '-s' : '-a', tag, '-m', action.message || tag]
        : [tag];
    const created = await runGit(ctx, [
      'tag',
      ...flags([action.force, '-f']),
      ...annotation,
      commit
    ]);
    if (!created.ok || !action.pushToRemote) return created;
    const remote = assertSafeGitToken(action.pushToRemote, 'remote');
    return runGit(ctx, ['push', remote, `refs/tags/${tag}`], NETWORK_TIMEOUT_MS);
  },

  async 'delete-tag'(ctx, action) {
    const tag = assertSafeGitToken(action.tagName, 'tag name');
    const deleted = await runGit(ctx, ['tag', '-d', tag]);
    if (!deleted.ok || !action.deleteFromRemote) return deleted;
    const remote = assertSafeGitToken(action.deleteFromRemote, 'remote');
    return runGit(ctx, ['push', remote, '--delete', `refs/tags/${tag}`], NETWORK_TIMEOUT_MS);
  },

  async 'push-tag'(ctx, action) {
    const tag = assertSafeGitToken(action.tagName, 'tag name');
    const remote = assertSafeGitToken(action.remote ?? 'origin', 'remote');
    return runGit(ctx, ['push', remote, `refs/tags/${tag}`], NETWORK_TIMEOUT_MS);
  }
};
