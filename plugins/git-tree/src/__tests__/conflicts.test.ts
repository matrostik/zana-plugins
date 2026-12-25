import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createFakePluginHost } from '@zana-ai/zcc-plugin-sdk/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import gitTreePlugin from '../../server.js';
import { createTempFileGitRunner } from '../server/git-exec.js';
import type { GitCommitDetails, LoadGraphDataResult } from '../server/types.js';
import type { GitAction, GitOperation } from '../shared/git-action.js';

const FILE = 'a [1].txt'; // Brackets are wildcards in an ordinary pathspec.

describe('conflicts in a real repository', () => {
  const runGit = createTempFileGitRunner();
  let root = '';
  let repo = '';
  let harness: ReturnType<typeof createFakePluginHost>['harness'];

  async function git(...args: string[]): Promise<string> {
    const res = await runGit({ cwd: repo, args });
    if (res.code !== 0) throw new Error(`git ${args.join(' ')}: ${res.stderr || res.stdout}`);
    return res.stdout.trim();
  }
  const write = (text: string) => writeFile(join(repo, FILE), text, 'utf8');
  async function commit(text: string, message: string) {
    await write(text);
    await git('add', '-A');
    await git('commit', '-m', message);
  }
  async function openPlugin(path: string) {
    const host = createFakePluginHost({ listProjects: () => [{ id: 'p', name: 'P', path }] } as never);
    await gitTreePlugin(host.zcc);
    harness = host.harness;
  }
  const run = (action: GitAction) => harness.callRpc('runGitAction', { projectId: 'p', action });
  const operation = async () =>
    ((await harness.callRpc('loadGraph', { projectId: 'p' })) as LoadGraphDataResult).operation;
  const changes = async () =>
    ((await harness.callRpc('getCommitDetails', { projectId: 'p', commitHash: '*' })) as { details: GitCommitDetails })
      .details.fileChanges;

  /** Starts each operation so that it stops on FILE. */
  const conflict: Record<GitOperation, () => Promise<unknown>> = {
    merge: () => run({ kind: 'merge', target: 'dev' }),
    rebase: () => run({ kind: 'rebase', onto: 'dev' }),
    'cherry-pick': () => run({ kind: 'cherry-pick', commitHash: 'dev' }),
    revert: () => run({ kind: 'revert-commit', commitHash: 'main~1' })
  };
  const operations = Object.keys(conflict) as GitOperation[];

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), 'git-tree-conflicts-'));
    repo = root;
    await git('init', '-b', 'main', 'repo');
    repo = join(root, 'repo');
    await git('config', 'user.name', 'Test');
    await git('config', 'user.email', 'test@example.com');
    await git('config', 'commit.gpgsign', 'false');
    // Would fail any command that tried to open an editor.
    await git('config', 'core.editor', 'false');
    await commit('base\n', 'base');
    await git('checkout', '-b', 'dev');
    await commit('dev\n', 'dev change');
    await git('checkout', 'main');
    await commit('one\n', 'main one');
    await commit('two\n', 'main two');
    await openPlugin(repo);
  }, 30_000);

  afterEach(() => rm(root, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 }));

  it.each(operations)('reports a stopped %s and aborts it', async (kind) => {
    const before = await git('rev-parse', 'HEAD');
    expect(await operation()).toBeNull();
    await expect(conflict[kind]()).rejects.toThrow();
    expect(await operation()).toEqual({ kind, conflictedFiles: [FILE] });
    await run({ kind: 'operation-abort', operation: kind });
    expect(await operation()).toBeNull();
    expect(await git('rev-parse', 'HEAD')).toBe(before);
    expect(await git('status', '--porcelain')).toBe('');
  }, 30_000);

  it.each(operations)('continues a %s once its files are resolved', async (kind) => {
    await expect(conflict[kind]()).rejects.toThrow();
    // Rebasing two commits stops once for each.
    for (let round = 0; round < 3 && (await operation()); round++) {
      await expect(run({ kind: 'operation-continue', operation: kind })).rejects.toThrow();
      await expect(run({ kind: 'mark-resolved', filePath: FILE })).rejects.toThrow(/conflict markers/);
      await write(`resolved ${round}\n`);
      await run({ kind: 'mark-resolved', filePath: FILE });
      expect(await operation()).toEqual({ kind, conflictedFiles: [] });
      await run({ kind: 'operation-continue', operation: kind }).catch(() => undefined);
    }
    expect(await operation()).toBeNull();
    expect(await readFile(join(repo, FILE), 'utf8')).toMatch(/^resolved/);
    expect(await git('status', '--porcelain')).toBe('');
  }, 30_000);

  it('skips a cherry-pick but refuses to skip a merge', async () => {
    await expect(conflict['cherry-pick']()).rejects.toThrow();
    await run({ kind: 'operation-skip', operation: 'cherry-pick' });
    expect(await operation()).toBeNull();
    await expect(conflict.merge()).rejects.toThrow();
    await expect(run({ kind: 'operation-skip', operation: 'merge' })).rejects.toThrow(/cannot be skipped/);
    expect((await operation())?.kind).toBe('merge');
  }, 30_000);

  it('refuses to continue or abort an operation that is not in progress', async () => {
    await expect(run({ kind: 'operation-abort', operation: 'rebase' })).rejects.toThrow('No rebase is in progress.');
    await expect(run({ kind: 'operation-continue' } as never)).rejects.toThrow(/No git operation/);
  });

  it('marks conflicted files in the details, not as staged', async () => {
    await expect(conflict.merge()).rejects.toThrow();
    const [change] = await changes();
    expect(change).toMatchObject({ newPath: FILE, conflicted: true });
    expect(change.staged).toBeUndefined();
  });

  it('reports conflicts from a stash pop, which has nothing to continue', async () => {
    await write('stashed\n');
    await git('stash');
    await commit('three\n', 'main three');
    await expect(run({ kind: 'stash-pop' })).rejects.toThrow();
    expect(await operation()).toEqual({ kind: null, conflictedFiles: [FILE] });
  });

  it('can resolve a modify/delete conflict by deleting the file', async () => {
    await git('checkout', '-b', 'gone', 'main~2');
    await git('rm', FILE);
    await git('commit', '-m', 'remove');
    await expect(conflict.merge()).rejects.toThrow();
    expect((await operation())?.conflictedFiles).toEqual([FILE]);
    await rm(join(repo, FILE), { force: true });
    await run({ kind: 'mark-resolved', filePath: FILE });
    await run({ kind: 'operation-continue', operation: 'merge' });
    expect(await operation()).toBeNull();
    expect(await git('ls-files')).toBe('');
  });

  it('finds the operation in a linked worktree', async () => {
    await git('worktree', 'add', '-b', 'side', join(root, 'side'));
    repo = join(root, 'side');
    await openPlugin(repo);
    await expect(conflict.merge()).rejects.toThrow();
    expect(await operation()).toEqual({ kind: 'merge', conflictedFiles: [FILE] });
  });

  it('drafts an agent prompt that leaves finishing the operation to the user', async () => {
    const draft = () => harness.callRpc('draftAgentAboutCommit', { projectId: 'p', topic: 'conflicts' });
    await expect(draft()).rejects.toThrow(/no conflicts left/);
    await expect(conflict.rebase()).rejects.toThrow();
    const { prompt } = (await draft()) as { prompt: string };
    expect(prompt).toContain(`- ${FILE}`);
    expect(prompt).toContain('do not continue, skip or abort the rebase');
  });

  it('ignores patches being applied with git am, which shares the rebase folder', async () => {
    const patch = await git('format-patch', '-1', 'dev', '--stdout');
    await writeFile(join(root, 'dev.patch'), `${patch}\n`, 'utf8');
    await expect(git('am', join(root, 'dev.patch'))).rejects.toThrow();
    expect(await operation()).toBeNull();
  });
});
