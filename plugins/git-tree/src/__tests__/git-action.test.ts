import { describe, expect, it } from 'vitest';
import { parseGitAction } from '../shared/git-action.js';

describe('parseGitAction', () => {
  it('accepts the plain init form', () => {
    expect(parseGitAction('init')).toEqual({ kind: 'init' });
  });

  it('trims text and drops fields the action does not have', () => {
    expect(parseGitAction({ kind: 'checkout-branch', branchName: ' dev ', shell: 'rm' })).toEqual({
      kind: 'checkout-branch',
      branchName: 'dev'
    });
  });

  it('leaves out empty, null, and wrongly typed optional fields', () => {
    expect(
      parseGitAction({ kind: 'create-tag', tagName: 'v1', message: 5, pushToRemote: null, commitHash: ' ' })
    ).toEqual({ kind: 'create-tag', tagName: 'v1' });
    expect(parseGitAction({ kind: 'cherry-pick', commitHash: 'a', parentIndex: Number.NaN })).toEqual({
      kind: 'cherry-pick',
      commitHash: 'a'
    });
  });

  it('keeps an explicit false flag distinct from a missing one', () => {
    expect(parseGitAction({ kind: 'pull-branch', rebase: false })).toEqual({ kind: 'pull-branch', rebase: false });
    expect(parseGitAction({ kind: 'pull-branch' })).toEqual({ kind: 'pull-branch' });
  });

  it('drops a mode that is not offered', () => {
    expect(parseGitAction({ kind: 'reset-to-commit', commitHash: 'a', mode: 'keep' })).toEqual({
      kind: 'reset-to-commit',
      commitHash: 'a'
    });
  });

  it.each([
    ['checkoutBranch', /Unsupported Git action: checkoutBranch\. Pass an object/],
    [{ kind: 'checkoutBranch' }, /Unsupported Git action: checkoutBranch/],
    [{ kind: 'toString' }, /Unsupported Git action: toString/],
    [{}, /missing kind/],
    [null, /missing kind/]
  ])('rejects %j', (input, message) => {
    expect(() => parseGitAction(input)).toThrow(message);
  });
});
