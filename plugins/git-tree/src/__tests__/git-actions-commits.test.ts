import { describe, expect, it, vi } from 'vitest';
import { executeGitAction } from '../server/git-actions.js';
import { parseGitAction } from '../shared/git-action.js';
import type { GitRunner } from '../server/git-exec.js';

function recorder(respond: (args: string[]) => { code: number; stdout?: string; stderr?: string } = () => ({ code: 0 })) {
  const calls: string[][] = [];
  const git = vi.fn(async ({ args }: { args: string[] }) => {
    calls.push(args);
    const r = respond(args);
    return { code: r.code, stdout: r.stdout ?? '', stderr: r.stderr ?? '' };
  }) as unknown as GitRunner;
  return { git, calls };
}

async function run(action: Record<string, unknown>, signing: { signCommits?: boolean; signTags?: boolean } = {}, respond?: Parameters<typeof recorder>[0]) {
  const { git, calls } = recorder(respond);
  const res = await executeGitAction({ cwd: '/r', git, action: parseGitAction(action), signing });
  return { res, calls };
}

describe('git-actions commit, tag, and stash argv', () => {
  it.each([
    [{ kind: 'checkout-commit', commitHash: 'abc' }, ['checkout', 'abc']],
    [{ kind: 'cherry-pick', commitHash: 'abc' }, ['cherry-pick', 'abc']],
    [{ kind: 'cherry-pick', commitHash: 'abc', noCommit: true, recordOrigin: true, parentIndex: 2.7 }, ['cherry-pick', '--no-commit', '-x', '-m', '2', 'abc']],
    [{ kind: 'revert-commit', commitHash: 'abc' }, ['revert', '--no-edit', 'abc']],
    [{ kind: 'revert-commit', commitHash: 'abc', noCommit: true, parentIndex: 1 }, ['revert', '--no-commit', '-m', '1', 'abc']],
    [{ kind: 'reset-to-commit', commitHash: 'abc', mode: 'hard' }, ['reset', '--hard', 'abc']],
    [{ kind: 'reset-to-commit', commitHash: 'abc', mode: 'bogus' }, ['reset', '--mixed', 'abc']],
    [{ kind: 'create-tag', tagName: 'v1' }, ['tag', 'v1', 'HEAD']],
    [{ kind: 'create-tag', tagName: 'v1', commitHash: 'abc', annotated: true, message: 'rel', force: true }, ['tag', '-f', '-a', 'v1', '-m', 'rel', 'abc']],
    [{ kind: 'delete-tag', tagName: 'v1' }, ['tag', '-d', 'v1']],
    [{ kind: 'push-tag', tagName: 'v1' }, ['push', 'origin', 'refs/tags/v1']],
    [{ kind: 'commit-uncommitted', message: 'wip' }, ['commit', '-m', 'wip']],
    [{ kind: 'stash-pop' }, ['stash', 'pop', 'stash@{0}']],
    [{ kind: 'stash-pop', selector: 'stash@{2}', reinstateIndex: true }, ['stash', 'pop', '--index', 'stash@{2}']],
    [{ kind: 'stash-apply' }, ['stash', 'apply', 'stash@{0}']],
    [{ kind: 'stash-apply', reinstateIndex: true }, ['stash', 'apply', '--index', 'stash@{0}']],
    [{ kind: 'stash-drop' }, ['stash', 'drop', 'stash@{0}']],
    [{ kind: 'stash-branch', branchName: 'b' }, ['stash', 'branch', 'b', 'stash@{0}']]
  ])('%j', async (action, expected) => {
    const { calls } = await run(action);
    expect(calls.at(-1)).toEqual(expected);
  });

  it('signs commits and tags when the repository asks for it', async () => {
    expect((await run({ kind: 'cherry-pick', commitHash: 'abc' }, { signCommits: true })).calls.at(-1)).toEqual(['cherry-pick', '-S', 'abc']);
    expect((await run({ kind: 'revert-commit', commitHash: 'abc' }, { signCommits: true })).calls.at(-1)).toEqual(['revert', '-S', '--no-edit', 'abc']);
    expect((await run({ kind: 'commit-uncommitted', message: 'm' }, { signCommits: true })).calls.at(-1)).toEqual(['commit', '-S', '-m', 'm']);
    expect((await run({ kind: 'commit-staged', message: 'm', amend: true }, { signCommits: true })).calls.at(-1)).toEqual(['commit', '-S', '--amend', '-m', 'm']);
    expect((await run({ kind: 'create-tag', tagName: 'v2', message: 'm' }, { signTags: true })).calls.at(-1)).toEqual(['tag', '-s', 'v2', '-m', 'm', 'HEAD']);
  });

  it('pushes a new tag to a remote only when the tag was created', async () => {
    const ok = await run({ kind: 'create-tag', tagName: 'v1', pushToRemote: 'origin' });
    expect(ok.calls).toEqual([['tag', 'v1', 'HEAD'], ['push', 'origin', 'refs/tags/v1']]);
    const failed = await run({ kind: 'create-tag', tagName: 'v1', pushToRemote: 'origin' }, {}, () => ({ code: 1, stderr: 'exists' }));
    expect(failed.calls).toEqual([['tag', 'v1', 'HEAD']]);
  });

  it('deletes a tag locally and optionally from the remote', async () => {
    const both = await run({ kind: 'delete-tag', tagName: 'v1', deleteFromRemote: 'origin' });
    expect(both.calls).toEqual([['tag', '-d', 'v1'], ['push', 'origin', '--delete', 'refs/tags/v1']]);
  });

  it('drops a commit by rebasing onto its parent and rejects root commits', async () => {
    const ok = await run({ kind: 'drop-commit', commitHash: 'abc', branch: 'main' });
    expect(ok.calls).toEqual([
      ['rev-parse', '--verify', '-q', 'abc^'],
      ['rebase', '--onto', 'abc^', 'abc', 'main']
    ]);
    const root = await run({ kind: 'drop-commit', commitHash: 'abcdef123' }, {}, (args) =>
      args[0] === 'rev-parse' ? { code: 128, stderr: 'no parent' } : { code: 0 }
    );
    expect(root.res.ok).toBe(false);
    expect(root.res.error).toMatch(/root commits have no parent/);
    expect(root.calls).toHaveLength(1);
  });
});
