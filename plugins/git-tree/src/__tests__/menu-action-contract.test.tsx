// @vitest-environment jsdom
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { createFakePluginHost } from '@zana-ai/zcc-plugin-sdk/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import gitTreePlugin from '../../server.js';
import { ContextMenuOverlay, type ContextMenuTarget } from '../app/components/ContextMenu.js';
import type { ActiveGitDialog } from '../app/components/dialogs/dialog-types.js';
import { GitActionDialogModal } from '../app/components/dialogs/GitActionDialogModal.js';
import type { GitAction } from '../shared/git-action.js';
import { createTempFileGitRunner } from '../server/git-exec.js';
import type { LoadGraphDataResult } from '../server/types.js';

/**
 * Crosses the whole UI/server seam: badges come from the real graph loader, the menu builds the
 * action from them, and the real `runGitAction` RPC applies it to a disposable repository.
 */
describe('menu actions against a real repository', () => {
  const runGit = createTempFileGitRunner();
  let root = '';
  let repo = '';
  let harness: ReturnType<typeof createFakePluginHost>['harness'];

  async function git(cwd: string, ...args: string[]): Promise<string> {
    const res = await runGit({ cwd, args });
    if (res.code !== 0) throw new Error(`git ${args.join(' ')}: ${res.stderr}`);
    return res.stdout.trim();
  }

  async function commitFile(cwd: string, name: string, message: string): Promise<void> {
    await writeFile(join(cwd, name), `${message}\n`, 'utf8');
    await git(cwd, 'add', '.');
    await git(cwd, 'commit', '-m', message);
  }

  async function configure(cwd: string): Promise<void> {
    await git(cwd, 'config', 'user.name', 'Test');
    await git(cwd, 'config', 'user.email', 'test@example.com');
    await git(cwd, 'config', 'commit.gpgsign', 'false');
  }

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), 'git-tree-contract-'));
    repo = join(root, 'repo');
    await git(root, 'init', '--bare', '-b', 'main', 'remote.git');
    await git(root, 'init', '-b', 'main', 'repo');
    await configure(repo);
    await commitFile(repo, 'a.txt', 'first');
    await git(repo, 'remote', 'add', 'origin', join(root, 'remote.git'));
    await git(repo, 'push', '-u', 'origin', 'main');
    await git(repo, 'checkout', '-b', 'dev');
    await commitFile(repo, 'dev.txt', 'dev work');
    await git(repo, 'push', '-u', 'origin', 'dev');
    await git(repo, 'checkout', 'main');

    const host = createFakePluginHost({ listProjects: () => [{ id: 'p1', name: 'Repo', path: repo }] } as never);
    await gitTreePlugin(host.zcc);
    harness = host.harness;
  }, 30_000);

  afterEach(async () => {
    cleanup();
    await rm(root, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
  });

  async function loadGraph(args: Record<string, unknown> = {}): Promise<LoadGraphDataResult> {
    return (await harness.callRpc('loadGraph', { projectId: 'p1', ...args })) as LoadGraphDataResult;
  }

  async function remoteDevTarget(): Promise<ContextMenuTarget> {
    const graph = await loadGraph();
    for (const commit of graph.commits) {
      const ref = commit.refs.find((r) => r.type === 'remote' && r.name === 'dev');
      if (ref) return { kind: 'remote-branch', commit, ref, x: 0, y: 0 };
    }
    throw new Error('origin/dev badge not found');
  }

  /** Clicks a menu item, accepting its confirmation dialog if it opens one. */
  function clickMenuItem(target: ContextMenuTarget, label: string | RegExp): GitAction {
    const actions: GitAction[] = [];
    const dialogs: ActiveGitDialog[] = [];
    const menu = render(
      <ContextMenuOverlay
        target={target}
        currentBranch="main"
        onClose={() => undefined}
        onRunAction={(action) => actions.push(action)}
        onOpenDialog={(dialog) => dialogs.push(dialog)}
        onOpenPullRequest={() => undefined}
        onViewTagDetails={() => undefined}
        onCopyText={() => undefined}
      />
    );
    fireEvent.click(menu.getByText(label));
    menu.unmount();
    if (dialogs[0]) {
      expect(actions).toEqual([]);
      const modal = render(
        <GitActionDialogModal
          dialog={dialogs[0]}
          remotes={[]}
          onClose={() => undefined}
          onRunAction={(action) => actions.push(action)}
        />
      );
      fireEvent.click(modal.getByTestId('gg-confirm-action'));
      modal.unmount();
    }
    expect(actions).toHaveLength(1);
    return actions[0];
  }

  const runAction = (action: GitAction) => harness.callRpc('runGitAction', { projectId: 'p1', action });

  it('checks out a remote branch as a tracking branch', async () => {
    await git(repo, 'branch', '-D', 'dev');
    await runAction(clickMenuItem(await remoteDevTarget(), 'Checkout Branch (Track origin/dev)'));
    expect(await git(repo, 'symbolic-ref', '--short', 'HEAD')).toBe('dev');
    expect(await git(repo, 'rev-parse', '--abbrev-ref', 'dev@{upstream}')).toBe('origin/dev');
  });

  it('fetches a remote branch into a local branch', async () => {
    await git(repo, 'branch', '-D', 'dev');
    await runAction(clickMenuItem(await remoteDevTarget(), 'Fetch into Local Branch (dev)'));
    expect(await git(repo, 'rev-parse', 'dev')).toBe(await git(repo, 'rev-parse', 'origin/dev'));
  });

  it('deletes a remote branch after confirmation', async () => {
    await runAction(clickMenuItem(await remoteDevTarget(), /Delete Remote Branch/));
    expect(await git(repo, 'ls-remote', '--heads', 'origin', 'dev')).toBe('');
  });

  it('pulling a branch that is not checked out leaves the current branch untouched', async () => {
    const remoteDev = await git(repo, 'rev-parse', 'dev');
    await git(repo, 'branch', '-f', 'dev', 'main');
    const mainBefore = await git(repo, 'rev-parse', 'main');

    await runAction({ kind: 'pull-branch', remote: 'origin', branchName: 'dev', rebase: false });

    expect(await git(repo, 'rev-parse', 'main')).toBe(mainBefore);
    expect(await git(repo, 'rev-parse', 'dev')).toBe(remoteDev);
  });

  it('force-pushes a branch that was reset behind its remote', async () => {
    await git(repo, 'branch', '-f', 'dev', 'main');
    await runAction({
      kind: 'push-branch',
      remote: 'origin',
      branchName: 'dev',
      setUpstream: false,
      forceMode: 'force-with-lease'
    });
    const remoteHead = (await git(repo, 'ls-remote', '--heads', 'origin', 'dev')).split(/\s/)[0];
    expect(remoteHead).toBe(await git(repo, 'rev-parse', 'main'));
  });

  it('rebases with uncommitted changes when autostash is on', async () => {
    await commitFile(repo, 'main.txt', 'main work');
    await writeFile(join(repo, 'a.txt'), 'uncommitted\n', 'utf8');
    await runAction({ kind: 'rebase', onto: 'dev', autostash: true });
    expect(await git(repo, 'merge-base', 'main', 'dev')).toBe(await git(repo, 'rev-parse', 'dev'));
    expect(await git(repo, 'status', '--porcelain')).toContain('a.txt');
  });

  it('ignores a filter for a deleted branch instead of emptying the graph', async () => {
    await harness.callRpc('updateRepoSettings', { projectId: 'p1', patch: { selectedBranches: ['main', 'dev'] } });
    await git(repo, 'branch', '-D', 'dev');
    const graph = await loadGraph();
    expect(graph.commits.map((c) => c.subject)).toEqual(['first']);
    expect(graph.repoSettings.selectedBranches).toEqual(['main']);
  });

  it('reports a git failure instead of showing an empty graph', async () => {
    const head = await git(repo, 'rev-parse', 'HEAD');
    await rm(join(repo, '.git', 'objects', head.slice(0, 2), head.slice(2)), { force: true });
    await expect(loadGraph()).rejects.toThrow();
  });

  it('shows an empty graph without an error for a repository with no commits', async () => {
    const empty = join(root, 'empty');
    await git(root, 'init', '-b', 'main', 'empty');
    const host = createFakePluginHost({ listProjects: () => [{ id: 'p1', name: 'Empty', path: empty }] } as never);
    await gitTreePlugin(host.zcc);
    const graph = (await host.harness.callRpc('loadGraph', { projectId: 'p1' })) as LoadGraphDataResult;
    expect(graph.commits).toEqual([]);
  });

  it('applies the initial-commits setting and returns saved column widths', async () => {
    for (let i = 0; i < 26; i++) await git(repo, 'commit', '--allow-empty', '-m', `extra ${i}`);
    await harness.callRpc('updateGlobalSettings', {
      patch: { initialLoadCommits: 25, columnWidths: { date: 9999, author: 200, commit: 'bad' } }
    });
    const graph = await loadGraph();
    expect(graph.commits).toHaveLength(25);
    expect(graph.hasMore).toBe(true);
    expect(graph.globalSettings.columnWidths).toEqual({ date: 500, author: 200, commit: 74 });
  });
});
