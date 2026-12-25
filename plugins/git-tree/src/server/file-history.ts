import { parseDiffStatAndStatus } from './git-details-diff.js';
import { assertSafeGitToken, type GitRunner } from './git-exec.js';
import {
  GIT_LOG_FORMAT,
  GIT_LOG_WITH_FILES_FORMAT,
  parseGitLogOutput,
  RECORD_SEP
} from './git-log-parser.js';
import { validateRepoRelativeFilePath } from './project-repos.js';
import {
  UNCOMMITTED_COMMIT_HASH,
  type BlameRange,
  type CommitSearchField,
  type CommitSearchResult,
  type FileBlame,
  type FileHistory,
  type FileHistoryEntry,
  type GitCommitNode
} from './types.js';

/** These walk the whole history, which takes a while in a large repository. */
const HISTORY_TIMEOUT_MS = 60_000;
const ABBREVIATED_HASH_LENGTH = 8;
const UNCOMMITTED_LINE_HASH = /^0+$/;

interface GitTarget {
  cwd: string;
  git: GitRunner;
}

async function runHistoryCommand({ cwd, git }: GitTarget, args: string[]): Promise<string> {
  // File names may contain wildcard characters. `--follow` does not accept `:(literal)` paths.
  // Blame has no `-z`, so it is told not to escape non-ASCII names.
  const res = await git({
    cwd,
    args: ['--literal-pathspecs', '-c', 'core.quotePath=false', ...args],
    timeoutMs: HISTORY_TIMEOUT_MS
  });
  if (res.code !== 0) throw new Error(res.stderr.trim() || `git ${args[0]} failed.`);
  return res.stdout;
}

const parseCommits = (stdout: string): GitCommitNode[] => parseGitLogOutput(stdout, new Map(), null);

/** Parses `git log --name-status -z` output in `GIT_LOG_WITH_FILES_FORMAT`, for a single file. */
export function parseFileHistory(stdout: string): FileHistoryEntry[] {
  return stdout.split(RECORD_SEP).flatMap((record) => {
    const headerEnd = record.indexOf('\0');
    const header = headerEnd < 0 ? record : record.slice(0, headerEnd);
    const nameStatus = headerEnd < 0 ? '' : record.slice(headerEnd + 1).replace(/^\n/, '');
    const [commit] = parseCommits(header);
    const [change] = parseDiffStatAndStatus('', nameStatus);
    if (!commit || !change) return [];
    return [{ commit, filePath: change.newPath, oldPath: change.oldPath, status: change.status }];
  });
}

/** Lists the commits that changed a file, newest first, starting at a commit or at HEAD. */
export async function loadFileHistory(
  args: GitTarget & { commitHash: string; filePath: string; maxCommits: number }
): Promise<FileHistory> {
  const filePath = validateRepoRelativeFilePath(args.filePath);
  const start =
    args.commitHash === UNCOMMITTED_COMMIT_HASH
      ? 'HEAD'
      : assertSafeGitToken(args.commitHash, 'commit');
  const stdout = await runHistoryCommand(args, [
    'log',
    '--follow',
    `--max-count=${args.maxCommits + 1}`,
    `--format=${GIT_LOG_WITH_FILES_FORMAT}`,
    '--name-status',
    '-z',
    start,
    '--',
    filePath
  ]);
  const entries = parseFileHistory(stdout);
  return {
    entries: entries.slice(0, args.maxCommits),
    hasMore: entries.length > args.maxCommits
  };
}

const ESCAPED_CHARS: Record<string, string> = {
  a: '\x07', b: '\b', t: '\t', n: '\n', v: '\v', f: '\f', r: '\r'
};

/** Undoes the quoting git applies to names with quotes, backslashes or control characters. */
function unquotePath(name: string): string {
  if (!name.startsWith('"')) return name;
  return name.slice(1, -1).replace(/\\([0-7]{3}|.)/g, (_, code: string) =>
    code.length === 3 ? String.fromCharCode(parseInt(code, 8)) : (ESCAPED_CHARS[code] ?? code)
  );
}

/** Parses `git blame --porcelain`, which describes each commit only the first time it appears. */
export function parseBlame(stdout: string): FileBlame {
  const commits = new Map<string, Record<string, string>>();
  const ranges: BlameRange[] = [];
  let hash = '';
  let lineNumber = 0;

  for (const line of stdout.split('\n')) {
    if (line.startsWith('\t')) {
      addBlameLine(ranges, hash, commits.get(hash) ?? {}, lineNumber, line.slice(1).replace(/\r$/, ''));
      continue;
    }
    const header = /^([0-9a-f]{40,64}) \d+ (\d+)/.exec(line);
    if (header) {
      hash = header[1];
      lineNumber = Number(header[2]);
      if (!commits.has(hash)) commits.set(hash, {});
      continue;
    }
    const space = line.indexOf(' ');
    const info = commits.get(hash);
    if (info && space > 0) info[line.slice(0, space)] = line.slice(space + 1);
  }
  return { isBinary: false, ranges };
}

