import type { GitOperation } from '../../shared/git-action.js';
import { loadOperationState } from '../operation-state.js';
import { validateRepoRelativeFilePath } from '../project-repos.js';
import {
  refuse,
  runGit,
  type GitActionContext,
  type GitActionHandlers,
  type GitActionOutcome
} from './run-git.js';

/** The start or end line of a conflict; `=======` alone also appears in ordinary text. */
const CONFLICT_MARKER = '^(<{7}|>{7})( |$)';

/** Runs a step only if that operation is still stopped; it may have been finished elsewhere. */
async function stepOperation(
  ctx: GitActionContext,
  operation: GitOperation,
  step: '--continue' | '--skip' | '--abort'
): Promise<GitActionOutcome> {
  const state = await loadOperationState(ctx);
  if (!operation || state?.kind !== operation) {
    return refuse(`No ${operation ?? 'git operation'} is in progress.`);
  }
  const signing =
    step === '--continue' && ctx.signing.signCommits ? ['-c', 'commit.gpgsign=true'] : [];
  return runGit(ctx, [...signing, operation, step]);
}

/** Handlers for finishing or leaving an operation that stopped, usually on a conflict. */
export const operationActions: GitActionHandlers<
  'operation-continue' | 'operation-skip' | 'operation-abort' | 'mark-resolved'
> = {
  async 'operation-continue'(ctx, action) {
    return stepOperation(ctx, action.operation, '--continue');
  },

  async 'operation-skip'(ctx, action) {
    if (action.operation === 'merge') return refuse('A merge cannot be skipped. Abort it instead.');
    return stepOperation(ctx, action.operation, '--skip');
  },

  async 'operation-abort'(ctx, action) {
    return stepOperation(ctx, action.operation, '--abort');
  },

  async 'mark-resolved'(ctx, action) {
    const filePath = validateRepoRelativeFilePath(action.filePath);
    // Status paths start at the repository root and may contain wildcard characters.
    const pathspec = `:(top,literal)${filePath}`;
    const markers = await ctx.git({
      cwd: ctx.cwd,
      args: ['grep', '-q', '-E', '-e', CONFLICT_MARKER, '--', pathspec]
    });
    if (markers.code === 0) {
      return refuse(`${filePath} still contains conflict markers. Resolve them first.`);
    }
    // `-A` also records the choice to delete the file.
    return runGit(ctx, ['add', '-A', '--', pathspec]);
  }
};
