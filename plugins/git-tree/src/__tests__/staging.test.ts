import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createFakePluginHost } from '@zana-ai/zcc-plugin-sdk/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import gitTreePlugin from '../../server.js';
import { executeGitAction } from '../server/git-actions.js';
import { createTempFileGitRunner, type GitRunner } from '../server/git-exec.js';
import type { GitCommitDetails, GitFileContent, GitFileDiff } from '../server/types.js';
import { parseGitAction, type GitAction } from '../shared/git-action.js';

const FILE = 'a [1].txt'; // Brackets are wildcards in an ordinary pathspec,
const LOOKALIKE = 'a 1.txt'; // which would then also match this file.

describe('staging in a real repository', () => {
  const runGit = createTempFileGitRunner();
  let repo = '';
  let harness: ReturnType<typeof createFakePluginHost>['harness'];

  async function git(...args: string[]): Promise<string> {
    const res = await runGit({ cwd: repo, args });
    if (res.code !== 0) throw new Error(`git ${args.join(' ')}: ${res.stderr || res.stdout}`);
    return res.stdout.trimEnd();
  }
  const write = (name: string, text: string) => writeFile(join(repo, name), text, 'utf8');
  const read = async (name: string) => (await readFile(join(repo, name), 'utf8')).replace(/\r/g, '');
  const status = async () => (await git('status', '--porcelain', '-uall')).split('\n').filter(Boolean);
  const call = (method: string, args: object = {}) => harness.callRpc(method, { projectId: 'p', ...args });
  const run = (action: GitAction) => call('runGitAction', { action });
  const details = async () =>
    ((await call('getCommitDetails', { commitHash: '*' })) as { details: GitCommitDetails }).details;
  const changes = async () => (await details()).fileChanges;
  const diffLines = async (filePath: string, staged?: boolean) => {
    const diff = (await call('getFileDiff', { commitHash: '*', filePath, staged })) as GitFileDiff;
    return diff.hunks.flatMap((h) => h.lines).filter((l) => l.type !== 'context' && l.type !== 'meta')
      .map((l) => `${l.type}:${l.content}`);
  };
  const content = async (staged?: boolean) =>
    ((await call('getFileContent', { commitHash: '*', filePath: FILE, staged })) as GitFileContent).content;

  async function makeRepo(withCommit: boolean) {
    repo = await mkdtemp(join(tmpdir(), 'git-tree-staging-'));
    await git('init', '-b', 'main');
    await git('config', 'user.name', 'Test');
    await git('config', 'user.email', 'test@example.com');
    await git('config', 'commit.gpgsign', 'false');
    await git('config', 'core.autocrlf', 'false');
    if (withCommit) {
      await write(FILE, 'base\n');
      await write(LOOKALIKE, 'base\n');
      await git('add', '-A');
      await git('commit', '-m', 'base');
    }
    const host = createFakePluginHost({ listProjects: () => [{ id: 'p', name: 'P', path: repo }] } as never);
    await gitTreePlugin(host.zcc);
    harness = host.harness;
  }
  /** Leaves FILE with one staged and one further unstaged edit. */
  async function partlyStage() {
    await write(FILE, 'staged\n');
    await git('add', '-A');
    await write(FILE, 'staged\nunstaged\n');
  }

  beforeEach(() => makeRepo(true), 30_000);
  afterEach(() => rm(repo, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 }));

  it('shows a partly staged file once per side, each with its own diff and content', async () => {
    await partlyStage();
    expect(await changes()).toMatchObject([
      { newPath: FILE, staged: true, additions: 1, deletions: 1 },
      { newPath: FILE, staged: false, additions: 1, deletions: 0 }
    ]);
    expect((await details()).subject).toBe('Uncommitted Changes (1)');
    expect(await diffLines(FILE, true)).toEqual(['del:base', 'add:staged']);
    expect(await diffLines(FILE, false)).toEqual(['add:unstaged']);
    expect(await diffLines(FILE)).toEqual(['del:base', 'add:staged', 'add:unstaged']);
    expect(await content(true)).toBe('staged\n');
    expect(await content(false)).toBe('staged\nunstaged\n');
  });

  it('stages and unstages only the named file', async () => {
    await write(FILE, 'x\n');
    await write(LOOKALIKE, 'x\n');
    await run({ kind: 'stage-files', filePaths: [FILE] });
    expect(await status()).toEqual([` M "${LOOKALIKE}"`, `M  "${FILE}"`]);
    // A second click before the list refreshes does no harm.
    await run({ kind: 'stage-files', filePaths: [FILE] });
    await run({ kind: 'unstage-files', filePaths: [FILE] });
    expect(await status()).toEqual([` M "${LOOKALIKE}"`, ` M "${FILE}"`]);
  });

  it('stages and unstages new, deleted and renamed files', async () => {
    await write('new.txt', 'new\n');
    await rm(join(repo, LOOKALIKE));
    await run({ kind: 'stage-files', filePaths: ['new.txt', LOOKALIKE] });
    expect((await changes()).map((c) => [c.newPath, c.status, c.staged])).toEqual([
      [LOOKALIKE, 'D', true],
      ['new.txt', 'A', true]
    ]);
    await run({ kind: 'unstage-files', filePaths: ['new.txt', LOOKALIKE] });
    expect(await status()).toEqual([` D "${LOOKALIKE}"`, '?? new.txt']);

    await git('checkout', '--', LOOKALIKE);
    await write(LOOKALIKE, 'a long enough line to be recognised as a rename\n');
    await git('commit', '-am', 'longer');
    await rename(join(repo, LOOKALIKE), join(repo, 'moved.txt'));
    await run({ kind: 'stage-files', filePaths: ['moved.txt', LOOKALIKE] });
    expect((await changes()).find((c) => c.status === 'R')).toMatchObject({ oldPath: LOOKALIKE, newPath: 'moved.txt', staged: true });
    await run({ kind: 'unstage-files', filePaths: ['moved.txt'] });
    expect(await status()).toEqual([` D "${LOOKALIKE}"`, '?? moved.txt', '?? new.txt']);
  });

  it('discards unstaged edits and deletions but keeps what is staged', async () => {
    await partlyStage();
    await write(LOOKALIKE, 'keep me\n');
    await run({ kind: 'discard-files', filePaths: [FILE] });
    expect(await read(FILE)).toBe('staged\n');
    expect(await read(LOOKALIKE)).toBe('keep me\n');
    await expect(run({ kind: 'discard-files', filePaths: [FILE] })).rejects.toThrow(/no unstaged changes/);

    await rm(join(repo, LOOKALIKE));
    await run({ kind: 'discard-files', filePaths: [LOOKALIKE] });
    expect(await read(LOOKALIKE)).toBe('base\n');
  });

  it('deletes only the untracked file that is discarded', async () => {
    await mkdir(join(repo, 'dir'));
    await write('dir/b [2].tmp', 'x');
    await write('dir/b 2.tmp', 'x');
    await run({ kind: 'discard-files', filePaths: ['dir/b [2].tmp'] });
    expect(existsSync(join(repo, 'dir/b [2].tmp'))).toBe(false);
    expect(existsSync(join(repo, 'dir/b 2.tmp'))).toBe(true);
  });

  it('refuses to discard anything when one file cannot be restored', async () => {
    await write('intent.txt', 'only copy\n');
    await git('add', '-N', 'intent.txt');
    await write(FILE, 'edit\n');
    await expect(run({ kind: 'discard-files', filePaths: [FILE, 'intent.txt'] })).rejects.toThrow(/no saved version/);
    expect(await read('intent.txt')).toBe('only copy\n');
    expect(await read(FILE)).toBe('edit\n');

    await mkdir(join(repo, 'nested'));
    await runGit({ cwd: join(repo, 'nested'), args: ['init'] });
    await expect(run({ kind: 'discard-files', filePaths: ['nested/'] })).rejects.toThrow(/separate repository/);
    expect(existsSync(join(repo, 'nested/.git'))).toBe(true);
  });

  it('commits only what is staged, with a message of several lines', async () => {
    await partlyStage();
    await run({ kind: 'commit-staged', message: 'Subject\n\nFirst line\nSecond line' });
    expect(await git('log', '-1', '--format=%B')).toMatch(/^Subject\n\nFirst line\nSecond line\s*$/);
    expect(await git('show', `HEAD:${FILE}`)).toBe('staged');
    expect(await status()).toEqual([` M "${FILE}"`]);
    await expect(run({ kind: 'commit-staged', message: ' ' })).rejects.toThrow(/message is required/);
    await expect(run({ kind: 'commit-staged', message: 'nothing staged' })).rejects.toThrow();
  });

  it('amends the last commit without adding unstaged files', async () => {
    const parentCount = await git('rev-list', '--count', 'HEAD');
    await partlyStage();
    await run({ kind: 'commit-staged', message: 'better', amend: true });
    expect(await git('rev-list', '--count', 'HEAD')).toBe(parentCount);
    expect(await git('log', '-1', '--format=%s')).toBe('better');
    expect(await git('show', `HEAD:${FILE}`)).toBe('staged');
    expect(await status()).toEqual([` M "${FILE}"`]);
  });

  it('stages, unstages and commits before the first commit', async () => {
    await rm(repo, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
    await makeRepo(false);
    await write(FILE, 'one\n');
    await run({ kind: 'stage-files', filePaths: [FILE] });
    expect(await changes()).toMatchObject([{ status: 'A', staged: true, additions: 1 }]);
    expect(await diffLines(FILE, true)).toEqual(['add:one']);
    await run({ kind: 'unstage-files', filePaths: [FILE] });
    expect(await changes()).toMatchObject([{ status: 'U', staged: false, untracked: true }]);
    expect(await diffLines(FILE, false)).toEqual(['add:one']);
    await run({ kind: 'stage-files', filePaths: [FILE] });
    await run({ kind: 'commit-staged', message: 'first' });
    expect(await git('log', '--format=%s')).toBe('first');
  });

  it('leaves conflicted files alone and does not commit them', async () => {
    await git('checkout', '-b', 'dev');
    await write(FILE, 'dev\n');
    await git('commit', '-am', 'dev');
    await git('checkout', 'main');
    await write(FILE, 'main\n');
    await git('commit', '-am', 'main');
    const head = await git('rev-parse', 'HEAD');
    await expect(run({ kind: 'merge', target: 'dev' })).rejects.toThrow();

    for (const kind of ['stage-files', 'unstage-files', 'discard-files'] as const) {
      await expect(run({ kind, filePaths: [FILE] })).rejects.toThrow(/has conflicts/);
    }
    await expect(run({ kind: 'commit-staged', message: 'm' })).rejects.toThrow(/Resolve the conflicted files/);
    await expect(run({ kind: 'commit-uncommitted', message: 'm' })).rejects.toThrow(/Resolve the conflicted files/);
    expect(await read(FILE)).toContain('<<<<<<<');
    expect(await git('rev-parse', 'HEAD')).toBe(head);

    await write(FILE, 'resolved\n');
    await run({ kind: 'mark-resolved', filePath: FILE });
    await expect(run({ kind: 'commit-staged', message: 'm', amend: true })).rejects.toThrow(/Cannot amend while a merge/);
  }, 30_000);
});

