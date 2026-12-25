import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import type { GitOperation } from '../shared/git-action.js';
import type { GitRunner } from './git-exec.js';
import type { OperationState } from './types.js';

const LOOKUP_TIMEOUT_MS = 5_000;
const LIST_TIMEOUT_MS = 10_000;
/** Present while `git am` runs, which shares its state folder with the older rebase backend. */
const APPLYING_PATCHES = 'rebase-apply/applying';

/** Files git keeps while an operation is stopped. Rebase is first: it can also set CHERRY_PICK_HEAD. */
const STATE_FILES: ReadonlyArray<[file: string, operation: GitOperation]> = [
  ['rebase-merge', 'rebase'],
  ['rebase-apply', 'rebase'],
  ['MERGE_HEAD', 'merge'],
  ['CHERRY_PICK_HEAD', 'cherry-pick'],
  ['REVERT_HEAD', 'revert']
];

/** Returns the operation that is stopped half-way, if any. */
export async function findOperation(
  cwd: string,
  git: GitRunner,
  exists: (path: string) => boolean
): Promise<GitOperation | null> {
  // `--git-path` finds the right folder in a linked worktree, where `.git` is a file.
  const names = [APPLYING_PATCHES, ...STATE_FILES.map(([file]) => file)];
  const res = await git({
    cwd,
    args: ['rev-parse', ...names.flatMap((name) => ['--git-path', name])],
    timeoutMs: LOOKUP_TIMEOUT_MS
  });
  if (res.code !== 0) return null;
  const paths = res.stdout.split(/\r?\n/).filter(Boolean);
  if (paths.length !== names.length) return null;
  const [isApplyingPatches, ...isPresent] = paths.map((path) => exists(resolve(cwd, path)));
  if (isApplyingPatches) return null;
  return STATE_FILES.find((_, index) => isPresent[index])?.[1] ?? null;
}

/** Uses `ls-files` because `git diff` rewrites the index, even with optional locks turned off. */
export async function listConflictedFiles(args: {
  cwd: string;
  git: GitRunner;
}): Promise<string[]> {
  const res = await args.git({
    cwd: args.cwd,
    args: ['ls-files', '--unmerged', '-z'],
    timeoutMs: LIST_TIMEOUT_MS
  });
  if (res.code !== 0) return [];
  // Each version of a conflicted file has its own entry: `<mode> <hash> <stage>\t<path>`.
  const entries = res.stdout.split('\0').filter(Boolean);
  return [...new Set(entries.map((entry) => entry.slice(entry.indexOf('\t') + 1)))];
}

/** Reports a stopped merge, rebase, cherry-pick or revert, and files with unresolved conflicts. */
export async function loadOperationState(args: {
  cwd: string;
  git: GitRunner;
  exists?: (path: string) => boolean;
}): Promise<OperationState | null> {
  const { cwd, git, exists = existsSync } = args;
  const [kind, conflictedFiles] = await Promise.all([
    findOperation(cwd, git, exists),
    listConflictedFiles({ cwd, git })
  ]);
  return kind || conflictedFiles.length > 0 ? { kind, conflictedFiles } : null;
}
