import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { createFakePluginHost } from '@zana-ai/zcc-plugin-sdk/testing';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import gitTreePlugin from '../../server.js';
import { parseBlame, parseFileHistory } from '../server/file-history.js';
import { createTempFileGitRunner } from '../server/git-exec.js';
import { readPageSize } from '../server/rpc-args.js';
import type { CommitSearchResult, FileBlame, FileHistory } from '../server/types.js';

const OLD = 'lib/a [1].txt'; // Brackets are wildcards in an ordinary pathspec,
const LOOKALIKE = 'lib/a 1.txt'; // which would then also match this file.
const FILE = 'src/b.txt';

// These tests only read, so they share one repository.
describe('file history, blame and search in a real repository', () => {
  const runGit = createTempFileGitRunner();
  let repo = '';
  let harness: ReturnType<typeof createFakePluginHost>['harness'];
  const hashes: Record<string, string> = {};

  async function git(...args: string[]): Promise<string> {
    const res = await runGit({ cwd: repo, args });
    if (res.code !== 0) throw new Error(`git ${args.join(' ')}: ${res.stderr || res.stdout}`);
    return res.stdout.trim();
  }
  async function write(name: string, text: string | Buffer) {
    await mkdir(dirname(join(repo, name)), { recursive: true });
    await writeFile(join(repo, name), text);
  }
  let minute = 0;
  async function commit(id: string, message: string, author = 'Ann <ann@example.com>') {
    await git('add', '-A');
    const date = `2024-01-01T00:${String(minute++).padStart(2, '0')}:00Z`;
    process.env.GIT_COMMITTER_DATE = date;
    await git('commit', '-m', message, `--author=${author}`, `--date=${date}`);
    delete process.env.GIT_COMMITTER_DATE;
    hashes[id] = await git('rev-parse', 'HEAD');
  }

  beforeAll(async () => {
    repo = await mkdtemp(join(tmpdir(), 'git-tree-history-'));
    await git('init', '-b', 'main');
    for (const [key, value] of [['user.name', 'Test'], ['user.email', 'test@example.com'], ['commit.gpgsign', 'false'], ['core.autocrlf', 'false']]) {
      await git('config', key, value);
    }
    await write(OLD, 'one\ntwo\nthree\nfour\nfive\n');
    await commit('add', 'Add the file');
    await write(LOOKALIKE, 'other\n');
    await commit('other', 'Unrelated');
    await rm(join(repo, OLD));
    await write(FILE, 'one\ntwo\nthree\nfour\nfive\n');
    await commit('rename', 'Move it');
    await write(FILE, 'one\nTWO\nthree\nfour\nfive\n');
    await commit('edit', 'Edit a line\n\nLonger Explanation here', 'Ben <ben@example.com>');
    await git('checkout', '-b', 'side', 'HEAD~1');
    await write('side.txt', 'legacyTimeout\n');
    await commit('side', '100% done -- "quoted"');
    await git('checkout', 'main');
    await write('café b.txt', 'x\n');
    await write('image.bin', Buffer.from([0, 1, 2, 0]));
    await commit('binary', 'Add an image');
    await write(FILE, 'one\nTWO\nthree\nfour\nfive\nsix\n');
    const host = createFakePluginHost({ listProjects: () => [{ id: 'p', name: 'P', path: repo }] } as never);
    await gitTreePlugin(host.zcc);
    harness = host.harness;
  }, 60_000);
  afterAll(() => rm(repo, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 }));

  const call = (method: string, args: object) => harness.callRpc(method, { projectId: 'p', ...args });
  const history = async (args: object) => (await call('getFileHistory', { commitHash: '*', ...args })) as FileHistory;
  const blame = async (args: object) => (await call('getBlame', { commitHash: '*', ...args })) as FileBlame;
  const search = async (query: string, field = 'message', maxCommits?: number) =>
    (await call('searchCommits', { query, field, maxCommits })) as CommitSearchResult;
  const found = async (query: string, field?: string) => (await search(query, field)).commits.map((c) => c.hash);

  it('follows a file through a rename, with its name at the time', async () => {
    const { entries, hasMore } = await history({ filePath: FILE });
    expect(entries.map((e) => [e.commit.hash, e.status, e.oldPath, e.filePath])).toEqual([
      [hashes.edit, 'M', FILE, FILE],
      [hashes.rename, 'R', OLD, FILE],
      [hashes.add, 'A', OLD, OLD]
    ]);
    expect(entries[0].commit).toMatchObject({ subject: 'Edit a line', authorName: 'Ben' });
    expect(hasMore).toBe(false);
  });

  it('starts at the given commit, matches names exactly, and pages', async () => {
    const early = await history({ filePath: OLD, commitHash: hashes.other });
    expect(early.entries.map((e) => e.commit.hash)).toEqual([hashes.add]);
    const page = await history({ filePath: FILE, maxCommits: 2 });
    expect(page.entries).toHaveLength(2);
    expect(page.hasMore).toBe(true);
    expect((await history({ filePath: 'never.txt' })).entries).toEqual([]);
    await expect(history({ filePath: '../x' })).rejects.toThrow(/normalized/);
    await expect(history({ filePath: FILE, commitHash: '--all' })).rejects.toThrow(/cannot start with/);
  });

  it('blames the file on disk, including lines that are not committed', async () => {
    const { ranges } = await blame({ filePath: FILE });
    expect(ranges.map((r) => [r.commit?.hash ?? null, r.filePath, r.startLine, r.lines])).toEqual([
      [hashes.add, OLD, 1, ['one']],
      [hashes.edit, FILE, 2, ['TWO']],
      [hashes.add, OLD, 3, ['three', 'four', 'five']],
      [null, FILE, 6, ['six']]
    ]);
    expect(ranges[1].commit).toMatchObject({ authorName: 'Ben', subject: 'Edit a line', authorDate: 1704067380 });
  });

  it('blames an older commit, a range, and a binary file, and reports a missing file', async () => {
    const old = await blame({ filePath: FILE, commitHash: hashes.rename });
    expect(old.ranges.map((r) => [r.commit?.hash, r.lines.length])).toEqual([[hashes.add, 5]]);
    expect(await blame({ filePath: 'image.bin', commitHash: 'HEAD' })).toEqual({ isBinary: true, ranges: [] });
    await expect(blame({ filePath: 'never.txt' })).rejects.toThrow(/no such path/i);
  });

  it('names a file with accents as it is on disk', async () => {
    const { ranges } = await blame({ filePath: 'café b.txt' });
    expect(ranges.map((r) => r.filePath)).toEqual(['café b.txt']);
    expect((await history({ filePath: 'café b.txt' })).entries[0].filePath).toBe('café b.txt');
  });

  it('searches messages, authors and hashes on every branch, ignoring case', async () => {
    expect(await found('longer explanation')).toEqual([hashes.edit]);
    expect(await found('BEN@example')).toEqual([hashes.edit]);
    expect(await found(hashes.side.slice(0, 8))).toEqual([hashes.side]);
    expect(await found('100% done -- "quoted"')).toEqual([hashes.side]);
    expect(await found('.*')).toEqual([]);
    expect(await found('deadbeef')).toEqual([]);
    // Matches the author of five commits and the message of the sixth: newest first, each once.
    expect(await found('an')).toEqual([hashes.binary, hashes.side, hashes.edit, hashes.rename, hashes.other, hashes.add]);
    const page = await search('ann', 'message', 2);
    expect(page.commits.map((c) => c.hash)).toEqual([hashes.binary, hashes.side]);
    expect(page.hasMore).toBe(true);
  });

  it('searches for code that was added or removed, respecting case', async () => {
    expect(await found('legacyTimeout', 'code')).toEqual([hashes.side]);
    expect(await found('legacytimeout', 'code')).toEqual([]);
    expect(await found('--all', 'code')).toEqual([]);
    await expect(search('  ')).rejects.toThrow(/Enter something/);
    await expect(search('a\nb')).rejects.toThrow(/single line/);
  });

  it('offers the same from the CLI', async () => {
    const cli = async (...argv: string[]) => {
      const res = await harness.runCli(argv, { projectId: 'p' });
      return res.exitCode === 0 ? JSON.parse(res.stdout ?? '') : res.stderr;
    };
    expect((await cli('history', '--file', FILE, '--max-count', '1')).entries).toHaveLength(1);
    const ranged = await cli('blame', '--file', FILE, '--lines', '2,3');
    expect(ranged.ranges.map((r: { startLine: number }) => r.startLine)).toEqual([2, 3]);
    expect((await cli('search', 'legacyTimeout', '--in', 'code')).commits).toHaveLength(1);
    expect(await cli('history')).toMatch(/Missing --file/);
    expect(await cli('blame')).toMatch(/Missing --file/);
    expect(await cli('blame', '--file', FILE, '--lines', '2;rm')).toMatch(/range such as/);
    expect(await cli('search', 'x', '--in', 'files')).toMatch(/Expected message or code/);
    expect(await cli('search')).toMatch(/Enter something/);
  });

  it('offers the same to agents', async () => {
    const tool = harness.agentTools.find((t: { name: string }) => t.name === 'git_tree_inspect')!;
    const inspect = (input: object) => tool.execute(input, { projectId: 'p' } as never) as Promise<never>;
    expect((await inspect({ action: 'history', filePath: FILE }) as FileHistory).entries).toHaveLength(3);
    expect((await inspect({ action: 'blame', filePath: FILE, lines: '2,2' }) as FileBlame).ranges).toHaveLength(1);
    expect((await inspect({ action: 'search', query: 'legacyTimeout', searchIn: 'code' }) as CommitSearchResult).commits).toHaveLength(1);
    await expect(inspect({ action: 'history' })).rejects.toThrow(/filePath is required/);
  });
});

describe('parsers', () => {
  it('returns nothing for empty output', () => {
    expect(parseFileHistory('')).toEqual([]);
    expect(parseBlame('')).toEqual({ isBinary: false, ranges: [] });
  });

  it('undoes the quoting of file names in blame', () => {
    const output = `${'a'.repeat(40)} 1 1 1\nfilename "a\\t\\"b\\"\\\\c\\001.txt"\n\tline\n`;
    expect(parseBlame(output).ranges[0].filePath).toBe('a\t"b"\\c\x01.txt');
  });

  it('limits the page size and falls back for anything that is not a number', () => {
    expect([5000, 0, 2.9, '7', 'x', undefined, Number.NaN].map((v) => readPageSize(v))).toEqual([1000, 1, 2, 7, 100, 100, 100]);
  });
});