/** Adds a line to the last range, or starts a new one when its commit or file name differs. */
function addBlameLine(
  ranges: BlameRange[],
  hash: string,
  info: Record<string, string>,
  lineNumber: number,
  text: string
): void {
  const isCommitted = !UNCOMMITTED_LINE_HASH.test(hash);
  const filePath = unquotePath(info.filename ?? '');
  const last = ranges.at(-1);
  if (last && (last.commit?.hash ?? null) === (isCommitted ? hash : null) && last.filePath === filePath) {
    last.lines.push(text);
    return;
  }
  ranges.push({
    commit: isCommitted
      ? {
          hash,
          abbreviatedHash: hash.slice(0, ABBREVIATED_HASH_LENGTH),
          authorName: info.author ?? '',
          authorDate: Number(info['author-time']) || 0,
          subject: info.summary ?? ''
        }
      : null,
    filePath,
    startLine: lineNumber,
    lines: [text]
  });
}

/** Finds the commit that last changed each line of a file, at a commit or as it is on disk. */
export async function loadFileBlame(
  args: GitTarget & { commitHash: string; filePath: string; lines?: string }
): Promise<FileBlame> {
  const filePath = validateRepoRelativeFilePath(args.filePath);
  if (args.lines && !/^\d+,\d+$/.test(args.lines)) {
    throw new Error('Lines must be a range such as 10,40.');
  }
  // Without a commit, git reads the file on disk and marks lines that are not committed yet.
  const revision =
    args.commitHash === UNCOMMITTED_COMMIT_HASH
      ? []
      : [assertSafeGitToken(args.commitHash, 'commit')];
  const stdout = await runHistoryCommand(args, [
    'blame',
    '--porcelain',
    ...(args.lines ? [`-L${args.lines}`] : []),
    ...revision,
    '--',
    filePath
  ]);
  return stdout.includes('\0') ? { isBinary: true, ranges: [] } : parseBlame(stdout);
}

/**
 * Searches all branches, remote branches and tags, ignoring case. `message` looks in the message,
 * author and hash; `code` finds commits that added or removed the text, and respects case.
 */
export async function searchCommits(
  args: GitTarget & { query: string; field: CommitSearchField; maxCommits: number }
): Promise<CommitSearchResult> {
  const query = args.query.trim();
  if (!query) throw new Error('Enter something to search for.');
  if (/[\0\r\n]/.test(query)) throw new Error('Search for a single line of text.');

  const head = await args.git({ cwd: args.cwd, args: ['rev-parse', '--verify', '--quiet', 'HEAD'] });
  const everywhere = ['--branches', '--remotes', '--tags', ...(head.code === 0 ? ['HEAD'] : [])];
  const log = async (...filters: string[]) =>
    parseCommits(
      await runHistoryCommand(args, [
        'log',
        `--max-count=${args.maxCommits + 1}`,
        `--format=${GIT_LOG_FORMAT}`,
        ...filters,
        ...everywhere,
        '--'
      ])
    );

  // Git combines `--grep` and `--author` with "and", so they need separate searches.
  const found =
    args.field === 'code'
      ? await log(`-S${query}`)
      : (
          await Promise.all([
            findByHash(args, query),
            log('-i', '--fixed-strings', `--grep=${query}`),
            log('-i', '--fixed-strings', `--author=${query}`)
          ])
        ).flat();
  const commits = [...new Map(found.map((commit) => [commit.hash, commit])).values()].sort(
    (a, b) => b.commitDate - a.commitDate
  );
  return {
    commits: commits.slice(0, args.maxCommits),
    hasMore: commits.length > args.maxCommits
  };
}

async function findByHash({ cwd, git }: GitTarget, query: string): Promise<GitCommitNode[]> {
  if (!/^[0-9a-f]{4,64}$/i.test(query)) return [];
  // Fails when there is no such commit, which is an ordinary search without a match.
  const res = await git({
    cwd,
    args: ['log', '--max-count=1', `--format=${GIT_LOG_FORMAT}`, `${query}^{commit}`, '--']
  });
  return res.code === 0 ? parseCommits(res.stdout) : [];
}
