import type { GitCommitNode } from '../../../server/types.js';

/** Git needs to know which side of a merge to keep; the first parent is the branch merged into. */
export function mainlineParent(commit: GitCommitNode): number | undefined {
  return commit.parents.length > 1 ? 1 : undefined;
}