describe('staging actions with a scripted git', () => {
  const scripted = (status: string, code = 0) =>
    vi.fn(async ({ args }: { args: string[] }) => ({
      code: args[0] === 'status' ? code : 0,
      stdout: args[0] === 'status' ? status : '',
      stderr: code ? 'broken' : ''
    }));
  const run = (git: ReturnType<typeof scripted>, action: Record<string, unknown>) =>
    executeGitAction({ cwd: '/r', git: git as unknown as GitRunner, action: parseGitAction(action) });

  it('splits a long list of files over several commands', async () => {
    const names = Array.from({ length: 600 }, (_, i) => `${'folder/'.repeat(12)}${i}.txt`);
    const git = scripted(names.map((n) => ` M ${n}\0`).join(''));
    expect((await run(git, { kind: 'stage-files', filePaths: names })).ok).toBe(true);
    const adds = git.mock.calls.map(([{ args }]) => args).filter((args) => args[0] === 'add');
    expect(adds.length).toBeGreaterThan(1);
    expect(Math.max(...adds.map((args) => args.join(' ').length))).toBeLessThan(32_000);
    expect(adds.flatMap((args) => args.slice(3))).toEqual(names.map((n) => `:(top,literal)${n}`));
  });

  it('refuses without files, and reports a failed status', async () => {
    const git = scripted('');
    for (const filePaths of [undefined, [], 'a.txt', [3, '']]) {
      expect((await run(git, { kind: 'discard-files', filePaths })).error).toBe('No files were selected.');
    }
    expect(git).not.toHaveBeenCalled();
    expect((await run(scripted('', 128), { kind: 'stage-files', filePaths: ['a'] })).error).toBe('broken');
  });

  it('never passes on a path that git did not report', async () => {
    const git = scripted(' M a.txt\0');
    const res = await run(git, { kind: 'discard-files', filePaths: ['../a.txt', ' a.txt', '.'] });
    expect(res.ok).toBe(false);
    expect(git).toHaveBeenCalledTimes(1);
  });
});
