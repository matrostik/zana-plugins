import type { GitActionKind, GitActionOf } from '../../shared/git-action.js';
import type { GitRunner } from '../git-exec.js';
import type { GitGraphGlobalSettings } from '../types.js';

export interface GitActionOutcome {
  ok: boolean;
  stdout: string;
  stderr: string;
  error?: string;
  notice?: string;
}

export type SigningSettings = Partial<Pick<GitGraphGlobalSettings, 'signCommits' | 'signTags'>>;

export interface GitActionContext {
  cwd: string;
  git: GitRunner;
  signing: SigningSettings;
}

/** One handler for each of the given action kinds. */
export type GitActionHandlers<K extends GitActionKind> = {
  [Kind in K]: (ctx: GitActionContext, action: GitActionOf<Kind>) => Promise<GitActionOutcome>;
};

/** For commands that contact a remote. */
export const NETWORK_TIMEOUT_MS = 60_000;
const DEFAULT_TIMEOUT_MS = 45_000;

/** Runs one git command and turns a non-zero exit into a failed outcome with a readable error. */
export async function runGit(
  ctx: GitActionContext,
  args: string[],
  timeoutMs = DEFAULT_TIMEOUT_MS
): Promise<GitActionOutcome> {
  const res = await ctx.git({ cwd: ctx.cwd, args, timeoutMs });
  const outcome = { ok: res.code === 0, stdout: res.stdout, stderr: res.stderr };
  if (outcome.ok) return outcome;
  return {
    ...outcome,
    error:
      res.stderr.trim() || res.stdout.trim() || `git ${args[0]} failed (exit ${res.code})`
  };
}

/** An action refused before running git. */
export function refuse(error: string, stderr = ''): GitActionOutcome {
  return { ok: false, stdout: '', stderr, error };
}

/**
 * Names exactly one file. Paths from git start at the repository root and may contain wildcard
 * characters, or begin with `-` or `:`.
 */
export function literalPathspec(filePath: string): string {
  return `:(top,literal)${filePath}`;
}

/** Builds an argument list from flags that apply only when their condition holds. */
export function flags(...pairs: Array<[enabled: unknown, flag: string]>): string[] {
  return pairs.filter(([enabled]) => Boolean(enabled)).map(([, flag]) => flag);
}
