import { describe, expect, it, vi } from 'vitest';
import { executeGitAction } from '../server/git-actions.js';
import { parseGitAction } from '../shared/git-action.js';
import type { GitRunner } from '../server/git-exec.js';

function recorder(code = 0, stdout = '', stderr = '') {
  const calls: string[][] = [];
  const git = vi.fn(async ({ args }: { args: string[] }) => {
    calls.push(args);
    return { code, stdout, stderr };
  }) as unknown as GitRunner;
  return { git, calls };
}

async function run(action: Record<string, unknown>, signing: { signCommits?: boolean } = {}) {
  const { git, calls } = recorder();
  const res = await executeGitAction({ cwd: '/r', git, action: parseGitAction(action), signing });
  return { res, argv: calls.at(-1) };
}

describe('git-actions argv', () => {
  it.each([
    [{ kind: 'checkout-branch', branchName: 'dev' }, ['checkout', 'dev']],
    [{ kind: 'checkout-branch', branchName: 'dev', createAndTrackFrom: 'origin/dev' }, ['checkout', '-b', 'dev', '--track', 'origin/dev']],
    [{ kind: 'create-branch', branchName: 'x' }, ['branch', 'x', 'HEAD']],
    [{ kind: 'create-branch', branchName: 'x', startPoint: 'abc', checkout: true }, ['checkout', '-b', 'x', 'abc']],
    [{ kind: 'rename-branch', oldName: 'a', newName: 'b' }, ['branch', '-m', 'a', 'b']],
    [{ kind: 'delete-remote-branch', remote: 'origin', branchName: 'old' }, ['push', 'origin', '--delete', 'old']],
    [{ kind: 'merge', target: 'main' }, ['merge', 'main']],
    [{ kind: 'merge', target: 'main', noFastForward: true, noCommit: true, squash: true }, ['merge', '--no-ff', '--no-commit', '--squash', 'main']],
    [{ kind: 'rebase', onto: 'main' }, ['rebase', 'main']]
  ])('%j', async (action, expected) => {
    const { argv } = await run(action);
    expect(argv).toEqual(expected);
  });

  it('adds -S when signing is enabled for merge and rebase', async () => {
    expect((await run({ kind: 'merge', target: 'main' }, { signCommits: true })).argv).toEqual(['merge', '-S', 'main']);
    expect((await run({ kind: 'rebase', onto: 'main' }, { signCommits: true })).argv).toEqual(['rebase', '-S', 'main']);
  });

  it('deletes a local branch with -d or -D and optionally its remote copy', async () => {
    const { git, calls } = recorder();
    await executeGitAction({ cwd: '/r', git, action: parseGitAction({ kind: 'delete-branch', branchName: 'old' }) });
    expect(calls.at(-1)).toEqual(['branch', '-d', 'old']);
    await executeGitAction({ cwd: '/r', git, action: parseGitAction({ kind: 'delete-branch', branchName: 'old', force: true, deleteRemote: true }) });
    expect(calls.slice(-2)).toEqual([
      ['branch', '-D', 'old'],
      ['push', 'origin', '--delete', 'old']
    ]);
  });

  it('stops before the remote delete when the local delete fails', async () => {
    const { git, calls } = recorder(1, '', 'not fully merged');
    const res = await executeGitAction({ cwd: '/r', git, action: parseGitAction({ kind: 'delete-branch', branchName: 'old', deleteRemote: true }) });
    expect(res.ok).toBe(false);
    expect(calls).toEqual([['branch', '-d', 'old']]);
  });

  it('validates required branch names before running git', async () => {
    await expect(run({ kind: 'checkout-branch' })).rejects.toThrow('branch is required.');
    await expect(run({ kind: 'merge' })).rejects.toThrow('merge target is required.');
    await expect(run({ kind: 'rebase', onto: '-x' })).rejects.toThrow(/cannot start with '-'/);
  });
});
