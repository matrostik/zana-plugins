// @vitest-environment jsdom
import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ContextMenuOverlay, type ContextMenuTarget } from '../app/components/ContextMenu.js';
import type { ActiveGitDialog } from '../app/components/dialogs/dialog-types.js';
import { GitActionDialogModal } from '../app/components/dialogs/GitActionDialogModal.js';
import type { GitCommitNode } from '../server/types.js';

afterEach(() => cleanup());

const commit = { hash: 'a'.repeat(40), abbreviatedHash: 'aaaaaaa', parents: ['b'], subject: 'Work', refs: [] } as unknown as GitCommitNode;

function setup(dialog: ActiveGitDialog) {
  const onRunAction = vi.fn();
  const element = (current: ActiveGitDialog | null) => (
    <GitActionDialogModal
      dialog={current}
      remotes={[]}
      currentBranch="main"
      onClose={() => undefined}
      onRunAction={onRunAction}
    />
  );
  const view = render(element(dialog));
  return { ...view, onRunAction, show: (next: ActiveGitDialog | null) => view.rerender(element(next)) };
}

const checkbox = (view: ReturnType<typeof setup>, label: RegExp) => view.getByLabelText(label) as HTMLInputElement;

describe('GitActionDialogModal', () => {
  it('does not carry a ticked force option into the next dialog', () => {
    const view = setup({ kind: 'push-branch', branchName: 'dev' });
    fireEvent.click(checkbox(view, /Force with lease/));
    expect(checkbox(view, /Force with lease/).checked).toBe(true);

    view.show({ kind: 'delete-branch', branchName: 'dev' });
    expect(checkbox(view, /Force delete/).checked).toBe(false);

    fireEvent.click(checkbox(view, /Force delete/));
    view.show(null);
    view.show({ kind: 'delete-branch', branchName: 'other' });
    expect(checkbox(view, /Force delete/).checked).toBe(false);
  });

  it('starts the reset dialog in its default mode', () => {
    const view = setup({ kind: 'reset-commit', commit, defaultMode: 'soft' });
    expect(view.getByText('Reset (soft)')).toBeTruthy();
  });

  it('offers rebase only when pulling the checked-out branch', () => {
    const view = setup({ kind: 'pull-branch', branchName: 'main' });
    expect(view.queryByLabelText(/Rebase instead of merge/)).toBeTruthy();
    view.show(null);
    view.show({ kind: 'pull-branch', branchName: 'dev' });
    expect(view.queryByLabelText(/Rebase instead of merge/)).toBeNull();
    expect(view.getByText(/Your current branch is not changed/)).toBeTruthy();
  });
});

describe('destructive menu items', () => {
  const at = { x: 0, y: 0 };
  const cases: Array<[string, ContextMenuTarget, RegExp, string]> = [
    ['remote branch', { kind: 'remote-branch', commit, ref: { type: 'remote', remote: 'origin', name: 'dev' }, ...at }, /Delete Remote Branch/, 'delete-remote-branch'],
    ['tag', { kind: 'tag', commit, ref: { type: 'tag', name: 'v1' }, ...at }, /Delete Tag/, 'delete-tag'],
    ['stash', { kind: 'stash', commit, selector: 'stash@{0}', ...at }, /Drop Stash/, 'stash-drop'],
    ['hard reset', { kind: 'uncommitted', commit, ...at }, /Reset Working Tree/, 'reset-uncommitted']
  ];

  it.each(cases)('asks for confirmation: %s', (_name, target, label, kind) => {
    const onRunAction = vi.fn();
    const onOpenDialog = vi.fn();
    const menu = render(
      <ContextMenuOverlay
        target={target}
        currentBranch="main"
        onClose={() => undefined}
        onRunAction={onRunAction}
        onOpenDialog={onOpenDialog}
        onOpenPullRequest={() => undefined}
        onViewTagDetails={() => undefined}
        onCopyText={() => undefined}
      />
    );
    fireEvent.click(menu.getByText(label));
    expect(onRunAction).not.toHaveBeenCalled();
    expect(onOpenDialog).toHaveBeenCalledWith(
      expect.objectContaining({ kind: 'confirm-action', action: expect.objectContaining({ kind }) })
    );
  });
});
