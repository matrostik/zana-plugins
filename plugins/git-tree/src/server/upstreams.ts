import type { GitRunner } from './git-exec.js';
import type { BranchUpstream } from './types.js';

const FIELD_SEP = '\x1f';
/** Counting is slow with many branches far from their upstream; the graph is shown without it then. */
const COUNT_TIMEOUT_MS = 8_000;
const FORMAT = ['%(refname:lstrip=2)', '%(upstream:lstrip=2)', '%(upstream:track,nobracket)'].join(
  FIELD_SEP
);

/** Parses lines of branch, upstream, and `ahead 1, behind 2`, `gone`, or nothing when even. */
export function parseUpstreams(stdout: string): Map<string, BranchUpstream> {
  const upstreams = new Map<string, BranchUpstream>();
  for (const line of stdout.split(/\r?\n/)) {
    const [branch, name, track = ''] = line.split(FIELD_SEP);
    if (!branch || !name) continue;
    const count = (word: string) => Number(new RegExp(`${word} (\\d+)`).exec(track)?.[1] ?? 0);
    upstreams.set(branch, {
      name,
      ahead: count('ahead'),
      behind: count('behind'),
      gone: track.trim() === 'gone'
    });
  }
  return upstreams;
}

/** Compares every local branch with its upstream, as of the last fetch. */
export async function loadUpstreams(args: {
  cwd: string;
  git: GitRunner;
}): Promise<Map<string, BranchUpstream>> {
  const res = await args.git({
    cwd: args.cwd,
    args: ['for-each-ref', `--format=${FORMAT}`, 'refs/heads'],
    timeoutMs: COUNT_TIMEOUT_MS
  });
  return parseUpstreams(res.code === 0 ? res.stdout : '');
}
