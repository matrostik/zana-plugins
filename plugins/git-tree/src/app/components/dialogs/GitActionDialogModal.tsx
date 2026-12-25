import type { ComponentType } from 'react';
import type { GitRemoteInfo } from '../../../server/types.js';
import type { GitAction } from '../../../shared/git-action.js';
import { AddTagDialog } from './AddTagDialog.js';
import { CherryPickDialog } from './CherryPickDialog.js';
import { CleanUntrackedDialog } from './CleanUntrackedDialog.js';
import { CommitChangesDialog } from './CommitChangesDialog.js';
import { ConfirmActionDialog } from './ConfirmActionDialog.js';
import { CreateBranchDialog } from './CreateBranchDialog.js';
import { DeleteBranchDialog } from './DeleteBranchDialog.js';
import { DiscardAllDialog } from './DiscardAllDialog.js';
import { DropCommitDialog } from './DropCommitDialog.js';
import { MergeBranchDialog } from './MergeBranchDialog.js';
import { PullBranchDialog } from './PullBranchDialog.js';
import { PushBranchDialog } from './PushBranchDialog.js';
import { RebaseBranchDialog } from './RebaseBranchDialog.js';
import { RenameBranchDialog } from './RenameBranchDialog.js';
import { ResetCommitDialog } from './ResetCommitDialog.js';
import { RevertCommitDialog } from './RevertCommitDialog.js';
import { StashBranchDialog } from './StashBranchDialog.js';
import { StashPushDialog } from './StashPushDialog.js';
import { TagDetailsDialog } from './TagDetailsDialog.js';
import type { ActiveGitDialog, GitDialogKind, GitDialogProps } from './dialog-types.js';

/** The annotation makes a dialog kind without a component a type error. */
const DIALOGS: { [K in GitDialogKind]: ComponentType<GitDialogProps<K>> } = {
  'create-branch': CreateBranchDialog,
  'rename-branch': RenameBranchDialog,
  'delete-branch': DeleteBranchDialog,
  'merge-branch': MergeBranchDialog,
  'rebase-branch': RebaseBranchDialog,
  'push-branch': PushBranchDialog,
  'pull-branch': PullBranchDialog,
  'cherry-pick': CherryPickDialog,
  'revert-commit': RevertCommitDialog,
  'reset-commit': ResetCommitDialog,
  'drop-commit': DropCommitDialog,
  'add-tag': AddTagDialog,
  'tag-details': TagDetailsDialog,
  'stash-push': StashPushDialog,
  'commit-uncommitted': CommitChangesDialog,
  'stash-branch': StashBranchDialog,
  'clean-untracked': CleanUntrackedDialog,
  'discard-all': DiscardAllDialog,
  'confirm-action': ConfirmActionDialog
};

export interface GitActionDialogModalProps {
  dialog: ActiveGitDialog | null;
  remotes: readonly GitRemoteInfo[];
  currentBranch?: string | null;
  onClose: () => void;
  onRunAction: (action: GitAction) => void;
}

/** Shows the active dialog, if any. Each dialog owns its fields, so options never carry over. */
export function GitActionDialogModal({
  dialog,
  remotes,
  currentBranch = null,
  onClose,
  onRunAction
}: GitActionDialogModalProps) {
  if (!dialog) return null;
  // TypeScript cannot relate the looked-up component to this dialog's kind, but DIALOGS does.
  const Dialog = DIALOGS[dialog.kind] as ComponentType<GitDialogProps<GitDialogKind>>;
  return (
    <Dialog
      dialog={dialog}
      host={{ onClose, onRunAction }}
      defaultRemote={remotes[0]?.name ?? 'origin'}
      currentBranch={currentBranch}
    />
  );
}
