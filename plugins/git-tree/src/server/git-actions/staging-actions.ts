import type { GitFileChange } from '../types.js';
import { parsePorcelainFileChanges } from '../git-details-diff.js';
import { loadOperationState } from '../operation-state.js';
import {
  flags,
  literalPathspec,
  refuse,
  runGit,
  type GitActionContext,
  type GitActionHandlers,
  type GitActionOutcome
} from './run-git.js';

const STATUS_TIMEOUT_MS = 10_000;
/** Windows limits a command line to 32,767 characters; this leaves room for git and its options. */
const MAX_PATH_CHARS_PER_COMMAND = 20_000;

/**
 * Finds the current changes on one side of the given files. Files are matched exactly against
 * `git status`, so a path from the UI never reaches git unless git itself reported it.
 */
async function findChanges(
  ctx: GitActionContext,
  filePaths: readonly string[] | undefined,
  staged: boolean
): Promise<{ changes: GitFileChange[] } | { refused: GitActionOutcome }> {
  if (!filePaths?.length) return { refused: refuse('No files were selected.') };
  const status = await ctx.git({
    cwd: ctx.cwd,
    args: ['status', '--porcelain=v1', '-z', '-uall'],
    timeoutMs: STATUS_TIMEOUT_MS
  });
  if (status.code !== 0) {
    return { refused: refuse(status.stderr.trim() || 'Could not read the changed files.') };
  }
  const wanted = new Set(filePaths);
  const matching = parsePorcelainFileChanges(status.stdout, true).filter((c) =>
    wanted.has(c.newPath)
  );
  const conflicted = matching.find((change) => change.conflicted);
  if (conflicted) {
    return {
      refused: refuse(`${conflicted.newPath} has conflicts. Resolve it and mark it resolved first.`)
    };
  }
  return { changes: matching.filter((change) => change.staged === staged) };
}

/** Runs a command on files, in several runs when their names do not fit on one command line. */
async function runOnFiles(
  ctx: GitActionContext,
  command: string[],
  filePaths: string[]
): Promise<GitActionOutcome> {
  let outcome: GitActionOutcome = { ok: true, stdout: '', stderr: '' };
  let batch: string[] = [];
  let batchChars = 0;
  for (const [index, filePath] of filePaths.entries()) {
    const pathspec = literalPathspec(filePath);
    batch.push(pathspec);
    batchChars += pathspec.length + 1;
    const isLast = index === filePaths.length - 1;
    if (!isLast && batchChars < MAX_PATH_CHARS_PER_COMMAND) continue;
    outcome = await runGit(ctx, [...command, '--', ...batch]);
    if (!outcome.ok) return outcome;
    batch = [];
    batchChars = 0;
  }
  return outcome;
}

/** Explains why the unstaged change to a file cannot be discarded, or returns null if it can. */
function discardProblem({ newPath, status, untracked }: GitFileChange): string | null {
  if (newPath.endsWith('/')) return `${newPath} is a separate repository. Remove it yourself.`;
  // Marked with `git add -N`: the index holds no content, so restoring would empty the file.
  if (!untracked && status !== 'M' && status !== 'D') {
    return `${newPath} is new and has no saved version to go back to. Stage or delete it instead.`;
  }
  return null;
}

/** Handlers for choosing what goes into the next commit, and for making it. */
export const stagingActions: GitActionHandlers<
  'stage-files' | 'unstage-files' | 'discard-files' | 'commit-staged'
> = {
  async 'stage-files'(ctx, action) {
    const found = await findChanges(ctx, action.filePaths, false);
    if ('refused' in found) return found.refused;
    // `-A` also stages deletions. Files staged in the meantime are no longer listed.
    return runOnFiles(ctx, ['add', '-A'], found.changes.map((change) => change.newPath));
  },

  async 'unstage-files'(ctx, action) {
    const found = await findChanges(ctx, action.filePaths, true);
    if ('refused' in found) return found.refused;
    // A rename is a deletion and an addition; a copy leaves its source alone.
    const paths = found.changes.flatMap(({ status, oldPath, newPath }) =>
      status === 'R' ? [oldPath, newPath] : [newPath]
    );
    return runOnFiles(ctx, ['reset', '-q'], paths);
  },

  async 'discard-files'(ctx, action) {
    const found = await findChanges(ctx, action.filePaths, false);
    if ('refused' in found) return found.refused;
    const { changes } = found;
    if (changes.length === 0) return refuse('These files have no unstaged changes to discard.');
    // Check every file before touching any, because discarding cannot be undone.
    for (const change of changes) {
      const problem = discardProblem(change);
      if (problem) return refuse(problem);
    }
    const pathsOf = (untracked: boolean) =>
      changes.filter((c) => Boolean(c.untracked) === untracked).map((c) => c.newPath);
    // Restores from the index, which keeps staged changes.
    const restored = await runOnFiles(ctx, ['checkout'], pathsOf(false));
    if (!restored.ok) return restored;
    return runOnFiles(ctx, ['clean', '-f'], pathsOf(true));
  },

  async 'commit-staged'(ctx, action) {
    if (!action.message) return refuse('Commit message is required.');
    const operation = await loadOperationState(ctx);
    if (operation?.conflictedFiles.length) {
      return refuse('Resolve the conflicted files before committing.');
    }
    if (action.amend && operation?.kind) {
      return refuse(`Cannot amend while a ${operation.kind} is in progress.`);
    }
    const options = flags([ctx.signing.signCommits, '-S'], [action.amend, '--amend']);
    return runGit(ctx, ['commit', ...options, '-m', action.message]);
  }
};
