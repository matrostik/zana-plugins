import { mkdir, mkdtemp, rm, stat, utimes, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createFakePluginHost } from '@zana-ai/zcc-plugin-sdk/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import gitTreePlugin from '../../server.js';
import { loadFingerprint, parseChangedPaths } from '../server/fingerprint.js';
import { createTempFileGitRunner } from '../server/git-exec.js';
import { parseUpstreams } from '../server/upstreams.js';
import type { LoadGraphDataResult } from '../server/types.js';

describe('branch status and fingerprint in a real repository', () => {
  const runGit = createTempFileGitRunner();
  let root = '';
  let repo = '';
  let harness: ReturnType<typeof createFakePluginHost>['harness'];

  async function git(...args: string[]): Promise<string> {
    const res = await runGit({ cwd: repo, args });
    if (res.code !== 0) throw new Error(`git ${args.join(' ')}: ${res.stderr || res.stdout}`);
    return res.stdout.trim();
  }
  const write = (name: string, text: string) => writeFile(join(repo, name), text, 'utf8');
  const commit = (message: string) => git('commit', '--allow-empty', '-m', message);
  const call = (method: string, args: object = {}) => harness.callRpc(method, { projectId: 'p', ...args });
  const load = async () => (await call('loadGraph')) as LoadGraphDataResult;
  const fingerprint = async () =>
    ((await call('getFingerprint')) as { fingerprint: string | null }).fingerprint;

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), 'git-tree-status-'));
    repo = root;
    await git('init', '--bare', '-b', 'main', 'remote.git');
    await git('init', '-b', 'main', 'repo');
    repo = join(root, 'repo');
    await git('config', 'user.name', 'Test');
    await git('config', 'user.email', 'test@example.com');
    await git('config', 'commit.gpgsign', 'false');
    await write('a file.txt', 'one\n');
    await git('add', '-A');
    await commit('base');
    await git('remote', 'add', 'origin', join(root, 'remote.git'));
    const host = createFakePluginHost({ listProjects: () => [{ id: 'p', name: 'P', path: repo }] } as never);
    await gitTreePlugin(host.zcc);
    harness = host.harness;
  }, 30_000);
  afterEach(() => rm(root, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 }));

  it('counts commits ahead and behind, on the badge and for the current branch', async () => {
    expect((await load()).currentUpstream).toBeNull();
    await git('push', '-u', 'origin', 'main');
    expect((await load()).currentUpstream).toEqual({ name: 'origin/main', ahead: 0, behind: 0, gone: false });

    await commit('remote only');
    await git('push');
    await git('reset', '--hard', 'HEAD~1');
    await commit('local one');
    await commit('local two');
    const diverged = { name: 'origin/main', ahead: 2, behind: 1, gone: false };
    const graph = await load();
    expect(graph.currentUpstream).toEqual(diverged);
    const badges = graph.commits.flatMap((c) => c.refs);
    expect(badges.find((r) => r.type === 'head')?.upstream).toEqual(diverged);
    expect(badges.find((r) => r.type === 'remote')?.upstream).toBeUndefined();

    await git('update-ref', '-d', 'refs/remotes/origin/main');
    expect((await load()).currentUpstream).toMatchObject({ gone: true });
    await git('checkout', '--detach');
    expect((await load()).currentUpstream).toBeNull();
  }, 30_000);

  it('keeps the fingerprint until something the graph shows changes', async () => {
    const changes: Array<[string, () => Promise<unknown>]> = [
      ['commit', () => commit('next')],
      ['new branch', () => git('branch', 'dev')],
      ['checkout of a branch at the same commit', () => git('checkout', 'dev')],
      ['tag', () => git('tag', 'v1')],
      ['edit', () => write('a file.txt', 'two\n')],
      ['further edit of the same file', () => write('a file.txt', 'three\n')],
      ['stage', () => git('add', '-A')],
      ['edit after staging', () => write('a file.txt', 'four, longer\n')],
      ['stage again', () => git('add', '-A')],
      ['untracked file', () => write('new.txt', 'x')],
      ['stash', () => git('stash', '-u')],
      ['fetch', () => git('push', 'origin', 'dev')]
    ];
    let previous = await fingerprint();
    for (const [name, change] of changes) {
      expect(await fingerprint(), `before ${name}`).toBe(previous);
      await change();
      const next = await fingerprint();
      expect(next, name).toMatch(/^[0-9a-f]{64}$/);
      expect(next, name).not.toBe(previous);
      expect((await load()).fingerprint, `graph after ${name}`).toBe(next);
      previous = next;
    }
  }, 60_000);

  it('notices a stopped operation that has no conflicts', async () => {
    await git('checkout', '-b', 'dev');
    await commit('dev');
    await git('checkout', 'main');
    await commit('main');
    const before = await fingerprint();
    await git('merge', '--no-ff', '--no-commit', 'dev');
    expect(await fingerprint()).not.toBe(before);
  }, 30_000);

  it('does not write to the index, so it cannot block other git commands', async () => {
    const file = join(repo, 'a file.txt');
    // Makes the cached file times wrong, which `git status` would normally correct on disk.
    await utimes(file, new Date(1_600_000_000_000), new Date(1_600_000_000_000));
    const index = join(repo, '.git', 'index');
    await utimes(index, new Date(1_650_000_000_000), new Date(1_650_000_000_000));
    const before = (await stat(index)).mtimeMs;
    await load();
    await fingerprint();
    expect((await stat(index)).mtimeMs).toBe(before);
  });

  it('follows the settings for uncommitted changes, and can be turned off', async () => {
    await call('updateRepoSettings', { patch: { showUntrackedFiles: false } });
    let before = await fingerprint();
    await write('hidden.txt', 'x');
    expect(await fingerprint()).toBe(before);

    await call('updateRepoSettings', { patch: { showUncommittedChanges: false } });
    before = await fingerprint();
    await write('a file.txt', 'edited\n');
    expect(await fingerprint()).toBe(before);
    await git('checkout', '-b', 'other');
    expect(await fingerprint()).not.toBe(before);

    await call('updateGlobalSettings', { patch: { autoRefresh: false } });
    expect((await load()).fingerprint).toBeNull();
  });

  it('works before the first commit', async () => {
    await mkdir(join(root, 'empty'));
    repo = join(root, 'empty');
    await git('init', '-b', 'main');
    const read = () => loadFingerprint({
      cwd: repo, git: runGit, exists: () => false, showUncommittedChanges: true, showUntrackedFiles: true
    });
    const before = await read();
    expect(before).not.toBeNull();
    await write('x', 'x');
    expect(await read()).not.toBe(before);
    repo = root; // Not a repository.
    expect(await read()).toBeNull();
  });
});

describe('parsers', () => {
  it('reads upstream counts and skips branches without one', () => {
    const lines = ['a\x1forigin/a\x1fahead 3', 'b\x1forigin/b\x1fbehind 12', 'c\x1f\x1f', 'd\x1forigin/x/d\x1fgone', ''];
    expect(Object.fromEntries(parseUpstreams(lines.join('\r\n')))).toEqual({
      a: { name: 'origin/a', ahead: 3, behind: 0, gone: false },
      b: { name: 'origin/b', ahead: 0, behind: 12, gone: false },
      d: { name: 'origin/x/d', ahead: 0, behind: 0, gone: true }
    });
  });

  it('reads the path of every kind of status entry', () => {
    const entries = [
      '# branch.oid abc',
      '1 .M N... 100644 100644 100644 h1 h2 with space.txt',
      '2 R. N... 100644 100644 100644 h1 h2 R100 new name.txt',
      '? old name that looks like an entry.txt',
      'u UU N... 100644 100644 100644 100644 h1 h2 h3 conflict.txt',
      '? untracked file.txt',
      ''
    ];
    expect(parseChangedPaths(entries.join('\0'))).toEqual([
      'with space.txt', 'new name.txt', 'conflict.txt', 'untracked file.txt'
    ]);
  });
});
