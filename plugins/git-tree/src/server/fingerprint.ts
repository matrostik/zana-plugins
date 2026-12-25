import { createHash } from 'node:crypto';
import { stat } from 'node:fs/promises';
import { join } from 'node:path';
import type { GitRunner } from './git-exec.js';
import { findOperation } from './operation-state.js';

const TIMEOUT_MS = 10_000;
/** Enough to notice edits without reading the disk for thousands of generated files. */
const MAX_CHECKED_FILES = 500;

/** How many space-separated fields come before the path, by the first character of an entry. */
const FIELDS_BEFORE_PATH: Record<string, number> = { '1': 8, '2': 9, u: 10, '?': 1 };

/** Lists the changed files in `git status --porcelain=v2 -z` output. */
export function parseChangedPaths(stdout: string): string[] {
  const paths: string[] = [];
  const entries = stdout.split('\0');
  for (let i = 0; i < entries.length; i++) {
    const fieldCount = FIELDS_BEFORE_PATH[entries[i].charAt(0)];
    if (fieldCount === undefined || entries[i].charAt(1) !== ' ') continue;
    paths.push(entries[i].split(' ').slice(fieldCount).join(' '));
    // A rename is followed by its old path, which could itself look like an entry.
    if (entries[i].startsWith('2 ')) i += 1;
  }
  return paths;
}

/** Git reports a modified file the same way after a further edit, so look at the file as well. */
async function describeFiles(cwd: string, paths: string[]): Promise<string[]> {
  return Promise.all(
    paths.slice(0, MAX_CHECKED_FILES).map(async (path) => {
      try {
        const { mtimeMs, size } = await stat(join(cwd, path));
        return `${mtimeMs}:${size}`;
      } catch {
        return 'missing'; // Deleted files are listed too.
      }
    })
  );
}

/**
 * Returns a value that changes when the repository does: its refs, HEAD, a stopped operation, the
 * index, and changed files. It is much cheaper than loading the graph. Null when it cannot be read.
 */
export async function loadFingerprint(args: {
  cwd: string;
  git: GitRunner;
  exists: (path: string) => boolean;
  showUncommittedChanges: boolean;
  showUntrackedFiles: boolean;
}): Promise<string | null> {
  const { cwd, git } = args;
  // Version 2 of the status format includes HEAD and the hash of each staged version.
  const headArgs = args.showUncommittedChanges
    ? ['status', '--porcelain=v2', '--branch', '-z', args.showUntrackedFiles ? '-uall' : '-uno']
    : ['symbolic-ref', '--quiet', 'HEAD'];
  const [refs, head, operation] = await Promise.all([
    git({ cwd, args: ['show-ref', '--head'], timeoutMs: TIMEOUT_MS }),
    git({ cwd, args: headArgs, timeoutMs: TIMEOUT_MS }),
    findOperation(cwd, git, args.exists)
  ]);
  // Exit code 1 only means there are no refs yet, or that HEAD is detached.
  if (refs.code > 1 || head.code > 1) return null;
  const files = args.showUncommittedChanges
    ? await describeFiles(cwd, parseChangedPaths(head.stdout))
    : [];
  return createHash('sha256')
    .update(JSON.stringify([refs.stdout, head.stdout, operation, files]))
    .digest('hex');
}
