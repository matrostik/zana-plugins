import { assertSafeGitToken } from '../git-exec.js';
import { listConflictedFiles } from '../operation-state.js';
import { flags, refuse, runGit, type GitActionHandlers } from './run-git.js';

const INIT_TIMEOUT_MS = 30_000;

function stashSelector(selector: string | undefined): string {
  return assertSafeGitToken(selector ?? 'stash@{0}', 'stash selector');
}

/** Handlers for uncommitted changes and stashes, plus creating the repository itself. */
export const workingTreeActions: GitActionHandlers<
  | 'init'
  | 'commit-uncommitted'
  | 'reset-uncommitted'
  | 'clean-untracked'
  | 'discard-all'
  | 'stash-push'
  | 'stash-pop'
  | 'stash-apply'
  | 'stash-drop'
  | 'stash-branch'
> = {
  async init(ctx, action) {
    if (action.initialBranch) {
      const branch = assertSafeGitToken(action.initialBranch, 'branch');
      const res = await runGit(ctx, ['init', '-b', branch], INIT_TIMEOUT_MS);
      if (res.ok) return res;
      // Git before 2.28 has no `-b`; fall through to its default branch name.
    }
    return runGit(ctx, ['init'], INIT_TIMEOUT_MS);
  },

  async 'commit-uncommitted'(ctx, action) {
    if (!action.message) return refuse('Commit message is required.');
    // Adding a conflicted file would mark it resolved, conflict markers included.
    if ((await listConflictedFiles(ctx)).length > 0) {
      return refuse('Resolve the conflicted files before committing.');
    }
    const staged = await runGit(ctx, ['add', '-A']);
    if (!staged.ok) return staged;
    return runGit(ctx, ['commit', ...flags([ctx.signing.signCommits, '-S']), '-m', action.message]);
  },

  async 'reset-uncommitted'(ctx, action) {
    return runGit(ctx, ['reset', `--${action.mode ?? 'mixed'}`, 'HEAD']);
  },

  async 'clean-untracked'(ctx, action) {
    return runGit(ctx, ['clean', '-f', ...flags([action.includeDirectories, '-d'])]);
  },

  async 'discard-all'(ctx) {
    const reset = await runGit(ctx, ['reset', '--hard', 'HEAD']);
    if (!reset.ok) return reset;
    return runGit(ctx, ['clean', '-f', '-d']);
  },

  async 'stash-push'(ctx, action) {
    const res = await runGit(ctx, [
      'stash',
      'push',
      ...flags([action.includeUntracked, '--include-untracked']),
      ...(action.message ? ['-m', action.message] : [])
    ]);
    if (res.error && /you do not have the initial commit yet/i.test(res.error)) {
      return {
        ...res,
        error:
          'Cannot stash: Git requires at least one commit in the repository before stashing. Please create an initial commit first.'
      };
    }
    return res;
  },

  async 'stash-pop'(ctx, action) {
    const options = flags([action.reinstateIndex, '--index']);
    return runGit(ctx, ['stash', 'pop', ...options, stashSelector(action.selector)]);
  },

  async 'stash-apply'(ctx, action) {
    const options = flags([action.reinstateIndex, '--index']);
    return runGit(ctx, ['stash', 'apply', ...options, stashSelector(action.selector)]);
  },

  async 'stash-drop'(ctx, action) {
    return runGit(ctx, ['stash', 'drop', stashSelector(action.selector)]);
  },

  async 'stash-branch'(ctx, action) {
    const branch = assertSafeGitToken(action.branchName, 'branch name');
    return runGit(ctx, ['stash', 'branch', branch, stashSelector(action.selector)]);
  }
};
